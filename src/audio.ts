import { Score, stations, type Band, type Mix, type Voice } from './audio/score.ts'

type Cue = 'start' | 'mission' | 'hit' | 'door' | 'enter' | 'exit' | 'fail' | 'win' | 'ping' | 'horn' | 'tune'
type Source = { gain: AudioParam; pitch: AudioParam }
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
const clamp = (x: number) => Math.min(1, Math.max(0, x))

/** Audio is optional. Only allocate a context in response to a user gesture. */
export class Sound {
  private sound?: Mixer
  private channel = 0
  private muted = false

  start() {
    if (!window.AudioContext) return
    try {
      this.sound ??= new Mixer(new AudioContext({ latencyHint: 'interactive' }))
      this.sound.mute(this.muted)
      if (this.sound.ctx.state !== 'running') void this.sound.ctx.resume().catch(() => {})
    } catch (error) {
      console.warn('Audio could not start', error)
    }
  }

  mute(muted: boolean) {
    this.muted = muted
    this.sound?.mute(muted)
  }

  update(
    dt: number,
    time: number,
    speed: number,
    driving: boolean,
    sliding: boolean,
    stars: number,
    party: boolean,
    paused: boolean
  ) {
    const mix: Mix = party
      ? 'hora'
      : !driving
        ? 'city'
        : this.channel === 2
          ? 'silent'
          : this.channel === 0
            ? 'avenue'
            : 'nocturne'
    this.sound?.update(dt, time, speed, driving, sliding, stars, mix, paused)
  }

  cue(event: Cue) {
    this.sound?.cue(event)
  }

  radio() {
    this.channel = (this.channel + 1) % stations.length
    this.cue('tune')
    return this.station()
  }

  station() {
    return stations[this.channel]
  }
}

class Mixer implements Band {
  readonly ctx: AudioContext
  private readonly master: GainNode
  private readonly world: GainNode
  private music: GainNode
  private mix: Mix = 'silent'
  private readonly space: GainNode
  private readonly noise: AudioBuffer
  private readonly score = new Score()
  private readonly instruments: Record<Voice, PeriodicWave>
  private readonly motor: Source
  private readonly rattle: Source
  private readonly rain: Source
  private readonly road: Source
  private readonly skid: Source
  private readonly siren: Source
  private readonly sirenPan: StereoPannerNode
  private muted = false
  private paused = false
  private lastHit = -2
  private hornEnd = 0
  private streetEvent = 0
  private wasDriving = false
  private previousSpeed = 0
  private load = 0
  private stride = 0
  private lastGear = 0

  constructor(ctx: AudioContext) {
    this.ctx = ctx
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.knee.value = 9
    limiter.ratio.value = 5
    limiter.attack.value = 0.003
    limiter.release.value = 0.2
    limiter.connect(ctx.destination)
    this.master = this.bus(limiter, 0)
    this.world = this.bus(this.master, 1)

    // One shared, damped echo puts the synth and the street into the same space.
    const echo = ctx.createDelay(1)
    echo.delayTime.value = 0.276
    const damp = ctx.createBiquadFilter()
    damp.frequency.value = 2400
    echo.connect(damp).connect(this.world)
    this.bus(echo, 0.27, damp)
    this.space = this.bus(this.world, 1)
    this.bus(echo, 0.19, this.space)
    this.music = this.bus(this.space, 0)

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.instruments = {
      keys: this.wave([1, 0.32, 0.03, 0.12, 0, 0.04]),
      pad: this.wave([1, 0.37, 0.24, 0.12, 0.09, 0.04]),
      bass: this.wave([1, 0.47, 0.2, 0.06]),
      pluck: this.wave([1, 0.4, 0.26, 0.24, 0.15, 0.12, 0.095, 0.08]),
      reed: this.wave([1, 0.16, 0.64, 0.1, 0.33, 0.09, 0.14]),
    }
    this.motor = this.tone(this.wave([0.3, 1, 0.42, 0.62, 0.2, 0.19, 0.23, 0.09, 0.12, 0.1, 0.08, 0.04]))
    this.rattle = this.hiss(1.7)
    this.road = this.hiss(0.45)
    this.skid = this.hiss(5)
    this.rain = this.hiss(0.7)
    this.sirenPan = ctx.createStereoPanner()
    this.sirenPan.connect(this.space)
    this.siren = this.tone(this.wave([1, 0.16, 0.08]), this.sirenPan)
  }

  private bus(to: AudioNode, gain: number, from?: AudioNode) {
    const node = this.ctx.createGain()
    node.gain.value = gain
    from?.connect(node)
    node.connect(to)
    return node
  }

  private wave(harmonics: number[]) {
    return this.ctx.createPeriodicWave(new Float32Array(harmonics.length + 1), new Float32Array([0, ...harmonics]))
  }

  private tone(wave: PeriodicWave, to: AudioNode = this.world): Source {
    const osc = this.ctx.createOscillator()
    osc.setPeriodicWave(wave)
    const gain = this.bus(to, 0, osc).gain
    osc.start()
    return { gain, pitch: osc.frequency }
  }

