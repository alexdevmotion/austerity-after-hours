import { nearestPass, passAt, passLength, type Nearest } from '../carpati/terrain.ts'
import { onApproach, passLane, passSpeed, stationGap, travelLane } from '../carpati/motoring/course.ts'
import type { Actor, Physics } from '../physics.ts'
import { clamp, distance, forward, type Point, type Pose } from '../world.ts'
import { avenuePursuit } from './capital-patrol.ts'
import { followPass, passObstacle } from './pass-drive.ts'
import { offCamera } from './visibility.ts'

/** Road units enter already rolling and looking down the carriageway.
 * Officers arrive on the shoulder, never on a cliff or in the reservoir. */
export function deployPass(space: Physics, a: Actor, index: number, p: Pose, camera: Pose) {
  const here = nearestPass(p.x, p.z)
  const preferred = Math.cos(here.yaw - camera.yaw) >= 0 ? 1 : -1
  const shoulder = Math.sign(here.right) || (index % 2 ? 1 : -1)
  const offset = a.motor ? 31 + (index >= 7 ? index - 7 : index - 2) * 12 : 16 + index * 3.3
  for (let i = 0; i < 42; i++) {
    const dir = i % 2 ? -preferred : preferred
    const s = here.s - dir * (offset + Math.floor(i / 2) * (a.motor ? 8.3 : 5.4))
    if (s < 9 || s > passLength - 9) continue
    const lane = a.motor ? travelLane : dir * shoulder * (i % 4 < 2 ? 6.43 : -6.43)
    const b = passLane(s, dir, lane)
    if (distance(b, p) < (a.motor ? 26 : 13) || !offCamera(camera, b, a.motor)) continue
    if (!space.fits(b, a.w + 0.32, a.d + (a.motor ? 14 : 0.52), b.yaw, a.round, 0, a)) continue
    a.reset(b)
    if (a.motor) {
      const v = forward(a.yaw, 8.35)
      a.body.setLinearVelocity({ x: v.x, y: v.z })
    }
    return
  }
  a.active = false
}

/** Search the two reachable directions of the last report. No reading
 * the suspect's live coordinates while behind a ridge or out of sight. */
export function searchPass(last: Pose, vx: number, vz: number, since: number, unit: Actor, slot: number) {
  const t = Math.min(0.57, since)
  const goal = { x: last.x + vx * t, z: last.z + vz * t, yaw: last.yaw }
  if (since < 3.1) return goal
  const here = nearestPass(goal.x, goal.z)
  const sweep = slot + Math.floor((since - 3.1) / 3.2)
  const dir = sweep % 2 ? 1 : -1
  return passLane(here.s + dir * (unit.motor ? 38 : 13), dir, unit.motor ? travelLane : 6.41)
}

type Pursuit = {
  target: Point
  bend?: { p: Nearest; dir: number; lane: number; gap: number; hold: boolean; roadside: boolean }
}

/** The ends share a junction with the capital. Navigate to that real
 * junction before changing over to the long-distance road controller. */
export function passPursuit(space: Physics, a: Actor, fix: Pose, slot: number): Pursuit | undefined {
  const here = onApproach(a),
    there = onApproach(fix)
  if (!here && !there) return
  const goal = nearestPass(fix.x, fix.z)
  if (!here) {
    const west = goal.s < passLength / 2
    const junction = passAt(west ? 0 : passLength)
    const entry = passLane(west ? 36 : passLength - 36, west ? 1 : -1, a.motor ? travelLane : 6.36)
    // Continue through the seam instead of turning back to the junction
    // for the last two metres on the city sheet.
    const approach = distance(a, junction) < 25 ? entry : avenuePursuit(space, a, junction, slot)
    return { target: approach ?? entry }
  }
  const p = nearestPass(a.x, a.z)
  const to = there ? goal.s : p.s < passLength / 2 ? 0 : passLength
  const dir = to > p.s ? 1 : -1
  const gap = Math.abs(to - p.s)
  if (!a.motor) {
    if (there && gap < 10) return { target: fix }
    const side = Math.sign(p.right) || Math.sign(goal.right) || dir
    return { target: passAt(p.s + dir * Math.min(gap, 7.5), side * 6.37) }
  }
  // Inspectors can continue into a lodge or trail. Keep cars outside
  // if the last sighting is off the road with no paved entrance.
  const hold = there && goal.distance > 9.4 && (stationGap(goal.s) > 35 || goal.distance > 23)
  // An officer approaching someone on the shoulder needs the same strip
  // of pavement all the way to the suspect. Pull up alongside the officer.
  const roadside = there && goal.right * dir > 4 && goal.distance < 8.5
  const lane =
    hold && gap < 24 && goal.right * dir > 0
      ? 4.3
      : roadside && gap < 22
        ? clamp(goal.right * dir - 3.28, travelLane, 4.45)
        : travelLane
  const target = passLane(p.s + dir * clamp(a.speed * 0.61 + 5, 7, 18), dir, lane)
  return { target, bend: { p, dir, lane, gap, hold, roadside } }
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
  const { p, dir, lane, hold, gap } = path.bend
  if (hold && gap < 3.6) {
    a.body.setAngularVelocity(0)
    a.seek(0, 0, 15, dt)
    return true
  }
  if (Math.cos(a.yaw - p.yaw) * dir < 0.3 || p.distance > 8.3) return false
  let limit = passSpeed(p.s, dir, searching ? Math.min(speed, 10.5) : speed, true)
  if (hold) limit = Math.min(limit, Math.sqrt(Math.max(0, gap - 3.6) * 11))
  const hit = passObstacle(space, a, p, dir, lane, player)
  if (hit) limit = Math.min(limit, hit.speed)
  followPass(a, p, dir, lane, limit, dt, true)
  return true
}

export function leavePassScene(space: Physics, a: Actor, dt: number) {
  const p = nearestPass(a.x, a.z)
  const dir = Math.cos(a.yaw - p.yaw) >= 0 ? 1 : -1
  const hit = passObstacle(space, a, p, dir, travelLane)
  followPass(a, p, dir, travelLane, Math.min(hit?.speed ?? 8.7, 8.7), dt)
}
