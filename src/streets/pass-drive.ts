import { climbingPower, uphillPull } from '../carpati/motoring/drive.ts'
import { passCourse, type Course } from '../carpati/motoring/course.ts'
import type { Nearest } from '../carpati/terrain.ts'
import { vehicleFor } from '../fleet.ts'
import type { Actor, Physics } from '../physics.ts'
import { angle, clamp, forward } from '../world.ts'
import { crossingSpeed } from './orbital.ts'
import { rightOfWay } from './priority.ts'
import type { StreetCar } from './traffic.ts'

/** Steer the chassis, never the pose. Use a short tangent chord for the
 * front axle and allow lateral acceleration and braking in the same frame. */
export function followPass(
  a: Actor,
  p: Nearest,
  dir: number,
  lane: number,
  speed: number,
  dt: number,
  patrol = false,
  road = passCourse
) {
  const vehicle = vehicleFor(a),
    heavy = vehicle.heavy
  const span = clamp(3.2 + a.speed * 0.49, 4.2, 13.8)
  const target = road.lane(p.s + dir * span, dir, lane)
  const delta = angle(Math.atan2(a.x - target.x, a.z - target.z) - a.yaw)
  const err = Math.abs(delta)
  if (err > 0.62) speed = Math.min(speed, 5.1)
  if (!a.hp || a.stunned) speed = 0
  const downhill = (p.y - target.y) / span
  let accel = (patrol ? 8.6 : heavy ? 3.5 : 5.2) + clamp(downhill * 9.81, -2.5, 2.5)
  // Traffic labours up the same hills as the player. A tuned patrol engine
  // keeps a chase alive, but no longer flies up the switchbacks.
  if (downhill < 0) {
    const power = vehicle.torque * (patrol ? 1.5 : 1.15) * climbingPower(vehicle, a.speed, -downhill)
    accel = Math.min(accel, Math.max(a.speed < 3 ? 1 : -9, power - uphillPull(-downhill) - 0.79))
  }
  const v = forward(
    a.yaw,
    clamp(speed, Math.max(0, a.longitudinal - (patrol ? 15 : 11.2) * dt), Math.max(0, a.longitudinal + accel * dt))
  )
  const rate = clamp((-2 * Math.sin(clamp(delta, -1.57, 1.57)) * a.speed) / span, -1.44, 1.44)
  a.body.setAngularVelocity(rate)
  a.seek(v.x, v.z, patrol ? 19 : 14, dt)
  return clamp(-delta * 2.7, -1, 1)
}

/** Sweep short chords of the intended lane, so a curve does not hide a
 * stopped car behind the first bend or turn a guardrail into a traffic jam. */
export function passObstacle(
  space: Physics,
  a: Actor,
  p: Nearest,
  dir: number,
  lane: number,
  ignore?: Actor,
  road = passCourse
) {
  const d = a.d / 2 + Math.max(13, 5 + a.speed * 0.34 + a.speed ** 2 / 13)
  let x = a.x,
    z = a.z,
    from = 0
  const here = dir * p.right
  const filter = (o: Actor) => o === a || o === ignore || o.prop
  while (from < d) {
    const at = Math.min(d, from + 6)
    const b = road.lane(p.s + dir * at, dir, here + (lane - here) * Math.min(1, at / 10))
    const hit = space.trace({ x, z, y: 0.59 }, { x: b.x, z: b.z, y: 0.59 }, 0, filter, a.w / 2 + 0.16)
    if (hit.actor) {
      const other = hit.actor
      const gap = from + (at - from) * hit.t - a.d / 2
      const follow = other.motor ? Math.max(0, other.longitudinal * Math.cos(b.yaw - other.yaw)) : 0
      // Leave space to steer out from behind a parked car once an
      // oncoming queue clears. A bumper-to-bumper stop traps both lanes.
      const parked = other.motor && other.speed < 0.24 && (other.claimed || other.disabled)
      const stop = parked ? 7.1 : other.person ? 2.16 : 1.65 + Math.min(3, a.speed * 0.25)
      return { actor: other, gap, speed: Math.sqrt(Math.max(0, follow ** 2 * 0.96 + (gap - stop) * 12.5)) }
    }
    from = at
    x = b.x
    z = b.z
  }
}

/** Pull onto the paved verge only with a clear escape path. In particular
 * don't make walkers give up the shoulder for a police siren. */
