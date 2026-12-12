import { fleetCount, registration, vehicleFor } from '../fleet.ts'
import { Takeover } from '../takeover.ts'
import { Dispatch } from './dispatch.ts'
import { type Physics, type Actor } from '../physics.ts'
import { angle, clamp, distance, forward, local, pos, sites, type Pose, type Point } from '../world.ts'
import {
  advanceRoad,
  approachSpeed,
  compatibleLanes,
  directRoad,
  dist2,
  grid,
  lightPhase,
  mergeLane,
  pursuitTarget,
  startRoad,
  stopDistance,
  trafficSpeed,
  turnExit,
  type Driver,
} from './roads.ts'

// Save files index this pool by stable registration, including the last car.
export const CARS = fleetCount,
  WALKERS = 32,
  OFFICERS = 4,
  VANS = 3,
  CRUISERS = 4,
  PATROLS = OFFICERS + VANS + CRUISERS
const CONVOY = PATROLS - 2 // The final two cruisers remain in reserve.
const lanePose = (): Driver => ({
  x: 0,
  z: 0,
  yaw: 0,
  junction: pos(0, 0),
  dir: 0,
  turn: 0,
  lane: 2,
  distance: 0,
  avoid: 0,
})
const squareX = [-1, 1, 1, -1],
  squareZ = [-1, -1, 1, 1]
const openingCars = [
  [0, -19, 0, 2],
  [0, -51, 2, 5.6],
  [0, 62, 0, 2],
  [0, 85, 0, 5.6],
  [0, -86, 2, 2],
  [-38, 0, 1, 2],
  [48, 0, 3, 5.6],
]
const pedestrian = (space: Physics, seed: number) => ({
  actor: space.actor('walker'),
  block: pos(0, 0),
  corner: 0,
  step: 1,
  inset: 10,
  pace: 1,
  wait: 0,
  crossing: false,
  dancing: false,
  phase: seed * 0.78,
  avoid: 0,
  side: 1,
})

/** Waypoints feed steering controllers. Only the physics solver changes an
 * actor's position on the street, including during a swerve or pile-up. */
export class Traffic {
  cars
  walkers
  readonly drivers = new Map<Actor, ReturnType<typeof pedestrian>>()
  trams
  patrols
  readonly dispatch: Dispatch
  regroup = 0
  engines
  pursuers: Actor[] = []
  takeover: Takeover | null = null
  private seed = 0x794c9121
  private random = () => (this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0) / 4294967296
  constructor(readonly space: Physics) {
    this.cars = Array.from({ length: CARS }, (_, i) => ({
      actor: space.actor('car', undefined, 0, registration(i)),
      path: lanePose(),
      cruise: 0,
      braking: false,
      steer: 0,
      delay: 0,
      blocked: 0,
    }))
    this.walkers = Array.from({ length: WALKERS }, (_, i) => pedestrian(space, i))
    this.trams = [-1, 1].map((dir) => ({ actor: space.actor('tram'), dir, stop: dir * 99, wait: 0 }))
    this.patrols = Array.from({ length: PATROLS }, (_, i) =>
      i < OFFICERS
        ? space.actor('inspector')
        : i < OFFICERS + VANS
          ? space.actor('van')
          : space.actor('car', undefined, 0, 8)
    )
    this.dispatch = new Dispatch(space, this.patrols.slice(CONVOY))
    this.engines = [
      ...this.cars.map((c) => c.actor),
      ...this.patrols.slice(OFFICERS),
      ...this.trams.map((t) => t.actor),
    ]
    this.reset()
  }
  reset(clearParking = false) {
    this.cancelTakeover()
    for (const driver of this.drivers.values()) driver.actor.active = false
    this.dispatch.reset()
    this.regroup = 0
    this.seed = 0x794c9121
    this.pursuers.length = 0
    for (const a of [...this.engines, ...this.walkers.map((w) => w.actor), ...this.patrols]) {
      if (a.reserved && !clearParking) continue
      a.reserved = false
      a.active = false
    }
    for (const t of this.trams) {
      t.stop = t.dir * 99
      t.wait = 0
      const pose = { x: t.dir * 18, z: 100 + t.dir * 2, yaw: (-t.dir * Math.PI) / 2 }
      if (this.space.canSpawn(t.actor, pose)) t.actor.reset(pose)
    }
  }
  /** One driver per traffic slot. Create their pedestrian body on first use
   * so even a crowded street never needs to give up a bystander. */
  reserveDriver(car: Actor) {
    let driver = this.drivers.get(car)
    if (!driver) {
      driver = pedestrian(this.space, car.style)
      driver.actor.active = false
      this.drivers.set(car, driver)
    }
    driver.wait = driver.avoid = 0
    driver.crossing = driver.dancing = false
    const scale = (value: number) => clamp(Math.floor(value / 100) * 100 + 50, -350, 350)
    driver.block = pos(scale(car.x), scale(car.z))
    car.reserved = true
    this.takeover = new Takeover(car, driver.actor)
  }
  cancelTakeover() {
    if (!this.takeover) return
    const { car } = this.takeover
    car.protectDoor(0)
    car.reserved = false
    this.takeover = null
  }
  releaseDriver() {
    const { person, car } = this.takeover!
    const p = this.takeover!.driver()
    // Narrow the protected space to just the open door before the driver
    // takes their first free step. The car stays reserved for the player.
    car.protectDoor(-1)
    person.reset(p)
    person.reaction = p.reaction
    person.stunned = 0.1
    const v = forward(p.yaw, 1)
    person.shove(v.x, v.z, 2.45)
    person.panic = 4.8
    this.takeover = null
  }

