import { terraces } from './carpati/terrain.ts'
import { borgo } from './borgo.ts'
import { atSea, coast, resortX, resortZ } from './litoral.ts'
import type { Point, Pose } from './world.ts'

const quarterTurn = Math.PI / 2

// Each plot starts at the edge facing the street. Measure its depth
// into the building with local(origin, right, -depth).
export const lots = {
  pass: terraces.gate,
  resort: coast.arrival,
  factory: { x: -650, z: 293, yaw: quarterTurn },
  alimentara: { x: 618, z: 17, yaw: quarterTurn },
  promenade: { x: 969, z: -90, yaw: quarterTurn },
  village: { x: 302, z: 998, yaw: Math.PI },
  // Legends' grounds. These are centres of the site, not a frontage.
  stadium: { x: 1112, z: 300, yaw: quarterTurn },
  gymnasium: { x: 1096, z: -300, yaw: quarterTurn },
  borgo: { ...borgo.inn },
} as const

/** The central entrance is on the north side. The clerk and customer
 * face each other across the first counter to the shopper’s right. */
export const unireaFloor = {
  entry: { x: 0, z: 1050, yaw: Math.PI },
  clothes: { x: -9, z: 1063, yaw: Math.PI },
  clerk: { x: -9, z: 1066.7, yaw: 0 },
  fitting: { x: -15, z: 1066, yaw: Math.PI },
} as const

/** Local coordinates face the city, with u along the frontage and d
 * measured outwards. Sectors are north, west, south and east in order. */
export function sectorPoint(side: number, u: number, d: number): Point {
  switch (side) {
    case 0:
      return { x: u, z: -d }
    case 1:
      return { x: -d, z: -u }
    case 2:
      return { x: -u, z: d }
    default:
      return { x: d, z: u }
  }
}

export function sector(x: number, z: number) {
  return Math.abs(x) > Math.abs(z) ? (x < 0 ? 1 : 3) : z < 0 ? 0 : 2
}

export function frontage(side: number, p: Point) {
  return side === 0 ? p.x : side === 1 ? -p.z : side === 2 ? -p.x : p.z
}

function stop(name: string, side: number, u: number, d = 984) {
  const yaw = side === 3 ? -quarterTurn : side * quarterTurn
  const parking = { ...sectorPoint(side, u - 11, d + 4.16), yaw: yaw + quarterTurn }
  return { name, ...sectorPoint(side, u, d + 11.5), yaw, parking }
}

export const landmarks = {
  press: stop('Casa Scînteii', 0, 0),
  arch: stop('Arcul de Triumf', 0, -11.5, 832),
  committee: stop('Piața Palatului', 1, 0),
  concert: stop('Sala Palatului', 1, 292),
  hotel: stop('Hotel Intercontinental', 3, -104),
  theatre: stop('Teatrul Național', 3, 82),
  unirea: stop('Magazinul Unirea', 2, 0),
  village: stop('Satul Nou', 2, -302),
}

export const bonusSights = {
  pavilion: stop('Pavilionul EREN', 0, -300),
  athenaeum: stop('Ateneul Român', 1, -296),
  market: stop('Șantierul Timpuri Noi', 2, 302),
} as const

export const capitalAvenues = [832, 984, 1192] as const
export const capitalLanes = [-400, -200, 0, 200, 400] as const
export const capitalWidth = 6.5
export const capitalEntry = 704
export const capitalName = ['Piața Scînteii', 'Piața Palatului', 'Centrul Civic', 'Piața Universității'] as const
export function inCapital(p: Point) {
  return (
    atSea(p) ||
    (Math.max(Math.abs(p.x), Math.abs(p.z)) > 736 &&
      (Math.min(Math.abs(p.x), Math.abs(p.z)) < 478 ||
        (p.x > 0 && p.z > 0 && Math.abs(Math.max(p.x, p.z) - 984) < 17)))
  )
}

type Straight = { u: number; d: number; du: number; dd: number; yaw: number; length: number; at: number }
export type CapitalLoop = {
  readonly side: number
  readonly length: number
  readonly pieces: readonly Straight[]
}

const radius = 12.5
export { radius as capitalTurnRadius }
const curveLength = radius * quarterTurn
const wrap = (m: number, n: number) => m - n * Math.floor(m / n)

/** City blocks use a small tangent quarter-circle inside each junction.
 * Line and arc stations are measured on the centreline, even for an
 * actor displaced across the street. No resampling at an intersection. */
function block(side: number, left: number, right: number, near: number, far: number): CapitalLoop {
  const pieces: Straight[] = []
  let at = 0
  const push = (u: number, d: number, du: number, dd: number, length: number) => {
    const yaw = Math.atan2(-du, dd)
    pieces.push({ u, d, du, dd, length, yaw, at })
    at += length + curveLength
  }
  push(right - radius, far, -1, 0, right - left - 2 * radius)
  push(left, far - radius, 0, -1, far - near - 2 * radius)
  push(left + radius, near, 1, 0, right - left - 2 * radius)
  push(right, near + radius, 0, 1, far - near - 2 * radius)
  return { side, length: at, pieces }
}

export const capitalLoops = Array.from({ length: 4 }, (_, i) => [
  block(i, -200, 200, 704, 832),
  block(i, -400, -200, 832, 984),
  block(i, -200, 0, 832, 984),
  block(i, 0, 200, 832, 984),
  block(i, 200, 400, 832, 984),
  block(i, -400, -200, 984, 1192),
  block(i, -200, 200, 984, 1192),
  block(i, 200, 400, 984, 1192),
])

