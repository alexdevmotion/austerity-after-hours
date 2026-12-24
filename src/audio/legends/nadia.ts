import type { Move } from '../../legends/nadia/elements.ts'
import type { Nadia } from '../../legends/nadia/index.ts'
import { apparatus, beam, inside } from '../../legends/nadia/places.ts'
import { bow, leap, notes, oops } from '../../legends/nadia/waltz.ts'
import type { Simulation } from '../../simulation.ts'
import type { Field, Loop } from '../field.ts'
import type { LegendAudio } from './index.ts'
import { Piano } from './nadia-piano.ts'

/** Seconds from the first cue of a movement, or beats for the walk, at which a hand or a foot comes
 * down on the beam, and how hard. */
const contacts: Partial<Record<Move, readonly (readonly [number, number])[]>> = {
  urcare: [
    [-0.43, 0.5],
    [0.57, 0.85],
  ],
  mers: [
    [0, 0.3],
    [1, 0.3],
    [2, 0.3],
  ],
  cumpana: [[2.5, 0.28]],
  saritura: [
    [0.51, 0.9],
    [0.88, 0.4],
  ],
  intoarcere: [[0.9, 0.25]],
  roata: [
    [-0.39, 0.4],
    [0, 0.55],
    [0.17, 0.5],
    [0.95, 0.6],
    [1.3, 0.55],
    [1.89, 0.25],
  ],
  pirueta: [[1.05, 0.4]],
  flic: [
    [-0.46, 0.4],
    [-0.03, 0.6],
    [0.11, 0.5],
    [0.52, 0.9],
    [1.14, 0.9],
    [1.52, 1],
  ],
  rondat: [
    [-1.1, 0.35],
    [-0.7, 0.4],
    [-0.33, 0.5],
    [-0.03, 0.6],
    [0.1, 0.5],
  ],
  drept: [
    [-1.5, 0.3],
    [-1.1, 0.35],
    [-0.65, 0.4],
    [-0.23, 0.6],
  ],
  climb: [
    [0.45, 0.45],
    [1.7, 0.4],
  ],
}
/** Chalk on the palms while he waits. */
const chalk = [0.8, 1.1, 1.4, 1.7] as const

/** A small stand clapping, each with their own hands and their own idea of the beat. */
function clapping(ctx: BaseAudioContext) {
  const rate = 24000,
    seconds = 3.6
  const buffer = ctx.createBuffer(1, rate * seconds, rate)
  const out = buffer.getChannelData(0)
  for (let who = 0; who < 13; who++) {
    const tone = 750 + 1150 * Math.random(),
      every = seconds / Math.round(seconds * (3.4 + 1.5 * Math.random()))
    const near = 0.35 + 0.65 * Math.random()
    for (let t = Math.random() * every; t < seconds; t += every) {
      const at = Math.floor((t + 0.02 * Math.random()) * rate)
      const w = (2 * Math.PI * tone * (0.94 + 0.12 * Math.random())) / rate
      let a = 0,
        b = 0
      for (let i = 0; i < 520; i++) {
        // Noise through one resonance: the hollow of two palms.
        const x = (Math.random() * 2 - 1) * Math.exp(-i / 60)
        const y = x + 1.72 * Math.cos(w) * a - 0.74 * b
        b = a
        a = y
        out[(at + i) % out.length] += y * near * 0.1
      }
    }
  }
  return buffer
}

/** Sixty tonnes of concrete and glass, and hardly a curtain. */
function hall(ctx: BaseAudioContext) {
  const length = Math.floor(ctx.sampleRate * 1.7)
  const ir = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let side = 0; side < 2; side++) {
    const s = ir.getChannelData(side)
    let last = 0
    for (let i = 0; i < length; i++) {
      const t = i / ctx.sampleRate
      last += (Math.random() * 2 - 1 - last) * (0.5 - 0.22 * t)
      s[i] = last * Math.exp(-3.6 * t) * Math.min(1, Math.max(0, (t - 0.018) * 30))
    }
    for (const ms of [27, 43, 68, 97])
      s[Math.round(((ms + side * 5) * ctx.sampleRate) / 1000)] += 2.4 * Math.exp(-ms / 60)
  }
  return ir
}

