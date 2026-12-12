import type { CueKind } from './action.ts'
import type { PropKind } from './world.ts'
import { breakSound } from './audio/breaks.ts'
import { Field, clamp, hz, variation, type Clip } from './audio/field.ts'
import { Foley, type Surroundings } from './audio/foley.ts'
import { Score } from './audio/score.ts'
import notices from './audio/bulletins.json'
import scripts from './audio/airwaves.json'
import { Announcer, ident } from './audio/broadcast.ts'
import { Receiver, activitySound, dubbed, typewriter, type Activity } from './audio/tape.ts'

type Cue =
  | 'start'
  | 'mission'
  | 'hit'
  | 'door'
  | 'enter'
  | 'exit'
  | 'fail'
  | 'win'
  | 'ping'
  | 'horn'
  | 'tune'
  | 'stamp'
  | 'key'
  | 'newline'
  | 'spotted'
  | 'escaped'
export type Action = CueKind
export type Source = 'Canal 0' | 'Radio 89,9' | 'Miliția'
const attenuation = (distance: number) => 1 / (1 + (distance / 12) ** 2)

/** Audio is optional. Only allocate the context in response to a user gesture. */
export class Sound {
  /** Called with an original bulletin's exact script and display time, or ('', 0) on interruption. */
  onNotice?: (text: string, seconds: number, source?: Source) => void
  private sound?: { f: Field; foley: Foley; score: Score }
  private receiver = new Receiver()
  private muted = false
  private paused = false
  private hornEnd = 0
  private lastHit = -2
  private lastSplash = -2
  private lastForce = 0
  private lastGlass = -2
  private lastThunder = -10
  private lastDispatch = -10
  private lastStage = ''
  private speech?: { bus: GainNode; end: number; priority: boolean; notice: boolean; source: Source }
  private tape?: { bus: GainNode; end: number; sources: AudioBufferSourceNode[] }
  private warned = false
  private announcer = new Announcer()
  private identEnd = 0

  start() {
    if (!window.AudioContext) return
    try {
      if (!this.sound) {
        const f = new Field(new AudioContext({ latencyHint: 'interactive' }))
        this.sound = { f, foley: new Foley(f), score: new Score(f) }
      }
      this.mute(this.muted)
      const ctx = this.sound.f.ctx
      if (ctx.state !== 'running') void ctx.resume().catch(() => {})
    } catch (error) {
      console.warn('Audio could not start', error)
    }
  }

  mute(muted: boolean) {
    this.muted = muted
    const f = this.sound?.f
    if (!f) return
    if (muted) this.endTape()
    if ((muted || this.paused) && this.speech && (!this.speech.priority || this.speech.notice)) this.silence(f)
    f.game.gain.setTargetAtTime(this.paused ? 0 : this.tape ? 0.18 : 1, f.ctx.currentTime, 0.02)
    f.master.gain.setTargetAtTime(muted ? 0 : 0.92, f.ctx.currentTime, 0.02)
  }

  /** A 1.5 s station signature. All voices work before the sample bank loads. */
  ident() {
    if (!this.sound || this.muted) return
    const f = this.sound.f
    const now = f.ctx.currentTime
    if (now < this.identEnd) return
    if (this.speech?.priority && this.speech.end > now) return
    this.silence(f)
    this.identEnd = now + 1.5
    this.duck(f, now, 1.5, false)
    ident(f, now + 0.006)
  }

  update(
    dt: number,
    time: number,
    speed: number,
    driving: boolean,
    sliding: boolean,
    stars: number,
    party: boolean,
    paused: boolean,
    scene?: Surroundings
  ) {
    if (paused || this.paused !== paused) this.endTape()
    if (this.paused !== paused) {
      this.paused = paused
      this.mute(this.muted)
    }
    if (!this.sound || paused || this.muted) return
    const { f, score, foley } = this.sound
    if (f.ctx.state !== 'running') return
    const mix = this.receiver.mix(driving, party)
    foley.update(dt, time, speed, driving, sliding, stars, scene)
    score.update(f.ctx.currentTime, mix, scene?.searching ? Math.max(0, stars - 2) : stars)
    if (this.tape) {
      if (f.ctx.currentTime < this.tape.end) return
      this.endTape()
    }
    if (scene && !scene.intro && f.ready && !party) this.broadcast(f, scene, driving, speed, stars)
    else if (party && this.speech) this.silence(f)
  }

