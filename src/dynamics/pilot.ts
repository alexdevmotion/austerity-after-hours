import { clamp } from '../world.ts'
import type { Vehicle } from './vehicle.ts'

const blend = (v: number, to: number, rate: number, dt: number) => v + (to - v) * (1 - Math.exp(-rate * dt))
const gravity = 9.81

/** Turns a stick or four keys into what a practised driver would do: the wheel
 * is turned until the front tyres are at their best, unwound when the tail
 * steps out, and a pedal held to the floor is worked around the point where
 * the wheels lock or spin. Anything short of full travel is passed on as is. */
export class Pilot {
  stick = 0
  gas = 0
  brake = 0
  steer = 0
  /** Damping of a spin, per second. Four keys cannot feather a slide that has
   * gone past the lock of the wheels, so this much help comes for free. */
  aid = 0
  private easeBrake = 1
  private easeGas = 1
  private felt = 0
  private spun = 0
  private sense = 0

  reset() {
    this.stick = this.gas = this.brake = this.steer = this.aid = 0
    this.easeBrake = this.easeGas = 1
    this.felt = this.spun = this.sense = 0
  }
  /** With the handbrake up the driver wants the tail out, and holds it. */
  hands(turn: number, car: Vehicle, rate: number, dt: number, hand = false) {
    const { spec, u, w } = car
    const v = Math.abs(u)
    const fast = clamp((v - 16) / 12, 0, 1)
    this.stick = blend(this.stick, turn, turn ? 8 : 11 + 5 * fast, dt)
    const [left, right] = car.wheels
    const nose = left.spec.x,
      tail = car.wheels.at(-1)!.spec.x
    const reach = spec.tread.across * Math.max(left.ground.slip, right.ground.slip)
    // At a walking pace the wheel goes to the stop. Faster, full travel
    // means the angle where the tyres pull hardest.
    const slow = clamp((13 - v) / 9, 0, 1)
    const limit = reach * (0.96 - 0.18 * clamp((v - 20) / 25, 0, 1))
    const full = limit + (spec.steer - limit) * slow * slow
    let angle = this.stick * full
    if (u > 1) {
      // Where the front axle is really going, and how far the tail has gone.
      const path = Math.atan2(w + rate * nose, Math.max(u, 2)) * clamp(u - 1, 0, 1)
      const drift = Math.atan2(w + rate * tail, Math.max(u, 2)) / reach
      // Hands follow where the tail is heading, not only where it is.
      this.sense = blend(this.sense, drift, 6, dt)
      const going = this.sense + (drift - this.sense) * 3.2
      // Nobody is ready for a tail that lets go as the throttle shuts.
      const slide = clamp(
        Math.abs(going) - 0.78 - car.snap * 2.5,
        0,
        hand ? 0.55 + clamp(Math.abs(drift) * reach * 4 - 1.3, 0, 0.5) : 1.3
      )
      // Turning into a slide is what the hands undo.
      const into = clamp(-this.stick * Math.sign(going), 0, 1)
      const caster = 0.22 + 0.78 * Math.min(1, Math.max(Math.abs(this.stick), slide))
      // With no corner to hold they go past straight, to push the nose back.
      const catching = hand ? 0 : 0.8 * reach * Math.min(1, 1.6 * slide) * (1 - Math.abs(this.stick))
      angle = this.stick * full * (1 - slide * into) + path * caster + catching * Math.sign(going)
      const safe = (1.25 * spec.tread.grip * gravity) / Math.max(u, 4)
      const excess = rate - clamp(rate, -safe, safe)
      if (!hand) angle -= 0.16 * excess * fast
    }
    this.aid = hand || u < 3 ? 0 : 3 * clamp((Math.abs(Math.atan2(w, u)) - 0.28) * 4, 0, 1)
    angle = clamp(angle, -spec.steer, spec.steer)
    const reachable = (spec.truck ? 1.9 : 3) * dt
    this.steer += clamp(angle - this.steer, -reachable, reachable)
  }
  feet(gas: number, brake: number, car: Vehicle, dt: number) {
    const v = Math.abs(car.u)
    // Air brakes take a moment to fill.
    this.brake = brake ? Math.min(brake, this.brake + dt * (car.spec.truck ? 3 : 7)) : 0
    this.gas = blend(this.gas, gas, gas > this.gas ? 9 : 14, dt)
    let locking = 0,
      spinning = 0
    let hold = 0,
      full = 0,
      push = 0
    for (const p of car.wheels) {
      if (p.spec.front) {
        hold += p.peak * p.load * car.spec.radius
        full += p.spec.brake
        if (p.load > 0.2 * p.spec.load) locking = Math.max(locking, p.slip)
      }
      if (p.spec.driven) {
        push += p.peak * p.load
        if (Math.abs(p.slideX) > 1.4) spinning = Math.max(spinning, Math.abs(p.sx))
      }
    }
    const loose = Math.max(car.wheels[0].ground.loose, car.wheels[1].ground.loose)
    // The foot knows roughly what the road will take, but a moment late: the
    // wheels chirp first, then roll on at the edge. On gravel it lets them dig.
    this.felt = blend(this.felt, locking, 14, dt)
    const over = v > 4 ? clamp((this.felt - 1.15 - loose) * 0.45, 0, 0.4) : 0
    const bite = v > 4 ? clamp((hold / full) * (1.05 + 0.3 * loose), 0.15, 1) : 1
    this.easeBrake = brake > 0.99 ? blend(this.easeBrake, bite * (1 - over), 9, dt) : 1
    this.spun = blend(this.spun, spinning, 14, dt)
    const wild = clamp((this.spun - 1.8 - 2 * loose) * 0.14, 0, 0.3)
    // The first part of the pedal only makes up for the drag of the engine.
    const traction = clamp(((push / Math.max(1, car.thrust)) * (1.1 + 0.5 * loose) + 0.18) / 1.18, 0.2, 1)
    this.easeGas = gas > 0.95 ? blend(this.easeGas, traction * (1 - wild), 9, dt) : 1
  }
  get pressure() {
    return this.brake > 0.99 ? this.easeBrake : this.brake
  }
  get throttle() {
    return this.gas > 0.95 ? this.easeGas * this.gas : this.gas
  }
}
