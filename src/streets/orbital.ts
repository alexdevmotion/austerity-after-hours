import { Dacia1310, vehicleFor } from '../fleet.ts'
import { gather } from '../dynamics/pull.ts'
import { atSea } from '../litoral.ts'
import { rightOfWay } from './priority.ts'
import { beltway, orbitalLength, orbitalProgress, orbitalRadius, orbitalRoad, serviceRoad } from '../outer.ts'
import { capitalProgress, inCapital } from '../outer-capital.ts'
import {
  AvenueTraffic,
  causeway,
  footway,
  joinBlock,
  kerb,
  enterAvenue,
  type AvenuePath,
  type AvenueSpan,
} from './capital.ts'
import { runDown } from './arrival.ts'
import { deployAvenue, searchAvenue } from './capital-patrol.ts'
import { firstVisitor, stroll } from './squares.ts'
import { offCamera } from './visibility.ts'
import type { Actor, Physics } from '../physics.ts'
import { angle, clamp, distance, forward, local, type Point, type Pose } from '../world.ts'
import type { StreetCar, Traffic } from './traffic.ts'

const frontage = serviceRoad - beltway
type Walker = Traffic['walkers'][number]
type Path = { direction: number; lane: number; loop?: undefined } | AvenuePath
const radius = (p: Point) => orbitalRadius(p.x, p.z)
const tangent = (s: number, lane: number, direction: number) => {
  const p = orbitalRoad(s, lane)
  if (direction < 0) p.yaw = angle(p.yaw + Math.PI)
  return p
}
export const outside = (p: Point) => Math.max(Math.abs(p.x), Math.abs(p.z)) > 411
const along = (s: number, t: number) => t - s - Math.round((t - s) / orbitalLength) * orbitalLength

// Keep the kerb lane slow enough to flag down. Even a lorry in the
// passing lane will clear an adjacent car instead of blocking both lanes.
function cruise(lane: number, index: number, heavy: boolean) {
  const pace = index % 5
  if (lane > 40) return (8 + pace * 1.24) * (heavy ? 0.79 : 1)
  if (Math.abs(lane) < 3.6) return (16.8 + pace * 0.84) * (heavy ? 0.87 : 1)
  return (10.2 + pace * 0.86) * (heavy ? 0.79 : 1)
}

/** Slow before someone actually enters this lane. On the outer avenue a
 * running pedestrian crosses two lanes in the stopping time of one saloon.
 * Test the whole interval that the front and rear of the car occupy. */
export function crossingSpeed(a: Actor, player: Actor) {
  if (!player.person || !player.active) return Infinity
  const dx = player.x - a.x,
    dz = player.z - a.z
  if (dx * dx + dz * dz > 46 * 46) return Infinity
  const fx = -Math.sin(a.yaw),
    fz = -Math.cos(a.yaw)
  const ahead = dx * fx + dz * fz,
    side = dz * fx - dx * fz
  const nose = ahead - 0.5 * a.d
  if (ahead < 0 || nose > Math.max(14, a.speed * 2.14)) return Infinity
  const vx = player.velocity.x,
    vz = player.velocity.y
  const closing = Math.max(2.4, a.speed - vx * fx - vz * fz)
  const lateral = vz * fx - vx * fz
  const reach = a.w * 0.5 + player.w * 0.5 + 0.37
  const enter = clamp((nose - 1.6) / closing, 0, 2.1)
  const exit = clamp((nose + a.d + 3.1) / closing, 0.55, 2.45)
  const first = side + lateral * enter,
    last = side + lateral * exit
  if (Math.abs(side) > reach && (Math.min(first, last) > reach || Math.max(first, last) < -reach)) return Infinity
  const space = nose - 2.37 + Math.min(0, (vx * fx + vz * fz) * enter)
  return Math.sqrt(Math.max(0, space) * 11.3)
}

/** A pursuit that crosses a bridge keeps the last reported position. Pick
 * the correct approach before following the tangent through a sweeping turn. */
