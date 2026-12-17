import type { CueKind } from './action.ts'
import type { PropKind } from './world.ts'
import { breakSound } from './audio/breaks.ts'
import { SpannerAudio } from './audio/iron.ts'
import { SignalAudio } from './audio/flare.ts'
import { BottleAudio } from './audio/bottles.ts'
import { Wings } from './audio/wings.ts'
import { VolleyAudio } from './audio/volley.ts'
import { Summer } from './audio/beach.ts'
import { WaterAudio } from './audio/water.ts'
import { inPass } from './carpati.ts'
import { MountainAudio } from './audio/mountain/index.ts'
import { aboard } from './audio/mountain/landscape.ts'
import { StationStrip } from './audio/mountain/calls.ts'
import { atSea, lakeDepth, seaDepth } from './litoral.ts'
import { Field, clamp, hz, variation, type Clip } from './audio/field.ts'
import { Foley, type Surroundings } from './audio/foley.ts'
import { Score } from './audio/score.ts'
import { RadioPlan } from './audio/program.ts'
import { Neighbourhood, type LocalSource } from './audio/neighbourhood.ts'
import { Neighbours } from './audio/dialogue.ts'
import { queueEnglish } from './audio/queue-lines.ts'
import { CharacterMusic, streetCue, type StreetCue } from './audio/signatures.ts'
import notices from './audio/bulletins.json'
import scripts from './audio/airwaves.json'
import voices from './audio/voices.json'
import { Announcer, ident } from './audio/broadcast.ts'
import { Receiver, activitySound, dubbed, typewriter, type Activity } from './audio/tape.ts'
import type { Challenge } from './night/venues.ts'
import type { Shift } from './life/shift.ts'
import type { Wireless } from './life/wireless.ts'
import type { Concert } from './life/concert.ts'
import { LiveBand } from './audio/concert-live.ts'
import { turnstile, Underground, type MetroSound } from './audio/metro.ts'
import { MetroPA } from './audio/metro-pa.ts'
import { Forecourt, type PecoSound } from './audio/peco.ts'
import type { FamilySound } from './audio/family-lines.ts'
import { FamilyPortrait } from './audio/family.ts'

export type { MetroSound, MetroTrainSound } from './audio/metro.ts'
export type { PecoSound } from './audio/peco.ts'
export type { FamilySound } from './audio/family-lines.ts'

/** Phase follows one complete animation cycle. Effort and proximity to
 * the wreck are 0–1, while speed includes free gliding in metres/second. */
export type WaterSport = {
  kind: 'swim' | 'boat'
  effort: number
  phase: number
  speed: number
  wreck: number
  fast: boolean
}
export type SoundPlace = { x: number; z: number; kind: 'queue' | 'shop' | 'food' | 'factory' | 'ignat' }
export type SoundScene = Surroundings & {
  speaker?: string
  line?: string
  counter?: string
  beach?: boolean
  waterSport?: WaterSport
  keyReturned?: boolean
  /** Increment once for each paid request at the radio booth. */
  dedication?: number
  /** One 30 s dance. Change take to restart, time is in seconds from beat zero. */
  disc?: { take: number; time: number }
  venue?: Challenge
  places?: readonly SoundPlace[]
  feast?: boolean
  hacked?: readonly number[]
  portable?: boolean
  flat?: boolean
  wireless?: Wireless
  atWireless?: boolean
  tv?: boolean
  tvHour?: number
  tvSignal?: number
  blackout?: boolean
  shift?: Shift
  concert?: Concert
  metro?: MetroSound
  peco?: PecoSound
  family?: FamilySound
}

type Cue =
  | StreetCue
  | 'ticket'
  | 'delivered'
  | 'start'
  | 'mission'
  | 'hit'
  | 'door'
  | 'enter'
  | 'exit'
  | 'fail'
  | 'win'
  | 'ping'
  | 'medal'
  | 'horn'
  | 'tune'
  | 'stamp'
  | 'key'
  | 'newline'
  | 'spotted'
  | 'escaped'
