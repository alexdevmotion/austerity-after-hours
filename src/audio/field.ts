import { preferences, type Channel } from '../preferences.ts'
import fieldUrl from './field.mp3?url'
import field from './field.json'
import planUrl from './plan.mp3?url'
import plan from './plan.json'
import recorderUrl from './recorder.mp3?url'
import recorder from './recorder.json'
import storyUrl from './story.mp3?url'
import story from './story.json'
import scoreUrl from './score.mp3?url'
import score from './score.json'
import metroUrl from './metro.mp3?url'
import metro from './metro.json'
import pecoUrl from './peco.mp3?url'
import peco from './peco.json'
import familyUrl from './family.mp3?url'
import family from './family.json'
import shoppersUrl from './shoppers.mp3?url'
import shoppers from './shoppers.json'
import ninaUrl from './nina.mp3?url'
import nina from './nina.json'

import tricolorUrl from './tricolor.mp3?url'
import tricolor from './tricolor.json'
import shortwaveUrl from './shortwave.mp3?url'
import shortwave from './shortwave.json'
import summerUrl from './summer.mp3?url'
import summer from './summer.json'
import mountainUrl from './mountain/pass.mp3?url'
import mountain from './mountain/pass.json'

const clips = {
  ...field,
  ...plan,
  ...recorder,
  ...story,
  ...score,
  ...metro,
  ...peco,
  ...family,
  ...shoppers,
  ...nina,
  ...tricolor,
  ...shortwave,
  ...summer,
  ...mountain,
}
export type Clip = keyof typeof clips
type GearName<T> = T extends `gear_${infer Name}` ? Name : never
export type Gear = GearName<keyof typeof field>
type Bank = { buffer: AudioBuffer; delay: number }
type Location =
  | 'field'
  | 'plan'
  | 'recorder'
  | 'score'
  | 'story'
  | 'metro'
  | 'peco'
  | 'family'
  | 'shoppers'
  | 'nina'
  | 'tricolor'
  | 'shortwave'
  | 'summer'
  | 'mountain'
type Slider = Exclude<Channel, 'master'>
/** Squared, so that half way along a slider also sounds like half. */
export const loudness = (channel: Channel) => preferences.levels[channel] ** 2
export const clamp = (x: number) => Math.max(0, Math.min(1, x))
export const variation = (range = 0.08) => 1 + (Math.random() * 2 - 1) * range
export type Loop = (level: number, rate?: number, pan?: number, fade?: number, recording?: Clip) => void
type Voice = {
  clip: Clip | AudioBuffer
  source: AudioBufferSourceNode
  gain: AudioParam
  pan: AudioParam
}

