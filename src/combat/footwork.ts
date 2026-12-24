import { hostile as enemy, type Actor } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { angle, distance } from '../world.ts'

export const bearing = (a: Actor, b: Actor) => Math.atan2(a.x - b.x, a.z - b.z)

export function reachable(g: Simulation, a: Actor, range: number) {
  const h = g.hero
  if (a === h || !a.active || a.floor !== h.floor || a.fallen || a.fall || a.down || !a.hp || a.motor) return false
  if (Math.abs(h.lift - a.lift) > 0.81 || distance(h, a) > range) return false
  return !g.space.trace(
    { x: h.x, y: h.lift + 1.21, z: h.z },
    { x: a.x, y: a.lift + Math.min(1.13, a.height * 0.69), z: a.z },
    h.floor,
    (o) => o === h || o === a,
    0.055
  ).actor
}

/** Facing a threat should not redirect a blow onto a bystander. Outside
 * a fight, only reach for something the user is deliberately facing. */
export function nearestTarget(g: Simulation, radius: number, defensive = false) {
  const h = g.hero,
    bout = g.night.bout
  if (bout) return reachable(g, bout.opponent, radius) ? bout.opponent : null
  const mark = g.action.sight.marked
  if (
    mark &&
    reachable(g, mark, radius) &&
    (defensive || !g.firstPerson || Math.abs(angle(bearing(h, mark) - g.viewYaw)) <= 0.76)
  )
    return mark
  let best: Actor | null = null,
    score = Infinity
  for (const a of g.space.actors) {
    if (a === h || !a.active || a.motor || !a.hp) continue
    const hostile = enemy(a)
    if (defensive && !hostile) continue
    const gap = distance(h, a)
    if (gap > radius) continue
    const theta = Math.abs(angle(bearing(h, a) - g.viewYaw))
    if (g.firstPerson && !defensive && theta > 0.76) continue
    if (theta > (hostile ? (defensive || a.punch ? Math.PI : 2.26) : a.kind === 'friend' ? 0.4 : 1.05)) continue
    const rank = gap + theta * 0.72 - (hostile ? 3 + (a.punch ? 1.4 : 0) : 0)
    if (rank >= score || !reachable(g, a, radius)) continue
    score = rank
    best = a
  }
  return best
}
