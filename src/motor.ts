import { direction } from './controller/input.ts'
import { mountainGrade } from './carpati/motoring.ts'
import type { ChassisState, Wounds } from './dynamics/contract.ts'
import { Pilot } from './dynamics/pilot.ts'
import { haul, pull } from './dynamics/pull.ts'
import { specFor } from './dynamics/specs.ts'
import { Vehicle, type Controls, type Motion } from './dynamics/vehicle.ts'
import { doorSpace, vehicleFor } from './fleet.ts'
import { type Actor, type Physics } from './physics.ts'
import { angle, clamp, distance, forward, local, type Point, type Pose } from './world.ts'

export const pressed = (keys: Set<string>, ...codes: string[]) => codes.some((key) => keys.has(key))
// A hail commits the driver to braking. The door itself stays shut until
// the wheels have settled and a path to the *actual* resting place exists.
export const hailSpeed = 13.9

/** The player's car. Reads the keys, runs the vehicle model and hands the new
 * velocities to the contact solver, which stays the owner of the pose. */
export class Powertrain {
  private car?: Vehicle
  private readonly pilot = new Pilot()
  private readonly motion: Motion = { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, turn: 0 }
  private readonly controls: Controls = {
    gas: 0,
    brake: 0,
    hand: false,
    reverse: false,
    steer: 0,
    aid: 0,
    power: 1,
    rain: 0,
    haul: 0,
  }
  /** Rain on the open road, 0 to 1. Set by the weather once a tick. */
  rain = 0
  gear = 0
  /** Signed rise over run ahead of the car, in the mountains. */
  grade = 0
  steer = 0
  braking = false
  skid = false
  slip = 0
  load = 0
  /** Attitude and wheels, for the model, the marks, the spray and the ear.
   * `wheels[i].flat` may be set from outside and lasts until a repair. */
  get chassis(): ChassisState | undefined {
    return this.car?.chassis
  }
  /** Engine speed as a share of the rated one. */
  get rev() {
    return this.car?.rev ?? 0
  }

  step(actor: Actor, keys: Set<string>, dt: number, parked: boolean) {
    const spec = specFor(actor.style)
    if (this.car?.spec !== spec) {
      this.car = new Vehicle(spec)
      this.pilot.reset()
    }
    const { car, motion, controls, pilot } = this
    shrug(actor, dt)
    const v = actor.velocity
    const speed = actor.longitudinal
    const input = direction(keys, true)
    const powered = actor.hp > 0 && !parked
    const wish = parked ? 0 : input.z
    const stopping = wish * speed < 0 && Math.abs(speed) > 0.5
    const handbrake = parked || keys.has('Space')
    this.braking = handbrake || stopping
    this.load += (Math.abs(powered ? wish : 0) - this.load) * (1 - Math.exp(-9 * dt))
    this.grade = !parked && actor.hp > 0 ? mountainGrade(actor) : 0

    motion.x = actor.x
    motion.z = actor.z
    motion.yaw = actor.yaw
    motion.vx = v.x
    motion.vz = v.y
    motion.turn = actor.body.getAngularVelocity()

    pilot.hands(parked ? 0 : input.x, car, motion.turn, dt, handbrake)
    // Ilie keeps a foot on the pedal of a car that has come to rest.
    const waiting = !wish && Math.abs(speed) < 0.7
    pilot.feet(powered && !stopping ? Math.abs(wish) : 0, stopping ? Math.abs(wish) : 0, car, dt)
    this.steer = pilot.stick
    this.wound(car, actor.damage, speed)
    controls.gas = powered && !stopping ? pilot.throttle : 0
    controls.brake = parked ? 1 : waiting ? 0.7 : pilot.pressure
    controls.hand = handbrake
    controls.reverse = wish < 0 && !stopping
    controls.steer = pilot.steer
    controls.aid = pilot.aid
    const uphill = this.grade * Math.sign(speed)
    // Even a wreck has to crawl up the tarmac in first gear.
    const crawl = Math.min(1, (0.4 + 9.81 * Math.max(0, uphill)) / pull(actor.style, 0))
    const power = clamp(0.54 + actor.hp * 0.0046 - actor.damage.front * 0.31, crawl, 1)
    controls.power = powered ? power : 0
    controls.rain = this.rain
    controls.haul = this.offroad ? 0 : haul(actor.style, uphill) * power * power
    car.step(motion, controls, dt)
    this.gear = powered ? car.box.gear : 0
    if (car.asleep && !v.x && !v.y) return

    actor.body.setLinearVelocity({ x: motion.vx, y: motion.vz })
    // The solver damps every turning body before it moves it.
    actor.body.setAngularVelocity(motion.turn * (1 + dt * actor.body.getAngularDamping()))
    const along = Math.max(Math.abs(car.u), 2) * (car.u < 0 ? -1 : 1)
    this.slip = Math.atan2(-car.w * Math.sign(along), Math.abs(along))
    this.skid =
      !parked &&
      car.chassis.wheels.some((p) => p.grounded && p.slip > 1.25 && Math.hypot(p.slideX, p.slideZ) > 1.7)
  }

