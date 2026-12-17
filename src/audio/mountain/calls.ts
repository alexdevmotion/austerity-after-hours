import type { Panou } from '../../carpati/panou.ts'
import { paceNote, type PaceNote, type RallyPosition } from '../../carpati/notes.ts'
import { crossing, saddles } from '../../render/carpati/cabins/line.ts'
import cuts from './pass.json' with { type: 'json' }
import { calls } from './lines.ts'

export type Ride = { t: number; ascending: boolean; view: number; look?: number }
export type MountainSound = {
  ride?: Ride | null
  rally?: RallyPosition | null
  game?: Panou
  grade?: number
  gear?: number
}

const counts = ['go', 'passOne', 'passTwo', 'passThree'] as const
export type Intercom = PaceNote['voice'] | (typeof counts)[number]

/** The co-driver turns a page only once. Braking hard, reversing a few
 * metres or momentarily losing a frame cannot repeat a call. */
export class CoDriver {
  private start?: number
  private count = 4
  private seconds = 0
  private at = -1
  update(rally: RallyPosition | null | undefined, speed: number): Intercom | undefined {
    if (!rally) {
      this.start = undefined
      return
    }
    const { start, seconds, countdown } = rally
    const n = countdown <= 0 ? 0 : Math.ceil(countdown - 0.02)
    if (start !== this.start || seconds < this.seconds || n > this.count + 1) {
      this.start = start
      this.count = countdown > 0 ? 4 : 0
      this.at = -1
    }
    this.seconds = seconds
    if (n < this.count) {
      this.count = n
      // Never squeeze a missed count in ahead of the live one.
      if (n === 0 || countdown > n - 0.33) return counts[n]
    }
    const note = paceNote(rally, speed)
    if (!note || note.at <= this.at) return
    this.at = note.at
    return note.voice
  }
}

export const rideDuration = 46
const towers = saddles.slice(1, -1).map((q) => q.t)

/** Distances on the moving cable. The passing cabin meets the listener
 * halfway. Reversing the service changes the order of the four towers. */
export function crossedSaddle(from: number, to: number) {
  return towers.find((t) => (from < t && to >= t) || (from > t && to <= t))
}

export function crossingAt(ride: Ride) {
  const u = crossing(ride.t)
  return ride.ascending ? u : 1 - u
}

type Announcement = 'passUp' | 'passDown' | 'passTop' | 'passBottom'
export function stationCall(ride?: Ride | null) {
  if (!ride) return
  const secs = ride.t * rideDuration
  const boarding = secs < 20
  const clip: Announcement = boarding
    ? ride.ascending
      ? 'passUp'
      : 'passDown'
    : ride.ascending
      ? 'passTop'
      : 'passBottom'
  const offset = secs - (boarding ? 0.33 : 40.03)
  const seconds = cuts[clip][1] / cuts[clip][2] - offset
  if (offset >= 0 && seconds > 0) return { clip, offset, seconds, text: calls[clip] }
}

/** The station clock drives captions even with sound switched off or
 * while the small alpine recording bank is still being decoded. */
export class StationStrip {
  private last?: Announcement
  constructor(private show: (text: string, seconds: number) => void) {}
  update(ride?: Ride | null) {
    const live = stationCall(ride)
    if (live?.clip === this.last) return
    this.last = live?.clip
    this.show(live?.text ?? '', live?.seconds ?? 0)
  }
}
