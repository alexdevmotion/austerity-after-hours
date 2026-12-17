import { bearing, reachable } from '../combat/footwork.ts'
import type { Actor } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { angle, clamp, distance, forward } from '../world.ts'
import { fightPlaza } from '../outer.ts'

export const roster = [
  { name: 'Doru', nickname: 'The Conductor', hp: 100, pace: 2.7, cadence: 1.79, damage: 11 },
  { name: 'Vera', nickname: 'The Switch', hp: 132, pace: 3.65, cadence: 1.35, damage: 14 },
  { name: 'Anton', nickname: 'The Foreman', hp: 175, pace: 3.2, cadence: 1.18, damage: 18 },
] as const

/** A sanctioned bout uses a single reusable physics body and the same
 * hit, guard and dodge tests as a street fight. Its health is temporary. */
export class Bout {
  round = 0
  guard = 0
  combo: 1 | 2 | 3 = 1
  heavy = false
  private count = 0
  private openUntil = 0
  private returnAt = 0
  private bracedUntil = 0
  private coverUntil = 0
  private readyAt = 0
  private endAt = 0
  private outside = 0
  readonly health: number
  constructor(
    readonly g: Simulation,
    readonly opponent: Actor
  ) {
    this.health = g.hero.hp
    g.action.ground()
    g.state.health = g.hero.hp = 100
    g.action.hitTime = 0
    this.stage()
  }
  get rival() {
    return roster[this.round]
  }
  get live() {
    return !this.endAt && this.g.time >= this.readyAt && this.opponent.hp > 0 && this.g.hero.hp > 0
  }
  get brace() {
    return this.g.time < this.bracedUntil
  }
  get contact() {
    return this.heavy ? 0.52 : 0.43
  }
  get swingTime() {
    return this.heavy ? 0.92 : 0.83 - this.round * 0.04
  }
  get warning() {
    if (!this.live) return 0
    if (this.returnAt) return Math.max(0.001, 0.2 - (this.returnAt - this.g.time) * 2)
    if (!this.opponent.punch || this.opponent.punch >= this.contact) return 0
    return this.opponent.punch / this.contact
  }
  get hint() {
    if (this.outside) return 'Return to the painted circle'
    if (this.endAt) return this.g.hero.hp ? 'Round won' : 'On the canvas'
    if (this.g.time < this.readyAt) return 'Round ' + (this.round + 1)
    if (this.g.action.riposte) return 'Counter now'
    if (this.warning) return 'Guard now'
    if (this.guard > 0.5) return this.brace ? 'J   /   Quick combo' : 'V   /   Break guard'
    if (this.round === 0 && this.g.time < this.readyAt + 1.7) return 'Hold J   /   Combo'
    return ''
  }
  stage() {
    const g = this.g,
      h = g.hero
    const a = this.opponent
    const yaw = distance(h, fightPlaza) < 0.45 ? 0 : Math.atan2(h.x - fightPlaza.x, h.z - fightPlaza.z)
    let p = { ...fightPlaza, yaw: Math.PI }
    for (let i = 0; i < 12; i++) {
      const v = forward(yaw + (i % 2 ? -1 : 1) * i * 0.27, 3.85)
      const candidate = { x: h.x + v.x, z: h.z + v.z, yaw: yaw + Math.PI }
      if (distance(candidate, fightPlaza) < 6.8 && g.space.canSpawn(a, candidate)) {
        p = candidate
        break
      }
    }
    a.reset(p)
    a.hp = this.rival.hp
    this.guard = this.count = this.endAt = this.openUntil = this.returnAt = this.bracedUntil = this.coverUntil = 0
    this.readyAt = g.time + (this.round ? 1.05 : 1.28)
    a.nextAttack = this.readyAt + 0.56
    g.action.hitTime = 0
    g.viewYaw = h.yaw = bearing(h, a)
    g.orbit = 0
    g.pitch = 0.16
    g.sound('bell', a)
  }
  /** Vera catches jabs in a high guard. Anton also braces for a second
   * heavy blow. Feinting with the other hand or parrying opens either guard. */
  blocked(heavy: boolean, combo: number, counter: boolean) {
    if (!this.live || counter || !this.round || this.guard <= 0.5) return false
    return this.brace ? heavy : !heavy && combo !== 3
  }
  onBlock() {
    const a = this.opponent
    this.openUntil = this.g.time + 0.56
    this.returnAt = a.nextAttack = this.g.time + 0.093
    // Both gloves bounce back on contact. Ilie can already slip or
    // guard, but flurries cannot interrupt a return indefinitely.
    const action = this.g.action
    action.nextSwing = Math.max(action.nextSwing, this.g.time + 0.62)
  }
  landed(heavy: boolean, combo: number, counter: boolean) {
    const now = this.g.time
    this.guard = 0
    this.returnAt = this.bracedUntil = this.coverUntil = 0
    this.openUntil = now + (counter ? 1.2 : heavy ? 0.62 : 0.83)
    if (this.round === 2 && heavy && !counter) {
      this.bracedUntil = now + 1.43
      this.openUntil = now + 0.25
    }
    if (this.round && combo === 3) {
      this.openUntil = now + 0.24
      this.coverUntil = now + 1.23
    }
    return counter ? 54 : heavy ? 31 : combo === 3 ? 26 : combo === 2 ? 17 : 19
  }
  update(dt: number) {
    const g = this.g,
      h = g.hero,
      a = this.opponent,
      rival = this.rival
    if (g.state.driving || g.transfer || g.state.stars || h.fall) return 'left'
    this.outside = distance(h, fightPlaza) > 8.6 ? this.outside + dt : 0
    if (this.outside > 1.3) return 'left'
    if (!h.hp || !a.hp) {
      if (!this.endAt) {
        this.endAt = g.time + 1.1
        g.sound('bell')
        this.guard = a.punch = this.returnAt = 0
      }
      a.walk(a.yaw, 0, dt)
      if (g.time < this.endAt) return
      if (!h.hp) return 'lost'
      if (++this.round === roster.length) return 'won'
      g.state.health = h.hp = Math.min(100, h.hp + 27)
      this.stage()
      return
    }
    const range = distance(a, h),
      facing = bearing(a, h)
    if (g.orbit <= 0 && !g.action.airborne) {
      // Three-quarter framing keeps both lead hands visible. Movement stays
      // relative to the real camera, including after a manual orbit.
      const turn = angle(bearing(h, a) + (g.firstPerson ? 0 : 1.07) - g.viewYaw)
      g.viewYaw += clamp(turn * 5.3, -3.1, 3.1) * dt
      g.pitch += ((g.firstPerson ? 0.067 : 0.135) - g.pitch) * 2.8 * dt
    }
    if (!this.live || a.stunned || a.down) {
      a.walk(a.yaw, 0, dt, facing)
      this.guard = 0
      this.returnAt = 0
      return
    }
    if (this.returnAt && g.time > this.returnAt + 0.39) this.returnAt = 0
    const cover =
      this.round > 0 &&
      range < 3.55 &&
      !a.punch &&
      !this.returnAt &&
      g.time > this.openUntil &&
      (this.brace || this.coverUntil > g.time || (g.time - this.readyAt) % 3.42 < (this.round === 1 ? 1.43 : 1.8))
    this.guard = clamp(this.guard + (cover ? 10 : -16) * dt, 0, 1)
    if (range < (this.returnAt ? 2.19 : 1.78) && !a.punch && !cover && g.time >= a.nextAttack) {
      this.returnAt = 0
      this.combo = ((this.count % 3) + 1) as 1 | 2 | 3
      this.heavy = this.round === 2 && this.combo !== 2
      this.count++
      a.punch = 0.001
      a.nextAttack = g.time + rival.cadence + Math.sin(this.count * 7.3) * 0.23
      g.sound('swing', a)
    }
    if (a.punch) {
      const prev = a.punch,
        contact = this.contact
      a.punch += dt / this.swingTime
      if (prev < contact && a.punch >= contact && reachable(g, a, this.heavy ? 2.12 : 1.89)) {
        g.action.defend(rival.damage + (this.heavy ? 7 : 0), a)
        if (h.stunned && this.round) {
          this.coverUntil = g.time + 1.33
          this.openUntil = this.bracedUntil = 0
          a.punch = 0.78
        }
      }
      if (a.punch >= 1) a.punch = 0
    }
    const circle = Math.sin((g.time - this.readyAt) * 2.4 + this.round)
    const sidestep = this.round === 1 && range < 2.9 && !a.punch
    const offset = sidestep ? Math.sign(circle) * 1.22 : 0
    const closing = a.punch < (this.heavy ? 0.52 : 0.43) ? clamp((range - 1.06) * 13, 0, 3.2) : 0.3
    const speed = a.punch ? closing : range > 1.47 ? Math.min(rival.pace, (range - 1.1) * 4) : sidestep ? 1.35 : 0
    a.walk(facing + offset, speed, dt, facing)
  }
  restore() {
    const { hero, state, action } = this.g
    this.opponent.active = false
    state.health = hero.hp = this.health
    if (!hero.fall) hero.down = hero.fallen = hero.stunned = 0
    action.ground()
    action.hitTime = 0
  }
}
