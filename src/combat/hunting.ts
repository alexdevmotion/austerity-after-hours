import type { Actor } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { angle, distance, forward } from '../world.ts'
import { assist, type Position } from './arsenal.ts'
import { lob } from './signal.ts'

export const bowInfo = { name: 'Bow', color: 0xe9c07a, cells: 1, recharge: 0.86 }
const pace = 47
const drop = 9.81
const flight = 1.55
/** Metres within which an arrow bends toward an animal near the reticle. */
const range = 62
/** Seconds an arrow stays where it landed. */
export const quiver = 14

export type Arrow = {
  at: Position
  velocity: Position
  floor: number
  time: number
  /** Drawn all the way back, with the sight up. */
  full: boolean
  /** Set on impact. An arrow in a bear follows it, turned with its body. */
  stuck?: number
  host?: Actor
  offset?: { x: number; z: number; yaw: number }
}

export class Bow {
  wait = 0
  readonly arrows: Arrow[] = []

  fire(g: Simulation, eye: Position | null) {
    if (this.wait) return false
    const h = g.hero
    const from = { x: h.x, y: h.lift + 1.47, z: h.z }
    const d = forward(g.viewYaw, range * Math.cos(g.pitch))
    const view = eye ?? from
    const far = { x: view.x + d.x, y: view.y - range * Math.sin(g.pitch), z: view.z + d.z }
    const { source, velocity } = lob(g, eye, pace, drop, flight, assist(g, view, from, far, range))
    const full = g.action.holdAim && g.action.aim > 0.8
    this.arrows.push({ at: source, velocity, floor: h.floor, time: 0, full })
    if (this.arrows.length > 24) this.arrows.shift()
    this.wait = bowInfo.recharge
    g.sound('bowShot')
    return true
  }

  update(g: Simulation, dt: number) {
    this.wait = Math.max(0, this.wait - dt)
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i]
      a.time += dt
      if (a.stuck !== undefined) {
        const { host, offset } = a
        if (host && offset) {
          const turn = host.yaw - offset.yaw,
            c = Math.cos(turn),
            s = Math.sin(turn)
          a.at.x = host.x + offset.x * c + offset.z * s
          a.at.z = host.z - offset.x * s + offset.z * c
        }
        if (a.time - a.stuck > quiver || (host && !host.active)) this.arrows.splice(i, 1)
        continue
      }
      const { at, velocity: v } = a
      const to = { x: at.x + v.x * dt, y: at.y + v.y * dt - 0.5 * drop * dt * dt, z: at.z + v.z * dt }
      v.y -= drop * dt
      const hit = g.space.trace(at, to, a.floor, (o) => o === g.hero, 0.05, 'shot')
      const ground = to.y < 0.04 ? Math.max(0, (at.y - 0.04) / (at.y - to.y)) : 1
      const t = Math.min(hit.t, ground)
      at.x += (to.x - at.x) * t
      at.y += (to.y - at.y) * t
      at.z += (to.z - at.z) * t
      if (hit.actor && hit.t <= ground) this.land(g, a, hit.actor)
      else if (ground < 1) {
        a.stuck = a.time
        g.sound('arrowHit', at)
      } else if (a.time > flight * 2) this.arrows.splice(i, 1)
    }
  }

  private land(g: Simulation, a: Arrow, target: Actor) {
    a.stuck = a.time
    g.sound('arrowHit', a.at)
    // A full draw drops a bear. A shot from the hip only makes it angrier.
    const damage = a.full ? 190 : 112
    if (target.kind !== 'wall') {
      a.host = target
      a.offset = { x: a.at.x - target.x, z: a.at.z - target.z, yaw: target.yaw }
    }
    g.action.shock(target, a.velocity.x, a.velocity.z, damage, target.kind === 'bear' ? 1.2 : 2.6, a.at)
  }
}

export const sprayInfo = { name: 'Bear spray', color: 0xff8a3c, cells: 5, recharge: 4.2 }
/** Seconds a bear is blinded for. It then carries on where it left off. */
export const sprayStun = 1.5
const reach = 7.2
const spread = 0.46
const jet = 0.42
const linger = 1.5
/** What the squeezed can leaves in the air, and whom it has caught. */
export type Cloud = { source: Position; yaw: number; pitch: number; time: number; blinded: Set<Actor> }

export class BearSpray {
  charge = sprayInfo.cells
  refill = 0
  readonly clouds: Cloud[] = []
  private wait = 0

  shake(g: Simulation) {
    if (this.refill || this.charge === sprayInfo.cells) return
    this.refill = sprayInfo.recharge
    g.sound('charge')
  }

  fire(g: Simulation, _eye: Position | null) {
    if (this.wait || this.refill) return false
    const h = g.hero
    const yaw = g.viewYaw,
      d = forward(yaw, 0.6)
    this.charge--
    this.wait = 0.62
    this.clouds.push({
      source: { x: h.x + d.x, y: h.lift + 1.34, z: h.z + d.z },
      yaw,
      pitch: g.pitch,
      time: 0,
      blinded: new Set(),
    })
    g.sound('spray')
    if (!this.charge) this.shake(g)
    return true
  }

  update(g: Simulation, dt: number) {
    this.wait = Math.max(0, this.wait - dt)
    if (this.refill) {
      this.refill = Math.max(0, this.refill - dt)
      if (!this.refill) this.charge = sprayInfo.cells
    }
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i]
      c.time += dt
      if (c.time > jet + linger) {
        this.clouds.splice(i, 1)
        continue
      }
      if (c.time > jet) continue
      // The mist rolls out over the first quarter second. Each bear is
      // stunned once per squeeze, by exactly the advertised time.
      const front = reach * Math.min(1, c.time / 0.24)
      for (const { actor: a } of g.bears.pack) {
        if (!a.active || !a.hp || c.blinded.has(a) || distance(c.source, a) - a.w / 2 > front) continue
        const off = Math.abs(angle(Math.atan2(c.source.x - a.x, c.source.z - a.z) - c.yaw))
        if (off > spread + Math.atan2(a.w / 2, Math.max(0.5, distance(c.source, a)))) continue
        const nose = { x: a.x, y: a.lift + 0.9, z: a.z }
        if (g.space.trace(c.source, nose, 0, (o) => o === g.hero || o.kind === 'bear', 0.02).actor) continue
        c.blinded.add(a)
        a.stunned = Math.max(a.stunned, sprayStun)
        a.punch = 0
        a.reaction = 1
        g.sound('bearHurt', a)
        g.action.hitConfirm = 0.3
      }
    }
  }
}
