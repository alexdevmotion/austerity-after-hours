import type { Field } from '../field.ts'

/** The hall's upright, modelled string by string: every third key is worked
 * out once, the ones between are the same strings played a little faster. */
const lowest = 35
const stride = 3
const count = 18
const rate = 28000
const pitch = (key: number) => 440 * 2 ** ((key - 69) / 12)

function string(ctx: BaseAudioContext, key: number) {
  const f0 = pitch(key)
  const high = (key - lowest) / (stride * count)
  const seconds = 3 - 1.5 * high
  const size = Math.floor(rate * seconds)
  const buffer = ctx.createBuffer(1, size, rate)
  const out = buffer.getChannelData(0)
  const partials = Math.min(15, Math.floor(8200 / f0))
  const stiff = 0.00012 + 0.0005 * high
  // The tuner comes in March. Until then each pair of strings beats a little.
  const sour = 1 + 0.0011 * Math.sin(key * 12.9)
  for (let n = 1; n <= partials; n++) {
    const f = f0 * sour * n * Math.sqrt(1 + stiff * n * n)
    const loud = (Math.abs(Math.sin(Math.PI * n * 0.123)) + 0.08) / n ** (0.72 + 0.7 * high)
    const quick = (2.6 + 5 * high) * (0.7 + 0.3 * n),
      slow = quick * 0.22
    for (const [detune, share] of [
      [-0.35, 0.55],
      [0.4, 0.45],
    ]) {
      const w = (2 * Math.PI * (f + detune * (0.6 + 0.2 * n))) / rate
      const turn = 2 * Math.cos(w)
      let a = 0,
        b = Math.sin(w)
      // Two decays, as the strings first pull together and then apart.
      let fast = 0.74 * loud * share,
        long = 0.26 * loud * share
      const kf = Math.exp(-quick / rate),
        ks = Math.exp(-slow / rate)
      for (let i = 0; i < size; i++) {
        out[i] += a * (fast + long)
        const c = turn * b - a
        a = b
        b = c
        fast *= kf
        long *= ks
      }
    }
  }
  // Felt on wire, and the wooden knock of the action.
  let last = 0
  for (let i = 0; i < rate * 0.05; i++) {
    const t = i / rate
    last += (Math.random() * 2 - 1 - last) * (0.12 + 0.25 * high)
    out[i] += last * 0.55 * Math.exp(-t * 95)
  }
  const attack = Math.floor(rate * 0.0025)
  for (let i = 0; i < attack; i++) out[i] *= i / attack
  for (let i = 0; i < 1200; i++) out[size - 1 - i] *= i / 1200
  let peak = 0
  for (const x of out) peak = Math.max(peak, Math.abs(x))
  for (let i = 0; i < size; i++) out[i] /= peak
  return buffer
}

export class Piano {
  private readonly strings: AudioBuffer[] = []
  private readonly voices: { from: number; to: number; gain: AudioParam; source: AudioBufferSourceNode }[] = []
  readonly out: GainNode
  constructor(
    private readonly f: Field,
    to: AudioNode
  ) {
    this.out = f.bus(to, 1)
  }
  /** One string a frame, so that nothing stutters at the door. */
  tune() {
    if (this.strings.length < count)
      this.strings.push(string(this.f.ctx, lowest + 1 + this.strings.length * stride))
  }
  get ready() {
    return this.strings.length === count
  }
  play(key: number, at: number, seconds: number, touch: number) {
    if (!this.ready) return
    const { ctx } = this.f
    const i = Math.max(0, Math.min(count - 1, Math.round((key - lowest - 1) / stride)))
    const source = ctx.createBufferSource()
    source.buffer = this.strings[i]
    source.playbackRate.value = 2 ** ((key - (lowest + 1 + i * stride)) / 12)
    const felt = ctx.createBiquadFilter()
    felt.type = 'lowpass'
    felt.Q.value = 0.3
    felt.frequency.value = 700 + 5200 * touch * touch + pitch(key)
    const gain = this.f.bus(this.out, 0)
    source.connect(felt).connect(gain)
    const from = Math.max(at, ctx.currentTime)
    gain.gain.setValueAtTime(0.2 * touch * touch + 0.05 * touch, from)
    gain.gain.setTargetAtTime(0, from + seconds, 0.09)
    source.start(from)
    source.stop(from + seconds + 0.7)
    const { voices } = this
    for (let k = voices.length - 1; k >= 0; k--) if (voices[k].to < ctx.currentTime) voices.splice(k, 1)
    voices.push({ from, to: from + seconds + 0.7, gain: gain.gain, source })
  }
  /** Hands off. What was only planned never sounds. */
  lift(release = 0.12) {
    const now = this.f.ctx.currentTime
    for (const v of this.voices) {
      if (v.to < now) continue
      if (v.from > now) v.source.stop(now)
      else {
        v.gain.cancelScheduledValues(now)
        v.gain.setTargetAtTime(0, now, release)
        v.source.stop(now + release * 6)
      }
    }
    this.voices.length = 0
  }
}
