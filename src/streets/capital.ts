import { atSea, causewayHalf, resortTrack, resortX, resortZ } from '../litoral.ts'
import { gather } from '../dynamics/pull.ts'
import { Dacia1100, vehicleFor } from '../fleet.ts'
import { outerTrack } from '../outer.ts'
import {
  capitalAvenues,
  capitalBlock,
  capitalEntry,
  capitalLoop,
  trafficLoops,
  capitalProgress,
  capitalRoad,
  capitalTurnRadius,
  frontage,
  inCapital,
  sector,
  sectorPoint,
  type CapitalLoop,
} from '../outer-capital.ts'
import type { Actor, Physics, Trace } from '../physics.ts'
import { angle, clamp, distance, forward, local, type Point } from '../world.ts'
import type { StreetCar } from './traffic.ts'
import { firstVisitor, nearbySquare, startStroll, type Stroll } from './squares.ts'
import { rightOfWay } from './priority.ts'
import { offCamera } from './visibility.ts'

export type AvenuePath = {
  loop: CapitalLoop
  direction: number
  lane: number
  offset: number
  square?: Stroll
  crossing?: boolean
  greeting?: number
  detour?: Point
  span?: AvenueSpan
}
type Nearby = { loop: CapitalLoop; at: number; gap: number }
type Crossing = { car: Actor; straight: boolean }
type Turn = { car: Actor; path: AvenuePath; heading: number; exit: number; held?: boolean; gave?: boolean }
type Driver = Omit<StreetCar, 'path'>

export const avenuePace = (a: Actor) => (8.25 + (a.style % 6) * 0.92) * (vehicleFor(a).heavy ? 0.78 : 1)

const avenues = [capitalEntry, ...capitalAvenues]
// Different first arrivals for the press, committee, village and hotel.
const featured = [0, 1, 2, 6]
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const fraction = (n: number) => n - Math.floor(n)
const depth = (p: Point) => Math.max(Math.abs(p.x), Math.abs(p.z))

// Extend the first straight of a block across each causeway. After the
// junction the driver or walker picks up a real block on the other bank.
// The remaining three sides of these two construction loops are never used.
const east = { loop: capitalBlock(2, -resortX[1], -200, 832, 984), end: resortX[0], sign: 1 }
const south = { loop: capitalBlock(3, 200, resortZ[1], 832, 984), end: resortZ[0], sign: -1 }
export type AvenueSpan = { loop: CapitalLoop; end: number; sign: number }
// Continue each approach across the quayside junction. Only the first
// straight is used before the car joins a normal block on the city side.
// Each pair lists the end at station zero first.
export const passExits: readonly [AvenueSpan, AvenueSpan] = [
  { loop: capitalBlock(1, 200, 645, 832, 984), end: 640, sign: -1 },
  { loop: capitalBlock(0, -645, -200, 832, 984), end: 640, sign: 1 },
]
export const borgoExits: readonly [AvenueSpan, AvenueSpan] = [
  { loop: capitalBlock(3, -645, -200, 832, 984), end: 640, sign: 1 },
  { loop: capitalBlock(0, 200, 645, 832, 984), end: 640, sign: -1 },
]
export function enterAvenue(span: AvenueSpan): AvenuePath {
  return { loop: span.loop, direction: -span.sign, lane: -span.sign * 2.5, offset: 0, span }
}
export function causeway(p: Point) {
  const span = p.x > p.z ? south : east
  const u = Math.min(p.x, p.z)
  if (u > 400 && u < span.end && Math.abs(Math.max(p.x, p.z) - 984) <= causewayHalf) return span
}

export function joinBlock(a: Actor, path: AvenuePath) {
  const span = path.span
  if (!span) return
  const u = Math.min(Math.abs(a.x), Math.abs(a.z))
  if (path.direction === span.sign ? u < span.end + 18 : u > 400 - 18) return
  path.span = undefined
  path.loop = capitalLoop(a)
  const axis = capitalRoad(path.loop, capitalProgress(path.loop, a))
  // A pedestrian may be facing sideways to greet the player at the seam.
  if (Math.cos(axis.yaw - capitalRoad(span.loop, 0).yaw) < 0) {
    path.direction *= -1
    path.lane *= -1
    path.offset *= -1
  }
}

// Keep modern cars and imported competition cars on the ring and in town.
// The saved registration is the same actor wherever the player takes it.
export function periodRegistration(id: number) {
  return id >= Dacia1100 || (id <= 16 && id !== 3 && id !== 4 && id !== 7 && id !== 13)
}

