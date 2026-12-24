import type { ChassisState } from '../dynamics/contract.ts'

const clamp = (x: number) => Math.min(1, Math.max(0, x))

/** What the four corners of the player's car sound like this frame. */
export type TyreSound = {
  /** Rubber singing on something hard, 0 to 1. A rolling tyre near its limit
   * whines before it lets go, a locked one howls lower. */
  squeal: number
  pitch: number
  /** Where it comes from, −1 left to 1 right. */
  pan: number
  /** Loose material torn up by a slipping tread, 0 to 1. */
  grit: number
  /** A blow through the suspension, 0 to 1, and its side. */
  thump: number
  side: number
}

/** Listens to a `ChassisState`, frame by frame. Knows nothing of the mixer. */
export class TyreEar {
  readonly sound: TyreSound = { squeal: 0, pitch: 1, pan: 0, grit: 0, thump: 0, side: 0 }
  private readonly travel = [0, 0, 0, 0, 0, 0]
  /** Seconds each wheel has hung in the air. */
  private readonly flight = [0, 0, 0, 0, 0, 0]
  private quiet = 0.3

  read(chassis: ChassisState, dt: number) {
    const out = this.sound
    let squeal = 0,
      pan = 0,
      grit = 0,
      whine = 0,
      thump = 0,
      side = 0
    this.quiet = Math.max(0, this.quiet - dt)
    const rate = 1 / Math.max(dt, 0.004)
    for (let i = 0; i < chassis.wheels.length; i++) {
      const p = chassis.wheels[i]
      const hand = i % 2 ? 1 : -1
      const slide = Math.hypot(p.slideX, p.slideZ)
      if (p.grounded) {
        const hard = p.surface === 'asphalt' || p.surface === 'cobble' || p.surface === 'rail'
        const bite = clamp((p.slip - 0.86) / 1.1) * clamp((slide - 0.5) / 4)
        if (hard) {
          // Water lubricates the tread long before it shows as spray.
          const cry = bite * (1 - 0.86 * clamp(p.wet * 1.7)) * (p.surface === 'cobble' ? 0.6 : 1)
          squeal += cry
          pan += cry * hand
          // Sideways slip sings higher than a locked wheel.
          whine += cry * (Math.abs(p.slideZ) / (slide + 0.01))
        } else grit = Math.max(grit, clamp((p.slip - 0.7) / 1.6) * clamp(slide / 5))
      }
      const jolt = (p.compression - this.travel[i]) * rate
      this.travel[i] = p.compression
      const landing = p.grounded ? this.flight[i] : 0
      this.flight[i] = p.grounded ? 0 : this.flight[i] + dt
      const blow = Math.max(
        clamp((Math.abs(jolt) - 0.55) / 1.6),
        clamp((p.compression - 0.075) / 0.05) * clamp(jolt / 0.3),
        clamp((landing - 0.08) * 3)
      )
      if (blow > thump) {
        thump = blow
        side = hand
      }
    }
    out.squeal = clamp(squeal * 0.62)
    out.pan = squeal > 0.01 ? (pan / squeal) * 0.45 : 0
    out.pitch = 0.82 + 0.26 * (squeal > 0.01 ? whine / squeal : 0) + 0.1 * out.squeal
    out.grit = grit
    // One knock at a time: four wheels cross a kerb within a tenth of a second.
    out.thump = !this.quiet && thump > 0.08 ? thump : 0
    out.side = side
    if (out.thump) this.quiet = 0.085
    return out
  }
}
