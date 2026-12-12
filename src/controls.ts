import type { Game } from './game.ts'
import { clamp, pos, street } from './world.ts'

// Some embedded browsers send an empty physical code for held keys.
export function controlCode(e: KeyboardEvent) {
  if (e.code && e.code !== 'Unidentified') return e.code
  if (e.key === 'Shift') return e.location === 2 ? 'ShiftRight' : 'ShiftLeft'
  if (e.key === ' ') return 'Space'
  return /^[a-z]$/i.test(e.key) ? 'Key' + e.key.toUpperCase() : e.key
}

/** One click captures the mouse. The capture gesture never doubles as an attack.
 * Explicit releases (map, pause, tab switch) and browser Esc both clear held inputs. */
export function bindControls(game: Game) {
  const node = game.view.renderer.domElement
  const map = document.querySelector<HTMLCanvasElement>('#cityMap')!
  const locked = () => document.pointerLockElement === node
  let captured = false,
    drag = false
  let pending: ReturnType<typeof setTimeout> | undefined
  game.sim.dragMode = !node.requestPointerLock
  const clear = () => {
    game.keys.clear()
    game.sim.action.clear()
    drag = false
  }
  function release() {
    clear()
    clearTimeout(pending)
    pending = undefined
    game.sim.dragMode = !node.requestPointerLock
    captured = false
    if (locked()) document.exitPointerLock()
  }
  function denied() {
    if (pending === undefined || locked()) return
    clearTimeout(pending)
    pending = undefined
    if (game.paused || game.hud.map) return
    game.sim.notice('Mouse lock unavailable  /  Drag to look, J to attack', 4)
    game.sim.dragMode = true
  }
  document.addEventListener('pointerlockerror', denied)
  document.addEventListener('pointerlockchange', () => {
    const wasLocked = captured
    captured = locked()
    if (captured) {
      clearTimeout(pending)
      pending = undefined
      drag = false
      if (game.paused || game.hud.map) release()
      else game.sim.dragMode = false
    } else if (wasLocked && !game.paused && !game.hud.map) {
      clear()
      if (game.photo) game.togglePhoto()
      else if (game.sim.tuning >= 0) game.sim.tuning = -1
      else game.pause()
    }
  })
  node.addEventListener('contextmenu', (e) => e.preventDefault())
  node.addEventListener('mousedown', (e) => {
    if (game.paused || game.hud.map) return
    if (game.establishing > 0) game.endIntro()
    if (game.sim.winEnd > game.sim.time) game.skipCredits()
    if (!locked() && !game.sim.dragMode && typeof node.requestPointerLock === 'function') {
      // Some embedded browsers neither capture nor raise an error. Keep the first drag usable,
      // switch to drag controls if silent and allow a fresh attempt after pause or the map.
      if (e.button === 0) drag = true
      if (pending !== undefined) return
      const request = (pending = setTimeout(denied, 1000))
      try {
        node.requestPointerLock()?.catch(() => {
          if (pending === request) denied()
        })
      } catch {
        denied()
      }
      return
    }
    const a = game.sim.action
    if (e.button === 0 && !locked()) {
      drag = true
      return
    }
    if (game.photo) return
    if (e.button === 2) a.holdAim = true
    if (e.button === 0) {
      a.firing = true
      a.attack()
    }
  })
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
      drag = false
      game.sim.action.firing = false
    }
    if (e.button === 2) game.sim.action.holdAim = false
  })
  document.addEventListener('mousemove', (e) => {
    if ((!locked() && !drag) || game.paused || game.hud.map || game.establishing > 0) return
    const g = game.sim
    const sensitivity = game.sensitivity * (g.action.aiming ? 0.00165 : 0.0031)
    g.viewYaw -= e.movementX * sensitivity
    g.pitch = clamp(g.pitch + e.movementY * sensitivity * 0.9, -0.97, game.photo ? 1.32 : 0.96)
    if (e.movementX || e.movementY) g.orbit = 2.1
  })
  node.addEventListener('wheel', (e) => {
    if (game.photo) game.zoom = clamp(game.zoom + e.deltaY * 0.004, 0.44, 5)
  })
  function trackFile() {
    const g = game.sim
    if (!game.hud.map || g.raceIndex >= 0 || g.state.file === 3 || g.state.upstairs) return
    g.trackFile = !g.trackFile
    g.waypoint = null
    game.drawHud()
  }
  document.querySelector('#filePin')!.addEventListener('click', trackFile)
  map.onclick = (e) => {
    const r = map.getBoundingClientRect()
    if (game.sim.raceIndex >= 0) return
    game.sim.trackFile = false
    game.sim.waypoint = street(
      pos(
        clamp(((e.clientX - r.left) / r.width) * 900 - 450, -400, 400),
        clamp(((e.clientY - r.top) / r.height) * 900 - 450, -400, 400)
      )
    )
    game.audio.cue('ping')
    game.drawHud()
  }
  map.oncontextmenu = (e) => {
    e.preventDefault()
    game.sim.trackFile = false
    game.sim.waypoint = null
    game.drawHud()
  }
  window.addEventListener('blur', clear)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) game.pause()
  })
  window.addEventListener('pagehide', () => {
    if (!game.paused) game.sim.save(game.sim.state)
  })
  window.addEventListener('keyup', (e) => {
    const k = controlCode(e)
    game.keys.delete(k)
    if (k === 'KeyJ') game.sim.action.firing = false
  })
  window.addEventListener('keydown', (e) => {
    if (game.paused || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
    const g = game.sim,
      k = controlCode(e)
    if (k.startsWith('Arrow') || k === 'Space') e.preventDefault()
    if (e.repeat) return
    if (g.winEnd > g.time) game.skipCredits()
    if (game.establishing > 0) {
      game.endIntro()
      if (k.startsWith('Arrow') || ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(k))
        game.keys.add(k)
      return
    }
    if (k === 'Escape' && g.tuning >= 0) {
      g.tuning = -1
      return
    }
    if ((k === 'KeyM' || (k === 'Escape' && game.hud.map)) && !game.photo && g.tuning < 0) {
      game.hud.map = !game.hud.map
      release()
      game.drawHud()
      game.audio.update(0, g.time, 0, false, false, 0, false, game.hud.map)
      return
    }
    if (game.hud.map) {
      if (k === 'KeyG') trackFile()
      return
    }
    if ((k === 'KeyP' || (k === 'Escape' && game.photo)) && g.tuning < 0) {
      clear()
      game.togglePhoto()
      return
    }
    if (game.photo) return
    if ((k === 'Enter' || k === 'NumpadEnter') && g.canRetry) {
      e.preventDefault()
      clear()
      game.testDrive(g.startStyle, 'Pursuit', false)
      game.resume(false)
      return
    }
    if (k === 'Escape') {
      game.pause()
      return
    }
    if (k === 'KeyE') {
      g.interact()
      return
    }
    if (g.tuning >= 0) return
    if (k === 'KeyF') g.vehicle()
    if (k === 'KeyC') game.changeView()
    if (k === 'KeyT') g.callCar()
    if (k === 'KeyR') {
      if (g.state.driving) g.notice(game.audio.radio())
      else g.action.charge()
    }
    if (k === 'KeyH' && g.state.driving) game.audio.cue('horn', g.state.style)
    if (k === 'KeyQ') g.action.toggle()
    if (k === 'KeyV') g.action.attack(true)
    if (k === 'KeyJ') {
      g.action.firing = true
      g.action.attack()
    }
    if (k === 'Space' && !g.state.driving) g.action.jump()
    game.keys.add(k)
  })
  return release
}