  private noiseSource(freq: number, q: number) {
    const src = this.ctx.createBufferSource()
    src.buffer = this.noise
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = q
    src.connect(filter)
    return { src, filter }
  }

  private hiss(q: number): Source {
    const { src, filter } = this.noiseSource(500, q)
    src.loop = true
    src.start(0, Math.random() * 2)
    return { gain: this.bus(this.world, 0, filter).gain, pitch: filter.frequency }
  }

  private burst(at: number, freq: number, length: number, level: number, to: AudioNode = this.world) {
    const { src, filter } = this.noiseSource(freq, 0.8)
    const g = this.bus(to, 0, filter).gain
    g.setValueAtTime(0, at)
    g.linearRampToValueAtTime(level, at + 0.005)
    g.exponentialRampToValueAtTime(0.0001, at + length)
    src.start(at, Math.random() * 2)
    src.stop(at + length + 0.01)
  }

  /** One-shot voices stop at their envelope end. No timers or per-frame node allocation. */
  private note(
    to: AudioNode,
    wave: PeriodicWave | OscillatorType,
    at: number,
    pitch: number,
    length: number,
    level: number,
    attack = 0.005,
    pan = 0,
    glide = 1,
    sustain = false
  ) {
    const osc = this.ctx.createOscillator()
    if (wave instanceof PeriodicWave) osc.setPeriodicWave(wave)
    else osc.type = wave
    osc.frequency.setValueAtTime(pitch, at)
    if (glide !== 1) osc.frequency.exponentialRampToValueAtTime(pitch * glide, at + length * 0.56)
    if (pan) {
      const panner = this.ctx.createStereoPanner()
      panner.pan.value = pan
      panner.connect(to)
      to = panner
    }
    const gain = this.bus(to, 0, osc).gain
    gain.setValueAtTime(0, at)
    gain.linearRampToValueAtTime(level, at + attack)
    if (sustain) gain.linearRampToValueAtTime(level * 0.76, at + length * 0.78)
    gain.exponentialRampToValueAtTime(0.0001, at + length)
    osc.start(at)
    osc.stop(at + length + 0.01)
  }

  play(voice: Voice, at: number, midi: number, seconds: number, level: number, pan = 0) {
    const pad = voice === 'pad'
    const attack = pad ? 0.29 : voice === 'reed' ? 0.016 : 0.006
    this.note(
      this.music,
      this.instruments[voice],
      at,
      hz(midi),
      seconds,
      level,
      attack,
      pan,
      1,
      pad || voice === 'reed' || voice === 'bass'
    )
    if (pad) this.note(this.music, 'sine', at, hz(midi) * 1.004, seconds, level * 0.59, 0.38, -pan, 1, true)
  }

  drum(type: 'kick' | 'snare' | 'hat', at: number, level: number) {
    if (type === 'kick') {
      this.note(this.music, 'sine', at, 156, 0.34, level, 0.002, 0, 0.26)
      this.burst(at, 2900, 0.024, level * 0.3, this.music)
    } else if (type === 'snare') {
      this.note(this.music, 'triangle', at, 195, 0.16, level, 0.002, 0, 0.69)
      this.burst(at, 2250, 0.27, level * 1.8, this.music)
      this.burst(at + 0.013, 3700, 0.13, level, this.music)
    } else this.burst(at, 7600, 0.105, level, this.music)
  }

  private horn(at: number, level: number, pan: number) {
    for (const pitch of [347, 435])
      this.note(this.space, this.instruments.reed, at, pitch, 0.32, level, 0.018, pan, 0.994, true)
  }

  private steps(dt: number, speed: number, now: number) {
    if (speed < 0.4) {
      this.stride = 0
      return
    }
    // Alternate heel and sole impacts at the same cadence as Ilie's gait.
    this.stride += Math.min(0.1, dt) * Math.min(15, 4 + speed * 1.88)
    if (this.stride < Math.PI) return
    this.stride -= Math.PI
    const level = 0.065 + 0.095 * clamp(speed / 6)
    this.note(this.world, 'triangle', now, 97 + Math.random() * 18, 0.139, level, 0.004, 0, 0.51)
    this.burst(now, 540 + Math.random() * 170, 0.148, level * 1.5)
    this.burst(now + 0.033, 2380 + Math.random() * 760, 0.14, level * 0.61)
  }