function junction(p: Point, side: number, r: number) {
  if (atSea(p)) {
    for (const x of resortX)
      for (const z of resortZ)
        if ((x - p.x) ** 2 + (z - p.z) ** 2 <= r * r) return { x, z, key: 65536 + x + z * 2048 }
    return
  }
  const x = frontage(side, p),
    u = Math.round(x / 200) * 200
  if (Math.abs(x - u) > r) return
  const d = depth(p)
  for (const road of avenues) {
    if (Math.abs(d - road) > r) continue
    const centre = sectorPoint(side, u, road)
    if (distance(centre, p) <= r) return { ...centre, key: (side * 5 + u / 200 + 2) * 2048 + road }
  }
}

export function tangent(loop: CapitalLoop, m: number, lane: number, dir: number) {
  const pose = capitalRoad(loop, m, lane)
  if (dir < 0) pose.yaw = angle(pose.yaw + Math.PI)
  return pose
}

/** The outside pavement follows the actual kerb, not the broad driving
 * arc. Cross each arm of the junction in turn, never diagonally through
 * its centre. Retain the centreline station for continuous projection. */
export function footway(loop: CapitalLoop, m: number, lane: number) {
  const p = capitalRoad(loop, m, lane)
  if (lane <= 0) return p
  const along = Math.max(Math.abs(Math.cos(p.yaw)), Math.abs(Math.sin(p.yaw)))
  const shift = (capitalTurnRadius + lane - 1.6) * (1 / along - 1)
  return { ...local(p, shift, 0), yaw: p.yaw }
}

/** A straight stretch can be shared by two different loops. Use world
 * distance to pick its nearest kerb after a driver exits a moving car. */
export function kerb(a: Actor): AvenuePath {
  const span = causeway(a)
  const loop = span?.loop ?? capitalLoop(a)
  const m = capitalProgress(loop, a)
  const left = capitalRoad(loop, m, -8.3),
    right = capitalRoad(loop, m, 8.3)
  const lane = distance(left, a) < distance(right, a) ? -8.3 : 8.3
  const direction = Math.cos(right.yaw - a.yaw) < 0 ? -1 : 1
  return { loop, direction, lane, offset: 0, span }
}

/** The same approach, right of way and steering rules apply in all four
 * neighbourhoods. A route is assigned once, beyond the renderer's cutoff.
 * The physics body follows the bend, including on the tight inside lane. */
export class AvenueTraffic {
  private routes: Nearby[] = []
  private anchor = { x: Infinity, z: Infinity }
  private crossings = new Map<number, Crossing>()
  private turns = new Map<number, Turn[]>()
  private walking: Actor[] = []
  private crossing: Actor[] = []
  private readonly turnsOnFoot = new Map<Actor, Point[]>()
  private readonly cordon = new Map<Actor, { car: Driver; path: AvenuePath }>()
  private readonly camera = { x: 0, z: 0, yaw: 0 }
  private plaza?: ReturnType<typeof nearbySquare>
  private bridge?: AvenueSpan
  open = false
  constructor(readonly space: Physics) {}

  reset() {
    this.crossings.clear()
    this.turns.clear()
    this.turnsOnFoot.clear()
    this.cordon.clear()
    this.walking.length = this.crossing.length = 0
    this.anchor.x = Infinity
    this.plaza = undefined
    this.bridge = undefined
    this.open = false
  }

  begin(player: Actor, viewYaw: number) {
    // Cars are stepped before the crowd. Reuse last tick's crossing list
    // instead of querying the whole physics world for each driver.
    const previous = this.crossing
    this.crossing = this.walking
    this.walking = previous
    this.walking.length = 0
    if (player.person) this.crossing.push(player)
    this.open = inCapital(player)
    this.bridge = this.open ? causeway(player) : undefined
    this.camera.x = player.x
    this.camera.z = player.z
    this.camera.yaw = viewYaw
    if (!this.open || distance(this.anchor, player) < 3) return
    this.anchor = { x: player.x, z: player.z }
    this.plaza = nearbySquare(player)
    this.routes = trafficLoops(player)
      .map((loop) => {
        const at = capitalProgress(loop, player)
        return { loop, at, gap: distance(player, capitalRoad(loop, at)) }
      })
      .sort((a, b) => a.gap - b.gap)
  }