export type Action = CueKind
export type Source =
  | 'Canal 0'
  | 'Radio 89,9'
  | 'Radio Plan'
  | 'Miliția'
  | 'Metrou'
  | 'PECO'
  | 'Radio Vacanța'
  | 'Telecabină'
  | LocalSource
const attenuation = (distance: number) => 1 / (1 + (distance / 12) ** 2)

/** Audio is optional. Only allocate the context in response to a user gesture. */
export class Sound {
  onGestureNeeded?: (blocked: boolean) => void
  /** Called with an original bulletin's exact script and display time, or ('', 0) on interruption. */
  onNotice?: (text: string, seconds: number, source?: Source) => void
  private sound?: {
    f: Field
    foley: Foley
    score: Score
    plan: RadioPlan
    band: LiveBand
    family: FamilyPortrait
    spanner: SpannerAudio
    signal: SignalAudio
    bottles: BottleAudio
    wings: Wings
    volley: VolleyAudio
    neighbourhood: Neighbourhood
    neighbours: Neighbours
  }
  private cast = new CharacterMusic()
  private metro?: Underground
  private summer?: Summer
  private water?: WaterAudio
  private mountain?: MountainAudio
  private stationStrip = new StationStrip((text, seconds) => this.onNotice?.(text, seconds, 'Telecabină'))
  private quietPA?: MetroPA
  private metroCaption = (text: string, duration: number) => this.onNotice?.(text, duration, 'Metrou')
  private forecourt = new Forecourt((text, duration) => this.onNotice?.(text, duration, 'PECO'))
  private receiver = new Receiver()
  private muted = false
  private paused = false
  private hornEnd = 0
  private lastHit = -2
  private lastSplash = -2
  private lastForce = 0
  private lastGlass = -2
  private lastThunder = -10
  private tillUntil = 0
  private lastDispatch = -10
  private lastStage = ''
  private speech?: {
    bus?: GainNode
    clip?: Clip
    end: number
    priority: boolean
    notice: boolean
    local: boolean
    source: Source
  }
  private tape?: { bus: GainNode; end: number; sources: AudioBufferSourceNode[] }
  private warned = false
  private announcer = new Announcer()
  private identEnd = 0

  private updateGate = () => {
    this.onGestureNeeded?.(!this.muted && this.sound?.f.ctx.state === 'suspended')
  }

  /** Gamepad events can arrive before a browser accepts user activation. */
  enable() {
    const ctx = this.sound?.f.ctx
    if (ctx && !this.muted && ctx.state !== 'running') void ctx.resume().catch(this.updateGate)
  }

  start() {
    if (!window.AudioContext) return
    try {
      if (!this.sound) {
        const f = new Field(new AudioContext({ latencyHint: 'interactive' }))
        this.sound = {
          f,
          foley: new Foley(f),
          score: new Score(f),
          plan: new RadioPlan(f),
          band: new LiveBand(f),
          family: new FamilyPortrait(f),
          spanner: new SpannerAudio(f),
          signal: new SignalAudio(f),
          bottles: new BottleAudio(f),
          wings: new Wings(f),
          volley: new VolleyAudio(f),
          neighbourhood: new Neighbourhood(f),
          neighbours: new Neighbours(f, voices),
        }
        f.ctx.addEventListener('statechange', this.updateGate)
      }
      this.mute(this.muted)
      this.enable()
    } catch (error) {
      console.warn('Audio could not start', error)
    }
  }

