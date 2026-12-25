import { vehicleFor } from '../fleet.ts'
import type { Actor, Physics } from '../physics.ts'
import { angle, clamp, distance, forward, local, type Pose } from '../world.ts'
import type { StreetCar } from './traffic.ts'
import { offCamera } from './visibility.ts'

type Phase = 'dodge' | 'reel' | 'halt' | 'recover' | 'wreck' | 'back'
type State = {
  phase: Phase
  /** Where the car was driving before anything happened. */
  home: Pose
  hp: number
  timer: number
  age: number
  gear: 1 | -1
  shift: number
  /** Time spent trying to get away without getting anywhere. */
  stuck: number
}
/** Below this the engine, the radiator or the axle has had enough. */
const drivable = 30
/** Every tenth of a second counts as the driver recognises the danger. */
const reaction = 0.22
/** Clear road a car needs in front of it to swing out round a wreck. */
const swing = 7

/** What a driver does about a crash: brake and swerve if there is time, slide,
 * stop, then drive on, limp away or stay where the wreck came to rest. While a
 * car is in here no lane controller touches it. */
export class Aftermath {
  private readonly cars = new Map<Actor, State>()
  private readonly alarm = new Map<Actor, number>()
  /** Condition before the blow. It has already landed when we hear of it. */
  private readonly sound = new Map<Actor, number>()
  /** Seconds spent bumper to bumper behind something that will not move. */
  private readonly jams = new Map<Actor, number>()
  private crashes = 0
  constructor(
    private readonly space: Physics,
    /** A car left in a lay-by has nobody inside to drive it back. */
    private readonly parked: (a: Actor) => boolean,
    /** A mountain road has one lane each way and bends all the time. */
    private readonly mountain: (a: Actor) => boolean
  ) {}
  reset() {
    for (const a of this.cars.keys()) a.wreck = a.hazards = false
    this.cars.clear()
    this.alarm.clear()
    this.sound.clear()
    this.jams.clear()
    this.crashes = 0
  }
  phase(a: Actor) {
    return this.cars.get(a)?.phase
  }

  /** Returns true while the driver has more pressing business than the lane. */
  drive(c: StreetCar, player: Actor, camera: Pose, dt: number) {
    const a = c.actor
    let s = this.cars.get(a)
    if (!a.active || distance(a, player) > 156) {
      this.cars.delete(a)
      this.alarm.delete(a)
      this.sound.delete(a)
      this.jams.delete(a)
      return false
    }
    if (a.adrift) {
      if (!s) this.cars.set(a, (s = this.begin(a, 'reel')))
      else if (s.phase !== 'reel') {
        s.phase = 'reel'
        s.age = 0
      }
    } else if (!s) {
      this.sound.set(a, a.hp)
      const way = this.danger(a, player, dt)
      if (way) {
        this.cars.set(a, (s = this.begin(a, 'dodge')))
        s.gear = way
      } else if (this.jammed(a, dt)) this.cars.set(a, (s = this.begin(a, 'back')))
      else return false
    }
    s.age += dt
    c.steer = 0
    c.braking = true
    switch (s.phase) {
      case 'dodge':
        return this.dodge(c, s, player, dt)
      case 'reel':
        // The physics drags the locked wheels. Nobody is steering.
        if (!a.adrift) this.settle(c, s)
        return true
      case 'halt':
        a.skid(dt)
        s.timer -= dt
        if (s.timer <= 0) this.set(s, 'recover')
        return true
      case 'recover':
        return this.recover(c, s, dt)
      case 'back':
        return this.back(c, s, dt)
      case 'wreck':
        return this.wreck(c, s, player, camera, dt)
    }
  }

  private begin(a: Actor, phase: Phase): State {
    const home = { x: a.x, z: a.z, yaw: a.yaw }
    return { phase, home, hp: this.sound.get(a) ?? 100, timer: 0, age: 0, gear: 1, shift: 0, stuck: 0 }
  }
  private set(s: State, phase: Phase) {
    s.phase = phase
    s.age = s.stuck = s.shift = 0
    s.gear = 1
  }

