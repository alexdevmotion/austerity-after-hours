import type { Cue, Epava, Tread } from '../litoral/epava/index.ts'
import type { Zone } from '../litoral/epava/plan.ts'
import { variation, type Field, type Loop } from './field.ts'

const { random, exp, floor, min, max, sin, PI } = Math
/** How much each part of the ship answers a footstep, and how much of the
 * sea and the wind gets in. */
const rooms: Record<Zone, { echo: number; sea: number; wind: number; drip: number }> = {
  deck: { echo: 0.04, sea: 0.4, wind: 1, drip: 0 },
  hold: { echo: 1, sea: 0.95, wind: 0.12, drip: 1 },
  boilers: { echo: 0.85, sea: 0.7, wind: 0.05, drip: 0.8 },
  engine: { echo: 0.8, sea: 0.6, wind: 0.08, drip: 0.7 },
  main: { echo: 0.4, sea: 0.22, wind: 0.2, drip: 0.18 },
  upper: { echo: 0.34, sea: 0.16, wind: 0.32, drip: 0.08 },
  boat: { echo: 0.3, sea: 0.12, wind: 0.5, drip: 0.04 },
  bridge: { echo: 0.26, sea: 0.12, wind: 0.62, drip: 0 },
}

/** The wreck itself, all of it made here: loose plates, the sea in her
 * belly, wind in what is left of the rigging, and whoever walks about. */
export class HullAudio {
  private rig?: { dry: GainNode; hall: GainNode; wet: GainNode; slosh: BiquadFilterNode; whine: BiquadFilterNode }
  private slap?: Loop
  private wind?: Loop
  private playing = false
  private next = { groan: 0, drip: 0, slap: 0 }
  constructor(private readonly f: Field) {}

