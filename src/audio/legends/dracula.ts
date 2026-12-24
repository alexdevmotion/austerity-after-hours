import { cutAt, stores, type Memory } from '../../legends/dracula/memory.ts'
import { footing, type Room } from '../../legends/dracula/plan.ts'
import type { Cue, Night, Sound } from '../../legends/dracula/night.ts'
import type { Simulation } from '../../simulation.ts'
import { variation, type Field, type Loop } from '../field.ts'
import type { LegendAudio } from './index.ts'

const { sin, cos, min, max, floor, hypot, random, exp, PI } = Math
const hertz = (key: number) => 440 * 2 ** ((key - 69) / 12)
const hearth = { x: 0.9, z: -1 }

/** Two bars of D minor for the organ in the chapel, in quavers. Nobody is
 * at the keyboard. */
const prowl = [
  [50, 57, 62, 65],
  [50, 58, 62, 67],
  [49, 57, 61, 64],
  [50, 57, 62, 69],
] as const
const pursuit = [62, 65, 69, 74, 73, 69, 64, 61, 62, 65, 70, 74, 76, 73, 69, 65]
const pedal = [38, 38, 34, 36, 38, 41, 33, 33]
/** Voices without words over an open fifth, for 1462. Low to high, one chord
 * for eight seconds. */
const vigil = [
  [38, 50, 57, 62, 65],
  [36, 48, 55, 60, 64],
  [34, 46, 53, 58, 65],
  [33, 45, 52, 57, 61],
] as const
/** Drums beyond the hill, in quavers: how hard each one falls. */
const march = [1, 0, 0, 0.45, 0.8, 0, 0.35, 0] as const
/** What he hums at the desk: a slow waltz, minor, slightly flat. */
const waltz = [62, 69, 69, 61, 69, 69, 60, 67, 67, 58, 65, 64, 57, 64, 64, 62, 0, 0]

/** The house after the power goes: stone, wind, wood and one tall clock.
 * Everything but the fire, the feet and the doors is made here. */
export class DraculaAudio implements LegendAudio {
  private house?: {
    dry: GainNode
    hall: GainNode
    organ: GainNode
    muffle: BiquadFilterNode
    howl: BiquadFilterNode
  }
  private gale?: Loop
  private whistle?: Loop
  private robe?: Loop
  private fire?: Loop
  private playing = false
  private night?: Night
  private past = false
  private next = { creak: 0, wolf: 0, tick: 0, beat: 0, bar: 0, chirp: 0 }
  private bar = 0
  private mood = ''
  private step = 0
  private opened = 0
  constructor(readonly f: Field) {}

  /** Four walls of ashlar and a wooden roof: a long, dark tail. */
  private build() {
    const { f } = this,
      { ctx } = f
    const seconds = 2.9
    const tail = ctx.createBuffer(2, floor(ctx.sampleRate * seconds), ctx.sampleRate)
    for (let side = 0; side < 2; side++) {
      const samples = tail.getChannelData(side)
      let low = 0
      for (let i = 0; i < samples.length; i++) {
        const t = i / ctx.sampleRate
        low += (random() * 2 - 1 - low) * (0.32 * exp(-t * 1.1) + 0.03)
        samples[i] = low * exp(-2.3 * t) * min(1, t * 40)
      }
      for (const ms of [23, 41, 67, 96]) samples[floor(((ms + side * 9) * ctx.sampleRate) / 1000)] += 2.4
    }
    const room = ctx.createConvolver()
    room.buffer = tail
    const wet = f.fader('effects', f.surface),
      dry = f.bus(f.fader('effects', f.surface), 1)
    room.connect(f.bus(wet, 0.55))
    const hall = f.bus(dry, 0.8)
    hall.connect(room)
    const organ = f.bus(f.fader('music', f.surface), 1)
    const pipes = f.bus(room, 0.8)
    organ.connect(pipes)
    const muffle = ctx.createBiquadFilter()
    muffle.type = 'lowpass'
    muffle.frequency.value = 380
    muffle.connect(dry)
    const howl = ctx.createBiquadFilter()
    howl.type = 'bandpass'
    howl.Q.value = 7
    howl.frequency.value = 420
    howl.connect(hall)
    this.house = { dry, hall, organ, muffle, howl }
    // Six seconds of brown noise, with its ends brought together.
    const air = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
    const a = air.getChannelData(0)
    let sum = 0
    for (let i = 0; i < a.length; i++) a[i] = sum = sum * 0.985 + (random() * 2 - 1) * 0.16
    const seam = floor(ctx.sampleRate * 0.5)
    for (let i = 0; i < seam; i++) {
      const k = i / seam
      a[i] = a[i] * k + a[a.length - seam + i] * (1 - k)
    }
    const loop = ctx.createBuffer(1, a.length - seam, ctx.sampleRate)
    loop.copyToChannel(a.subarray(0, a.length - seam), 0)
    this.gale = f.loop(loop, muffle)
    this.whistle = f.loop(loop, howl)
    this.robe = f.loop(loop, dry)
    this.fire = f.loop('fire', hall)
  }

