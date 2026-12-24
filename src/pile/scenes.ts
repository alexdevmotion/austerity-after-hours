import type { DishId } from './goods.ts'
import type { Guest, GuestId } from './guests.ts'
import type { Line } from './leads.ts'

export const dishSeconds = 4.6
/** Parts of the evening, in seconds from the first knock at the door. */
export const revelionBeats = {
  arrive: [0, 14],
  table: [14, 46],
  dark: [46, 52],
  candles: [52, 62],
  toast: [62, 72],
  balcony: [72, 82],
  photo: [82, 88],
  quiet: [88, 96],
} as const
export const revelionSeconds = revelionBeats.quiet[1]
export const midnight = 66
export const shutterAt = 85
const doorbell = 1.4

export type Beat = 'down' | 'look' | keyof typeof revelionBeats
export type Caption = { from: number; to: number; by: string; line: Line; who?: GuestId }

/** A directed moment at the table. The simulation owns the clock and the
 * words. The renderer reads it and owns the picture. */
export class Scene {
  time = 0
  shutter = false
  /** Seconds the renderer has been asked for a photograph. */
  waited = 0
  captured = false
  constructor(
    readonly kind: 'dish' | 'revelion',
    readonly captions: readonly Caption[],
    readonly guests: readonly Guest[],
    readonly dish?: DishId,
    readonly from?: string,
    readonly left?: number
  ) {}
  get duration() {
    return this.kind === 'dish' ? dishSeconds : revelionSeconds
  }
  get over() {
    return this.time >= this.duration
  }
  get beat(): Beat {
    if (this.kind === 'dish') return this.time < 1.6 ? 'down' : 'look'
    let last: Beat = 'arrive'
    for (const id in revelionBeats) {
      const beat = id as keyof typeof revelionBeats
      if (this.time >= revelionBeats[beat][0]) last = beat
    }
    return last
  }
  /** Seconds since the current beat began. */
  get since() {
    const beat = this.beat
    if (beat === 'down') return this.time
    if (beat === 'look') return this.time - 1.6
    return this.time - revelionBeats[beat][0]
  }
  get said() {
    return this.captions.find((c) => this.time >= c.from && this.time < c.to)
  }
}
/** From 0 at the front door to 1 in the chair. */
export function guestIn(scene: Scene, i: number) {
  return Math.max(0, Math.min(1, (scene.time - 0.4 - i * doorbell) / 2.2))
}
export const knocks = (scene: Scene, before: number) =>
  scene.guests.some((_, i) => {
    const t = 0.4 + i * doorbell
    return before < t && scene.time >= t
  })