  private build() {
    const { f } = this,
      { ctx } = f
    // Steel answers with a few hard echoes and a tail that rings.
    const seconds = 2.2
    const tail = ctx.createBuffer(2, floor(ctx.sampleRate * seconds), ctx.sampleRate)
    for (let side = 0; side < 2; side++) {
      const samples = tail.getChannelData(side)
      let low = 0
      for (let i = 0; i < samples.length; i++) {
        const t = i / ctx.sampleRate
        low += (random() * 2 - 1 - low) * (0.5 * exp(-t * 1.6) + 0.06)
        const ring = 0.1 * sin(2 * PI * 187 * t + side) + 0.07 * sin(2 * PI * 311 * t)
        samples[i] = (low + ring * random()) * exp(-2.9 * t) * min(1, t * 60)
      }
      for (const ms of [17, 29, 44, 71, 103]) samples[floor(((ms + side * 5) * ctx.sampleRate) / 1000)] += 1.9
    }
    const room = ctx.createConvolver()
    room.buffer = tail
    const wet = f.bus(f.fader('effects', f.surface), 0.4)
    room.connect(wet)
    const dry = f.bus(f.fader('effects', f.surface), 1)
    const hall = f.bus(dry, 1)
    hall.connect(room)
    const filter = (type: BiquadFilterType, frequency: number, q: number) => {
      const node = ctx.createBiquadFilter()
      node.type = type
      node.frequency.value = frequency
      node.Q.value = q
      node.connect(hall)
      return node
    }
    const slosh = filter('lowpass', 460, 0.4),
      whine = filter('bandpass', 620, 11)
    this.rig = { dry, hall, wet, slosh, whine }
    const air = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
    const a = air.getChannelData(0)
    let sum = 0
    for (let i = 0; i < a.length; i++) a[i] = sum = sum * 0.98 + (random() * 2 - 1) * 0.18
    const seam = floor(ctx.sampleRate * 0.4)
    for (let i = 0; i < seam; i++) a[i] = (a[i] * i) / seam + a[a.length - seam + i] * (1 - i / seam)
    const loop = ctx.createBuffer(1, a.length - seam, ctx.sampleRate)
    loop.copyToChannel(a.subarray(0, a.length - seam), 0)
    this.slap = f.loop(loop, slosh)
    this.wind = f.loop(loop, whine)
  }
  pause() {
    if (!this.playing) return
    this.playing = false
    this.slap?.(0, 1, 0, 0.1)
    this.wind?.(0, 1, 0, 0.1)
    this.f.background.gain.setTargetAtTime(1, this.f.ctx.currentTime, 0.3)
  }
  update(ship: Epava | undefined) {
    if (!ship || (!ship.aboard && !ship.cues.length)) return this.pause()
    if (!this.rig) this.build()
    const { f } = this,
      rig = this.rig!
    const now = f.ctx.currentTime
    const room = rooms[ship.room?.zone ?? 'deck']
    rig.wet.gain.setTargetAtTime(0.06 + 0.55 * room.echo, now, 0.2)
    for (const cue of ship.cues) this.cue(cue, now)
    ship.cues.length = 0
    if (!ship.aboard) return this.pause()
    if (!this.playing) {
      this.playing = true
      this.next = { groan: now + 3, drip: now + 1, slap: now + 0.6 }
    }
    // The beach carries on, but through an inch of steel.
    f.background.gain.setTargetAtTime(ship.sheltered ? 0.34 : 0.9, now, 0.5)
    const t = ship.time
    const swell = 0.55 + 0.45 * sin(t * 0.83) * sin(t * 0.37 + 1)
    this.slap!(0.2 * room.sea * (0.4 + swell), 0.9 + 0.2 * swell, 0.4 * sin(t * 0.2), 0.3)
    rig.slosh.frequency.setTargetAtTime(280 + 420 * swell, now, 0.3)
    const gust = 0.5 + 0.35 * sin(t * 0.31) + 0.25 * sin(t * 0.77 + 2)
    this.wind!(0.5 * room.wind * max(0, gust - 0.2), 1, 0.3 * sin(t * 0.13), 0.5)
    rig.whine.frequency.setTargetAtTime(480 + 340 * gust + 30 * sin(t * 2.1), now, 0.3)
    if (now > this.next.slap) {
      this.next.slap = now + 1.8 + 3.2 * random()
      const pan = random() * 1.4 - 0.7
      f.burst(now, 210, 0.42, 0.24 * room.sea, pan, rig.hall, 0.03)
      f.burst(now + 0.1, 900, 0.5, 0.07 * room.sea, pan, rig.hall, 0.09)
    }
    if (room.drip && now > this.next.drip) {
      this.next.drip = now + (0.3 + 1.9 * random()) / room.drip
      const pan = random() * 1.6 - 0.8,
        key = 900 + 900 * random()
      f.note('sine', now, key, 0.07, 0.05, pan, 1.5, 0.002, rig.hall)
      f.burst(now, 2600, 0.02, 0.03, pan, rig.hall, 0.001)
    }
    if (now > this.next.groan) {
      this.next.groan = now + 9 + 15 * random()
      this.groan(now, 0.07 + 0.09 * room.echo, random() * 1.2 - 0.6)
    }
  }
  /** Two plates that have been leaning on each other since 1968. */
  private groan(at: number, level: number, pan: number) {
    const { f } = this,
      to = this.rig!.hall
    const key = 52 * variation(0.25),
      long = 1.6 + 1.6 * random()
    f.note('sawtooth', at, key, long, level * 0.5, pan, 0.82, 0.4, to)
    f.note('triangle', at + 0.1, key * 2.92, long * 0.8, level * 0.5, pan, 0.78, 0.5, to)
    f.note('sine', at + 0.3, key * 7.1, long * 0.6, level * 0.16, pan, 1.13, 0.4, to)
    for (let i = 0; i < 7; i++)
      f.burst(at + 0.2 + i * 0.11 * variation(0.6), 900 * variation(0.5), 0.03, level * 0.3, pan, to, 0.002)
  }
  private tread(on: Tread, at: number, loud: number) {
    const { f } = this,
      to = this.rig!.hall
    const v = variation(0.12),
      pan = 0.12 * (random() * 2 - 1)
    if (on === 'water') {
      f.burst(at, 620 * v, 0.24, 0.17 * loud, pan, to, 0.05)
      f.burst(at + 0.05, 1900 * v, 0.16, 0.05 * loud, pan, to, 0.03)
    } else if (on === 'sand') f.burst(at, 1200 * v, 0.1, 0.09 * loud, pan, to, 0.02)
    else if (on === 'wood') {
      f.burst(at, 380 * v, 0.07, 0.24 * loud, pan, to, 0.002)
      f.note('triangle', at, 126 * v, 0.08, 0.13 * loud, pan, 0.8, 0.002, to)
    } else if (on === 'grate') {
      f.burst(at, 2300 * v, 0.045, 0.1 * loud, pan, to, 0.001)
      f.note('triangle', at, 740 * v, 0.16, 0.05 * loud, pan, 0.97, 0.002, to)
      f.note('sine', at, 1290 * v, 0.22, 0.03 * loud, pan, 0.99, 0.002, to)
    } else if (on === 'rung') {
      f.note('triangle', at, 540 * v, 0.13, 0.07 * loud, pan, 0.96, 0.002, to)
      f.burst(at, 1500 * v, 0.04, 0.07 * loud, pan, to, 0.002)
    } else {
      f.burst(at, 240 * v, 0.09, 0.34 * loud, pan, to, 0.002)
      f.note('sine', at, 168 * v, 0.19, 0.13 * loud, pan, 0.92, 0.002, to)
      f.note('sine', at, 433 * v, 0.14, 0.03 * loud, pan, 0.97, 0.002, to)
    }
  }
  private cue(c: Cue, now: number) {
    const { f } = this,
      to = this.rig!.hall
    if (c.kind === 'step') this.tread(c.on, now, c.loud)
    else if (c.kind === 'land') {
      this.tread(c.on, now, 1.5 * c.loud)
      if (c.on === 'plate') f.note('sine', now, 74, 0.5, 0.4 * c.loud, 0, 0.8, 0.004, to)
    } else if (c.kind === 'splash') {
      f.burst(now, 330, 0.5, 0.75 * c.loud, 0, to, 0.008)
      f.burst(now + 0.04, 1400, 0.9, 0.38 * c.loud, 0, to, 0.05)
      f.burst(now + 0.35, 700, 1.1, 0.14 * c.loud, 0, to, 0.3)
    } else if (c.kind === 'bell') {
      // Bronze, by its partials: hum, prime, tierce, quint, nominal.
      for (const [ratio, level, long] of [
        [0.5, 0.14, 4.6],
        [1, 0.2, 3.6],
        [1.19, 0.15, 2.8],
        [1.5, 0.08, 2.2],
        [2, 0.17, 2],
        [2.74, 0.08, 1.1],
        [4.1, 0.05, 0.6],
      ])
        for (const late of [0, 0.62])
          f.note('sine', now + late, 588 * ratio, long, level * (late ? 0.7 : 1), 0, 1, 0.003, to)
      f.burst(now, 3200, 0.05, 0.2, 0, to, 0.001)
    } else if (c.kind === 'whistle') {
      // Romică, across the water, with a pea in it.
      for (const [late, long] of [
        [0, 0.32],
        [0.45, 0.85],
      ])
        for (let i = 0; i * 0.034 < long; i++)
          f.note('sine', now + late + i * 0.034, i % 2 ? 2780 : 2540, 0.034, 0.055, 0.35, 1, 0.004, this.rig!.dry)
    } else if (c.kind === 'shutter') {
      f.burst(now, 4200, 0.018, 0.3, 0, to, 0.001)
      f.burst(now + 0.07, 2900, 0.025, 0.2, 0, to, 0.001)
    } else if (c.kind === 'telegraph') {
      for (let i = 0; i < 9; i++) f.burst(now + i * 0.045, 1900, 0.016, 0.12, 0.1, to, 0.001)
      for (const late of [0.42, 0.62]) {
        f.note('sine', now + late, 1460, 0.8, 0.13, 0.1, 1, 0.002, to)
        f.note('sine', now + late, 3910, 0.35, 0.05, 0.1, 1, 0.002, to)
      }
    } else if (c.kind === 'creak') this.groan(now, 0.08, 0.3)
    else if (c.kind === 'find') {
      f.burst(now, 3400, 0.09, 0.07, 0, to, 0.02)
      f.note('triangle', now + 0.05, 659, 0.5, 0.05, 0, 1, 0.01, to)
      f.note('triangle', now + 0.17, 988, 0.7, 0.05, 0, 1, 0.01, to)
    }
  }
}
