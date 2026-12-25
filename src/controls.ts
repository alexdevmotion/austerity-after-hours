import { boardPoint } from './render/litoral/checkmate.ts'
import type { Game } from './game.ts'
import { lockMouse, needsCursor } from './mouse.ts'
import { familyKey } from './photo/album.ts'
import { pocketKey } from './life/pocket.ts'
import { preferences, tilt } from './preferences.ts'
import { clamp } from './world.ts'
import {
  mapCapital,
  mapChallenge,
  mapJob,
  mapPoint,
  panMap,
  zoomMap,
  sheetClick,
  nextSheet,
} from './cartography.ts'
import { tapes } from './plan/districts.ts'

const dragHint = 'Drag to look  /  Click to retry mouse lock  /  J to attack'

// Some embedded browsers send an empty physical code for held keys.
export function controlCode(e: KeyboardEvent) {
  if (e.code && e.code !== 'Unidentified') return e.code
  if (e.key === 'Shift') return e.location === 2 ? 'ShiftRight' : 'ShiftLeft'
  if (e.key === 'Control') return e.location === 2 ? 'ControlRight' : 'ControlLeft'
  if (/^[0-9]$/.test(e.key)) return 'Digit' + e.key
  if (e.key === ' ') return 'Space'
  return /^[a-z]$/i.test(e.key) ? 'Key' + e.key.toUpperCase() : e.key
}

/** The typewriter follows the letter on the key instead of its position, so
 * it also works on AZERTY and QWERTZ. On a Cyrillic or Greek layout, which
 * has no such letter, the position counts. */
export function typed(e: KeyboardEvent, code: string) {
  const key = e.key.normalize('NFD')
  return /^[a-z]\p{M}*$/iu.test(key) ? 'Key' + key[0].toUpperCase() : code
}

/** One click captures the mouse. The capture gesture never doubles as an attack.
 * Explicit releases (map, pause, tab switch) and browser Esc both clear held inputs. */