  private silence(f: Field) {
    if (!this.speech) return
    const now = f.ctx.currentTime
    this.speech.bus.gain.setTargetAtTime(0, now, 0.023)
    if (this.speech.notice) this.onNotice?.('', 0)
    this.speech = undefined
    this.duck(f, now, 0, false)
  }

  /** Priority addresses interrupt the much quieter rotation of public notices. */
  private broadcast(f: Field, scene: Surroundings, driving: boolean, speed: number, stars: number) {
    const now = f.ctx.currentTime
    if (now < this.identEnd) return
    if (this.speech && this.speech.end <= now) this.speech = undefined
    const stage = scene.stage ?? ''
    if (scene.indoors || ['hold', 'lift', 'desk'].includes(stage)) {
      this.lastStage = stage
      this.announcer.discardReactions()
      this.silence(f)
      return
    }
    const free = scene.liberated || stage === 'free'
    if (free && this.speech?.source === 'Canal 0') this.silence(f)
    if (this.speech?.source === 'Miliția' && this.speech.priority) return
    // Let a roadblock warning finish before consuming a story transition.
    const changed = stage !== this.lastStage
    this.lastStage = stage
    const opening = changed && stage === 'brief'
    const interrupted = changed && stage === 'gate'
    if (stage !== 'evade') this.warned = false
    const pursuit = !this.warned && stage === 'evade' && driving && stars >= 3
    if (pursuit) this.warned = true
    const priority = opening || interrupted || pursuit
    if (priority) this.announcer.defer(now)
    else if (scene.dialogue || changed) {
      this.announcer.discardReactions()
      if (!this.speech?.priority) this.silence(f)
      return
    } else if (this.speech) return
    if (!priority) {
      const report = this.receiver.select(now)
      if (report) {
        this.announcer.defer(now)
        this.transmit(f, report, 'Radio 89,9', 0.057, 0.62, false)
        return
      }
      if (free || this.receiver.listening) return
    }
    const clip = opening
      ? 'pa0'
      : interrupted
        ? 'pa5'
        : pursuit
          ? 'pa4'
          : this.announcer.select(now, scene, driving, speed, stars)
    if (!clip) return
    if (clip === 'pa4' && (stage !== 'evade' || scene.vehicle !== 0)) {
      this.transmit(f, 'chase', 'Miliția', -0.13, 0.61, priority)
      return
    }
    const pan = opening ? -0.14 : Math.sin(now * 0.23) * 0.59
    const level = priority ? 0.77 : clip in notices ? 0.47 : driving ? 0.32 : 0.34
    this.transmit(f, clip, 'Canal 0', pan, level, priority)
  }

