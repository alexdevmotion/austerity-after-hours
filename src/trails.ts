import { terraceAt } from './carpati/district.ts'
import { seasideStreets } from './litoral.ts'
import { inPass, passLimit } from './carpati.ts'
import { nearestPass, passAt, passLength, passRoad, terraces, type Knot } from './carpati/terrain.ts'
import { inBorgo } from './borgo.ts'
import { borgoLength, borgoRoad, castleLength, castleRoad, crest, nearestRoad } from './borgo/terrain.ts'
import { perimeterLimit, shoreDepth, trackDistance } from './fringe.ts'
import {
  beltway,
  bridgeOffset,
  circus,
  corner,
  junctions,
  orbitalLength,
  orbitalRoad,
  sectorPoint,
  serviceRoad,
} from './outer.ts'
import { capitalStreets, unireaFloor } from './outer-capital.ts'
import { clamp, distance, pathLength, pos, route, street, type Point } from './world.ts'

export const mapSpan = perimeterLimit + passLimit
export const mapCenter = (perimeterLimit - passLimit) / 2
export const mapUnit = (position: number) => (position + passLimit) / mapSpan
const extent = ({ x, z }: Point) => Math.max(Math.abs(x), Math.abs(z))
const stride = 4096
const key = (x: number, z: number) => x + z * stride

type Link = Point & { offset: number; edges: { node: Link; length: number }[] }
type Directions = Map<Link, { cost: number; via?: Link }>
const links: Link[] = []
const asphalt: Link[] = []
const borgoLinks: Link[] = [],
  castleLinks: Link[] = []
const alignment = passRoad.map((p) => pos(p.x, p.z))

function sample(s: number) {
  let a = 0,
    b = passRoad.length - 1
  while (a + 1 < b) {
    const c = (a + b) >> 1
    if (passRoad[c].s > s) b = c
    else a = c
  }
  return s - passRoad[a].s > passRoad[b].s - s ? b : a
}

// A map pin on the upper cable platform would otherwise snap to a hairpin
// on the slope below it. Use the terrace entrance for the driving leg.
function rangePoint(p: Point) {
  if (!inPass(p)) return
  const site = terraceAt(p.x, p.z)
  const near = nearestPass(p.x, p.z)
  if (site && near.distance > 9) {
    const t = terraces[site],
      road = passAt(t.s)
    const gap = (road.x - p.x) * Math.sin(road.yaw) + (road.z - p.z) * Math.cos(road.yaw)
    return sample(t.s + clamp(gap, -t.w * 0.36, t.w * 0.36))
  }
  if (near.distance <= 186) return sample(near.s)
}

/** The nearest station of either Borgo road, as a node of the graph. */
function borgoNode(p: Point) {
  if (!inBorgo(p)) return
  const { s, drive } = nearestRoad(p.x, p.z)
  const [nodes, length] = drive ? [castleLinks, castleLength] : [borgoLinks, borgoLength]
  return nodes[Math.round((s / length) * (nodes.length - 1))]
}

export function stageRoute(p: Point, s: number, end: number, full: boolean) {
  const stop = Math.min(end, s + (full ? passLength : 185))
  let a = sample(s),
    b = sample(stop)
  if (passRoad[a].s <= s) a++
  if (passRoad[b].s < stop) b++
  return [p, ...alignment.slice(a, b), passAt(stop)]
}
let roads: Directions, local: Directions, previous: Link | undefined

function join(a: Link, b: Link) {
  const length = distance(a, b)
  a.edges.push({ node: b, length })
  b.edges.push({ node: a, length })
}

