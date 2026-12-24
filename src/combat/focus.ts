import { elevation } from '../carpati/terrain.ts'
import { hostile, type Actor } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { angle, clamp, distance } from '../world.ts'
import { bearing, reachable } from './footwork.ts'

/** Face a single street opponent. A manual look, sprint or loss of the
 * sight line always hands control back. Never turn to track a passer-by. */
export class StreetFocus {
  marked: Actor | null = null
  private speed = 0
  private offset?: number

  clear() {
    this.marked = null
    this.speed = 0
    this.offset = undefined
  }

  /** The camera arm can slide inward or widen beside a wall. Project
   * the resolved eye onto camera right, before any look input. */
  shoulder(g: Simulation, eye: { x: number; z: number }) {
    if (this.marked)
      this.offset = (eye.x - g.hero.x) * Math.cos(g.viewYaw) - (eye.z - g.hero.z) * Math.sin(g.viewYaw)
  }

  toggle(g: Simulation) {
    if (this.marked) {
      this.clear()
      return true
    }
    if (!g.action.ready || g.night.bout || g.night.gallery || g.action.airborne) return false
    let best = Infinity
    for (const a of g.space.actors) {
      if (!hostile(a) || !a.active || a === g.hero) continue
      const gap = distance(g.hero, a)
      const off = Math.abs(angle(bearing(g.hero, a) - g.viewYaw))
      const weight = gap + off * Math.min(3, gap * 0.49) - (a.punch ? 4 : 0)
      if (weight >= best || !reachable(g, a, 28)) continue
      best = weight
      this.marked = a
    }
    if (!this.marked) return false
    g.orbit = 0
    return true
  }

  step(g: Simulation, keys: ReadonlySet<string>, guarding: boolean, dt: number) {
    const a = g.action
    if (
      !a.enabled ||
      g.orbit > 0 ||
      g.night.bout ||
      g.night.gallery ||
      keys.has('ShiftLeft') ||
      keys.has('ShiftRight')
    ) {
      this.clear()
      return
    }
    if (this.marked && !reachable(g, this.marked, 32)) this.clear()
    // Boxing uses a side view. In the street, follow a committed melee
    // exchange and let first-person players aim their own punches.
    const follow = (guarding || (!g.firstPerson && (a.punch || a.fighting) && !a.aiming)) && !a.dodge
    const target = this.marked ?? (follow ? a.locked : null)
    if (
      !target ||
      !hostile(target) ||
      !target.active ||
      !target.hp ||
      target.down ||
      target.fallen ||
      target.fall
    ) {
      this.speed = 0
      return
    }
    const gap = Math.max(0.56, distance(g.hero, target))
    const aiming = a.aiming
    const offset = this.marked ? (this.offset ?? 0.43 + 0.2 * a.aim) : 0.21
    const shoulder = g.firstPerson ? 0 : Math.asin(clamp(offset / gap, -0.76, 0.76))
    const yaw = bearing(g.hero, target) + shoulder
    const drop =
      g.hero.lift -
      target.lift +
      elevation(g.hero.x, g.hero.z) -
      elevation(target.x, target.z) +
      (target.kind === 'bear' ? 0.32 : 0)
    const pitch = aiming
      ? Math.atan2((g.firstPerson ? 0.433 : 0.3) + drop, gap * Math.cos(shoulder))
      : g.firstPerson
        ? 0.069
        : 0.118
    // A critically damped start keeps the first frames of a near-180°
    // turn legible. Never overshoot a target crossing the centre line.
    const delta = angle(yaw - g.viewYaw)
    const rate = g.firstPerson ? 6.28 : 6.67
    const goal = clamp(delta * 11.8, -rate, rate)
    this.speed += (goal - this.speed) * (1 - Math.exp(-dt * 23))
    if (this.speed * delta < 0) this.speed = 0
    g.viewYaw += clamp(this.speed * dt, -Math.abs(delta), Math.abs(delta))
    g.pitch += (pitch - g.pitch) * (1 - Math.exp(-dt * (aiming ? 10.6 : 5.7)))
  }
}
