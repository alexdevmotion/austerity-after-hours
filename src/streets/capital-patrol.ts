import { atSea, coast, resortTrack, seasideStreets } from '../litoral.ts'
import { beltway, outerTrack } from '../outer.ts'
import {
  capitalAvenues,
  capitalEntry,
  capitalLanes,
  capitalLoop,
  capitalProgress,
  capitalRoad,
  inCapital,
  sector,
  sectorPoint,
} from '../outer-capital.ts'
import type { Actor, Physics } from '../physics.ts'
import { waterDepth } from '../water.ts'
import { angle, clamp, distance, forward, local, type Point, type Pose } from '../world.ts'
import { runDown } from './arrival.ts'
import { causeway, tangent } from './capital.ts'
import { offCamera } from './visibility.ts'

// On each 290 m causeway the nearest block can be on the other bank.
// The two traffic lanes and footways run straight from quay to quay.
function bridgeAxis(p: Point) {
  const span = causeway(p)
  if (span) return span.sign < 0 ? { x: 984, z: p.z, yaw: Math.PI } : { x: p.x, z: 984, yaw: -Math.PI * 0.5 }
}

function spanPose(axis: Pose, d: number, dir: number, motor: boolean) {
  const yaw = dir > 0 ? axis.yaw : angle(axis.yaw + Math.PI)
  return { ...local({ ...axis, yaw }, motor ? 2.5 : 8.3, -d), yaw }
}

// Hotel Forum opens towards the promenade. The avenue is on the other
// side of a solid lobby wall. The covered walk ends at this opening.
const foyer = { ...local(coast.hotel, 0, 5), yaw: coast.hotel.yaw }
const insideForum = (p: Point) => Math.abs(p.x - coast.hotel.x) < 4.5 && Math.abs(p.z - coast.hotel.z) < 4.5

export function searchAvenue(p: Pose, d: number, side: number, motor: boolean) {
  if (!motor && insideForum(p)) return foyer
  const span = bridgeAxis(p)
  if (span) return spanPose(span, d, side, motor)
  const loop = capitalLoop(p)
  return tangent(loop, capitalProgress(loop, p) + d * side, side * (motor ? 2.5 : 8.3), side)
}

/** Leave the pavement and shop entrance to the inspectors. Guard the
 * approach with a car on the carriageway, staggered behind the lead car. */
export function guardAvenue(a: Actor, person: Actor, slot: number) {
  const span = bridgeAxis(person)
  if (span) {
    if (distance(person, span) < 4.4) return
    const dir = Math.cos(span.yaw - a.yaw) > 0 ? 1 : -1
    return spanPose(span, -(2 + (slot % 3) * 6.15), dir, true)
  }
  const loop = capitalLoop(person)
  const at = capitalProgress(loop, person)
  const centre = capitalRoad(loop, at)
  if (distance(person, centre) < 4.4) return
  const dir = Math.cos(centre.yaw - a.yaw) > 0 ? 1 : -1
  return capitalRoad(loop, at - dir * (2 + (slot % 3) * 6.15), dir * 2.5)
}

export function patrolSpeed(space: Physics, a: Actor, speed: number, target: Actor | null) {
  const span = a.d * 0.5 + clamp(4 + (a.speed * a.speed) / 18, 8, 36)
  const obstacle = space.trace(
    { x: a.x, y: 0.7, z: a.z },
    { ...local(a, 0, -span), y: 0.7 },
    0,
    (b) => b === a || b === target || b.prop || b.kind === 'hero',
    a.w * 0.59
  )
  if (!obstacle.actor) return speed
  const gap = span * obstacle.t - a.d * 0.5
  const b = obstacle.actor
  const follow = b.motor ? Math.max(0, b.longitudinal * Math.cos(b.yaw - a.yaw)) : 0
  return Math.min(speed, Math.sqrt(Math.max(0, follow * follow + (gap - 1.6) * 17)))
}

