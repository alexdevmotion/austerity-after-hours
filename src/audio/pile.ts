import { midnight, revelionBeats as beats, type Scene } from '../pile/scenes.ts'
import type { Simulation } from '../simulation.ts'
import type { Field, Loop } from './field.ts'
import type { LegendAudio } from './legends/index.ts'

const { sin, PI, random, min, max } = Math
const pitch = (key: number) => 440 * 2 ** ((key - 69) / 12)

/** A tune in the manner of the old colinde: one note to a syllable, five notes
 * wide, a refrain, and somebody's aunt holding the drone. [key, eighths]. */
const colind: [number, number][] = [
  [62, 1], [62, 1], [64, 1], [65, 1], [67, 1], [65, 1], [64, 1], [62, 1],
  [65, 1], [65, 1], [67, 1], [69, 1], [67, 1], [65, 1], [64, 1], [62, 1],
  [64, 1], [62, 1], [60, 1], [62, 2], [62, 3],
] // prettier-ignore
const eighth = 0.35

function hiss(ctx: AudioContext) {
  const n = ctx.sampleRate * 2
  const b = ctx.createBuffer(1, n, ctx.sampleRate)
  const d = b.getChannelData(0)
  let slow = 0,
    last = 0
  for (let i = 0; i < n; i++) {
    const w = random() * 2 - 1
    slow += (w - slow) * 0.09
    last += (w - last) * 0.5
    d[i] = (last - slow) * 0.5 + slow * 0.9 * (0.8 + 0.2 * sin((i / ctx.sampleRate) * 2 * PI * 7))
  }
  // The end leans on the beginning, so that the seam cannot be heard.
  const seam = 2400
  for (let i = 0; i < seam; i++) d[i] = d[i] * (i / seam) + d[n - seam + i] * (1 - i / seam)
  return b
}

/** No. 16 by ear: the clock, the gas, the kettle, wind in the window, and on
 * the last night of the year everybody at once. */
export class PileAudio implements LegendAudio {
  private readonly out: GainNode
  private readonly outside: BiquadFilterNode
  private readonly gas: Loop
  private readonly wind: Loop
  private readonly talk: Loop
  private readonly street: Loop
  private readonly roar: Loop
  private here = false
  private tick = 0
  private simmer = 0
  private cutlery = 0
  private before = -1
  private scene?: Scene
  constructor(private readonly f: Field) {
    this.out = f.bus(f.space, 0)
    // Whatever happens in the street comes through two panes and a blanket.
    this.outside = f.ctx.createBiquadFilter()
    this.outside.type = 'lowpass'
    this.outside.frequency.value = 700
    this.outside.connect(this.out)
    this.gas = f.loop(hiss(f.ctx), this.out)
    this.wind = f.loop('wind', this.outside)
    this.talk = f.loop('market', this.out)
    this.street = f.loop('queue', this.outside)
    this.roar = f.loop('protest', this.outside)
  }
  pause() {
    if (!this.here) return
    this.here = false
    for (const l of [this.gas, this.wind, this.talk, this.street, this.roar]) l(0, 1, 0, 0.12)
    this.out.gain.setTargetAtTime(0, this.f.ctx.currentTime, 0.09)
    this.before = -1
  }
  update(g: Simulation) {
    const { pile, home } = g.life
    const { scene } = pile
    if (!home.flat && !scene) {
      this.pause()
      return false
    }
    const now = this.f.ctx.currentTime
    if (!this.here) {
      this.here = true
      this.tick = Math.ceil(now)
      this.simmer = now + 1
    }
    if (scene !== this.scene) {
      this.scene = scene
      this.before = scene ? scene.time : -1
    }
    this.out.gain.setTargetAtTime(1, now, 0.15)
    const evening = scene?.kind === 'revelion' ? scene : undefined
    const beat = evening?.beat
    const open = beat === 'balcony'
    this.room(now, open, beat === 'quiet' || beat === 'dark')
    if (evening) this.evening(evening, now)
    else {
      this.talk(0)
      this.street(0)
      this.roar(0)
    }
    return !!evening
  }

