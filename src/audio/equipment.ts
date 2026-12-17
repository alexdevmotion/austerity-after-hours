import type { Field } from './field.ts'

export const equipmentRate = 24000

/** A short mono recording assembled in memory, sharing one clock for
 * physical resonances, air, surface friction and hand-timed impacts. */
export function recording(seconds: number, seed: number) {
  const rate = equipmentRate
  const out = new Float32Array(Math.round(rate * seconds))
  const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1

  // An impulse sets a mode ringing. Rotate and decay the previous two
  // samples, instead of evaluating a sine per sample and per partial.
  function ring(at: number, hz: number, gain: number, decay: number) {
    const w = (2 * Math.PI * hz) / rate
    const r = Math.exp(-1 / (decay * rate))
    const a = 2 * r * Math.cos(w),
      b = r * r
    let x = 0,
      y = gain * Math.sin(w)
    const limit = Math.min(out.length, (at + decay * 7) * rate)
    for (let i = Math.round(at * rate); i < limit; i++) {
      out[i] += y
      const z = a * y - b * x
      x = y
      y = z
    }
  }

  // A moving band of filtered noise. A short attack makes an edge bite,
  // a longer one follows the speed of the tool through the air.
  function rasp(at: number, length: number, attack: number, from: number, to: number, gain: number) {
    const start = Math.round(rate * at),
      n = Math.round(rate * length)
    let low = 0,
      band = 0
    for (let i = 0; i < n && start + i < out.length; i++) {
      const t = i / n
      const f = 2 * Math.sin((Math.PI * (from + (to - from) * t)) / rate)
      low += f * band
      band += f * (noise() - low - 0.72 * band)
      const env = t < attack ? t / attack : (1 - t) / (1 - attack)
      out[start + i] += band * gain * env * env
    }
  }

  function finish(drive: number) {
    for (let i = 0; i < out.length; i++) {
      const edge = Math.min(1, i / 9, (out.length - 1 - i) / 140)
      out[i] = Math.tanh(out[i] * drive) * edge
    }
    return out
  }
  return { out, ring, rasp, noise, finish }
}

/** Cache each take once. Every action has its own source, position and
 * path through the street reflections, even before the MP3 banks load. */
export class EquipmentSounds<Kind extends string> {
  private sounds = new Map<Kind, AudioBuffer>()

  constructor(
    private f: Field,
    private synth: (kind: Kind) => Float32Array,
    private strength: Record<Kind, number>,
    private output: AudioNode = f.space
  ) {
    for (const [i, kind] of (Object.keys(strength) as Kind[]).entries()) {
      const render = () => this.recording(kind)
      const timeout = 140 + i * 120
      if (typeof requestIdleCallback === 'function') requestIdleCallback(render, { timeout })
      else setTimeout(render, timeout)
    }
  }

  private recording(kind: Kind) {
    let buffer = this.sounds.get(kind)
    if (!buffer) {
      const samples = this.synth(kind)
      buffer = this.f.ctx.createBuffer(1, samples.length, equipmentRate)
      buffer.getChannelData(0).set(samples)
      this.sounds.set(kind, buffer)
    }
    return buffer
  }

  play(
    kind: Kind,
    at: number,
    level: number,
    pan: number,
    distance: number,
    pitch = 0.963 + Math.random() * 0.074
  ) {
    const { ctx } = this.f
    const source = ctx.createBufferSource()
    source.buffer = this.recording(kind)
    source.playbackRate.value = pitch
    const side = ctx.createStereoPanner()
    side.pan.value = Math.max(-1, Math.min(1, pan))
    if (distance > 4) {
      const air = ctx.createBiquadFilter()
      air.frequency.value = 10500 / (1 + (distance / 24) ** 2)
      air.Q.value = -3
      source.connect(air)
      air.connect(side)
    } else source.connect(side)
    const gain = this.f.bus(this.output, this.strength[kind] * level)
    side.connect(gain)
    source.start(at)
    return { source, gain: gain.gain }
  }
}
