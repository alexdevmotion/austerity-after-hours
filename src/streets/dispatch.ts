import type { Actor, Physics } from '../physics.ts'
import { doorSpace, vehicleFor } from '../fleet.ts'
import { gather } from '../dynamics/pull.ts'
import { inCapital } from '../outer-capital.ts'
import { perimeterLimit } from '../fringe.ts'
import { guardAvenue, patrolSpeed } from './capital-patrol.ts'
import { angle, clamp, distance, forward, local, pos, type Point, type Pose } from '../world.ts'
import { outside, searchOuter } from './orbital.ts'
import { grid } from './roads.ts'
import { FlyingSquad } from './intercept.ts'
import { concealed, courseAt } from './courses.ts'
import { leavePassScene, searchPass } from './pass-patrol.ts'

type Manoeuvre = {
  stopped: number
  reverse: number
  turn: number
  probe: number
  pass: Point | null
  regroup: number
}

/** Shared knowledge of the pursuit. When the street patrols lose Ilie they
 * keep his last sighting and search its approaches, even if he changes car.
 * Neither a search waypoint nor a lost contact follows the player. */
export class Dispatch {
  readonly last: Pose = { x: 0, z: 0, yaw: 0 }
  readonly units: Actor[] = []
  private since = 0
  private stars = 0
  private sample = 0
  private spotted = false
  private driving = false
  private warned = -20
  private steering = new WeakMap<Actor, Manoeuvre>()
  private vx = 0
  private vz = 0
  searching = false
  reacquired = false
  closestMotor = Infinity
  readonly reserves: FlyingSquad
  constructor(
    readonly space: Physics,
    reserveCars: Actor[] = []
  ) {
    this.reserves = new FlyingSquad(reserveCars)
  }
  get intercept() {
    return this.reserves.intercept
  }
  get slipped() {
    return this.reserves.slipped
  }

  reset() {
    this.stars = this.since = this.sample = 0
    this.searching = this.spotted = this.reacquired = false
    this.closestMotor = Infinity
    this.warned = -20
    this.units.length = 0
    this.steering = new WeakMap()
    this.reserves.reset()
  }
  private locate(p: Actor) {
    this.last.x = p.x
    this.last.z = p.z
    this.last.yaw = p.yaw
    this.vx = p.velocity.x
    this.vz = p.velocity.y
    this.driving = p.motor
    this.since = 0
  }

  update(p: Actor, stars: number, dt: number, time: number) {
    if (!stars || p.floor) {
      if (this.stars) this.reset()
      return
    }
    const previous = this.searching
    const report = stars > this.stars
    this.stars = stars
    this.reacquired = false
    this.since += dt
    this.sample -= dt
    if (report) this.locate(p)
    this.closestMotor = Infinity
    const check = this.sample <= 0 || report
    if (check) this.spotted = false
    for (const unit of this.units) {
      if (!unit.active || !unit.hp || unit.fallen || unit.stunned || unit.down) continue
      const d = distance(unit, p)
      if (unit.motor) this.closestMotor = Math.min(this.closestMotor, d)
      if (!check || this.spotted || d > (p.motor ? (stars >= 4 ? 72 : 51) : 36)) continue
      const facing = -Math.sin(unit.yaw) * (p.x - unit.x) - Math.cos(unit.yaw) * (p.z - unit.z)
      const lookout = this.intercept && this.reserves.cars.includes(unit)
      if (!lookout && d > 11 && facing < d * (unit.motor ? 0.08 : -0.3)) continue
      if (concealed(unit, p)) continue
      const from = { x: unit.x, z: unit.z, y: unit.motor ? unit.height * 0.78 : 1.55 }
      const to = { x: p.x, z: p.z, y: p.lift + (p.motor ? 0.77 * p.height : 1.46) }
      this.spotted = !this.space.trace(from, to, 0, (a) => a === unit || a === p || a.person).actor
    }
    if (check) {
      this.sample = 0.105
      if (this.spotted) this.locate(p)
    }
    if (this.reserves.update(this.space, check && this.spotted ? p : null, stars, dt, time))
      this.units.push(...this.reserves.cars)
    this.searching = this.since > 1.35
    if (previous && !this.searching && time > this.warned + 3.7) {
      this.warned = time
      this.reacquired = true
    }
  }