export function bindControls(game: Game) {
  const node = game.view.renderer.domElement
  const map = document.querySelector<HTMLCanvasElement>('#cityMap')!
  const busy = () => !!game.sim.life.moving || needsCursor(game)
  const locked = () => document.pointerLockElement === node
  let captured = locked(),
    restoreLock = false,
    mouse = true,
    drag = false
  let dragged = 0,
    dragStart = 0,
    nextCycle = 0
  let pending: ReturnType<typeof setTimeout> | undefined
  game.sim.dragMode = !node.requestPointerLock
  const clear = () => {
    game.keys.clear()
    game.sim.action.clear()
    game.sim.life.legends.hagi.steady()
    dragStart = 0
    drag = false
  }
  function release() {
    if (game.paused) restoreLock = false
    else if (locked()) restoreLock = true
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
    if (game.paused || game.hud.map || busy()) return
    if (!game.sim.dragMode) game.sim.notice(dragHint, 4)
    game.sim.dragMode = true
  }
  function capture() {
    if (pending !== undefined || locked() || !node.requestPointerLock) return
    // Some embedded browsers neither capture nor raise an error.
    const request = (pending = setTimeout(denied, 1000))
    lockMouse(node, () => {
      if (pending === request) denied()
    })
  }
  function restore() {
    if (!restoreLock || game.paused || game.hud.map || needsCursor(game) || game.sim.plan.cinema.watching) return
    restoreLock = false
    capture()
  }
  if (captured && needsCursor(game)) release()
  document.addEventListener('pointerlockerror', denied)
  document.addEventListener('pointerlockchange', () => {
    const wasLocked = captured
    captured = locked()
    if (captured) {
      clearTimeout(pending)
      pending = undefined
      drag = false
      restoreLock = false
      if (game.paused || game.hud.map || needsCursor(game)) release()
      else {
        game.sim.dragMode = false
        if (game.sim.toast === dragHint) game.sim.toastEnd = 0
      }
    } else if (wasLocked && !game.paused && !game.hud.map && !busy()) {
      clear()
      if (game.photo) game.togglePhoto()
      else if (game.sim.tuning >= 0) game.sim.tuning = -1
      else game.pause()
    }
  })
  node.addEventListener('pointerdown', (e) => {
    mouse = !e.pointerType || e.pointerType === 'mouse'
    if (game.paused || game.hud.map || e.button !== 0) return
    const guest = game.sim.life.legends.active
    if (guest) {
      if (!locked() && mouse) capture()
      else guest.trigger?.(true)
      return
    }
    const h = game.sim.life.holiday
    if (!h?.active) return
    if (h.chess) {
      const r = node.getBoundingClientRect()
      if (!r.width || !r.height) return
      const at = boardPoint(game.view.camera, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
      if (at >= 0) {
        h.chess.select(at)
        game.sim.cue('key')
      }
    } else if (h.match) h.match.tap(h.match.flight?.move === 'spike' ? 'KeyV' : 'KeyJ')
  })
  node.addEventListener('contextmenu', (e) => e.preventDefault())
  node.addEventListener('mousedown', (e) => {
    if (!mouse) return
    if (game.sim.life.mountain?.ride && e.button === 0 && !game.paused) {
      drag = true
      dragStart = 0
      return
    }
    if (game.paused || game.hud.map || busy()) return
    if (game.establishing > 0) {
      game.endIntro()
      if (!locked()) capture()
      return
    }
    if (game.sim.plan.cinema.watching) return
    if (game.transmission?.ending) return game.skipCredits()
    if (e.button === 1 && !game.photo) {
      e.preventDefault()
      game.sim.action.sight.toggle(game.sim)
      return
    }
    if (!locked() && typeof node.requestPointerLock === 'function' && (!game.sim.dragMode || e.button === 0)) {
      // A temporary denial (including the browser's Escape cooldown) must
      // never strand the player in drag mode. A retry stays a safe click.
      if (e.button === 0) {
        drag = true
        dragStart = dragged = 0
      }
      capture()
      return
    }
    const a = game.sim.action
    if (e.button === 0 && !locked()) {
      drag = true
      dragStart = performance.now()
      dragged = 0
      return
    }
    if (game.photo || game.sim.life.metro) return
    if (game.sim.life.aquatics?.active) {
      if (e.button === 0) game.sim.life.aquatics.key('KeyJ')
      return
    }
    if (e.button === 2) a.holdAim = true
    if (e.button === 0) a.press()
  })
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) game.sim.life.legends.active?.trigger?.(false)
    if (e.button === 0) {
      if (
        drag &&
        dragStart &&
        game.sim.dragMode &&
        !game.photo &&
        !game.paused &&
        !game.hud.map &&
        dragged < 6 &&
        performance.now() - dragStart < 350
      )
        game.sim.life.aquatics?.active ? game.sim.life.aquatics.key('KeyJ') : game.sim.action.attack()
      dragStart = 0
      drag = false
      game.sim.action.firing = false
    }
    if (e.button === 2) game.sim.action.holdAim = false
  })
  document.addEventListener('mousemove', (e) => {
    const mountain = game.sim.life.mountain
    if (mountain?.ride && !game.paused && (locked() || drag)) {
      const speed = preferences.lookSpeed
      mountain.look(-e.movementX * 0.003 * speed, e.movementY * 0.0027 * speed * tilt())
      return
    }
    const guest = game.sim.life.legends.active
    if (guest && !game.paused && !game.hud.map) {
      if (locked() || drag)
        guest.look?.(
          -e.movementX * 0.0031 * preferences.lookSpeed,
          e.movementY * 0.0028 * preferences.lookSpeed * tilt()
        )
      return
    }
    if (game.sim.plan.cinema.watching) return
    if ((!locked() && !drag) || game.paused || game.hud.map || busy() || game.establishing > 0) return
    const g = game.sim
    if (drag) dragged += Math.hypot(e.movementX, e.movementY)
    const sensitivity = preferences.lookSpeed * (g.action.aiming ? 0.00165 : 0.0031)
    g.viewYaw -= e.movementX * sensitivity
    const walk = !game.photo && !g.state.driving && (g.firstPerson || !!g.life.metro)
    g.pitch = clamp(
      g.pitch + e.movementY * sensitivity * 0.9 * tilt(),
      walk ? -1.27 : -0.97,
      game.photo || walk ? 1.32 : 0.96
    )
    if (e.movementX || e.movementY) g.orbit = 2.1
  })
  node.addEventListener('wheel', (e) => {
    if (game.paused || game.hud.map || game.establishing > 0 || busy() || !e.deltaY || e.ctrlKey) return
    if (game.photo) {
      if (e.shiftKey) game.zoom = clamp(game.zoom + e.deltaY * 0.004, 0.44, 5)
      else game.club.wheel(e.deltaY, game.sim)
    } else if (game.sim.action.ready && performance.now() >= nextCycle) {
      game.sim.action.cycle(e.deltaY)
      nextCycle = performance.now() + 135
    }
  })
  function toggleMap() {
    const g = game.sim
    game.hud.map = !game.hud.map
    if (game.hud.map) release()
    else {
      const focused = document.activeElement as HTMLElement | null
      if (focused?.closest?.('#map')) focused.blur()
      game.hud.book?.close()
      game.audio.endTape?.()
      clear()
      restore()
    }
    game.drawHud()
    game.audio.update(0, g.time, 0, false, false, 0, false, game.hud.map)
  }
  function mapCommand(cmd: string) {
    if (!game.hud.map) return
    if (cmd === 'back') {
      toggleMap()
      return
    }
    const g = game.sim
    game.hud.book.choose(g, cmd)
    if (g.life.moving) return toggleMap()
    const t = tapes.find((t) => t.id === cmd)
    if (t && g.plan.archive.done.has(t.id)) game.audio.activity('tape', t.n, true)
    else {
      game.audio.endTape()
      game.audio.cue('ping')
    }
    game.drawHud()
  }
  document.querySelector('#map')!.addEventListener('click', (event) => {
    const cmd = (event.target as HTMLElement).closest<HTMLElement>('[data-map]')?.dataset.map
    if (cmd) mapCommand(cmd)
  })
  const sheet = document.querySelector<HTMLElement>('#lifeForm')!
  sheet.addEventListener('focusin', (event) => {
    const life = game.sim.life
    const row = (event.target as HTMLElement).dataset.choice
    if (row !== undefined && life.panel !== 'clothes' && life.form?.choices[Number(row)])
      life.selected = Number(row)
  })
  let turning: number | undefined
  sheet.addEventListener('pointerdown', (e) => {
    if (
      game.paused ||
      game.sim.life.panel !== 'clothes' ||
      e.button !== 0 ||
      (e.target as Element).closest('.docket')
    )
      return
    turning = e.pointerId
    sheet.setPointerCapture(e.pointerId)
  })
  sheet.addEventListener('lostpointercapture', () => (turning = undefined))
  sheet.addEventListener('pointermove', (e) => {
    const life = game.sim.life
    if (game.paused || life.panel !== 'clothes' || !life.form) return
    if (e.pointerId === turning) life.rotation += e.movementX * 0.0175
  })
  sheet.addEventListener('click', (event) => {
    const life = game.sim.life
    if (game.paused || !life.panel) return
    if (life.panel === 'broadcast') {
      const code = (event.target as Element).closest<HTMLElement>('[data-tv]')?.dataset.tv
      if (code) {
        life.key(code)
        clear()
        restore()
        game.drawHud()
      }
      return
    }
    const action = (event.target as Element).closest<HTMLElement>('[data-choice]')?.dataset.choice
    if (action === undefined) return
    if (action === 'close') life.close()
    else if (action === 'wear' && life.panel === 'clothes') life.select(life.selected, true)
    else life.select(Number(action))
    clear()
    restore()
    game.drawHud()
  })
  document.querySelector('#factoryShift')!.addEventListener('click', (event) => {
    const life = game.sim.life
    const key = (event.target as Element).closest<HTMLElement>('[data-press]')?.dataset.press
    if (game.paused || !life.shift || !key) return
    life.key(key)
    game.drawHud()
  })
  document.querySelector('#workbench')!.addEventListener('click', (event) => {
    if (game.paused || !game.sim.plan.panel) return
    const node = (event.target as HTMLElement).closest<HTMLElement>('button')
    if (!node) return
    const plan = game.sim.plan
    if (node.dataset.dial) plan.rotate(Number(node.dataset.dial))
    else if (node.dataset.key) plan.key(node.dataset.key)
    if (!plan.panel) {
      game.audio.endTape()
      restore()
    }
    game.drawHud()
  })
  // Dragging a zoomed map pans the paper. Suppress the synthetic click
  // after a drag so it cannot change the route or select a street job.
  let pan: { id: number; x: number; y: number } | undefined,
    moved = false
  map.addEventListener(
    'wheel',
    (e) => {
      if (!game.hud.map || e.ctrlKey || !e.deltaY) return
      e.preventDefault()
      const r = map.getBoundingClientRect()
      if (!r.width || !r.height) return
      const delta = e.deltaMode ? e.deltaY * 26 : e.deltaY
      zoomMap(
        map,
        Math.exp(-clamp(delta, -160, 160) * 0.0032),
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height
      )
      game.drawHud()
    },
    { passive: false }
  )
  map.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary || !game.hud.map) return
    moved = false
    pan = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  map.onpointermove = (e) => {
    if (!pan || pan.id !== e.pointerId || !(e.buttons & 1)) return
    const dx = e.clientX - pan.x,
      dy = e.clientY - pan.y
    if (!moved && Math.hypot(dx, dy) < 4) return
    const r = map.getBoundingClientRect()
    if (!r.width || !r.height) return
    if (!panMap(map, dx / r.width, dy / r.height)) return
    if (!moved) map.setPointerCapture(e.pointerId)
    moved = true
    pan.x = e.clientX
    pan.y = e.clientY
    game.drawHud()
  }
  map.onpointerup = map.onpointercancel = () => {
    pan = undefined
  }
  map.onclick = (e) => {
    if (moved) {
      moved = false
      return
    }
    const rect = map.getBoundingClientRect()
    // A replay replaces the atlas, sometimes between a gesture and its
    // click. There is no map coordinate at a hidden, zero-sized canvas.
    if (!game.hud.map || !rect.width || !rect.height) return
    const g = game.sim
    const x = (e.clientX - rect.left) / rect.width,
      y = (e.clientY - rect.top) / rect.height
    if (sheetClick(map, x, y)) {
      game.audio.cue('paper')
      game.drawHud()
      return
    }
    const stop = mapCapital(map, x, y)
    if (stop) return mapCommand('stop-' + stop)
    const id = mapJob(map, x, y)
    if (id) {
      mapCommand(id)
      return
    }
    const challenge = mapChallenge(map, x, y)
    if (challenge) return mapCommand('night-' + challenge)
    if (g.raceIndex >= 0 || g.plan.ride || g.plan.restricted) return
    g.plan.track(null)
    g.waypoint = mapPoint(map, x, y)
    game.audio.cue('ping')
    game.drawHud()
  }
  map.oncontextmenu = (e) => {
    e.preventDefault()
    game.sim.plan.track(null)
    game.drawHud()
  }
  window.addEventListener('blur', () => {
    clear()
    // The map and the camera already hold the street still.
    if (!game.hud.map && !game.photo) game.pause()
  })
  window.addEventListener('storage', (event) => {
    if (event.key === pocketKey || event.key === familyKey || event.key === null) game.sim.life.refresh()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) game.pause()
    else game.sim.life.refresh()
  })
  window.addEventListener('pagehide', () => {
    if (!game.paused) game.sim.save(game.sim.state)
  })
  window.addEventListener('keyup', (e) => {
    const k = controlCode(e)
    game.keys.delete(k)
    game.sim.life.legends.active?.release?.(k)
    if (k === 'KeyJ') game.sim.action.firing = false
    if (k === 'KeyG') game.sim.action.block(false)
  })
  window.addEventListener('keydown', (e) => {
    if (game.paused || e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey) return
    const g = game.sim,
      k = controlCode(e)
    // The press dismisses the TV cutaway. A second press belongs to Ilie.
    if (game.transmission?.ending) {
      e.preventDefault()
      if (!e.repeat) game.skipCredits()
      return
    }
    // Let a Tab-focused control handle Enter and Space. In particular,
    // choosing a stop must never buy a ticket to the previous selection.
    const focus = document.activeElement as HTMLElement | null
    if (focus?.matches?.('#hud button')) {
      if (['Enter', 'NumpadEnter', 'Space'].includes(k)) {
        if (e.repeat) e.preventDefault()
        return
      }
      if (k.startsWith('Arrow')) focus.blur()
    }
    if (
      k === 'Tab' &&
      !game.hud.map &&
      !game.photo &&
      !g.life.active &&
      !g.plan.panel &&
      !focus?.closest?.('button,dialog')
    ) {
      // Nothing on the street can be focused, so the browser would hand the
      // keyboard to its own toolbar while the city carries on.
      e.preventDefault()
      if (!e.repeat) g.action.sight.toggle(g)
      return
    }
    if (k.startsWith('Arrow') || k === 'Space') e.preventDefault()
    if (e.repeat) return
    if (game.establishing > 0) {
      game.endIntro()
      // Skip keys stop at the street. An action deliberately requested
      // during the camera move should work on the first press.
      if (['Escape', 'Enter', 'NumpadEnter', 'Space'].includes(k)) return
    }
    if (!game.hud.map && g.life.mountain?.ride && k.startsWith('Arrow')) {
      e.preventDefault()
      game.keys.add(k)
      return
    }
    if (!game.hud.map && g.life.holiday?.match) {
      e.preventDefault()
      if (k.startsWith('Arrow') || ['KeyA', 'KeyW', 'KeyS', 'KeyD'].includes(k)) game.keys.add(k)
      else g.life.key(k)
      if (!g.life.holiday.match) clear()
      return
    }
    const guest = g.life.legends.active
    if (guest && !game.hud.map) {
      e.preventDefault()
      if (guest.holds(k)) game.keys.add(k)
      else g.life.key(k)
      if (!guest.active) {
        clear()
        restore()
      }
      game.drawHud()
      return
    }
    if (!game.hud.map && g.life.busy) {
      e.preventDefault()
      g.life.key(k)
      clear()
      restore()
      game.drawHud()
      return
    }
    const cinema = g.plan.cinema
    if (cinema.watching && !game.hud.map) {
      if (k === 'KeyX' || k === 'Escape') {
        cinema.leave()
        clear()
      } else if (k === 'KeyM') {
        cinema.leave()
        toggleMap()
      } else if (cinema.tuning) {
        if (k === 'ArrowLeft' || k === 'KeyA') cinema.adjust(-1)
        if (k === 'ArrowRight' || k === 'KeyD') cinema.adjust(1)
      } else if (k === 'KeyE') cinema.interact()
      else if (['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) {
        cinema.leave()
        game.keys.add(k)
      }
      return
    }
    if (g.plan.panel) {
      e.preventDefault()
      g.plan.key(g.plan.panel.kind === 'press' ? typed(e, k) : k)
      if (!g.plan.panel) {
        game.audio.endTape()
        clear()
        restore()
      }
      game.drawHud()
      return
    }
    if (g.life.metro?.peek) {
      e.preventDefault()
      g.life.metro.key(k)
      clear()
      restore()
      game.drawHud()
      return
    }
    if (
      g.life.aquatics?.active &&
      !game.photo &&
      !game.hud.map &&
      !['Escape', 'KeyP', 'KeyM', 'KeyH', 'KeyC'].includes(k)
    ) {
      e.preventDefault()
      if (/^Key[WASD]$|^Arrow|^Shift|^Space$/.test(k)) game.keys.add(k)
      else g.life.aquatics.key(k)
      if (!g.life.aquatics.active) clear()
      return
    }
    if (g.life.metro && !game.photo && k !== 'KeyP' && k !== 'Escape') {
      e.preventDefault()
      if (k === 'KeyL') {
        g.strolling = !g.strolling
        g.life.metro.say(g.strolling ? 'Walking   /   L to jog   ·   Shift to sprint' : 'Jogging   /   L to walk')
      } else if (k === 'KeyH' && g.pocket.book.radio) {
        if (e.shiftKey) {
          g.life.broadcast = true
          g.life.metro.say(game.audio.radio(false, true))
        } else {
          g.life.toggleRadio()
          g.life.metro.say(g.life.broadcast ? 'Radio Plan   /   Shift H   Next song' : 'Radio oprit')
        }
      } else if (/^Key[WASD]$|^Arrow|^Shift/.test(k)) game.keys.add(k)
      else {
        g.life.metro.key(k)
        if (g.life.metro?.peek) release()
      }
      return
    }
    if (k === 'Escape' && g.tuning >= 0) {
      g.tuning = -1
      return
    }
    if (
      (k === 'KeyB' || (k === 'KeyE' && g.life.boarding && g.prompt().startsWith('B|'))) &&
      !game.hud.map &&
      !game.photo &&
      !g.state.driving &&
      g.tuning < 0
    ) {
      toggleMap()
      mapCommand('capital')
      return
    }
    if ((k === 'KeyM' || (k === 'Escape' && game.hud.map)) && !game.photo && g.tuning < 0) {
      toggleMap()
      return
    }
    if (game.hud.map) {
      if (k === 'KeyZ' && game.hud.book?.page === 'capital') {
        e.preventDefault()
        nextSheet(map)
        game.audio.cue('paper')
        game.drawHud()
        return
      }
      const zoomIn = k === 'Equal' || k === 'NumpadAdd' || k === '+'
      const zoomOut = k === 'Minus' || k === 'NumpadSubtract' || k === '-'
      if (zoomIn || zoomOut || k === 'Home') {
        e.preventDefault()
        zoomMap(map, zoomIn ? 1.5 : zoomOut ? 1 / 1.5 : 0)
        game.drawHud()
        return
      }
      if (game.hud.book?.key(g, k)) {
        e.preventDefault()
        if (g.life.moving) return toggleMap()
        const n = Number(k.replace(/^(Digit|Numpad)/, ''))
        if (game.hud.book.page === 'tapes' && n && g.plan.archive.done.has(tapes[n - 1]?.id))
          game.audio.activity('tape', n, true)
        else game.audio.endTape()
        game.drawHud()
      }
      return
    }
    if (game.photo && k !== 'KeyP' && (k !== 'Escape' || game.club?.album)) {
      e.preventDefault()
      if (k.startsWith('Arrow') || k === 'KeyW' || k === 'KeyS') game.keys.add(k)
      if (game.club.key(k, g) === 'pinned') {
        clear()
        game.togglePhoto()
      }
      if (game.club.album) release()
      else restore()
      return
    }
    if ((k === 'KeyP' || (k === 'Escape' && game.photo)) && g.tuning < 0) {
      clear()
      game.togglePhoto()
      restore()
      return
    }
    if (game.photo) return
    if ((k === 'Enter' || k === 'NumpadEnter') && g.night.canRetry) {
      e.preventDefault()
      clear()
      game.testDrive(g.startStyle, g.driveMode, false, g.night.quick)
      game.resume(false)
      return
    }
    if ((k === 'Enter' || k === 'NumpadEnter') && g.plan.retry) {
      e.preventDefault()
      clear()
      game.testDrive(g.startStyle, g.driveMode, false, g.plan.retry)
      game.resume(false)
      return
    }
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
    if (k === 'Space' && g.life.sunday.phase === 'queue') {
      e.preventDefault()
      g.life.sunday.advance()
      return
    }
    if (k === 'KeyI' && g.tuning < 0) {
      g.life.bag()
      if (g.life.panel) {
        release()
        game.drawHud()
      }
      return
    }
    if (k === 'KeyE') {
      g.interact()
      if (g.plan.cinema.watching) clear()
      if (g.plan.panel || g.life.panel || g.life.family.active) {
        release()
        game.drawHud()
      }
      return
    }
    if (g.tuning >= 0) return
    if (k === 'KeyF') g.vehicle(game.keys)
    if (k === 'KeyC') game.changeView()
    if (k === 'KeyL' && !g.state.driving && !g.transfer) {
      g.strolling = !g.strolling
      g.notice(g.strolling ? 'Walking   /   L to jog   ·   Shift to sprint' : 'Jogging   /   L to walk', 1.8)
      return
    }
    if (k === 'KeyT') g.callCar()
    if (k === 'KeyR') {
      if (g.state.driving) g.notice(game.audio.radio(false, e.shiftKey))
      else g.action.charge()
    }
    if (k === 'KeyH' && !g.state.driving && g.pocket.book.radio) {
      if (e.shiftKey) {
        g.life.broadcast = true
        g.notice(game.audio.radio(false, true))
      } else g.life.toggleRadio()
      return
    }
    if (k === 'KeyH' && g.state.driving) {
      if (e.shiftKey && g.policeCar) return g.toggleSiren()
      game.audio.cue('horn', g.state.style)
      g.plan.horn()
    }
    if (k === 'KeyX') {
      if (g.life.mountain?.rally) g.life.mountain.abandon()
      else if (g.life.holding && !g.life.queue && g.waypoint) g.plan.track(null)
      else if (g.life.sunday.phase || g.life.queue || g.life.holding || g.life.plate >= 0) g.life.cancel()
      else if (g.night.active) g.night.cancel()
      else if (g.plan.ride) g.plan.cancel('Run cancelled')
      else if (g.raceIndex >= 0) g.cancelRace()
      else if (g.pin) g.plan.track(null)
    }
    if (k === 'KeyU' && !g.state.driving && g.plan.archive.radio) g.notice(game.audio.radio(true))
    if (k === 'KeyY' && g.plan.archive.done.has('viteza')) {
      g.plan.vhs = !g.plan.vhs
      g.notice(g.plan.vhs ? 'REC   /   VHS-C' : 'Live feed', 1.25)
    }
    if (k === 'KeyQ') g.action.toggle()
    if (k === 'KeyV') g.action.attack(true)
    if (k === 'KeyJ') g.action.press()
    if (k === 'KeyG') g.action.block(true)
    if (k === 'KeyZ') g.action.evade(game.keys)
    if (/^(Digit|Numpad)[1-8]$/.test(k)) g.action.equip(Number(k.at(-1)) - 1)
    if (k === 'Space' && !g.state.driving) g.action.jump()
    game.keys.add(k)
  })
  return release
}
