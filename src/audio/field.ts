import url from './field.mp3?url'
import clips from './field.json'

export type Clip = keyof typeof clips
export const clamp = (x: number) => Math.max(0, Math.min(1, x))
export const variation = (range = 0.08) => 1 + (Math.random() * 2 - 1) * range
export const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
export type Loop = (level: number, rate?: number, pan?: number, fade?: number, recording?: Clip) => void
type Voice = {
  clip: Clip | AudioBuffer
  source: AudioBufferSourceNode
  gain: AudioParam
  pan: AudioParam
}

/** All sounds, including tails and future cues, pass through one mute point. */
export class Field {
  private bank?: AudioBuffer
  private delay = 0
  private readonly noise: AudioBuffer
  readonly loaded: Promise<void>
  readonly master: GainNode
  readonly game: GainNode
  readonly street: GainNode
  readonly space: GainNode
  readonly outside: BiquadFilterNode
  readonly exposure: GainNode
  readonly music: GainNode
  readonly voice: GainNode

  constructor(readonly ctx: AudioContext) {
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -11
    limiter.knee.value = 9
    limiter.ratio.value = 7
    limiter.attack.value = 0.002
    limiter.release.value = 0.16
    limiter.connect(ctx.destination)
    this.master = this.bus(limiter, 0)
    // Archive replay can run by itself while the map pauses the city.
    // Both routes still share the same master mute and limiter.
    this.game = this.bus(this.master, 1)
    this.street = this.bus(this.game, 1)
    this.space = this.bus(this.street, 1)
    this.music = this.bus(this.space, 1)
    this.voice = this.bus(this.game, 1)
    this.outside = ctx.createBiquadFilter()
    this.outside.frequency.value = 16000
    this.outside.Q.value = -3
    this.exposure = this.bus(this.space, 1)
    this.outside.connect(this.exposure)

    // One stereo impulse for reflections from the two facades and the street beyond.
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const noise = this.noise.getChannelData(0)
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1
    const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.28), ctx.sampleRate)
    for (let side = 0; side < 2; side++) {
      const samples = ir.getChannelData(side)
      let last = 0
      for (let i = 0; i < samples.length; i++) {
        const t = i / ctx.sampleRate
        last += (Math.random() * 2 - 1 - last) * 0.38
        samples[i] = last * Math.exp(-5.4 * t) * clamp((t - 0.023) * 48)
      }
      for (const ms of [19, 51, 108]) samples[Math.round(((ms + side * 12) * ctx.sampleRate) / 1000)] += 8
    }
    const room = ctx.createConvolver()
    room.buffer = ir
    this.space.connect(room)
    room.connect(this.bus(this.street, 0.38))

    this.loaded = this.load().catch((err) => console.warn('Using synthesized audio only', err))
  }

  private async load() {
    const response = await fetch(url)
    if (!response.ok) throw Error('Could not load sound recordings')
    // Keep the 32 kHz bank at its native rate instead of allocating an
    // upsampled copy of every clip when a device runs at 48 or 96 kHz.
    const decoder = typeof OfflineAudioContext === 'undefined' ? this.ctx : new OfflineAudioContext(1, 1, 32000)
    const decoded = await decoder.decodeAudioData(await response.arrayBuffer())
    // WebKit and Chromium can disagree about encoder lead-in. Align the cut list to
    // a reference impulse in the unplayed first 100 ms before starting seamless loops.
    const samples = decoded.getChannelData(0)
    let peak = 0
    for (let i = 1; i < decoded.sampleRate * 0.12; i++)
      if (Math.abs(samples[i]) > Math.abs(samples[peak])) peak = i
    this.delay = peak / decoded.sampleRate - 0.05
    this.bank = decoded
  }

  get ready() {
    return !!this.bank
  }

  bus(to: AudioNode, level: number) {
    const node = this.ctx.createGain()
    node.gain.value = level
    node.connect(to)
    return node
  }

  private pan(to: AudioNode, pan: number) {
    if (!pan) return to
    const node = this.ctx.createStereoPanner()
    node.pan.value = Math.max(-1, Math.min(1, pan))
    node.connect(to)
    return node
  }

  /** One source per continuous layer. Crossfade a replacement on the same
   * channel so visiting every car model doesn't leave a bank of silent engines. */
  loop(initial: Clip | AudioBuffer, to: AudioNode = this.street): Loop {
    let active: Voice | undefined
    let silent = true
    return (level, rate = 1, position = 0, fade = 0.075, recording) => {
      if (silent && level <= 0.0001) return
      const clip = recording ?? initial
      const buffer = typeof clip === 'string' ? this.bank : clip
      if (!buffer) return
      silent = level <= 0.0001
      const now = this.ctx.currentTime
      if (!active || active.clip !== clip) {
        if (active) {
          active.gain.setTargetAtTime(0, now, 0.024)
          active.source.stop(now + 0.18)
          active = undefined
        }
        if (silent) return
        const output = this.bus(to, 0)
        const pan = this.ctx.createStereoPanner()
        const source = this.ctx.createBufferSource()
        const [start, length] = typeof clip === 'string' ? clips[clip] : [0, buffer.duration]
        source.buffer = buffer
        source.loop = true
        source.loopStart = start + (typeof clip === 'string' ? this.delay : 0)
        source.loopEnd = source.loopStart + length
        source.playbackRate.value = rate
        pan.pan.value = position
        source.connect(pan)
        pan.connect(output)
        source.start(now, source.loopStart + Math.random() * length)
        active = { source, clip, gain: output.gain, pan: pan.pan }
      }
      active.source.playbackRate.setTargetAtTime(rate, now, 0.05)
      active.pan.setTargetAtTime(position, now, 0.06)
      active.gain.setTargetAtTime(level, now, fade)
    }
  }

  /** Clamp both source and output duration so pitch shifts never reach a neighboring recording. */
  shot(
    clip: Clip,
    at: number,
    level: number,
    pan = 0,
    rate = 1,
    to: AudioNode = this.space,
    duration = Infinity,
    sources?: AudioBufferSourceNode[]
  ) {
    if (!this.bank || level < 0.0001) return 0
    // New speech is packed at double speed. Only one-shots carry this factor.
    const [start, length, pitch = 1] = clips[clip]
    rate *= pitch
    const seconds = Math.min(duration, length / rate)
    const src = this.ctx.createBufferSource()
    src.buffer = this.bank
    src.playbackRate.value = rate
    const gain = this.bus(this.pan(to, pan), level)
    src.connect(gain)
    const end = at + seconds
    gain.gain.setValueAtTime(level, end - Math.min(seconds * 0.36, 0.2))
    gain.gain.linearRampToValueAtTime(0, end)
    src.start(at, start + this.delay, length)
    src.stop(end)
    sources?.push(src)
    return seconds
  }

  burst(
    at: number,
    freq: number,
    duration: number,
    level: number,
    pan = 0,
    to: AudioNode = this.space,
    attack = 0.005
  ) {
    const src = this.ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = 0.85
    src.connect(filter)
    const gain = this.bus(this.pan(to, pan), 0)
    filter.connect(gain)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level, at + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    src.start(at, Math.random())
    src.stop(at + duration)
  }

  note(
    wave: OscillatorType,
    at: number,
    pitch: number,
    duration: number,
    level: number,
    pan = 0,
    glide = 1,
    attack = 0.005,
    to: AudioNode = this.space,
    sustain = false
  ) {
    const osc = this.ctx.createOscillator()
    osc.type = wave
    osc.frequency.setValueAtTime(pitch, at)
    if (glide !== 1) osc.frequency.exponentialRampToValueAtTime(pitch * glide, at + duration * 0.68)
    const gain = this.bus(this.pan(to, pan), 0)
    osc.connect(gain)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level, at + Math.min(duration * 0.46, attack))
    if (sustain) gain.gain.linearRampToValueAtTime(level * 0.76, at + duration * 0.78)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    osc.start(at)
    osc.stop(at + duration)
  }
}
