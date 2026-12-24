import type { SoundScene } from '../audio.ts'
import type { Clip, Field } from './field.ts'
import { Take } from './program.ts'
import story from './story-lines.json' with { type: 'json' }
import shoppers from './shoppers-lines.json' with { type: 'json' }
import nina from './nina-lines.json' with { type: 'json' }

const side: Record<string, number> = { 'Tanti Mioara': -0.21, Rodica: 0.19, Nae: -0.26, Viorica: 0.22 }

/** Seconds to leave for the sting a line answers, or for the arrest itself. */
const beat = (cue: string) =>
  cue === 'storyRetry' ? 1.1 : /^story(Brief|Air|Heat|Free|Block)/.test(cue) ? 0 : 0.7

/** These lines already have subtitles in the story, shop window or queue.
 * Match the complete text and speaker. An edited line remains silent
 * until it has a new recording, and a menu never speaks for someone else. */
export class Neighbours {
  private readings = new Map<string, Clip>()
  private heard = new Map<Clip, number>()
  private take: Take
  private pan: StereoPannerNode
  private cue?: Clip
  private done = false
  private speaking = false
  private requested?: 'shoppers' | 'nina'
  private latestStart = 0
  private from = 0
  private ring?: { end: number; gain: AudioParam }

  constructor(
    private f: Field,
    scripts: Record<string, string>
  ) {
    for (const [clip, line] of Object.entries({ ...scripts, ...story, ...shoppers, ...nina })) {
      if (line.includes('|')) this.readings.set(line, clip as Clip)
    }
    this.pan = f.ctx.createStereoPanner()
    this.pan.connect(f.voice)
    this.take = new Take(f, f.bus(this.pan, 0.73), 0.004)
  }

  dial(ring: { end: number; gain: AudioParam }) {
    this.hangUp()
    this.cradle(true)
    this.ring = ring
  }

  get talking() {
    return this.speaking && !this.take.ended
  }

  private hangUp() {
    this.ring?.gain.setTargetAtTime(0, this.f.ctx.currentTime, 0.009)
    this.ring = undefined
  }

  pause(keepRing = false) {
    if (!keepRing) this.hangUp()
    if (!this.speaking) return
    const now = this.f.ctx.currentTime
    if (this.take.ended) {
      this.done = true
      if (this.cue) this.heard.set(this.cue, now + 5.2)
    }
    this.take.stop()
    this.speaking = false
    const queued = this.cue?.startsWith('line') || this.cue?.startsWith('milk')
    this.f.background.gain.setTargetAtTime(1, now, queued ? 0.57 : 0.19)
  }

  private cradle(lift: boolean) {
    const f = this.f,
      now = f.ctx.currentTime
    f.shot('fxPhoneDown', now, 0.29, -0.24, lift ? 1.13 : 0.94, f.space, 0.34)
  }

  update(scene: SoundScene | undefined, blocked: boolean) {
    const words = scene?.counter === undefined ? scene?.line : scene.speaker && scene.speaker + '|' + scene.counter
    const cue = words ? this.readings.get(words) : undefined
    const now = this.f.ctx.currentTime
    const campaign = !!cue && cue in story
    const shopper = !!cue && cue in shoppers
    // Load under Mioara's greeting. Don't keep retrying every frame on a
    // bad connection or squeeze a late download into the next reply.
    const atReturns = cue === 'shopReturns'
    if (!atReturns && !shopper && !cue?.startsWith('line')) this.requested = undefined
    if (!blocked && this.requested !== 'nina' && atReturns && !this.f.ninaReady) {
      this.requested = 'nina'
      void this.f.prepareNina()
    }
    if (!blocked && this.requested !== 'shoppers' && (cue === 'line0' || shopper) && !this.f.shoppersReady) {
      this.requested = 'shoppers'
      void this.f.prepareShoppers()
    }
    if (cue !== this.cue) {
      if (this.cue?.startsWith('phone')) this.cradle(false)
      if (cue?.startsWith('phone') && !this.ring) this.cradle(true)
      this.pause(!!cue?.startsWith('phone'))
      this.take.stop(true)
      this.cue = cue
      this.latestStart = now + (campaign || atReturns ? 1.2 : 0.19)
      this.from = now + (campaign ? beat(cue) : 0)
      this.done = !!cue && !this.ring && now < (this.heard.get(cue) ?? 0)
    }
    if (this.ring && cue?.startsWith('phone')) {
      if (now < this.ring.end) return true
      this.ring = undefined
    }
    const ready = campaign
      ? this.f.storyReady
      : atReturns
        ? this.f.ninaReady
        : shopper
          ? this.f.shoppersReady
          : this.f.radioReady
    // Give the first line a chance to decode before the opening PA announcement.
    if (campaign && !ready && !blocked && now <= this.latestStart) return true
    if (!cue || blocked || this.done || this.take.ended || !ready) {
      this.pause()
      return false
    }
    if (now < this.from) return true
    if (!this.speaking) {
      if ((shopper || atReturns) && !this.take.elapsed && now > this.latestStart) return false
      const position = side[scene?.speaker ?? ''] ?? 0
      this.pan.pan.setTargetAtTime(
        cue.startsWith('phone') ? -0.21 : scene?.counter === undefined ? position : 0,
        now,
        0.022
      )
      // The line moves as the reply starts. Keep boots and bottles
      // below the consonants and let the street return between turns.
      this.f.background.gain.setTargetAtTime(
        shopper || cue.startsWith('line') ? 0.29 : campaign ? 0.4 : 0.52,
        now,
        0.046
      )
      this.take.play(cue)
      this.speaking = true
    }
    return true
  }
}