/** Piano, beam, mats and a stand of thirteen. The piano reads the same clock
 * as the routine, so a cue is a beat and a fall is a silence. */
export class NadiaAudio implements LegendAudio {
  private piano?: Piano
  private fx!: GainNode
  private crowd!: Loop
  private place!: StereoPannerNode
  /** Context time at the first bar line, smoothed over uneven frames. */
  private zero = NaN
  /** Beats already handed to the piano. */
  private sent = 0
  private playing = false
  private heard = -1
  private move?: Move
  private since = 0
  private applause = 0
  private phase = ''
  private phaseTime = 0

  constructor(private readonly f: Field) {}

  private open() {
    const { f } = this
    const { ctx } = f
    const room = ctx.createConvolver()
    room.buffer = hall(ctx)
    const music = f.bus(f.tunes, 1.45)
    this.place = ctx.createStereoPanner()
    this.place.connect(music)
    room.connect(f.bus(f.tunes, 0.5))
    this.place.connect(room)
    this.piano = new Piano(f, this.place)
    this.fx = f.bus(f.street, 1)
    const stone = ctx.createConvolver()
    stone.buffer = room.buffer
    this.fx.connect(stone)
    stone.connect(f.bus(f.street, 0.42))
    this.crowd = f.loop(clapping(ctx), this.fx)
  }