export function outerPursuit(a: Actor, fix: Pose, slot: number) {
  const offset = a.motor ? 2.16 : 9.78
  const side = slot % 2 ? 1 : -1
  const r = radius(a),
    target = radius(fix)
  if (distance(a, fix) < 37) return fix
  if (r < 605 || target < 605) {
    const p = r < target ? fix : a
    const vertical = Math.abs(p.x) < Math.abs(p.z)
    const span = vertical ? p.x : p.z
    const axis = vertical ? p.z : p.x
    const main = vertical ? a.z : a.x
    const cross = vertical ? a.x : a.z
    const bridge = Math.sign(span || 1) * 200
    if (Math.abs(main) > 400 && Math.abs(main) < 629 && Math.abs(cross - bridge) < 10) {
      const entry = Math.sign(axis) * (r < target ? 632 : 400)
      return vertical ? { x: bridge + side * 2.9, z: entry } : { x: entry, z: bridge + side * 2.9 }
    }
    const join = Math.sign(axis) * (r < target ? 400 : 632)
    return vertical ? { x: bridge + side * 2.9, z: join } : { x: join, z: bridge + side * 2.9 }
  }
  const m = orbitalProgress(a),
    delta = along(m, orbitalProgress(fix))
  const lane = (r > 668 ? frontage : 0) + side * offset
  if (Math.abs(delta) < 30) return fix
  return orbitalRoad(m + clamp(delta, -22, 22), lane)
}

export function searchOuter(p: Pose, d: number, side: number, motor: boolean) {
  if (inCapital(p)) return searchAvenue(p, d, side, motor)
  const r = radius(p)
  if (r < 598) return p
  return orbitalRoad(orbitalProgress(p) + side * d, (r > 668 ? frontage : 0) + side * (motor ? 2.35 : 10.15))
}

export function deployOuter(space: Physics, a: Actor, index: number, p: Pose, camera: Pose = p) {
  if (inCapital(p)) return deployAvenue(space, a, index, p, camera)
  const m = orbitalProgress(p),
    r = radius(p)
  const front = r > 668 ? frontage : 0
  const motor = a.motor
  const vertical = Math.abs(p.z) > Math.abs(p.x)
  const roadYaw = r < 598 ? (vertical ? Math.PI : -Math.PI * 0.5) : orbitalRoad(m).yaw
  const preferred = Math.cos(roadYaw - p.yaw) < 0 ? 1 : -1
  // Give tailing traffic first choice. On the ring an arriving car must
  // face along its own lane, even on a bend.
  for (let i = 0; i < 48; i++) {
    // Alternate banks of eight probes so a rear view still brings
    // responders in from a nearby street, out of frame.
    const row = motor ? Math.floor(i / 16) * 8 + (i % 8) : Math.floor(i / 2)
    const range = index * 2.3 + (motor ? 33 + row * 6.4 : 15 + row * 4.1)
    const sign = motor ? (i % 16 < 8 ? preferred : -preferred) : (i + index) % 2 ? -1 : 1
    let spawn: Pose
    if (r < 598) {
      const off = sign * (motor ? 2.24 : 5.78) * (vertical ? 1 : -1)
      spawn = vertical
        ? { x: Math.sign(p.x || 1) * 200 + off, z: p.z + sign * range, yaw: sign > 0 ? 0 : Math.PI }
        : { x: p.x + sign * range, z: Math.sign(p.z || 1) * 200 + off, yaw: sign * Math.PI * 0.5 }
    } else {
      const lane = motor ? -sign * 2.4 : (index % 2 ? -1 : 1) * (front ? 6.31 : 10.17)
      spawn = tangent(m + sign * range, front + lane, -sign)
    }
    if (!offCamera(camera, spawn, motor)) continue
    if (!motor) spawn.yaw = Math.atan2(spawn.x - p.x, spawn.z - p.z)
    if (!space.fits(spawn, a.w + 0.18, a.d + (motor ? 13 : 0.55), spawn.yaw, a.round, 0, a)) continue
    if (motor && runDown(space, a, spawn)) continue
    a.reset(spawn)
    return
  }
  a.active = false
}

/** Use the regular traffic pool across all districts. New assignments
 * happen outside the current view, including on the bridge approaches. */