  private transmit(f: Field, clip: Clip, source: Source, pan: number, level: number, priority: boolean) {
    const now = f.ctx.currentTime
    const at = now + 0.008
    this.silence(f)
    const bus = f.bus(f.voice, 1)
    const police = source === 'Miliția'
    const delay = police ? 0.091 : 0.22
    if (source === 'Radio 89,9') {
      f.shot('unlatch', at, 0.19, -0.31, 1.21, bus, 0.16)
      f.burst(at, 2240, 0.56, 0.19, 0.33, bus)
      f.note('sine', at + 0.033, 574, 0.27, 0.058, 0.15, 1.9, 0.018, bus)
    } else {
      f.burst(at, 1640, 0.28, 0.23 * level, pan, bus)
      f.note('sine', at, police ? 1094 : 835, 0.18, 0.082 * level, pan, 1, 0.011, bus)
      f.note('sine', at + (police ? 0.065 : 0.135), police ? 1513 : 618, 0.22, 0.082 * level, pan, 1, 0.014, bus)
    }
    const length = f.shot(clip, at + delay, level, pan, 1, bus)
    f.burst(at + length + delay - 0.04, 2500, 0.26, level * 0.23, pan, bus)
    // A roadblock can spawn before the MP3 finishes decoding. Keep the
    // direction readable even if only the two panned radio chirps are ready.
    const seconds = length ? length + delay + 0.1 : 2.8
    const text = clip in notices ? notices[clip as keyof typeof notices] : scripts[clip as keyof typeof scripts]
    this.speech = { bus, end: now + seconds, priority, notice: !!text, source }
    this.duck(f, now, length ? seconds : 0.25, priority, police)
    if (text) this.onNotice?.(text, seconds, source)
  }

  private duck(f: Field, now: number, duration: number, priority: boolean, police = false) {
    for (const [gain, target] of [
      [f.street.gain, police ? 0.26 : priority ? 0.53 : 0.8],
      [f.music.gain, priority ? 0.54 : 0.69],
    ] as const) {
      gain.cancelScheduledValues(now)
      if (duration) gain.setTargetAtTime(target, now, 0.076)
      gain.setTargetAtTime(1, now + duration, 0.31)
    }
  }

  /** Call on the visible flash. The same discharge reaches the ear after the propagation delay. */
  thunder(distance = 450, pan = 0) {
    if (!this.sound || this.muted || this.paused) return
    const f = this.sound.f,
      now = f.ctx.currentTime
    if (now - this.lastThunder < 3.2) return
    this.lastThunder = now
    this.sound.foley.storm()
    const at = now + Math.max(0, distance) / 343
    const level = 0.87 / (1 + distance / 860)
    f.shot('thunder', at, level, pan, variation(0.14), f.outside)
    f.shot('thunder', at + 0.44, level * 0.39, -pan, 0.72 * variation(), f.outside)
    f.note('sine', at + 0.04, 71, 2.4, level * 0.21, pan, 0.54, 0.12, f.outside)
  }

  /** Closing speed in metres per second. A heavy impact can supersede an earlier glancing one. */
  impact(kind: string, speed: number, pan = 0, distance = 0, broken?: PropKind) {
    if (!this.sound || this.muted || this.paused || speed < 0.7 || distance > 57) return
    const f = this.sound.f,
      at = f.ctx.currentTime + 0.004
    const force = clamp(speed / 20),
      level = (0.11 + 0.66 * Math.sqrt(force)) * attenuation(distance)
    // A rail can shear and the chassis enter water in the very same frame.
    if (kind === 'water') {
      if (at - this.lastSplash < 0.26) return
      this.lastSplash = at
      return breakSound(f, 'water', at, level, pan, speed)
    }
    if (at - this.lastHit < 0.14 && level < this.lastForce * 1.36) return
    this.lastHit = at
    this.lastForce = level
    if (broken) return breakSound(f, broken, at, level, pan, speed)
    if (kind === 'person' || kind === 'body') {
      f.shot('punch', at, level * 0.61, pan, 0.72 * variation())
      f.burst(at + 0.01, 850, 0.24, level * 0.26, pan)
      return
    }
    if (kind === 'glass') return this.action('glass', pan, distance)
    const clank = ['metal', 'wreck', 'van', 'car', 'dacia', 'tram', 'drum', 'fence', 'pole'].includes(kind)
    const hollow = ['tree', 'wood', 'crate', 'cone'].includes(kind)
    const hit = hollow ? 'frame' : speed < 5 ? (clank ? 'clang' : 'bump') : speed < 14 ? 'crumple' : 'smash'
    f.shot(hit, at, level, pan, variation(0.16))
    f.note('sine', at, 135, 0.28 + force * 0.33, level * 0.61, pan, 0.28, 0.003)
    if (clank) f.shot('clang', at + 0.052, level * 0.62, -0.4 * pan, 0.83 * variation(0.21))
    else f.burst(at + 0.03, hollow ? 530 : 1550, 0.45, level * 0.4, pan)
    if (speed > 10) {
      f.shot('shards', at + 0.19, level * 0.72, -pan, variation(0.23))
      f.shot('door', at + 0.31, level * 0.31, pan, 0.51)
    }
  }