  promenade(a: Actor, index: number, initial: boolean): AvenuePath | undefined {
    if (!this.open || !this.plaza || index < firstVisitor || a.motor) return
    const square = startStroll(this.plaza, this.space, a, index, this.camera, initial)
    if (square) return { loop: this.routes[0].loop, direction: square.step, lane: 8.3, offset: 0, square }
  }

  spawn(a: Actor, player: Actor, index: number, initial: boolean) {
    const motor = a.motor
    // A visiting car keeps the habits of the model whose place it took.
    const owner = index + 1
    if (motor && !periodRegistration(owner)) return
    const walk = this.promenade(a, index, initial)
    if (walk) return walk
    const district = sector(player.x, player.z)
    if (motor && owner === 9 + (district % 2)) return
    const limit = motor ? 158 : 116
    const bridge = this.bridge
    const classic = motor && owner >= Dacia1100
    const span = bridge && (motor ? classic : index < 12) ? bridge : undefined
    let count = 0
    while (count < this.routes.length && this.routes[count].gap < limit + 7) count++
    if (!count && !span) return
    const through = span && {
      loop: span.loop,
      at: capitalProgress(span.loop, player),
      gap: Math.abs(depth(player) - 984),
    }
    const block = Math.round(frontage(district, player) / 100)
    const pattern = district * 7 + block * 3
    const startingDirection = (index + pattern) % 2 ? 1 : -1
    const resort = atSea(player) || !!bridge
    const featuredRank = resort ? (owner - Dacia1100 + 1) % 8 : (owner - Dacia1100 + 7 - featured[district]) % 7
    const eye = forward(this.camera.yaw, 1)
    for (let i = 0; i < 16; i++) {
      const rank = through || (i < 3 && (classic || index < 5)) ? 0 : (index + i + district) % count
      const { loop, at, gap } = through ?? this.routes[rank]
      const direction = i < 6 ? startingDirection : (i + index) % 2 ? 1 : -1
      const side = (index + district) % 4 < 2 ? 1 : -1
      const lane = motor ? direction * 2.5 : side * (8.05 + (index % 3) * 0.255)
      const sample = fraction(
        (index + 1) * 0.61803398875 + i * 0.39111 + pattern * 0.13719 + (initial ? 0 : at * 0.037)
      )
      const sign =
        (initial && classic && i === 0) || (span && !initial)
          ? -direction
          : (index + i + district) % 4 < 2
            ? 1
            : -1
      // Give a newly arrived pedestrian both an approaching car and
      // enough time to step to its door. Moving traffic respawns much
      // farther out, behind the view or at the far end of the avenue.
      const min = initial ? (motor ? (classic ? 12 : 37) : 5) : motor ? 96 : 77
      const close = initial && classic && i === 0
      const radius =
        span && !initial && i % 2 === 0
          ? limit - 1.2
          : close
            ? (junction(player, loop.side, 18) ? 26 : 13) + featuredRank * 9
            : lerp(min, limit - 3, sample)
      const along = Math.sqrt(Math.max(0, radius * radius - gap * gap))
      const m = at + sign * (along > 4 ? along : sample * 58)
      const pose = motor ? tangent(loop, m, lane, direction) : footway(loop, m, lane)
      if (span) {
        const u = Math.min(pose.x, pose.z)
        if (u < 270 || u > span.end + 95 || Math.abs(u - 400) < 21 || Math.abs(u - span.end) < 21) continue
        if (direction === span.sign ? u > span.end : u < 400) continue
      }
      if (!motor && direction < 0) pose.yaw = angle(pose.yaw + Math.PI)
      const d = distance(player, pose)
      if (d < min || d > limit - 0.5) continue
      if (motor ? junction(pose, loop.side, 19.5) : outerTrack(pose.x, pose.z) < 6.65) continue
      const facing = (pose.x - player.x) * eye.x + (pose.z - player.z) * eye.z
      if (!initial) {
        if (resort || a.dead) {
          if (!offCamera(this.camera, pose, motor)) continue
          // Don't repeatedly send an outward-bound car straight back
          // across the recycling boundary while the player stands still.
          if (
            motor &&
            d > limit - 18 &&
            (pose.x - player.x) * Math.sin(pose.yaw) + (pose.z - player.z) * Math.cos(pose.yaw) < 0
          )
            continue
        } else if (facing > d * 0.38 && d < (motor ? 144 : 94)) continue
      }
      // Reserve a braking gap, including the rear of a long vehicle.
      if (!this.space.fits(pose, a.w + (motor ? 0.58 : 1.04), a.d + (motor ? 14 : 1.2), pose.yaw, a.round, 0, a))
        continue
      a.reset(pose)
      return { loop, direction, lane, offset: 0, span }
    }
  }