  target(unit: Actor, player: Actor, slot: number): Pose {
    if (this.spotted) return player
    const road = courseAt(this.last)
    if (road) return searchPass(road, this.last, this.vx, this.vz, this.since, unit, slot)
    const t = Math.min(0.57, this.since)
    const limit = inCapital(this.last) ? perimeterLimit : outside(this.last) ? 724 : 402
    const goal = {
      x: clamp(this.last.x + this.vx * t, -limit, limit),
      z: clamp(this.last.z + this.vz * t, -limit, limit),
      yaw: this.last.yaw,
    }
    if (!this.searching || this.since < 3.1) return goal
    // Take different sides of the last block and periodically sweep back.
    const sector = (slot + Math.floor((this.since - 3.1) / 3.2)) % 5
    if (!sector) return goal
    const x = grid(goal.x),
      z = grid(goal.z)
    const side = sector % 2 ? 1 : -1
    const radius = unit.motor ? 32 : 11
    if (outside(goal)) return searchOuter(goal, radius, side, unit.motor)
    if (sector <= 2) {
      goal.z = clamp(goal.z + side * radius, -397, 397)
      goal.x = x + side * (unit.motor ? 2.45 : 10)
    } else {
      goal.x = clamp(goal.x + side * radius, -397, 397)
      goal.z = z - side * (unit.motor ? 2.45 : 10)
    }
    return goal
  }

  /** Stand down with the lights off. Pick up the nearest lane without a
   * U-turn. If the junction is blocked, stop short of the queue. */
  dismiss(a: Actor, dt: number) {
    this.steering.delete(a)
    if (!a.hp || a.stunned) {
      if (a.hp) a.seek(0, 0, 9, dt)
      else a.skid(dt)
      return
    }
    const road = courseAt(a)
    if (road) return leavePassScene(road, this.space, a, dt)
    const x = grid(a.x),
      z = grid(a.z)
    const alongX = Math.abs(a.x - x),
      alongZ = Math.abs(a.z - z)
    const horizontal = alongX < 9 && alongZ < 9 ? Math.abs(Math.sin(a.yaw)) > 0.707 : alongZ < alongX
    const sign = (horizontal ? -Math.sin(a.yaw) : -Math.cos(a.yaw)) < 0 ? -1 : 1
    const toX = horizontal ? sign * 16 : x - sign * 2.35 - a.x
    const toZ = horizontal ? z + sign * 2.35 - a.z : sign * 16
    const hint = outside(a) ? searchOuter(a, 16, 1, true) : null
    const lane =
      hint && hint !== a
        ? (hint.x - a.x) * Math.sin(a.yaw) + (hint.z - a.z) * Math.cos(a.yaw) < 0
          ? hint
          : searchOuter(a, 16, -1, true)
        : null
    const delta = angle((lane ? Math.atan2(a.x - lane.x, a.z - lane.z) : Math.atan2(-toX, -toZ)) - a.yaw)
    const span = a.d * 0.5 + 7
    const end = local(a, 0, -span)
    const hit = this.space.trace({ x: a.x, z: a.z, y: 0.44 }, { ...end, y: 0.44 }, 0, (o) => o === a, a.w * 0.49)
    const gap = span * hit.t - a.d * 0.5
    const speed = Math.min(7, Math.max(0, (gap - 1.08) * 1.95), Math.abs(delta) > 0.72 ? 3.2 : 7)
    a.body.setAngularVelocity(clamp(-delta * 2.3, -1.2, 1.2) * clamp(a.speed / 2, 0, 1))
    const v = forward(a.yaw, gather(a, speed, dt))
    a.seek(v.x, v.z, speed < a.speed ? 11 : 4.5, dt)
  }

  /** One inspector follows directly, the others cut off the sides of
   * the pavement. The offset collapses once they are within arm's reach. */
  onFoot(unit: Actor, player: Actor, slot: number, d: number) {
    if (!this.spotted || this.stars < 3 || !slot || d < 2.6 || d > 32) return player
    const t = Math.min(1, (d - 2.6) / 8)
    const side = (slot % 2 ? 1 : -1) * (slot > 2 ? 3.2 : 1.65)
    const p = local(player, side * t, 0)
    p.x += this.vx * 0.86 * t
    p.z += this.vz * 0.86 * t
    return this.space.fitsPerson(p, 0, unit, player) ? p : player
  }

  /** Check only the lanes the patrol can physically steer into. Commit
   * until the bumper clears the obstruction instead of weaving per tick. */
  private passingLane(a: Actor, goal: Point, slot: number) {
    const span = this.driving ? clamp(a.speed * 0.78 + 10, 15, 28) : clamp(a.speed * 0.78 + 5, 9, 28)
    const eye = { x: a.x, z: a.z, y: 0.64 }
    const ignore = (o: Actor) => o === a || o === goal || o.prop
    const hit = this.space.trace(eye, { ...local(a, 0, -span), y: 0.64 }, 0, ignore, a.w * 0.64)
    const other = hit.actor
    if (!other || (!other.motor && other.kind !== 'wall')) return null
    if (other.motor && other.speed > a.speed - 2 && other.speed > 5 && Math.cos(other.yaw - a.yaw) > 0.7)
      return null
    const side = slot % 2 ? 1 : -1
    for (const sign of [side, -side]) {
      const lane = sign * 3.65
      const turnIn = local(a, lane, -Math.max(3, span * hit.t * 0.87))
      const pass = local(a, lane, -span - 2)
      const bend = { ...turnIn, y: 0.64 }
      if (this.space.trace(eye, bend, 0, ignore, a.w * 0.56).actor) continue
      if (!this.space.trace(bend, { ...pass, y: 0.64 }, 0, ignore, a.w * 0.56).actor) return turnIn
    }
    return null
  }