  /** Only the road is drawn shorter than it is. A meadow is as steep as it looks. */
  private get offroad() {
    return (this.car?.wheels[0].ground.loose ?? 0) > 0.5
  }
  /** Bent wheels scrub, wander and drag the nose to their own side. */
  private wound(car: Vehicle, hurt: Wounds, speed: number) {
    const total = hurt.front + hurt.rear + hurt.left + hurt.right
    const pull = (hurt.right - hurt.left) * clamp(Math.abs(speed) / 14, 0, 1) * 0.022
    for (const p of car.wheels) {
      const side = p.spec.right ? hurt.right : hurt.left
      const end = p.spec.front ? hurt.front : hurt.rear
      p.bent = total ? clamp((Math.max(side, end * 0.84) - 0.38) * 1.6, 0, 1) : 0
      if (!total) p.state.flat = false
      p.steer = p.spec.front ? this.pilot.steer * ackermann(car, p.spec.right, this.pilot.steer) + pull : 0
      if (p.bent) p.steer += (p.spec.right ? 0.03 : -0.03) * p.bent
    }
  }
}
const legs = 300
/** People here are driven with some 3000 N, enough for one of them to hold a
 * Dacia by the bumper. The car takes back whatever the last solve gave them
 * beyond what legs can push, in newtons. A blow is not a shove and stays. */
function shrug(actor: Actor, dt: number) {
  for (let edge = actor.body.getContactList(); edge; edge = edge.next) {
    const { contact, other } = edge
    const who = other?.getUserData() as Actor | undefined
    if (!other || !who?.person || !contact?.isTouching()) continue
    const impulse = contact.getManifold().points[0]?.normalImpulse ?? 0
    const spare = impulse - legs * dt
    const m = spare > 0 && impulse < 3 * other.getMass() && contact.getWorldManifold(null)
    if (!m) continue
    // The normal points from the first body to the second.
    const k = contact.getFixtureA().getBody() === actor.body ? spare : -spare
    actor.body.applyLinearImpulse({ x: m.normal.x * k, y: m.normal.y * k }, m.points[0], true)
  }
}
/** The inside wheel turns tighter, so both roll about one point. */
function ackermann(car: Vehicle, right: boolean, steer: number) {
  const inside = steer > 0 === right
  return 1 + ((inside ? 1 : -1) * 0.5 * Math.abs(steer) * car.spec.track) / car.spec.wheelbase
}

type ChassisPose = Pose & { style?: number }
export const doorPoint = (car: ChassisPose, side: number) =>
  local(car, side * doorSpace(car).stand, vehicleFor(car).doorZ)
export function behindWheel(car: ChassisPose) {
  const v = vehicleFor(car)
  return { ...local(car, -v.seatX, v.seatZ), yaw: car.yaw, y: v.seatY, seat: 1, reaction: 0 }
}
export function doorClear(
  space: Physics,
  hero: Actor,
  car: Actor,
  side: number,
  {
    pose = car,
    occupied = false,
    pair = false,
    yielding = [],
  }: {
    pose?: Pose
    occupied?: boolean
    pair?: boolean
    yielding?: Actor[]
  } = {}
) {
  // Reserve the entire swing of the door as well as standing room by the sill.
  const b = doorSpace(car, pair),
    clearance = occupied ? 0.11 : 0
  return space.fits(
    local(pose, side * b.x, b.z),
    b.w - clearance,
    b.d - clearance,
    pose.yaw,
    false,
    0,
    hero,
    car,
    ...yielding
  )
}