export class OrbitalTraffic {
  private routes = new Map<Actor, Path>()
  private readonly avenues: AvenueTraffic
  private outer = false
  private m = 0
  private r = 0
  private frame = 0
  private readonly camera = { x: 0, z: 0, yaw: 0 }
  constructor(readonly space: Physics) {
    this.avenues = new AvenueTraffic(space)
  }
  reset() {
    this.routes.clear()
    this.avenues.reset()
    this.frame = 0
  }
  begin(player: Actor, viewYaw = player.yaw) {
    // A bus ride cuts directly to another district. Populate the arrival
    // view as a fresh street before it comes out from under the cut.
    if (distance(this.camera, player) > 160) this.frame = 0
    this.camera.x = player.x
    this.camera.z = player.z
    this.camera.yaw = viewYaw
    this.frame++
    this.r = radius(player)
    this.outer = this.r >= 509
    if (this.outer) this.m = orbitalProgress(player)
    this.avenues.begin(player, viewYaw)
  }
  dismount(a: Actor) {
    if (inCapital(a)) this.routes.set(a, kerb(a))
    else this.routes.delete(a)
  }
  enter(a: Actor, span: AvenueSpan) {
    this.routes.set(a, enterAvenue(span))
  }
  guard(a: Actor, report: Point, slot: number, dt: number) {
    return this.avenues.guard(a, report, slot, dt)
  }

  private route(a: Actor, player: Actor, index: number, limit: number): Path | null | undefined {
    const path = this.routes.get(a)
    if (!this.outer && !path) return
    const gap = distance(a, player)
    if (a.active && gap < limit) {
      if (path?.loop && path.span) joinBlock(a, path)
      if (
        !a.motor &&
        index >= firstVisitor &&
        gap > 40 &&
        (!path?.loop || !path.square) &&
        (this.frame + index) % 21 === 0
      ) {
        const walk = this.avenues.promenade(a, index, false)
        if (walk) {
          this.routes.set(a, walk)
          return walk
        }
      }
      return path
    }
    if (!this.outer) {
      this.routes.delete(a)
      return
    }
    const motor = a.motor,
      initial = this.frame < 3
    if (!a.active && !initial && (this.frame + index) % 21) return null
    // Keep the loaded holiday car in coastal traffic. An existing car can
    // still follow the player over the bridge until it leaves the view.
    if (motor && a.style === Dacia1310 && !atSea(player) && !causeway(player)) {
      this.routes.delete(a)
      a.active = false
      return null
    }
    if (this.avenues.open) {
      const path = this.avenues.spawn(a, player, index, initial)
      if (path) {
        this.routes.set(a, path)
        return path
      }
      this.routes.delete(a)
      a.active = false
      return null
    }
    // Offset opposing lanes independently to avoid a wall of cars ahead.
    const direction = index % 2 ? 1 : -1
    const service = index % 3 === 0 && this.r > 559
    const half = service ? 2.36 : index % 4 < 2 ? 2.03 : 5.68
    const side = index % 4 < 2 ? -1 : 1
    const lane =
      (service ? frontage : 0) +
      (motor ? direction * half : side * ((service ? 6.31 : 10.21) + (index % 5) * 0.49))
    const cycle = (index + 0.42) * 42.13 + this.m * 0.039
    const ahead = Math.sin(cycle) > 0.12 ? 1 : -1
    for (let i = 0; i < 11; i++) {
      const sign = i % 4 < 2 ? ahead : -ahead
      const x = (index * 0.61803 + i * 0.24571 + (initial ? 0 : this.m * 0.036)) % 1
      const offset = initial ? (motor ? 24 + 108 * x : 8 + 76 * x) : motor ? 115 + 34 * x : 81 + 26 * x
      const pose = tangent(this.m + sign * offset, lane, direction)
      const gap = distance(player, pose)
      if (gap > limit + 1 || gap < (initial ? (motor ? 19 : 5) : limit - 46)) continue
      if (!initial && a.dead && !offCamera(this.camera, pose, false)) continue
      const pad = motor ? 8.6 : 1.75
      if (!this.space.fits(pose, a.w + 0.22, a.d + pad, pose.yaw, a.round, 0, a)) continue
      a.reset(pose)
      const route = { lane, direction }
      this.routes.set(a, route)
      return route
    }
    this.routes.delete(a)
    a.active = false
    return null
  }

