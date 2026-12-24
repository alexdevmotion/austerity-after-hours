import { inPass } from '../carpati.ts'
import { passDepth } from '../carpati/terrain.ts'
import { inBorgo } from '../borgo.ts'
import { waterDepth } from '../water.ts'
import type { Actor, Physics } from '../physics.ts'
import { atSea, coast, resortDepth } from '../litoral.ts'
import { distance, type Point } from '../world.ts'

const clearance = 0.464
/** The shoreline of the mountain corner both ends share, if there is one. */
const valley = (a: Point, b: Point) =>
  inPass(a) && inPass(b) ? passDepth : inBorgo(a) && inBorgo(b) ? waterDepth : undefined
const reach = (a: Point, b: Point) => (atSea(a) && atSea(b) ? 560 : valley(a, b) ? 184 : 72)
// A parked car can sit between the driver's door and a shop. Route round
// it as soon as the driver is out. Keep the centre reachable for an F pin.
function ignore(a: Actor, goal: Point) {
  if (a.kind === 'wall') return a.lift > 1.82
  return !a.motor || !a.active || a.speed > 0.7 || (a.x - goal.x) ** 2 + (a.z - goal.z) ** 2 < 1.44
}
const ankle = (p: Point) => ({ x: p.x, z: p.z, y: 0.48 })
// The lake has no rigid walls. A clear ray can still lead eleven metres
// into the water. Use the same signed shore as the swimming controller.
function inland(x: number, z: number) {
  if (
    x > 807 &&
    x < 1060 &&
    z > 674 &&
    z < 1098 &&
    (Math.abs(x - coast.lake.x) > 50 || Math.abs(z - coast.lake.z) > 46)
  )
    return true
  return resortDepth(x, z) < -0.73
}
function direct(space: Physics, a: Point, b: Point, pad = 0.414) {
  if (space.trace(ankle(a), ankle(b), 0, (a) => ignore(a, b), pad).actor) return false
  const shore = valley(a, b)
  if (shore || (atSea(a) && atSea(b))) {
    const n = Math.ceil(distance(a, b) / 0.63)
    const dx = (b.x - a.x) / n,
      dz = (b.z - a.z) / n
    const edge = shore ? (x: number, z: number) => shore(x, z) < -0.73 : inland
    for (let i = 1; i < n; i++) if (!edge(a.x + dx * i, a.z + dz * i)) return false
  }
  return true
}

/** In a courtyard, street routing can put the bread counter on the wrong
 * side of its glass. Stamp nearby collision boxes onto a temporary grid.
 * Route only through full-width gaps, then use the real swept clearance
 * test to turn the cell centres into a handful of visible waypoints. */