  mute(muted: boolean) {
    this.muted = muted
    this.updateGate()
    const f = this.sound?.f
    if (!f) return
    if (muted) this.endTape()
    if (muted || this.paused) {
      this.sound?.plan.pause()
      this.sound?.band.pause()
      this.sound?.signal.pause()
      this.sound?.bottles.pause()
      this.sound?.volley.pause()
      this.summer?.pause()
      this.water?.pause()
      this.mountain?.pause()
      this.sound?.family.pause()
      this.sound?.neighbourhood.pause()
      this.sound?.neighbours.pause()
      this.metro?.pause()
      this.forecourt.pause()
    }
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
    scene?: SoundScene
  ) {
    if (paused || this.paused !== paused) this.endTape()
    if (this.paused !== paused) {
      this.paused = paused
      this.mute(this.muted)
    }
    // Closing the map or the camera sends a transport change before the
    // next frame supplies the listener. Keep every paused playhead intact.
    if (paused || (!scene && dt === 0)) return
    const silent = !this.sound || this.muted || this.sound.f.ctx.state !== 'running'
    const alpine =
      scene && !scene.metro && !scene.concert && !scene.family && inPass(scene.player) ? scene : undefined
    const guided = !!(alpine?.mountain?.ride || alpine?.mountain?.rally || alpine?.mountain?.game)
    if (!alpine || silent) this.mountain?.pause(!alpine)
    if (guided && this.sound) {
      this.endTape()
      this.silence(this.sound.f)
    }
    this.stationStrip.update(alpine?.mountain?.ride)
    const resort =
      scene && !scene.indoors && !scene.metro && !scene.concert && !scene.family && atSea(scene.player)
    if (silent || !resort) {
      this.summer?.pause()
      this.water?.pause()
    }
    const peco = !scene?.metro && !scene?.concert && !scene?.family ? scene?.peco : undefined
    if (peco && this.sound && (peco.phase !== 'drive' || this.forecourt.occupied)) {
      this.silence(this.sound.f)
      this.sound.neighbours.pause()
    }
    this.forecourt.update(peco, time, silent ? undefined : this.sound?.f)
    if (silent || scene?.metro || scene?.concert) this.sound?.family.pause()
    if (silent && scene?.metro) {
      this.metro?.pause()
      this.quietPA ??= new MetroPA(this.metroCaption)
      this.quietPA.update(
        scene.metro,
        scene.metro.trains.find((t) => t.aboard),
        0,
        scene.player,
        time
      )
      return
    }
    if (this.quietPA) {
      this.quietPA.stop()
      this.quietPA = undefined
    }
    if (!this.sound || silent) {
      this.metro?.leave()
      return
    }
    const { f, score, foley, plan, neighbourhood, neighbours, band, family } = this.sound
    if (scene?.metro) {
      this.metro ??= new Underground(f, this.metroCaption)
      if (!this.metro.active) {
        this.silence(f)
        band.update()
        neighbours.pause()
        neighbourhood.pause()
        score.update(f.ctx.currentTime, 'silent', 0)
      }
      this.metro.update(dt, speed, scene.metro, scene.player, scene.yaw)
      plan.update(scene.portable ? 'underground' : undefined, undefined, undefined, this.metro.talking)
      return
    }
    this.metro?.leave()
    if (scene?.concert) {
      this.silence(f)
      plan.pause()
      neighbours.pause()
      score.update(f.ctx.currentTime, 'silent', 0)
      foley.update(dt, time, speed, driving, sliding, stars, scene)
      neighbourhood.update(dt, time, scene, driving, false, stars)
      band.update(scene.concert)
      return
    }
    band.update()
    family.update(scene?.family, neighbourhood.quietZone)
    if (scene?.family) {
      this.endTape()
      this.silence(f)
      neighbours.update(undefined, true)
      plan.pause()
      score.update(f.ctx.currentTime, 'silent', 0)
      foley.update(dt, time, speed, driving, sliding, stars, scene)
      neighbourhood.update(dt, time, scene, driving, false, stars)
      return
    }
    const heat = scene?.searching ? Math.max(0, stars - 2) : stars
    if (resort) this.summer ??= new Summer(f, (text, duration) => this.onNotice?.(text, duration, 'Radio Vacanța'))
    const requested = resort && !party && !scene.intro && heat < 3 && this.summer?.sponsored(scene)
    const mix = scene?.disc || requested ? 'silent' : this.receiver.mix(driving, party, scene?.portable)
    const opening = !!scene?.intro && f.radioReady
    const celebration = neighbourhood.celebrating
    // Keep room for the exchange all the way to the counter, including
    // the breaths between turns. The radio resumes at the same bar.
    if (scene?.line === voices.line7) this.tillUntil = f.ctx.currentTime + 0.86
    const clerk = scene?.counter !== undefined && scene.speaker + '|' + scene.counter
    const inLine =
      !driving &&
      (clerk
        ? clerk === voices.shopCoupons || clerk === voices.shopCrate
        : scene?.line
          ? !!queueEnglish(scene.line)
          : f.ctx.currentTime < this.tillUntil)
    const radio = mix === 'plan' && !opening && !celebration && !inLine && heat < 4 && f.radioReady
    const streetMusic = mix === 'city' && !opening && !celebration && !inLine && heat < 3 && f.radioReady
    if (alpine) {
      this.mountain ??= new MountainAudio(f, (duration) =>
        this.duck(f, f.ctx.currentTime, duration, true, 'Copilot')
      )
      this.mountain.update(alpine, speed, mix === 'city' && !opening && !this.tape && heat < 3)
    }
    let seaside = 0
    if (resort && this.summer) {
      const local =
        (mix === 'city' || mix === 'silent') &&
        !scene.intro &&
        !celebration &&
        !inLine &&
        !this.tape &&
        heat < 3 &&
        !this.forecourt.occupied
      if (local && this.speech && !this.speech.priority) this.silence(f)
      const busy = !!(scene.beach || scene.dialogue || scene.counter || scene.line || this.speech?.priority)
      seaside = this.summer.update(scene, local, busy)
      // Include both ticket windows so the launch is already in memory
      // by the time the player chooses a boat. No PA recording is needed.
      const { x, z } = scene.player
      if (!this.water && (scene.waterSport || seaDepth(x, z) > -30 || lakeDepth(x, z) > -15))
        this.water = new WaterAudio(f)
      this.water?.update(scene.waterSport, scene.player, scene.yaw, time)
      if (scene.waterSport) seaside = Math.max(seaside, 0.3)
    }
    const cable = alpine?.mountain?.ride
    if (cable && alpine) foley.update(dt, time, 0, false, false, stars, aboard(alpine, cable))
    else foley.update(dt, time, scene?.waterSport ? 0 : speed, driving, sliding, stars, scene)
    const speaker =
      scene && neighbourhood.update(dt, time, scene, driving, streetMusic && !this.summer?.audible, stars)
    plan.update(radio ? (driving ? 'dashboard' : 'portable') : undefined, speaker, opening ? time : undefined)
    // Let the first preset load before sounding a different driving arrangement.
    const tuning = mix === 'plan' && heat < 4 && f.radioPending
    const fallback = driving ? 'avenue' : 'city'
    const scoreMix =
      opening ||
      radio ||
      tuning ||
      celebration ||
      inLine ||
      scene?.wireless ||
      (alpine && mix === 'city' && heat < 3)
        ? 'silent'
        : mix === 'plan'
          ? fallback
          : mix
    score.update(f.ctx.currentTime, scoreMix, heat, Math.max(seaside, streetMusic ? neighbourhood.music : 0))
    if (this.forecourt.occupied || guided) return
    if (this.speech?.source === 'Radio Plan' && !radio) this.silence(f)
    if (this.speech?.local && this.speech.source !== neighbourhood.source) this.silence(f)
    if (this.speech?.source === 'Televizor' && this.speech.clip !== neighbourhood.telecast) this.silence(f)
    if (scene && !scene.intro && !party && !celebration && !this.tape && !inLine)
      this.cast.update(f, scene.speaker)
    const priority = this.speech?.priority && this.speech.end > f.ctx.currentTime
    if (
      neighbours.update(scene, !!(priority || party || scene?.intro || this.tape)) ||
      (inLine && !this.tape && !priority)
    ) {
      this.silence(f)
      return
    }
    if (this.tape) {
      if (f.ctx.currentTime < this.tape.end) return
      this.endTape()
    }
    if (celebration && !this.speech?.priority) {
      this.silence(f)
      return
    }
    if (scene && !scene.intro && !party) {
      if (f.ready || f.radioReady) this.broadcast(f, scene, driving, speed, stars)
    } else if (party && this.speech) this.silence(f)
  }

