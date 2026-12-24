/** Where a lean becomes a fall, in radians. */
export const tipping = 0.44
const grip = 5.6
const damping = 1.15

/** A gymnast on ten centimetres of wood, as an inverted pendulum. A lean feeds
 * itself, the ankles add a tremble, and the player pushes back. Everything is
 * odd in `lean`, `push` and `sign`, so neither side of the beam is easier. */
export class Balance {
  /** Radians from upright, positive to the south. */
  lean = 0
  /** Radians per second. */
  spin = 0
  private clock = 0
  /** ±1 chooses which way the first tremble goes. */
  sign = 1

  reset(sign = 1) {
    this.lean = this.spin = this.clock = 0
    this.sign = sign
  }
  shove(speed: number) {
    this.spin += speed
  }
  /** `push` is −1…1. `calm` is 0…1 and stills the tremble. */
  step(dt: number, push: number, tip: number, tremble: number, calm: number) {
    this.clock += dt
    const t = this.clock
    const ankles =
      this.sign * (Math.sin(t * 1.9 + 0.4) + 0.62 * Math.sin(t * 3.7 + 1.1) + 0.35 * Math.sin(t * 7.3)) * tremble
    const pull = tip * Math.sin(this.lean) * 1.0
    this.spin += (pull + push * grip + ankles * (1 - 0.72 * calm) - damping * this.spin) * dt
    this.lean += this.spin * dt
  }
  /** Hands down or in flight, the body squares itself up. */
  gather(dt: number) {
    const k = Math.exp(-dt * 5)
    this.lean *= k
    this.spin *= k
  }
  get lost() {
    return Math.abs(this.lean) >= tipping
  }
}
