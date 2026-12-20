import type { Field } from './field.ts'

const rate = 24000
const beat = 0.15
const bound = (x: number) => Math.min(1, Math.max(-1, x))

/** Three unequal strokes share a small loop. Air moves first, then the
 * primaries clap together and rustle on the much softer return. */
export function wingbeats() {
  const samples = new Float32Array(Math.round(beat * 3 * rate))
  let seed = 1207,
    low = 0,
    mid = 0,
    high = 0,
    bass = 0
  const pulse = (x: number) => Math.max(0, 1 - x * x) ** 2
  for (let i = 0; i < samples.length; i++) {
    const n = (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1
    low += 0.102 * (n - low)
    mid += 0.315 * (n - mid)
    high += 0.87 * (n - high)
    bass += 0.031 * (low - bass)
    const b = i / rate / beat
    const t = b % 1
    const thrust = pulse((t - 0.28) / 0.26)
    const flick = pulse((t - 0.74) / 0.23)
    const slap = pulse((t - 0.13) / 0.055) + 0.56 * pulse((t - 0.206) / 0.032)
    const body = (low - bass) * (thrust + 0.31 * flick)
    const air = (mid - low) * (0.57 * thrust + 0.27 * flick + 0.49 * slap)
    const tips = (high - mid) * (0.067 * thrust + 0.089 * flick + 0.27 * slap)
    samples[i] = (body + air + tips) * (b < 1 ? 1 : b < 2 ? 0.79 : 0.91)
  }
  return samples
}

export class Wings {
  private flap?: AudioBuffer
  private next = 0

  constructor(private f: Field) {}

  private recording() {
    if (!this.flap) {
      const samples = wingbeats()
      this.flap = this.f.ctx.createBuffer(1, samples.length, rate)
      this.flap.getChannelData(0).set(samples)
    }
    return this.flap
  }

  play(at: number, level: number, pan: number) {
    if (at < this.next) return
    this.next = at + 0.4
    const { ctx } = this.f
    const take = this.f.ready ? this.f.effect('fxBird') : undefined
    const flap = take?.buffer ?? this.recording()
    // A single flock fans out from its actual position. Each bird slows
    // slightly as it gains height and leaves the listener behind.
    for (let i = 0; i < 5; i++) {
      const start = at + 0.064 + i * (0.031 + Math.random() * 0.022)
      const end = start + 0.83 + Math.random() * 0.35
      const speed = 0.972 + Math.random() * 0.122
      const bird = ctx.createBufferSource()
      bird.buffer = flap
      bird.loop = true
      if (take) {
        bird.loopStart = take.offset
        bird.loopEnd = take.offset + take.duration
      }
      bird.playbackRate.setValueAtTime(speed, start)
      bird.playbackRate.exponentialRampToValueAtTime(speed * 0.91, end)
      const side = ctx.createStereoPanner()
      const spread = (i - 2) * 0.22
      side.pan.setValueAtTime(bound(pan + spread * 0.19), start)
      side.pan.linearRampToValueAtTime(bound(pan + spread), end)
      const gain = this.f.bus(this.f.space, 0)
      const close = (0.39 - 0.036 * i) * level
      gain.gain.setValueAtTime(close, start)
      gain.gain.setValueAtTime(close, start + 0.14)
      gain.gain.exponentialRampToValueAtTime(close * 0.015, end)
      bird.connect(side)
      side.connect(gain)
      bird.start(start, (take?.offset ?? 0) + (i % 3) * beat)
      bird.stop(end)
    }
  }
}