  private room(now: number, open: boolean, still: boolean) {
    const gust = 0.6 + 0.4 * sin(now * 0.41) * sin(now * 0.17 + 1)
    this.outside.frequency.setTargetAtTime(open ? 7000 : 620, this.f.ctx.currentTime, 0.12)
    this.wind(open ? 0.13 * gust : 0.05 * gust, open ? 0.95 : 0.72, -0.4, 0.4)
    this.gas(open ? 0 : 0.012, 1, 0.35, 0.3)
    while (this.tick < now + 0.2) {
      // One swing, two sounds, and a case that answers.
      const even = this.tick % 2 === 0
      if (!open) {
        const l = still ? 0.05 : 0.018
        this.f.burst(this.tick, even ? 2350 : 1850, 0.022, l, 0.45, this.out, 0.001)
        this.f.burst(this.tick + 0.004, even ? 420 : 360, 0.05, l * 0.7, 0.45, this.out, 0.002)
      }
      this.tick++
    }
    if (now > this.simmer) {
      this.simmer = now + 0.07 + 0.3 * random()
      if (!open)
        this.f.burst(now, 240 + 520 * random(), 0.05 + 0.05 * random(), 0.006 + 0.007 * random(), 0.4, this.out)
    }
  }

  private evening(s: Scene, now: number) {
    const { f, before } = this
    const t = s.time
    const hit = (at: number) => before < at && t >= at
    const beat = s.beat
    const people = min(1, s.guests.length / 7)
    const seated =
      beat === 'table'
        ? 1
        : beat === 'arrive'
          ? min(1, t / 12)
          : beat === 'toast'
            ? 0.8
            : beat === 'photo'
              ? 0.7
              : 0
    this.talk((s.said ? 0.045 : 0.075) * seated * people, 0.94, 0, 0.35)
    const late = t >= midnight
    this.street(late && t < beats.quiet[1] ? (beat === 'balcony' ? 0.2 : 0.11) : 0, 1, -0.3, 0.4)
    this.roar(late && t < beats.quiet[0] ? (beat === 'balcony' ? 0.26 : 0.15) : late ? 0.035 : 0, 1.04, -0.2, 0.5)

    if (beat === 'table' && now > this.cutlery) {
      this.cutlery = now + 0.16 + 0.75 * random()
      this.china(now + 0.02, 2100 + 2600 * random(), 0.012 + 0.016 * random(), random() * 1.4 - 0.7, 0.16)
      if (random() < 0.4) this.china(now + 0.09, 1500 + 900 * random(), 0.01, random() - 0.5, 0.1)
    }
    if (hit(beats.dark[0])) f.burst(now, 180, 0.12, 0.3, 0.5, this.out, 0.001)
    // A match on the side of the box, twice, because the first one is damp.
    if (hit(50.2) || hit(beats.candles[0] + 0.1)) {
      f.burst(now, 4200, 0.24, 0.05, 0.1, this.out, 0.02)
      f.burst(now + 0.16, 1500, 0.5, 0.028, 0.1, this.out, 0.05)
    }
    if (hit(53.2)) this.sing(now, 0, 0.05)
    if (hit(midnight)) {
      for (let i = 0; i < 11; i++)
        this.china(
          now + 0.02 + i * 0.085 + 0.05 * random(),
          1750 + 260 * ((i * 5) % 7),
          0.055,
          sin(i * 2.4) * 0.6,
          1.1
        )
      for (let i = 0; i < 9; i++) this.bell(now + 0.9 + i * 2.3, i % 2 ? 233 : 262, 0.035)
    }
    if (t >= midnight - 0.6 && t < beats.quiet[0]) {
      const k = Math.floor((t - midnight + 0.6) / 1.02),
        was = Math.floor((before - midnight + 0.6) / 1.02)
      if (k !== was) this.rocket(now, sin(k * 7.1) * 0.8)
    }
    if (hit(beats.quiet[0] + 1.2)) this.sing(now, 0, 0.022, true)
    this.before = t
  }

