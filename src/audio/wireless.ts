import type { Wireless } from '../life/wireless.ts'
import type { Field } from './field.ts'
import type { Earshot } from './locations.ts'
import { Take } from './program.ts'

/** One small paper cone, facing into the sitting room. The shortwave
 * circuit loses more bass and has a little slow fading on the carrier. */
export class Gloria {
  private radio?: Wireless
  private revision = -1
  private take: Take
  private level: GainNode
  private pan: StereoPannerNode
  private low: BiquadFilterNode
  private high: BiquadFilterNode
  constructor(private f: Field) {
    this.pan = f.ctx.createStereoPanner()
    this.pan.connect(f.space)
    this.level = f.bus(this.pan, 0)
    this.low = f.ctx.createBiquadFilter()
    this.low.Q.value = -1
    this.low.connect(this.level)
    this.high = f.ctx.createBiquadFilter()
    this.high.type = 'highpass'
    this.high.connect(this.low)
    this.take = new Take(f, this.high, 0.012)
  }

  pause() {
    if (!this.radio) return
    this.radio.connect()
    this.radio = undefined
    this.take.stop(true)
  }

  update(radio: Wireless | undefined, ear: Earshot) {
    if (this.radio !== radio || radio?.revision !== this.revision) this.pause()
    if (!radio?.channel || radio.finished) return this.pause()
    const f = this.f,
      now = f.ctx.currentTime
    const clip = radio.station.music
    const news = clip === 'shortwave'
    if (news ? !f.shortwaveReady : clip === 'tricolor' ? !f.tricolorReady : !f.radioReady) return
    if (!this.radio) {
      this.revision = radio.revision
      this.radio = radio
      this.low.frequency.value = news ? 3310 : 5100
      this.high.frequency.value = news ? 330 : 167
      this.take.play(clip, radio.time < 0.1 ? 0 : radio.time)
      const latency = Math.min(0.13, (f.ctx.baseLatency || 0) + (f.ctx.outputLatency || 0))
      radio.connect(() => (f.ctx.state === 'running' ? this.take.elapsed - latency : undefined))
      if (news && radio.time < 0.1) {
        f.burst(now, 2700, 0.39, 0.071, 0, this.high)
        f.note('sine', now, 1440, 0.27, 0.04, 0, 0.35, 0.042, this.high)
      }
    }
    const fading = news ? 1 + 0.046 * Math.sin(2.84 * now) + 0.029 * Math.sin(5.47 * now) : 1
    const gain = ((news ? 0.79 : 0.63) * fading) / (1 + 0.078 * ear.d * ear.d)
    this.level.gain.setTargetAtTime(gain, now, 0.051)
    this.pan.pan.setTargetAtTime(ear.pan * 0.81, now, 0.052)
  }
}