  /** Coastal blocks share a street with the next loop. All their turns
   * are quarter circles. Right turns are disjoint unless merging into the
   * same exit. Opposing left turns also clear each other. Give conflicting
   * paths priority by arrival time, never by registration number. A driver
   * who stands for walkers before the crossing lets one other go first, who
   * must be waiting at the line already. Nobody is passed over twice. */
  private yieldTurn(a: Actor, p: Point & { key: number }, path: AvenuePath, onFoot: boolean) {
    let turns = this.turns.get(p.key)
    if (!turns) this.turns.set(p.key, (turns = []))
    for (let i = turns.length - 1; i >= 0; i--) {
      const { car, path: before } = turns[i]
      const d = distance(car, p)
      const leaving = (p.x - car.x) * Math.sin(car.yaw) + (p.z - car.z) * Math.cos(car.yaw) > 0
      if (
        !car.active ||
        car.disabled ||
        car.reserved ||
        (car === a && before !== path) ||
        d > 29 ||
        (leaving && d > 10)
      )
        turns.splice(i, 1)
    }
    let ours = turns.find((t) => t.car === a)
    if (!ours) {
      const heading = Math.round(a.yaw / (Math.PI * 0.5)) & 3
      ours = { car: a, path, heading, exit: path.span ? heading : (heading + path.direction) & 3 }
      turns.push(ours)
    }
    ours.held = onFoot && a.speed < 0.4 && distance(a, p) - a.d * 0.5 > 8
    let ahead: Turn | undefined
    for (const earlier of turns) {
      if (earlier === ours) break
      // Following the very same curve is safe. When the lead driver
      // turns away, the follower's straight probe loses its rear bumper.
      if (earlier.heading === ours.heading && earlier.exit === ours.exit) continue
      if (earlier.path.span && path.span) continue
      const perpendicular = (earlier.heading + ours.heading) % 2
      if (
        earlier.path.span ||
        path.span ||
        earlier.heading === ours.heading ||
        earlier.exit === ours.exit ||
        (earlier.path.direction > 0 && path.direction > 0 && perpendicular)
      ) {
        const waiting = distance(a, p) - a.d * 0.5 < 14.5
        if (!earlier.held || earlier.gave || ours.held || !waiting)
          return Math.sqrt(Math.max(0, distance(a, p) - 13 - a.d * 0.5) * 14)
        ahead ??= earlier
      }
    }
    // Going first also means being waited for until the crossing is clear.
    if (ahead) {
      ahead.gave = true
      turns.splice(turns.indexOf(ours), 1)
      turns.splice(turns.indexOf(ahead), 0, ours)
    }
    return Infinity
  }

  /** Only one driver may commit to a blind turn at a time. This also
   * covers junctions shared by a turning loop and a straight one. */
  private yieldAt(a: Actor, path: AvenuePath, at: number, onFoot: boolean) {
    const p = junction(a, path.loop.side, 29)
    if (!p) return Infinity
    const approach = (a: Actor) => (a.x - p.x) * Math.sin(a.yaw) + (a.z - p.z) * Math.cos(a.yaw)
    if (approach(a) < 1.6) return Infinity
    if (atSea(a) || (this.bridge && Math.min(p.x, p.z) === 400 && depth(p) === 984))
      return this.yieldTurn(a, p, path, onFoot)
    const entry = this.crossings.get(p.key)
    const holder = entry?.car
    if (holder === a) return Infinity
    const out = capitalRoad(path.loop, at + path.direction * 46, path.lane)
    const straight = Math.abs(angle(out.yaw - a.yaw + (path.direction < 0 ? Math.PI : 0))) < 0.17
    // At first population the follower can be visited before its leader.
    // A car already in front must never have to yield to the car behind it.
    if (
      !holder?.active ||
      !holder.hp ||
      holder.reserved ||
      distance(holder, p) > 29 ||
      (Math.cos(a.yaw - holder.yaw) > 0.94 && approach(holder) > approach(a) + 1.4) ||
      (distance(holder, p) > 10 && approach(holder) < 0)
    ) {
      this.crossings.set(p.key, { car: a, straight })
      return Infinity
    }
    // Cars that entered together on compatible lanes must be able to
    // clear the junction after the first car hands over its priority.
    if (distance(a, p) < 12.9) return Infinity
    if (straight && entry?.straight && Math.cos(a.yaw - holder.yaw) < -0.95) return Infinity
    return Math.sqrt(Math.max(0, distance(a, p) - 13 - a.d * 0.5) * 14)
  }

