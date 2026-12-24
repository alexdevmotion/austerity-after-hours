import { clamp } from '../world.ts'

/** Standard mapping positions, independent of the labels on the plastic. */
export const A = 0,
  B = 1,
  X = 2,
  Y = 3,
  LB = 4,
  RB = 5,
  LT = 6,
  RT = 7,
  View = 8,
  Menu = 9,
  LS = 10,
  RS = 11,
  Up = 12,
  Down = 13,
  Left = 14,
  Right = 15
export type Pad = Pick<Gamepad, 'mapping' | 'axes' | 'buttons' | 'index' | 'connected'>
export const arrows = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']

// A circular dead zone preserves diagonals. A gentler centre gives room
// for walking along a queue and tracking a target at the end of the pier.
export function stick(x: number, y: number, curve = 1.28) {
  const size = Math.hypot(x, y)
  if (!(size > 0.167) || !Number.isFinite(size)) return { x: 0, y: 0 }
  const rate = clamp((size - 0.167) / 0.816, 0, 1) ** curve / size
  return { x: x * rate, y: y * rate }
}
export const pedal = (v: number) => clamp((v - 0.072) / 0.91, 0, 1)
const bit = (n: number) => 1 << n
const shortcuts = [A, B, X, Y, LB, RB, Up, Down, Left, Right].reduce((mask, key) => mask | bit(key), 0)
const mask = (pad: Pad) => {
  let state = 0
  for (let i = 0; i < 16; ++i) {
    const b = pad.buttons[i]
    if (b && (b.pressed || b.value > 0.39)) state |= bit(i)
  }
  return state
}
function active(pad: Pad) {
  return (
    mask(pad) ||
    Math.hypot(pad.axes[0], pad.axes[1]) > 0.27 ||
    Math.hypot(pad.axes[2], pad.axes[3]) > 0.27 ||
    pad.buttons[RT]?.value > 0.16 ||
    pad.buttons[LT]?.value > 0.16
  )
}
const standard = (pad: Pad) => pad.mapping === 'standard' && pad.axes.length >= 4 && pad.buttons.length >= 16
const valid = (pad: Pad | null): pad is Pad => !!pad?.connected && standard(pad)
/** Someone is pressing a button on a pad whose layout the browser doesn't know.
 * Its sticks are no evidence, because an unknown axis can rest anywhere. */
export const strangePad = (pads: ReadonlyArray<Pad | null>) =>
  pads.some((pad) => !!pad?.connected && !standard(pad) && pad.buttons.some((b) => b.pressed))
export function findPad(pads: ReadonlyArray<Pad | null>, last: number) {
  const p = pads[last]
  if (valid(p) && active(p)) return p
  return pads.find((p): p is Pad => valid(p) && !!active(p)) ?? (valid(p) ? p : undefined)
}

export class Buttons {
  private before = 0
  private held = 0
  private locked = 0
  private stickHeld = false
  private previous = ''
  private next = 0
  private viewAt = 0
  private combo = false
  movement = { x: 0, y: 0 }
  look = { x: 0, y: 0 }
  direction = ''
  arrow = ''
  mask = 0
  supply = 0
  reverse = 0
  map = false
  get used() {
    return !!(
      this.mask ||
      this.movement.x ||
      this.movement.y ||
      this.look.x ||
      this.look.y ||
      this.supply ||
      this.reverse
    )
  }
  get centered() {
    return !this.before && !this.locked && !this.used
  }
  get shortcuts() {
    return this.down(View)
  }
  down(i: number) {
    return !!(this.held & bit(i))
  }
  hit(i: number) {
    return !!(this.mask & bit(i))
  }
  clear() {
    this.before = this.held = this.locked = this.mask = 0
    this.reverse = this.supply = 0
    this.movement = { x: 0, y: 0 }
    this.look = { x: 0, y: 0 }
    this.stickHeld = false
    this.previous = this.direction = this.arrow = ''
    this.next = this.viewAt = 0
    this.combo = this.map = false
  }
  // Suppress a held control until it returns to neutral. In particular,
  // stepping out with the throttle held must not fire the equipped weapon.
  suppress() {
    this.locked |= this.held
    // Pressure crosses the accelerator dead zone before the digital
    // button. A half-released photo zoom must not move a parked car.
    if (this.supply) this.locked |= bit(RT)
    if (this.reverse) this.locked |= bit(LT)
    this.supply = this.reverse = 0
    // Keep an approach to a counter from moving its initial selection.
    // Steering, walking and new D-pad presses remain instantaneous.
    this.stickHeld = !!(this.movement.x || this.movement.y)
    this.held = this.mask = 0
    this.map = false
    this.combo = true
    this.previous = ''
  }
  read(pad: Pad, now: number) {
    const current = mask(pad)
    const supply = pedal(pad.buttons[RT]?.value || 0)
    const reverse = pedal(pad.buttons[LT]?.value || 0)
    this.locked &= current | (supply ? bit(RT) : 0) | (reverse ? bit(LT) : 0)
    this.held = current & ~this.locked
    this.mask = this.held & ~this.before
    this.movement = stick(pad.axes[0], pad.axes[1])
    this.look = stick(pad.axes[2], pad.axes[3], 1.72)
    this.supply = this.locked & bit(RT) ? 0 : supply
    this.reverse = this.locked & bit(LT) ? 0 : reverse
    if (this.hit(View)) {
      this.combo = false
      this.viewAt = now
    }
    // Keep an existing accelerator or guard press out of the View chord.
    if (this.down(View) && this.mask & shortcuts) this.combo = true
    this.map = !!(this.before & bit(View)) && !(current & bit(View)) && !this.combo && now - this.viewAt < 520
    this.before = current
    const { x, y } = this.movement
    if (!x && !y) this.stickHeld = false
    const dir = this.down(Up)
      ? 'ArrowUp'
      : this.down(Down)
        ? 'ArrowDown'
        : this.down(Left)
          ? 'ArrowLeft'
          : this.down(Right)
            ? 'ArrowRight'
            : this.stickHeld || Math.max(Math.abs(x), Math.abs(y)) < 0.43
              ? ''
              : Math.abs(x) > Math.abs(y)
                ? x < 0
                  ? 'ArrowLeft'
                  : 'ArrowRight'
                : y < 0
                  ? 'ArrowUp'
                  : 'ArrowDown'
    this.direction = dir
    this.arrow = ''
    if (dir && (dir !== this.previous || now >= this.next)) {
      this.arrow = dir
      this.next = now + (dir === this.previous ? 132 : 378)
    }
    this.previous = dir
  }
}