// These blocks are all expressed in the east-facing local frame. Both
// axes extend past the old city limits, including blocks south of x=z.
export const resortLoops = resortX
  .slice(1)
  .flatMap((east, i) => resortZ.slice(1).map((south, j) => block(3, resortZ[j], south, resortX[i], east)))
export function trafficLoops(p: Point) {
  return atSea(p) ? resortLoops : capitalLoops[sector(p.x, p.z)]
}

export function capitalRoad(loop: CapitalLoop, metres: number, lane = 0): Pose {
  const station = wrap(metres, loop.length)
  let segment = loop.pieces[0]
  for (let i = 1; i < 4; i++) if (station >= loop.pieces[i].at) segment = loop.pieces[i]
  const delta = station - segment.at
  const m = Math.min(segment.length, delta)
  const turn = Math.max(0, (delta - segment.length) / radius)
  const yaw = segment.yaw + turn
  const extra = turn ? radius : 0
  const u = segment.u + segment.du * m - segment.dd * extra + Math.cos(yaw) * (lane + extra)
  const d = segment.d + segment.dd * m + segment.du * extra + Math.sin(yaw) * (lane + extra)
  return {
    ...sectorPoint(loop.side, u, d),
    yaw: wrap(yaw + loop.side * quarterTurn + Math.PI, Math.PI * 2) - Math.PI,
  }
}

// Project onto either the straight section or its following corner in
// the local tangent/normal frame. The latter is a 90° arc.
function project(loop: CapitalLoop, p: Point, score: boolean) {
  const u = frontage(loop.side, p),
    d = loop.side === 3 ? p.x : loop.side === 2 ? p.z : loop.side === 1 ? -p.x : -p.z
  let best = Infinity,
    at = 0
  for (const s of loop.pieces) {
    const x = u - s.u,
      y = d - s.d
    const along = s.du * x + s.dd * y
    const normal = s.dd * x - s.du * y
    const m = Math.max(0, Math.min(s.length, along))
    const error = (along - m) ** 2 + normal ** 2
    if (error < best) {
      best = error
      at = s.at + m
    }
    const a = along - s.length,
      b = normal + radius
    if (a <= 0 || b <= 0) continue
    const curve = (Math.sqrt(a * a + b * b) - radius) ** 2
    if (curve < best) {
      best = curve
      at = s.at + s.length + radius * Math.atan2(a, b)
    }
  }
  return score ? best : at
}
export function capitalProgress(loop: CapitalLoop, p: Point) {
  return project(loop, p, false)
}
export function capitalLoop(p: Point, alternative = 0) {
  const loops = trafficLoops(p)
  let i = 0,
    j = 0,
    best = Infinity,
    next = Infinity
  for (let k = 0; k < loops.length; k++) {
    const s = project(loops[k], p, true)
    if (s < best) {
      j = i
      next = best
      i = k
      best = s
    } else if (s < next) {
      j = k
      next = s
    }
  }
  return loops[alternative ? j : i]
}

export function capitalParking(p: Point) {
  const poses: Pose[] = []
  for (const k of [0, 1]) {
    const loop = capitalLoop(p, k),
      m = capitalProgress(loop, p)
    for (const delta of [0, 5, -5, 10, -10, 17, -17, 25, -25, 33, -33])
      for (const dir of [-1, 1]) {
        const pose = capitalRoad(loop, m + delta, dir * 3.4)
        if (dir < 0) pose.yaw += Math.PI
        poses.push(pose)
      }
  }
  const sq = (a: Point) => (p.x - a.x) ** 2 + (p.z - a.z) ** 2
  return poses.sort((a, b) => sq(a) - sq(b))
}

/** Minimum distance from a centreline. The middle drive ends at each
 * square. Only the north approach crosses the airfield on its centreline. */
export function capitalTrack(x: number, z: number) {
  const d = Math.max(Math.abs(x), Math.abs(z))
  const u = Math.min(Math.abs(x), Math.abs(z))
  if (d < 666 || u > 448) return Infinity
  const across = Math.max(u - 400, Math.min(Math.abs(d - 832), Math.abs(d - 984), Math.abs(d - 1192)))
  const along = Math.min(
    Math.max(Math.abs(u - 200), capitalEntry - d, d - 1192),
    Math.max(Math.abs(u - 400), 832 - d, d - 1192),
    Math.max(u, (z < -666 ? capitalEntry : 832) - d, d - 984)
  )
  return Math.min(across, along)
}

export function capitalPaving(x: number, z: number) {
  const d = Math.max(Math.abs(x), Math.abs(z))
  const u = Math.min(Math.abs(x), Math.abs(z))
  if (d < 810 || d > 1214 || u > 421) return false
  // Leave the farm, kitchen gardens and pasture unpaved.
  return !(z > 994 && z < 1182 && x > 210 && x < 390)
}

export const capitalStreets = Array.from({ length: 4 }, (_, side) => {
  const roads: { from: Point; to: Point }[] = []
  for (const d of capitalAvenues) roads.push({ from: sectorPoint(side, -400, d), to: sectorPoint(side, 400, d) })
  for (const u of capitalLanes) {
    const start = Math.abs(u) === 200 || (!u && !side) ? capitalEntry : 832
    roads.push({ from: sectorPoint(side, u, start), to: sectorPoint(side, u, u === 0 ? 984 : 1192) })
  }
  return roads
}).flat()

export { block as capitalBlock }