/** On the far side of the hotels inspectors come from the promenade or
 * the beach. Never place one in the surf, behind a closed shop counter,
 * across the lagoon or in view. Cars stay on the avenue. */
function onFoot(space: Physics, a: Actor, index: number, p: Pose, camera: Pose) {
  if (a.motor || !atSea(p) || resortTrack(p.x, p.z) < 12) return
  for (let i = 0; i < 24; i++) {
    const yaw = camera.yaw + ((i % 8) - 3.5) * (i < 16 ? 0.36 : 0.445) * (index % 2 ? 1 : -1)
    const range = 18 + index * 3.15 + Math.floor(i / 8) * 4.5
    const pose = { x: p.x + Math.sin(yaw) * range, z: p.z + Math.cos(yaw) * range, yaw }
    if (!offCamera(camera, pose, false) || resortTrack(pose.x, pose.z) < 7.1) continue
    if (!space.fits(pose, 1.14, 1.14, yaw, true, 0, a)) continue
    if (waterDepth((pose.x + p.x) / 2, (pose.z + p.z) / 2) > -0.5) continue
    if (space.trace({ ...pose, y: 0.77 }, { x: p.x, z: p.z, y: 0.77 }, 0, (b) => b === p || b.person, 0.35).actor)
      continue
    a.reset(pose)
    return true
  }
  if (insideForum(p)) {
    // When the player looks out of the doorway, let the inspector walk
    // into view along the facade instead of materialising at the door.
    for (const sign of [1, -1]) {
      const side = index % 2 ? sign : -sign
      const pose = { x: foyer.x, z: foyer.z + side * (41 + index * 2.6), yaw: side > 0 ? 0 : Math.PI }
      if (!offCamera(camera, pose, false) || !space.fitsPerson(pose, 0, a)) continue
      if (space.trace({ ...pose, y: 0.77 }, { ...foyer, y: 0.77 }, 0, (b) => b.person, 0.43).actor) continue
      a.reset(pose)
      return true
    }
  }
}

export function deployAvenue(space: Physics, a: Actor, index: number, p: Pose, camera: Pose) {
  if (onFoot(space, a, index, p, camera)) return
  const span = bridgeAxis(p)
  if (span) {
    const preferred = Math.cos(span.yaw - camera.yaw) > 0 ? 1 : -1
    for (let i = 0; i < 24; i++) {
      const dir = i % 2 ? -preferred : preferred
      const range = (a.motor ? 30 + (index - 4) * 5.5 : 17 + index * 3.1) + Math.floor(i / 2) * (a.motor ? 11 : 5)
      const pose = spanPose(span, -range, dir, a.motor)
      if (!offCamera(camera, pose, a.motor)) continue
      if (!space.fits(pose, a.w + 0.32, a.d + (a.motor ? 13 : 0.7), pose.yaw, a.round, 0, a)) continue
      if (a.motor && runDown(space, a, pose)) continue
      a.reset(pose)
      return
    }
  }
  const nearest = capitalLoop(p)
  const alternate = capitalLoop(p, 1)
  const motor = a.motor
  const ahead = forward(camera.yaw, 1)
  for (const loop of [nearest, alternate]) {
    const at = capitalProgress(loop, p)
    const lane = capitalRoad(loop, at)
    const preferred = Math.cos(lane.yaw) * ahead.z + Math.sin(lane.yaw) * ahead.x > 0 ? 1 : -1
    // Approach along the lane, never facing across a pavement or facade.
    // Probe both directions at this junction before trying the next one.
    for (let i = 0; i < 32; i++) {
      const side = i % 2 ? -preferred : preferred
      const range = (motor ? 30 + (index - 4) * 5.5 : 17 + index * 3.1) + Math.floor(i / 2) * (motor ? 9.8 : 6.7)
      const dir = -side
      const pose = tangent(loop, at + side * range, motor ? dir * 2.5 : index % 2 ? 8.3 : -8.3, dir)
      if (distance(p, pose) < (motor ? 27 : 13) || !offCamera(camera, pose, motor)) continue
      if (motor && outerTrack(pose.x, pose.z) > 3.25) continue
      if (
        !space.fits(
          motor ? local(pose, 0, -4.3) : pose,
          a.w + 0.22,
          a.d + (motor ? 13.5 : 0.6),
          pose.yaw,
          a.round,
          0,
          a
        )
      )
        continue
      if (motor && runDown(space, a, pose)) continue
      a.reset(pose)
      return
    }
  }
  a.active = false
}