  spawnCar(c: (typeof this.cars)[number], player: Pose, index: number, initial: boolean, time: number) {
    const fixed = initial && dist2(player, { x: -290, z: 234 }) < 25 && openingCars[index]
    for (let i = 0; i < 32; i++) {
      const route = c.path
      if (fixed && !i) startRoad(route, fixed[0] - 300, fixed[1] + 200, fixed[2], fixed[3], this.random, c.actor.d)
      else {
        const theta = this.random() * Math.PI * 2
        const r = initial ? 18 + this.random() * 119 : 112 + this.random() * 31
        startRoad(
          route,
          player.x + Math.cos(theta) * r,
          player.z + Math.sin(theta) * r,
          Math.floor(this.random() * 4),
          this.random() < 0.58 ? 2 : 5.6,
          this.random,
          c.actor.d
        )
      }
      const d = dist2(route, player)
      if (d < (initial ? 13 : 82) ** 2 || d > 152 ** 2 || !this.space.canSpawn(c.actor, route)) continue
      if (
        this.cars.some(
          (q) =>
            q !== c &&
            q.actor.active &&
            dist2(route, q.actor) < Math.max(57, ((q.actor.d + c.actor.d) * 0.5 + 3.1) ** 2)
        )
      )
        continue
      c.actor.reset(route)
      c.cruise = (8 + this.random() * 6.6) * (vehicleFor(c.actor).heavy ? 0.71 : 1)
      c.steer = c.delay = c.blocked = 0
      // A new driver may be joining a queue or yielding to a turn. Give
      // them enough stopping distance even when the approach has a green.
      const brake = approachSpeed(route, c.actor.d)
      const v = forward(route.yaw, Math.min(brake, trafficSpeed(route, time, c.cruise, c.actor.d)) * 0.82)
      c.actor.body.setLinearVelocity({ x: v.x, y: v.z })
      return
    }
    c.actor.active = false
  }
  changeLane(c: (typeof this.cars)[number]) {
    const q = c.path
    if (q.distance > -19 || c.delay || Math.abs(q.avoid) > 0.05 || (q.dir % 2 && q.junction.z === 100))
      return false
    const lane = q.lane < 3.8 ? 5.6 : 2
    const delta = lane - q.lane
    // Survey from behind our rear bumper through the front of the passing lane.
    if (!this.space.fits(local(q, delta, -5.5), c.actor.w + 0.66, 22 + c.actor.d, q.yaw, false, 0, c.actor))
      return false
    c.delay = 3.7
    mergeLane(q, lane)
    return true
  }
  drive(c: (typeof this.cars)[number], dt: number, time: number) {
    const a = c.actor,
      q = c.path
    if (!a.hp || a.stunned) {
      a.seek(0, 0, 5.8, dt)
      c.braking = true
      return
    }
    const heavy = vehicleFor(a).heavy
    const speed = a.longitudinal
    const forwardX = -Math.sin(a.yaw),
      forwardZ = -Math.cos(a.yaw)
    let target = trafficSpeed(q, time, c.cruise, a.d)
    if (heavy && q.turn && q.distance > -17) target = Math.min(target, q.turn > 0 ? 3.2 : 4.35)
    // Compare front bumpers at the stop line so a waiting truck has equal
    // priority. Once a driver enters, hold conflicting traffic until clear.
    if (q.distance < -12 && q.distance > -38) {
      const ours = q.distance + stopDistance(a.d)
      const exit = q.turn && q.distance > -25 ? turnExit(q) : null
      for (const other of this.cars) {
        const path = other.path,
          b = other.actor
        if (other === c || !b.active) continue
        // A queue around the corner is invisible to the forward probe.
        // Leave the intersection clear until there is room on the far side.
        if (exit && b.speed < 2.5) {
          const dx = b.x - exit.x,
            dz = b.z - exit.z
          const front = Math.abs(exit.horizontal ? dx : dz),
            side = Math.abs(exit.horizontal ? dz : dx)
          if (front < (a.d + b.d) * 0.5 + 1 && side < (a.w + b.w) * 0.5 + 0.2) {
            target = Math.min(target, approachSpeed(q, a.d))
            break
          }
        }
        if (b.reserved || q.junction.x !== path.junction.x || q.junction.z !== path.junction.z) continue
        const crossing = path.dir % 2 !== q.dir % 2
        if (!crossing && compatibleLanes(q, path)) continue
        const inside = path.distance >= -12
        if (inside && dist2(b, q.junction) > 17 ** 2) continue
        const theirs = path.distance + stopDistance(b.d)
        const first = theirs > ours || (theirs === ours && this.cars.indexOf(c) > this.cars.indexOf(other))
        if (inside || (!crossing && first)) {
          target = Math.min(target, approachSpeed(q, a.d))
          break
        }
      }
    }
    // Left turns cross the rails. Trucks can also swing across the track
    // on a tight right turn, so allow time for their entire body to clear.
    if (
      q.junction.z === 100 &&
      q.distance > -39 &&
      q.distance < 1 - stopDistance(a.d) &&
      (q.turn ? heavy || q.turn < 0 : q.dir % 2 === 0)
    ) {
      for (const t of this.trams) {
        if (!t.actor.active) continue
        const reach = t.actor.d * 0.5 + 7
        const approach = (q.junction.x - t.actor.x) * t.dir
        const clearance = q.turn ? (heavy ? 72 : 46) : heavy ? 46 : 32
        if (approach > -reach && approach < reach + clearance) {
          target = Math.min(target, approachSpeed(q, a.d))
          break
        }
      }
    }
    const red = target < 1
    let pass = false,
      nearest = Infinity
    c.delay = Math.max(0, c.delay - dt)
    this.space.each(a.x - 26, a.z - 26, a.x + 26, a.z + 26, (other) => {
      if (other === a || other.floor || other.prop) return true
      const dx = other.x - a.x,
        dz = other.z - a.z
      const ahead = dx * forwardX + dz * forwardZ,
        side = dz * forwardX - dx * forwardZ
      if (ahead < 0 || ahead > 26) return true
      // Account for the entire length of a bus crossing our lane without
      // treating a parallel vehicle in the next lane as an obstacle.
      const angleDifference = a.yaw - other.yaw
      const sin = Math.abs(Math.sin(angleDifference)),
        cos = Math.abs(Math.cos(angleDifference))
      const halfWidth = other.round ? other.w / 2 : (other.w * cos + other.d * sin) / 2
      const halfLength = other.round ? other.d / 2 : (other.d * cos + other.w * sin) / 2
      // Look ahead for a pedestrian heading into this lane. Someone
      // walking away along the kerb needs only the physical clearance.
      const drift = other.person ? other.velocity.y * forwardX - other.velocity.x * forwardZ : 0
      const lateralMargin = side * drift < 0 ? Math.min(1.7, Math.abs(drift) * 0.57) : 0
      const margin = other.person && !lateralMargin ? 0.045 : 0.14 + lateralMargin
      if (Math.abs(side) > halfWidth + a.w * 0.5 + margin) return true
      if (!other.person && !other.motor && other.w * other.d > 18) return true
      // The clear route after a bend can diverge from the current heading.
      if (q.turn && q.distance > -13 && other.motor && ahead > 6.8 && Math.abs(angle(angleDifference)) > 0.72)
        return true
      if (ahead < halfLength + a.d * 0.33 && Math.abs(side) > halfWidth + a.w * 0.4) return true
      const gap = ahead - a.d * 0.5 - halfLength - 1.25
      const closing = other.motor ? Math.max(0, other.velocity.x * forwardX + other.velocity.y * forwardZ) : 0
      // Only pass a parked vehicle or a wreck if it is our immediate
      // obstacle. Hold formation behind traffic waiting at a light.
      if (gap < nearest) {
        nearest = gap
        const parked = (other.kind === 'dacia' || other.reserved) && other.speed < 2
        pass = other.motor && !red && (parked || !other.hp) && gap < 22
      }
      // Reserve stopping distance even if the obstacle itself is approaching.
      const follow = Math.sqrt(Math.max(0, closing ** 2 + 11 * gap))
      target = Math.min(target, follow)
      return true
    })
    if (!red && speed < 0.54 && target < 1.6) c.blocked += dt
    else c.blocked = 0
    // Leave room to steer into the passing lane once it clears.
    if (pass && q.distance < -19 && Math.abs(q.avoid) < 0.05 && !this.changeLane(c)) {
      target = Math.min(target, Math.sqrt(Math.max(0, nearest - 8.5) * 11))
    }
    // Faster drivers use a shallower angle to merge without overshooting.
    // Once stopped, keep the target where the steering can still reach it.
    const lateral = clamp(speed * 0.32, 0, 2.1) * dt
    q.avoid += clamp(-q.avoid, -lateral, lateral)
    // Project on the lane tangent, not absolute distance. A sideways impact
    // must not send the cursor backwards down the previous street.
    const tangent = forward(q.yaw, 1)
    const ahead = (q.x - a.x) * tangent.x + (q.z - a.z) * tangent.z
    const progress = a.velocity.x * tangent.x + a.velocity.y * tangent.z
    advanceRoad(q, clamp(progress + (0.55 - ahead) * 4.5, 0, 28) * dt, this.random)
    const look = local(q, 0, -clamp(1.43 + Math.max(0, speed) * 0.16, 1.43, 3.8))
    const desiredYaw = Math.atan2(a.x - look.x, a.z - look.z)
    const change = angle(desiredYaw - a.yaw)
    if (Math.abs(change) > 0.75) target = Math.min(target, 3.6)
    if (c.blocked > 1.8 && Math.abs(change) > 0.16) {
      // A stalled turn can clear its corner at walking pace. The world still
      // resolves each contact so two queued vehicles cannot cross.
      const nose = local(a, 0, -a.d * 0.5 - 0.4)
      if (this.space.fits(nose, a.w + 0.1, 0.8, a.yaw, false, 0, a)) target = 1.6
    }
    c.braking = speed > target + 0.65 || Math.abs(target) < 0.51
    c.steer = clamp(-change * 1.8, -1, 1)
    const vel = forward(a.yaw, target)
    a.seek(vel.x, vel.z, c.braking ? 11.8 : heavy ? 4.1 : 6.7, dt)
    const turnLimit = heavy ? 1.18 : 1.84
    const omega = clamp(-change * 4.85, -turnLimit, turnLimit) * clamp(a.speed / 1.7, 0, 1)
    a.body.setAngularVelocity(
      a.body.getAngularVelocity() + (omega - a.body.getAngularVelocity()) * (1 - Math.exp(-dt * 11))
    )
  }
  spawnWalker(p: (typeof this.walkers)[number], player: Pose, index: number, initial: boolean) {
    p.inset = 9.9 + this.random() * 1.35
    p.step = this.random() > 0.5 ? 1 : -1
    p.pace = 1.04 + this.random() * 0.72
    p.wait = p.avoid = 0
    p.crossing = false
    for (let i = 0; i < 38; i++) {
      const theta = this.random() * Math.PI * 2,
        radius = initial ? 7 + this.random() * 76 : 85 + this.random() * 28
      let x = player.x + Math.cos(theta) * radius,
        z = player.z + Math.sin(theta) * radius
      if (initial && index < 6 && i === 0) {
        x = grid(player.x) + (index % 2 ? -10 : 10)
        z = player.z - 6 - index * 6.1
      }
      const cx = (p.block.x = clamp(Math.floor(x / 100) * 100 + 50, -350, 350))
      const cz = (p.block.z = clamp(Math.floor(z / 100) * 100 + 50, -350, 350))
      const r = 50 - p.inset,
        side = Math.abs(x - cx) > Math.abs(z - cz)
      const pose = {
        x: cx + (side ? Math.sign(x - cx) * r : clamp(x - cx, -r, r)),
        z: cz + (side ? clamp(z - cz, -r, r) : Math.sign(z - cz) * r),
        yaw: 0,
      }
      p.corner = side ? (x > cx ? 2 : 0) : z > cz ? 3 : 1
      if (p.step < 0) p.corner = (p.corner + 3) % 4
      pose.yaw = Math.atan2(pose.x - cx - squareX[p.corner] * r, pose.z - cz - squareZ[p.corner] * r)
      if (
        dist2(pose, player) < (initial ? 4 : 68) ** 2 ||
        dist2(pose, player) > 108 ** 2 ||
        !this.space.canSpawn(p.actor, pose)
      )
        continue
      p.actor.reset(pose)
      return
    }
    p.actor.active = false
  }
  walk(p: (typeof this.walkers)[number], player: Actor, dt: number, time: number, free: boolean) {
    const a = p.actor,
      r = 50 - p.inset
    const dx = squareX[p.corner],
      dz = squareZ[p.corner]
    const tx = p.block.x + dx * r,
      tz = p.block.z + dz * r
    if (Math.hypot(tx - a.x, tz - a.z) < 0.48) {
      const x = p.block.x + dx * 50,
        z = p.block.z + dz * 50
      const phase = lightPhase(time, x, z)
      const acrossX = phase >= 10 && phase < 12 && Math.abs(x) < 400
      const acrossZ = phase < 2 && Math.abs(z) < 400 && z !== 100
      if (!p.crossing && (acrossX || acrossZ) && this.random() < 0.68) {
        if (acrossX) p.block.x += dx * 100
        else p.block.z += dz * 100
        p.corner ^= acrossX ? 1 : 3
        p.step *= -1
        p.crossing = true
      } else {
        p.crossing = false
        p.corner = (p.corner + p.step + 4) % 4
        p.wait = this.random() < 0.31 ? this.random() * 3 + 0.6 : 0
      }
    }
    const near = dist2(a, player)
    if (player.motor && player.speed > 5 && near < 52) a.panic = 2.2
    p.wait = Math.max(0, p.wait - dt)
    p.avoid = Math.max(0, p.avoid - dt)
    p.dancing = free && !p.crossing && dist2(a, sites.brief) < 440 && !a.panic
    const watch = player.person && near < 2.1 && !p.crossing
    let speed = p.dancing ? 0 : a.panic ? 4.7 : p.crossing ? 3.15 : watch || p.wait ? 0 : p.pace
    let yaw = a.panic
      ? Math.atan2(player.x - a.x, player.z - a.z)
      : watch
        ? Math.atan2(a.x - player.x, a.z - player.z)
        : Math.atan2(a.x - tx, a.z - tz)
    if (speed > 0 && !p.avoid) {
      const next = local({ x: a.x, z: a.z, yaw }, 0, -1.05)
      const hit = this.space.trace({ ...a, y: 0.6 }, { ...next, y: 0.6 }, 0, (o) => o === a, 0.35).actor
      if (hit) {
        p.avoid = 0.65
        const side = local({ x: a.x, z: a.z, yaw }, 1.06, 0)
        p.side = this.space.fitsPerson(side, 0, a) ? -1 : 1
        if (hit.motor && hit.speed > 2) speed = 0
      }
    }
    if (p.avoid) yaw += p.side * 1.25
    a.walk(yaw, speed, dt)
  }
  // The garage chase begins in formation, with an open road ahead of the driver.
  lineup(car: Actor) {
    // Both patrol Dacias lead the larger vans. Reserve every slot before
    // local traffic spawns, leaving the first junction to the driver.
    const offsets = [-4.1, 0, 3.8, -2.6, 2.4]
    const distances = [36, 44, 39, 20, 24]
    this.patrols.slice(OFFICERS, CONVOY).forEach((a, i) => {
      for (let d = distances[i]; d < 110; d += 8) {
        const pose = { ...local(car, offsets[i], d), yaw: car.yaw }
        if (!this.space.canSpawn(a, pose)) continue
        a.reset(pose)
        this.dispatch.units.push(a)
        break
      }
    })
  }
  deploy(a: Actor, index: number, p: Pose) {
    for (let attempt = 0; attempt < 14; attempt++) {
      const nearX = grid(p.x),
        nearZ = grid(p.z)
      const vertical = Math.abs(p.x - nearX) < Math.abs(p.z - nearZ)
      const side = (index + attempt) % 2 ? 1 : -1
      const along =
        (vertical ? p.z : p.x) +
        ((index + Math.floor(attempt / 2)) % 2 ? 1 : -1) * ((a.motor ? 31 : 16) + index * 2.6 + attempt * 2.1)
      const lane = side * (a.motor ? 2.45 : 10.45)
      const pose = { x: vertical ? nearX + lane : along, z: vertical ? along : nearZ + lane, yaw: 0 }
      pose.yaw = Math.atan2(pose.x - p.x, pose.z - p.z)
      if (Math.max(Math.abs(pose.x), Math.abs(pose.z)) > 406 || !this.space.canSpawn(a, pose)) continue
      a.reset(pose)
      return
    }
    a.active = false
  }
  chase(
    a: Actor,
    player: Actor,
    stars: number,
    dt: number,
    time: number,
    strike: (a: Actor) => void,
    slot: number
  ) {
    if (!a.hp || a.stunned || a.down) {
      a.punch = 0
      a.seek(0, 0, 9, dt)
      return 0
    }
    if (this.dispatch.reserves.cover(a, dt)) return 0
    const margin = a.motor ? 6.25 : 11.6
    const d = distance(a, player)
    if (player.person && (player.fall || player.down || player.fallen) && d < 11) {
      a.punch = 0
      if (a.motor) {
        const nose = forward(a.yaw, 1)
        const direction = (a.x - player.x) * nose.x + (a.z - player.z) * nose.z > 0 ? 1 : -1
        const v = d < 5.2 ? 2.85 * direction : 0
        a.body.setAngularVelocity(0)
        a.seek(nose.x * v, nose.z * v, 20, dt)
      } else {
        const away = Math.atan2(player.x - a.x, player.z - a.z)
        a.walk(away, d < 3.1 ? 2.45 : 0, dt, away + Math.PI)
      }
      return 0
    }
    const clear =
      d < 9 &&
      !this.space.trace(
        { ...a, y: 1.12 },
        { ...player, y: 1.12 + player.lift },
        0,
        (o) => o === a || o === player || o.person
      ).actor
    const fix = this.dispatch.target(a, player, slot)
    // Officers can leave the grid to cross a forecourt. A lane-centre
    // target alone can strand a patrol at the same corner indefinitely.
    const approach =
      !directRoad(a, fix, margin) &&
      distance(a, fix) < (a.motor ? 25 : 40) &&
      !this.space.trace(
        { x: a.x, z: a.z, y: 0.63 },
        { x: fix.x, z: fix.z, y: 0.63 },
        0,
        (o) => o === a || o === fix || o.person,
        a.w * 0.43
      ).actor
    const target = clear ? player : approach ? fix : pursuitTarget(a, fix, margin)
    const tailing = target === player
    const gap = distance(a, target)
    const extra = Math.max(0, stars - 2)
    const cruiser = a.kind === 'car'
    const boost = player.motor ? extra * (cruiser ? 4.1 : 1.63) : 0
    let speed = a.motor ? (cruiser ? 16.9 : 14) + stars * 1.74 + boost : 3.5 + stars * 0.31 + extra * 0.25
    if (a.motor && player.motor && tailing && extra) {
      // Match the car's closing speed before contact. A driver braking
      // early can force an overshoot without being launched down the road.
      const outward = ((player.x - a.x) * player.velocity.x + (player.z - a.z) * player.velocity.y) / (gap || 1)
      const closing = Math.max(0, outward) + (stars === 5 ? 5.5 : 3.8)
      speed = Math.min(speed, Math.sqrt(closing * closing + Math.max(0, gap - (a.d + player.d) / 2) * 24))
    } else if (tailing || target === fix)
      speed = Math.min(
        speed,
        Math.max(0, gap - (a.motor ? (player.motor ? 2 : 4.3) : player.motor ? 2.5 : 0.92)) * 3.4
      )
    const holdBack = player.motor && stars < 4 && player.speed < 3.6
    const stopAt = holdBack ? (a.d + player.d) * 0.5 + 1.12 : 5.8
    if (a.motor) {
      // On foot the inspectors move in while the cars cover the kerb.
      // Braking must start on the approach, before the final corner.
      // A low-alert patrol boxes in a stopped car, even when the target
      // changes from a person to a seated driver part-way through braking.
      if ((!player.motor || holdBack) && d < (extra ? 52 : 31))
        speed = Math.min(speed, Math.sqrt(Math.max(0, d - stopAt) * 15))
      this.dispatch.steer(a, target, slot, tailing ? player : null, speed, dt, fix)
    } else {
      if (!player.motor && clear && d < 1.53 && time > a.nextAttack && !a.punch) {
        a.punch = 0.001
        a.nextAttack = time + 1.5 + this.random() * 0.7
      }
      if (a.punch) {
        const prev = a.punch
        a.punch += dt * 1.7
        if (prev < 0.46 && a.punch >= 0.46 && d < 1.8 && clear && !player.motor && player.lift < 0.85) strike(a)
        if (a.punch >= 1) a.punch = 0
      }
      const heading = Math.atan2(a.x - target.x, a.z - target.z)
      const flank = tailing && player.person ? this.dispatch.onFoot(a, player, slot, gap) : target
      let course = Math.atan2(a.x - flank.x, a.z - flank.z)
      if (gap > 2.5 && d < 36) {
        const point = local({ x: a.x, z: a.z, yaw: course }, 0, -1.2)
        const hit = this.space.trace(
          { ...a, y: 0.55 },
          { ...point, y: 0.55 },
          0,
          (o) => o === a || o === player,
          0.34
        ).actor
        if (hit) {
          const side = local({ x: a.x, z: a.z, yaw: course }, 1, 0)
          course += this.space.fitsPerson(side, 0, a) ? -1.42 : 1.42
        }
      }
      a.walk(course, speed, dt, heading)
    }
    const reach = a.motor ? (holdBack ? stopAt + 3.1 : 7.4) : player.motor ? 3.8 : 3.4
    if (!clear || (a.motor && !player.motor)) return 0
    return (
      clamp((reach - d) / (a.motor ? 3.5 : 2.5), 0, 1) * clamp(1 - player.speed / (player.motor ? 9 : 5), 0, 1)
    )
  }