  cross(a: Actor, path: AvenuePath, at: number) {
    const crossing = junction(a, path.loop.side, 26)
    this.turnsOnFoot.delete(a)
    if (!crossing) {
      path.crossing = false
      return
    }
    // At a four-way crossing a walker briefly reaches the dry corner
    // before crossing the second arm. Both parts are still inside the
    // turning lane. Do not pause there to give way to the same driver.
    if (path.crossing && distance(a, crossing) > 16.5) path.crossing = false
    if (path.crossing || outerTrack(a.x, a.z) < 5.3) {
      if (atSea(a) || this.bridge) {
        this.turnsOnFoot.set(a, [
          footway(path.loop, at + path.direction * 1.65, path.lane),
          footway(path.loop, at + path.direction * 3.3, path.lane),
        ])
      }
      this.walking.push(a)
      return 'cross'
    }
    const p = footway(path.loop, at + path.direction * 3.4, path.lane)
    if (outerTrack(p.x, p.z) > 5.55) return
    let occupied = false
    this.space.each(p.x - 22, p.z - 22, p.x + 22, p.z + 22, (b) => {
      if (!b.motor || b.speed < 1.6) return true
      const gap = (b.x - p.x) * Math.sin(b.yaw) + (b.z - p.z) * Math.cos(b.yaw)
      const side = (b.x - p.x) * Math.cos(b.yaw) - (b.z - p.z) * Math.sin(b.yaw)
      occupied = gap > -b.d * 0.5 && gap < 4 + b.speed * 2.35 && Math.abs(side) < 6.8
      return !occupied
    })
    if (occupied) return 'wait'
    if (atSea(a) || this.bridge) path.crossing = true
    this.walking.push(a)
    return 'cross'
  }

  aroundQueue(a: Actor, yaw: number, path: AvenuePath) {
    if (path.detour) {
      const gap = distance(a, path.detour)
      if (gap > 0.29 && gap < 4.5) return Math.atan2(a.x - path.detour.x, a.z - path.detour.z)
      path.detour = undefined
    }
    const look = local({ x: a.x, z: a.z, yaw }, 0, -1.45)
    const car = this.space.trace({ x: a.x, y: 0.64, z: a.z }, { ...look, y: 0.64 }, 0, (b) => !b.motor, 0.46).actor
    if (!car) return yaw
    // A stationary queue can already straddle the crossing. Route around
    // its nearer bumper instead of walking into the side of a stopped car.
    const dx = a.x - car.x,
      dz = a.z - car.z
    const side = dx * Math.cos(car.yaw) - dz * Math.sin(car.yaw)
    const end = dx * Math.sin(car.yaw) + dz * Math.cos(car.yaw)
    if (
      (atSea(a) || this.bridge) &&
      car.speed < 0.4 &&
      Math.abs(end) > car.d * 0.5 + 0.47 &&
      side * Math.sin(car.yaw - yaw) < 0
    ) {
      // Once the first corner is clear, commit to the other side of the
      // bumper. Re-aiming at the nearest corner makes a walker oscillate.
      const far = local(car, -Math.sign(side) * (car.w * 0.5 + 0.72), Math.sign(end) * (car.d * 0.5 + 1.03))
      if (!this.space.trace({ x: a.x, z: a.z, y: 0.6 }, { ...far, y: 0.6 }, 0, (o) => o.person, 0.39).actor) {
        path.detour = far
        return Math.atan2(a.x - far.x, a.z - far.z)
      }
    }
    // A walker already alongside a stopped car must follow its flank.
    // The nearest bumper may be behind them on a curved crossing.
    const along = -Math.cos(car.yaw - yaw)
    const beside = car.speed < 0.4 && Math.abs(side) > car.w * 0.5 + 0.39 && Math.abs(along) > 0.8
    const corner = local(
      car,
      Math.sign(side || 1) * (car.w * 0.5 + 0.66),
      Math.sign(beside ? along : end || 1) * (car.d * 0.5 + 0.7)
    )
    if (beside) path.detour = corner
    return Math.atan2(a.x - corner.x, a.z - corner.z)
  }