  pause() {
    if (!this.playing) return
    this.playing = false
    this.night = undefined
    this.past = false
    this.mood = ''
    this.gale?.(0, 1, 0, 0.12)
    this.whistle?.(0, 1, 0, 0.12)
    this.robe?.(0, 1, 0, 0.05)
    this.fire?.(0, 1, 0, 0.12)
    this.f.background.gain.setTargetAtTime(1, this.f.ctx.currentTime, 0.3)
  }

  update(g: Simulation, _yaw: number, dt: number) {
    const { night } = g.life.legends.dracula
    if (!night) {
      this.pause()
      return false
    }
    const { f } = this
    if (!this.house) this.build()
    const now = f.ctx.currentTime
    if (night !== this.night) {
      this.night = night
      this.playing = true
      const { next } = this
      next.creak = now + 5
      next.wolf = now + 12
      next.tick = next.beat = now
      next.bar = now + 0.4
      this.bar = 0
      // The walls are two metres thick.
      f.background.gain.setTargetAtTime(0.05, now, 0.25)
    }
    const { memory } = night
    if (this.past !== !!memory) {
      this.past = !!memory
      this.mood = ''
      this.bar = 0
      this.next.bar = this.next.beat = now + 0.3
      this.robe!(0, 1, 0, 0.2)
      this.whistle!(0, 1, 0, 0.4)
      if (!memory) this.fire!(0, 1, 0, 0.4)
    }
    if (memory) {
      night.sounds.length = 0
      this.remember(memory, now)
      return true
    }
    this.weather(night, now)
    this.company(night, now, dt)
    for (const s of night.sounds) this.cue(s, night, now)
    night.sounds.length = 0
    // Every shutter lets in one more note of D major.
    let opened = 0
    for (const o of night.open) if (o >= 1) opened++
    if (night.dawn && opened > this.opened)
      for (const key of [50, 57, 62, 66, 69, 74].slice(0, opened))
        this.pipe(now + 0.02, hertz(key), 3.4, 0.06, 0.25, this.house!.organ)
    this.opened = opened
    this.music(night, now)
    return true
  }

