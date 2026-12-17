import { doorSpace, vehicleFor } from './fleet.ts'
import type { Actor } from './physics.ts'
import { behindWheel, type Transfer } from './motor.ts'
import { angle, clamp, local } from './world.ts'

const mix = (from: number, to: number, t: number) => from + (to - from) * t
const ease = (t: number, from: number, to: number) => {
  const u = clamp((t - from) / (to - from), 0, 1)
  return u * u * (3 - 2 * u)
}

/** The chosen door is held fully open between the reach for the handle
 * and the step into the seat. Both actors move in the same chassis frame.
 * The last driver pose is also the spawn point of the physical pedestrian. */
export class Takeover {
  phase = 0
  get grounded() {
    return this.phase >= 0.74
  }
  constructor(
    readonly car: Actor,
    readonly person: Actor,
    public side = -1
  ) {}

  driver() {
    if (!this.phase) return behindWheel(this.car)
    const car = this.car,
      v = vehicleFor(car),
      b = doorSpace(car),
      t = this.phase
    const side = this.side
    const crossing = side > 0 ? ease(t, 0.015, 0.33) : 0
    const free = ease(t, side > 0 ? 0.28 : 0.225, 0.766)
    const turn = ease(t, side > 0 ? 0.23 : 0.1, 0.53)
    const step = ease(t, 0.34, 1)
    const x = mix(v.seatX * (2 * crossing - 1), side * (v.w / 2 + 0.68), free)
    const z = mix(v.seatZ - 0.074 * turn, b.z + b.d / 2 + 0.46, step)
    const seat = 1 - ease(t, 0.25, 0.69)
    // Truck drivers descend via the step below the cab.
    const rise = v.heavy ? 1 - 0.5 * (ease(t, 0.28, 0.52) + ease(t, 0.52, 0.74)) : seat
    return {
      ...local(car, x, z),
      y: mix(0.009, v.seatY, rise),
      yaw: angle(car.yaw - side * (1.52 * turn + 1.4 * ease(t, 0.49, 0.96))),
      seat,
      reaction: 0.54 * ease(t, 0.42, 0.79),
    }
  }

  hero(entry: Transfer) {
    const { car, phase: t } = this
    const p = entry.pose(car)
    if (!t || t >= 1) return p
    const v = vehicleFor(car)
    const lean = ease(t, 0, 0.16)
    const back = ease(t, 0.18, 0.57)
    const recover = ease(t, 0.7, 1)
    // Step out first, then pivot in front of the driver, leaving a clear
    // lane towards the rear wheel. Return to the trim to finish boarding.
    const brace = v.heavy ? 0.115 : Math.max(0.255, 0.71 - (v.w / 2 - v.seatX))
    const load = ease(t, 0.22, 0.41) * (1 - ease(t, 0.47, 0.615))
    const x = this.side * (v.w / 2 + mix(brace, 1.09, back) - 0.07 * load)
    const z = v.seatZ + mix(v.heavy ? 0.05 : 0.2, 0.04, ease(t, 0.34, 0.62))
    const q = local(car, x, z)
    const weight = lean * (1 - recover)
    const facing = this.side * (1.32 + 1.16 * ease(t, 0.45, 0.74))
    return {
      x: mix(p.x, q.x, weight),
      z: mix(p.z, q.z, weight),
      y: mix(p.y, 0.009, ease(t, 0.29, 0.55) * (1 - ease(t, 0.8, 1))),
      yaw: angle(p.yaw + angle(car.yaw + facing - p.yaw) * weight),
    }
  }
}