  update(g: Simulation, yaw: number, dt: number) {
    const n = g.life.legends.nadia
    const p = g.player
    if (!n.active && !inside(p, -9)) {
      this.pause()
      return false
    }
    if (!this.piano) this.open()
    const piano = this.piano!
    piano.tune()
    // The camera stands beside the mat while the piece is on.
    const dx = apparatus.piano.x - (n.active ? beam.x + 4 : p.x),
      dz = apparatus.piano.z - (n.active ? beam.z + 4 : p.z)
    const far = Math.hypot(dx, dz)
    const right = n.active ? 0.3 : (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(4, far)
    const { currentTime: now } = this.f.ctx
    this.place.pan.setTargetAtTime(right * 0.7, now, 0.08)
    const door = inside(p) || n.active ? 1 : 0.35
    piano.out.gain.setTargetAtTime(n.active ? 1 : (door * 0.8) / (1 + (far / 16) ** 2), now, 0.1)

    this.play(n, now)
    this.react(n, now)
    this.clap(n, dt)
    return n.active || inside(p)
  }

  private play(n: Nadia, now: number) {
    const piano = this.piano!
    const music = n.music
    if (!music || !piano.ready) {
      if (this.playing) {
        this.playing = false
        this.zero = NaN
        if (n.run?.phase !== 'flight') piano.lift()
      }
      return
    }
    const { clock, beat } = music
    const zero = now - clock
    if (!this.playing || !(Math.abs(zero - this.zero) < 0.09)) {
      if (this.playing) piano.lift(0.05)
      this.playing = true
      this.zero = zero
      this.sent = clock / beat - 0.02
    } else this.zero += (zero - this.zero) * 0.06
    const until = (clock + 0.16) / beat
    for (let bar = Math.max(0, Math.floor(this.sent / 3)); bar * 3 < until; bar++)
      for (const note of notes(bar))
        if (note.at >= this.sent && note.at < until) {
          // A country rubato: the second beat leans in, by a hair.
          const lean = note.at % 3 === 1 ? -0.012 : 0
          piano.play(note.key, this.zero + note.at * beat + lean, note.beats * beat, note.touch)
        }
    this.sent = until
  }

  private thud(at: number, hard: number) {
    const { f, fx } = this
    f.note('sine', at, 96, 0.17, 0.3 * hard, 0, 0.62, 0.002, fx)
    f.burst(at, 430, 0.055, 0.2 * hard, 0, fx, 0.002)
    // The guy chains answer from the feet of the apparatus.
    f.burst(at + 0.012, 2700, 0.09, 0.018 * hard, 0.1, fx, 0.004)
  }
  private mat(at: number, hard: number) {
    const { f, fx } = this
    f.note('sine', at, 62, 0.28, 0.5 * hard, 0, 0.55, 0.004, fx)
    f.burst(at, 190, 0.2, 0.5 * hard, 0, fx, 0.006)
    f.burst(at + 0.03, 900, 0.16, 0.05 * hard, 0, fx, 0.02)
  }
  private cough(at: number, hard: number) {
    const { f, fx } = this
    f.burst(at, 560, 0.1, 0.2 * hard, -0.45, fx, 0.006)
    f.burst(at + 0.01, 1350, 0.06, 0.09 * hard, -0.45, fx, 0.004)
    f.note('sawtooth', at + 0.02, 150, 0.09, 0.018 * hard, -0.45, 0.72, 0.01, fx)
  }
  private spring(at: number) {
    this.f.note('triangle', at, 118, 0.2, 0.07, 0, 1.6, 0.004, this.fx)
    this.f.burst(at, 520, 0.07, 0.12, 0, this.fx, 0.003)
  }
  private roll(keys: readonly number[], at: number, over: number, seconds: number, touch: number) {
    keys.forEach((key, i) => this.piano!.play(key, at + (over * i) / keys.length, seconds, touch))
  }

  private react(n: Nadia, now: number) {
    const { run } = n
    if (!run || !n.active) {
      this.heard = -1
      this.move = undefined
      this.phase = ''
      return
    }
    // A fresh attempt starts its own clock at zero.
    if (n.time < this.heard) this.heard = -1
    for (const { at, beat } of n.happened) {
      if (at <= this.heard) continue
      switch (beat.type) {
        case 'fall':
          this.roll(oops, now + 0.22, 0.05, 0.5, 0.5)
          this.mat(now + 0.5, 1)
          this.thud(now + 0.06, 0.7)
          break
        case 'takeoff':
          this.piano!.lift(0.3)
          this.spring(now)
          this.roll(leap, now + 0.05, 1.75, 1.4, 0.5)
          break
        case 'touch':
          this.piano!.lift(0.05)
          this.mat(now, 1)
          this.roll([38, 50, 57], now + 0.02, 0.02, 1.8, 0.8)
          break
        case 'step':
          this.mat(now + 0.05, 0.35)
          this.roll([75, 74], now + 0.1, 0.2, 0.3, 0.4)
          break
        case 'sat':
          this.mat(now + 0.5, 0.8)
          this.roll(oops, now + 0.55, 0.06, 0.7, 0.45)
          break
        case 'stuck':
          this.roll(bow, now, 0.34, 2.6, 0.75)
          break
      }
    }
    if (n.happened.length) this.heard = Math.max(this.heard, n.happened[n.happened.length - 1].at)

    const { motion } = run
    const { move } = motion
    const t = move === 'mers' ? motion.t / motion.beat : motion.t
    const from = move === this.move ? this.since : t - 1 / 60
    for (const [at, hard] of contacts[move] ?? []) if (at > from && at <= t) this.thud(now, hard)
    if (move === 'wait')
      for (const at of chalk) if (at > from && at <= t) this.f.burst(now, 1900, 0.05, 0.05, -0.1, this.fx, 0.002)
    this.move = move
    this.since = t

    // Relays in the scoreboard, then the last one to fall.
    const time = run.phase === this.phase ? this.phaseTime : 0
    if (run.phase === 'marking' && run.since < 1.75 && Math.floor(run.since * 8) !== Math.floor(time * 8))
      this.f.burst(now, 3300, 0.02, run.since > 1.62 ? 0.11 : 0.045, -0.35, this.fx, 0.001)
    // Nobody claps for one out of ten. Somebody on the bench has a cold.
    if (run.baffled && run.phase === 'marking')
      for (const [at, hard] of [
        [3.1, 1],
        [3.42, 0.7],
      ])
        if (time < at && run.since >= at) this.cough(now, hard)
    this.phase = run.phase
    this.phaseTime = run.since
  }

  private clap(n: Nadia, dt: number) {
    const want = n.applause
    this.applause += (want - this.applause) * (1 - Math.exp(-dt * (want > this.applause ? 3 : 1.6)))
    this.crowd(this.applause * 0.5, 1, 0, 0.1)
  }

  pause() {
    if (!this.piano) return
    if (this.playing) {
      this.piano.lift()
      this.playing = false
      this.zero = NaN
    }
    this.applause = 0
    this.crowd(0)
  }
}