  cue(event: Cue) {
    if (this.muted) return
    const now = this.ctx.currentTime + 0.005
    const motif = (notes: number[], interval: number, length = 0.75) => {
      notes.forEach((n, i) =>
        this.note(
          this.space,
          this.instruments.keys,
          now + i * interval,
          hz(n),
          length,
          0.104,
          0.008,
          i % 2 ? -0.24 : 0.24
        )
      )
    }
    switch (event) {
      case 'start':
        motif([45, 52, 60, 64, 71], 0.1, 1.8)
        break
      case 'ping':
        motif([81, 88], 0.064, 0.39)
        break
      case 'mission':
        motif([64, 69, 72, 76], 0.075)
        break
      case 'win':
        motif([50, 57, 62, 65, 69, 74, 81], 0.102, 1.24)
        break
      case 'fail':
        this.note(this.space, this.instruments.bass, now, 146, 1.48, 0.19, 0.022, 0, 0.3)
        motif([60, 59, 52], 0.15, 1.24)
        break
      case 'horn':
        if (now >= this.hornEnd) this.horn(now, 0.082, -0.08)
        this.hornEnd = now + 0.34
        break
      case 'tune':
        this.burst(now, 2100, 0.32, 0.16)
        this.note(this.world, 'sine', now, 620, 0.16, 0.04, 0.015, 0, 2.8)
        break
      case 'hit':
        if (now - this.lastHit < 0.23) break
        this.lastHit = now
        this.burst(now, 680, 0.48, 0.64)
        this.burst(now + 0.03, 3400, 0.31, 0.17)
        this.note(this.world, 'triangle', now, 119, 0.48, 0.4, 0.003, 0, 0.27)
        break
      case 'enter':
      case 'exit':
      case 'door':
        this.burst(now, 2300, 0.085, 0.17)
        this.burst(now + 0.095, 390, 0.27, 0.33)
        this.note(this.world, 'sine', now + 0.095, 138, 0.24, 0.23, 0.003, 0, 0.54)
        if (event === 'enter') {
          for (let i = 0; i < 3; i++) {
            this.note(this.world, this.instruments.pluck, now + 0.22 + i * 0.112, 45, 0.22, 0.128, 0.02, 0, 1.48)
          }
        }
        break
    }
  }

  mute(muted: boolean) {
    this.muted = muted
    this.master.gain.setTargetAtTime(muted || this.paused ? 0 : 0.88, this.ctx.currentTime, 0.02)
  }

  update(
    dt: number,
    time: number,
    speed: number,
    driving: boolean,
    sliding: boolean,
    stars: number,
    mix: Mix,
    paused: boolean
  ) {
    if (this.paused !== paused) {
      this.paused = paused
      this.mute(this.muted)
    }
    if (paused || this.muted || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    const set = (src: Source, freq: number, level: number, fade = 0.1) => {
      src.pitch.setTargetAtTime(freq, now, 0.05)
      src.gain.setTargetAtTime(level, now, fade)
    }
    const v = Math.abs(speed)
    const acceleration = driving && this.wasDriving ? (v - this.previousSpeed) / Math.max(dt, 0.005) : 0
    this.previousSpeed = v
    this.wasDriving = driving
    this.load += (clamp(acceleration / 6) - this.load) * (1 - Math.exp(-dt * 8))
    // Firing frequency of a four-cylinder. Gear changes drop pitch without losing road hiss.
    const ratio = v < 8 ? 11.6 : v < 16 ? 7.4 : v < 25 ? 5.3 : 4.1
    const rev = 28 + Math.min(v * ratio, 152) + this.load * 9 + Math.sin(time * 10) * 0.85
    if (driving && this.lastGear > ratio) this.burst(now, 210, 0.28, 0.29)
    this.lastGear = driving ? ratio : 0
    this.steps(dt, driving ? 0 : v, now)
    set(this.motor, rev * 0.5, driving ? 0.068 + this.load * 0.064 + v * 0.0011 : 0)
    set(this.rattle, rev * 4.1, driving ? 0.07 + 0.1 * this.load : 0)
    set(this.road, 335 + 21 * v, driving ? 0.178 * clamp(v / 28) : 0)
    set(this.skid, 1390 + 140 * Math.sin(time * 17), driving && sliding ? 0.5 * clamp(v / 7) : 0, 0.045)
    set(this.rain, 1760 + 140 * Math.sin(time * 0.35), driving ? 0.019 : 0.042)
    const phase = stars >= 5 ? 7 : 3.9
    const wail = Math.sin(now * phase)
    set(
      this.siren,
      695 + 205 * wail,
      stars >= 3 ? (0.023 + 0.006 * (stars - 3)) * (0.68 + 0.32 * Math.sin(now * 1.4)) : 0,
      0.31
    )
    this.sirenPan.pan.setTargetAtTime(0.57 * Math.sin(now * 0.7), now, 0.1)
    if (now > this.streetEvent && mix !== 'hora') {
      if (this.streetEvent > 0) this.horn(now, driving ? 0.009 : 0.016, Math.random() * 1.7 - 0.85)
      this.streetEvent = now + 6 + Math.random() * 17
    }
    if (mix !== this.mix) {
      // Fade the previous score including any notes already scheduled ahead.
      this.music.gain.setTargetAtTime(0, now, 0.068)
      this.mix = mix
      this.music = this.bus(this.space, 0)
      this.music.gain.setTargetAtTime(0.8, now, 0.075)
    }
    this.score.update(this, now, mix, stars)
  }
}
