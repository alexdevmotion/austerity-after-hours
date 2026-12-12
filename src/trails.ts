import { perimeterLimit, shoreDepth, trackDistance } from './fringe.ts'
import { clamp, distance, pathLength, pos, route, street, type Point } from './world.ts'

export const mapSpan = perimeterLimit * 2
const extent = ({ x, z }: Point) => Math.max(Math.abs(x), Math.abs(z))
const key = (x: number, z: number) => x + z * 1024

type Link = Point & { offset: number }
type Directions = Map<Link, { cost: number; via?: Link }>
const links = new Map<number, Link>()
let roads: Directions, local: Directions, previous: Link | undefined
const neighbours = [-2, 0, 2]
  .flatMap((x) => [-2, 0, 2].map((z) => ({ k: key(x, z), d: Math.hypot(x, z) })))
  .filter((n) => n.d)

// The dirt tracks are defined by the shore, not by an extension of the
// street grid. Sample them once, favouring the centre of each wheel track.
// Cottages and trees already have a setback from these paths at generation.
function build() {
  const queue: Link[] = []
  for (let z = -490; z <= 490; z += 2)
    for (let x = -490; x <= 490; x += 2) {
      const r = Math.max(Math.abs(x), Math.abs(z))
      if (r < 408 || (z < -421 && Math.abs(x) < 95) || (z < -409 && Math.abs(x) < 29)) continue
      const depth = shoreDepth(x, z)
      if (depth > -5) continue
      const offset = trackDistance(x, z, depth)
      if (offset > 2.15) continue
      const node: Link = { x, z, offset }
      links.set(key(x, z), node)
      if (r === 408 && offset === 0) queue.push(node)
    }
  roads = directions(queue)
  for (const [k, n] of links) if (!roads.has(n)) links.delete(k)
}

function directions(queue: Link[], limit = Infinity): Directions {
  const map: Directions = new Map()
  for (const n of queue) map.set(n, { cost: 0 })
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i],
      index = key(p.x, p.z)
    const start = map.get(p)!.cost
    for (const { k, d } of neighbours) {
      const n = links.get(index + k)
      if (!n) continue
      const cost = start + d * (1 + 0.44 * n.offset * n.offset)
      if (cost > limit || cost >= (map.get(n)?.cost ?? Infinity) - 0.001) continue
      map.set(n, { cost, via: p })
      queue.push(n)
    }
  }
  return map
}

function nearest(p: Point) {
  if (!links.size) build()
  const exact = links.get(key(p.x, p.z))
  if (exact && exact.x === p.x && exact.z === p.z) return exact
  let best: Link | undefined,
    score = Infinity
  for (const n of links.values()) {
    const s = (n.x - p.x) ** 2 + (n.z - p.z) ** 2 + 15 * n.offset * n.offset
    if (s < score) {
      score = s
      best = n
    }
  }
  return best
}

export function mapWaypoint(u: number, v: number) {
  const pt = pos((clamp(u, 0, 1) - 0.5) * mapSpan, (clamp(v, 0, 1) - 0.5) * mapSpan)
  if (extent(pt) > 410) {
    const n = nearest(pt)
    if (n) return pos(n.x, n.z)
  }
  return street(pt)
}

function branch(p: Point, n: Link | undefined, via: Directions): Point[] {
  const points = [p]
  while (n) {
    if (distance(n, points.at(-1)!) > 0.01) points.push(pos(n.x, n.z))
    n = via.get(n)?.via
  }
  return points
}

/** Keep nearby pins on the bank, even when they are served by two
 * different boulevards. Rebuild local directions only when the pin changes. */
export function navigation(from: Point, to: Point, yaw: number) {
  if (extent(from) <= 410 && extent(to) <= 410) return distance(from, to) < 32 ? [from, to] : route(from, to, yaw)
  const source = extent(from) > 410 ? nearest(from) : undefined
  const pin = extent(to) > 410 ? nearest(to) : undefined
  const a = branch(from, source, roads),
    b = branch(to, pin, roads)
  const start = a.at(-1)!,
    end = b.at(-1)!
  const path = [...a.slice(0, -1), ...route(start, end, yaw), ...b.slice(0, -1).reverse()]
  if (source && pin) {
    if (pin !== previous) {
      local = directions([pin], 380)
      previous = pin
    }
    if (local.has(source)) {
      const join = [...branch(from, source, local), to]
      if (pathLength(join) < pathLength(path)) return join
    }
  }
  return path
}
