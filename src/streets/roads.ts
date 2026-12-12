import { clamp, type Point } from '../world.ts'

export type Pose = Point & { yaw: number }
export type Driver = Pose & {
  junction: Point
  dir: number
  turn: number
  lane: number
  distance: number
  avoid: number
}

export const grid = (v: number) => clamp(Math.round(v / 100) * 100, -400, 400)
export const dist2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2

// Clockwise from north. A lane is offset to the driver's right of the road axis.
const dx = [0, 1, 0, -1]
const dz = [-1, 0, 1, 0]
const next = (c: Driver) => (c.dir + c.turn + 4) % 4
const connected = (c: Driver, dir: number) =>
  Math.abs(c.junction.x + dx[dir] * 100) <= 400 && Math.abs(c.junction.z + dz[dir] * 100) <= 400

function decide(c: Driver, random: () => number) {
  const side = c.lane === 2 ? -1 : 1
  const preferred = (c.dir + side + 4) % 4
  if (connected(c, c.dir)) {
    c.turn = connected(c, preferred) && random() < 0.34 ? side : 0
  } else {
    c.turn = connected(c, preferred) ? side : -side
  }
  // The central tracks on Bd. Unirii are reserved for the tram.
  if (c.junction.z === 100 && c.dir % 2) c.lane = 5.6
}

export function mergeLane(c: Driver, lane: number) {
  // Cutting back across the old lane risks hitting the next car in line.
  // At the city boundary the turn is compulsory.
  if (connected(c, c.dir)) c.turn = 0
  c.avoid += c.lane - lane
  c.lane = lane
}

// For cars on the same road, opposite right turns diverge. Parallel lanes
// can also move together if neither turns across the other's path.
export function compatibleLanes(a: Driver, b: Driver) {
  if (!a.turn && !b.turn) return true
  if (a.dir !== b.dir) return a.turn >= 0 && b.turn >= 0
  if (a.lane === b.lane) return false
  return a.lane < b.lane ? a.turn <= 0 && b.turn >= 0 : a.turn >= 0 && b.turn <= 0
}

export function startRoad(
  c: Driver,
  x: number,
  z: number,
  dir: number,
  lane: number,
  random: () => number,
  length = 4.4
) {
  c.dir = dir
  c.lane = lane
  c.avoid = 0
  c.junction.x = dx[dir] ? clamp(Math.floor(x / 100) * 100, -400, 300) + (dir === 1 ? 100 : 0) : grid(x)
  c.junction.z = dz[dir] ? clamp(Math.floor(z / 100) * 100, -400, 300) + (dir === 2 ? 100 : 0) : grid(z)
  c.distance = clamp((x - c.junction.x) * dx[dir] + (z - c.junction.z) * dz[dir], -87, -stopDistance(length))
  decide(c, random)
  position(c)
}

// Turn into the lane beside the tram line directly. Changing the approach
// lane a block early would cut through other traffic exiting that junction.
const exitLane = (c: Driver) => (c.junction.z === 100 && next(c) % 2 ? 5.6 : c.lane)

export function turnExit(c: Driver) {
  const dir = next(c)
  const lane = exitLane(c)
  return {
    x: c.junction.x + dx[dir] * 13 - dz[dir] * lane,
    z: c.junction.z + dz[dir] * 13 + dx[dir] * lane,
    horizontal: dir % 2 === 1,
  }
}

function position(c: Driver) {
  const i = c.dir
  const l = c.lane + c.avoid
  if (c.distance < -10 || !c.turn) {
    c.x = c.junction.x + dx[i] * c.distance - dz[i] * l
    c.z = c.junction.z + dz[i] * c.distance + dx[i] * l
    c.yaw = (-i * Math.PI) / 2
    return
  }
  // Join offset lanes with a tangent-continuous quadratic across the junction.
  const t = (c.distance + 10) / 20
  const r = 10 - exitLane(c) * c.turn,
    side = 10 - l * c.turn
  const a = -10 + r * t * (2 - t),
    b = l + side * t * t * c.turn
  c.x = c.junction.x + dx[i] * a - dz[i] * b
  c.z = c.junction.z + dz[i] * a + dx[i] * b
  c.yaw = (-i * Math.PI) / 2 - c.turn * Math.atan2(t * side, (1 - t) * r)
}

export function advanceRoad(c: Driver, meters: number, random: () => number) {
  if (c.distance >= -10 && c.turn) {
    const t = (c.distance + 10) / 20
    meters *= 10 / Math.hypot((10 - c.lane * c.turn) * t, (10 - exitLane(c) * c.turn) * (1 - t))
  }
  c.distance += meters
  if (c.distance >= 10) {
    c.lane = exitLane(c)
    c.dir = next(c)
    c.junction.x += dx[c.dir] * 100
    c.junction.z += dz[c.dir] * 100
    c.distance -= 100
    decide(c, random)
  }
  position(c)
}

export const lightPhase = (time: number, x: number, z: number) => (time + (x + z) * 0.03 + 100) % 20

// Hold the nose of a lorry behind the same crossing as a compact car.
export const stopDistance = (length: number) => 13 + Math.max(0, length * 0.5 - 2.2)
export const approachSpeed = (c: Driver, length: number) =>
  Math.sqrt(11 * Math.max(0, -c.distance - stopDistance(length)))

export function trafficSpeed(c: Driver, time: number, cruise: number, length = 4.4) {
  const phase = lightPhase(time, c.junction.x, c.junction.z)
  const red = c.dir % 2 ? phase < 10 || phase >= 19 : phase >= 9
  if (red && c.distance < 1 - stopDistance(length)) return Math.min(cruise, approachSpeed(c, length))
  return c.turn && c.distance > -21 ? (c.turn < 0 ? 8 : 5) : cruise
}

export function directRoad(from: Point, target: Point, limit: number) {
  const x = grid(from.x),
    z = grid(from.z)
  return (
    (Math.abs(from.x - x) <= limit && Math.abs(target.x - x) <= limit) ||
    (Math.abs(from.z - z) <= limit && Math.abs(target.z - z) <= limit)
  )
}

// Pick a visible intersection before cutting across a block. Pursuers may use either
// side of a road, but never take a diagonal shortcut through the buildings.
export function pursuitTarget(from: Point, target: Point, limit: number): Point {
  const x = grid(from.x),
    z = grid(from.z)
  const tx = grid(target.x),
    tz = grid(target.z)
  const vertical = Math.abs(from.x - x) <= limit
  const horizontal = Math.abs(from.z - z) <= limit
  if (directRoad(from, target, limit)) return target
  if (tx === x && tz === z) {
    if (Math.abs(target.x - tx) < Math.abs(target.z - tz)) return { x: tx, z: target.z }
    return { x: target.x, z: tz }
  }
  if (vertical && horizontal) {
    const alongX = Math.abs(tx - x) > Math.abs(tz - z)
    return alongX ? { x: tx, z } : { x, z: tz }
  }
  if (vertical) return { x, z: tz }
  return { x: tx, z }
}
