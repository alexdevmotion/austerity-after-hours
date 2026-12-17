import { inPass } from '../../carpati.ts'
import { arch, elevation, nearestPass, passAt, passLength, terraces, tunnel } from '../terrain.ts'
import { angle, clamp, distance, type Point } from '../../world.ts'

export const travelLane = 2.4
/** Include the first spans on the old city sheet, short of the junction. */
export function onApproach(p: Point) {
  return inPass(p) || (p.x < -420 && p.z < -420 && Math.abs(Math.min(p.x, p.z) + 984) < 11)
}
const turnouts = Object.values(terraces)
export function passLane(s: number, direction: number, lane = travelLane) {
  const pose = passAt(s, direction * lane)
  if (direction < 0) pose.yaw = angle(pose.yaw + Math.PI)
  return pose
}

export function stationGap(s: number) {
  let nearest = Infinity
  for (const stop of turnouts) nearest = Math.min(nearest, Math.abs(stop.s - s))
  return nearest
}

/** Limit corner acceleration using the turn ahead. Sample the centreline
 * once per four metres, independent of how fast the car traverses it. */
const cells = new Float32Array(Math.ceil(passLength / 4) + 1)
export function curveRadius(s: number) {
  const i = clamp(Math.round(s / 4), 0, cells.length - 1)
  if (!cells[i]) {
    const a = passAt(i * 4 - 6),
      b = passAt(i * 4 + 6)
    cells[i] = Math.min(10000, (b.s - a.s) / Math.max(0.0001, Math.abs(angle(b.yaw - a.yaw))))
  }
  return cells[i]
}

export function passSpeed(s: number, dir: number, pace: number, patrol = false) {
  const force = patrol ? 7.5 : 3.8
  const decel = patrol ? 6.2 : 3.4
  let limit = pace * pace
  // A fast cruiser needs to read further up the climb than a loaded van.
  for (let d = 0; d * 2 * decel < limit; d += 8) {
    const at = s + dir * d
    const radius = Math.max(10, curveRadius(at) - travelLane)
    let target = force * radius
    if (!patrol) {
      if (at > tunnel.start - 14 && at < tunnel.end + 14) target = Math.min(target, 13.4 ** 2)
      if (at > arch.start - 8 && at < arch.end + 8) target = Math.min(target, 14.8 ** 2)
      if (stationGap(at) < 46 || at < 55 || at > passLength - 55) target = Math.min(target, 9.4 ** 2)
    }
    limit = Math.min(limit, target + 2 * decel * Math.max(0, d - 4))
  }
  return Math.sqrt(limit)
}

/** The contact solver runs in road-relative coordinates. A ridge or a
 * hairpin can obstruct the patrol's view even without a wall fixture. */
export function passVisible(a: Point, b: Point) {
  const from = nearestPass(a.x, a.z),
    to = nearestPass(b.x, b.z)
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
