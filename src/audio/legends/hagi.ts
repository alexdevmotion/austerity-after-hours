import { goal } from '../../legends/hagi/places.ts'
import type { Round } from '../../legends/hagi/round.ts'
import type { Simulation } from '../../simulation.ts'
import { equipmentRate, recording } from '../equipment.ts'
import type { Field, Loop } from '../field.ts'
import type { LegendAudio } from './index.ts'

type Take =
  | 'kick'
  | 'tap'
  | 'turf'
  | 'post'
  | 'net'
  | 'gloves'
  | 'body'
  | 'whistle'
  | 'clap'
  | 'roar'
  | 'groan'
  | 'chant'
  | 'murmur'
  | 'kids'
const unit = (x: number) => Math.min(1, Math.max(0, x))
/** Formants of the vowels a terrace uses, in hertz. */
const vowels = { a: [760, 1220, 2520], o: [480, 860, 2450], u: [330, 760, 2300], e: [520, 1720, 2480] } as const
type Vowel = keyof typeof vowels

/** Dozens of throats on one vowel at a time. Everybody has his own pitch,
 * start and wobble; the mouths share three resonances per section. */
function throng(
  seconds: number,
  seed: number,
  people: number,
  sing: (t: number, who: number) => readonly [pitch: number, level: number],
  mouth: (t: number) => readonly [from: Vowel, to: Vowel, mix: number],
  size = 1
) {
  const take = recording(seconds, seed)
  const { out, noise } = take
  const rate = equipmentRate
  const step = 24
  for (let part = 0; part < 3; part++) {
    const n = Math.ceil(people / 3)
    const phase = Float32Array.from({ length: n }, () => (noise() + 1) * 0.5)
    const voice = Float32Array.from(
      { length: n },
      (_, i) => [112, 148, 214][part] * (1 + 0.16 * noise() + 0.02 * i)
    )
    const late = Float32Array.from({ length: n }, () => 0.09 * (noise() + 1))
    const speed = Float32Array.from({ length: n }, () => 4.6 + 1.4 * noise())
    const turn = new Float32Array(n),
      loud = new Float32Array(n)
    const low = [0, 0, 0],
      band = [0, 0, 0],
      f = [0, 0, 0]
    const scale = size * [0.95, 1.02, 1.17][part]
    for (let i = 0; i < out.length; i++) {
      if (i % step === 0) {
        const t = i / rate
        for (let k = 0; k < n; k++) {
          const [pitch, level] = sing(t - late[k], k + part * 7)
          const sway = Math.sin(t * speed[k] * 6.28 + k)
          turn[k] = (voice[k] * size * pitch * (1 + 0.012 * sway)) / rate
          loud[k] = level * (0.8 + 0.2 * Math.sin(t * speed[k] + k * 2.1))
        }
        const [a, b, u] = mouth(t)
        for (let k = 0; k < 3; k++)
          f[k] = 2 * Math.sin((Math.PI * scale * (vowels[a][k] * (1 - u) + vowels[b][k] * u)) / rate)
      }
      let glottis = 0,
        air = 0
      for (let k = 0; k < n; k++) {
        phase[k] += turn[k]
        if (phase[k] >= 1) phase[k] -= 1
        // A soft buzz: most of the energy low, an edge at every closure.
        const p = phase[k]
        glottis += loud[k] * (p < 0.62 ? p * (1.24 - p) * 2.6 - 0.62 : -0.62 + 0.35 * (p - 0.62))
        air += loud[k]
      }
      const x = (glottis + 0.26 * air * noise()) / Math.sqrt(n)
      for (let k = 0; k < 3; k++) {
        low[k] += f[k] * band[k]
        band[k] += f[k] * (x - low[k] - 0.16 * band[k])
        out[i] += band[k] * [0.5, 0.34, 0.13][k] * 0.34
      }
    }
  }
  return take
}
const rise = (t: number, a: number, b: number) => {
  const u = unit((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}

/** Every sound of the ground, made from scratch: wet leather, tubular
 * goalposts, a rope net, and a terrace that cannot sing but does. */
export function footballTake(kind: Take): Float32Array {
  switch (kind) {
    case 'kick': {
      const { ring, rasp, finish } = recording(0.42, 10101989)
      ring(0, 58, 0.95, 0.05)
      ring(0.001, 96, 0.8, 0.042)
      ring(0.002, 171, 0.52, 0.03)
      ring(0.003, 268, 0.3, 0.024)
      ring(0.001, 612, 0.2, 0.009)
      rasp(0, 0.02, 0.08, 3900, 1300, 0.9)
      rasp(0.004, 0.085, 0.12, 1250, 260, 0.5)
      // Water thrown off the leather.
      rasp(0.012, 0.21, 0.09, 5200, 2600, 0.16)
      return finish(1.7)
    }
    case 'tap': {
      const { ring, rasp, finish } = recording(0.24, 4021)
      ring(0, 118, 0.6, 0.03)
      ring(0.001, 214, 0.36, 0.022)
      rasp(0, 0.03, 0.1, 2100, 600, 0.42)
      return finish(1.2)
    }
    case 'turf': {
      const { ring, rasp, finish } = recording(0.26, 771)
      ring(0, 92, 0.62, 0.032)
      ring(0.002, 163, 0.26, 0.022)
      rasp(0, 0.09, 0.06, 900, 260, 0.42)
      rasp(0.006, 0.16, 0.12, 4300, 2100, 0.14)
      return finish(1.25)
    }
    case 'post': {
      const { ring, rasp, finish } = recording(1.5, 3661)
      // A welded tube seven metres long, struck near one end.
      for (const [hz, gain, decay] of [
        [183, 0.5, 0.2],
        [407, 0.44, 0.32],
        [412.5, 0.3, 0.3],
        [806, 0.3, 0.26],
        [1318, 0.2, 0.2],
        [1984, 0.13, 0.13],
        [2790, 0.09, 0.08],
      ])
        ring(0.001, hz, gain, decay)
      ring(0, 88, 0.62, 0.05)
      rasp(0, 0.016, 0.08, 3600, 1500, 0.8)
      return finish(1.35)
    }
    case 'net': {
      const { rasp, noise, finish } = recording(0.85, 902)
      rasp(0, 0.36, 0.05, 2700, 900, 0.75)
      rasp(0.03, 0.62, 0.12, 5600, 2300, 0.3)
      for (let i = 0; i < 26; i++)
        rasp(0.02 + 0.021 * i + 0.01 * noise(), 0.02, 0.2, 3600 + 900 * noise(), 1500, 0.2)
      return finish(1.3)
    }
    case 'gloves': {
      const { ring, rasp, finish } = recording(0.3, 1207)
      ring(0, 134, 0.6, 0.026)
      ring(0.002, 246, 0.35, 0.018)
      rasp(0, 0.045, 0.05, 2600, 620, 0.95)
      rasp(0.02, 0.17, 0.2, 1500, 700, 0.17)
      return finish(1.5)
    }
    case 'body': {
      const { ring, rasp, finish } = recording(0.32, 6113)
      ring(0, 76, 0.85, 0.04)
      ring(0.002, 149, 0.4, 0.028)
      rasp(0, 0.07, 0.06, 1500, 330, 0.7)
      return finish(1.4)
    }
    case 'whistle': {
      const { out, rasp, noise, finish } = recording(0.62, 1989)
      rasp(0, 0.6, 0.05, 2500, 3300, 0.2)
      let phase = 0
      for (let i = 0; i < out.length; i++) {
        const t = i / equipmentRate
        const pea = Math.sin(t * 176 + 0.9 * Math.sin(t * 41))
        const air = Math.min(1, t * 34) * unit((0.6 - t) * 13)
        phase += (2 * Math.PI * (2460 + 240 * air + 95 * pea + 50 * noise())) / equipmentRate
        out[i] += air * (0.5 + 0.24 * pea) * (Math.sin(phase) + 0.24 * Math.sin(phase * 1.093))
      }
      return finish(1.05)
    }
    case 'clap': {
      const { ring, rasp, noise, finish } = recording(0.4, 5417)
      for (let i = 0; i < 74; i++) {
        const at = 0.05 + 0.045 * (noise() + noise())
        const far = 0.4 + 0.3 * (noise() + 1)
        rasp(Math.max(0, at), 0.02, 0.08, 1500 + 700 * noise(), 900, 0.5 * far)
        if (i % 3 === 0) ring(Math.max(0, at), 780 + 320 * noise(), 0.1 * far, 0.008)
      }
      rasp(0.06, 0.32, 0.1, 1300, 600, 0.16)
      return finish(0.95)
    }
    case 'roar': {
      const { out, rasp, noise, finish } = throng(
        4.6,
        881,
        30,
        (t, who) => {
          const up = rise(t, 0.02 + 0.03 * (who % 5), 0.3 + 0.05 * (who % 4))
          return [1.32 + 0.34 * up - 0.3 * rise(t, 1.4, 4.4), up * (1 - rise(t, 1.9, 4.55)) * 1.05]
        },
        (t) => ['o', 'a', rise(t, 0, 0.35)]
      )
      rasp(0, 4.3, 0.07, 1300, 900, 0.36)
      for (let i = 0; i < 230; i++) {
        const at = 0.5 + 3.4 * ((noise() + 1) / 2) ** 0.8
        rasp(at, 0.018, 0.1, 1700 + 700 * noise(), 1000, 0.2 * (1 - rise(at, 2.4, 4.3)))
      }
      for (let i = 0; i < out.length; i++) out[i] *= 0.62
      return finish(1.5)
    }
    case 'groan':
      return throng(
        2.1,
        4457,
        27,
        (t) => [1.18 - 0.36 * rise(t, 0.18, 1.7), rise(t, 0, 0.16) * (1 - rise(t, 0.75, 2.05)) * 0.95],
        (t) => ['o', 'u', rise(t, 0.3, 1.3)]
      ).finish(1.15)
    case 'chant': {
      // Four notes and a clap, the tune every ground in the world knows.
      const tune: readonly (readonly [at: number, end: number, pitch: number])[] = [
        [0, 0.42, 1],
        [0.5, 1.3, 1.335],
        [1.5, 1.86, 1.335],
        [1.94, 2.26, 1.19],
        [2.34, 2.66, 1.335],
        [2.74, 3.06, 1.19],
        [3.14, 4.1, 1],
      ]
      const { rasp, noise, finish } = throng(
        4.8,
        24101,
        30,
        (t) => {
          for (const [a, b, p] of tune)
            if (t >= a - 0.02 && t < b + 0.12)
              return [p * 1.2, rise(t, a - 0.02, a + 0.07) * (1 - rise(t, b - 0.06, b + 0.1))]
          return [1.2, 0]
        },
        (t) => ['o', 'e', 0.5 - 0.5 * Math.cos(t * 7.85)]
      )
      for (const beat of [0.5, 1.5, 2.34, 3.14, 4.2, 4.42])
        for (let i = 0; i < 26; i++)
          rasp(Math.max(0, beat + 0.028 * (noise() + noise())), 0.018, 0.1, 1600 + 600 * noise(), 900, 0.24)
      return finish(1.05)
    }
    case 'murmur': {
      const seconds = 6
      const { out, finish } = throng(
        seconds,
        733,
        21,
        // Short remarks to the neighbour, never two in step.
        (t, who) => {
          const p = (t * (0.8 + 0.07 * (who % 6)) + who * 0.61) % 2.2
          return [0.96 + 0.13 * Math.sin(t * 5 + who * 2.7), p < 1.5 ? 0.5 + 0.5 * Math.sin(p * 21 + who) : 0.04]
        },
        (t) => ['a', 'o', 0.5 + 0.5 * Math.sin(t * 9)]
      )
      // Overlap the ends, so that the loop has no seam.
      const n = Math.round(0.5 * equipmentRate)
      const body = out.length - n
      for (let i = 0; i < n; i++) out[i] = out[i] * (i / n) + out[body + i] * (1 - i / n)
      const loop = finish(0.9).slice(0, body)
      return loop
    }
    case 'kids':
      return throng(
        1.5,
        611,
        9,
        (t, who) => [
          1.22 + 0.4 * rise(t, 0.05, 0.3) - 0.25 * rise(t, 0.5, 1.4) + 0.02 * (who % 5),
          rise(t, 0.02, 0.12 + 0.02 * (who % 4)) * (1 - rise(t, 0.6 + 0.06 * (who % 5), 1.45)),
        ],
        (t) => ['e', 'a', rise(t, 0.1, 0.5)],
        1.55
      ).finish(1.2)
  }
}

/** Match night: the ball first, then a terrace that breathes with it. */
export class HagiAudio implements LegendAudio {
  private readonly takes = new Map<Take, AudioBuffer>()
  private readonly playing = new Set<{ source: AudioBufferSourceNode; gain: AudioParam }>()
  private murmur?: Loop
  private real?: Loop
  private round?: Round
  private cue = 0
  private kidCue = 0
  private beat = 0
  private song = 6
  private readonly queue: Take[] = ['gloves', 'post', 'net', 'chant', 'kick', 'clap', 'groan', 'roar', 'murmur']
  constructor(readonly f: Field) {}

  private take(kind: Take) {
    let buffer = this.takes.get(kind)
    if (!buffer) {
      const samples = footballTake(kind)
      buffer = this.f.ctx.createBuffer(1, samples.length, equipmentRate)
      buffer.getChannelData(0).set(samples)
      this.takes.set(kind, buffer)
    }
    return buffer
  }
  private play(kind: Take, level: number, pan = 0, rate = 1, far = 0, after = 0, to: AudioNode = this.f.space) {
    const { ctx } = this.f
    if (level < 0.002) return
    const at = ctx.currentTime + after
    const source = ctx.createBufferSource()
    source.buffer = this.take(kind)
    source.playbackRate.value = rate
    const side = ctx.createStereoPanner()
    side.pan.value = Math.max(-1, Math.min(1, pan))
    let from: AudioNode = source
    if (far > 6 || rate < 0.8) {
      const air = ctx.createBiquadFilter()
      air.frequency.value = (rate < 0.8 ? 2600 : 11000) / (1 + (far / 38) ** 2)
      air.Q.value = -3
      source.connect(air)
      from = air
    }
    from.connect(side)
    const gain = this.f.bus(to, level)
    side.connect(gain)
    source.start(at)
    const voice = { source, gain: gain.gain }
    this.playing.add(voice)
    source.onended = () => this.playing.delete(voice)
  }

  /** Synthesise what is still missing, one take a frame. */
  private rehearse() {
    const next = this.queue.pop()
    if (next) this.take(next)
  }

  pause() {
    this.murmur?.(0)
    this.real?.(0)
    if (!this.playing.size) return
    const now = this.f.ctx.currentTime
    for (const v of this.playing) {
      v.gain.setTargetAtTime(0, now, 0.02)
      v.source.stop(now + 0.12)
    }
    this.playing.clear()
  }

  update(g: Simulation, yaw: number, dt: number) {
    const legend = g.life.legends.hagi
    const r = legend.round
    if (!r) {
      if (this.round) {
        this.pause()
        this.round = undefined
      }
      this.street(g, yaw)
      return false
    }
    if (r !== this.round) {
      this.round = r
      this.cue = 0
      this.song = 5
    }
    this.rehearse()

    // Eyes and ears are behind the ball, looking at the goal.
    const slow = r.phase === 'replay'
    const inNet = slow && r.ilie.length % 2 === 0
    for (const c of r.cues) {
      if (c.id <= this.cue) continue
      this.cue = c.id
      const across = (c.x - r.spot.x * (1 + c.z / 40)) * (inNet ? 0.12 : -0.07)
      const far = inNet ? Math.abs(c.z) : Math.hypot(c.x - r.spot.x, c.z - r.spot.z)
      this.contact(c.kind, c.power, across, slow ? 0.52 : 1, far, slow ? 0.7 : 1)
      if (slow) continue
      if (c.kind === 'cheer') {
        this.play('roar', 0.62 * c.power, 0.12, 1, 0, 0.06, this.f.street)
        this.f.shot('crowd', this.f.ctx.currentTime + 0.1, 0.42 * c.power, -0.3, 1.02, this.f.outside)
        this.song = 7
      } else if (c.kind === 'groan') this.play('groan', 0.46, -0.08, 0.97, 0, 0.08, this.f.street)
      else if (c.kind === 'applaud') {
        this.play('groan', 0.3, 0.1, 1.08, 0, 0.03, this.f.street)
        this.f.shot('crowd', this.f.ctx.currentTime + 0.5, 0.24, 0.24, 0.94, this.f.outside, 2.8)
      } else if (c.kind === 'whistle') this.play('whistle', 0.16, 0.42, 1, 14, 0.25)
    }

    // Slow clapping that catches up with the run-up.
    if (r.tension > 0.2 && !slow && r.phase !== 'after') {
      this.beat -= dt
      if (this.beat <= 0) {
        this.beat = 0.98 - 0.56 * r.tension
        this.play(
          'clap',
          0.07 + 0.2 * r.tension,
          0.2 * Math.sin(r.time * 3),
          0.94 + 0.12 * r.tension,
          0,
          0,
          this.f.street
        )
      }
    } else this.beat = 0.25
    this.song -= dt
    if (this.song <= 0 && (r.phase === 'guest' || r.phase === 'aim' || r.phase === 'demo') && r.tension < 0.45) {
      this.song = 17
      this.play('chant', 0.23, -0.22, 0.96, 0, 0, this.f.street)
    }
    const hush = 1 - 0.55 * r.tension * (r.roar > 0 ? 0 : 1)
    this.murmur ??= this.f.loop(this.take('murmur'), this.f.street)
    this.murmur((slow ? 0.07 : 0.15 * hush) + 0.1 * r.roar, slow ? 0.6 : 1 + 0.05 * r.roar, 0, 0.2)
    this.real ??= this.f.loop('crowd', this.f.outside)
    this.real((slow ? 0.03 : 0.045 * hush) + 0.16 * r.roar, slow ? 0.55 : 0.9 + 0.1 * r.roar, 0.15, 0.25)
    return true
  }

  private contact(kind: string, power: number, pan: number, rate: number, far: number, level: number) {
    const near = level / (1 + (far / 24) ** 1.4)
    switch (kind) {
      case 'kick':
        this.play(
          'kick',
          near * (0.42 + 0.45 * unit(power / 28)),
          pan,
          rate * (1.08 - 0.16 * unit(power / 28)),
          far
        )
        break
      case 'post':
      case 'bar':
        this.play('post', level * 0.62 * unit(0.25 + power / 18), pan, rate * (kind === 'bar' ? 0.9 : 1), 0)
        break
      case 'net':
        this.play('net', level * (0.14 + 0.34 * unit(power / 18)), pan, rate, 0)
        break
      case 'hands':
      case 'catch':
        this.play('gloves', level * 0.55 * unit(0.35 + power / 22), pan, rate, 0)
        break
      case 'body':
      case 'trunk':
        this.play('body', level * 0.5 * unit(0.3 + power / 20), pan, rate, 0)
        break
      case 'board':
        this.play('body', near * 0.36 * unit(power / 14), pan, rate * 0.8, far)
        break
      case 'grass':
      case 'stand':
        if (power > 1.2) this.play('turf', near * 0.42 * unit(power / 9), pan, rate, far)
        break
    }
  }

  /** The kids' game and the crowd waiting for theirs, from the street. */
  private street(g: Simulation, yaw: number) {
    const { kickabout } = g.life.legends.hagi
    const p = g.player
    // Nobody sees a long frame while the ledger is open.
    if (g.life.panel === 'hagi') this.rehearse()
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const north = { x: goal.x, z: 228 }
    const d = Math.hypot(p.x - north.x, p.z - north.z)
    const list = kickabout.cues
    if (d > 70 || g.life.panel) {
      if (list.length) this.kidCue = list[list.length - 1].id
      return
    }
    for (const q of list) {
      if (q.id <= this.kidCue) continue
      this.kidCue = q.id
      const x = north.x - kickabout.ball.x - p.x,
        z = north.z - kickabout.ball.z - p.z
      const far = Math.hypot(x, z)
      const pan = (0.8 * (x * c - z * s)) / Math.max(4, far)
      const close = 1 / (1 + (far / 13) ** 1.5)
      if (q.kind === 'kick' || q.kind === 'body')
        this.play(q.power > 9 ? 'kick' : 'tap', close * (0.16 + 0.34 * unit(q.power / 16)), pan, 1.1, far)
      else if (q.kind === 'net') {
        this.play('net', close * 0.4, pan, 1.05, far)
        this.play('kids', close * 0.34, pan, 1, far, 0.12)
      } else if (q.kind === 'post' || q.kind === 'bar') this.play('post', close * 0.4, pan, 1.1, far)
      else if (q.power > 1.5) this.play('turf', close * 0.3 * unit(q.power / 8), pan, 1.08, far)
    }
  }
}