  private yieldToWalkers(a: Actor, path: AvenuePath, station: number) {
    let speed = Infinity
    const { loop, direction, lane, offset } = path
    for (const walker of this.crossing) {
      if (!walker.active || distance(a, walker) > 23) continue
      const gap = (a.x - walker.x) * Math.sin(a.yaw) + (a.z - walker.z) * Math.cos(a.yaw)
      if (gap < 0) continue
      // Include the time for the rear doors to clear a crossing. On a
      // tight curve the nose can pass a walker just before they step out.
      const t = clamp((gap - a.d * 0.15) / Math.max(3, a.speed), 0, 1.25)
      const future = { x: walker.x + t * walker.velocity.x, z: walker.z + t * walker.velocity.y }
      // Do not accelerate from rest until the pedestrian has actually
      // cleared the bumper, even if the prediction is already clear.
      const onFoot = this.turnsOnFoot.get(walker)
      const points: Point[] = [walker, future]
      if (onFoot) points.push(...onFoot)
      for (const point of points) {
        const m = capitalProgress(loop, point)
        let ahead = (m - station) * direction
        if (ahead < 0) ahead += loop.length
        if (ahead > 24 || distance(capitalRoad(loop, m, lane + offset), point) > a.w * 0.5 + 1.23) continue
        const clearance = onFoot ? 3.2 : 2.05
        speed = Math.min(speed, Math.sqrt(Math.max(0, ahead - a.d * 0.5 - clearance) * 10.8))
      }
    }
    return speed
  }

  private passingSpace(car: Driver, path: AvenuePath, at: number, yielding = false) {
    const a = car.actor
    for (const offset of yielding ? [2.66] : [-2.64, 2.66]) {
      const probe = tangent(
        path.loop,
        at + path.direction * 6.8,
        path.lane + offset * path.direction,
        path.direction
      )
      if (Math.abs(angle(probe.yaw - a.yaw)) > 0.17) continue
      if (!this.space.fits(probe, a.w + 0.36, a.d + 23, probe.yaw, false, 0, a)) continue
      path.offset = offset * path.direction
      car.delay = 3.55
      return
    }
  }

  /** A reported position on the beach can be 100 m past the last road.
   * Foot patrols approach it. Their cars cover the nearest access, obeying
   * the same turn reservations and pedestrian crossings as local traffic. */
  guard(a: Actor, report: Point, slot: number, dt: number) {
    const bridge = causeway(report)
    if (bridge ? resortTrack(report.x, report.z) < 4.4 : !atSea(report) || resortTrack(report.x, report.z) < 8)
      return false
    const loop = bridge?.loop ?? capitalLoop(report)
    const s = capitalProgress(loop, a)
    const axis = capitalRoad(loop, s)
    if (distance(axis, a) > 6.5) return false
    const direction = Math.cos(axis.yaw - a.yaw) < 0 ? -1 : 1
    let guard = this.cordon.get(a)
    if (!guard || guard.path.loop !== loop || guard.path.direction !== direction) {
      guard = {
        car: { actor: a, cruise: 0, steer: 0, blocked: 0, delay: 0, braking: false },
        path: { loop, direction, lane: direction * 2.5, offset: 0 },
      }
      this.cordon.set(a, guard)
    }
    let gap = (capitalProgress(loop, report) - s) * direction
    gap -= Math.round(gap / loop.length) * loop.length
    guard.car.cruise = Math.min(10, Math.sqrt(12 * Math.max(0, gap - 2 - (slot % 3) * 6.15)))
    return this.drive(guard.car, guard.path, dt, false)
  }

