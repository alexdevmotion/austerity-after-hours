import type { Game } from '../game.ts'
import { paperCursor, zoomMap } from '../cartography.ts'
import { A, B, LB, LT, LS, RS, Menu, RB, RT, X, Y, type Buttons } from './pad.ts'

/** One-shot commands use the same event path as a keyboard and the same
 * focus rules as clickable controls. Continuous controls stay in PlayerKeys. */
export function tap(code: string, shiftKey = false) {
  const key =
    code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code.replace(/^Digit/, '')
  const target = document.activeElement ?? window
  const send = (type: string) =>
    target.dispatchEvent(new KeyboardEvent(type, { code, key, shiftKey, bubbles: true, cancelable: true }))
  const accepted = send('keydown')
  send('keyup')
  // Synthetic Enter has no native button activation.
  if (accepted && code === 'Enter' && target === document.activeElement && target instanceof HTMLButtonElement)
    target.click()
}

const controls = (query: string) => Array.from(document.querySelectorAll<HTMLButtonElement>(query))
const focus = (node?: HTMLButtonElement) => {
  if (!node) return
  node.focus({ preventScroll: true })
  node.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
function cycle(list: HTMLButtonElement[], index: number, d: number) {
  return list[(index + (index < 0 && d <= 0 ? 1 : d) + list.length) % list.length]
}

export function menu(p: Buttons) {
  if (!p.arrow && !p.mask) return
  const dialog = document.querySelector<HTMLDialogElement>('dialog[open]')
  if (p.hit(B) || p.hit(Menu)) {
    if (dialog?.oncancel) dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    else tap('Escape')
    return
  }
  if (document.querySelector('#showroom:not([hidden])')) {
    if (p.hit(A)) return document.getElementById('driveNow')?.click()
    if (p.hit(X)) return tap('KeyD')
    if (p.hit(Y)) return tap('KeyX')
    if (p.hit(LB) || p.hit(RB)) {
      const modes = controls('#conditions button')
      cycle(
        modes,
        modes.findIndex((b) => b.getAttribute('aria-pressed') === 'true'),
        p.hit(LB) ? -1 : 1
      )?.click()
      return
    }
  }
  if (p.hit(Y) && document.querySelector('#jobs:not([hidden])')) return tap('KeyG')
  if (p.arrow) tap(p.arrow)
  if (p.hit(A)) tap('Enter')
}

export function map(game: Game, p: Buttons, dt: number) {
  if (p.hit(B)) {
    const eject = document.querySelector<HTMLButtonElement>('#replay:not([hidden]) button[data-map="tapes"]')
    if (eject) return eject.click()
  }
  if (p.map || p.hit(B) || p.hit(Menu)) return tap('Escape')
  if (p.hit(X)) return tap('KeyX')
  if (p.look.x || p.look.y || p.hit(LS) || p.hit(RS) || p.hit(LT) || p.hit(RT)) {
    const canvas = document.querySelector<HTMLCanvasElement>('#atlas:not([hidden]) #cityMap')
    if (!canvas || !canvas.clientWidth || !canvas.clientHeight) return
    const { u, v } = paperCursor(canvas, p.look.x * dt * 0.74, p.look.y * dt * 0.74, p.hit(LS))
    if (p.hit(LT) || p.hit(RT)) zoomMap(canvas, p.hit(RT) ? 1.5 : 1 / 1.5, u, v)
    game.drawHud()
    if (p.hit(RS)) {
      const r = canvas.getBoundingClientRect()
      canvas.dispatchEvent(
        new MouseEvent('click', { clientX: r.left + u * r.width, clientY: r.top + v * r.height })
      )
      return
    }
  }
  if (p.hit(LB) || p.hit(RB)) {
    const tabs = controls('#tabs button').filter(
      (b) => !b.disabled && (b.dataset.map !== 'protocol' || game.archive.complete)
    )
    cycle(
      tabs,
      tabs.findIndex((b) => b.dataset.map === game.hud.book.page),
      p.hit(LB) ? -1 : 1
    )?.click()
    return
  }
  if (game.hud.book.page === 'capital') {
    if (p.hit(Y)) return tap('KeyT')
    if (p.arrow) tap(p.arrow)
    if (p.hit(A)) tap('KeyE')
    return
  }
  if (p.hit(Y)) return tap('KeyB')
  if (!p.arrow && !p.hit(A)) return
  const choices = controls('#pages button[data-map]:not(:disabled), #replay button[data-map]').filter(
    (b) => b.offsetWidth > 0
  )
  const i = choices.indexOf(document.activeElement as HTMLButtonElement)
  if (p.arrow) focus(cycle(choices, i, /Up|Left/.test(p.arrow) ? -1 : 1))
  else if (i >= 0) choices[i].click()
  else focus(choices.find((b) => b.getAttribute('aria-pressed') === 'true') ?? choices[0])
}

// The printing press uses its visible QWERTY keyboard, including wrong
// letters and the censor's timer. Moving the cursor does not type a letter.
export function typewriter(p: Buttons) {
  const rows = Array.from(document.querySelectorAll('#workbench .key-row'), (row) =>
    Array.from(row.querySelectorAll('button'))
  )
  if (!rows.length) return
  let row = rows.findIndex((r) => r.includes(document.activeElement as HTMLButtonElement))
  let col = row < 0 ? 0 : rows[row].indexOf(document.activeElement as HTMLButtonElement)
  if (row < 0) row = 0
  if (p.arrow === 'ArrowLeft') col = (col + rows[row].length - 1) % rows[row].length
  if (p.arrow === 'ArrowRight') col = (col + 1) % rows[row].length
  if (p.arrow === 'ArrowDown' || p.arrow === 'ArrowUp') {
    row = (row + (p.arrow === 'ArrowUp' ? -1 : 1) + rows.length) % rows.length
    col = Math.min(col, rows[row].length - 1)
  }
  const key = rows[row][col]
  if (document.activeElement !== key) focus(key)
  if (p.hit(A)) key.click()
}