function roomToMerge(
  road: Course,
  space: Physics,
  a: Actor,
  p: Nearest,
  dir: number,
  lane: number,
  length: number
) {
  const start = p.right * dir
  for (let d = 0; d <= length; d += 3) {
    const b = road.lane(p.s + d * dir, dir, start + (lane - start) * Math.min(1, d / 10))
    if (!space.fits(b, a.w + 0.6, a.d + 3, b.yaw, false, 0, a)) return false
  }
  return true
}

/** A second siren can be in the first one's slipstream. Wait for the
 * complete column to clear, including the rear of a passing vehicle. */
function clearToReturn(road: Course, space: Physics, a: Actor, p: Nearest, dir: number) {
  let clear = true
  space.each(a.x - 48, a.z - 48, a.x + 48, a.z + 48, (b) => {
    if (b === a || !b.motor) return true
    const other = road.chain.nearest(b.x, b.z)
    if (Math.abs(other.right * dir - road.lanes.travel) > (a.w + b.w) * 0.5 + 0.35) return true
    const gap = (other.s - p.s) * dir
    const headway = (a.d + b.d) * 0.5 + 3.1
    const closing = Math.max(0, b.longitudinal * Math.cos(b.yaw - a.yaw) - a.speed)
    if (gap > headway || gap < -headway - 1.6 * closing) return true
    clear = false
    return false
  })
  return clear
}

function canPass(road: Course, space: Physics, a: Actor, p: Nearest, dir: number) {
  const end = road.lane(p.s + dir * 56, dir)
  if (road.narrow.some((section) => Math.min(p.s, end.s) < section.end && Math.max(p.s, end.s) > section.start))
    return false
  if (Math.abs(angle(end.yaw - a.yaw)) > 0.48 || !road.visible(a, end)) return false
  if (!roomToMerge(road, space, a, p, dir, road.lanes.passing, 58)) return false
  // An empty patch of road at the obstruction is insufficient. A car
  // approaching from further up the pass will reach the same gap first.
  let clear = true
  space.each(a.x - 132, a.z - 132, a.x + 132, a.z + 132, (o) => {
    if (o === a || !o.motor || Math.cos(a.yaw - o.yaw) > -0.2) return true
    const q = road.chain.nearest(o.x, o.z)
    const gap = (q.s - p.s) * dir
    if (gap <= 0 || gap > 132 || q.distance > 5.8) return true
    clear = false
    return false
  })
  return clear
}
export type PassDrive = { dir: number; until: number; yielding: number }
export function civilianSpeed(
  space: Physics,
  c: StreetCar,
  path: PassDrive,
  p: Nearest,
  player: Actor,
  speed: number,
  dt: number,
  door?: Actor,
  siren?: Actor,
  road = passCourse
) {
  const a = c.actor,
    dir = path.dir
  const { travel, passing: overtaking, giving } = road.lanes
  const priority = rightOfWay(a, siren, space, 2.35)
  const passing = path.until > p.s * dir
  if (path.yielding) {
    path.yielding = Math.max(0, path.yielding - dt)
    if (!path.yielding && !clearToReturn(road, space, a, p, dir)) path.yielding = 0.31
  }
  if (priority.pullOver && !passing && roomToMerge(road, space, a, p, dir, giving, 18)) path.yielding = 1.8
  let lane = passing ? overtaking : path.yielding ? giving : travel
  speed = Math.min(speed, priority.speed, crossingSpeed(a, player))
  if (path.yielding) speed = Math.min(speed, 6.8)
  let hit = passObstacle(space, a, p, dir, lane, undefined, road)
  // Pass only a stationary obstacle, never a pedestrian, an occupied sill
  // or a moving queue. Keep well clear of opposing traffic during the pass.
  if (
    !passing &&
    !path.yielding &&
    hit?.actor.motor &&
    hit.actor !== door &&
    hit.actor.speed < 0.24 &&
    hit.gap > 3 &&
    hit.gap < 21 &&
    (hit.actor.disabled || hit.actor.claimed) &&
    !c.delay
  ) {
    c.delay = 0.7
    const b = road.chain.nearest(hit.actor.x, hit.actor.z)
    if (b.right * dir > 1.3 && canPass(road, space, a, p, dir)) {
      path.until = dir * b.s + (a.d + hit.actor.d) * 0.5 + 5
      lane = overtaking
      hit = passObstacle(space, a, p, dir, lane, undefined, road)
    }
  }
  c.delay = Math.max(0, c.delay - dt)
  if (hit) speed = Math.min(speed, hit.speed)
  if (!a.hp || a.stunned) speed = 0
  c.braking = speed < a.speed - 0.48 || speed < 0.5
  c.steer = followPass(a, p, dir, lane, speed, dt, false, road)
}
