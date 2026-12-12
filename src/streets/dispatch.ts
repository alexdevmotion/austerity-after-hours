import type { Actor, Physics } from '../physics.ts'
import { angle, clamp, distance, forward, local, pos, type Pose } from '../world.ts'
import { grid } from './roads.ts'

type Manoeuvre = { stopped: number; reverse: number; turn: number }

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
  private warned = -20
  private steering = new WeakMap<Actor, Manoeuvre>()
  private vx = 0
  private vz = 0
  searching = false
  reacquired = false
  closestMotor = Infinity
  constructor(readonly space: Physics) {}

  reset() {
    this.stars = this.since = this.sample = 0
    this.searching = this.spotted = this.reacquired = false
    this.closestMotor = Infinity
    this.warned = -20
    this.units.length = 0
    this.steering = new WeakMap()
  }
  private locate(p: Actor) {
    this.last.x = p.x
    this.last.z = p.z
    this.last.yaw = p.yaw
    this.vx = p.velocity.x
    this.vz = p.velocity.y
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
      if (!check || this.spotted || d > (p.motor ? 51 : 36)) continue
      const facing = -Math.sin(unit.yaw) * (p.x - unit.x) - Math.cos(unit.yaw) * (p.z - unit.z)
      if (d > 11 && facing < d * (unit.motor ? 0.08 : -0.3)) continue
      const from = { x: unit.x, z: unit.z, y: unit.motor ? unit.height * 0.78 : 1.55 }
      const to = { x: p.x, z: p.z, y: p.lift + (p.motor ? 0.77 * p.height : 1.46) }
      this.spotted = !this.space.trace(from, to, 0, (a) => a === unit || a === p || a.person).actor
    }
    if (check) {
      this.sample = 0.105
      if (this.spotted) this.locate(p)
    }
    this.searching = this.since > 1.35
    if (previous && !this.searching && time > this.warned + 3.7) {
      this.warned = time
      this.reacquired = true
    }
  }

  target(unit: Actor, player: Actor, slot: number): Pose {
    if (this.spotted) return player
    const t = Math.min(0.57, this.since)
    const goal = {
      x: clamp(this.last.x + this.vx * t, -402, 402),
      z: clamp(this.last.z + this.vz * t, -402, 402),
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
      a.seek(0, 0, 9, dt)
      return
    }
    const x = grid(a.x),
      z = grid(a.z)
    const alongX = Math.abs(a.x - x),
      alongZ = Math.abs(a.z - z)
    const horizontal = alongX < 9 && alongZ < 9 ? Math.abs(Math.sin(a.yaw)) > 0.707 : alongZ < alongX
    const sign = (horizontal ? -Math.sin(a.yaw) : -Math.cos(a.yaw)) < 0 ? -1 : 1
    const toX = horizontal ? sign * 16 : x - sign * 2.35 - a.x
    const toZ = horizontal ? z + sign * 2.35 - a.z : sign * 16
    const delta = angle(Math.atan2(-toX, -toZ) - a.yaw)
    const span = a.d * 0.5 + 7
    const end = local(a, 0, -span)
    const hit = this.space.trace({ x: a.x, z: a.z, y: 0.44 }, { ...end, y: 0.44 }, 0, (o) => o === a, a.w * 0.49)
    const gap = span * hit.t - a.d * 0.5
    const speed = Math.min(7, Math.max(0, (gap - 1.08) * 1.95), Math.abs(delta) > 0.72 ? 3.2 : 7)
    a.body.setAngularVelocity(clamp(-delta * 2.3, -1.2, 1.2) * clamp(a.speed / 2, 0, 1))
    const v = forward(a.yaw, speed)
    a.seek(v.x, v.z, speed < a.speed ? 11 : 4.5, dt)
  }

  /** Lead vehicles round corners using a small aim offset. If a car
   * actually stalls against scenery, reverse out before steering again. */
  steer(
    a: Actor,
    goal: { x: number; z: number; yaw?: number },
    slot: number,
    direct: boolean,
    speed: number,
    dt: number
  ) {
    let move = this.steering.get(a)
    if (!move) {
      move = { stopped: 0, reverse: 0, turn: 0 }
      this.steering.set(a, move)
    }
    const d = distance(a, goal)
    const aim = pos(goal.x, goal.z)
    if (direct && d > 8 && !this.searching) {
      const t = clamp((d - 8) / 31, 0, 0.68)
      const side = ((slot % 3) - 1) * Math.min(2.4, (d - 8) * 0.16)
      aim.x += this.vx * t + Math.cos(goal.yaw ?? this.last.yaw) * side
      aim.z += this.vz * t - Math.sin(goal.yaw ?? this.last.yaw) * side
    }
    const diff = angle(Math.atan2(a.x - aim.x, a.z - aim.z) - a.yaw)
    move.stopped = speed > 3 && a.speed < 1.6 && d > 8 ? move.stopped + dt : 0
    if (!move.reverse && (move.stopped > 1.1 || (Math.abs(diff) > 2.35 && a.speed < 3.4 && d > 6))) {
      const behind = local(a, 0, a.d * 0.5 + 1.5)
      if (this.space.fits(behind, a.w, 2.7, a.yaw, false, 0, a)) {
        move.reverse = 1.35
        move.turn = Math.sign(diff) || 1
      }
      move.stopped = 0
    }
    let turn = clamp(-diff * 2.85, -1.91, 1.91)
    if (Math.abs(diff) > 0.73) speed = Math.min(speed, 5.3)
    if (this.searching) speed = Math.min(speed, 10.5)
    if (move.reverse > 0) {
      move.reverse = Math.max(0, move.reverse - dt)
      speed = -4.4
      turn = move.turn * -1.09
    }
    a.body.setAngularVelocity(turn * clamp((a.speed + 0.45) / 3, 0, 1))
    const vel = forward(a.yaw, speed)
    a.seek(vel.x, vel.z, a.kind === 'car' ? 12.4 : 10.5, dt)
  }
}
