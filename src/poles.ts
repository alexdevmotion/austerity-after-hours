import type { Actor, Impact } from './physics.ts'
import { lamps } from './obstacles.ts'
import type { Broken } from './scenery.ts'

export interface FallenPole {
  base: Actor
  at: number
  dx: number
  dz: number
  duration: number
  travel: number
  lateral: number
}

/** Once snapped the mast is low enough to roll over. Keep the fixture for
 * in-place restarts, but remove it from contacts, raycasts and spawn checks. */
export class PoleField {
  readonly fallen = new Map<number, FallenPole>()
  revision = 0

  reset() {
    for (const pole of this.fallen.values()) pole.base.active = true
    this.fallen.clear()
    this.revision++
  }

  hit({ a, b, broken }: Impact, time: number) {
    return broken ? this.snap(a.lamp === undefined ? b : a, broken, time) : false
  }

  snap(base: Actor, fall: Broken, time: number) {
    if (base.lamp === undefined || !lamps[base.lamp] || this.fallen.has(base.lamp)) return false
    const { dx, dz, duration } = fall
    const lateral = fall.side
    const travel = fall.slide
    this.fallen.set(base.lamp, { base, at: time, dx, dz, duration, lateral, travel })
    this.revision++
    return true
  }
}

/** Rotation from upright. Angular acceleration increases under gravity,
 * followed by a short diminishing bounce as the head hits the street. */
export function lean(elapsed: number, duration: number) {
  const t = Math.max(0, elapsed / duration)
  if (t <= 1) return (Math.PI / 2) * t * (0.32 + t * 0.68)
  const rest = elapsed - duration
  if (rest > 0.7) return Math.PI / 2
  return Math.PI / 2 - Math.abs(Math.sin(rest * 16)) * 0.098 * Math.exp(-rest * 7.6)
}