type Link = { start: number; end: number; length: number }
type Foot = Point & { edge: Link; along: number }
const depths = [beltway, capitalEntry, ...capitalAvenues]

/** Only 25 junctions per sector, including the two ring roads. The
 * through road at Băneasa is real, the other avenues end at their squares.
 * Derive links from the same road mask as the surface and precompute the
 * next junction once instead of running the city GPS for every inspector. */
class Junctions {
  readonly nodes: Point[] = []
  readonly edges: Link[] = []
  readonly cost: number[][]
  readonly next: number[][]
  constructor(side: number) {
    const nodes = this.nodes
    const stride = capitalLanes.length
    const group = stride * depths.length
    for (const district of side === 4 ? [2, 3] : [side])
      for (const d of depths) for (const u of capitalLanes) nodes.push(sectorPoint(district, u, d))
    const mainland = nodes.length
    const index = (point: Point) => {
      const i = nodes.findIndex((p) => p.x === point.x && p.z === point.z)
      return i < 0 ? nodes.push(point) - 1 : i
    }
    const seaside = side === 4 ? seasideStreets.map(({ from, to }) => [index(from), index(to)]) : []
    this.cost = nodes.map((_, i) => nodes.map((_, j) => (i === j ? 0 : Infinity)))
    this.next = nodes.map(() => nodes.map((_, i) => i))
    const link = (i: number, j: number) => {
      const length = distance(nodes[i], nodes[j])
      this.edges.push({ start: i, end: j, length })
      this.cost[i][j] = this.cost[j][i] = length
    }
    for (let i = 0; i < mainland; i++) {
      const a = nodes[i]
      for (const j of [i + 1, i + stride]) {
        if (Math.floor(i / group) !== Math.floor(j / group)) continue
        const b = nodes[j]
        if ((a.x !== b.x && a.z !== b.z) || outerTrack((a.x + b.x) / 2, (a.z + b.z) / 2) > 0.1) continue
        link(i, j)
      }
    }
    for (const [a, b] of seaside) link(a, b)
    for (let k = 0; k < nodes.length; k++)
      for (let i = 0; i < nodes.length; i++)
        for (let j = 0; j < nodes.length; j++) {
          const via = this.cost[i][k] + this.cost[k][j]
          if (via >= this.cost[i][j]) continue
          this.cost[i][j] = via
          this.next[i][j] = this.next[i][k]
        }
  }

  private project(p: Point): Foot {
    let edge = this.edges[0],
      along = 0,
      x = 0,
      z = 0,
      best = Infinity
    for (const e of this.edges) {
      const a = this.nodes[e.start],
        b = this.nodes[e.end]
      const dx = b.x - a.x,
        dz = b.z - a.z
      const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (e.length * e.length), 0, 1)
      const err = (a.x + t * dx - p.x) ** 2 + (a.z + t * dz - p.z) ** 2
      if (err >= best) continue
      best = err
      edge = e
      along = t * e.length
      x = a.x + t * dx
      z = a.z + t * dz
    }
    return { edge, along, x, z }
  }

  route(from: Point, to: Point) {
    const a = this.project(from),
      b = this.project(to)
    if (a.edge === b.edge) return [a, b]
    const path: Point[] = [a]
    let start = a.edge.start,
      end = b.edge.end,
      best = Infinity
    for (const i of [a.edge.start, a.edge.end])
      for (const j of [b.edge.start, b.edge.end]) {
        const d =
          (i === a.edge.start ? a.along : a.edge.length - a.along) +
          this.cost[i][j] +
          (j === b.edge.start ? b.along : b.edge.length - b.along)
        if (d < best) {
          best = d
          start = i
          end = j
        }
      }
    for (;;) {
      const p = this.nodes[start]
      if (distance(p, path.at(-1)!) > 0.01) path.push(p)
      if (start === end) break
      start = this.next[start][end]
    }
    if (distance(b, path.at(-1)!) > 0.01) path.push(b)
    return path
  }
}
const sectors: Junctions[] = []
const roads = (side: number) => (sectors[side] ??= new Junctions(side))

