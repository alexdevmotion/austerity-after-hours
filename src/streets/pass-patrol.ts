import type { Course } from '../carpati/motoring/course.ts'
import type { Nearest } from '../carpati/terrain.ts'
import type { Actor, Physics } from '../physics.ts'
import { clamp, distance, forward, type Point, type Pose } from '../world.ts'
import { runDown } from './arrival.ts'
import { avenuePursuit } from './capital-patrol.ts'
import { followPass, passObstacle } from './pass-drive.ts'
import { courseAt } from './courses.ts'
import { offCamera } from './visibility.ts'

const rollIn = 8.35
/** Road units enter already rolling and looking down the carriageway.
 * Officers arrive on the shoulder, never on a cliff or in the reservoir. */
export function deployPass(road: Course, space: Physics, a: Actor, index: number, p: Pose, camera: Pose) {
  const { travel, walking } = road.lanes
  const here = road.chain.nearest(p.x, p.z)
  const preferred = Math.cos(here.yaw - camera.yaw) >= 0 ? 1 : -1
  const shoulder = Math.sign(here.right) || (index % 2 ? 1 : -1)
  const offset = a.motor ? 31 + (index >= 7 ? index - 7 : index - 2) * 12 : 16 + index * 3.3
  for (let i = 0; i < 42; i++) {
    const dir = i % 2 ? -preferred : preferred
    const s = here.s - dir * (offset + Math.floor(i / 2) * (a.motor ? 8.3 : 5.4))
    if (s < 9 || s > road.chain.length - 9) continue
    const lane = a.motor ? travel : dir * shoulder * (i % 4 < 2 ? walking : -walking)
    const b = road.lane(s, dir, lane)
    if (distance(b, p) < (a.motor ? 26 : 13) || !offCamera(camera, b, a.motor)) continue
    if (!space.fits(b, a.w + 0.32, a.d + (a.motor ? 14 : 0.52), b.yaw, a.round, 0, a)) continue
    if (a.motor && runDown(space, a, b, rollIn)) continue
    a.reset(b)
    if (a.motor) {
      const v = forward(a.yaw, rollIn)
      a.body.setLinearVelocity({ x: v.x, y: v.z })
    }
    return
  }
  a.active = false
}

/** Search the two reachable directions of the last report. No reading
 * the suspect's live coordinates while behind a ridge or out of sight. */
export function searchPass(
  road: Course,
  last: Pose,
  vx: number,
  vz: number,
  since: number,
  unit: Actor,
  slot: number
) {
  const t = Math.min(0.57, since)
  const goal = { x: last.x + vx * t, z: last.z + vz * t, yaw: last.yaw }
  if (since < 3.1) return goal
  const here = road.chain.nearest(goal.x, goal.z)
  const sweep = slot + Math.floor((since - 3.1) / 3.2)
  const dir = sweep % 2 ? 1 : -1
  return road.lane(here.s + dir * (unit.motor ? 38 : 13), dir, unit.motor ? road.lanes.travel : road.lanes.walking)
}

type Pursuit = {
  road: Course
  target: Point
  bend?: { p: Nearest; dir: number; lane: number; gap: number; hold: boolean; roadside: boolean }
}

/** The ends share a junction with the capital. Navigate to that real
 * junction before changing over to the long-distance road controller. */
export function passPursuit(space: Physics, a: Actor, fix: Pose, slot: number): Pursuit | undefined {
  const here = courseAt(a),
    there = courseAt(fix)
  // Between the two mountains, first drive down to the city.
  const road = here ?? there
  if (!road) return
  const { chain, lanes } = road
  const goal = chain.nearest(fix.x, fix.z)
  if (!here) {
    const west = goal.s < chain.length / 2
    const junction = chain.at(west ? 0 : chain.length)
    const entry = road.lane(west ? 36 : chain.length - 36, west ? 1 : -1, a.motor ? lanes.travel : lanes.walking)
    // Continue through the seam instead of turning back to the junction
    // for the last two metres on the city sheet.
    const approach = distance(a, junction) < 25 ? entry : avenuePursuit(space, a, junction, slot)
    return { road, target: approach ?? entry }
  }
  const p = chain.nearest(a.x, a.z)
  const same = here === there
  const to = same ? goal.s : p.s < chain.length / 2 ? 0 : chain.length
  const dir = to > p.s ? 1 : -1
  const gap = Math.abs(to - p.s)
  if (!a.motor) {
    if (same && gap < 10) return { road, target: fix }
    const side = Math.sign(p.right) || Math.sign(goal.right) || dir
    return { road, target: chain.at(p.s + dir * Math.min(gap, 7.5), side * lanes.walking) }
  }
  // Inspectors can continue into a lodge or trail. Keep cars outside
  // if the last sighting is off the road with no paved entrance.
  const hold = same && goal.distance > 9.4 && (road.gap(goal.s) > 35 || goal.distance > 23)
  // An officer approaching someone on the shoulder needs the same strip
  // of pavement all the way to the suspect. Pull up alongside the officer.
  const roadside = same && goal.right * dir > 4 && goal.distance < 8.5
  const lane =
    hold && gap < 24 && goal.right * dir > 0
      ? 4.3
      : roadside && gap < 22
        ? clamp(goal.right * dir - 3.28, lanes.travel, 4.45)
        : lanes.travel
  const target = road.lane(p.s + dir * clamp(a.speed * 0.61 + 5, 7, 18), dir, lane)
  return { road, target, bend: { p, dir, lane, gap, hold, roadside } }
}

export function followPatrol(
  space: Physics,
  a: Actor,
  path: Pursuit,
  player: Actor,
  speed: number,
  dt: number,
  searching: boolean
) {
  if (!path.bend) return false
  const { p, dir, lane, hold, gap } = path.bend,
    { road } = path
  if (hold && gap < 3.6) {
    a.body.setAngularVelocity(0)
    a.seek(0, 0, 15, dt)
    return true
  }
  if (Math.cos(a.yaw - p.yaw) * dir < 0.3 || p.distance > 8.3) return false
  let limit = road.speed(p.s, dir, searching ? Math.min(speed, 10.5) : speed, true)
  if (hold) limit = Math.min(limit, Math.sqrt(Math.max(0, gap - 3.6) * 11))
  const hit = passObstacle(space, a, p, dir, lane, player, road)
  if (hit) limit = Math.min(limit, hit.speed)
  followPass(a, p, dir, lane, limit, dt, true, road)
  return true
}

export function leavePassScene(road: Course, space: Physics, a: Actor, dt: number) {
  const { travel } = road.lanes
  const p = road.chain.nearest(a.x, a.z)
  const dir = Math.cos(a.yaw - p.yaw) >= 0 ? 1 : -1
  const hit = passObstacle(space, a, p, dir, travel, undefined, road)
  followPass(a, p, dir, travel, Math.min(hit?.speed ?? 8.7, 8.7), dt, false, road)
}