  /** Neighbouring lanes on the ring travel at quite different speeds.
   * Let an overtaking vehicle clear our flank, but do not merge in
   * front of a driver who will catch up during the lane change. */
  private passingGap(a: Actor, s: number, lane: number, direction: number) {
    const here = tangent(s, lane, direction)
    for (const sign of [-1, 1]) {
      const end = tangent(s + direction * sign * 28, lane, direction)
      const hit = this.space.trace({ ...here, y: 0.64 }, { ...end, y: 0.64 }, 0, (b) => b === a, a.w * 0.5 + 0.2)
      const b = hit.actor
      if (!b) continue
      if (!b.motor || b.stunned || b.speed < 2 || Math.cos(b.yaw - a.yaw) < 0.9) return false
      const closing = (a.longitudinal - b.longitudinal) * sign
      if (hit.t * distance(here, end) < a.d * 0.5 + Math.max(2.1, 5 + closing * 1.65)) return false
    }
    return true
  }

  drive(c: StreetCar, player: Actor, index: number, dt: number, door?: Actor, siren?: Actor) {
    const a = c.actor
    const before = this.routes.get(a)
    const path = this.route(a, player, index, 158)
    if (!path) return path === null
    if (path.loop) return this.avenues.drive(c, path, dt, path !== before, door, siren, crossingSpeed(a, player))
    const heavy = vehicleFor(a).heavy
    if (path !== before) {
      c.cruise = cruise(path.lane, index, heavy)
      c.steer = c.delay = c.blocked = 0
      const v = forward(a.yaw, c.cruise * 0.84)
      a.body.setLinearVelocity({ x: v.x, y: v.z })
    }
    c.delay = Math.max(0, c.delay - dt)
    const s = orbitalProgress(a)
    const priority = rightOfWay(a, siren, this.space, Math.abs(path.lane) > 3.6 ? -3.65 : 3.65)
    const pose = orbitalRoad(s + path.direction * clamp(a.speed * 0.48 + 2.7, 3.8, 11), path.lane)
    const delta = angle(Math.atan2(a.x - pose.x, a.z - pose.z) - a.yaw)
    // Match the slower lane only after clearing the patrol's path.
    const pace = priority.pullOver && c.delay > 2.65 ? Math.max(c.cruise, a.longitudinal) : c.cruise
    let speed = a.stunned || !a.hp ? 0 : Math.min(Math.abs(delta) > 0.51 ? 4.7 : pace, crossingSpeed(a, player))
    if (speed > 0) {
      const span = a.d * 0.5 + Math.max(11, a.speed * 1.9)
      const pt = local(a, 0, -span)
      const hit = this.space.trace(
        { x: a.x, y: 0.63, z: a.z },
        { ...pt, y: 0.63 },
        0,
        (b) => b === a || b.prop,
        a.w * 0.47
      )
      let merge = priority.pullOver
      if (hit.actor) {
        const b = hit.actor
        const follow = b.motor ? Math.max(0, b.longitudinal * Math.cos(b.yaw - a.yaw)) : 0
        const gap = hit.t * span - a.d * 0.5 - 1.36
        speed = Math.min(speed, Math.sqrt(Math.max(0, follow * follow + gap * 11.8)))
        // Brake for someone in the road. Swerving past a pedestrian would
        // put the door out of reach and risk a second hit in the next lane.
        merge =
          !b.person &&
          b !== door &&
          (priority.pullOver || ((b.reserved || b.disabled || b.speed < 1.46) && gap > 4.5 && gap < 22))
      }
      if (!c.delay && path.lane < 40 && merge) {
        const next = Math.sign(path.lane) * (Math.abs(path.lane) > 3.6 ? 2.03 : 5.68)
        const look = tangent(s + path.direction * 3.1, next, path.direction)
        const clear = priority.pullOver
          ? this.passingGap(a, s, next, path.direction)
          : this.space.fits(look, a.w + 0.7, a.d + 25, look.yaw, false, 0, a)
        if (clear) {
          path.lane = next
          c.cruise = cruise(next, index, heavy)
          c.delay = 4
        }
      }
    }
    speed = Math.min(speed, priority.speed)
    c.steer = clamp(-delta * 1.9, -1, 1)
    c.braking = speed < a.speed - 0.48 || speed < 0.5 || priority.speed < a.speed - dt
    const v = forward(a.yaw, gather(a, speed, dt))
    a.seek(v.x, v.z, c.braking ? 13 : heavy ? 4.1 : 6.7, dt)
    a.body.setAngularVelocity(clamp(-delta * 3.9, -1.37, 1.37) * clamp(a.speed / 1.84, 0, 1))
    return true
  }