  /** Which way to swerve, or 0 while the paths stay clear of each other. */
  private danger(a: Actor, player: Actor, dt: number): -1 | 0 | 1 {
    const calm = () => {
      this.alarm.delete(a)
      return 0 as const
    }
    if (!player.motor || player.speed < 6 || a.speed < 2) return calm()
    const dx = player.x - a.x,
      dz = player.z - a.z
    const far = Math.hypot(dx, dz)
    if (far > 62) return calm()
    const sin = Math.sin(a.yaw),
      cos = Math.cos(a.yaw)
    // Nobody can react to what comes up from behind.
    if (-dx * sin - dz * cos < far * -0.1) return calm()
    const vx = player.velocity.x - a.velocity.x,
      vz = player.velocity.y - a.velocity.y
    const rate = vx * vx + vz * vz
    if (rate < 81) return calm()
    const t = -(dx * vx + dz * vz) / rate
    if (t <= 0 || t > 1.35) return calm()
    const mx = dx + vx * t,
      mz = dz + vz * t
    const across = Math.abs(Math.sin(a.yaw - player.yaw))
    const reach = (a.w + player.w) / 2 + ((a.d + player.d) / 2 - (a.w + player.w) / 2) * across * 0.7 + 0.15
    if (Math.hypot(mx, mz) > reach) return calm()
    const seen = (this.alarm.get(a) ?? 0) + dt
    this.alarm.set(a, seen)
    if (seen < reaction) return 0
    this.alarm.delete(a)
    // Two cars in a bend are not going where they point, so the side on which
    // they would pass is a guess. Up there everybody keeps right.
    if (this.mountain(a) && Math.cos(a.yaw - player.yaw) < 0) return 1
    // Away from the side on which the other car is going to pass.
    return mx * cos - mz * sin > 0 ? -1 : 1
  }
  private dodge(c: StreetCar, s: State, player: Actor, dt: number) {
    const a = c.actor
    const speed = Math.max(0, a.longitudinal)
    const apart =
      (player.x - a.x) * (player.velocity.x - a.velocity.x) + (player.z - a.z) * (player.velocity.y - a.velocity.y)
    if ((apart > 0 && s.age > 0.3) || s.age > 1.7 || speed < 0.4) {
      if (this.aligned(a, s)) {
        this.cars.delete(a)
        return false
      }
      this.set(s, 'recover')
      return true
    }
    // One set of tyres does both jobs. Steering only helps while it is free.
    const next = local(a, s.gear * (a.w * 0.5 + 0.75), -a.d * 0.5 - 1.5)
    const room =
      Math.abs(angle(a.yaw - s.home.yaw)) < 0.5 && this.space.fits(next, 1.2, 3, a.yaw, false, 0, a, player)
    const v = forward(a.yaw, room ? Math.max(0, speed - 5.8 * dt) : 0)
    a.seek(v.x, v.z, 8.6, dt)
    this.turn(a, room ? (-s.gear * 4.4) / Math.max(5, speed) : 0, dt, 9)
    c.steer = room ? s.gear : 0
    return true
  }

  private settle(c: StreetCar, s: State) {
    const a = c.actor
    const lost = s.hp - a.hp
    s.hp = a.hp
    const chance = ((a.style * 37 + this.crashes++ * 17) % 11) / 11
    if (a.hp < drivable || this.parked(a)) {
      this.abandon(a, s)
      return
    }
    // A knock on the bumper is a look in the mirror. A dent is a conversation.
    s.phase = 'halt'
    s.age = 0
    s.timer = lost < 3 ? 0.7 + chance * 0.8 : 2.4 + chance * 3.2
    a.hazards = lost >= 3
    if (a.hp < 72) c.cruise *= clamp(0.38 + a.hp / 180, 0.45, 0.8)
  }
  private abandon(a: Actor, s: State) {
    this.set(s, 'wreck')
    a.wreck = a.hazards = true
  }

  private aligned(a: Actor, s: State) {
    const { home } = s
    const side = (a.x - home.x) * Math.cos(home.yaw) - (a.z - home.z) * Math.sin(home.yaw)
    return Math.abs(angle(a.yaw - home.yaw)) < 0.4 && Math.abs(side) < 1.5
  }
  /** Shuffles back towards the lane, in as many moves as it takes. */
  private recover(c: StreetCar, s: State, dt: number) {
    const a = c.actor,
      { home } = s
    if (this.aligned(a, s) || (s.age > 9 && a.speed > 2)) {
      a.hazards = false
      this.cars.delete(a)
      return false
    }
    const side = (a.x - home.x) * Math.cos(home.yaw) - (a.z - home.z) * Math.sin(home.yaw)
    const delta = angle(home.yaw + clamp(side * 0.2, -0.8, 0.8) - a.yaw)
    const free = (gear: number) =>
      this.space.clear(local(a, 0, -gear * (a.d * 0.5 + 0.55)), a.w * 0.92, 0.9, a.yaw, false, a.floor, a)
    s.shift = Math.max(0, s.shift - dt)
    if (s.gear > 0 && !s.shift && (!free(1) || (Math.abs(delta) > 1.4 && s.age < 0.1))) {
      s.gear = -1
      s.shift = 1.5
    } else if (s.gear < 0 && (!s.shift || !free(-1))) {
      s.gear = 1
      s.shift = 0.6
    }
    const go = free(s.gear)
    s.stuck = a.speed < 0.3 ? s.stuck + dt : 0
    if (s.stuck > 5) {
      this.abandon(a, s)
      return true
    }
    const pace = go ? (s.gear > 0 ? 3 : -2) : 0
    const v = forward(a.yaw, pace)
    a.seek(v.x, v.z, 3.6, dt)
    // Both gears bring the nose round the same way, on the same lock.
    const lock = clamp(delta * 2, -1, 1)
    this.turn(a, (lock * Math.abs(a.longitudinal)) / (vehicleFor(a).wheelbase * 1.55), dt, 11)
    c.steer = -lock * s.gear
    c.braking = !go
    return true
  }
  private turn(a: Actor, rate: number, dt: number, stiff: number) {
    const spin = a.body.getAngularVelocity()
    // The solver turns the other way round.
    a.body.setAngularVelocity(spin + (-rate - spin) * (1 - Math.exp(-dt * stiff)))
  }

