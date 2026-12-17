import { metroStops, platform } from '../metro-stops.ts'
import { parcels } from '../metro/lost.ts'
import { distance, type Point } from '../world.ts'
import type { Field } from './field.ts'
import type { MetroSound, MetroTrainSound } from './metro.ts'
import lines from './metro-lines.json' with { type: 'json' }
import cuts from './metro.json' with { type: 'json' }

type Line = keyof typeof lines
type Caption = (line: string, seconds: number) => void
const at = ['m2At0', 'm2At1', 'm2At2', 'm2At3'] as const
const next = ['m2Next0', 'm2Next1', 'm2Next2', 'm2Next3'] as const
const replies = [
  ['m2Owner0A', 'm2Owner0B'],
  ['m2Owner1A', 'm2Owner1B'],
  ['m2Owner2A', 'm2Owner2B'],
  ['m2Owner3A', 'm2Owner3B'],
] as const
const duration = (line: Line) => cuts[line][1] / cuts[line][2]
const warning = (train: MetroTrainSound) => (train.direction === 1 ? 'm2Close' : 'm2CloseB')
const warningIn = (train: MetroTrainSound) => (train.untilClose ?? Infinity) - duration(warning(train)) - 0.58

/** Use the transport's clock. A passenger may jump straight to the next
 * stop with Space, or step into or out of a train during an announcement. */
function call(station: number, train: MetroTrainSound): Line | undefined {
  const { untilClose, aboard, direction, doors } = train
  if (untilClose === undefined) {
    if (aboard && train.next !== undefined && Math.abs(train.speed) > 6) return next[train.next]
    return
  }
  if (aboard && untilClose > 14) return at[station]
  if (!metroStops[station + direction]) return
  if (doors > 0.93 && warningIn(train) <= 0 && untilClose > 0.94) return warning(train)
  if (!aboard && untilClose < 14.72 && untilClose > 10) return direction > 0 ? 'm2Pipera' : 'm2Imgb'
}

export class MetroPA {
  private spoken: Partial<Record<1 | -1, Line>> = {}
  private message?: { gain?: GainNode; end: number; track?: 1 | -1; warning: boolean }
  private reply?: { gain: GainNode; pair: readonly Line[]; part: number; due: number; station: number }
  private returned?: number
  private attention = 0

  private now = 0

  /** The same prompts run from simulation time when sound is switched off. */
  constructor(
    private caption: Caption,
    private audio?: { f: Field; room: AudioNode }
  ) {}

  get talking() {
    return !!(this.message || this.reply)
  }

  get atCounter() {
    return !!this.reply && !this.message
  }

  private clear() {
    if (!this.message) return
    if (this.audio) this.message.gain?.gain.setTargetAtTime(0, this.audio.f.ctx.currentTime, 0.014)
    this.caption('', 0)
    this.message = undefined
  }

  private leaveCounter() {
    if (this.audio) this.reply?.gain.gain.setTargetAtTime(0, this.audio.f.ctx.currentTime, 0.026)
    this.reply = undefined
  }

  pause() {
    this.clear()
    this.leaveCounter()
    this.returned = undefined
  }

  stop() {
    this.pause()
    this.spoken = {}
    this.attention = 0
  }

  private say(line: Line, pan: number, level: number, train?: MetroTrainSound) {
    this.clear()
    const start = this.now + 0.008
    const rate = train?.direction === -1 && line !== 'm2Imgb' ? 1.061 : 1
    const length = duration(line) / rate
    let gain: GainNode | undefined
    if (this.audio) {
      // Only the microphone switch and the open line precede the voice.
      // Keep captions on time even while the bank is still downloading.
      const { f, room } = this.audio
      gain = f.bus(room, 1)
      f.shot(line, start + 0.071, level, pan, rate, gain)
      f.shot('m2Relay', start, 0.12 * level, pan, 1.37, gain)
      f.burst(start + 0.016, 2060, 0.19, 0.084 * level, pan, gain)
      f.burst(start + length + 0.042, 1680, 0.106, 0.095 * level, pan, gain)
    }
    this.message = {
      gain,
      end: start + length + 0.19,
      track: train?.direction,
      warning: line.startsWith('m2Close'),
    }
    this.caption(lines[line], length + 0.19)
  }

  /** Receipts already carry the full text. Play a new owner's reply only
   * while at the booth and leave space at the full stop for a door call. */
  private counter(scene: MetroSound, near: boolean) {
    if (!this.audio) return
    const { f, room } = this.audio
    const now = this.now
    const receipt = (scene.returned ?? 0) & ~(this.returned ?? 15)
    this.returned = scene.returned
    if (!near || (this.reply && scene.station !== this.reply.station)) {
      this.leaveCounter()
      return
    }
    if (receipt) {
      const owner = Math.log2(receipt)
      const pair = replies[owner]
      if (
        !pair ||
        parcels[owner].to !== scene.station ||
        pair.map((id) => lines[id]).join(' ') !== parcels[owner].line
      )
        return
      this.leaveCounter()
      if (!this.message?.warning) this.clear()
      this.reply = { pair, gain: f.bus(room, 1), part: 0, due: now + 0.36, station: scene.station }
    }
    const reply = this.reply
    if (!reply || now < reply.due || this.message) return
    const clip = reply.pair[reply.part]
    if (!clip) return this.leaveCounter()
    if (
      scene.trains.some(
        (t) =>
          metroStops[scene.station + t.direction] &&
          (t.untilClose ?? 0) > 0.94 &&
          warningIn(t) < duration(clip) + 0.054
      )
    )
      return
    const length = f.shot(clip, now + 0.004, 0.77, -0.07, 1, reply.gain)
    if (!length) return this.leaveCounter()
    reply.part++
    reply.due = now + length + 0.112
  }

  update(scene: MetroSound, rider: MetroTrainSound | undefined, speaker: number, listener: Point, time = 0) {
    const now = this.audio?.f.ctx.currentTime ?? time
    this.now = now
    if (!this.attention) this.attention = now + 29
    if (this.message && (now > this.message.end || (rider && rider.direction !== this.message.track))) this.clear()
    this.counter(scene, !rider && distance(listener, platform.booth) < 6.8)

    for (const t of scene.trains) {
      // Space at the end of boarding can replace this train in a single
      // frame. Don't let its warning follow the next train into the hall.
      if (
        this.message?.warning &&
        this.message.track === t.direction &&
        (t.untilClose === undefined || warningIn(t) > 0)
      ) {
        this.clear()
        delete this.spoken[t.direction]
      }
      const line = call(scene.station, t)
      if (!line) {
        if (t.untilClose === undefined && t.doors <= 0) delete this.spoken[t.direction]
        continue
      }
      if (this.spoken[t.direction] === line || (rider && !t.aboard)) continue
      if (this.talking && !line.startsWith('m2Close') && !t.aboard) continue
      // A stopped train on the other track is heard through the doors,
      // but never competes with the driver's report inside this coach.
      const platform = line === 'm2Pipera' || line === 'm2Imgb'
      const pan = platform ? speaker : t.aboard ? 0.055 : (t.pan ?? 0) * 0.58
      const gain = t.aboard ? 0.69 : platform ? 0.476 : 0.42
      this.say(line, pan, gain, t)
      this.spoken[t.direction] = line
    }
    if (
      !rider &&
      !this.talking &&
      now >= this.attention &&
      scene.trains.every((t) => t.untilClose === undefined)
    ) {
      this.say('m2Line', speaker, 0.46)
      this.attention = now + 92
    }
  }
}