/** Follow the next reachable road segment. Close the final distance
 * directly once an unobstructed line opens onto a forecourt. */
export function avenuePursuit(space: Physics, a: Actor, fix: Pose, slot: number) {
  const here = inCapital(a),
    there = inCapital(fix)
  if (!here && !there) return
  const seaside = atSea(a) || atSea(fix) || !!causeway(a) || !!causeway(fix)
  const side = seaside ? 4 : sector(a.x, a.z)
  const same = seaside || sector(fix.x, fix.z) === side
  const onRing = Math.max(Math.abs(a.x), Math.abs(a.z)) > 615
  if (!here && (!same || !onRing)) return
  const d = distance(a, fix)
  if (
    a.person &&
    (insideForum(fix) || fix === foyer) &&
    Math.abs(a.x - foyer.x) < 1.8 &&
    Math.abs(a.z - foyer.z) > 2.5
  )
    return foyer
  if (
    d < (a.motor ? 58 : 37) &&
    !space.trace(
      { x: a.x, y: 0.66, z: a.z },
      { x: fix.x, y: 0.66, z: fix.z },
      0,
      (b) => b.kind !== 'wall',
      a.w * 0.55
    ).actor
  )
    return fix
  const path = roads(side).route(a, fix)
  if (path.length === 1) return path[0]
  const lead = a.motor ? clamp(a.speed * 0.48 + 6, 7, 14) : 10
  // Follow the current lane to the mouth of a turn. Begin steering
  // towards its exit while the wheels are still in the junction.
  let start = path[0],
    end = path[1]
  if (path.length > 2 && distance(a, end) < lead) {
    start = end
    end = path[2]
  }
  const yaw = Math.atan2(start.x - end.x, start.z - end.z)
  const sign = (a.x - start.x) * Math.cos(yaw) - (a.z - start.z) * Math.sin(yaw)
  const lane = a.motor ? 2.5 : (Math.sign(sign) || (slot % 2 ? 1 : -1)) * 8.3
  const span = distance(start, end)
  const reach = start === path[0] ? (a.motor ? 34 : 14) : a.motor ? 8 : 5.5
  return local({ ...start, yaw }, lane, -Math.min(reach, span))
}

/** A cross-street pair can only enter along a connected avenue. The
 * caller still checks all swept clearances and keeps one escape lane. */
export function avenueIntercept(p: Point, horizontal: boolean, sign: number, lead: number) {
  const graph = roads(atSea(p) || causeway(p) ? 4 : sector(p.x, p.z))
  const along = horizontal ? p.x : p.z,
    across = horizontal ? p.z : p.x
  let nearest = Infinity
  let candidate: { junction: number; lane: number } | undefined
  for (const point of graph.nodes) {
    const lane = horizontal ? point.z : point.x
    if (Math.abs(lane - across) > 6.5) continue
    const junction = horizontal ? point.x : point.z
    const gap = (junction - along) * sign
    if (gap < lead || gap >= nearest) continue
    const beyond = horizontal ? { x: junction + sign * 16, z: lane } : { x: lane, z: junction + sign * 16 }
    if (outerTrack(beyond.x, beyond.z) > 1) continue
    nearest = gap
    candidate = { junction, lane }
  }
  return candidate
}
