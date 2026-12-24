import type { Spec } from './specs.ts'
import { fullShift } from './specs.ts'

/** Pull at the wheels as a share of the rated figure, by engine speed. */
export function torque(spec: Spec, rev: number) {
  if (rev > 1.1) return 0
  const pull = 1 + 4 * spec.flex * (rev - rev * rev)
  return rev > 1.03 ? (pull * (1.1 - rev)) / 0.07 : pull
}
/** Drag of a closed throttle, in the same units. */
export const overrun = (rev: number) => 0.12 + 0.2 * Math.min(1.1, rev)

/** The driver's left foot and right hand. Shift points move with the right
 * foot: an easy change at the speeds the gauges are drawn for, a late one when
 * the pedal has been on the floor. */
export class Gearbox {
  /** −1 reverse, 0 neutral, then the forward gears. */
  gear = 0
  /** How hard the car has been driven lately. */
  haste = 0
  private left = 0
  private duration = 1
  private settle = 0

  reset() {
    this.gear = this.haste = this.left = this.settle = 0
  }
  /** Share of the engine that reaches the axle, 0 in the middle of a change. */
  get clutch() {
    if (!this.left) return 1
    const t = 1 - this.left / this.duration
    return Math.max(0, 1 - 1.25 * Math.sin(Math.PI * Math.min(1, t * 1.06)))
  }
  step(spec: Spec, speed: number, gas: number, reverse: boolean, dt: number) {
    this.haste += (gas - this.haste) * (1 - Math.exp(-dt * (gas > this.haste ? 5 : 0.7)))
    this.left = Math.max(0, this.left - dt)
    this.settle = Math.max(0, this.settle - dt)
    if (reverse) {
      this.gear = -1
      this.left = 0
      return
    }
    const { shifts } = spec.engine
    const late = 1 + (fullShift - 1) * this.haste
    if (this.gear <= 0) {
      this.gear = 1
      // Rolling already: straight into the gear that fits.
      while (this.gear <= shifts.length && speed > shifts[this.gear - 1]) this.gear++
      return
    }
    const up = this.gear <= shifts.length ? spec.gates[this.gear - 1] * (late / fullShift) : Infinity
    const down = this.gear > 1 ? shifts[this.gear - 2] * 0.8 * late : -Infinity
    if (speed > up && (!this.settle || speed > up * 1.12)) this.change(spec, 1)
    else if (speed < down && !this.settle) this.change(spec, -1)
  }
  private change(spec: Spec, by: number) {
    this.gear += by
    this.duration = this.left = spec.clutch * (by > 0 ? 1 : 0.7)
    this.settle = spec.clutch + 0.45
  }
}
