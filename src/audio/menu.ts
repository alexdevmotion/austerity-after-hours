import type { Sound } from '../audio.ts'

const menus = '#menu, #showroom, #jobs, #capital, #afterDark, #meritCabinet'

/** A tick for each row the highlight crosses and a thump for the choice. The
 * menus move focus for mouse, keys and gamepad alike, so one listener hears
 * all of them. Focus that a page sets for itself as it opens stays quiet. */
export function menuSounds(sound: Sound) {
  const menuOf = (node: EventTarget | null) => (node instanceof HTMLButtonElement ? node.closest(menus) : null)
  document.addEventListener('focusin', (event) => {
    const menu = menuOf(event.target)
    if (menu && menu === menuOf(event.relatedTarget)) sound.menu('focus')
  })
  document.addEventListener(
    'click',
    (event) => {
      if (event.target instanceof Element && menuOf(event.target.closest('button'))) sound.menu('confirm')
    },
    true
  )
  const gestures = ['pointerdown', 'keydown'] as const
  const wake = (event: Event) => {
    if (!event.isTrusted) return
    for (const type of gestures) window.removeEventListener(type, wake, true)
    sound.wake()
  }
  for (const type of gestures) window.addEventListener(type, wake, true)
}