function pathToDoor(space: Physics, hero: Actor, car: Actor, side: number, yielding: Actor[]) {
  const end = doorPoint(car, side)
  const paths = [[end]]
  // Round the nearer bumper when both the player and the clear door are on opposite sides.
  const x = car.w / 2 + 0.56,
    ends = car.d / 2 + 0.56
  for (const z of [-ends, ends]) {
    const corner = local(car, side * x, z)
    paths.push([corner, end], [local(car, -side * x, z), corner, end])
  }
  let best: Point[] | undefined,
    score = Infinity
  const consider = (path: Point[]) => {
    let last: Point = hero,
      total = 0
    for (const point of path) {
      // A swept disc is a rectangle with round caps. Padding a whole
      // chassis by the radius instead blocks valid paths around its corners.
      const len = distance(last, point)
      const mid = { x: (last.x + point.x) * 0.5, z: (last.z + point.z) * 0.5 }
      if (
        !space.fits(point, 0.7, 0.7, 0, true, 0, hero, ...yielding) ||
        (len > 0.01 &&
          !space.fits(
            mid,
            0.679,
            len,
            Math.atan2(last.x - point.x, last.z - point.z),
            false,
            0,
            hero,
            ...yielding
          ))
      )
        return
      total += len
      last = point
    }
    if (total < score) {
      score = total
      best = path
    }
  }
  for (const path of paths) consider(path)
  if (!best) {
    // A barrier can cut across the diagonal and both bumper approaches.
    // Try each right-angle turn in the car's frame with the same swept clearance.
    const door = { ...end, yaw: car.yaw }
    const dx = hero.x - end.x,
      dz = hero.z - end.z
    const c = Math.cos(car.yaw),
      s = Math.sin(car.yaw)
    consider([local(door, dx * c - dz * s, 0), end])
    consider([local(door, 0, dx * s + dz * c), end])
  }
  return { path: best, score }
}

const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** A transfer starts with a physical walk around the car. Only the short
 * motion through the open doorway is relative to the moving chassis. */