  drive(
    car: Driver,
    path: AvenuePath,
    dt: number,
    initial: boolean,
    door?: Actor,
    siren?: Actor,
    crossingLimit = Infinity
  ) {
    const a = car.actor
    const heavy = vehicleFor(a).heavy
    const { loop, direction, lane } = path
    const s = capitalProgress(loop, a)
    const here = capitalRoad(loop, s, lane)
    const look = capitalRoad(loop, s + direction * 13, lane)
    const curve = Math.abs(angle(look.yaw - here.yaw)) > 0.095
    if (initial) {
      car.cruise = avenuePace(a)
      car.steer = car.delay = car.blocked = 0
      const v = forward(a.yaw, curve ? 5.4 : car.cruise * 0.81)
      a.body.setLinearVelocity({ x: v.x, y: v.z })
    }
    car.delay = Math.max(0, car.delay - dt)
    // A siren can still be alongside when the minimum pull-over time
    // elapses. Check the lane behind us before steering back into it.
    if (path.offset && !car.delay) {
      const back = tangent(loop, s - direction * 6.5, lane, direction)
      if (this.space.fits(back, a.w + 0.52, a.d + 26, back.yaw, false, 0, a)) path.offset = 0
      else car.delay = 0.25
    }
    const priority = rightOfWay(a, siren, this.space, 2.66)
    if (priority.pullOver && !car.delay && !curve) this.passingSpace(car, path, s, true)
    const lead = clamp(a.speed * 0.48 + 1.6, 3.8, 7.8)
    const goal = capitalRoad(loop, s + direction * lead, lane + path.offset)
    const diff = angle(Math.atan2(a.x - goal.x, a.z - goal.z) - a.yaw)
    const walkers = this.yieldToWalkers(a, path, s)
    // A runner can cross the entire lane between the two point samples
    // used for a bend. Respect the swept crossing interval as well.
    let speed = Math.min(car.cruise, priority.speed, crossingLimit, this.yieldAt(a, path, s, walkers < 1), walkers)
    if (a.stunned || !a.hp) speed = 0
    else if (curve || Math.abs(diff) > 0.35 || path.offset) speed = Math.min(speed, heavy ? 4.8 : 6.25)
    if (speed > 0) {
      const span = a.d * 0.5 + Math.max(10, a.speed * 1.52)
      const open = speed
      let edge = false
      // Follow the bend in short legs. A straight look across the corner takes
      // a car waiting at the line for an obstacle, and both then wait for ever.
      let from: Point = a,
        travelled = 0,
        hit: Trace | null = null
      for (const reach of curve ? [0.25, 0.5, 0.75, 1] : [1]) {
        const to = capitalRoad(loop, s + direction * span * reach, lane + path.offset)
        const ray = this.space.trace(
          { x: from.x, y: 0.63, z: from.z },
          { x: to.x, y: 0.63, z: to.z },
          0,
          (b) => b === a || b.prop,
          a.w * 0.52
        )
        travelled += ray.t * distance(from, to)
        from = to
        if (!ray.actor) continue
        hit = ray
        break
      }
      if (hit?.actor) {
        const b = hit.actor
        const follow = b.motor ? Math.max(0, b.longitudinal * Math.cos(b.yaw - a.yaw)) : 0
        const gap = travelled - a.d * 0.5 - 1.42
        speed = Math.min(speed, Math.sqrt(Math.max(0, follow * follow + gap * 11.4)))
        const across = Math.cos(b.yaw - a.yaw) < 0.8
        edge = curve && across && b.motor && b.speed < 0.4 && speed < 1.6 && open > 1.6
        // A stopped car can be passed at the kerb. A door being opened
        // for either passenger is a moving obstruction, so queue behind.
        if (
          !car.delay &&
          !curve &&
          b !== door &&
          b.motor &&
          (b.reserved || b.disabled) &&
          b.speed < 2 &&
          gap > 2 &&
          gap < 13
        )
          this.passingSpace(car, path, s)
      }
      // Somebody waits with the nose in the junction. After a moment, edge
      // round it at walking pace as long as the bumper stays clear.
      car.blocked = edge ? car.blocked + dt : 0
      if (car.blocked > 1.8 && this.space.fits(local(a, 0, -a.d * 0.5 - 0.4), a.w + 0.1, 0.8, a.yaw, false, 0, a))
        speed = 1.6
    }
    car.braking = speed < a.speed - 0.48 || speed < 0.5 || priority.speed < a.speed - dt
    car.steer = clamp(-diff * 2.6, -1, 1)
    const v = forward(a.yaw, gather(a, speed, dt))
    a.seek(v.x, v.z, car.braking ? 13 : heavy ? 5.6 : 8.5, dt)
    // Arc-length steering. A fixed yaw gain understeers at the entry
    // and overcorrects as the inside car rounds the same corner.
    const turn =
      (2 * Math.sin(clamp(diff, -Math.PI / 2, Math.PI / 2)) * a.speed) / Math.max(1.7, distance(a, goal))
    a.body.setAngularVelocity(clamp(-turn, -1.34, 1.34))
    return true
  }
}