  private ear(n: Night, p: { x: number; z: number }, height = 0) {
    const dx = p.x - n.hero.x,
      dz = p.z - n.hero.z
    const d = hypot(dx, dz) + 1.6 * Math.abs(height)
    const side = (dx * cos(n.yaw) - dz * sin(n.yaw)) / max(1.5, d)
    return { d, level: 1 / (1 + (d / 4.5) ** 1.6), pan: max(-0.85, min(0.85, side)) }
  }
  /** 1462: canvas and fire in the wind, voices and drums a long way off. */
  private remember(m: Memory, now: number) {
    const { f } = this,
      { hall, dry, howl, muffle } = this.house!
    const { hero, scene, act } = m
    const ear = (p: { x: number; z: number }) => {
      const dx = p.x - hero.x,
        dz = p.z - hero.z
      const d = act === 'camp' ? hypot(dx, dz) : 0
      const side = (dx * cos(m.yaw) - dz * sin(m.yaw)) / max(1.5, d)
      return { level: 1 / (1 + (d / 7) ** 1.5), pan: act === 'camp' ? max(-0.85, min(0.85, side)) : 0 }
    }
    const tin = scene?.name === 'well' && scene.time > cutAt
    const gust = 0.6 + 0.3 * sin(m.time * 0.31)
    this.gale!((act === 'hall' ? 0.02 : 0.06) * gust, 0.9, 0, 0.4)
    this.whistle!(act === 'wall' ? 0.4 * gust : 0, 1, 0.2, 0.5)
    muffle.frequency.setTargetAtTime(act === 'hall' ? 320 : 620, now, 0.4)
    howl.frequency.setTargetAtTime(380 + 160 * gust, now, 0.4)
    let blaze = act === 'hall' ? 0.16 : act === 'wall' ? 0.2 : 0.05
    if (act === 'camp') m.fires.forEach((heat, i) => (blaze += 0.5 * heat * ear(stores[i]).level))
    this.fire!(tin ? 0 : min(0.7, blaze), 0.9, 0, 0.3)

    for (const s of m.sounds) {
      const { level, pan } = ear(s)
      this.echo(s.cue, now + 0.01, level, pan, m)
    }
    m.sounds.length = 0

    const { dread } = m
    if (dread > 0.3 && now > this.next.beat) {
      this.next.beat = max(now, this.next.beat + 0.9 - 0.45 * dread)
      for (const [late, size] of [
        [0, 1],
        [0.14, 0.66],
      ])
        f.note('sine', now + late, 58, 0.16, 0.4 * dread * size, 0, 0.6, 0.008, dry)
    }
    if (tin || now < this.next.bar - 0.12) return
    // One bar of drums at a time, one chord every four.
    const beat = m.raid && act === 'camp' ? 0.24 : 0.5
    const at = max(now + 0.02, this.next.bar)
    this.next.bar = at + march.length * beat
    const bar = this.bar++
    const drums = act === 'hall' ? 0.1 : m.raid && act === 'camp' ? 0.42 : 0.2
    march.forEach((hit, i) => {
      if (!hit) return
      f.note('sine', at + i * beat, 74, 0.5, drums * hit, -0.25, 0.52, 0.006, hall)
      f.burst(at + i * beat, 130, 0.22, drums * hit * 0.8, -0.25, hall, 0.004)
    })
    if (bar % 4 === 0 || act === 'hall')
      this.voices(
        at,
        vigil[(act === 'hall' ? bar : bar / 4) % vigil.length],
        4 * march.length * beat,
        act === 'hall'
      )
  }
  /** Men humming in a stone room: every note three times over, out of tune
   * by a hair, with the vowel swelling after the attack. */
  private voices(at: number, chord: readonly number[], long: number, close: boolean) {
    const { f } = this,
      { organ } = this.house!
    const level = close ? 0.03 : 0.016
    const last = close ? long / 3.4 : long
    chord.forEach((key, i) => {
      for (const [bend, pan] of [
        [0.9965, -0.4],
        [1, 0.05],
        [1.0042, 0.42],
      ]) {
        const pitch = hertz(key) * bend
        f.note('triangle', at, pitch, last * 1.12, level * (i ? 1 : 1.5), pan, 1, last * 0.34, organ, true)
        f.note('sine', at, pitch * 2, last, level * 0.42, pan, 1, last * 0.42, organ, true)
        if (i > 1) f.note('sine', at, pitch * 3, last, level * 0.16, -pan, 1, last * 0.45, organ, true)
      }
    })
  }
  private echo(cue: Cue, at: number, level: number, pan: number, m: Memory) {
    const { f } = this,
      { hall, dry, organ } = this.house!
    if (cue === 'step') {
      const fast = m.hero.speed > 3.6,
        soft = m.crouching ? 0.2 : fast ? 1 : 0.5
      const stone = m.act !== 'camp'
      const clip = ('step' + floor(random() * 6)) as 'step0'
      f.shot(clip, at, 0.3 * soft, 0, variation(0.07) * (stone ? 0.98 : 0.8), stone ? hall : dry)
      // Mail over a padded coat.
      f.burst(at + 0.02, 5200, 0.06, 0.05 * soft, 0, dry, 0.01)
    } else if (cue === 'bell') this.bell(at, 0.26)
    else if (cue === 'horn')
      for (const [late, key, long] of [
        [0, 50, 1],
        [1.05, 57, 2.6],
      ])
        for (const [k, size] of [
          [1, 1],
          [2, 0.6],
          [3, 0.34],
          [4, 0.16],
        ])
          f.note('sawtooth', at + late, hertz(key) * k * 0.5, long, 0.07 * size, 0.3, 1.004, 0.12, hall, true)
    else if (cue === 'ignite') {
      f.burst(at, 1700, 0.5, 0.2, 0, dry, 0.12)
      f.burst(at + 0.2, 700, 0.8, 0.16, 0, dry, 0.3)
    } else if (cue === 'blaze') {
      f.burst(at, 240, 1.6, 0.8 * level + 0.1, pan, hall, 0.35)
      f.burst(at + 0.1, 900, 1.1, 0.4 * level, pan, hall, 0.3)
      for (let i = 0; i < 12; i++) f.burst(at + 0.3 + 2 * random(), 2600, 0.03, 0.2 * level, pan, hall, 0.001)
    } else if (cue === 'hail') {
      f.note('sawtooth', at, 190, 0.2, 0.05 * level, pan, 1.15, 0.03, hall)
      f.note('sine', at, 98, 0.5, 0.3, 0, 0.8, 0.01, dry)
    } else if (cue === 'spotted') {
      for (const k of [38, 45, 50, 51]) this.pipe(at, hertz(k), 1.2, 0.07, 0.02, organ)
      f.note('sine', at, 52, 0.5, 0.4, 0, 0.7, 0.005, dry)
    } else if (cue === 'lapse') {
      // The tape runs backwards for a moment.
      for (let i = 0; i < 6; i++)
        f.note('triangle', at + 0.12 * i, 220 * 1.3 ** i, 0.3, 0.05, 0.2 * (i % 2 ? 1 : -1), 0.7, 0.2, hall)
      f.burst(at, 1200, 1.3, 0.24, 0, hall, 1.1)
    } else if (cue === 'tin') this.tin(at)
    else if (cue === 'latch') {
      f.shot('unlatch', at, 0.4, pan, 0.8, hall)
      f.burst(at + 0.3, 150, 0.4, 0.8, pan, hall, 0.01)
    }
  }
  /** An aluminium cup against its chain. Nothing about it rings. */
  private tin(at: number) {
    const { dry } = this.house!
    for (const [late, level] of [
      [0, 1],
      [0.13, 0.5],
      [0.22, 0.25],
    ]) {
      this.f.note('square', at + late, 1480, 0.06, 0.05 * level, 0, 0.94, 0.001, dry)
      this.f.note('triangle', at + late, 2330, 0.09, 0.12 * level, 0, 0.96, 0.001, dry)
      this.f.burst(at + late, 3100, 0.05, 0.3 * level, 0, dry, 0.001)
    }
  }
  private weather(n: Night, now: number) {
    const t = n.time
    const { howl, muffle } = this.house!
    const room: Room = n.hero.room
    const high = room.id === 'tower' ? 1 : room.id === 'landing' || room.id === 'gallery' ? 0.6 : 0.35
    const deep = room.id === 'cellar' || room.id === 'crypt'
    const gust = 0.55 + 0.3 * sin(t * 0.23) + 0.2 * sin(t * 0.61 + 2)
    const day = n.day ? 0.3 : 1
    this.gale!((deep ? 0.016 : 0.036 + 0.034 * high) * gust * day, 0.8 + 0.2 * gust, 0, 0.4)
    this.whistle!((deep ? 0.08 : 0.85 * high) * max(0, gust - 0.35) * day, 1, 0.3 * sin(t * 0.17), 0.5)
    muffle.frequency.setTargetAtTime(deep ? 190 : 330 + 260 * high * gust, now, 0.4)
    howl.frequency.setTargetAtTime(340 + 300 * gust + 60 * sin(t * 1.3), now, 0.35)
    const e = this.ear(n, hearth, footing(n.hero))
    const near = ['hall', 'gallery', 'landing', 'dining'].includes(room.id)
    this.fire!(near ? 0.34 * e.level : 0, 1, e.pan, 0.3)

    if (now > this.next.creak) {
      this.next.creak = now + 6 + 11 * random()
      this.creak(now, 0.05 + 0.05 * random(), random() * 1.4 - 0.7)
    }
    if (!n.day && now > this.next.wolf) {
      this.next.wolf = now + 26 + 24 * random()
      if (!deep) this.wolves(now, high)
    }
    // Going since Ilie wound it, or since 1640 on a visit.
    const wound = n.mode === 'visit' || n.chapter > 0 || n.step > 0
    if (wound && now > this.next.tick) {
      const pace = 1
      this.next.tick = max(now, this.next.tick + pace)
      const tower = this.ear(n, { x: 1.6, z: -29 }, footing(n.hero) - 9)
      const level = 0.05 + 0.4 * tower.level
      const up = (this.step = 1 - this.step)
      this.f.burst(now + 0.01, up ? 1500 : 1150, 0.05, level * 0.5, tower.pan, this.house!.hall, 0.001)
      this.f.note('sine', now + 0.01, up ? 196 : 165, 0.16, level * 0.24, tower.pan, 0.9, 0.002, this.house!.hall)
    }
  }
  /** Wool over stone, his bats, and Ilie's own heart. */
  private company(n: Night, now: number, dt: number) {
    const { count } = n
    const e = this.ear(n, count, footing(count) - footing(n.hero))
    const glide = n.scene?.name === 'dawn' ? 0 : min(1, count.speed / 3)
    this.robe!((1 - count.scatter) * glide * 0.12 * e.level, 1.9 + 0.6 * glide, e.pan, 0.12)
    if (count.scatter > 0.25 && now > this.next.chirp) {
      this.next.chirp = now + 0.05 + 0.1 * random()
      const hall = this.house!.hall
      this.f.burst(now, 700 + 500 * random(), 0.045, 0.3 * e.level, e.pan, hall, 0.004)
      if (random() < 0.4)
        this.f.note('sine', now, 5200 + 1900 * random(), 0.035, 0.035 * e.level, e.pan, 0.72, 0.003, hall)
    }
    const { dread } = n
    if (dread > 0.22 && now > this.next.beat) {
      const gap = 0.92 - 0.5 * dread
      this.next.beat = max(now, this.next.beat + gap)
      const level = 0.55 * (dread - 0.15)
      for (const [late, size] of [
        [0, 1],
        [0.13 + 0.05 * (1 - dread), 0.66],
      ])
        this.f.note('sine', now + late, 58, 0.16, level * size, 0, 0.6, 0.008, this.house!.dry)
    }
    // Holding his breath, and letting it go.
    if (n.hidden && n.breath < 0.25 && random() < dt * 2)
      this.f.burst(now, 1900, 0.22, 0.05, 0, this.house!.dry, 0.08)
  }