  action(kind: Action, pan = 0, distance = 0) {
    if (!this.sound || this.muted || this.paused || distance > 60) return
    const f = this.sound.f,
      at = f.ctx.currentTime + 0.004
    const level = attenuation(distance)
    const hit = (clip: Clip, gain: number, pitch = 1, delay = 0) =>
      f.shot(clip, at + delay, gain * level, pan, pitch * variation(0.055))
    switch (kind) {
      case 'jump':
        hit('step3', 0.54, 1.25)
        f.burst(at + 0.025, 630, 0.37, 0.25 * level, pan, f.space, 0.086)
        break
      case 'land':
        hit('wet6', 0.32)
        hit('step5', 0.72, 0.89, 0.04)
        hit('frame', 0.39, 0.87)
        break
      case 'swing':
        f.burst(at, 570, 0.29, 0.45 * level, pan, f.space, 0.096)
        f.burst(at + 0.04, 2250, 0.16, 0.12 * level, pan, f.space, 0.048)
        break
      case 'punch':
        hit('punch', 0.68, 0.94)
        hit('frame', 0.31, 1.22, 0.013)
        break
      case 'hurt':
        hit('punch', 0.51, 0.69)
        f.note('sine', at, 86, 0.61, 0.38 * level, pan, 0.46)
        break
      case 'pulse':
        f.note('sine', at, 1330, 0.26, 0.24 * level, pan, 0.14)
        f.note('triangle', at + 0.018, 365, 0.44, 0.17 * level, pan, 3.12)
        f.burst(at, 2540, 0.21, 0.29 * level, pan)
        hit('bang', 0.37, 1.32)
        break
      case 'shock':
        for (let i = 0; i < 4; i++) f.burst(at + i * 0.041, 2500 * variation(0.62), 0.14, 0.44 * level, pan)
        hit('clang', 0.55, 1.36)
        break
      case 'empty':
        hit('unlatch', 0.28, 1.68)
        break
      case 'charge':
        hit('unlatch', 0.37)
        f.note('sine', at, 173, 1.32, 0.073 * level, pan, 4.8, 0.61)
        hit('bang', 0.27, 1.3, 1.27)
        break
      case 'glass':
        if (at - this.lastGlass < 0.19) return
        this.lastGlass = at
        hit('glass', 0.94)
        hit('shards', 0.74, 0.83, 0.14)
        break
      case 'repair':
        hit('bang', 0.42, 0.61)
        hit('bang', 0.38, 0.82, 0.18)
        hit('unlatch', 0.31, 1.17, 0.27)
        break
      case 'doorOpen':
        hit('unlatch', 0.68)
        break
      case 'scuffle':
        // A coat catches on the seat, then a shoe scrapes the sill.
        f.burst(at, 1280, 0.31, 0.25 * level, pan, f.space, 0.09)
        hit('frame', 0.32, 0.97, 0.045)
        f.burst(at + 0.14, 530, 0.44, 0.36 * level, pan, f.space, 0.12)
        hit('step3', 0.44, 0.81, 0.32)
        break
      case 'doorShut':
        hit('slam', 0.85)
        break
    }
  }