  private silence(f: Field) {
    if (!this.speech) return
    const now = f.ctx.currentTime
    this.speech.bus?.gain.setTargetAtTime(0, now, 0.023)
    if (this.speech.notice) this.onNotice?.('', 0)
    this.speech = undefined
    this.duck(f, now, 0, false)
  }

  /** Local voices and a portable receiver are also audible indoors. */
  private nearby(f: Field, driving: boolean) {
    if (!this.sound || !f.radioReady || this.receiver.listening) return false
    const { plan, neighbourhood } = this.sound
    const link = plan.link()
    if (link) {
      this.announcer.defer(f.ctx.currentTime)
      this.transmit(f, link, 'Radio Plan', driving ? 0 : -0.16, driving ? 0.68 : 0.45, false)
      return true
    }
    const verse = plan.verse()
    if (verse) {
      const now = f.ctx.currentTime
      this.announcer.defer(now)
      this.speech = { source: 'Radio Plan', notice: true, priority: false, local: false, end: now + verse.seconds }
      this.onNotice?.(verse.text, verse.seconds, 'Radio Plan')
      return true
    }
    const voice = neighbourhood.select()
    if (!voice) return false
    this.announcer.defer(f.ctx.currentTime)
    this.transmit(f, voice.clip, voice.source, voice.pan, voice.level, false)
    return true
  }

