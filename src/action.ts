import { type Actor } from './physics.ts'
import type { Broken } from './scenery.ts'
import { angle, clamp, distance, forward, local, type Point, type PropKind } from './world.ts'
import type { Simulation } from './simulation.ts'

export type CueKind =
  | 'jump'
  | 'land'
  | 'swing'
  | 'punch'
  | 'pulse'
  | 'shock'
  | 'empty'
  | 'charge'
  | 'glass'
  | 'repair'
  | 'hurt'
  | 'doorOpen'
  | 'scuffle'
  | 'doorShut'
export type CueEvent =
  | { type: 'action'; kind: CueKind; at: Point }
  | {
      type: 'impact'
      kind: string
      at: Point
      speed: number
      broken?: PropKind
      dx?: number
      dz?: number
      part?: Broken
    }
  | { type: 'debris'; kind: 'crate' | 'fence'; at: Point; yaw: number; vx: number; vz: number }
  | { type: 'beam'; origin: Point & { y: number }; end: Point & { y: number }; hit: boolean }
export const cellSize = 12
export const rechargeTime = 1.36
type V3 = Point & { y: number }

export class Action {
  heightSpeed = 0
  airborne = false
  flight = 0
  punch = 0
  aim = 0
  recoil = 0
  recovery = 0
  hitTime = 0
  nextShot = 0
  nextSwing = 0
  reload = 0
  flash = 0
  kick = 0
  tool = false
  holdAim = false
  firing = false
  ammo = cellSize
  hitConfirm = 0
  camera: V3 | null = null
  constructor(readonly sim: Simulation) {}
  get ready() {
    const g = this.sim
    return !g.state.driving && !g.transfer && !g.plan.panel && g.tuning < 0 && !g.hero.down && !g.hero.stunned
  }
  get aiming() {
    return this.ready && (this.tool || this.holdAim || this.recoil > 0.15)
  }
  get hop() {
    return this.airborne ? clamp(this.flight / 0.8, 0.01, 0.99) : 0
  }
  clear() {
    this.holdAim = this.firing = false
  }
  ground() {
    this.heightSpeed = this.flight = this.punch = this.aim = this.recoil = this.kick = 0
    this.tool = this.airborne = false
    this.sim.hero.lift = 0
    this.clear()
  }
  jump() {
    if (!this.ready || this.sim.hero.fall || this.airborne || this.punch || this.recovery > 0) return
    this.airborne = true
    this.flight = 0
    this.heightSpeed = 5.82
    this.sim.sound('jump')
  }
  vertical(dt: number) {
    const g = this.sim,
      h = g.hero
    if (!h.active || (!this.airborne && h.lift === 0)) return
    const support = g.space.support(h, h.lift)
    if (!this.airborne && h.lift - support <= 0.19) {
      h.lift = support
      return
    }
    if (!this.airborne && support < h.lift - 0.01) {
      this.airborne = true
      this.flight = 0.4
    }
    if (!this.airborne) return
    this.flight += dt
    this.heightSpeed -= 14.55 * dt
    h.lift += this.heightSpeed * dt
    if (h.lift <= support && this.heightSpeed < 0) {
      h.lift = support
      this.kick = clamp(-this.heightSpeed / 6, 0.1, 1)
      this.airborne = false
      this.heightSpeed = 0
      this.recovery = 0.13
      g.sound('land')
    }
  }
  toggle() {
    if (!this.ready) return
    this.tool = !this.tool
    this.sim.notice(this.tool ? 'Pulse  /  Q to holster' : 'Fists  /  V to strike', 1.8)
  }
  charge() {
    if (this.ready && this.ammo < cellSize && !this.reload) {
      this.reload = rechargeTime
      this.sim.sound('charge')
    }
  }
  attack(forcePunch = false) {
    if (!this.ready) return
    const g = this.sim
    if (!forcePunch && (this.tool || this.holdAim)) {
      if (g.time < this.nextShot || this.reload || this.punch) return
      if (!this.ammo) {
        g.sound('empty')
        this.charge()
        return
      }
      this.shoot()
    } else if (!this.punch && g.time >= this.nextSwing && !this.airborne) {
      this.punch = 0.001
      this.nextSwing = g.time + 0.46
      g.sound('swing')
    }
  }
  shock(target: Actor, dx: number, dz: number, damage: number, force: number, at: Point) {
    const g = this.sim
    target.reaction = 1
    target.stunned = target.person ? 0.48 : 1.75
    if (target.person) {
      target.hp = clamp(target.hp - damage, 0, 100)
      target.panic = 4.5
      target.punch = 0
      if (target.hp === 0) target.fallen = target.kind === 'friend' ? 3 : 6.5
      if (!target.floor) g.heat(Math.max(target.kind === 'inspector' ? 3 : 2, g.state.stars))
      target.shove(dx, dz, force)
    } else if (target.motor) {
      g.damageVehicle(target, at, damage / 200)
      target.shove(dx, dz, force * 0.17)
      if (target !== g.car) g.heat(Math.max(target.kind === 'van' ? 3 : 1, g.state.stars))
    } else if (target.prop) {
      target.shove(dx, dz, force * 1.7)
      g.damageProp(target, force * 1.7)
    } else if (target.scenery) {
      g.strikeProp(target, at, dx, dz, force > 4 ? 2.5 : 1)
      this.hitConfirm = 0.16
    }
    if (target.person || target.motor) this.hitConfirm = 0.22
    if (!g.state.upstairs) g.panic(at, 8)
  }
  private strike() {
    const g = this.sim,
      h = g.hero
    let best: Actor | null = null,
      score = Infinity
    for (const a of g.space.actors) {
      if (a === h || !a.active || a.floor !== h.floor || a.fallen || a.motor) continue
      const gap = distance(h, a)
      if (gap > 1.78 || Math.abs(h.lift - a.lift) > 0.81) continue
      const theta = Math.abs(angle(Math.atan2(h.x - a.x, h.z - a.z) - g.viewYaw))
      const weight = gap + theta * 0.72
      if (theta > 1.05 || weight > score) continue
      const barrier = g.space.trace(
        { ...h, y: h.lift + 1.23 },
        { ...a, y: a.lift + 1.13 },
        h.floor,
        (o) => o === h || o === a,
        0.055
      )
      if (barrier.actor) continue
      score = weight
      best = a
    }
    if (!best) {
      // Short and low sweeps also reach railings, crates and broken-down cars.
      const axis = forward(g.viewYaw, 1.52)
      for (const height of [1.1, 0.48]) {
        const y = h.lift + height
        const hit = g.space.trace(
          { x: h.x, y, z: h.z },
          { x: h.x + axis.x, y, z: h.z + axis.z },
          h.floor,
          (a) => a === h,
          0.16
        )
        if (!hit.actor) continue
        if (hit.actor.scenery) {
          g.sound('punch', hit)
          this.shock(hit.actor, axis.x, axis.z, 45, 3.8, hit)
          g.shake = Math.max(g.shake, 0.05)
        }
        break
      }
      return
    }
    const dx = best.x - h.x,
      dz = best.z - h.z
    h.yaw = Math.atan2(-dx, -dz)
    g.sound('punch', best)
    this.shock(best, dx, dz, 45, 3.8, best)
    g.shake = Math.max(g.shake, 0.075)
  }
  private shoot() {
    const g = this.sim,
      hero = g.hero
    this.ammo--
    this.nextShot = g.time + 0.225
    this.flash = 0.092
    this.recoil = 1
    hero.yaw = g.viewYaw
    const y = hero.lift + 1.43
    const origin = { ...local(hero, 0.19, -0.5), y }
    const camera = this.camera ?? origin
    const dx = forward(g.viewYaw, 74 * Math.cos(g.pitch))
    const end = { x: camera.x + dx.x, y: camera.y - Math.sin(g.pitch) * 74, z: camera.z + dx.z }
    const floor = hero.floor
    // First project the reticle into the world. Then check the path from the
    // character, so aiming past a corner cannot fire through that corner.
    const ray = g.space.trace(camera, end, floor, (a) => a === hero, 0.018)
    const target = g.space.trace({ x: hero.x, y, z: hero.z }, ray, floor, (a) => a === hero, 0.045)
    let hit = target.actor ?? ray.actor
    if (target.y < 0) {
      const t = y / (y - target.y)
      target.x = origin.x + (target.x - origin.x) * t
      target.z = origin.z + (target.z - origin.z) * t
      target.y = 0.015
      hit = null
    }
    const at = { x: target.x, y: target.y, z: target.z }
    g.events.push({ type: 'beam', origin, end: at, hit: !!hit || at.y <= 0.015 })
    g.sound('pulse', origin)
    if (!g.state.upstairs) g.panic(hero, 17)
    if (hit) {
      this.shock(hit, dx.x, dx.z, 57, 4.4, at)
      g.sound(hit.material === 'glass' ? 'glass' : 'shock', at)
    }
    g.shake = Math.max(g.shake, 0.031)
    if (!this.ammo) this.charge()
  }
  hurt(loss: number, src: Point) {
    const g = this.sim,
      h = g.hero
    if (g.time < this.hitTime || h.floor || !h.active) return
    this.hitTime = g.time + 0.9
    g.state.health = h.hp = Math.max(0, h.hp - loss)
    h.reaction = 1
    h.stunned = 0.22
    h.shove(h.x - src.x, h.z - src.z, 2.4)
    this.recovery = 0.38
    g.shake = Math.max(g.shake, 0.11)
    g.sound('hurt')
    if (!h.hp) {
      h.fallen = 1.9
      g.notice('Down  /  Crew on the way', 2)
    }
  }
  update(dt: number) {
    const g = this.sim,
      h = g.hero
    this.hitConfirm = Math.max(0, this.hitConfirm - dt)
    this.recoil = Math.max(0, this.recoil - 5.8 * dt)
    this.kick = Math.max(0, this.kick - 4 * dt)
    this.recovery = Math.max(0, this.recovery - dt)
    this.flash = Math.max(0, this.flash - dt)
    this.aim += ((this.aiming ? 1 : 0) - this.aim) * (1 - Math.exp(-dt * 17))
    if (this.reload > 0) {
      this.reload = Math.max(0, this.reload - dt)
      if (!this.reload) this.ammo = cellSize
    }
    if (this.firing && (this.tool || this.holdAim)) this.attack()
    if (this.punch) {
      const prev = this.punch
      this.punch += dt * 2.35
      if (this.punch >= 0.43 && prev < 0.43 && this.ready) this.strike()
      if (this.punch >= 1) this.punch = 0
    }
    if (!h.hp && !h.fallen && h.down > 0) {
      g.recover(true)
      h.hp = 100
    }
    if (h.hp > 0 && g.time > this.hitTime + 5) h.hp = Math.min(100, h.hp + 7.5 * dt)
    g.state.health = h.hp
    if (!h.fall) this.vertical(dt)
  }
}