  /** What stands within reach of the front bumper, and how far off it is. */
  private ahead(a: Actor) {
    const span = a.d * 0.5 + swing
    const end = local(a, 0, -span)
    const hit = this.space.trace(
      { x: a.x, y: 0.63, z: a.z },
      { ...end, y: 0.63 },
      0,
      (b) => b === a || b.prop || b.person,
      a.w * 0.45
    )
    return hit.actor?.motor ? { car: hit.actor, gap: hit.t * span - a.d * 0.5 } : null
  }
  /** A queue behind a wreck is stuck from the front, and frees itself from
   * the back: whoever follows a jammed car is jammed as well. */
  private jammed(a: Actor, dt: number) {
    // Inching up to the next bumper is not getting anywhere.
    if (a.speed > 1 || a.stunned) {
      this.jams.delete(a)
      return false
    }
    const before = this.jams.get(a) ?? 0
    const now = before + dt
    this.jams.set(a, now)
    // Look twice a second. Most cars standing still are only at a light.
    if (Math.floor(now * 2) === Math.floor(before * 2)) return false
    const front = this.ahead(a)
    if (!front || !(front.car.disabled || (this.jams.get(front.car) ?? 0) > 100)) {
      if (now > 100) this.jams.set(a, 0.01)
      return false
    }
    // Past this mark the car counts as stuck for those behind it.
    if (now > 2.5 && now < 100) this.jams.set(a, 100.01)
    return now > 2.5 && front.gap < swing - 1 && this.behind(a, 1.1)
  }
  private behind(a: Actor, room: number) {
    return this.space.clear(local(a, 0, a.d * 0.5 + room * 0.5 + 0.1), a.w * 0.94, room, a.yaw, false, a.floor, a)
  }
  private back(c: StreetCar, s: State, dt: number) {
    const a = c.actor
    s.shift -= dt
    if (s.shift <= 0) {
      s.shift = 0.25
      const front = this.ahead(a)
      if (s.age > 5 || !this.behind(a, 0.7) || !front || front.gap > swing - 0.6) {
        this.cars.delete(a)
        this.jams.delete(a)
        c.blocked = c.delay = 0
        return false
      }
    }
    const v = forward(a.yaw, -1.9)
    a.seek(v.x, v.z, 3, dt)
    this.turn(a, 0, dt, 9)
    c.braking = false
    return true
  }

  private wreck(c: StreetCar, s: State, player: Actor, camera: Pose, dt: number) {
    const a = c.actor
    a.skid(dt)
    if (s.age > 7 && distance(a, player) > 34 && offCamera(camera, a, true)) {
      // Beyond every controller's range, so each district replaces the car
      // the way it replaces any other that was left behind.
      this.cars.delete(a)
      a.reset({ x: player.x + 4000, z: player.z + 4000, yaw: 0 })
      a.body.setLinearVelocity({ x: 0, y: 0 })
      c.cruise = 0
      return false
    }
    // Boxed in rather than broken: try again once there is room.
    if (a.hp >= drivable && !this.parked(a) && s.age > 5) {
      const free = [1, -1].some((gear) =>
        this.space.clear(local(a, 0, -gear * (a.d * 0.5 + 0.9)), a.w, 1.6, a.yaw, false, a.floor, a)
      )
      s.age = 0
      if (free) {
        a.wreck = false
        this.set(s, 'recover')
      }
    }
    return true
  }
}