  cue(event: Cue, style = 0) {
    if (!this.sound || this.muted) return
    const { f, foley } = this.sound
    const now = f.ctx.currentTime + 0.005
    const motif = (notes: number[], interval: number, length = 0.95) => {
      notes.forEach((note, i) => {
        const at = now + i * interval,
          pan = i % 2 ? -0.26 : 0.26
        f.shot('piano', at, 0.24, pan, 2 ** ((note - 77) / 12), f.space, length)
        f.note('sine', at, hz(note), length, 0.073, pan, 1, 0.012)
      })
    }
    switch (event) {
      case 'start':
        this.silence(f)
        this.lastStage = ''
        this.warned = false
        this.announcer = new Announcer()
        this.announcer.defer(now)
        motif([38, 45, 50, 53], 0.19, 2.15)
        break
      case 'ping':
        motif([81, 88], 0.064, 0.39)
        break
      case 'spotted':
        if (now - this.lastDispatch < 1.5) break
        this.lastDispatch = now
        f.burst(now, 2130, 0.19, 0.2, -0.16)
        f.note('triangle', now + 0.022, 806, 0.09, 0.087, -0.14, 1.09, 0.004, f.space, true)
        f.note('sine', now + 0.13, 1358, 0.125, 0.076, -0.12, 0.984, 0.009, f.space, true)
        f.burst(now + 0.228, 1850, 0.13, 0.16, -0.14)
        break
      case 'escaped':
        this.lastDispatch = now
        f.burst(now, 1850, 0.18, 0.16, -0.12)
        f.note('sine', now + 0.01, 880, 0.15, 0.061, -0.08, 0.994, 0.008, f.space, true)
        f.note('sine', now + 0.16, 587.33, 0.25, 0.07, 0, 1, 0.008, f.space, true)
        f.shot('pizz', now + 0.29, 0.34, -0.1, 0.75, f.space, 1.06)
        f.note('triangle', now + 0.3, hz(62), 1.01, 0.076, 0.12, 1, 0.047)
        f.note('sine', now + 0.42, hz(69), 1.16, 0.058, 0.19, 1, 0.052)
        break
      case 'key':
      case 'newline':
        typewriter(f, now, event === 'newline')
        break
      case 'stamp': {
        // Paper feed, the stop on the platen, then the return spring.
        const pan = variation(0.08) - 1
        for (let i = 0; i < 7; i++) {
          const at = now + i * 0.027 + (i > 3 ? 0.019 : 0)
          f.burst(at, 2900, 0.032, 0.165, pan, f.space, 0.001)
          f.note('triangle', at, i % 2 ? 760 : 870, 0.026, 0.052, pan, 0.86, 0.001)
        }
        f.burst(now + 0.12, 1320, 0.19, 0.17, pan, f.space, 0.078)
        f.shot('frame', now + 0.26, 0.64, pan, 1.42, f.space, 0.18)
        f.note('sine', now + 0.26, 204, 0.16, 0.31, pan, 0.34, 0.002)
        f.burst(now + 0.262, 1610, 0.097, 0.45, pan, f.space, 0.001)
        f.shot('unlatch', now + 0.322, 0.27, pan, 1.3, f.space, 0.13)
        break
      }
      case 'mission':
        motif([50, 57, 65, 69], 0.085)
        break
      case 'win':
        motif([50, 57, 62, 65, 69, 74, 81], 0.102, 1.24)
        break
      case 'fail':
        f.shot('kick', now, 0.67, 0, 0.66)
        motif([60, 59, 52], 0.15, 1.24)
        break
      case 'horn': {
        if (now < this.hornEnd) break
        this.announcer.horn(now)
        const duration = foley.horn(style, now)
        if (!duration) {
          for (const pitch of [347, 435])
            f.note('triangle', now, pitch, 0.32, 0.14, -0.08, 0.994, 0.018, f.space, true)
        }
        this.hornEnd = now + (duration > 0.55 ? duration : 0.31)
        break
      }
      case 'tune':
        f.burst(now, 2100, 0.32, 0.17)
        f.note('sine', now, 620, 0.16, 0.04, 0, 2.8, 0.015)
        break
      case 'hit':
        this.impact('car', 14)
        break
      case 'enter':
        foley.ignite(style, now)
        break
      case 'exit':
        foley.shutdown(style, now)
        break
      case 'door':
        f.shot('door', now, 0.64, 0.09)
        motif([81, 77], 0.16)
        break
    }
  }

