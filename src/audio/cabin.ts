import { wiperThreshold } from '../life/weather.ts'
import { Field, clamp, variation, type Loop } from './field.ts'

/** The glass, dashboard and roof affect different sources. The radio stays
 * on its own bus so changing the camera never interrupts or filters a track. */
export class Cabin {
  readonly engine: BiquadFilterNode
  private body: BiquadFilterNode
  private inside: GainNode
  private blade: Loop
  private rubber: BiquadFilterNode
  private roof: Loop
  private active = false
  private lastTime = -1
  private dripAt = 0
  private rattleAt = 0

  constructor(private f: Field) {
    this.engine = f.ctx.createBiquadFilter()
    this.engine.type = 'highshelf'
    this.engine.frequency.value = 1220
    this.body = f.ctx.createBiquadFilter()
    this.body.type = 'peaking'
    this.body.frequency.value = 146
    this.body.Q.value = 0.87
    this.engine.connect(this.body)
    this.body.connect(f.street)

    this.inside = f.bus(f.street, 0)
    this.roof = f.loop('rain', this.inside)
    this.rubber = f.ctx.createBiquadFilter()
    this.rubber.type = 'bandpass'
    this.rubber.Q.value = 1.65
    this.rubber.connect(this.inside)
    this.blade = f.loop('rain', this.rubber)
  }

  update(
    active: boolean,
    time: number,
    speed: number,
    truck: boolean,
    integrity: number,
    storm: number,
    rain = 1
  ) {
    const f = this.f,
      now = f.ctx.currentTime
    if (active !== this.active) {
      this.active = active
      this.lastTime = time
      this.inside.gain.setTargetAtTime(active ? 1 : 0, now, 0.058)
      f.exposure.gain.setTargetAtTime(active ? 0.56 : 1, now, 0.092)
      this.engine.gain.setTargetAtTime(active ? -6.5 : 0, now, 0.085)
      this.body.gain.setTargetAtTime(active ? 2 : 0, now, 0.085)
      if (!active) {
        this.roof(0)
        this.blade(0)
      }
    }
    if (!active) return

    const moving = clamp(Math.abs(speed) / 22)
    this.roof((0.048 + storm * 0.083 + moving * 0.021) * rain, 0.79 + 0.1 * moving, 0.13)
    if (rain > 0.01 && now >= this.dripAt) {
      f.burst(
        now,
        2100 * variation(0.55),
        0.054,
        0.038 * variation(0.5) * rain,
        Math.random() * 1.6 - 0.8,
        this.inside,
        0.001
      )
      this.dripAt = now + (variation(0.72) * (0.39 - 0.23 * storm)) / Math.max(0.25, rain)
    }
    if (moving > 0.14 && now >= this.rattleAt) {
      const vibration = moving * ((truck ? 0.12 : 0.075) + 0.09 * clamp(1 - integrity / 100))
      f.shot('unlatch', now, vibration, 0.33, variation(0.16) * 1.21, this.inside, 0.135)
      this.rattleAt = now + (1.95 - moving) * variation(0.61)
    }

    if (rain < wiperThreshold) {
      this.blade(0, 1, 0, 0.021)
      this.lastTime = time
      return
    }

    // Same half-cosine sweep as the meshes. Sample game time so a pause,
    // camera cut or slow frame can't leave the motor ticking out of phase.
    const phase = (time % 2.4) / 0.52
    const motion = phase < 2 ? Math.abs(Math.sin(Math.PI * phase)) : 0
    const pan = 0.38 * Math.cos(Math.PI * Math.min(phase, 2))
    if (motion > 0) this.rubber.frequency.setTargetAtTime(580 + 920 * motion, now, 0.026)
    this.blade((phase < 1 ? 0.24 : 0.195) * motion, 0.52 + 0.28 * motion, pan, 0.021)
    const previous = (this.lastTime % 2.4) / 0.52
    if (
      time > this.lastTime &&
      time - this.lastTime < 0.12 &&
      ((previous < 1 && phase >= 1) || (previous < 2 && phase >= 2))
    ) {
      f.note('sine', now, truck ? 109 : 154, 0.094, 0.032, pan, 0.44, 0.007, this.inside)
      f.burst(now, 380 * variation(), 0.086, 0.091, pan, this.inside)
    }
    this.lastTime = time
  }
}
