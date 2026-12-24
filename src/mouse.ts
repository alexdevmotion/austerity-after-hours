import type { Game } from './game.ts'

/** A plain MouseEvent on a menu button can also be a touch or keyboard
 * activation. In that case the preceding pointerdown identifies the device. */
export function mouseActivation(event: MouseEvent & { pointerType?: string }, pressedWith: string) {
  return event.isTrusted && event.detail > 0 && (event.pointerType || pressedWith) === 'mouse'
}

/** Some browsers return void and signal failure only through pointerlockerror. */
export function lockMouse(node: HTMLCanvasElement, failed = () => {}) {
  try {
    node.requestPointerLock?.()?.catch(failed)
  } catch {
    failed()
  }
}

export function needsCursor(game: Game) {
  const { life, plan } = game.sim
  // Travel freezes the camera, but the ticket click is our last user
  // gesture before the destination. The cursor can return to the game now.
  return (
    !!plan.panel ||
    (life.busy && !life.moving && !life.legends.active) ||
    !!life.metro?.peek ||
    (game.photo && game.club.album)
  )
}
