import { inPass } from '../../carpati.ts'
import { terraceParking } from '../motoring.ts'
import {
  arch,
  elevation,
  nearestPass,
  passAt,
  passLength,
  terraces,
  tunnel,
  type Nearest,
  type PassPlace,
} from '../terrain.ts'
import type { Chain } from '../terrain/chain.ts'
import { angle, clamp, distance, type Point, type Pose } from '../../world.ts'

type Stretch = { readonly start: number; readonly end: number }
type Walk = { s: number; side: number; pair: boolean }
type Survey = {
  chain: Chain
  /** The road and the first spans on the city sheet, short of the junction. */
  approach(p: Point): boolean
  /** Metres right of the centreline for a driver heading up the stations. */
  lanes: { travel: number; passing: number; giving: number; walking: number }
  /** Wide enough for two lorries to meet in a hairpin. */
  lorries: boolean
  /** Nobody overtakes here. */
  narrow: readonly Stretch[]
  turnouts: readonly { s: number; bays: readonly (Pose | undefined)[] }[]
  walks: readonly Walk[]
  /** Speed limit for ordinary drivers, in m/s, where the road asks for one. */
  limit(s: number): number
}

/** One mountain highway for traffic, patrols and anyone else who follows
 * its lanes. Every distance runs along the surveyed centreline. */
export type Course = Survey & {
  lane(s: number, direction: number, lane?: number): Pose & { y: number; s: number }
  radius(s: number): number
  speed(s: number, dir: number, pace: number, patrol?: boolean): number
  /** Metres along the road to the nearest turnout. */
  gap(s: number): number
  visible(a: Point, b: Point): boolean
}

export function course(survey: Survey): Course {
  const { chain, lanes, turnouts } = survey
  function lane(s: number, direction: number, lane = lanes.travel) {
    const pose = chain.at(s, direction * lane)
    if (direction < 0) pose.yaw = angle(pose.yaw + Math.PI)
    return pose
  }
  function gap(s: number) {
    let nearest = Infinity
    for (const stop of turnouts) nearest = Math.min(nearest, Math.abs(stop.s - s))
    return nearest
  }

  /** Limit corner acceleration using the turn ahead. Sample the centreline
   * once per four metres, independent of how fast the car traverses it. */
  const cells = new Float32Array(Math.ceil(chain.length / 4) + 1)
  function radius(s: number) {
    const i = clamp(Math.round(s / 4), 0, cells.length - 1)
    if (!cells[i]) {
      const a = chain.at(i * 4 - 6),
        b = chain.at(i * 4 + 6)
      cells[i] = Math.min(10000, (b.s - a.s) / Math.max(0.0001, Math.abs(angle(b.yaw - a.yaw))))
    }
    return cells[i]
  }

  function speed(s: number, dir: number, pace: number, patrol = false) {
    const force = patrol ? 7.5 : 3.8
    const decel = patrol ? 6.2 : 3.4
    let limit = pace * pace
    // A fast cruiser needs to read further up the climb than a loaded van.
    for (let d = 0; d * 2 * decel < limit; d += 8) {
      const at = s + dir * d
      let target = force * Math.max(10, radius(at) - lanes.travel)
      if (!patrol) {
        target = Math.min(target, survey.limit(at) ** 2)
        if (gap(at) < 46 || at < 55 || at > chain.length - 55) target = Math.min(target, 9.4 ** 2)
      }
      limit = Math.min(limit, target + 2 * decel * Math.max(0, d - 4))
    }
    return Math.sqrt(limit)
  }

  /** The contact solver runs in road-relative coordinates. A ridge or a
   * hairpin can obstruct the patrol's view even without a wall fixture. */
  function visible(a: Point, b: Point) {
    const from = chain.nearest(a.x, a.z),
      to = chain.nearest(b.x, b.z)
    const span = distance(a, b)
    if (Math.abs(to.s - from.s) > span * 1.35 + 18) return false
    if (span < 12) return true
    const y0 = elevation(a.x, a.z),
      y1 = elevation(b.x, b.z)
    const n = Math.ceil(span / 7)
    for (let i = 1; i < n; i++) {
      const t = i / n
      const x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t
      if (elevation(x, z) > y0 + (y1 - y0) * t + 1.15) return false
    }
    return true
  }
  return { ...survey, lane, radius, speed, gap, visible }
}

export const travelLane = 2.4
export function onApproach(p: Point) {
  return inPass(p) || (p.x < -420 && p.z < -420 && Math.abs(Math.min(p.x, p.z) + 984) < 11)
}
const turnouts = (Object.keys(terraces) as PassPlace[]).map((id) => {
  const b = terraceParking(id)
  return { s: terraces[id].s, bays: [b[4], b[9]] }
})

// Keep pairs on separate tracks, never in the tunnel or on the dam crest.
// Use stable destinations, so walkers seen while climbing can be met again.
const walks: Walk[] = turnouts.flatMap(({ s }, i) => [
  { s: s - 11, side: i % 2 ? 1 : -1, pair: true },
  // The north end of the gate turnout is a motor coach lay-by.
  { s: s + (i ? 24 : -37), side: i % 2 ? -1 : 1, pair: i % 2 === 0 },
])
for (let i = 1; i < 23; i++) {
  const s = i * 462 + 175
  if (
    turnouts.some((t) => Math.abs(t.s - s) < 189) ||
    [arch, tunnel].some((t) => s > t.start - 74 && s < t.end + 74)
  )
    continue
  walks.push({ s, side: i % 2 ? 1 : -1, pair: i % 3 === 0 })
}

/** DN7C over the Făgăraș. */
export const passCourse = course({
  chain: { length: passLength, at: passAt, nearest: nearestPass },
  approach: onApproach,
  lanes: { travel: travelLane, passing: -1.32, giving: 4.79, walking: 6.36 },
  lorries: true,
  narrow: [tunnel, arch],
  turnouts,
  walks,
  limit: (s) =>
    s > tunnel.start - 14 && s < tunnel.end + 14 ? 13.4 : s > arch.start - 8 && s < arch.end + 8 ? 14.8 : Infinity,
})
export const passLane = passCourse.lane
export const passSpeed = passCourse.speed
export const passVisible = passCourse.visible
export const stationGap = passCourse.gap
export const curveRadius = passCourse.radius
export type { Nearest }