  /** Map replay is the only explicit opt-in to play while the city is paused. */
  activity(kind: Activity, tapeNumber?: number, replay = false) {
    if (!this.sound || this.muted) return
    const f = this.sound.f
    const clip = tapeNumber === undefined ? undefined : dubbed[tapeNumber - 1]
    if (kind === 'tape' && clip && (replay || !this.paused)) {
      this.endTape()
      this.silence(f)
      const current = { bus: f.bus(f.master, 1), end: Infinity, sources: [] as AudioBufferSourceNode[] }
      this.tape = current
      const play = () => {
        if (this.tape !== current) return
        if (!f.ready) return this.endTape()
        const now = f.ctx.currentTime
        f.game.gain.setTargetAtTime(this.paused ? 0 : 0.18, now, 0.04)
        f.shot('unlatch', now, 0.39, -0.25, 1.36, current.bus, 0.15)
        f.note('sine', now + 0.027, 395, 0.26, 0.052, 0.24, 3.2, 0.045, current.bus)
        const seconds = f.shot(clip, now + 0.12, 0.41, 0, 1, current.bus, Infinity, current.sources)
        if (clip === 'vhs9') {
          // One clap in the pause between sentences and its return off the opposite block.
          for (const [delay, gain, pan] of [
            [0, 0.61, -0.12],
            [0.08, 0.16, 0.41],
            [0.19, 0.082, -0.39],
          ]) {
            const at = now + 8.56 + delay
            f.burst(at, 1180, 0.088, gain, pan, current.bus, 0.001)
            f.burst(at + 0.006, 2960, 0.084, 0.67 * gain, pan, current.bus, 0.002)
            f.burst(at + 0.011, 620, 0.149, 0.64 * gain, pan, current.bus, 0.002)
          }
        }
        f.shot('door', now + seconds, 0.14, 0.19, 1.85, current.bus, 0.14, current.sources)
        current.end = now + seconds + 0.17
      }
      if (f.ready) play()
      else void f.loaded.then(play)
      return
    }
    if (this.paused) return
    const now = f.ctx.currentTime
    activitySound(f, kind, now + 0.005)
    if (kind !== 'tape') {
      this.receiver.report(kind, now)
      this.announcer.defer(now)
    }
  }

  /** Also invalidates a playback request made while the MP3 was decoding. */
  endTape() {
    if (!this.tape || !this.sound) return
    const f = this.sound.f
    this.tape.bus.gain.setTargetAtTime(0, f.ctx.currentTime, 0.012)
    for (const source of this.tape.sources) source.stop(f.ctx.currentTime + 0.08)
    this.tape = undefined
    f.game.gain.setTargetAtTime(this.paused ? 0 : 1, f.ctx.currentTime, 0.076)
  }

  /** Immediate, panned towards the opening of a physical roadblock. */
  roadblock(side: -1 | 1) {
    if (!this.sound || this.muted || this.paused) return
    const f = this.sound.f
    this.announcer.defer(f.ctx.currentTime)
    this.transmit(f, side === -1 ? 'left' : 'right', 'Miliția', side * 0.48, 0.91, true)
  }

  pirate(unlocked: boolean, tune = false) {
    const f = this.sound?.f
    if (!tune) this.endTape()
    this.receiver.reset()
    this.receiver.unlock(f?.ctx.currentTime ?? 0, unlocked, tune)
    if (f && !this.speech?.priority) this.silence(f)
    if (tune && unlocked && !this.tape) this.cue('tune')
  }

  radio(onFoot = false) {
    const f = this.sound?.f
    const label = this.receiver.cycle(f?.ctx.currentTime ?? 0, onFoot)
    if (f && !this.speech?.priority) this.silence(f)
    this.cue('tune')
    return label
  }

  station() {
    return this.receiver.station
  }
}
