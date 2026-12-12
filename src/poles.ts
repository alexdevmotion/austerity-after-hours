import type { Actor, Impact } from './physics.ts'
import { lamps } from './obstacles.ts'
import { clamp } from './world.ts'

export interface FallenPole {
  base: Actor
  at: number
  dx: number
  dz: number
  duration: number
  travel: number
  lateral: number
}

/** Once snapped the mast is low enough to roll over. Keep the fixture for
 * in-place restarts, but remove it from contacts, raycasts and spawn checks. */
export class PoleField {
  readonly fallen = new Map<number, FallenPole>()
  revision = 0

  reset() {
    for (const pole of this.fallen.values()) pole.base.active = true
    this.fallen.clear()
    this.revision++
  }

  hit({ a, b, normal, speed }: Impact, time: number) {
    const base = a.lamp !== undefined ? a : b
    if (base.lamp === undefined || !base.active || !lamps[base.lamp]) return false
    const car = a === base ? b : a
    if (!car.motor || car.kind === 'tram') return false

    // A heavier chassis can shear the same anchor bolts at lower speed.
    // Use closing speed at the contact so brushing past won't fell a lamp.
    const threshold = Math.max(3.7, Math.sqrt(42000 / car.body.getMass()))
    if (speed < threshold) return false
    const sign = car === a ? 1 : -1
    const dx = sign * normal.x,
      dz = sign * normal.z
    // Planck has resolved a solid wall already. Retain the tangential slide,
    // undo the hard-wall rebound, and spend energy on tearing out the pole.
    const v = car.velocity
    const through = 0.82 * Math.sqrt(speed ** 2 - threshold ** 2)
    const gain = Math.max(0, through - dx * v.x - dz * v.y)
    car.body.setLinearVelocity({ x: v.x + gain * dx, y: v.y + gain * dz })
    car.body.setAngularVelocity(clamp(car.body.getAngularVelocity() * 0.46, -2.3, 2.3))

    // The broken foot slides off the nearest corner of the bumper. Without
    // this transfer a tall, still-vertical mast would cut through the cabin.
    const duration = clamp(1.34 - speed * 0.031, 0.56, 1.18)
    const offset = (base.x - car.x) * dz - (base.z - car.z) * dx
    const [, , armX, armZ] = lamps[base.lamp]
    const side = Math.abs(offset) > 0.05 ? Math.sign(offset) : armX * dz - armZ * dx < 0 ? -1 : 1
    const lateral = side * Math.max(0.18, car.w * 0.5 + 0.36 - Math.abs(offset))
    base.active = false
    this.fallen.set(base.lamp, { base, at: time, dx, dz, duration, lateral, travel: through * duration * 0.5 })
    this.revision++
    return true
  }
}

/** Rotation from upright. Angular acceleration increases under gravity,
 * followed by a short diminishing bounce as the head hits the street. */
export function lean(elapsed: number, duration: number) {
  const t = Math.max(0, elapsed / duration)
  if (t <= 1) return (Math.PI / 2) * t * (0.32 + t * 0.68)
  const rest = elapsed - duration
  if (rest > 0.7) return Math.PI / 2
  return Math.PI / 2 - Math.abs(Math.sin(rest * 16)) * 0.098 * Math.exp(-rest * 7.6)
}
