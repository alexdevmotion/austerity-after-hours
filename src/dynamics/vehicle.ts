import { axlePlane } from '../render/carpati/grade.ts'
import { clamp } from '../world.ts'
import type { ChassisState, WheelState } from './contract.ts'
import { Gearbox, overrun, torque } from './gearbox.ts'
import { patch, sampleGround, type Patch } from './ground.ts'
import type { Spec, WheelSpec } from './specs.ts'

const gravity = 9.81
const substeps = 8
/** Metres a tyre rolls before it answers a new slip, along and across. */
const relaxation = { along: 0.24, across: 0.36 }

/** Position and velocity of the footprint, owned by the contact solver. The
 * turn rate is clockwise from above, the way its angles run. */
export type Motion = { x: number; z: number; yaw: number; vx: number; vz: number; turn: number }
/** What the driver does with hands and feet. */
export type Controls = {
  gas: number
  brake: number
  hand: boolean
  reverse: boolean
  /** Angle of the front wheels, positive to the right. */
  steer: number
  /** Damping of a spin, per second, see the pilot. */
  aid: number
  /** Health of the engine, 0 to 1. */
  power: number
  rain: number
  /** Extra resistance of a climb, m/s², see `haul`. */
  haul: number
}

class Wheel {
  readonly ground: Patch = patch()
  /** Bumps under the tread at the start and the end of the step. */
  from = 0
  to = 0
  /** Height and speed of the hub, from its place at rest on level ground. */
  y = 0
  vy = 0
  rate = 0
  spin = 0
  /** Stretch of the tread, along and across. */
  along = 0
  across = 0
  load: number
  fx = 0
  fy = 0
  /** Slip on each axis where 1 is the peak. */
  sx = 0
  sy = 0
  slip = 0
  slideX = 0
  slideZ = 0
  steer = 0
  /** Angle that the arm of the rear axle gives when the throttle shuts in a
   * bend, and the push it had got used to. */
  toe = 0
  wound = 0
  /** Damage: 0 straight, 1 folded under the wing. */
  bent = 0
  torque = 0
  // The grip curve of the tyre on its present surface.
  peak = 1
  bend = 1.4
  stretch = 1.8
  kx = 1
  ky = 1
  constructor(
    readonly spec: WheelSpec,
    readonly state: WheelState
  ) {
    this.load = spec.load
  }
}

/** A sprung body on four or six wheels. Pure and deterministic: the same
 * motion, controls and ground always give the same answer. */
export class Vehicle {
  readonly wheels: Wheel[]
  readonly chassis: ChassisState
  readonly box = new Gearbox()
  /** Engine speed against the rated one, for the gauges and the ear. */
  rev = 0
  /** Turbo pressure, 0 to 1. */
  private spool = 0
  /** Body height, slope along and across, and their rates, in the world. */
  private y = 0
  private vy = 0
  private pitch = 0
  private pitchRate = 0
  private roll = 0
  private rollRate = 0
  private known = false
  private nextX = 0
  private nextZ = 0
  private yaw = 0
  /** What the pedal would push the car with on the floor, newtons at the
   * tread, once the engine has been spun up with it. */
  thrust = 0
  /** How much a shut throttle is upsetting the rear axle, 0 on most cars. */
  snap = 0
  asleep = false
  /** Speeds of the centre of gravity along and across the car. */
  u = 0
  w = 0

  constructor(
    readonly spec: Spec,
    private readonly ground = sampleGround
  ) {
    this.wheels = spec.wheels.map(
      (p) =>
        new Wheel(p, {
          compression: 0,
          load: p.load,
          slip: 0,
          slideX: 0,
          slideZ: 0,
          spin: 0,
          rate: 0,
          steer: 0,
          grounded: true,
          surface: 'asphalt',
          wet: 0,
          flat: false,
        })
    )
    this.chassis = { heave: 0, pitch: 0, roll: 0, wheels: this.wheels.map((p) => p.state) }
  }

