import type { CueKind } from './action.ts'
import type { Channel } from './preferences.ts'
import type { PropKind } from './world.ts'
import { breakSound } from './audio/breaks.ts'
import { crashSound, rubs, violence } from './audio/crash.ts'
import type { Crash } from './dynamics/contract.ts'
import { SpannerAudio } from './audio/iron.ts'
import { SignalAudio } from './audio/flare.ts'
import { BottleAudio } from './audio/bottles.ts'
import { Wings } from './audio/wings.ts'
import { VolleyAudio } from './audio/volley.ts'
import { Summer } from './audio/beach.ts'
import { WaterAudio } from './audio/water.ts'
import { HullAudio } from './audio/epava.ts'
import type { Epava } from './litoral/epava/index.ts'
import { WildSounds } from './audio/wild.ts'
import { inPass } from './carpati.ts'
import { inBorgo } from './borgo.ts'
import { MountainAudio } from './audio/mountain/index.ts'
import { LegendSounds } from './audio/legends/index.ts'
import type { Simulation } from './simulation.ts'
import { aboard } from './audio/mountain/landscape.ts'
import { BorgoAudio } from './audio/borgo.ts'
import { StationStrip } from './audio/mountain/calls.ts'
import { atSea, lakeDepth, seaDepth } from './litoral.ts'
import { Field, clamp, loudness, variation, type Clip } from './audio/field.ts'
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
import { RecorderRadio, recorderLines, recorderStation } from './audio/recorder.ts'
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
  /** The wreck, while somebody is aboard or has just left the hard way. */
  wreck?: Epava
  keyReturned?: boolean
  /** Increment once for each paid request at the radio booth. */
  dedication?: number
  /** One 30 s dance. Change take to restart, time is in seconds from beat zero. */
  disc?: { take: number; time: number }
  venue?: Challenge
  /** The live run, for the guests' own crowd and apparatus sounds. */
  legends?: Simulation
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
const actionLevel = {
  jump: 0.49,
  land: 0.73,
  swing: 0.44,
  punch: 0.78,
  heavy: 0.88,
  block: 0.56,
  parry: 0.55,
  dodge: 0.42,
  hurt: 0.68,
  scuffle: 0.47,
  patrolAim: 0.65,
  patrolFire: 0.95,
  patrolImpact: 0.53,
  scatter: 0.82,
  arc: 0.51,
  pulse: 0.72,
  shock: 0.66,
  empty: 0.31,
  charge: 0.46,
  repair: 0.52,
  glass: 0.84,
  switch: 0.27,
  doorOpen: 0.63,
  doorShut: 0.73,
}
export type Source =
  | typeof recorderStation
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
/** The evening act has its own music on foot. */
const afterHours = new Set(['tower', 'hold', 'gate', 'lift', 'desk'])
const storyAddress = (stage?: string) => stage === 'hold' || stage === 'lift' || stage === 'desk'

