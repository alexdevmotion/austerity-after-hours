/** A phone or tablet with no mouse, trackpad or controller connected. */
export const touchOnly = () =>
  matchMedia('(hover: none) and (pointer: coarse)').matches && !navigator.getGamepads?.().some(Boolean)

/** Takes the place of the city on a touchscreen, where nothing would steer it.
 * A browser cannot report a keyboard, so there is always a way past it. */
export function landing(page: HTMLElement, play: () => void) {
  page.innerHTML =
    '<p>You need a keyboard and mouse, or a controller. Touchscreens are still waiting for approval.</p>' +
    '<p>On a computer, open <strong>' +
    location.host +
    '</strong></p><button id="send"></button><button id="anyway">Play anyway</button>'
  const [send, anyway] = page.querySelectorAll('button')
  const share = 'share' in navigator
  send.textContent = share ? 'Send the link' : 'Copy the link'
  send.onclick = async () => {
    try {
      if (share) await navigator.share({ title: document.title, url: location.href })
      else {
        await navigator.clipboard.writeText(location.href)
        send.textContent = 'Link copied'
      }
    } catch {
      // Dismissed or not allowed. The address is still on the page.
    }
  }
  anyway.onclick = play
}