  private sample(m: Motion, dt: number, rain: number) {
    const x = m.x + m.vx * dt,
      z = m.z + m.vz * dt,
      yaw = m.yaw - m.turn * dt
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    this.snap = 0
    for (const p of this.wheels) {
      const ahead = p.spec.x + this.spec.centre
      const g = this.ground(x - s * ahead + c * p.spec.y, z - c * ahead - s * p.spec.y, rain, p.ground)
      p.from = p.to
      p.to = g.height
      if (p.state.flat) p.to -= 0.055
      if (p.bent) p.to += 0.012 * p.bent * Math.sin(p.spin)
      this.shape(p)
      if (!p.spec.front && p.load > 1) {
        // The push of the engine winds the arm up. Let go in a bend it springs
        // back and points the wheel out of the corner, until it has settled.
        const push = p.fx / p.load
        p.wound += (push - p.wound) * Math.min(1, dt / 0.8)
        const jolt = this.spec.toe * clamp(p.wound - push - 0.06, 0, 0.35)
        p.toe -= (jolt * clamp(p.fy / p.load, -1, 1) + p.toe) * 0.25
        // The tread is still busy with the change of load.
        p.peak *= 1 - Math.min(0.4, jolt * 0.3)
        this.snap = Math.max(this.snap, jolt)
      }
    }
  }
  /** Prepare the grip curve once a step, not once a substep. */
  private shape(p: Wheel) {
    const { tread } = this.spec,
      g = p.ground
    const speed = Math.hypot(this.u, this.w)
    const slide = Math.min(0.97, tread.slide * g.slide)
    p.bend = 2 - (2 / Math.PI) * Math.asin(slide)
    p.stretch = Math.tan(Math.PI / (2 * p.bend))
    const film = 1 - (1 - tread.wet) * Math.min(1, g.wet * 1.5) * (1 - g.loose)
    // Deep water lifts a fast tyre off the road.
    const float = 1 - 0.5 * clamp((g.wet - 0.45) * 1.8, 0, 1) * clamp((speed - 15) / 18, 0, 1) * (1 - g.loose)
    const rubber = 1 + (tread.loose - 1) * Math.min(1, g.loose * 2)
    p.peak =
      tread.grip * p.spec.grip * g.grip * film * float * rubber * (p.state.flat ? 0.55 : 1) * (1 - 0.18 * p.bent)
    p.kx = 1 / (relaxation.along * tread.along * g.slip)
    p.ky = 1 / (relaxation.across * tread.across * g.slip * (p.state.flat ? 1.7 : 1))
  }

  /** Stand the car on its springs wherever it has been put. */
  private settle(m: Motion, rain: number) {
    const still = { ...m, vx: 0, vz: 0, turn: 0 }
    this.sample(still, 0, rain)
    const plane = this.plane()
    this.y = plane.y
    this.pitch = plane.along
    this.roll = plane.across
    const climb = this.u * plane.along - this.w * plane.across
    this.vy = climb
    this.pitchRate = this.rollRate = 0
    for (const p of this.wheels) {
      p.from = p.y = p.to
      p.vy = climb
      p.along = p.across = p.fx = p.fy = p.sx = p.sy = 0
      p.rate = this.u / this.spec.radius
      p.load = p.spec.load
    }
    this.known = true
  }
  /** Least-squares plane under the tyres. `across` falls to the right. */
  private plane() {
    let y = 0,
      along = 0,
      across = 0,
      xx = 0,
      yy = 0,
      mean = 0
    for (const p of this.wheels) mean += p.spec.x / this.wheels.length
    for (const p of this.wheels) y += p.to / this.wheels.length
    for (const p of this.wheels) {
      const x = p.spec.x - mean
      along += x * p.to
      across -= p.spec.y * p.to
      xx += x * x
      yy += p.spec.y * p.spec.y
    }
    along /= xx
    return { y: y - along * mean, along, across: across / yy }
  }

