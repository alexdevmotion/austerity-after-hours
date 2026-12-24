import { elevation } from '../carpati/terrain.ts'
import { hostile, type Actor } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { distance, forward, local, type Point } from '../world.ts'

export const weapons = ['pulse', 'scatter', 'arc'] as const
export type Weapon = (typeof weapons)[number]
export type Position = Point & { y: number }
export type Beam = {
  type: 'beam'
  weapon: Weapon
  origin: Position
  end: Position
  hit: boolean
  link: boolean
}
export const devices = {
  pulse: { name: 'Pulse', color: 0x66e8ff, cells: 12, recharge: 1.36, delay: 0.225, range: 74, strength: 57 },
  scatter: { name: 'Scatter', color: 0xffb33e, cells: 5, recharge: 1.65, delay: 0.67, range: 17, strength: 86 },
  arc: { name: 'Arc', color: 0xc892ff, cells: 7, recharge: 1.8, delay: 0.51, range: 32, strength: 48 },
} as const

export const center = (a: Actor): Position => ({
  x: a.x,
  z: a.z,
  y: a.lift + (a.kind === 'bear' ? 0.82 : a.person ? 1.14 : a.height * 0.54),
})
const valid = (a: Actor, hero: Actor) =>
  a !== hero && a.active && a.floor === hero.floor && !!a.hp && !a.fallen && !a.down && !a.fall

/** Prefer a real reticle intersection. A near miss can bend toward a
 * threat only if the camera and hero both have a clear view of them.
 * Shots travel in metres above the ground, but the reticle sees the real
 * slope, so an animal uphill has to be judged at its own altitude. */
export function assist(g: Simulation, eye: Position, start: Position, ray: Position, reach: number) {
  const dx = ray.x - eye.x,
    dy = ray.y - eye.y,
    dz = ray.z - eye.z
  const length = Math.hypot(dx, dy, dz) || 1
  let nearest = Infinity
  let selected: Actor | undefined
  const base = elevation(g.hero.x, g.hero.z)
  for (const a of g.threats) {
    if (a.motor || !valid(a, g.hero)) continue
    const p = center(a)
    const x = p.x - eye.x,
      y = p.y + (a.floor ? 0 : elevation(a.x, a.z) - base) - eye.y,
      z = p.z - eye.z
    const along = (dx * x + dy * y + dz * z) / length
    if (along < 0 || along > length + 0.32 || distance(g.hero, a) > reach) continue
    const error = Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along))
    const score = error / (along + 0.3)
    if (error > 0.86 + 0.078 * along || score >= nearest) continue
    const ignore = (o: Actor) => o === g.hero || o === a
    if (
      g.space.trace(eye, p, a.floor, ignore, 0, 'shot').actor ||
      g.space.trace(start, p, a.floor, ignore, 0.035, 'shot').actor
    )
      continue
    nearest = score
    selected = a
  }
  return selected
}

/** One discharge can touch a target only once, including overlapping
 * lobes of the resonator and revisits along a chain of arcs. */
export function discharge(g: Simulation, weapon: Weapon, camera: Position | null) {
  const h = g.hero,
    info = devices[weapon]
  const y = h.lift + 1.43
  const origin = { ...local(h, 0.19, -0.5), y }
  const start = { x: h.x, y, z: h.z }
  const eye = camera ?? origin
  const forwardRay = forward(g.viewYaw, info.range * Math.cos(g.pitch))
  const end = { x: eye.x + forwardRay.x, y: eye.y - Math.sin(g.pitch) * info.range, z: eye.z + forwardRay.z }
  const ignore = (a: Actor) => a === h
  const ray = g.space.trace(eye, end, h.floor, ignore, 0.018, 'shot')
  const near = ray.actor?.person ? undefined : assist(g, eye, start, ray, info.range)
  const focus = near ? center(near) : ray
  const touched = new Set<Actor>()
  function connect(from: Position, to: Position, damage: number, force: number, link = false) {
    // Start the clearance test inside Ilie's capsule. The shoulder
    // camera and the animated emitter can both poke around cover.
    const impact = g.space.trace(from, to, h.floor, (a) => ignore(a) || (link && touched.has(a)), 0.045, 'shot')
    let hit = impact.actor
    const p = { x: impact.x, y: impact.y, z: impact.z }
    const lamp = !link && g.night.gallery?.intercept(from, p, weapon)
    if (lamp) {
      g.events.push({ type: 'beam', weapon, origin, end: lamp, hit: true, link: false })
      return null
    }
    if (p.y < 0) {
      const t = from.y / (from.y - p.y)
      p.x = from.x + (p.x - from.x) * t
      p.z = from.z + (p.z - from.z) * t
      p.y = 0.015
      hit = null
    }
    g.events.push({ type: 'beam', weapon, origin: link ? from : origin, end: p, hit: !!hit || p.y <= 0.015, link })
    if (!hit || touched.has(hit)) return null
    touched.add(hit)
    g.action.shock(hit, p.x - from.x, p.z - from.z, damage, force, p)
    if (touched.size === 1) g.sound(hit.material === 'glass' ? 'glass' : 'shock', p)
    return hit
  }
  g.sound(weapon, origin)
  if (!g.state.upstairs) g.panic(h, weapon === 'scatter' ? 23 : 17)
  const first = connect(start, focus, info.strength, weapon === 'scatter' ? 7.5 : 4.4)
  if (weapon === 'scatter') {
    // A fan of five broad wave fronts. Keep the centre on the reticle
    // while the outer fronts can still reach past a narrow obstruction.
    const yaw = Math.atan2(start.x - focus.x, start.z - focus.z)
    const pitch = Math.atan2(focus.y - y, distance(start, focus))
    for (const i of [-2, -1, 1, 2]) {
      const v = forward(yaw + i * 0.132, info.range * Math.cos(pitch))
      const target = { x: start.x + v.x, y: y + Math.sin(pitch) * info.range, z: start.z + v.z }
      connect(start, target, Math.abs(i) === 2 ? 49 : 64, 6.7)
    }
  } else if (weapon === 'arc' && first && (first.person || first.motor || first.prop)) {
    let source = first
    for (let hop = 0; hop < 2; hop++) {
      let next: Actor | undefined,
        nearest = 8.5
      for (const a of g.space.actors) {
        if (touched.has(a) || !valid(a, h) || a === g.car) continue
        if (!hostile(a) && !a.motor && !a.prop) continue
        const d = distance(source, a)
        if (d >= nearest) continue
        const blocked = g.space.trace(
          center(source),
          center(a),
          h.floor,
          (o) => o === source || o === a,
          0.05,
          'shot'
        )
        if (blocked.actor) continue
        next = a
        nearest = d
      }
      if (!next) break
      const contact = connect(center(source), center(next), 40 - 6 * hop, 3.8, true)
      if (!contact) break
      source = contact
    }
    for (const a of touched) if (a.motor || a.person) a.stunned = Math.max(a.stunned, a.motor ? 3.4 : 1.28)
  }
  if ([...touched].some((a) => a.person || a.motor || a.prop || a.scenery)) g.onFeat?.(weapon)
  g.shake = Math.max(g.shake, weapon === 'scatter' ? 0.083 : weapon === 'arc' ? 0.047 : 0.031)
}
