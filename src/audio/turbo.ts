import type { Field, Loop } from './field.ts'

/** Match the pull curve in Powertrain. A shift or a throttle lift dumps
 * the pressure once, then the compressor must spin up before another burst. */
export class Turbo {
  private spool?: Loop
  private pressure = 0
  private nextRelease = 0

  constructor(
    private f: Field,
    private engine: AudioNode
  ) {}

  update(dt: number, boost: number, speed: number, rpm: number, load: number, shifted: boolean) {
    if (!boost || speed <= 0) {
      if (this.pressure > 0) this.spool?.(0, 0.7, 0, 0.064)
      this.pressure = 0
      return
    }
    const now = this.f.ctx.currentTime
    const target = load * Math.min(1, Math.max(0, (speed - 4) / 17))
    const pitch = boost > 0.3 ? 0.85 : 1.12
    if ((shifted || target < this.pressure * 0.57) && this.pressure > 0.26 && now > this.nextRelease) {
      this.f.shot('flutter', now + 0.012, 0.14 + this.pressure * 0.32, 0.32, pitch, this.engine)
      this.pressure *= shifted ? 0.38 : 0.13
      this.nextRelease = now + 0.26
    }
    this.pressure += (target - this.pressure) * (1 - Math.exp(-dt * (target ? 7 : 12)))
    if (!this.spool && this.pressure < 0.01) return
    this.spool ??= this.f.loop('spool', this.engine)
    const rate = pitch * (0.5 + 0.32 * this.pressure + 0.48 * Math.min(1, rpm / 6500))
    this.spool(this.pressure * (0.038 + boost * 0.24), rate, -0.26, 0.051)
  }
}