  walk(p: Walker, player: Actor, index: number, dt: number, time: number) {
    const a = p.actor,
      path = this.route(a, player, index, 116)
    p.period = !!path?.loop
    if (!path) return path === null
    const square = path.loop && path.square
    const at = square ? 0 : path.loop ? capitalProgress(path.loop, a) : orbitalProgress(a)
    const dest = square
      ? stroll(a, square, dt, index)
      : path.loop
        ? footway(path.loop, at + path.direction * (path.lane > 0 ? 0.95 : 2.35), path.lane)
        : orbitalRoad(at + path.direction * 3.1, path.lane)
    const crossing = path.loop && !square && this.avenues.cross(a, path, at)
    const near = distance(a, player)
    if (player.motor && player.speed > 5 && near < 7.4) {
      const dx = a.x - player.x,
        dz = a.z - player.z
      const ahead = (dx * player.velocity.x + dz * player.velocity.y) / player.speed
      const across = Math.abs(dx * player.velocity.y - dz * player.velocity.x) / player.speed
      if (!path.loop || (ahead > -0.5 && across < player.w * 0.5 + 1.65 + ahead * 0.1)) a.panic = 2.2
    }
    let watch = player.person && near < 1.65 && !crossing
    if (path.loop && watch && (atSea(a) || causeway(a))) {
      // Keep space for the next arrival at the beach. After a greeting,
      // rejoin the walk even if the player is still admiring the view.
      path.greeting = (path.greeting ?? 0) + dt
      watch = path.greeting < 1.25 + (index % 4) * 0.12
    } else if (path.loop && path.greeting && near > 3.2) path.greeting = 0
    p.dancing = false
    p.pace = 1.07 + (index % 6) * 0.122
    let yaw = Math.atan2(a.x - dest.x, a.z - dest.z)
    let speed = p.pace
    if (a.panic) {
      speed = 4.7
      yaw = Math.atan2(player.x - a.x, player.z - a.z)
    } else if (watch) {
      yaw = Math.atan2(a.x - player.x, a.z - player.z)
      speed = 0
    } else if (square?.pause) {
      yaw = square.face
      speed = 0
    } else if (path.loop && crossing === 'cross') {
      speed = 2.85
      yaw = this.avenues.aroundQueue(a, yaw, path)
    } else if (crossing === 'wait' || (!square && (time + p.phase * 4) % 19 < 1.4)) speed = 0
    p.avoid = Math.max(0, p.avoid - dt)
    if (speed > 0 && !p.avoid && !crossing) {
      const look = local({ x: a.x, z: a.z, yaw }, 0, -1.05)
      const obstacle = this.space.trace(
        { x: a.x, y: 0.62, z: a.z },
        { ...look, y: 0.62 },
        0,
        (o) => o === a,
        0.32
      ).actor
      if (obstacle) {
        p.side = path.loop
          ? this.space.fitsPerson(local({ x: a.x, z: a.z, yaw }, 1.06, 0), 0, a)
            ? -1
            : 1
          : path.direction * Math.sign(path.lane - frontage * (path.lane > 45 ? 1 : 0))
        p.avoid = 0.58
        if (obstacle.motor && obstacle.speed > 2) speed = 0
      }
    }
    if (p.avoid && !crossing) yaw += p.side * 1.29
    a.walk(yaw, speed, dt)
    return true
  }
}