  /** Advance the velocities in `m` by one tick. The solver moves the body. */
  step(m: Motion, controls: Controls, dt: number) {
    const { spec, wheels, box } = this
    const cos = Math.cos(m.yaw),
      sin = Math.sin(m.yaw)
    // Work about the centre of gravity, which sits ahead of or behind the
    // middle of the footprint.
    let u = -sin * m.vx - cos * m.vz,
      w = cos * m.vx - sin * m.vz + m.turn * spec.centre,
      q = m.turn
    this.u = u
    this.w = w
    const moved = Math.hypot(m.x - this.nextX, m.z - this.nextZ)
    const jumped = !this.known || moved > 0.5 + 0.02 * Math.abs(u) || Math.abs(m.yaw - this.yaw) > 0.6 + 7 * dt
    if (this.asleep) {
      const idle = controls.gas < 0.01 && u * u + w * w + q * q < 1e-5 && moved < 0.002
      if (idle && !jumped) return
      this.asleep = false
    }
    if (jumped && Math.cos(m.yaw - this.yaw) < 0.9) this.known = false
    if (jumped || !this.known) this.settle(m, controls.rain)
    this.sample(m, dt, controls.rain)

    box.step(spec, Math.abs(u), controls.gas, controls.reverse, dt)
    const gate = (box.gear < 0 ? spec.reverse : spec.gates[Math.max(0, box.gear - 1)]) / this.crawler(u)
    const way = box.gear < 0 ? -1 : 1
    const driven = spec.transfer ? wheels.length : wheels.filter((p) => p.spec.driven).length
    const force = (spec.watts / gate) * controls.power
    const clutch = controls.hand ? 0 : box.clutch
    const launch = spec.truck ? 0.5 : 0.42
    const flywheel = (2 * spec.flywheel * spec.radius ** 2) / gate ** 2 / driven
    this.spool += (controls.gas * clamp(this.rev * 1.7, 0, 1) - this.spool) * (1 - Math.exp(-dt * 2.6))
    const blow = 1 - spec.boost * 1.5 * (1 - this.spool)

    // The makers' top speed is where the valves begin to float.
    const governor = way > 0 ? clamp((spec.top + 0.2 - u) * 2, 0, 1) : clamp((u + spec.reverse + 0.4) * 2, 0, 1)

    const spun = this.rev > launch ? (flywheel * driven) / (spec.mass * spec.radius ** 2) : 0
    this.thrust = (force * clutch * blow * torque(spec, Math.max(launch, this.rev))) / (1 + spun)

    const h = dt / substeps
    const r = spec.radius
    let sprung = spec.mass
    for (const p of wheels) sprung -= p.spec.unsprung
    const nominal = (spec.mass * gravity) / wheels.length
    const slope = this.slopes()
    const gx = (-gravity * slope.along) / (1 + slope.along ** 2)
    const gy = (gravity * slope.across) / (1 + slope.across ** 2)
    const anti = 0.12
    // Two wheels in the air are a warning. Let the outer tyres give before
    // the third one goes.
    const lean = this.roll - slope.across
    let turned = 0

    for (let n = 1; n <= substeps; n++) {
      const t = n / substeps
      let mean = 0
      for (const p of wheels) if (p.spec.driven) mean += p.rate
      mean = (mean * r) / driven
      const rev = Math.max(0, (mean * way) / gate)
      const slipping = rev < launch && controls.gas > 0.02
      const locked = !slipping && clutch > 0.35 && rev > 0.1
      let push = 0
      if (slipping) push = torque(spec, launch) * controls.gas
      else if (rev > 0.1) push = torque(spec, rev) * controls.gas - overrun(rev) * (1 - controls.gas)
      push *= force * clutch * way * (push > 0 ? blow * governor : 1)
      this.rev = slipping ? Math.max(rev, launch * (0.5 + 0.5 * controls.gas)) : rev

      let fx = 0,
        fy = 0,
        moment = 0,
        lift = 0,
        tip = 0,
        heel = 0
      for (let i = 0; i < wheels.length; i += 2) {
        const a = wheels[i],
          b = wheels[i + 1]
        const tail = i > 0
        const bar = (spec.bars[+tail] * this.spread(a, b)) / (4 * spec.track * spec.track)
        const link = ((a.fy + b.fy) * spec.pivots[+tail]) / (2 * spec.track)
        for (const p of [a, b]) {
          const s = p.spec
          const right = p === b
          // Suspension.
          const body = this.y + this.pitch * s.x - this.roll * s.y
          const bodyRate = this.vy + this.pitchRate * s.x - this.rollRate * s.y
          const bump = p.y - body,
            bumpRate = p.vy - bodyRate
          const rest = s.load - s.unsprung * gravity
          let spring = Math.max(0, rest + s.spring * bump) - rest
          const droop = Math.min(rest / s.spring, spec.travel * 1.25)
          if (bump > spec.travel) spring += (bump - spec.travel) * s.spring * 8
          else if (bump < -droop) spring += (bump + droop) * s.spring * 5
          spring += clamp((bumpRate > 0 ? s.bump : s.rebound) * bumpRate, -1.5 * rest, 2.2 * rest)
          spring += right ? bar : -bar
          const jack = right ? -link : link
          const road = p.from + (p.to - p.from) * t
          const load = Math.max(0, s.load + s.tyre * (road - p.y))
          p.load = load
          p.vy += (h * (load - s.load - spring - jack)) / s.unsprung
          p.y += h * p.vy
          lift += spring + jack
          tip += (spring + jack) * s.x
          heel -= (spring + jack) * s.y

          // Tyre.
          const c = Math.cos(p.steer + p.toe),
            d = Math.sin(p.steer + p.toe)
          const vx = u - q * s.y,
            vy = w + q * s.x
          const roll = vx * c + vy * d,
            side = vy * c - vx * d
          const creep = p.rate * r - roll
          const pace = Math.max(Math.abs(roll), Math.abs(p.rate * r), Math.abs(side))
          p.along = (p.along + h * creep) / (1 + (h * pace) / relaxation.along)
          p.across = (p.across - h * side) / (1 + (h * pace) / relaxation.across)
          const settle = (p.rate ? 0.006 : 0.03) / (1 + pace)
          p.sx = (p.along + settle * creep) * p.kx
          p.sy = (p.across - settle * side) * p.ky
          let slip = Math.hypot(p.sx, p.sy)
          // A tread that slides lets go of its stretch, so that a car which
          // stops on locked wheels does not spring back.
          const hold = 1.1 + 2.5 * pace
          if (slip > hold) {
            const left = hold / slip
            p.along *= left
            p.across *= left
            p.sx *= left
            p.sy *= left
            slip = hold
          }
          p.slip = slip
          let grip =
            p.peak *
            clamp(1.09 - (0.09 * load) / nominal, 0.72, 1.12) *
            load *
            Math.sin(p.bend * Math.atan(p.stretch * slip))
          if (Math.abs(lean) > 0.17 && load > s.load) grip *= clamp(1.7 - Math.abs(lean) * 4.1, 0.35, 1)
          const tx = slip > 1e-6 ? (grip * p.sx) / slip : 0,
            ty = slip > 1e-6 ? (grip * p.sy) / slip : 0
          p.fy = tx * d + ty * c
          p.fx = tx * c - ty * d
          fx += p.fx
          fy += p.fy
          moment += s.x * p.fy - s.y * p.fx

          // Hub: engine, brakes, bearings and mud.
          const pull = s.driven ? (push * r) / driven : 0
          const inertia = s.inertia + (s.driven && locked ? flywheel : 0)
          const free = p.rate + (h * (pull - r * tx)) / inertia
          const valve = s.front ? 1 : Math.min(1, load / s.load) ** 0.95
          const rolling = (spec.roller + p.ground.drag + (p.state.flat ? 0.07 : 0) + 0.02 * p.bent) * load * r
          const stop = controls.brake * s.brake * valve + (controls.hand ? s.hand : 0) + rolling
          p.rate = Math.sign(free) * Math.max(0, Math.abs(free) - (h * stop) / inertia)
          p.spin += h * p.rate
          p.slideX = creep
          p.slideZ = side
        }
        if (spec.lock && a.spec.driven) this.couple(a, b, spec.lock * (240 + 0.5 * Math.abs((push * r) / 2)), h)
      }
      if (spec.transfer) this.join(h)

      const speed = Math.hypot(u, w)
      const air = spec.drag * speed
      const climb = controls.haul * clamp(u / 1.5, -1, 1)
      const ax = (fx - air * u) / spec.mass + gx - climb,
        ay = (fy - air * w) / spec.mass + gy
      u += h * (ax + w * q)
      w += h * (ay - u * q)
      q += h * (moment / spec.yaw - controls.aid * q)
      turned += h * q

      this.vy += (h * lift) / sprung
      this.pitchRate += (h * (tip + fx * spec.cg * (1 - anti))) / spec.pitch
      this.rollRate +=
        (h * (heel - fy * spec.cg + sprung * gravity * spec.cg * 0.8 * (this.roll - slope.across))) / spec.roll
      this.y += h * this.vy
      this.pitch += h * this.pitchRate
      this.roll += h * this.rollRate
    }

    const speed = Math.hypot(u, w)
    const held = controls.hand || (controls.brake > 0.3 && controls.gas < 0.01)
    if (held && speed < 0.035 && Math.abs(q) < 0.02) {
      u = w = q = 0
      let calm = Math.abs(this.vy) + Math.abs(this.pitchRate) + Math.abs(this.rollRate)
      for (const p of wheels) {
        calm += Math.abs(p.vy)
        p.rate = 0
      }
      this.asleep = calm < 0.004
    }
    this.u = u
    this.w = w
    const yaw = m.yaw - turned
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const side = w - q * spec.centre
    m.vx = -s * u + c * side
    m.vz = -c * u - s * side
    m.turn = q
    this.nextX = m.x + m.vx * dt
    this.nextZ = m.z + m.vz * dt
    this.yaw = yaw
    this.publish(m.x, m.z, m.yaw)
  }
  /** The low range of a cross-country car, for walking pace off the tarmac. */
  private crawler(speed: number) {
    const { spec, box, wheels } = this
    if (!spec.transfer || box.gear > 1 || wheels[0].ground.loose < 0.5) return 1
    return 1 + 0.9 * clamp((spec.gates[0] * 0.5 - Math.abs(speed)) / (spec.gates[0] * 0.15), 0, 1)
  }
  private spread(a: Wheel, b: Wheel) {
    return b.y - a.y + this.roll * 2 * this.spec.track
  }
  /** Friction plates or a worm pull two hubs towards one speed. */
  private couple(a: Wheel, b: Wheel, limit: number, h: number) {
    const inertia = (a.spec.inertia + b.spec.inertia) / 4
    const give = clamp((a.rate - b.rate) * inertia, -limit * h, limit * h)
    a.rate -= give / a.spec.inertia
    b.rate += give / b.spec.inertia
  }
  /** Four-wheel drive: the shafts to the two axles turn together. */
  private join(h: number) {
    const [a, b, c, d] = this.wheels
    const front = (a.rate + b.rate) / 2,
      rear = (c.rate + d.rate) / 2
    const limit = 2600 * h
    const give = clamp((front - rear) * 0.45 * a.spec.inertia, -limit, limit)
    for (const p of [a, b]) p.rate -= give / p.spec.inertia
    for (const p of [c, d]) p.rate += give / p.spec.inertia
  }
  private slopes() {
    const { wheels } = this
    const last = wheels.length - 1
    const front = wheels[0].ground.level + wheels[1].ground.level,
      rear = wheels[last].ground.level + wheels[last - 1].ground.level
    const run = wheels[0].spec.x - wheels[last].spec.x
    const left = wheels[0].ground.level + wheels[last - 1].ground.level,
      right = wheels[1].ground.level + wheels[last].ground.level
    return {
      along: clamp((front - rear) / (2 * run), -1.2, 1.2),
      across: clamp((left - right) / (4 * this.spec.track), -1.2, 1.2),
    }
  }