  private pursuitAim(a: Actor, goal: Actor, slot: number, d: number, urgent: boolean) {
    const aim = pos(goal.x, goal.z)
    const cruiser = a.kind === 'car'
    if (urgent && d > 4.5) {
      // The first cruiser tails the driver. Its partner leads the front
      // quarter on whichever side has room, so changing lanes can shake it.
      const yaw = goal.yaw
      const c = Math.cos(yaw),
        s = Math.sin(yaw)
      const wing = cruiser && this.units.find((a) => a.kind === 'car' && a.hp && !a.stunned) !== a
      const moving = Math.hypot(this.vx, this.vz) > 6
      const side = (a.x - goal.x) * c - (a.z - goal.z) * s
      const offset = wing ? 2.65 * (Math.sign(side) || 1) : cruiser ? 0 : ((slot % 3) - 1) * 3.1
      const gain = clamp((d - 4.5) / (wing && moving ? 2.5 : 10), 0, 1)
      const lead = clamp((d - 7) / 36, 0, 0.55) + (wing && moving ? 0.22 * gain : 0)
      aim.x += this.vx * lead + c * offset * gain
      aim.z += this.vz * lead - s * offset * gain
      if (Math.abs(s) > 0.91 && Math.abs(goal.z - grid(goal.z)) < 7)
        aim.z = grid(goal.z) + clamp(aim.z - grid(goal.z), -6.4, 6.4)
      if (Math.abs(c) > 0.91 && Math.abs(goal.x - grid(goal.x)) < 7)
        aim.x = grid(goal.x) + clamp(aim.x - grid(goal.x), -6.4, 6.4)
    } else if (d > 8 && !this.searching) {
      const t = clamp((d - 8) / 31, 0, 0.68)
      const side = ((slot % 3) - 1) * Math.min(2.4, (d - 8) * 0.16)
      aim.x += this.vx * t + Math.cos(goal.yaw) * side
      aim.z += this.vz * t - Math.sin(goal.yaw) * side
    }
    return aim
  }

  /** While inspectors close in on foot, leave room for a stopped unit's
   * driver to get out. Waiting until a door is claimed is too late when
   * another van is already braking into the space beside the sill. */
  doorApproach(a: Actor, player: Actor, speed: number, boarding: boolean) {
    // A unit leaves this.units immediately when its driver is claimed.
    let queue = boarding
    for (const car of this.units) {
      if (car === a || !car.motor || car.speed > 3.6 || distance(car, player) > 5.4) continue
      queue = true
      const b = doorSpace(car, true)
      const centre = local(car, 0, b.z)
      const along = forwardDot(a, centre)
      if (along <= 0) continue
      // Project both door swings into the approaching unit's frame.
      const across = Math.abs((a.x - centre.x) * Math.cos(a.yaw) - (a.z - centre.z) * Math.sin(a.yaw))
      const c = Math.abs(Math.cos(a.yaw - car.yaw)),
        s = Math.abs(Math.sin(a.yaw - car.yaw))
      const width = b.x + b.w * 0.5
      if (across > a.w * 0.5 + width * c + b.d * 0.5 * s + 0.25) continue
      const gap = along - a.d * 0.5 - width * s - b.d * 0.5 * c
      speed = Math.min(speed, Math.sqrt(15 * Math.max(0, gap - 0.8)))
    }
    // The following van needs stopping distance too. Otherwise it can
    // push a braking unit through the same door from behind.
    return queue && !outside(a) ? patrolSpeed(this.space, a, speed, player) : speed
  }

