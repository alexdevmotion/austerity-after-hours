import { clamp, forward } from '../world.ts'
import type { Simulation } from '../simulation.ts'
import { flareCapacity } from '../life/pocket.ts'
import { hostile } from '../physics.ts'
import { center, type Position } from './arsenal.ts'
import type { Actor } from '../physics.ts'

export const signalInfo = { name: 'Signal', color: 0xff6853, cells: flareCapacity, recharge: 1.65 }
const speed = 27
const gravity = 11.2
const fuse = 1.32
const radius = 11.5
export const afterglow = 2.45
export type Flare = {
  source: Position
  velocity: Position
  at: Position
  floor: number
  time: number
  burst?: number
  count: number
}

/** Use the same trajectory for solid intersections and
 * the sparks in the renderer. The burst hangs over its point of impact. */
export function trajectory(f: Flare, time: number, out: Position) {
  const { source, velocity } = f
  out.x = source.x + velocity.x * time
  out.y = source.y + velocity.y * time - 0.5 * gravity * time * time
  out.z = source.z + velocity.z * time
  return out
}

/** Leave the shoulder and arrive under the reticle. Both the flare and an
 * arrow solve their first velocity here. A given target is led instead. */
export function lob(
  g: Simulation,
  camera: Position | null,
  pace: number,
  pull: number,
  longest: number,
  target?: Actor
) {
  const h = g.hero
  const source = { x: h.x, y: h.lift + 1.47, z: h.z }
  if (target) {
    const p = center(target)
    const time = clamp(Math.hypot(p.x - h.x, p.z - h.z) / pace, 1 / 60, longest)
    p.x += target.velocity.x * time
    p.z += target.velocity.y * time
    return {
      source,
      velocity: {
        x: (p.x - source.x) / time,
        y: (p.y - source.y) / time + 0.5 * pull * time,
        z: (p.z - source.z) / time,
      },
    }
  }
  const eye = camera ?? source
  const range = pace * longest
  const d = forward(g.viewYaw, range * Math.cos(g.pitch))
  const end = { x: eye.x + d.x, y: eye.y - range * Math.sin(g.pitch), z: eye.z + d.z }
  const ray = g.space.trace(eye, end, h.floor, (a) => a === h, 0.025, 'shot')
  const ground = ray.y < 0.03 ? (eye.y - 0.03) / (eye.y - ray.y) : 1
  const dx = eye.x + (ray.x - eye.x) * ground - source.x
  const dy = eye.y + (ray.y - eye.y) * ground - source.y
  const dz = eye.z + (ray.z - eye.z) * ground - source.z
  const time = clamp(Math.hypot(dx, dy, dz) / pace, 1 / 60, longest)
  // Sighted shots compensate for the drop all the way to the reticle.
  // Firing from the hip into empty space leaves the height up to the player.
  const up = ray.actor || ground < 1 || g.action.holdAim ? 0.5 * pull * time : 0
  return { source, velocity: { x: dx / time, y: dy / time + up, z: dz / time } }
}

function launch(g: Simulation, camera: Position | null): Flare {
  const { source, velocity } = lob(g, camera, speed, gravity, fuse)
  return { source, velocity, at: { ...source }, floor: g.hero.floor, time: 0, count: 0 }
}

function burst(g: Simulation, f: Flare) {
  f.burst = f.time
  const point = f.at
  g.sound('flareBloom', point)
  if (!f.floor) g.panic(point, 14)
  for (const a of g.space.actors) {
    if (!a.active || a.floor !== f.floor || !a.hp || a.down || a.fallen || a === g.car || a.reserved) continue
    const unit = hostile(a) || (a.motor && g.traffic?.patrols.includes(a))
    if (!unit) continue
    const eye = { x: a.x, y: a.lift + (a.motor ? 1.12 : 1.55), z: a.z }
    const gap = Math.hypot(eye.x - point.x, eye.y - point.y, eye.z - point.z)
    if (gap > radius || g.space.trace(point, eye, f.floor, (o) => o === a || o === g.hero, 0.01, 'shot').actor)
      continue
    a.stunned = Math.max(a.stunned, 1.3 + 2.9 * (1 - gap / radius))
    a.punch = 0
    a.reaction = 1
    if (a.kind === 'bear') g.bears.scare(a, g.time)
    f.count++
  }
  if (f.count) {
    g.action.hitConfirm = 0.35
    g.pressure = Math.max(0, g.pressure - 0.23)
    g.notice('Dazzled   × ' + f.count + '   /   Make a break for it', 1.65)
  }
}

export class SignalPistol {
  wait = 0
  readonly shots: Flare[] = []
  private readonly end = { x: 0, y: 0, z: 0 }

  fire(g: Simulation, eye: Position | null) {
    if (this.wait) return false
    if (!g.pocket.fireSignal()) {
      g.sound('empty')
      g.notice('Out of flares   /   Tehnometal or a patrol car', 3)
      return false
    }
    const f = launch(g, eye)
    this.shots.push(f)
    this.wait = g.pocket.book.flares ? signalInfo.recharge + 0.2 : 0
    g.sound('flareFire', f.source)
    g.shake = Math.max(g.shake, 0.071)
    if (!f.floor) {
      g.panic(f.source, 15)
      if (!g.state.stars) g.heat(1)
    }
    return true
  }

  update(g: Simulation, dt: number) {
    if (this.wait) {
      const was = this.wait
      this.wait = Math.max(0, was - dt)
      if (was > signalInfo.recharge && this.wait <= signalInfo.recharge && g.action.signal)
        g.sound('flareLoad', g.hero)
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const f = this.shots[i]
      f.time += dt
      if (f.burst !== undefined) {
        if (f.time - f.burst > afterglow) this.shots.splice(i, 1)
        continue
      }
      const from = f.at
      const to = trajectory(f, Math.min(f.time, fuse), this.end)
      // Sweep every step, starting inside the character capsule. The
      // shoulder camera can see around corners where a shot cannot pass.
      const hit = g.space.trace(from, to, f.floor, (a) => a === g.hero, 0.06, 'shot')
      let t = hit.t
      if (to.y < 0.065) t = Math.min(t, Math.max(0, (from.y - 0.065) / (from.y - to.y)))
      from.x += (to.x - from.x) * t
      from.y += (to.y - from.y) * t
      from.z += (to.z - from.z) * t
      if (hit.actor || t < 1 || f.time >= fuse) burst(g, f)
    }
  }
}