  // -- Things that make a noise ---------------------------------------------
  private creak(at: number, level: number, pan: number, long = 0.5) {
    const hall = this.house!.hall
    const pitch = 90 + 90 * random()
    // A plank slips and sticks: a run of tiny knocks that slows down.
    let t = 0
    for (let i = 0; i < 16 && t < long; i++) {
      const k = i / 16
      this.f.note(
        'sawtooth',
        at + t,
        pitch * (1 + 1.6 * sin(PI * k)),
        0.028,
        level * (0.5 + sin(PI * k)),
        pan,
        0.8,
        0.002,
        hall
      )
      t += 0.014 + 0.03 * k * variation(0.5)
    }
    this.f.burst(at, 520, long * 0.7, level * 0.5, pan, hall, 0.05)
  }
  private wolves(at: number, high: number) {
    const { muffle, hall } = this.house!
    const to = high > 0.5 ? hall : muffle
    const pan = random() * 1.4 - 0.7
    const many = 2 + floor(random() * 2)
    for (let i = 0; i < many; i++) {
      const t = at + i * (1.1 + random()),
        top = 480 * variation(0.12)
      const level = 0.05 + 0.03 * high
      this.f.note('triangle', t, top * 0.62, 0.7, level * 0.8, pan, 1.6, 0.3, to)
      this.f.note('triangle', t + 0.42, top, 2.3, level, pan, 0.86, 0.3, to, true)
      this.f.note('sine', t + 0.42, top * 2.01, 2, level * 0.3, pan, 0.86, 0.4, to, true)
    }
  }
  /** A bronze bell overhead, by its partials. */
  private bell(at: number, level: number, pan = 0) {
    const { hall } = this.house!
    const root = 146.8
    for (const [ratio, long, size] of [
      [0.5, 5.2, 0.55],
      [1, 4.2, 0.7],
      [1.19, 3.1, 0.55],
      [1.5, 2.4, 0.32],
      [2, 2.6, 0.5],
      [2.52, 1.3, 0.24],
      [3.01, 1, 0.2],
      [4.1, 0.6, 0.14],
    ])
      this.f.note('sine', at, root * ratio, long, level * size, pan, 0.999, 0.003, hall)
    this.f.burst(at, 2300, 0.05, level * 0.6, pan, hall, 0.001)
  }
  private cue(s: Sound, n: Night, now: number) {
    const { f } = this,
      { hall, dry, organ } = this.house!
    const own = hypot(s.x - n.hero.x, s.z - n.hero.z) < 0.4
    const e = own ? { level: 1, pan: 0 } : this.ear(n, s, s.y - footing(n.hero))
    const at = now + 0.01,
      { level, pan } = e
    const cues: Record<Cue, () => void> = {
      bell: () => this.bell(at, 0.33),
      step: () => {
        const fast = n.hero.speed > 3.3,
          soft = n.crouching ? 0.22 : fast ? 1 : 0.55
        const clip = ('step' + floor(random() * 6)) as 'step0'
        const wood = !['cellar', 'crypt', 'vestibule'].includes(n.hero.room.id)
        f.shot(clip, at, 0.34 * soft, 0, variation(0.07) * (wood ? 0.86 : 1.02), hall)
        f.burst(at, wood ? 190 : 900, 0.07, (wood ? 0.42 : 0.1) * soft, 0, dry, 0.002)
        if (wood && random() < 0.1) this.creak(at, 0.05 * soft, 0, 0.22)
      },
      bats: () => {
        for (let i = 0; i < 26; i++) {
          const t = at + i * 0.028 * variation(0.4)
          f.burst(
            t,
            500 + 900 * random(),
            0.06,
            0.34 * level * (1 - i / 34),
            pan + random() * 0.5 - 0.25,
            hall,
            0.004
          )
          if (i % 3 === 0) f.note('sine', t, 4700 + 2400 * random(), 0.04, 0.05 * level, pan, 0.7, 0.003, hall)
        }
      },
      form: () => {
        f.burst(at, 340, 0.7, 0.4 * level, pan, hall, 0.5)
        f.note('sine', at + 0.1, 70, 0.7, 0.3 * level, pan, 1.5, 0.45, hall)
      },
      hiss: () => {
        f.burst(at, 5200, 0.75, 0.3 * level, pan, hall, 0.05)
        f.burst(at + 0.04, 2700, 0.5, 0.24 * level, pan, hall, 0.03)
      },
      spotted: () => {
        for (const k of [38, 50, 56, 59, 62, 68]) this.pipe(at, hertz(k), 1.15, 0.1, 0.012, organ)
        f.note('sine', at, 52, 0.5, 0.5, 0, 0.7, 0.005, dry)
      },
      power: () => {
        f.shot('gear_flareLoad', at, 0.3, 0.2, 0.7, hall)
        f.burst(at, 260, 0.1, 0.8, 0.2, hall, 0.001)
        f.note('sawtooth', at, 100, 1.5, 0.09, 0, 0.32, 0.01, hall)
      },
      wind: () => {
        for (let i = 0; i < 22; i++) {
          const t = at + i * 0.138
          f.burst(t, 1500 + 34 * i, 0.03, 0.24, pan, hall, 0.001)
          f.note('square', t, 240 + 5 * i, 0.03, 0.05, pan, 0.8, 0.001, hall)
        }
      },
      cloth: () => {
        for (const late of [0, 0.32, 0.6]) f.burst(at + late, 1300, 0.26, 0.15, pan, dry, 0.07)
      },
      paper: () => {
        f.shot('paperFold', at, 0.5, pan, 0.95, dry)
        for (let i = 0; i < 4; i++) f.burst(at + 0.5 + i * 0.42, 3400, 0.16, 0.09, pan, dry, 0.03)
      },
      latch: () => {
        f.shot('unlatch', at, 0.5, pan, 0.8, hall)
        this.creak(at + 0.25, 0.14, pan, 0.8)
        f.burst(at + 1.05, 170, 0.18, 0.8, pan, hall, 0.002)
      },
      shutter: () => {
        this.creak(at, 0.2, pan, 1.1)
        f.burst(at + 1.5, 150, 0.3, 1.1, pan, hall, 0.002)
        f.shot('slam', at + 1.5, 0.35, pan, 0.8, hall)
      },
      hide: () => {
        f.burst(at, 900, 0.4, 0.2, pan, dry, 0.12)
        for (let i = 0; i < 5; i++)
          f.note('triangle', at + i * 0.045, 1900 + 260 * i, 0.03, 0.03, pan, 1, 0.002, dry)
      },
      garlic: () => {
        f.burst(at, 1000, 0.16, 0.3, 0, dry, 0.02)
        for (let i = 0; i < 3; i++) f.burst(at + 0.1 + i * 0.05, 420, 0.05, 0.22, 0, dry, 0.002)
      },
      click: () => {
        f.burst(at, 3000, 0.025, 0.4, 0, dry, 0.001)
        f.burst(at + 0.045, 1700, 0.03, 0.24, 0, dry, 0.001)
      },
      battery: () => {
        for (const late of [0, 0.12, 0.3]) f.burst(at + late, 2100, 0.03, 0.3, 0, dry, 0.001)
        f.note('triangle', at + 0.34, 660, 0.12, 0.08, 0, 1.3, 0.004, dry)
      },
      caught: () => {
        for (const k of [26, 38, 50, 53, 56, 59, 62]) this.pipe(at, hertz(k), 2.6, 0.12, 0.01, organ)
        f.burst(at, 700, 0.8, 0.5, 0, hall, 0.2)
        f.note('sine', at + 0.9, 60, 0.7, 0.5, 0, 0.5, 0.01, dry)
      },
      // Down a tritone and a semitone, while the candles lean over.
      turn: () => {
        const up = n.scene?.name === 'finale'
        for (const [late, chord] of up
          ? ([
              [0, [38, 50, 53, 57]],
              [2.6, [43, 50, 55, 59]],
              [5.2, [38, 50, 57, 62, 66]],
            ] as const)
          : ([
              [0, [50, 57, 62, 65]],
              [2.5, [44, 56, 59, 62]],
              [5, [38, 49, 53, 57, 62]],
            ] as const))
          for (const k of chord) this.pipe(at + late, hertz(k), 3.1, 0.055, 0.7, organ)
        f.burst(at + 1, 300, 5.4, 0.3 * level, pan, hall, 2.6)
        if (!up) for (const late of [2.2, 3.1, 3.9, 4.5]) f.burst(at + late, 1100, 0.5, 0.14, pan, hall, 0.2)
      },
      tin: () => this.tin(at),
      horn: () => {},
      ignite: () => {},
      blaze: () => {},
      hail: () => {},
      lapse: () => {},
      won: () => {
        ;[38, 50, 57, 62, 66, 69, 74].forEach((k, i) =>
          this.pipe(at + 0.3 + i * 0.13, hertz(k), 7 - i * 0.13, 0.075, 0.5, organ)
        )
      },
    }
    cues[s.cue]()
  }