  steer(
    a: Actor,
    goal: { x: number; z: number; yaw?: number },
    slot: number,
    direct: Actor | null,
    speed: number,
    dt: number,
    fix: Pose
  ) {
    let move = this.steering.get(a)
    if (!move) {
      move = { stopped: 0, reverse: 0, turn: 0, probe: 0, pass: null, regroup: 0 }
      this.steering.set(a, move)
    }
    const d = distance(a, goal)
    const urgent = this.stars >= 3 && !this.searching
    const cruiser = a.kind === 'car'
    // Break bumper contact after a running shunt. The other units can
    // close while this one falls back, or the driver can turn and shake it.
    move.regroup = Math.max(0, move.regroup - dt)
    if (urgent && direct?.motor && this.spotted) {
      const reach = (a.d + direct.d) * 0.5
      // Nobody stops on the spot any more. Read the brake lights ahead and
      // arrive with a nudge, not at full speed.
      if (forwardDot(a, goal) > d * 0.64)
        speed = Math.min(speed, direct.speed + 3 + Math.sqrt(16 * Math.max(0, d - reach)))
      // Pull out of a tail chase one car length before running under a
      // moving lorry. The flanking units can still intercept at the corner.
      const behindTruck = vehicleFor(direct).heavy && direct.speed > 10 && forwardDot(direct, a) < -d * 0.6
      if (
        !move.regroup &&
        direct.speed > 9 &&
        d < reach + (behindTruck ? 4 : 0.18) &&
        forwardDot(a, goal) > d * 0.64
      )
        move.regroup = (behindTruck ? 3.5 : 2.45) + (slot % 3) * 0.42
      if (move.regroup && direct.speed > 7) {
        const drop = behindTruck ? 11 : cruiser ? 10 : 8
        speed = Math.min(speed, Math.max(5, direct.speed - drop))
      }
      if (direct.speed < 3.6 && d < reach + 1.5) speed = Math.min(speed, Math.max(0, d - reach - 0.15) * 3.2)
    }
    let aim = direct ? this.pursuitAim(a, direct, slot, d, urgent) : goal
    if (urgent && goal !== fix && !direct) {
      // Brake before the intersection, while the car can still turn.
      const dot = (goal.x - a.x) * (fix.x - goal.x) + (goal.z - a.z) * (fix.z - goal.z)
      if (dot < d * distance(goal, fix) * 0.8)
        speed = Math.min(speed, Math.sqrt(81 + Math.max(0, d - 7) * (cruiser ? 30 : 23)))
    }
    if (urgent && d > 9 && !move.reverse) {
      move.probe -= dt
      if (move.probe <= 0) {
        move.pass = this.passingLane(a, goal, slot)
        move.probe = move.pass ? 0.45 : 0.16
      }
      if (move.pass && distance(a, move.pass) > 1.4 && forwardDot(a, move.pass) > 0.55) aim = move.pass
    } else {
      move.pass = null
      move.probe = 0
    }
    if (outside(a)) {
      if (direct?.person && inCapital(a)) {
        const post = guardAvenue(a, direct, slot)
        if (post) {
          aim = post
          const gap = distance(a, post)
          speed = Math.min(speed, Math.sqrt(Math.max(0, gap - 0.68) * 15))
          if (gap < 4) move.reverse = 0
        }
      }
      speed = patrolSpeed(this.space, a, speed, direct)
    }
    const diff = angle(Math.atan2(a.x - aim.x, a.z - aim.z) - a.yaw)
    move.stopped = speed > 3 && a.speed < 1.6 && d > (urgent ? 5 : 8) ? move.stopped + dt : 0
    if (
      !move.reverse &&
      (move.stopped > (urgent ? 0.6 : 1.1) || (Math.abs(diff) > 2.35 && a.speed < 3.4 && d > 6))
    ) {
      const behind = local(a, 0, a.d * 0.5 + 1.5)
      if (this.space.fits(behind, a.w, 2.7, a.yaw, false, 0, a)) {
        move.reverse = urgent && Math.abs(diff) < 1.7 ? 0.93 : 1.35
        move.turn =
          Math.abs(diff) < 0.1 && urgent ? (move.turn ? -move.turn : slot % 2 ? 1 : -1) : Math.sign(diff) || 1
      }
      move.stopped = 0
    }
    let turn = clamp(-diff * 2.85, -1.91, 1.91)
    if (Math.abs(diff) > 0.73) speed = Math.min(speed, 5.3)
    else if (urgent && Math.abs(diff) > 0.32) speed = Math.min(speed, 11)
    if (this.searching) speed = Math.min(speed, 10.5)
    if (move.reverse > 0) {
      move.reverse = Math.max(0, move.reverse - dt)
      speed = -4.4
      turn = move.turn * -1.09
    }
    a.body.setAngularVelocity(turn * clamp((a.speed + 0.45) / 3, 0, 1))
    // Tuned engines, but no longer rockets: a clean line through the junctions
    // still opens the gap that makes them give up.
    const vel = forward(a.yaw, gather(a, speed, dt, 1.25, 1.1))
    const accel = urgent ? (speed < a.speed ? 17 : cruiser ? 13.4 : 10.7) : cruiser ? 12.4 : 10.5
    a.seek(vel.x, vel.z, accel, dt)
  }
}

function forwardDot(a: Pose, p: Point) {
  return (a.x - p.x) * Math.sin(a.yaw) + (a.z - p.z) * Math.cos(a.yaw)
}