/** What the Settings page plays while each volume slider moves. */
const samples: Record<Channel, [clip: Clip, level: number]> = {
  master: ['stingPing', 0.6],
  music: ['stingStart', 0.55],
  voices: ['cneExact', 0.6],
  effects: ['door', 0.64],
}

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
  private hull?: HullAudio
  private wild?: WildSounds
  private mountain?: MountainAudio
  private borgo?: BorgoAudio
  private guests?: LegendSounds
  private stationStrip = new StationStrip((text, seconds) => this.onNotice?.(text, seconds, 'Telecabină'))
  private quietPA?: MetroPA
  private metroCaption = (text: string, duration: number) => this.onNotice?.(text, duration, 'Metrou')
  private forecourt = new Forecourt((text, duration) => this.onNotice?.(text, duration, 'PECO'))
  private receiver = new Receiver()
  private muted = false
  private paused = false
  private sampleEnd = 0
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
  private recorder = new RecorderRadio()
  private recorderAfter = 0
  private identEnd = 0

  private started = false
  private menuTick = 0

  private updateGate = () => {
    this.onGestureNeeded?.(this.started && !this.muted && this.sound?.f.ctx.state === 'suspended')
  }

  /** Gamepad events can arrive before a browser accepts user activation. */
  enable() {
    const ctx = this.sound?.f.ctx
    if (ctx && !this.muted && ctx.state !== 'running') void ctx.resume().catch(this.updateGate)
  }

  private open() {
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
      return this.sound.f
    } catch (error) {
      console.warn('Audio could not start', error)
    }
  }

  /** The menus have sounds of their own and need no recordings. Call from a click or a key. */
  wake() {
    if (!this.open()) return
    this.mute(this.muted)
    this.enable()
  }

  /** Call from a click or a key. `city` settles when the city's own files are
   * in, so the recordings don't compete with them for a slow connection. */
  start(city?: Promise<unknown>) {
    this.started = true
    void this.open()?.request(city)
    this.wake()
  }

  /** The highlight moves like a channel switch. A choice lands like a rubber stamp. */
  menu(sound: 'focus' | 'confirm') {
    const f = this.sound?.f
    if (!f || this.muted || f.ctx.state !== 'running') return
    const now = f.ctx.currentTime,
      out = f.direct.effects
    if (sound === 'confirm') {
      f.note('sine', now, 172, 0.13, 0.3, 0, 0.55, 0.002, out)
      f.burst(now, 640, 0.07, 0.42, 0, out, 0.002)
      f.burst(now + 0.014, 2700, 0.03, 0.1, 0, out, 0.001)
      // The page it opens moves the highlight too.
      this.menuTick = now + 0.12
    } else if (now >= this.menuTick) {
      f.burst(now, 2350 * variation(0.06), 0.022, 0.11, 0, out, 0.001)
      f.note('sine', now, 1240, 0.035, 0.022, 0, 0.92, 0.001, out)
      this.menuTick = now + 0.04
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
      this.hull?.pause()
      this.mountain?.pause()
      this.borgo?.pause()
      this.guests?.pause()
      this.sound?.family.pause()
      this.sound?.neighbourhood.pause()
      this.sound?.neighbours.pause()
      this.metro?.pause()
      this.forecourt.pause()
    }
    if ((muted || this.paused) && this.speech && (!this.speech.priority || this.speech.notice)) this.silence(f)
    f.game.gain.setTargetAtTime(this.paused ? 0 : this.tape ? 0.18 : 1, f.ctx.currentTime, 0.02)
    f.master.gain.setTargetAtTime(muted ? 0 : 0.92 * loudness('master'), f.ctx.currentTime, 0.02)
    f.balance()
  }

  /** Follow a volume slider, with a short sound at the new level. */
  adjust(channel: Channel) {
    this.muted = !loudness('master')
    this.start()
    const f = this.sound?.f
    if (!f || this.muted || f.ctx.currentTime < this.sampleEnd) return
    const at = f.ctx.currentTime + 0.05
    const [clip, level] = samples[channel]
    const seconds = f.shot(clip, at, level, 0, 1, channel === 'master' ? f.master : f.direct[channel])
    this.sampleEnd = at + seconds * 0.7
  }

  /** A new story opens on television, and its jingle can only start with the
   * first frame. Give a slow line a moment to deliver it, then go ahead. */
  async opening() {
    if (this.sound && !this.muted)
      await Promise.race([this.sound.f.loadJingle(), new Promise((go) => setTimeout(go, 1500))])
  }

  /** The station signature follows the 1.5 s opening cut. */
  ident() {
    if (!this.sound || this.muted) return
    const f = this.sound.f
    const now = f.ctx.currentTime
    if (!f.scoreReady || now < this.identEnd) return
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
    const forest =
      scene && !scene.indoors && !scene.metro && !scene.concert && !scene.family && inBorgo(scene.player)
        ? scene
        : undefined
    if (!forest || silent) this.borgo?.pause()
    if (silent || !scene?.legends || scene.metro || scene.concert || scene.family) this.guests?.pause()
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
      this.hull?.pause()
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
        score.update('silent', 0)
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
      score.update('silent', 0)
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
      score.update('silent', 0)
      foley.update(dt, time, speed, driving, sliding, stars, scene)
      neighbourhood.update(dt, time, scene, driving, false, stars)
      return
    }
    const heat = scene?.searching ? Math.max(0, stars - 2) : stars
    if (resort) this.summer ??= new Summer(f, (text, duration) => this.onNotice?.(text, duration, 'Radio Vacanța'))
    const requested = resort && !party && !scene.intro && heat < 3 && this.summer?.sponsored(scene)
    const floor =
      !!scene?.legends && (this.guests ??= new LegendSounds(f)).update(scene.legends, scene.yaw ?? 0, dt)
    const mix = floor || scene?.disc || requested ? 'silent' : this.receiver.mix(driving, party, scene?.portable)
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
    if (forest) {
      const life = forest.legends?.life
      this.borgo ??= new BorgoAudio(f)
      this.borgo.update(
        forest.player,
        forest.yaw,
        life?.hour ?? 12,
        time,
        life?.residents.carter.near(forest.player)
      )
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
      // On foot the beach relay normally takes the channel immediately.
      // Leave room for the arrival greeting before starting its first bar.
      const archive = this.speech?.source === recorderStation
      const arrival =
        f.recorderReady &&
        (f.ready || f.radioReady) &&
        !this.summer.audible &&
        !scene.beach &&
        !scene.waterSport &&
        !scene.disc &&
        !driving &&
        !requested &&
        !storyAddress(scene.stage) &&
        this.recorder.canWelcome(f.ctx.currentTime)
      if (local && this.speech && !this.speech.priority && !archive) this.silence(f)
      const busy = !!(scene.beach || scene.dialogue || scene.counter || scene.line || this.speech?.priority)
      seaside = this.summer.update(scene, local && !archive && !arrival, busy)
      // Include both ticket windows so the launch is already in memory
      // by the time the player chooses a boat. No PA recording is needed.
      const { x, z } = scene.player
      if (!this.water && (scene.waterSport || seaDepth(x, z) > -30 || lakeDepth(x, z) > -15))
        this.water = new WaterAudio(f)
      this.water?.update(scene.waterSport, scene.player, scene.yaw, time)
      if (scene.wreck) this.hull ??= new HullAudio(f)
      this.hull?.update(scene.wreck)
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
      ((alpine || forest) && mix === 'city' && heat < 3)
        ? 'silent'
        : mix === 'plan'
          ? fallback
          : mix === 'city' && afterHours.has(scene?.stage ?? '')
            ? 'tower'
            : mix
    score.update(scoreMix, heat, Math.max(seaside, streetMusic ? neighbourhood.music : 0))
    if (this.forecourt.occupied || guided) return
    if (this.speech?.source === 'Radio Plan' && !radio) this.silence(f)
    if (this.speech?.local && this.speech.source !== neighbourhood.source) this.silence(f)
    if (this.speech?.source === 'Televizor' && this.speech.clip !== neighbourhood.telecast) this.silence(f)
    if (scene && !scene.intro && !party && !celebration && !this.tape && !inLine)
      this.cast.update(f, scene.speaker)
    const priority = this.speech?.priority && this.speech.end > f.ctx.currentTime
    if (
      neighbours.update(scene, !!(priority || scene?.intro || this.tape)) ||
      (inLine && !this.tape && !priority)
    ) {
      this.silence(f)
      // Leave a breath before the radio answers a neighbour.
      this.recorderAfter = f.ctx.currentTime + 1.5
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
      this.recorderAfter = now + 0.72
    }
    const stage = scene.stage ?? ''
    const address = storyAddress(stage)
    if (scene.indoors || scene.flat || address) {
      this.lastStage = stage
      this.announcer.discardReactions()
      const local =
        this.speech?.local || this.speech?.source === 'Radio Plan' || this.speech?.source === recorderStation
      if (address || scene.dialogue || !local) this.silence(f)
      if (!address && !scene.dialogue && !this.speech && !this.nearby(f, driving))
        this.commentary(f, scene, driving, speed, stars)
      return
    }
    const free = scene.liberated || stage === 'free'
    if (free && this.speech?.source === 'Canal 0') this.silence(f)
    if (this.speech?.source === 'Miliția' && this.speech.priority) return
    // Let a roadblock warning finish before consuming a story transition.
    const changed = stage !== this.lastStage
    this.lastStage = stage
    const opening = changed && stage === 'brief'
    if (opening) this.recorder.cue('brief', now)
    const interrupted = changed && stage === 'gate'
    if (stage !== 'evade') this.warned = false
    const pursuit = !this.warned && stage === 'evade' && driving && stars >= 3
    if (pursuit) this.warned = true
    const priority = opening || interrupted || pursuit
    if (priority) this.announcer.defer(now)
    else if (scene.dialogue || changed) {
      this.announcer.discardReactions()
      // Going through a checkpoint alone shouldn't cut a joke in half.
      if (!this.speech?.priority && (scene.dialogue || this.speech?.source !== recorderStation)) this.silence(f)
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
      if (this.commentary(f, scene, driving, speed, stars)) return
      if (
        (driving && this.receiver.station === recorderStation) ||
        free ||
        changed ||
        !f.ready ||
        atSea(scene.player) ||
        inPass(scene.player) ||
        inBorgo(scene.player) ||
        (!driving && this.sound?.neighbourhood.quietZone)
      )
        return
    }
    const clip = opening
      ? this.announcer.opening(now)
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

  private commentary(f: Field, scene: SoundScene, driving: boolean, speed: number, stars: number) {
    const now = f.ctx.currentTime
    const neighbourhood = this.sound?.neighbourhood
    const tuned = driving && this.receiver.station === recorderStation
    if (
      !f.recorderReady ||
      now < this.recorderAfter ||
      (neighbourhood?.quietZone && !tuned) ||
      this.receiver.listening
    )
      return false
    const clip = this.recorder.select(
      now,
      scene,
      driving,
      speed,
      stars,
      this.receiver.station,
      neighbourhood?.source
    )
    if (!clip) return false
    this.announcer.defer(now)
    this.transmit(f, clip, recorderStation, driving ? 0 : -0.17, driving ? 0.7 : 0.56, false)
    return true
  }

  private transmit(f: Field, clip: Clip, source: Source, pan: number, level: number, priority: boolean) {
    const now = f.ctx.currentTime
    const at = now + 0.008
    this.silence(f)
    if (priority) this.summer?.interrupt()
    const bus = f.bus(f.voice, 1)
    const police = source === 'Miliția'
    const direct = clip in voices
    const recorder = source === recorderStation
    const delay = source === 'Radio Plan' ? 0.26 : direct ? 0 : source === 'Radio 89,9' ? 0.22 : 0.091
    // Keep the receiver squelch on police traffic. Studio and street
    // recordings already have a natural room tone and a short lead-in.
    if (source === 'Radio 89,9') {
      f.shot('unlatch', at, 0.19, -0.31, 1.21, bus, 0.16)
      f.burst(at, 2240, 0.56, 0.19, 0.33, bus)
      f.note('sine', at + 0.033, 574, 0.27, 0.058, 0.15, 1.9, 0.018, bus)
    } else if (police) {
      f.burst(at, 1640, 0.15, 0.15 * level, pan, bus)
      f.note('sine', at, 1094, 0.12, 0.056 * level, pan, 1, 0.011, bus)
      f.note('sine', at + 0.065, 1513, 0.14, 0.048 * level, pan, 1, 0.014, bus)
    }
    const length = f.shot(clip, at + delay, level, pan, 1, bus)
    if (police) f.burst(at + length + delay - 0.04, 1850, 0.11, level * 0.14, pan, bus)
    // A roadblock can spawn before the MP3 finishes decoding. Keep the
    // direction readable even if only the two panned radio chirps are ready.
    const seconds = length ? Math.max(recorder ? 1.65 : 0, length + delay + 0.1) : 2.8
    const text = recorder
      ? recorderLines[clip as keyof typeof recorderLines]
      : direct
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
    const studio = source === 'Radio Plan' || source === recorderStation
    for (const [gain, target] of [
      [f.scene.gain, source === 'Miliția' || pilot ? 0.26 : priority || studio ? 0.53 : 0.8],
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
      return
    }
    if (kind === 'glass') return this.action('glass', pan, distance)
    const clank = ['metal', 'rail', 'wreck', 'van', 'car', 'dacia', 'tram', 'drum', 'fence', 'pole'].includes(kind)
    const hollow = ['tree', 'wood', 'crate', 'cone'].includes(kind)
    const hit = hollow ? 'frame' : speed < 5 ? (clank ? 'clang' : 'bump') : speed < 14 ? 'crumple' : 'smash'
    f.shot(hit, at, level, pan, variation(0.16), this.sound.foley.room)
    if (clank && hit !== 'clang') f.shot('clang', at + 0.052, level * 0.36, -0.4 * pan, 0.87 * variation(0.1))
    if (speed > 10) {
      f.shot('shards', at + 0.19, level * 0.72, -pan, variation(0.23))
      f.shot('door', at + 0.31, level * 0.31, pan, 0.51)
    }
  }

  /** The crash model reports a blow with its energy. It replaces the plain
   * sound of the same contact, which arrives in the same frame. */
  crash(ev: Crash, pan = 0, distance = 0) {
    if (!this.sound || this.muted || this.paused || distance > 70 || ev.struck === 'person') return
    const f = this.sound.f,
      at = f.ctx.currentTime + 0.004
    if (rubs(ev)) {
      if (ev.own) this.sound.foley.wreck.rub(Math.abs(ev.sliding) / 16, pan)
      return
    }
    // Lamp glass and cans ring at any speed. Below a push there is no crash.
    const level = (0.2 + 0.6 * violence(ev.energy)) * attenuation(distance * 0.7)
    if (ev.closing < 0.7 || (at - this.lastHit < 0.14 && level < this.lastForce * 1.36)) return
    this.lastHit = at
    this.lastForce = level
    crashSound(f, ev, at, level, pan, ev.own ? f.space : f.outside)
  }

  action(kind: Action, pan = 0, distance = 0) {
    if (!this.sound || this.muted || this.paused || distance > 60) return
    const f = this.sound.f,
      at = f.ctx.currentTime + 0.004
    const level = attenuation(distance)
    const room = this.sound.foley.room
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
      case 'bearRoar':
      case 'bearSnarl':
      case 'bearSwipe':
      case 'bearHurt':
      case 'bowDraw':
      case 'bowShot':
      case 'arrowHit':
      case 'spray':
        this.wild ??= new WildSounds(f)
        this.wild.play(kind, at, level, pan, distance)
        break
      case 'bell':
        f.shot(f.radioReady ? 'ringBell' : 'bell', at, 0.66 * level, pan, 1, room)
        this.sound.neighbourhood.cheer(true)
        break
      default: {
        if (kind === 'glass') {
          if (at - this.lastGlass < 0.19) return
          this.lastGlass = at
        }
        if (kind === 'heavy' || kind === 'parry') this.sound.neighbourhood.cheer()
        const clip = kind === 'punch' && Math.random() < 0.5 ? 'punchAlt' : kind
        const gain = actionLevel[kind] * (kind === 'patrolFire' ? Math.sqrt(level) : level)
        f.shot(clip, at, gain, pan, kind === 'charge' ? 1 : variation(0.05), room)
      }
    }
  }

  cue(event: Cue, style = 0) {
    if (!this.sound || this.muted) return
    const { f, foley } = this.sound
    const now = f.ctx.currentTime + 0.005
    if (event === 'till' && this.metro?.active) return this.metro.receipt(now)
    this.recorder.cue(event === 'waterOn' ? 'win' : event, now)
    const room = this.metro?.active ? this.metro.room : f.space
    switch (event) {
      case 'ticket':
        void f.prepareMetro()
        turnstile(f, now)
        break
      case 'delivered':
        f.shot('delivered', now, 0.47, -0.13, 1, room)
        f.shot('stingDelivered', now, 0.47, 0, 1, room)
        break
      case 'start':
        this.silence(f)
        this.cast = new CharacterMusic()
        this.lastStage = ''
        this.warned = false
        this.announcer = new Announcer()
        this.recorder = new RecorderRadio()
        this.recorderAfter = now + 2
        this.announcer.defer(now)
        f.shot('stingStart', now, 0.51, 0, 1, room)
        break
      case 'ping':
        f.shot('stingPing', now, 0.31, 0, 1, room)
        break
      case 'medal':
        f.shot('stingMedal', now, 0.48, 0, 1, room)
        break
      case 'spotted':
        if (now - this.lastDispatch < 1.5) break
        this.lastDispatch = now
        f.shot('spotted', now, 0.38, -0.1, 1, room)
        break
      case 'escaped':
        this.lastDispatch = now
        f.shot('escaped', now, 0.31, -0.1, 1, room)
        break
      case 'key':
      case 'newline':
        typewriter(f, now, event === 'newline')
        break
      case 'stamp':
        f.shot('stamp', now, 0.55, 0, variation(0.04), room)
        break
      case 'mission':
        f.shot('stingMission', now, 0.47, 0, 1, room)
        break
      case 'win':
        f.shot('stingWin', now, 0.55, 0, 1, room)
        break
      case 'fail':
        f.shot('stingFail', now, 0.45, 0, 1, room)
        break
      case 'horn': {
        if (now < this.hornEnd) break
        this.announcer.horn(now)
        const duration = foley.horn(style, now)
        this.hornEnd = now + (duration > 0.55 ? duration : 0.31)
        break
      }
      case 'tune':
        f.shot('tune', now, 0.38, -0.08, 1, room)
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
      const current = { bus: f.bus(f.direct.voices, 1), end: Infinity, sources: [] as AudioBufferSourceNode[] }
      this.tape = current
      const play = () => {
        if (this.tape !== current) return
        if (!f.ready) return this.endTape()
        const now = f.ctx.currentTime
        f.game.gain.setTargetAtTime(this.paused ? 0 : 0.18, now, 0.04)
        f.shot('fxCassette', now, 0.32, -0.14, 1, current.bus, 0.67, current.sources)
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
      else void f.request().then(play)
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

  /** Immediate, panned towards the opening of a physical roadblock. Returns
   * false while a neighbour is talking, so that the call can wait. */
  roadblock(side: -1 | 1) {
    if (!this.sound || this.muted || this.paused) return true
    if (this.sound.neighbours.talking) return false
    const f = this.sound.f
    this.announcer.defer(f.ctx.currentTime)
    this.transmit(f, side === -1 ? 'left' : 'right', 'Miliția', side * 0.48, 0.91, true)
    return true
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
    if (!onFoot && label === recorderStation) {
      this.recorderAfter = f?.ctx.currentTime ?? 0
      this.recorder.tune(this.recorderAfter)
    }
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
