import type { Field } from './field.ts'
import { equipmentRate, recording } from './equipment.ts'

type Clip = 'bearRoar' | 'bearSwipe' | 'bearHurt' | 'bowDraw' | 'bowShot' | 'arrowHit' | 'spray'
export type WildSound = Clip | 'bearSnarl'
const pitch: Partial<Record<WildSound, number>> = {
  bearSnarl: 0.68,
  bearRoar: 0.81,
  bearHurt: 0.89,
  bearSwipe: 0.86,
}
const strength: Record<WildSound, number> = {
  bearRoar: 0.92,
  bearSnarl: 0.83,
  bearSwipe: 0.7,
  bearHurt: 0.66,
  bowDraw: 0.42,
  bowShot: 0.62,
  arrowHit: 0.58,
  spray: 0.6,
}

/** A bear's voice: slack vocal folds that flutter at an uneven rate, heard
 * through a long throat. Breath rides on top and tears at the loudest point. */
function voice(seconds: number, from: number, to: number, growl: number, seed: number) {
  const { out, noise, rasp, finish } = recording(seconds, seed)
  const formants = [
    [265, 0.93, 1],
    [610, 0.9, 0.62],
    [1180, 0.84, 0.34],
    [2350, 0.72, 0.13],
  ].map(([hz, r, gain]) => ({
    a: 2 * r * Math.cos((2 * Math.PI * hz) / equipmentRate),
    b: r * r,
    gain,
    x: 0,
    y: 0,
  }))
  let phase = 0,
    flutter = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / out.length
    const arch = Math.sin(Math.PI * Math.min(1, t * 1.32) ** 0.62) ** 0.8 * (1 - t) ** 0.28 || 0
    flutter += (noise() - flutter) * 0.004
    const hz = from + (to - from) * t + 34 * Math.sin(Math.PI * t) + 190 * flutter
    phase += hz / equipmentRate
    const p = phase % 1
    // The folds snap shut, then alternate strong and weak cycles.
    const pulse =
      (p < 0.34 ? Math.sin((Math.PI * p) / 0.34) ** 2 : -0.22) * (Math.floor(phase) % 2 ? 1 : 1 - growl)
    const breath = noise() * (0.12 + 0.3 * arch) * (0.4 + p)
    let sum = 0
    for (const f of formants) {
      const y = pulse + breath + f.a * f.x - f.b * f.y
      f.y = f.x
      f.x = y
      sum += y * f.gain * (1 - f.b)
    }
    out[i] = sum * arch * 2.3
  }
  rasp(0.02, seconds * 0.8, 0.3, 900, 420, 0.18)
  return finish(2.6)
}

function synth(kind: Clip) {
  if (kind === 'bearRoar') return voice(1.5, 92, 61, 0.55, 5113)
  if (kind === 'bearHurt') return voice(0.62, 156, 104, 0.3, 887)
  if (kind === 'bearSwipe') {
    const { ring, rasp, finish } = recording(0.42, 1931)
    rasp(0, 0.17, 0.7, 260, 1150, 0.7)
    rasp(0.13, 0.12, 0.05, 3100, 900, 0.62)
    ring(0.13, 71, 1.1, 0.06)
    ring(0.135, 164, 0.5, 0.03)
    return finish(1.5)
  }
  if (kind === 'bowDraw') {
    const { ring, rasp, finish } = recording(0.46, 311)
    for (let i = 0; i < 13; i++)
      ring(0.03 + i * 0.027 + 0.004 * Math.sin(i * 5), 420 + 31 * i, 0.05 + i * 0.006, 0.011)
    rasp(0.02, 0.38, 0.8, 700, 1500, 0.09)
    return finish(1.7)
  }
  if (kind === 'bowShot') {
    const { ring, rasp, finish } = recording(0.5, 733)
    // String against its stops, the limbs settling, then the fletching.
    ring(0.002, 148, 0.72, 0.07)
    ring(0.002, 297, 0.34, 0.045)
    ring(0.004, 893, 0.17, 0.016)
    rasp(0, 0.03, 0.05, 3900, 1500, 0.62)
    rasp(0.02, 0.32, 0.12, 4200, 1300, 0.24)
    return finish(1.6)
  }
  if (kind === 'arrowHit') {
    const { ring, rasp, finish } = recording(0.34, 419)
    rasp(0, 0.045, 0.04, 1900, 420, 1)
    ring(0, 118, 0.9, 0.034)
    for (const [hz, gain] of [
      [226, 0.2],
      [451, 0.12],
    ])
      ring(0.012, hz, gain, 0.07)
    return finish(1.6)
  }
  const { rasp, finish } = recording(0.78, 6007)
  rasp(0, 0.04, 0.1, 5200, 2600, 0.8)
  rasp(0.01, 0.74, 0.06, 5600, 3300, 0.9)
  rasp(0.01, 0.6, 0.1, 1500, 800, 0.26)
  return finish(1.3)
}

/** Bears and the mountain rescue kit. Each clip is built on first use, so
 * a player who never leaves the city pays nothing for them. */
export class WildSounds {
  private readonly clips = new Map<Clip, AudioBuffer>()

  constructor(private readonly f: Field) {}

  play(kind: WildSound, at: number, level: number, pan: number, distance: number) {
    const { ctx } = this.f
    const snarl = kind === 'bearSnarl'
    const clip = snarl ? 'bearRoar' : kind
    let buffer = this.clips.get(clip)
    if (!buffer) {
      const samples = synth(clip)
      buffer = ctx.createBuffer(1, samples.length, equipmentRate)
      buffer.getChannelData(0).set(samples)
      this.clips.set(clip, buffer)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const rate = pitch[kind] ?? 1
    source.playbackRate.value = rate + (Math.random() - 0.5) * (rate < 1 ? 0.14 : 0.08)
    const air = ctx.createBiquadFilter()
    air.frequency.value = 10500 / (1 + (distance / 26) ** 2)
    air.Q.value = -3
    const side = ctx.createStereoPanner()
    side.pan.value = Math.max(-1, Math.min(1, snarl ? pan * 1.4 : pan))
    source
      .connect(air)
      .connect(side)
      .connect(this.f.bus(this.f.space, strength[kind] * level))
    // Take the ragged exhalation from the end of the roar, with a soft onset.
    if (snarl) {
      const cutoff = air.frequency
      cutoff.setValueAtTime(90, at)
      cutoff.exponentialRampToValueAtTime(3200, at + 0.055)
      source.start(at, 0.62)
    } else source.start(at)
  }
}