  private assigned(a: Actor, index: number, stars: number, driving: boolean) {
    if (index >= CONVOY) return this.dispatch.reserves.deployed && a.active && stars >= 3
    if (a.kind === 'car') return index === OFFICERS + VANS ? stars >= 2 || driving : stars >= 4
    if (a.kind === 'van') return index - OFFICERS < stars - 2
    return index < stars && (stars > 1 || !driving)
  }

  update(
    dt: number,
    time: number,
    player: Actor,
    stars: number,
    free: boolean,
    strike: (a: Actor) => void,
    selected?: Actor,
    waiting = false
  ) {
    for (const t of this.trams) {
      const a = t.actor
      if (!a.active) continue
      const gap = (t.stop - a.x) * t.dir
      if (gap < 0.7) {
        t.wait = 2.5
        if (Math.abs(t.stop) >= 390) t.dir *= -1
        t.stop = clamp(t.stop + 198 * t.dir, -396, 396)
      }
      t.wait = Math.max(0, t.wait - dt)
      const speed = t.wait || !a.hp || a.stunned ? 0 : Math.min(11, Math.sqrt(Math.max(0, gap) * 6.5))
      a.seek(speed * t.dir, clamp((100 + 2 * t.dir - a.z) * 2, -1.6, 1.6), 4.6, dt)
    }
    this.cars.forEach((c, i) => {
      if (c.actor.reserved) {
        if (c.actor === selected) return
        if (
          c.actor === this.takeover?.car ||
          dist2(c.actor, player) <= 158 ** 2 ||
          this.drivers.get(c.actor)?.actor.active
        ) {
          c.actor.seek(0, 0, 16, dt)
          if (c.actor === this.takeover?.car)
            c.actor.body.setAngularVelocity(c.actor.body.getAngularVelocity() * Math.exp(-14 * dt))
          return
        }
        c.actor.reserved = false
      }
      if (!c.actor.active || dist2(c.actor, player) > 158 ** 2) this.spawnCar(c, player, i, !c.actor.active, time)
      if (c.actor.active) this.drive(c, dt, time)
    })
    this.walkers.forEach((p, i) => {
      if (!p.actor.active || dist2(p.actor, player) > 116 ** 2) this.spawnWalker(p, player, i, !p.actor.active)
      if (p.actor.active) this.walk(p, player, dt, time, free)
    })
    for (const p of this.drivers.values()) {
      if (!p.actor.active) continue
      if (dist2(p.actor, player) > 116 ** 2) p.actor.active = false
      else this.walk(p, player, dt, time, free)
    }
    this.pursuers.length = 0
    if (waiting || time < this.regroup) return 0
    let pressure = 0
    const team = this.dispatch.units
    team.length = 0
    this.patrols.forEach((a, i) => {
      const wanted = !player.floor && stars > 0 && this.assigned(a, i, stars, player.motor)
      if (!wanted) {
        if (a.active && (dist2(a, player) > (a.motor ? 157 : 100) ** 2 || player.floor)) a.active = false
        if (a.active) {
          const retreat = Math.atan2(player.x - a.x, player.z - a.z)
          if (a.person) a.walk(retreat, 2.1, dt)
          else this.dispatch.dismiss(a, dt)
        }
        return
      }
      // Unlike ambient traffic, active patrols never recycle into the road
      // ahead. Units left behind must drive to the last reported position.
      if (!a.active) this.deploy(a, i, this.dispatch.searching ? this.dispatch.last : player)
      if (!a.active) return
      team.push(a)
    })
    this.dispatch.update(player, stars, dt, time)
    team.forEach((a, i) => {
      if (a.hp > 0 && !a.fallen && !a.stunned) this.pursuers.push(a)
      pressure = Math.max(pressure, this.chase(a, player, stars, dt, time, strike, i))
    })
    return pressure
  }
}