  /** Porcelain and glass: a few partials that do not agree with each other. */
  private china(at: number, hz: number, level: number, pan: number, seconds: number) {
    for (const [ratio, share] of [
      [1, 1],
      [2.32, 0.6],
      [4.25, 0.34],
      [6.63, 0.16],
    ])
      this.tone('sine', at, hz * ratio, level * share, seconds / ratio ** 0.5, pan)
  }
  private bell(at: number, hz: number, level: number) {
    for (const [ratio, share, long] of [
      [0.5, 0.7, 4.2],
      [1, 1, 3],
      [1.19, 0.6, 2.3],
      [1.5, 0.35, 1.8],
      [2, 0.7, 1.6],
      [2.74, 0.3, 0.9],
    ])
      this.tone('sine', at, hz * ratio, level * share, long, -0.35, this.outside)
  }
  private tone(
    wave: OscillatorType,
    at: number,
    hz: number,
    level: number,
    seconds: number,
    pan: number,
    to: AudioNode = this.out
  ) {
    const { ctx } = this.f
    const o = ctx.createOscillator(),
      a = ctx.createGain(),
      p = ctx.createStereoPanner()
    o.type = wave
    o.frequency.value = hz
    p.pan.value = pan
    a.gain.setValueAtTime(0, at)
    a.gain.linearRampToValueAtTime(level, at + 0.002)
    a.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
    o.connect(a).connect(p).connect(to)
    o.start(at)
    o.stop(at + seconds)
  }
  private rocket(at: number, pan: number) {
    const { f } = this
    f.burst(at, 900, 1.1, 0.09, pan, this.outside, 0.35)
    f.burst(at + 1.32, 130, 0.5, 0.5, pan, this.outside, 0.004)
    f.burst(at + 1.62, 220, 0.9, 0.12, -pan, this.outside, 0.05)
  }

  /** Everyone hums it, nobody leads. Alone it is a shepherd's caval. */
  private sing(at: number, shift: number, level: number, alone = false) {
    let s = at + 0.1
    for (const [key, long] of colind) {
      const seconds = long * eighth
      if (alone) this.breath(s, pitch(key + 12 + shift), seconds * 1.04, level)
      else {
        this.breath(s, pitch(key + shift), seconds * 1.06, level, -0.25, true)
        this.breath(s + 0.018, pitch(key + shift + 12) * 1.003, seconds, level * 0.5, 0.3, true)
        this.breath(s + 0.03, pitch(key + shift - 12) * 0.997, seconds * 1.05, level * 0.6, 0.1, true)
      }
      s += seconds
    }
    if (!alone) this.breath(at + 0.1, pitch(50 + shift), s - at + 0.4, level * 0.5, 0, true)
  }
  private breath(at: number, hz: number, seconds: number, level: number, pan = 0, voice = false) {
    const { ctx } = this.f
    const o = ctx.createOscillator(),
      wobble = ctx.createOscillator(),
      depth = ctx.createGain(),
      a = ctx.createGain(),
      p = ctx.createStereoPanner()
    o.type = voice ? 'sawtooth' : 'triangle'
    o.frequency.value = hz
    wobble.frequency.value = 4.9 + 0.6 * random()
    depth.gain.setValueAtTime(0, at)
    depth.gain.linearRampToValueAtTime(hz * 0.006, at + min(0.5, seconds))
    wobble.connect(depth).connect(o.frequency)
    p.pan.value = pan
    a.gain.setValueAtTime(0, at)
    a.gain.linearRampToValueAtTime(level, at + (voice ? 0.075 : 0.045))
    a.gain.setValueAtTime(level, at + max(0.08, seconds - 0.1))
    a.gain.linearRampToValueAtTime(0, at + seconds + 0.05)
    if (voice)
      // A closed mouth with the vowel just behind the teeth.
      for (const [f, q, share] of [
        [420, 4, 1],
        [820, 6, 0.55],
        [2500, 7, 0.07],
      ]) {
        const v = ctx.createBiquadFilter(),
          part = ctx.createGain()
        v.type = 'bandpass'
        v.frequency.value = f
        v.Q.value = q
        part.gain.value = share * 1.8
        o.connect(v).connect(part).connect(a)
      }
    else o.connect(a)
    a.connect(p).connect(this.out)
    o.start(at)
    wobble.start(at)
    o.stop(at + seconds + 0.08)
    wobble.stop(at + seconds + 0.08)
  }
}