  /** Priority addresses interrupt the much quieter rotation of public notices. */
  private broadcast(f: Field, scene: SoundScene, driving: boolean, speed: number, stars: number) {
    const now = f.ctx.currentTime
    if (now < this.identEnd) return
    if (this.speech && this.speech.end <= now) {
      // Audio keeps playing through a long draw. Clear captions by the
      // audio clock as well as by the HUD's own simulation timer.
      if (this.speech.notice) this.onNotice?.('', 0)
      this.speech = undefined
    }
    const stage = scene.stage ?? ''
    const address = ['hold', 'lift', 'desk'].includes(stage)
    if (scene.indoors || scene.flat || address) {
      this.lastStage = stage
      this.announcer.discardReactions()
      const local = this.speech?.local || this.speech?.source === 'Radio Plan'
      if (address || scene.dialogue || !local) this.silence(f)
      if (!address && !scene.dialogue && !this.speech) this.nearby(f, driving)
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
      if (scene.dialogue || (!driving && !scene.portable) || this.speech) return
    } else if (this.speech) return
    if (!priority) {
      if (this.summer?.audible || scene.beach || scene.disc) return
      const report = f.ready && this.receiver.select(now)
      if (report) {
        this.announcer.defer(now)
        this.transmit(f, report, 'Radio 89,9', 0.057, 0.62, false)
        return
      }
      if (this.receiver.listening || this.nearby(f, driving)) return
      if (
        free ||
        changed ||
        !f.ready ||
        atSea(scene.player) ||
        inPass(scene.player) ||
        (!driving && this.sound?.neighbourhood.quietZone)
      )
        return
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
    if (priority) this.summer?.interrupt()
    const bus = f.bus(f.voice, 1)
    const police = source === 'Miliția'
    const direct = clip in voices
    const delay = source === 'Radio Plan' ? 0.26 : direct ? 0 : police ? 0.091 : 0.22
    if (source === 'Radio 89,9') {
      f.shot('unlatch', at, 0.19, -0.31, 1.21, bus, 0.16)
      f.burst(at, 2240, 0.56, 0.19, 0.33, bus)
      f.note('sine', at + 0.033, 574, 0.27, 0.058, 0.15, 1.9, 0.018, bus)
    } else if (!direct) {
      f.burst(at, 1640, 0.28, 0.23 * level, pan, bus)
      f.note('sine', at, police ? 1094 : 835, 0.18, 0.082 * level, pan, 1, 0.011, bus)
      f.note('sine', at + (police ? 0.065 : 0.135), police ? 1513 : 618, 0.22, 0.082 * level, pan, 1, 0.014, bus)
    }
    const length = f.shot(clip, at + delay, level, pan, 1, bus)
    if (!direct) f.burst(at + length + delay - 0.04, 2500, 0.26, level * 0.23, pan, bus)
    // A roadblock can spawn before the MP3 finishes decoding. Keep the
    // direction readable even if only the two panned radio chirps are ready.
    const seconds = length ? length + delay + 0.1 : 2.8
    const text = direct
      ? voices[clip as keyof typeof voices]
      : clip in notices
        ? notices[clip as keyof typeof notices]
        : scripts[clip as keyof typeof scripts]
    this.speech = {
      bus,
      clip,
      end: now + seconds,
      priority,
      notice: !!text,
      local: direct && source !== 'Radio Plan',
      source,
    }
    this.duck(f, now, length ? seconds : 0.25, priority, source)
    if (text) this.onNotice?.(text, seconds, source)
  }

  private duck(f: Field, now: number, duration: number, priority: boolean, source?: Source | 'Copilot') {
    const pilot = source === 'Copilot'
    const studio = source === 'Radio Plan'
    for (const [gain, target] of [
      [f.street.gain, source === 'Miliția' || pilot ? 0.26 : priority || studio ? 0.53 : 0.8],
      [f.music.gain, studio ? 0.46 : priority ? 0.54 : 0.69],
    ] as const) {
      gain.cancelScheduledValues(now)
      if (duration) gain.setTargetAtTime(target, now, pilot ? 0.029 : 0.076)
      gain.setTargetAtTime(1, now + duration, 0.31)
    }
  }

  /** Call on the visible flash. The same discharge reaches the ear after the propagation delay. */
  thunder(distance = 450, pan = 0) {
    if (!this.sound || this.muted || this.paused || this.metro?.active) return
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
    f.shot(hit, at, level, pan, variation(0.16), this.sound.foley.room)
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
    const room = this.sound.foley.room
    const hit = (clip: Clip, gain: number, pitch = 1, delay = 0) =>
      f.shot(clip, at + delay, gain * level, pan, pitch * variation(0.055), room)
    switch (kind) {
      case 'pushboat':
      case 'landboat':
      case 'buoy':
      case 'lifeguard':
        if (f.ctx.state !== 'running') return
        this.water ??= new WaterAudio(f)
        this.water.play(kind, at, level, pan, distance)
        break
      case 'serveBall':
      case 'setBall':
      case 'spikeBall':
      case 'sandBall':
      case 'beachPoint':
        this.sound.volley.play(kind, at, level, pan, distance)
        break
      case 'bottles':
      case 'returns':
        this.sound.bottles.play(kind, at, level, pan, distance)
        break
      case 'wings':
        this.sound.wings.play(at, level, pan)
        break
      case 'flareDraw':
      case 'flareFire':
      case 'flareBloom':
      case 'flareLoad':
        this.sound.signal.play(kind, at, level, pan, distance)
        break
      case 'ironDraw':
      case 'ironSwing':
      case 'ironHit':
      case 'ironGuard':
        this.sound.spanner.play(kind, at, level, pan, distance)
        break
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
      case 'heavy':
        this.sound.neighbourhood.cheer()
        hit('punch', 0.84, 0.74)
        hit('frame', 0.45, 0.83, 0.019)
        f.note('sine', at, 132, 0.31, 0.29 * level, pan, 0.32)
        break
      case 'block':
        hit('punch', 0.37, 1.46)
        hit('frame', 0.33, 1.38)
        break
      case 'parry':
        this.sound.neighbourhood.cheer()
        hit('clang', 0.42, 1.59)
        f.note('sine', at, 676, 0.34, 0.11 * level, pan, 1.6)
        f.note('triangle', at + 0.024, 1318, 0.37, 0.075 * level, -pan, 1.5)
        break
      case 'dodge':
        hit('wet6', 0.3, 1.13)
        f.burst(at, 865, 0.29, 0.28 * level, pan, f.space, 0.038)
        hit('step3', 0.4, 0.8, 0.24)
        break
      case 'switch':
        hit('unlatch', 0.26, 1.3)
        hit('frame', 0.09, 1.16, 0.085)
        break
      case 'bell':
        if (f.radioReady) {
          hit('ringBell', 0.66)
          this.sound.neighbourhood.cheer(true)
          break
        }
        for (const pitch of [613, 971, 1820, 2377]) f.note('sine', at, pitch, 1.51, 0.126 * level, pan, 1, 0.002)
        hit('clang', 0.35, 1.38)
        break
      case 'scatter':
        f.note('triangle', at, 213, 0.49, 0.41 * level, pan, 0.21)
        f.note('sine', at, 86, 0.65, 0.35 * level, pan, 0.55)
        for (const side of [-1, 1]) f.burst(at + (side + 1) * 0.014, 1740, 0.34, 0.42 * level, side * 0.45)
        hit('bang', 0.39, 0.73)
        break
      case 'arc':
        for (let i = 0; i < 5; i++) {
          f.note('triangle', at + i * 0.029, 1280 + i * 160, 0.16, 0.1 * level, i % 2 ? 0.4 : -0.4, 0.18)
          f.burst(at + i * 0.034, 4090, 0.1, 0.21 * level, pan, room)
        }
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
    if (event === 'till' && this.metro?.active) return this.metro.receipt(now)
    const room = this.metro?.active ? this.metro.room : f.space
    const motif = (notes: number[], interval: number, length = 0.95) => {
      notes.forEach((note, i) => {
        const at = now + i * interval,
          pan = i % 2 ? -0.26 : 0.26
        f.shot('piano', at, 0.24, pan, 2 ** ((note - 77) / 12), room, length)
        f.note('sine', at, hz(note), length, 0.073, pan, 1, 0.012, room)
      })
    }
    switch (event) {
      case 'ticket':
        void f.prepareMetro()
        turnstile(f, now)
        break
      case 'delivered':
        f.shot('paperFold', now, 0.39, -0.22, 1.36, room, 0.47)
        f.shot('frame', now + 0.14, 0.47, 0.13, 1.33, room, 0.27)
        f.burst(now + 0.15, 848, 0.095, 0.26, 0.12, room, 0.002)
        motif([62, 69, 73, 78], 0.132, 0.84)
        break
      case 'start':
        this.silence(f)
        this.cast = new CharacterMusic()
        this.lastStage = ''
        this.warned = false
        this.announcer = new Announcer()
        this.announcer.defer(now)
        motif([38, 45, 50, 53], 0.19, 2.15)
        break
      case 'ping':
        motif([81, 88], 0.064, 0.39)
        break
      case 'medal':
        motif([69, 76, 81, 84], 0.079, 0.65)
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
        f.burst(now, 2100, 0.32, 0.17, 0, room)
        f.note('sine', now, 620, 0.16, 0.04, 0, 2.8, 0.015, room)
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
      default: {
        const ring = streetCue(f, this.sound.neighbourhood, event, now, room)
        if (ring) this.sound.neighbours.dial(ring)
      }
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

  radio(onFoot = false, next = false) {
    const f = this.sound?.f
    const label = this.receiver.cycle(f?.ctx.currentTime ?? 0, onFoot, next)
    if (this.receiver.mix(true, false) !== 'plan') this.sound?.plan.pause()
    if (f && !this.speech?.priority) this.silence(f)
    this.cue('tune')
    if (next && !onFoot && this.sound) return label + '  /  ' + this.sound.plan.next()
    return label
  }

  station() {
    return this.receiver.station
  }
}
