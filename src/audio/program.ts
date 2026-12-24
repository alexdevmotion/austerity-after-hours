import type { Clip, Field } from './field.ts'

import { songs } from '../life/wireless.ts'

export type Speaker = { level: number; pan: number }

/** Keep one head position for a long take across pause, mute and changes
 * of receiver. The source is retired while silent, including its tail. */
export class Take {
  private position = 0
  private active?: { zero: number; end: number; source: AudioBufferSourceNode; gain: AudioParam }

  constructor(
    private f: Field,
    private output: AudioNode,
    private attack = 0.028
  ) {}

  get elapsed() {
    return this.active ? this.f.ctx.currentTime - this.active.zero : this.position
  }

  get ended() {
    return !!this.active && this.f.ctx.currentTime >= this.active.end
  }

  play(clip: Clip, offset = this.position) {
    if (this.active) return
    const f = this.f
    const at = f.ctx.currentTime + 0.008
    const bus = f.bus(this.output, 0)
    const sources: AudioBufferSourceNode[] = []
    const length = f.shot(clip, at, 1, 0, 1, bus, Infinity, sources, offset)
    if (!length) return
    bus.gain.setTargetAtTime(1, at, this.attack)
    this.active = { zero: at - offset, end: at + length, source: sources[0], gain: bus.gain }
  }

  stop(rewind = false) {
    const now = this.f.ctx.currentTime
    this.position = rewind ? 0 : Math.max(0, this.elapsed)
    if (!this.active) return
    this.active.gain.setTargetAtTime(0, now, 0.018)
    this.active.source.stop(now + 0.14)
    this.active = undefined
  }
}

/** A single mono broadcast reaches the dashboard directly and small shop
 * sets through a narrow loudspeaker. Walking from one to the other never
 * starts the song over or doubles its level. */
export class RadioPlan {
  private index = 0
  private announced = false
  private dashboard: GainNode
  private box: GainNode
  private train: GainNode
  private onboard = 0
  private pan: StereoPannerNode
  private music: Take
  private opening: Take
  private tuned = false

  constructor(private f: Field) {
    this.dashboard = f.bus(f.music, 0)
    const feed = f.bus(this.dashboard, 1)
    this.pan = f.ctx.createStereoPanner()
    this.pan.connect(f.music)
    this.box = f.bus(this.pan, 0)
    const low = f.ctx.createBiquadFilter()
    low.frequency.value = 3120
    low.Q.value = -2
    low.connect(this.box)
    // The handheld set follows the player downstairs. Keep the same
    // loudspeaker and playhead while the street and dashboard are muted.
    this.train = f.bus(f.fader('music', f.game), 0)
    low.connect(this.train)
    const high = f.ctx.createBiquadFilter()
    high.type = 'highpass'
    high.frequency.value = 390
    high.connect(low)
    feed.connect(high)
    this.music = new Take(f, feed)
    this.opening = new Take(f, f.bus(f.music, 0.44))
  }

  get title() {
    return songs[this.index].title
  }

  next() {
    this.music.stop(true)
    this.index = (this.index + 1) % songs.length
    if (songs[this.index].music === 'tricolor' && !this.f.tricolorReady) this.index = 0
    this.announced = false
    return this.title
  }

  pause() {
    this.tuned = false
    if (this.music.ended) this.next()
    else this.music.stop()
    this.opening.stop()
  }

  update(
    receiver: 'dashboard' | 'portable' | 'underground' | undefined,
    speaker?: Speaker,
    openingTime?: number,
    pa = false
  ) {
    if (!this.f.radioReady) return
    const now = this.f.ctx.currentTime
    const onboard = receiver === 'underground' ? (pa ? 0.068 : 0.44) : 0
    if (onboard !== this.onboard) {
      this.train.gain.setTargetAtTime(onboard, now, pa ? 0.038 : 0.085)
      this.onboard = onboard
    }
    if (openingTime !== undefined) this.opening.play('rooftops', openingTime)
    else this.opening.stop(true)
    this.tuned = !!receiver
    if (this.music.ended) this.next()
    if (!receiver && !speaker?.level) {
      this.music.stop()
      return
    }
    // The handheld set has a small cone but still lets a little bass
    // through. All outputs use the same head and a single source.
    const pocket = receiver === 'portable'
    const direct = pocket ? 0.17 : receiver === 'dashboard' ? 0.49 : 0
    const box = pocket ? 0.41 : receiver ? 0 : (speaker?.level ?? 0)
    this.dashboard.gain.setTargetAtTime(direct, now, 0.083)
    this.box.gain.setTargetAtTime(box, now, 0.105)
    this.pan.pan.setTargetAtTime(pocket ? -0.16 : (speaker?.pan ?? 0), now, 0.064)
    this.music.play(songs[this.index].music)
  }

  /** Don't talk over an earlier address, nor introduce a song halfway through. */
  link() {
    const t = this.music.elapsed
    // The mixer schedules the intro just after the downbeat. Waiting for
    // another frame here would lose it during the first shader compilation.
    // Leave room for the choir to enter after the four-bar overture.
    const deadline = songs[this.index].music === 'anthem' ? 1.5 : 3.6
    if (!this.tuned || t > deadline || this.announced) return
    this.announced = true
    return songs[this.index].link
  }

  /** Sung words are part of the recording. Anchor their subtitles to its
   * playhead so returning from a pause or the map picks up the right line. */
  verse() {
    if (!this.tuned || songs[this.index].music !== 'anthem') return
    const duration = (16 * 60) / 124
    const t = this.music.elapsed
    const couplet = Math.floor(t / duration)
    const seconds = (couplet + 1) * duration - t
    if (couplet < 1 || couplet > 3 || seconds < 0.32) return
    const text =
      couplet === 1
        ? 'Hai, tovarăși, la uzină! Zi de zi muncim cu spor.'
        : 'Când se stinge iar lumina, planul crește-n difuzor!'
    return { text, seconds }
  }
}