  // -- The organ ------------------------------------------------------------
  /** One key held down: eight-foot, four-foot and a quint, slightly out of
   * true, because the tuner retired in 1961. */
  private pipe(at: number, pitch: number, long: number, level: number, attack: number, to: AudioNode) {
    const { f } = this
    f.note('triangle', at, pitch * 0.9985, long, level, -0.18, 1, attack, to, true)
    f.note('triangle', at, pitch * 2.004, long, level * 0.45, 0.2, 1, attack, to, true)
    f.note('sine', at, pitch * 3, long, level * 0.2, 0.05, 1, attack, to, true)
    if (pitch < 160) f.note('sine', at, pitch * 0.5, long, level * 0.7, 0, 1, attack, to, true)
  }
  /** Written a bar ahead: humming while he is polite, held chords while he
   * looks, a running figure when he has seen Ilie, and D major with every
   * shutter that opens. */
  private music(n: Night, now: number) {
    const { organ } = this.house!
    const { count, scene } = n
    const mood = scene
      ? ['midnight', 'arrival', 'wake', 'recall'].includes(scene.name)
        ? scene.name === 'midnight'
          ? ''
          : 'hum'
        : ''
      : n.mode === 'visit' || !count.hungry
        ? 'hum'
        : count.mood === 'chase'
          ? 'chase'
          : 'prowl'
    if (mood !== this.mood) {
      // A chase starts on the beat of the shout, anything else waits.
      if (mood === 'chase') this.next.bar = now + 0.85
      this.mood = mood
      this.bar = 0
    }
    if (!mood || now < this.next.bar - 0.12) return
    const at = max(now + 0.02, this.next.bar)
    const bar = this.bar++
    if (mood === 'hum') {
      const beat = 0.62
      this.next.bar = at + 3 * beat
      // Bars of silence between verses.
      const verse = bar % 11
      if (verse >= 6) return
      const far = 0.35 + 0.65 * this.ear(n, count, footing(count) - footing(n.hero)).level
      for (let i = 0; i < 3; i++) {
        const key = waltz[verse * 3 + i]
        if (!key) continue
        const t = at + i * beat + (i ? 0.03 : 0)
        const hall = this.house!.hall
        this.f.note('sine', t, hertz(key) * 0.996, beat * (i ? 0.8 : 1.7), 0.075 * far, -0.1, 1, 0.05, hall)
        this.f.note('triangle', t, hertz(key - 12) * 0.996, beat * 0.9, 0.045 * far, 0.1, 1, 0.05, hall)
      }
    } else if (mood === 'prowl') {
      const long = 4.4
      this.next.bar = at + long
      const level = 0.02 + 0.045 * n.dread
      if (bar % 2 === 0 || n.dread > 0.4)
        for (const key of prowl[floor(bar / 2) % prowl.length])
          this.pipe(at, hertz(key - 12), long * 1.15, level, 1.3, organ)
      if (n.dread > 0.45) this.pipe(at + long / 2, hertz(68), 0.9, 0.03 * n.dread, 0.2, organ)
    } else {
      const beat = 0.196
      this.next.bar = at + 8 * beat
      const low = pedal[bar % pedal.length]
      this.pipe(at, hertz(low), beat * 3.6, 0.13, 0.012, organ)
      this.pipe(at + 4 * beat, hertz(low + (bar & 1 ? 1 : 12)), beat * 3.4, 0.1, 0.012, organ)
      const shift = [0, 0, -4, -2, 0, 3, -5, -5][bar % 8]
      for (let i = 0; i < 8; i++) {
        const key = pursuit[(bar % 2) * 8 + i] + shift
        this.pipe(at + i * beat, hertz(key), beat * 0.92, 0.052, 0.008, organ)
      }
    }
  }
}