// Sample the winding dirt paths densely, keeping the carriageway and
// corners of the beltway analytic. The eight bridgeheads join both graphs.
function build() {
  const queue: Link[] = []
  const grid = new Map<number, Link>()
  function add(p: Point, offset = 0): Link {
    const node: Link = { x: p.x, z: p.z, offset, edges: [] }
    links.push(node)
    return node
  }
  for (let z = -490; z <= 490; z += 2)
    for (let x = -490; x <= 490; x += 2) {
      const r = Math.max(Math.abs(x), Math.abs(z))
      if (r < 408 || (z < -421 && Math.abs(x) < 95) || (z < -409 && Math.abs(x) < 29)) continue
      const depth = shoreDepth(x, z)
      if (depth > -5) continue
      const offset = trackDistance(x, z, depth)
      if (offset > 2.15) continue
      const node = add({ x, z }, offset)
      const id = key(x, z)
      grid.set(id, node)
      for (const delta of [-2, -2 * stride - 2, -2 * stride, -2 * stride + 2]) {
        const previous = grid.get(id + delta)
        if (previous) join(previous, node)
      }
      if (r === 408 && offset === 0) queue.push(node)
    }
  for (const lane of [0, serviceRoad - beltway]) {
    let first: Link | undefined, previous: Link | undefined
    const steps = Math.ceil(((beltway + lane - corner) * Math.PI) / 16)
    const bend = ((beltway - corner) * Math.PI) / 2
    for (let i = 0; i < 4; i++) {
      const connect = (p: Point) => {
        const node = add(p)
        if (previous) join(previous, node)
        first ??= node
        previous = node
        return node
      }
      for (let u = corner; u >= -corner; u -= 8) {
        const p = sectorPoint(i, u, beltway + lane)
        const node = connect(p)
        if (!junctions.some((t) => u === t)) continue
        grid.set(key(p.x, p.z), node)
        if (!lane && Math.abs(u) !== bridgeOffset) continue
        let last = node
        const base = lane ? beltway : 490
        for (let d = beltway + lane - 8; d > base; d -= 8) {
          const next = add(sectorPoint(i, u, d))
          join(last, next)
          last = next
        }
        const foot = sectorPoint(i, u, base)
        join(last, grid.get(key(foot.x, foot.z))!)
      }
      const start = (i * orbitalLength) / 4 + bridgeOffset + corner
      for (let j = 1; j < steps; j++) connect(orbitalRoad(start + (bend * j) / steps, lane))
    }
    join(previous!, first!)
  }
  // Eight metres divides every capital avenue and access road. Shared
  // junction nodes connect adjacent blocks and the service loop exactly.
  for (const { from, to } of [...capitalStreets, ...seasideStreets]) {
    let last: Link | undefined
    const n = Math.ceil(distance(from, to) / 8)
    for (let i = 0; i <= n; i++) {
      const x = from.x + ((to.x - from.x) / n) * i
      const z = from.z + ((to.z - from.z) / n) * i
      const id = key(x, z)
      let node = grid.get(id)
      if (!node) {
        node = add({ x, z })
        grid.set(id, node)
      }
      if (last) join(last, node)
      last = node
    }
  }
  // Pass stations are already sampled on the asphalt. Only the two
  // terminal junctions meet the city grid, never connect nearby hairpins.
  function highway(road: readonly Knot[], nodes: Link[], first?: Link) {
    road.forEach((p, i) => {
      const known = i === 0 ? first : undefined
      const node = known ?? grid.get(key(p.x, p.z)) ?? add({ x: p.x, z: p.z })
      if (i) join(nodes[i - 1], node)
      nodes.push(node)
    })
  }
  highway(passRoad, asphalt)
  highway(borgoRoad, borgoLinks)
  const turn = Math.round((crest.s / borgoLength) * (borgoRoad.length - 1))
  highway(castleRoad, castleLinks, borgoLinks[turn])
  roads = directions(queue)
  for (let i = links.length - 1; i >= 0; i--) if (!roads.has(links[i])) links.splice(i, 1)
}

function directions(queue: Link[], limit = Infinity): Directions {
  const map: Directions = new Map()
  for (const n of queue) map.set(n, { cost: 0 })
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]
    const start = map.get(p)!.cost
    for (const { node: n, length } of p.edges) {
      const cost = start + length * (1 + 0.44 * n.offset * n.offset)
      if (cost > limit || cost >= (map.get(n)?.cost ?? Infinity) - 0.001) continue
      map.set(n, { cost, via: p })
      queue.push(n)
    }
  }
  return map
}

export function preloadRoads() {
  if (!links.length) build()
}

function nearest(p: Point) {
  preloadRoads()
  const mountain = rangePoint(p)
  if (mountain !== undefined) return asphalt[mountain]
  const forest = borgoNode(p)
  if (forest) return forest
  let best: Link | undefined,
    score = Infinity
  for (const n of links) {
    const s = (n.x - p.x) ** 2 + (n.z - p.z) ** 2 + 15 * n.offset * n.offset
    if (s < score) {
      if (!s) return n
      score = s
      best = n
    }
  }
  return best
}

