import { Dacia1310, DaciaRally, registration, roadSlot, roadSlots, vanStyle, vehicleFor } from '../fleet.ts'
import { borgoExits, passExits } from './capital.ts'
import { CITY, outingBerth, Roster } from './roster.ts'
import { doorPoint, type Transfer } from '../motor.ts'
import { Takeover } from '../takeover.ts'
import { PatrolFire } from '../combat/patrol-fire.ts'
import { runDown } from './arrival.ts'
import { offCamera } from './visibility.ts'
import { gather } from '../dynamics/pull.ts'
import { inCapital } from '../outer-capital.ts'
import { avenuePursuit } from './capital-patrol.ts'
import { rightOfWay } from './priority.ts'
import { Aftermath } from './aftermath.ts'
import { deployOuter, OrbitalTraffic, outerPursuit, outside } from './orbital.ts'
import { Dispatch } from './dispatch.ts'
import { PassTraffic } from './pass-traffic.ts'
import { passCourse } from '../carpati/motoring/course.ts'
import { borgoCourse } from '../borgo/course.ts'
import { courseAt } from './courses.ts'
import { deployPass, followPatrol, passPursuit } from './pass-patrol.ts'
import { type Physics, type Actor } from '../physics.ts'
import { angle, clamp, distance, forward, local, pos, sites, type Pose } from '../world.ts'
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

// One chassis per civilian registration. See car() for the way to find one.
export const CARS = roadSlots,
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
const pedestrian = (space: Physics, seed: number, police = false) => ({
  actor: space.actor(police ? 'inspector' : 'walker'),
  block: pos(0, 0),
  corner: 0,
  step: 1,
  inset: 10,
  pace: 1,
  wait: 0,
  crossing: false,
  dancing: false,
  period: false,
  phase: seed * 0.78,
  avoid: 0,
  side: 1,
})

export type StreetCar = Traffic['cars'][number]
export type PatrolType = 'van' | 'cruiser'

// On a wide avenue the inspector can step around the end of the car
// and approach a door, leaving the bonnet clear if the driver pulls off.
function toWindow(a: Actor, car: Actor, slot: number) {
  const c = Math.cos(car.yaw),
    s = Math.sin(car.yaw)
  const x = (a.x - car.x) * c - (a.z - car.z) * s
  const z = (a.x - car.x) * s + (a.z - car.z) * c
  const side = Math.sign(x) || (slot % 2 ? 1 : -1)
  if (Math.abs(z) > car.d * 0.5 - 0.2 && Math.abs(x) < car.w * 0.5 + 0.66) {
    const corner = car.d * 0.5 + 1.07 + Math.min(1.7, car.speed * 0.43)
    return local(car, side * (car.w * 0.5 + 1.3), Math.sign(z) * corner)
  }
  return doorPoint(car, side)
}

/** Waypoints feed steering controllers. Only the physics solver changes an
 * actor's position on the street, including during a swerve or pile-up. */
