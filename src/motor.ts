import { doorSpace, vehicleFor } from './fleet.ts'
import { looseGround } from './fringe.ts'
import { type Actor, type Physics } from './physics.ts'
import { angle, clamp, distance, forward, local, type Point, type Pose } from './world.ts'

const damp = (v: number, d: number) => Math.sign(v) * Math.max(0, Math.abs(v) - d)
const blend = (v: number, to: number, rate: number, dt: number) => v + (to - v) * (1 - Math.exp(-rate * dt))
export const pressed = (keys: Set<string>, ...codes: string[]) => codes.some((key) => keys.has(key))

export class Powertrain {
  steer = 0
  braking = false
  skid = false
  slip = 0
  load = 0
  step(car: Actor, keys: Set<string>, dt: number, parked: boolean) {
    const vehicle = vehicleFor(car)
    const v = car.velocity
    const n = forward(car.yaw, 1)
    const forwardSpeed = car.longitudinal,
      lateral = v.y * n.x - v.x * n.z
    const speed = Math.abs(forwardSpeed)
    const powered = car.hp > 0 && !parked
    const throttle = powered ? +pressed(keys, 'KeyW', 'ArrowUp') - +pressed(keys, 'KeyS', 'ArrowDown') : 0
    const turn = parked ? 0 : +pressed(keys, 'KeyD', 'ArrowRight') - +pressed(keys, 'KeyA', 'ArrowLeft')
    const handbrake = parked || keys.has('Space')
    this.braking = handbrake || throttle * forwardSpeed < 0
    this.steer = blend(this.steer, turn, turn ? 8 : 11, dt)
    this.load = blend(this.load, Math.abs(throttle), 9, dt)
    const broken = car.damage
    const torque = clamp(0.54 + car.hp * 0.0046 - broken.front * 0.31, 0.28, 1)
    const top = vehicle.top * Math.sqrt(torque)
    const braking = throttle * forwardSpeed < 0
    // On the two turbo cars a fraction of the available thrust arrives as
    // revs build. Lifting for a bend costs boost until the throttle is loaded.
    const tune = vehicle.tune
    const boost = tune?.boost ? 1 - tune.boost * (1 - this.load * clamp((speed - 4) / 17, 0, 1)) : 1
    const pullForward = tune && handbrake ? 0 : vehicle.torque * torque * boost
    const drive =
      throttle * (braking ? vehicle.brake : throttle > 0 ? pullForward : Math.min(8, vehicle.torque) * torque)
    const drag = parked
      ? 17
      : handbrake
        ? vehicle.heavy
          ? 10
          : 14
        : throttle
          ? 0.79 + (tune?.drag ?? 0.0062) * speed ** 2
          : 2.6 + speed * 0.038
    const loose = looseGround(car.x, car.z)
    let along = damp(forwardSpeed + drive * dt, dt * (drag + loose * (0.48 + 0.092 * speed)))
    // Keep an impact's momentum even when it pushes the vehicle past its engine limit.
    if (along > top) along = Math.max(top, along - 9 * dt)
    if (along < -11) along = Math.min(-11, along + 8 * dt)
    const pull = (broken.left - broken.right) * clamp(speed / 14, 0, 1) * 0.064
    const steering = this.steer + pull
    const rate =
      ((steering * 2.52) / vehicle.wheelbase) *
      Math.min(speed / 4.7, 1) *
      Math.max(0.68, 1.96 - 0.032 * speed) *
      (handbrake ? (vehicle.heavy ? 1.23 : 1.64) : 1) *
      Math.sign(along)
    const grip = parked ? 19 : handbrake ? (vehicle.heavy ? 2.45 : 1.55) : vehicle.grip - 1.6 * broken.rear
    const cross = lateral * Math.exp(-dt * grip * (1 - 0.37 * loose))
    this.slip = Math.atan2(-cross * Math.sign(along), Math.max(speed, 2))
    this.skid = !parked && ((handbrake && speed > 5.8) || Math.abs(cross) > 4.8)
    car.body.setLinearVelocity({ x: along * n.x - cross * n.z, y: along * n.z + cross * n.x })
    car.body.setAngularVelocity(
      blend(car.body.getAngularVelocity(), rate, parked ? 14 : (tune?.response ?? 8), dt)
    )
  }
}

type ChassisPose = Pose & { style?: number }
export const doorPoint = (car: ChassisPose, side: number) =>
  local(car, side * doorSpace(car).stand, vehicleFor(car).doorZ)
export function doorClear(
  space: Physics,
  hero: Actor,
  car: Actor,
  side: number,
  pose: Pose = car,
  occupied = false
) {
  // Reserve the entire swing of the door as well as standing room by the sill.
  const b = doorSpace(car),
    clearance = occupied ? 0.11 : 0
  return space.fits(local(pose, side * b.x, b.z), b.w - clearance, b.d - clearance, pose.yaw, false, 0, hero, car)
}

function pathToDoor(space: Physics, hero: Actor, car: Actor, side: number) {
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
  for (const path of paths) {
    let last: Point = hero,
      total = 0
    for (const point of path) {
      // A swept disc is a rectangle with round caps. Padding a whole
      // chassis by the radius instead blocks valid paths around its corners.
      const len = distance(last, point)
      const mid = { x: (last.x + point.x) * 0.5, z: (last.z + point.z) * 0.5 }
      if (
        !space.fits(point, 0.7, 0.7, 0, true, 0, hero) ||
        (len > 0.01 &&
          !space.fits(mid, 0.679, len, Math.atan2(last.x - point.x, last.z - point.z), false, 0, hero))
      ) {
        total = Infinity
        break
      }
      total += len
      last = point
    }
    if (total < score) {
      score = total
      best = path
    }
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
  private closest = Infinity
  private sinceProgress = 0
  constructor(
    readonly entering: boolean,
    readonly side: number,
    readonly path: Point[]
  ) {}
  static plan(space: Physics, hero: Actor, car: Actor, entering: boolean, passenger = false) {
    let transfer: Transfer | undefined,
      shortest = Infinity
    for (const side of passenger ? [1] : [-1, 1]) {
      if (!doorClear(space, hero, car, side)) continue
      if (!entering) return new Transfer(false, side, [])
      const { path, score } = pathToDoor(space, hero, car, side)
      if (path && score < shortest) {
        transfer = new Transfer(true, side, path)
        shortest = score
      }
    }
    return transfer
  }
  get approaching() {
    return this.path.length > 0
  }
  get stalled() {
    return this.sinceProgress > 1.65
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
    hero.walk(yaw, Math.min(3.75, Math.max(d * 11, 0.7)), dt)
    if (d < 0.115) {
      this.path.shift()
      this.closest = Infinity
      this.sinceProgress = 0
    }
  }
  get t() {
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
