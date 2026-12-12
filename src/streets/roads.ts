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
function decide(c: Driver, random: () => number) {
  const valid = (dir: number) =>
    Math.abs(c.junction.x + dx[dir] * 100) <= 400 && Math.abs(c.junction.z + dz[dir] * 100) <= 400
  const side = c.lane === 2 ? -1 : 1
  const preferred = (c.dir + side + 4) % 4
  if (valid(c.dir)) {
    c.turn = valid(preferred) && random() < 0.34 ? side : 0
  } else {
    c.turn = valid(preferred) ? side : -side
  }
  // The central tracks on Bd. Unirii are reserved for the tram.
  if (c.junction.z === 100 && (next(c) % 2 || c.dir % 2)) c.lane = 5.6
}

export function startRoad(c: Driver, x: number, z: number, dir: number, lane: number, random: () => number) {
  c.dir = dir
  c.lane = lane
  c.avoid = 0
  c.junction.x = dx[dir] ? clamp(Math.floor(x / 100) * 100, -400, 300) + (dir === 1 ? 100 : 0) : grid(x)
  c.junction.z = dz[dir] ? clamp(Math.floor(z / 100) * 100, -400, 300) + (dir === 2 ? 100 : 0) : grid(z)
  c.distance = clamp((x - c.junction.x) * dx[dir] + (z - c.junction.z) * dz[dir], -87, -13)
  decide(c, random)
  position(c)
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
  const r = 10 - l * c.turn
  const a = -10 + r * t * (2 - t),
    b = l + r * t * t * c.turn
  c.x = c.junction.x + dx[i] * a - dz[i] * b
  c.z = c.junction.z + dz[i] * a + dx[i] * b
  c.yaw = (-i * Math.PI) / 2 - c.turn * Math.atan2(t, 1 - t)
}

export function advanceRoad(c: Driver, meters: number, random: () => number) {
  if (c.distance >= -10 && c.turn) {
    const t = (c.distance + 10) / 20
    meters *= 10 / ((10 - c.lane * c.turn) * Math.hypot(t, 1 - t))
  }
  c.distance += meters
  if (c.distance >= 10) {
    c.dir = next(c)
    c.junction.x += dx[c.dir] * 100
    c.junction.z += dz[c.dir] * 100
    c.distance -= 100
    const old = c.lane
    decide(c, random)
    c.avoid += old - c.lane
  }
  position(c)
}

export const lightPhase = (time: number, x: number, z: number) => (time + (x + z) * 0.03 + 100) % 20

export function trafficSpeed(c: Driver, time: number, cruise: number) {
  const phase = lightPhase(time, c.junction.x, c.junction.z)
  const red = c.dir % 2 ? phase < 10 || phase >= 19 : phase >= 9
  if (red && c.distance < -12) return Math.min(cruise, Math.sqrt(11 * Math.max(0, -c.distance - 13)))
  return c.turn && c.distance > -21 ? (c.turn < 0 ? 8 : 5) : cruise
}

// Separating axes for the two chassis. A long tram must not act like a 14m-wide disk.
export function collisionOffset(car: Pose, obstacle: Pose, width: number, length: number) {
  const x = car.x - obstacle.x,
    z = car.z - obstacle.z
  if (x * x + z * z > (length / 2 + 4) ** 2) return null
  const s = Math.abs(Math.sin(car.yaw - obstacle.yaw)),
    c = Math.abs(Math.cos(car.yaw - obstacle.yaw))
  const a = Math.sin(car.yaw),
    b = Math.cos(car.yaw)
  const u = Math.sin(obstacle.yaw),
    v = Math.cos(obstacle.yaw)
  const axes = [
    [b, -a, 0.86 + (width * c + length * s) / 2],
    [a, b, 2.19 + (length * c + width * s) / 2],
    [v, -u, width / 2 + 0.86 * c + 2.19 * s],
    [u, v, length / 2 + 2.19 * c + 0.86 * s],
  ]
  let smallest = Infinity,
    push = { x: 0, z: 0 }
  for (const [nx, nz, extent] of axes) {
    const sign = x * nx + z * nz
    const depth = extent - Math.abs(sign)
    if (depth <= 0) return null
    if (depth < smallest) {
      smallest = depth
      const amount = (sign >= 0 ? 1 : -1) * (depth + 0.015)
      push = { x: amount * nx, z: amount * nz }
    }
  }
  return push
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
  if ((vertical && Math.abs(target.x - x) <= limit) || (horizontal && Math.abs(target.z - z) <= limit))
    return target
  if (vertical && horizontal) {
    const alongX = Math.abs(tx - x) > Math.abs(tz - z)
    return alongX ? { x: tx, z } : { x, z: tz }
  }
  if (vertical) return { x, z: tz }
  return { x: tx, z }
}