export function footpath(space: Physics, from: Point, to: Point): Point[] | undefined {
  const resort = atSea(from) && atSea(to),
    pass = valley(from, to)
  const d = distance(from, to)
  if (d > reach(from, to) || (resort && resortDepth(to.x, to.z) > 0) || (pass && pass(to.x, to.z) > 0)) return
  if (d < 0.2 || direct(space, from, to)) return [from, to]
  const cell = (!resort && !pass) || d < 32 ? 0.33 : d <= 300 ? 0.6 : 0.85
  const border = d <= 72 ? 13 : 20
  let x0 = Math.min(from.x, to.x) - border,
    z0 = Math.min(from.z, to.z) - border
  let x1 = Math.max(from.x, to.x) + border,
    z1 = Math.max(from.z, to.z) + border
  const lake = coast.lake
  if (resort && x0 < lake.x + 50 && x1 > lake.x - 50 && z0 < lake.z + 46 && z1 > lake.z - 46) {
    x0 = Math.min(x0, lake.x - 54)
    x1 = Math.max(x1, lake.x + 54)
    z0 = Math.min(z0, lake.z - 50)
    z1 = Math.max(z1, lake.z + 50)
  }
  const w = Math.ceil((x1 - x0) / cell),
    h = Math.ceil((z1 - z0) / cell)
  const prev = new Int32Array(w * h).fill(-1)
  const at = (p: Point) => Math.round((p.x - x0) / cell) + w * Math.round((p.z - z0) / cell)
  const pos = (i: number) => ({ x: x0 + (i % w) * cell, z: z0 + Math.floor(i / w) * cell })
  const start = at(from),
    end = at(to)
  space.each(x0 - 1, z0 - 1, x1 + 1, z1 + 1, (a) => {
    if (ignore(a, to) || a.floor > 0 || !a.active) return true
    const c = Math.cos(a.yaw),
      s = Math.sin(a.yaw)
    const radius = clearance + (resort ? 0.112 : 0)
    const rx = a.w / 2 + radius,
      rz = a.d / 2 + radius
    const ex = Math.abs(rx * c) + Math.abs(rz * s),
      ez = Math.abs(rx * s) + Math.abs(rz * c)
    const l = Math.max(1, Math.ceil((a.x - ex - x0) / cell)),
      r = Math.min(w - 2, Math.floor((a.x + ex - x0) / cell))
    const b = Math.max(1, Math.ceil((a.z - ez - z0) / cell)),
      t = Math.min(h - 2, Math.floor((a.z + ez - z0) / cell))
    for (let j = b; j <= t; j++) {
      const dz = z0 + j * cell - a.z
      for (let i = l; i <= r; i++) {
        const dx = x0 + i * cell - a.x
        if (Math.abs(dx * c - dz * s) <= rx && Math.abs(dx * s + dz * c) <= rz) prev[j * w + i] = -2
      }
    }
    return true
  })
  // Seal the border so a diagonal cannot connect opposite rows.
  for (let i = 0; i < w; i++) prev[i] = prev[prev.length - i - 1] = -2
  for (let j = 1; j < h; j++) prev[j * w] = prev[j * w - 1] = -2
  // Cardinal and diagonal steps cost 10 and 14. The octile estimate keeps
  // a walk down the beach local to its bearing rather than flooding a disk
  // of several hundred thousand cells. On the coast weight the heuristic
  // by 9/8 to leave room for frame rendering on long trips. Integer scores
  // give simple stack buckets. Only test the shoreline for cells we visit.
  const goalX = end % w,
    goalZ = Math.floor(end / w)
  function estimate(n: number) {
    const dx = Math.abs((n % w) - goalX),
      dz = Math.abs(Math.floor(n / w) - goalZ)
    const octile = 10 * Math.max(dx, dz) + 4 * Math.min(dx, dz)
    return resort ? octile + (octile >> 3) : octile
  }
  function blocked(i: number) {
    if ((resort || pass) && prev[i] === -1) {
      const x = x0 + (i % w) * cell,
        z = z0 + Math.floor(i / w) * cell
      prev[i] = (pass ? pass(x, z) < -0.73 : inland(x, z)) ? -3 : -2
    }
    return prev[i] === -2
  }
  if (start === end) return [from, to]
  prev[start] = start
  prev[end] = -3
  const cost = new Uint32Array(prev.length)
  const open: number[][] = []
  const moves = [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]
  let best = estimate(start)
  open[best] = [start]
  while (best < open.length) {
    const i = open[best]?.pop()
    if (i === undefined) {
      best++
      continue
    }
    if (i === end) break
    if (cost[i] + estimate(i) < best) continue
    for (let k = 0; k < moves.length; k++) {
      const delta = moves[k],
        n = i + delta
      const next = cost[i] + (k < 4 ? 10 : 14)
      if ((prev[n] >= 0 && next >= cost[n]) || blocked(n)) continue
      if (k >= 4) {
        const north = delta < 0 ? -w : w
        if (blocked(i + north) || blocked(n - north)) continue
      }
      prev[n] = i
      cost[n] = next
      const rank = next + estimate(n)
      ;(open[rank] ??= []).push(n)
      if (rank < best) best = rank
    }
  }
  if (prev[end] < 0) return
  const reversed = [to]
  for (let j = prev[end]; j !== start; j = prev[j]) reversed.push(pos(j))
  const path = [from]
  let i = reversed.length - 1
  while (i >= 0) {
    const last = path[path.length - 1]
    let next = i
    // Stop at the first corner a pedestrian cannot round. A standing
    // player can be closer to a wall than the extra routing margin.
    const pad = resort ? 0.448 : path.length === 1 ? 0.342 : 0.405
    // On an open beach each visible leg can span hundreds of cells.
    // Check blocks of cells first, then refine next to the first bend.
    if (resort) while (next >= 16 && direct(space, last, reversed[next - 16], pad)) next -= 16
    while (next > 0 && direct(space, last, reversed[next - 1], pad)) next--
    path.push(reversed[next])
    i = next - 1
  }
  return path
}

/** Keep the next turn stable along a long straight. Replan when the
 * pedestrian strays, a bag moves, or the route ahead becomes blocked. */
export class Directions {
  private cached?: Point[]
  private origin?: Point
  private readonly last = { x: 0, z: 0 }
  private check = 0
  route(space: Physics, from: Point, to: Point, time: number, tolerance = 0.05) {
    if (distance(from, to) > reach(from, to)) return
    const changed = !this.origin || distance(to, this.last) > tolerance || time < this.check - 1
    const moved = this.origin ? distance(this.origin, from) : Infinity
    if (changed || time >= this.check || moved > 2) {
      const current = this.cached
      const keep =
        !changed &&
        current &&
        ((atSea(from) && atSea(to)) || valley(from, to)) &&
        moved < 6 &&
        distance(this.origin!, current[1]) + 0.35 >= distance(from, current[1]) &&
        direct(space, from, current[1], 0.397)
      if (keep) {
        // A player may cut the corner earlier than the grid walk does.
        if (current.length > 2 && direct(space, from, current[2], 0.438)) current.splice(1, 1)
      } else this.cached = footpath(space, from, to)
      this.last.x = to.x
      this.last.z = to.z
      this.origin = { x: from.x, z: from.z }
      this.check = time + 0.47
    }
    const path = this.cached
    if (!path) return
    path[0] = from
    if (path.length > 2 && distance(path[1], from) < 1.9 && direct(space, from, path[2], 0.372)) path.splice(1, 1)
    return path
  }
}