export function mapWaypoint(u: number, v: number) {
  const pt = pos(clamp(u, 0, 1) * mapSpan - passLimit, clamp(v, 0, 1) * mapSpan - passLimit)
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

/** Compare staying outside with cutting through the city. Reverse paths
 * are shared across frames until the pinned destination changes. */
function streetRoute(from: Point, to: Point, yaw: number) {
  if (extent(from) <= 410 && extent(to) <= 410) return distance(from, to) < 32 ? [from, to] : route(from, to, yaw)
  if (Math.min(extent(from), extent(to)) > 810 && distance(from, to) < 32) return [from, to]
  // Two points less than half a pass apart cannot gain time by leaving
  // through one end of the range and driving back from the other.
  if (inPass(from) && inPass(to)) {
    const i = rangePoint(from),
      j = rangePoint(to)
    if (i !== undefined && j !== undefined && Math.abs(passRoad[i].s - passRoad[j].s) <= passLength / 2) {
      const road = i < j ? alignment.slice(i, j + 1) : alignment.slice(j, i + 1).reverse()
      if (distance(from, road[0]) < 0.01) road.shift()
      if (road.length && distance(to, road.at(-1)!) < 0.01) road.pop()
      return [from, ...road, to]
    }
  }
  const source = extent(from) > 410 ? nearest(from) : undefined
  const pin = extent(to) > 410 ? nearest(to) : undefined
  const a = branch(from, source, roads),
    b = branch(to, pin, roads)
  const start = a.at(-1)!,
    end = b.at(-1)!
  const path = [...a.slice(0, -1), ...route(start, end, yaw), ...b.slice(0, -1).reverse()]
  if (source && pin) {
    if (pin !== previous) {
      local = directions([pin])
      previous = pin
    }
    if (local.has(source)) {
      const join = [...branch(from, source, local), to]
      if (pathLength(join) < pathLength(path)) return join
    }
  }
  return path
}

// Street snapping cannot see the glass separating the sales floor
// from the square. Use the central entrance and the nearest cross-aisle
// to reach the clothing counter or leave the shop in either direction.
const door = unireaFloor.entry

// Depths of the open paths between tills, fitting rooms, shelves and
// display racks. The pillars at 5, 15, 25 and 35 m split the outer bays.
function crossAisle(x: number, z: number) {
  if (z < 5 || (z < 5.87 && Math.abs(x) > 23)) return 2.71
  if (z < (x < 0 ? 14.85 : 15)) return 11.61
  if (x > 0 && z < 19.64) return 17.42
  if (z < 21.76) return 20.73
  if (z < 25) return 23.63
  if (z < (x < 0 ? 26.91 : 28.64)) return 25.96
  if (z < 33.16) return 30.9
  if (z < 35) return 34.17
  return 36.71
}

function fromDoor(p: Point): Point[] | undefined {
  const x = p.x - door.x,
    z = p.z - door.z
  if (z <= 0 || z >= 40 || Math.abs(x) >= 31.95) return
  const path: Point[] = [door]
  if (Math.abs(x) > 2.6) {
    const fitting = x < -13 && x > -17 && z > 13.6 && z < 18.7
    const aisle = fitting ? 13 : crossAisle(x, z)
    path.push(pos(door.x, door.z + aisle))
    if (fitting) {
      // Enter at the opening instead of crossing the folded curtain.
      path.push(pos(-15, door.z + aisle))
      if (p.x !== -15) path.push(pos(-15, p.z))
    } else if (Math.abs(aisle - z) > 0.01) path.push(pos(p.x, door.z + aisle))
  }
  path.push(p)
  return path
}

function shopRoute(from: Point, to: Point, yaw: number) {
  const a = fromDoor(from),
    b = fromDoor(to)
  if (!a && !b) return streetRoute(from, to, yaw)
  if (a && b) {
    if (from.x === to.x && from.z === to.z) return [from, to]
    // Share the walk along the middle aisle without leaving the building.
    if (a.length >= 3 && b.length >= 3 && a[1].z === b[1].z) {
      // Two shoppers beside the same bay need no detour to its mouth.
      const turn = a[2].x === b[2].x ? 3 : 2
      return [...a.slice(Math.min(turn, a.length - 1)).reverse(), ...b.slice(Math.min(turn, b.length - 1))]
    }
    return [...a.slice(1).reverse(), ...b.slice(1)]
  }
  const exit = a ? door : from,
    entry = b ? door : to
  const outside = a ? to : from
  const onAxis = Math.abs(outside.x) < 3 && outside.z >= 984 && outside.z <= door.z
  const approach = onAxis ? [exit, entry] : streetRoute(exit, entry, yaw)
  return [...(a?.slice(1).reverse() ?? []), ...approach, ...(b?.slice(1) ?? [])]
}

// Snapping the front row to the nearest lane would direct the player
// through the folded side wall. Always enter through the open centre.
export function navigation(from: Point, to: Point, yaw: number) {
  const seat = circus.seat,
    entry = circus.entry
  const enter = distance(to, seat) < 0.04,
    leave = distance(from, seat) < 0.04
  if (!enter && !leave) return shopRoute(from, to, yaw)
  const p = enter ? from : to
  if (distance(p, seat) < 8 || (p.x >= 644 && p.x < 657 && Math.abs(p.z - entry.z) < 4)) return [from, to]
  if (enter) return [...shopRoute(from, entry, yaw), to]
  return [from, ...shopRoute(entry, to, yaw)]
}