export class Traffic {
  cars
  walkers
  readonly roster: Roster
  readonly drivers = new Map<Actor, ReturnType<typeof pedestrian>>()
  trams
  patrols
  readonly roadVehicles
  stationed = false
  stagedVan: Actor | null = null
  readonly dispatch: Dispatch
  readonly sidearms = new PatrolFire()
  regroup = 0
  engines
  pursuers: Actor[] = []
  takeover: Takeover | null = null
  private readonly orbital: OrbitalTraffic
  private readonly highways: readonly PassTraffic[]
  readonly aftermath: Aftermath
  /** Wrecked patrols taken off the road. No other comes in their place
   * before the chase is over. */
  private readonly towed = new Set<Actor>()
  private nextStrike = 0
  private seed = 0x794c9121
  private random = () => (this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0) / 4294967296
  constructor(
    readonly space: Physics,
    private readonly boarding?: () => Transfer | null
  ) {
    this.orbital = new OrbitalTraffic(space)
    this.highways = [
      new PassTraffic(passCourse, space, this.orbital, passExits),
      new PassTraffic(borgoCourse, space, this.orbital, borgoExits),
    ]
    this.aftermath = new Aftermath(
      space,
      (a) => this.highways.some((road) => road.parked(a)),
      (a) => this.highways.some((road) => road.carries(a))
    )
    this.cars = Array.from({ length: CARS }, (_, i) => ({
      actor: space.actor('car', undefined, 0, registration(i)),
      path: lanePose(),
      cruise: 0,
      braking: false,
      steer: 0,
      delay: 0,
      blocked: 0,
    }))
    this.roster = new Roster(this.cars)
    this.walkers = Array.from({ length: WALKERS }, (_, i) => pedestrian(space, i))
    this.trams = [-1, 1].map((dir) => ({ actor: space.actor('tram'), dir, stop: dir * 99, wait: 0 }))
    this.patrols = Array.from({ length: PATROLS }, (_, i) =>
      i < OFFICERS
        ? space.actor('inspector')
        : i < OFFICERS + VANS
          ? space.actor('van', undefined, 0, vanStyle)
          : space.actor('car', undefined, 0, 8)
    )
    this.dispatch = new Dispatch(space, this.patrols.slice(CONVOY))
    this.roadVehicles = [...this.cars.map((c) => c.actor), ...this.patrols.slice(OFFICERS)]
    this.engines = [...this.roadVehicles, ...this.trams.map((t) => t.actor)]
    this.reset()
  }
  /** The one chassis that carries this registration, parked or on the road. */
  car(style: number): Actor {
    return this.cars[roadSlot(style)].actor
  }
  reset(clearParking = false) {
    this.cancelTakeover()
    this.stationed = false
    this.stagedVan = null
    for (const driver of this.drivers.values()) driver.actor.active = false
    this.dispatch.reset()
    this.sidearms.reset()
    this.orbital.reset()
    for (const road of this.highways) road.reset()
    this.roster.reset()
    this.aftermath.reset()
    this.towed.clear()
    this.nextStrike = 0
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
  // The second patrol watches the AFI gate until it receives a call. Its
  // chassis is the same one dispatch can send and the player can drive.
  get watch() {
    return this.patrols[CONVOY - 1]
  }
  station() {
    const pose = { x: -294.4, z: 231.8, yaw: Math.PI - 0.145 }
    if (this.watch.reserved || !this.space.canSpawn(this.watch, pose)) return
    this.watch.reset(pose)
    this.stationed = true
  }
  /** Stage a mission vehicle only from the off-duty pool. No active pursuit,
   * driver transfer or player vehicle may be moved by a job start. */
  stationVan(pose: Pose): Actor | null {
    if (this.stagedVan) return this.stagedVan
    const van = this.patrols
      .slice(OFFICERS, OFFICERS + VANS)
      .reverse()
      .find((a) => !a.active && !a.reserved)
    if (!van || !this.space.canSpawn(van, pose)) return null
    van.reset(pose)
    this.stagedVan = van
    return van
  }
  dismissVan() {
    this.stagedVan = null
  }
  patrolType(car: Actor): PatrolType | false {
    return car.motor && this.patrols.includes(car) && (car.kind === 'van' ? 'van' : 'cruiser')
  }
  restorePatrol(type: PatrolType) {
    return type === 'van' ? this.patrols[OFFICERS] : this.watch
  }
  /** One driver per traffic slot. Create their pedestrian body on first use
   * so even a crowded street never needs to give up a bystander. */
  reserveDriver(car: Actor, side = -1) {
    let driver = this.drivers.get(car)
    if (!driver) {
      driver = pedestrian(this.space, car.style, !!this.patrolType(car))
      driver.actor.active = false
      this.drivers.set(car, driver)
    }
    driver.wait = driver.avoid = 0
    driver.crossing = driver.dancing = false
    const scale = (value: number) => clamp(Math.floor(value / 100) * 100 + 50, -350, 350)
    driver.block = pos(scale(car.x), scale(car.z))
    car.reserved = true
    this.takeover = new Takeover(car, driver.actor, side)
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
    car.protectDoor(this.takeover!.side)
    if (car === this.watch) this.stationed = false
    if (car === this.stagedVan) this.dismissVan()
    person.reset(p)
    person.reaction = p.reaction
    const police = person.kind === 'inspector'
    person.stunned = police ? 1.15 : 0.1
    const v = forward(p.yaw, 1)
    person.shove(v.x, v.z, 2.45)
    person.panic = police ? 0 : 4.8
    if (!police && !this.highways.some((road) => road.dismount(person))) this.orbital.dismount(person)
    this.takeover = null
  }

  // A reserved car is controlled by one driver at a time. Only recycle
  // an abandoned chassis once both the car and its old driver are distant.
  private held(a: Actor, selected: Actor | undefined, player: Actor, dt: number) {
    if (!a.reserved) return false
    if (a === selected) return true
    if (a !== this.takeover?.car && dist2(a, player) > 158 ** 2 && !this.drivers.get(a)?.actor.active) {
      a.reserved = false
      // Recycle a civilian through the normal distant spawn path. Marking
      // one inactive would be interpreted as a fresh street at game start.
      if (this.patrols.includes(a)) a.active = false
      return false
    }
    if (a.adrift) return true
    a.seek(0, 0, a === this.takeover?.car ? 21 : 16, dt)
    a.body.setAngularVelocity(a.body.getAngularVelocity() * Math.exp(-14 * dt))
    return true
  }

  private giveWay(a: Actor, dt: number) {
    const entry = this.boarding?.()
    const car = this.takeover?.car ?? (entry?.entering && entry.target?.claimed ? entry.target : null)
    if (!car || a.stunned || a.down || a.fall) return false
    const open = this.takeover?.side ?? entry!.side
    const door = doorPoint(car, open)
    if (dist2(a, door) > 2.4 ** 2) return false
    const side = local(car, -open, vehicleFor(car).doorZ)
    const yaw = Math.atan2(side.x - a.x, side.z - a.z)
    a.punch = 0
    a.walk(yaw, 3.8, dt, yaw + Math.PI)
    return true
  }

  // The other patrols still surround the car and track the player. Brake
  // a little early while their colleague is getting out so they don't
  // drive through the open door and knock the entire queue sideways.
  private coverDoor(a: Actor, player: Actor, dt: number) {
    const entry = this.boarding?.()
    if (!entry?.entering || !entry.target?.claimed) return false
    const car = entry.target
    // Leave room for one following unit to brake as well.
    const clearance = 2.45 + a.d + (a.d + car.d) / 2 + (a.speed * a.speed) / 38
    if (dist2(a, car) > clearance ** 2 && dist2(a, player) > (clearance - 1) ** 2) return false
    a.seek(0, 0, 21, dt)
    a.body.setAngularVelocity(a.body.getAngularVelocity() * Math.exp(-14 * dt))
    return true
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
  drive(c: (typeof this.cars)[number], dt: number, time: number, siren?: Actor) {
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
    const priority = rightOfWay(a, siren, this.space, q.lane < 3.8 ? 3.6 : -3.6)
    if (priority.pullOver) this.changeLane(c)
    target = Math.min(target, priority.speed)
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
        const parked =
          (other.kind === 'dacia' ||
            other.reserved ||
            (this.stationed && other === this.watch) ||
            other === this.stagedVan) &&
          other.speed < 2
        pass = other.motor && !red && (parked || other.disabled) && gap < 22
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
    c.braking = speed > target + 0.65 || Math.abs(target) < 0.51 || speed > priority.speed + dt
    c.steer = clamp(-change * 1.8, -1, 1)
    const vel = forward(a.yaw, gather(a, target, dt))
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
        (p.actor.dead && !offCamera(player, pose, false)) ||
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
  private hike(p: Traffic['walkers'][number], player: Actor, dt: number) {
    for (const road of this.highways) if (road.walk(p, player, dt)) return true
    return false
  }
  deploy(a: Actor, index: number, p: Pose, camera: Pose = p) {
    const road = courseAt(p)
    if (road) return deployPass(road, this.space, a, index, p, camera)
    if (outside(p)) {
      // When someone is climbing in, approach from the tail of the car
      // instead of trapping the driver before the door has even closed.
      const car = this.takeover?.car
      return deployOuter(this.space, a, index, car && a.motor && !inCapital(p) ? car : p, camera)
    }
    const reinforcement = a.person && this.patrols.some((unit) => unit.dead)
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
      if (reinforcement && !offCamera(camera, pose, false)) continue
      if (Math.max(Math.abs(pose.x), Math.abs(pose.z)) > 406 || !this.space.canSpawn(a, pose)) continue
      if (a.motor && runDown(this.space, a, pose)) continue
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
      if (a.motor) a.skid(dt)
      else a.seek(0, 0, 9, dt)
      return 0
    }
    if (this.dispatch.reserves.cover(a, dt)) return 0
    const aim = this.sidearms.aim
    if (aim?.officer === a) {
      a.walk(0, 0, dt, Math.atan2(a.x - aim.mark.x, a.z - aim.mark.z))
      return 0
    }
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
    const mountain = passPursuit(this.space, a, fix, slot)
    // Officers can leave the grid to cross a forecourt. A lane-centre
    // target alone can strand a patrol at the same corner indefinitely.
    const approach =
      (mountain ? !mountain.bend?.hold : !directRoad(a, fix, margin)) &&
      distance(a, fix) < (mountain ? (a.motor ? 17 : 22) : a.motor ? 25 : 40) &&
      !this.space.trace(
        { x: a.x, z: a.z, y: 0.63 },
        { x: fix.x, z: fix.z, y: 0.63 },
        0,
        (o) => o === a || o === fix || o.person,
        a.w * 0.43
      ).actor
    const target = clear
      ? player
      : approach
        ? fix
        : mountain
          ? mountain.target
          : outside(a) || outside(fix)
            ? (avenuePursuit(this.space, a, fix, slot) ?? outerPursuit(a, fix, slot))
            : pursuitTarget(a, fix, margin)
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
        Math.max(0, gap - (a.motor ? (player.motor ? 2 : 4.3) : player.motor ? 2.5 : 1.27)) * 3.4
      )
    const holdBack = player.motor && stars < 4 && player.speed < 3.6
    // Keep an on-foot suspect in interaction range even when the cruiser
    // stops nose-on. There is still over two metres of bumper clearance.
    const stopAt = holdBack
      ? (a.d + player.d) * 0.5 + 1.12
      : player.person && (inCapital(a) || mountain)
        ? 5.16
        : 5.8
    if (a.motor) {
      if (player.person && this.orbital.guard(a, this.dispatch.last, slot, dt)) return 0
      // On foot the inspectors move in while the cars cover the kerb.
      // Braking must start on the approach, before the final corner.
      // A low-alert patrol boxes in a stopped car, even when the target
      // changes from a person to a seated driver part-way through braking.
      if ((!player.motor || holdBack) && d < (extra ? 52 : 31))
        speed = Math.min(speed, Math.sqrt(Math.max(0, d - stopAt) * 15))
      if (player.person && d < 28) speed = this.dispatch.doorApproach(a, player, speed, !!this.takeover)
      // On a bend, aiming in a straight line at the moving suspect
      // cuts through the oncoming lane. Close the last car length by eye.
      if (
        mountain &&
        (target === mountain.target ||
          (player.person && mountain.bend?.roadside) ||
          (player.motor && player.speed > 3.6 && d > 8.5)) &&
        followPatrol(this.space, a, mountain, player, speed, dt, this.dispatch.searching)
      )
        return 0
      this.dispatch.steer(a, target, slot, tailing ? player : null, speed, dt, fix)
    } else {
      // Share a wind-up window. When a group surrounds the player, only
      // one commits at a time and the next officer leaves a way through.
      const clearToStrike = !aim || aim.duration - aim.elapsed > 0.65
      if (
        !player.motor &&
        clearToStrike &&
        clear &&
        d < 1.69 &&
        time > this.nextStrike &&
        time > a.nextAttack &&
        !a.punch
      ) {
        a.punch = 0.001
        this.nextStrike = time + 0.92 - stars * 0.035
        a.nextAttack = time + 1.5 + this.random() * 0.7
      }
      if (a.punch) {
        const prev = a.punch
        a.punch += dt * 1.32
        if (prev < 0.46 && a.punch >= 0.46 && d < 1.8 && clear && !player.motor && player.lift < 0.85) strike(a)
        if (a.punch >= 1) a.punch = 0
      }
      const heading = Math.atan2(a.x - target.x, a.z - target.z)
      let flank = tailing && player.person ? this.dispatch.onFoot(a, player, slot, gap) : target
      if (tailing && player.motor && outside(player) && d < player.d * 0.5 + 8) {
        flank = toWindow(a, player, slot)
        speed = Math.min(4.7, distance(a, flank) * 3.4)
      }
      let course = Math.atan2(a.x - flank.x, a.z - flank.z)
      if (tailing && player.person && d < 3.35) {
        const support =
          !a.punch &&
          this.dispatch.units.some(
            (other) =>
              other !== a &&
              other.person &&
              other.hp &&
              !other.stunned &&
              !other.down &&
              (other.punch || distance(other, player) < d - 0.16)
          )
        const spacing = support ? 2.43 : 1.25
        if (d < spacing - 0.08 && !a.punch) {
          course = heading + Math.PI + (slot % 2 ? 0.4 : -0.4)
          speed = Math.min(2.85, (spacing - d) * 4.5)
        } else if (a.punch) speed = Math.min(0.38, speed)
        else if (support && d < 2.76) {
          course = heading + (slot % 2 ? 1.45 : -1.45)
          speed = 1.31
        }
      }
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
    waiting = false,
    viewYaw = player.yaw,
    siren?: Actor,
    outing = false,
    rally = false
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
    this.orbital.begin(player, viewYaw)
    this.roster.update(player, outing)
    const { street } = this.roster
    for (const road of this.highways)
      road.begin(player, viewYaw, dt, rally, street, this.walkers, outing ? outingBerth : undefined)
    const door = this.takeover?.car ?? this.boarding?.()?.target
    // A claimed car keeps its brakes on after its place went to another one.
    for (const c of this.cars)
      if (c.actor.active && !street.includes(c) && !this.held(c.actor, selected, player, dt))
        c.actor.active = false
    const view = { x: player.x, z: player.z, yaw: viewYaw }
    street.forEach((c, i) => {
      if (this.held(c.actor, selected, player, dt)) return
      // An outing keeps its year on both sides of the ring. Filter only
      // unclaimed traffic: a pre-existing save can own a later model.
      if (c.actor.style === DaciaRally || (outing && !outingBerth(i))) {
        c.actor.active = false
        return
      }
      if (this.aftermath.drive(c, player, view, dt)) return
      const units = stars ? this.dispatch.units : undefined
      for (const road of this.highways) if (road.drive(c, player, dt, door, siren, units)) return
      if (this.orbital.drive(c, player, i, dt, door, siren)) return
      // Classics fill the freed city slots in ’89. Keep the loaded TX at
      // the coast and preserve the ordinary campaign's opening pattern.
      if (outing ? c.actor.style === Dacia1310 : i >= CITY) {
        c.actor.active = false
        return
      }
      if (!c.actor.active || dist2(c.actor, player) > 158 ** 2) this.spawnCar(c, player, i, !c.actor.active, time)
      if (c.actor.active) this.drive(c, dt, time, siren)
    })
    this.walkers.forEach((p, i) => {
      if (p.actor.active && p.actor.dead && dist2(p.actor, player) <= 116 ** 2) {
        p.dancing = false
        return
      }
      if (p.actor.active && this.giveWay(p.actor, dt)) return
      if (this.hike(p, player, dt)) return
      if (this.orbital.walk(p, player, i, dt, time)) return
      if (!p.actor.active || dist2(p.actor, player) > 116 ** 2) this.spawnWalker(p, view, i, !p.actor.active)
      if (p.actor.active) this.walk(p, player, dt, time, free)
    })
    for (const p of this.drivers.values()) {
      if (!p.actor.active) continue
      if (dist2(p.actor, player) > 116 ** 2) p.actor.active = false
      else if (
        !p.actor.dead &&
        p.actor.kind !== 'inspector' &&
        !this.giveWay(p.actor, dt) &&
        !this.hike(p, player, dt) &&
        !this.orbital.walk(p, player, 0, dt, time)
      )
        this.walk(p, player, dt, time, free)
    }
    this.pursuers.length = 0
    if (waiting || time < this.regroup) {
      for (const a of this.patrols) if (a.reserved) this.held(a, selected, player, dt)
      return 0
    }
    let pressure = 0,
      casualties = 0
    const team = this.dispatch.units
    team.length = 0
    if (!stars) this.towed.clear()
    this.patrols.forEach((a, i) => {
      if (this.held(a, selected, player, dt)) return
      if (a.motor && a.active && a.disabled && dist2(a, player) > 45 ** 2 && offCamera(view, a, true)) {
        a.active = false
        this.towed.add(a)
      }
      // A drive around the block must not redeploy a casualty. Keep the
      // four foot patrol slots until the chase ends and the body is out of view.
      if (a.active && a.dead) {
        if (!stars && dist2(a, player) > 100 ** 2) a.active = false
        casualties++
        return
      }
      if (a === this.stagedVan) {
        a.seek(0, 0, 16, dt)
        return
      }
      const slot = a.person ? i - casualties : i
      const wanted =
        !player.floor && stars > 0 && !this.towed.has(a) && this.assigned(a, slot, stars, player.motor)
      if (this.stationed && a === this.watch) {
        if (!wanted) {
          a.seek(0, 0, 16, dt)
          return
        }
        this.stationed = false
        if (dist2(a, player) > 158 ** 2) a.active = false
      }
      if (!wanted) {
        if (a.active && (dist2(a, player) > (a.motor ? 157 : 100) ** 2 || player.floor)) a.active = false
        if (a.active) {
          const retreat = Math.atan2(player.x - a.x, player.z - a.z)
          if (a.person) a.walk(retreat, 2.1, dt)
          else if (!a.adrift) this.dispatch.dismiss(a, dt)
        }
        return
      }
      // Unlike ambient traffic, active patrols never recycle into the road
      // ahead. Units left behind must drive to the last reported position.
      if (!a.active) this.deploy(a, i, this.dispatch.searching ? this.dispatch.last : player, view)
      if (!a.active) return
      team.push(a)
    })
    for (const { actor } of this.drivers.values()) {
      if (actor.kind !== 'inspector' || !actor.active || actor.dead) continue
      if (stars && !player.floor) team.push(actor)
      else actor.walk(Math.atan2(player.x - actor.x, player.z - actor.z), 2.1, dt)
    }
    this.dispatch.update(player, stars, dt, time)
    team.forEach((a, i) => {
      if (a.person && this.giveWay(a, dt)) return
      if (a.hp > 0 && !a.fallen && !a.stunned) this.pursuers.push(a)
      if (a.adrift) return
      if (a.motor && this.coverDoor(a, player, dt)) return
      pressure = Math.max(pressure, this.chase(a, player, stars, dt, time, strike, i))
    })
    return pressure
  }
}