export class Transfer {
  elapsed = 0
  waiting = 0
  braking = false
  takeover = false
  readonly detour: boolean
  private pace = 3.75
  private closest = Infinity
  private sinceProgress = 0
  constructor(
    readonly entering: boolean,
    readonly side: number,
    readonly path: Point[],
    readonly target?: Actor
  ) {
    this.detour = path.length > 1
  }
  static plan(
    space: Physics,
    hero: Actor,
    car: Actor,
    entering: boolean,
    policy: 'nearest' | 'passenger' | 'driver' | 'takeover' | 'patrol' | 'rightFirst' = 'nearest'
  ) {
    let transfer: Transfer | undefined,
      shortest = Infinity
    const sides = {
      nearest: [-1, 1],
      passenger: [1],
      driver: [-1],
      takeover: [-1, 1],
      patrol: [-1, 1],
      rightFirst: [1, -1],
    }
    const occupied = policy === 'takeover' || policy === 'patrol'
    // Let mobile pedestrians back away before the swing, but never ignore
    // them on the final clearance check or in the contact solver.
    // Taxi fares do not own the player's door reservation. A passenger
    // waits for a clear pavement before leaving the stand.
    const yielding =
      occupied || (entering && policy !== 'passenger' && car.claimed)
        ? space.actors.filter(
            (a) =>
              (a.kind === 'inspector' || a.kind === 'walker') &&
              a.active &&
              !a.down &&
              !a.fall &&
              distance(a, car) < car.d * 0.5 + 2.5
          )
        : []
    for (const side of sides[policy]) {
      if (!doorClear(space, hero, car, side, { pair: occupied, yielding })) continue
      if (!entering) return new Transfer(false, side, [], car)
      const { path, score } = pathToDoor(space, hero, car, side, yielding)
      if (path && score < shortest) {
        transfer = new Transfer(true, side, path, car)
        // Prefer a direct pull. When the left door is blocked the driver
        // slides across the bench and leaves through the other opening.
        if (occupied) {
          transfer.takeover = true
          // In a narrow queue let the camera rise over the next vehicle
          // before the runner turns the corner underneath it.
          if (!transfer.detour || transfer.approachPitch(space, car) < 0.42) transfer.pace = 5.85
          // In a pursuit avoid looping around the front of a patrol
          // when its passenger door is directly accessible.
          if (policy !== 'patrol' || !transfer.detour) return transfer
        }
        shortest = score
      }
    }
    return transfer
  }
  get approaching() {
    return this.braking || this.path.length > 0
  }
  get stalled() {
    return this.sinceProgress > 1.65
  }
  /** Orbit the front or rear bumper on the way round. At truck scale the
   * point between the doors is several metres ahead of the chassis centre. */
  approachYaw(hero: Actor, car: Actor) {
    const doors = local(car, 0, vehicleFor(car).doorZ)
    const radial = Math.atan2(hero.x - doors.x, hero.z - doors.z)
    if (this.path.length !== 1) return radial
    const settle = 1 - smooth(0, 1.9, distance(hero, this.path[0]))
    return radial + angle(car.yaw + this.side * 0.81 - radial) * settle
  }
  /** Look across the gap before turning the corner. Waiting for the camera
   * to hit the next bonnet can push it right through Ilie's shoulders. */
  approachPitch(space: Physics, car: Actor) {
    const corner = this.path.at(-2)
    if (!corner) return 0.22
    const z = (corner.x - car.x) * Math.sin(car.yaw) + (corner.z - car.z) * Math.cos(car.yaw)
    const start = { ...local(car, 0, z), y: 1.28 }
    const end = { ...local(car, 0, z + Math.sign(z) * 3.44), y: start.y }
    const hit = space.trace(start, end, car.floor, (a) => a.person || a === car, 0.24)
    return hit.actor ? clamp(Math.atan2(hit.actor.top + 0.23 - start.y, distance(hit, start)), 0.22, 1.46) : 0.22
  }
  approach(hero: Actor, dt: number) {
    const p = this.path[0],
      d = distance(hero, p)
    // Allow a walk around the long end of a lorry. Only a genuinely blocked
    // waypoint should time out, not a walk that is still making progress.
    if (d < this.closest - 0.13) {
      this.closest = d
      this.sinceProgress = 0
    } else this.sinceProgress += dt
    const yaw = Math.atan2(hero.x - p.x, hero.z - p.z)
    hero.walk(yaw, Math.min(this.pace, Math.max(d * 11, 0.7)), dt)
    if (d < 0.115) {
      this.path.shift()
      this.closest = Infinity
      this.sinceProgress = 0
    }
  }
  get t() {
    if (this.braking) return this.entering ? 0 : 1
    return this.entering ? this.elapsed : 1 - this.elapsed
  }
  get opening() {
    return this.approaching ? 0 : this.side * (smooth(0, 0.31, this.t) - smooth(0.68, 1, this.t))
  }
  get seat() {
    return smooth(0.21, 0.79, this.t)
  }
  pose(car: ChassisPose, passenger = false) {
    const t = this.t,
      s = this.side
    const reach = smooth(0.11, 0.37, t)
    const slide = smooth(0.36, 0.78, t)
    const shift = s > 0 && !passenger ? smooth(0.73, 1, t) : 0
    const v = vehicleFor(car)
    const stand = doorSpace(car).stand
    const reachX = v.heavy ? 0.24 : 0.18
    const x = (stand - reachX * reach - (stand - reachX - v.seatX) * slide) * s - 2 * v.seatX * shift
    const z = v.doorZ + (v.seatZ - v.doorZ) * (0.75 * reach + 0.25 * slide)
    // Climb to the running board before swinging into the elevated cab.
    const rise = v.heavy ? 0.46 * smooth(0.12, 0.38, t) + 0.54 * smooth(0.4, 0.7, t) : this.seat
    const y = 0.009 + (v.seatY - 0.009) * rise
    return { ...local(car, x, z), y, yaw: angle(car.yaw + s * (1 - slide) * 1.48) }
  }
}