  /** Attitude against the plane that the model is drawn on. */
  private publish(x: number, z: number, yaw: number) {
    const { chassis, spec, wheels } = this
    const flat = wheels.every((p) => p.ground.level === 0)
    const base = flat ? undefined : axlePlane({ x, z, yaw, w: spec.w, d: spec.d })
    const along = base ? Math.tan(base.pitch) : 0,
      across = base ? -Math.tan(base.bank) : 0,
      level = base ? base.y : 0
    chassis.heave = clamp(this.y - this.pitch * spec.centre - level, -0.16, 0.35)
    chassis.pitch = clamp((this.pitch - along) / (1 + along * along), -0.16, 0.16)
    chassis.roll = clamp((this.roll - across) / (1 + across * across), -0.3, 0.3)
    for (const p of wheels) {
      const body = this.y + this.pitch * p.spec.x - this.roll * p.spec.y
      const out = p.state
      out.compression = clamp(p.y - body, -0.17, 0.14)
      out.load = p.load
      out.slip = p.load > 1 ? p.slip : 0
      out.slideX = p.slideX
      out.slideZ = p.slideZ
      out.spin = p.spin
      out.rate = p.rate
      out.steer = p.steer
      out.grounded = p.load > 0
      out.surface = p.ground.surface
      out.wet = p.ground.wet
    }
  }
}
