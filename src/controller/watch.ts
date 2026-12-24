import type { Game } from '../game.ts'
import { Buttons, findPad, strangePad } from './pad.ts'
import { Haptics } from './haptics.ts'
import { menu } from './menu.ts'
import { Controller, padMode } from './play.ts'
import { padHints } from './hints.ts'

/** One shared reader keeps the same device from the title into a drive.
 * An inactive or blocked Gamepad API leaves keyboard-only pages alone. */
export function watchController(current: () => Game | undefined) {
  if (typeof navigator.getGamepads !== 'function') return
  const p = new Buttons(),
    driver = new Controller(),
    feedback = new Haptics()
  let device = -1,
    lastSlot = -1,
    last = 0,
    mode = '',
    active = false,
    neutral = true
  let previous: Game['sim'] | undefined
  let stranger: 'unseen' | 'pressed' | 'told' = 'unseen'
  const root = document.documentElement
  function shortcuts(show: boolean) {
    if (show && !root.dataset.shortcuts) root.dataset.shortcuts = 'open'
    else if (!show && root.dataset.shortcuts) delete root.dataset.shortcuts
  }
  function release() {
    if (!active) return
    active = false
    feedback.stop()
    driver.release()
    current()?.keys.neutral()
    p.suppress()
    neutral = false
    shortcuts(false)
    padHints(current(), false)
    if (current()?.hud.map) current()?.drawHud()
  }
  function handover(e: Event) {
    if (e.isTrusted) release()
  }
  window.addEventListener('keydown', handover, true)
  window.addEventListener('pointerdown', handover, true)
  window.addEventListener('wheel', handover, true)
  window.addEventListener('mousemove', (e) => {
    if ((document.pointerLockElement || e.buttons) && Math.abs(e.movementX) + Math.abs(e.movementY) > 2)
      handover(e)
  })
  window.addEventListener('blur', release)
  function readController(now: number) {
    if (document.hidden || !document.hasFocus()) {
      release()
      requestAnimationFrame(readController)
      return
    }
    const dt = Math.max(0, Math.min(0.075, (now - last) / 1000))
    last = now
    let pad
    try {
      const pads = navigator.getGamepads()
      pad = findPad(pads, device < 0 ? lastSlot : device)
      if (!pad && stranger === 'unseen' && strangePad(pads)) stranger = 'pressed'
    } catch {
      release()
      return
    } // The embedding page may disable this API.
    requestAnimationFrame(readController)
    const game = current()
    if (stranger === 'pressed' && game && /street|car/.test(padMode(game)) && game.sim.time >= game.sim.toastEnd) {
      stranger = 'told'
      game.sim.notice('Gamepad layout not recognised   /   Use keyboard and mouse', 5)
    }
    if (!pad) {
      if (device !== -1) {
        if (active && game && !game.paused && !game.hud.map && !game.photo) game.pause()
        release()
        p.clear()
        lastSlot = device
        device = -1
        neutral = false
      }
      return
    }
    if (device !== pad.index) {
      release()
      device = pad.index
      p.clear()
      // Reconnecting with a deflected stick must not select or launch
      // another menu item in the pause screen left by the disconnect.
      neutral = lastSlot === -1
    }
    const page = padMode(game)
    if (page !== mode || game?.sim !== previous) {
      driver.release()
      p.suppress()
      mode = page
      previous = game?.sim
    }
    p.read(pad, now)
    if (!neutral) {
      if (p.centered) neutral = true
      return
    }
    active = active || p.used
    if (!active) return
    const loading = document.querySelector('#arrival') !== null
    const sheet = mode === 'street' || mode === 'car' || mode === 'platform'
    shortcuts(!loading && sheet && p.shortcuts)
    if (loading) p.suppress()
    else if (game && !game.paused) driver.play(game, p, dt)
    else menu(p)
    if (loading || !game || game.paused || game.hud.map || game.photo) feedback.stop()
    else feedback.update((pad as Gamepad).vibrationActuator, game.sim, now)
    padHints(game, true)
  }
  requestAnimationFrame(readController)
}