/** All sounds, including tails and future cues, pass through one mute point. */
export class Field {
  private banks: Partial<Record<Location, Bank>> = {}
  private requests: Partial<Record<Location, Promise<void>>> = {}
  private readonly noise: AudioBuffer
  readonly master: GainNode
  readonly game: GainNode
  readonly surface: GainNode
  readonly background: GainNode
  /** Radio traffic and announcements lower the whole street here. */
  readonly scene: GainNode
  readonly street: GainNode
  readonly space: GainNode
  readonly outside: BiquadFilterNode
  readonly exposure: GainNode
  /** Music that keeps its level under speech, such as a radio in the room. */
  readonly tunes: GainNode
  readonly music: GainNode
  readonly voice: GainNode
  /** Straight to the master, for tapes, the camera and the Settings page.
   * All three play while the city is paused. */
  readonly direct: Record<Slider, GainNode>
  private readonly faders: [Slider, AudioParam][] = []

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
    // The person in front of the player can quiet the room independently
    // of any fades already scheduled for a radio bulletin.
    // Close the whole surface mix on the stairs, including sirens, delayed
    // weather and the reverb tail. The underground has its own acoustics.
    this.surface = this.bus(this.game, 1)
    this.background = this.bus(this.surface, 1)
    this.scene = this.bus(this.background, 1)
    this.street = this.fader('effects', this.scene)
    this.space = this.bus(this.street, 1)
    this.tunes = this.fader('music', this.scene)
    this.music = this.bus(this.tunes, 1)
    this.voice = this.fader('voices', this.surface)
    this.direct = {
      music: this.fader('music', this.master),
      voices: this.fader('voices', this.master),
      effects: this.fader('effects', this.master),
    }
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
    this.space.connect(this.fader('effects', room))
    this.tunes.connect(room)
    room.connect(this.bus(this.scene, 0.38))
  }

  /** Ask for the recordings the whole city shares. Sound starts again on every
   * Resume, so one that failed to download gets another try there. The city
   * can't be built without its own files. All but the television jingle, which
   * plays once over the first frame, wait until those have arrived. */
  request(city?: Promise<unknown>) {
    void this.loadJingle()
    const street = this.prepare('field', fieldUrl, city, 32000)
    const first = Promise.all([street, this.prepare('story', storyUrl, city)])
    void this.prepare('plan', planUrl, first)
    void this.prepare('tricolor', tricolorUrl, first)
    void this.prepare('recorder', recorderUrl, first)
    return street
  }

  /** Settles once the television jingle can play, or has failed to load. */
  loadJingle() {
    return this.prepare('score', scoreUrl)
  }

  private async load(path: string, rate: number, after?: Promise<unknown>): Promise<Bank> {
    await after
    const response = await fetch(path)
    if (!response.ok) throw Error('Could not load sound recordings')
    // Keep each bank at its native rate instead of allocating an
    // upsampled copy of every clip when a device runs at 48 or 96 kHz.
    const decoder = typeof OfflineAudioContext === 'undefined' ? this.ctx : new OfflineAudioContext(1, 1, rate)
    const decoded = await decoder.decodeAudioData(await response.arrayBuffer())
    // WebKit and Chromium can disagree about encoder lead-in. Align the cut list to
    // a reference impulse in the unplayed first 100 ms before starting seamless loops.
    const samples = decoded.getChannelData(0)
    let peak = 0
    for (let i = 1; i < decoded.sampleRate * 0.12; i++)
      if (Math.abs(samples[i]) > Math.abs(samples[peak])) peak = i
    return { buffer: decoded, delay: peak / decoded.sampleRate - 0.05 }
  }

  get ready() {
    return !!this.banks.field
  }

  /** Equipment uses its own moving filters and stop envelopes. Give it a
   * bounded region of the shared mono bank, with the decoder delay applied. */
  effect(clip: `gear_${Gear}` | 'fxBird') {
    const bank = this.banks.field
    if (!bank) return
    const [at, duration] = field[clip]
    return { buffer: bank.buffer, offset: at + bank.delay, duration }
  }

  get radioReady() {
    return !!this.banks.plan
  }

  get recorderReady() {
    return !!this.banks.recorder
  }

  get storyReady() {
    return !!this.banks.story
  }

  get scoreReady() {
    return !!this.banks.score
  }

  get radioPending() {
    return !this.banks.plan && !!this.requests.plan
  }

  /** Fetch the smaller location banks only on the first visit. A failed
   * request may be retried on a later visit without delaying play. */
  private prepare(place: Location, path: string, after?: Promise<unknown>, rate = 24000) {
    return (this.requests[place] ??= this.load(path, rate, after)
      .then((bank) => {
        this.banks[place] = bank
      })
      .catch((err) => {
        this.requests[place] = undefined
        console.warn(place + ' recordings unavailable', err)
      }))
  }

  prepareMetro() {
    return this.prepare('metro', metroUrl)
  }

  get metroReady() {
    return !!this.banks.metro
  }

  preparePeco() {
    return this.prepare('peco', pecoUrl)
  }

  get pecoReady() {
    return !!this.banks.peco
  }

  prepareFamily() {
    return this.prepare('family', familyUrl)
  }

  get familyReady() {
    return !!this.banks.family
  }

  prepareShoppers() {
    return this.prepare('shoppers', shoppersUrl)
  }

  get shoppersReady() {
    return !!this.banks.shoppers
  }

  prepareNina() {
    return this.prepare('nina', ninaUrl)
  }

  get ninaReady() {
    return !!this.banks.nina
  }

  get tricolorReady() {
    return !!this.banks.tricolor
  }

  prepareWireless() {
    return Promise.all([this.prepare('tricolor', tricolorUrl), this.prepare('shortwave', shortwaveUrl)])
  }

  get shortwaveReady() {
    return !!this.banks.shortwave
  }

  prepareSummer() {
    return this.prepare('summer', summerUrl)
  }

  get summerReady() {
    return !!this.banks.summer
  }

  prepareMountain() {
    return this.prepare('mountain', mountainUrl)
  }

  get mountainReady() {
    return !!this.banks.mountain
  }

  private recording(clip: Clip) {
    if (clip in story) return this.banks.story
    if (clip in score) return this.banks.score
    if (clip in recorder) return this.banks.recorder
    if (clip in mountain) return this.banks.mountain
    if (clip in summer) return this.banks.summer
    if (clip in nina) return this.banks.nina
    if (clip in tricolor) return this.banks.tricolor
    if (clip in shortwave) return this.banks.shortwave
    if (clip in shoppers) return this.banks.shoppers
    if (clip in family) return this.banks.family
    if (clip in metro) return this.banks.metro
    if (clip in peco) return this.banks.peco
    return clip in plan ? this.banks.plan : this.banks.field
  }

  bus(to: AudioNode, level: number) {
    const node = this.ctx.createGain()
    node.gain.value = level
    node.connect(to)
    return node
  }

  /** A route that follows a volume slider. Its gain belongs to the slider,
   * so give anything that also fades or ducks a bus of its own. */
  fader(slider: Slider, to: AudioNode) {
    const node = this.bus(to, loudness(slider))
    this.faders.push([slider, node.gain])
    return node
  }

  /** Follow the sliders after a change. */
  balance() {
    for (const [slider, gain] of this.faders) gain.setTargetAtTime(loudness(slider), this.ctx.currentTime, 0.02)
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
  loop(initial: Clip | AudioBuffer, to: AudioNode = this.street, synchronized = false): Loop {
    let active: Voice | undefined
    let silent = true
    return (level, rate = 1, position = 0, fade = 0.075, recording) => {
      if (silent && level <= 0.0001) return
      const clip = recording ?? initial
      const bank = typeof clip === 'string' ? this.recording(clip) : undefined
      const buffer = typeof clip === 'string' ? bank?.buffer : clip
      if (!buffer) return
      silent = level <= 0.0001
      const now = this.ctx.currentTime
      if (!active || active.clip !== clip || (silent && bank && bank !== this.banks.field)) {
        if (active) {
          const release = silent || synchronized ? fade : 0.024
          active.gain.setTargetAtTime(0, now, release)
          active.source.stop(now + 7 * release)
          active = undefined
        }
        if (silent) return
        const output = this.bus(to, 0)
        const pan = this.ctx.createStereoPanner()
        const source = this.ctx.createBufferSource()
        const [start, length] = typeof clip === 'string' ? clips[clip] : [0, buffer.duration]
        source.buffer = buffer
        source.loop = true
        source.loopStart = start + (bank?.delay ?? 0)
        source.loopEnd = source.loopStart + length
        source.playbackRate.value = rate
        pan.pan.value = position
        source.connect(pan)
        pan.connect(output)
        source.start(now, source.loopStart + (synchronized ? now % length : Math.random() * length))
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
    sources?: AudioBufferSourceNode[],
    offset = 0
  ) {
    const bank = this.recording(clip)
    if (!bank || level < 0.0001) return 0
    // Offsets always use the audible timeline. A voice packed at double
    // speed advances just half a stored second per second of speech.
    const [start, length, pitch = 1] = clips[clip]
    offset *= pitch
    rate *= pitch
    const seconds = Math.min(duration, (length - offset) / rate)
    if (seconds <= 0) return 0
    const src = this.ctx.createBufferSource()
    src.buffer = bank.buffer
    src.playbackRate.value = rate
    const gain = this.bus(this.pan(to, pan), level)
    src.connect(gain)
    const end = at + seconds
    gain.gain.setValueAtTime(level, end - Math.min(seconds * 0.36, 0.2))
    gain.gain.linearRampToValueAtTime(0, end)
    src.start(at, start + bank.delay + offset, length - offset)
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

  /** Water filling a pipe: it opens up over the first second, then settles. */
  rush(at: number, duration: number, level: number, to: AudioNode = this.space) {
    const src = this.ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.6
    filter.frequency.setValueAtTime(320, at)
    filter.frequency.exponentialRampToValueAtTime(1900, at + 0.95)
    src.connect(filter)
    const gain = this.bus(to, 0)
    filter.connect(gain)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level, at + 0.35)
    gain.gain.setTargetAtTime(level * 0.43, at + 0.95, 0.5)
    gain.gain.setTargetAtTime(0, at + duration * 0.56, 0.6)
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
