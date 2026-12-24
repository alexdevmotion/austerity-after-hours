import { atSea, resortParking, resortTrack, resortRoadHalf, resortPaved } from './litoral.ts'
import { inPass } from './carpati.ts'
import { mountainParking } from './carpati/motoring.ts'
import { inBorgo } from './borgo.ts'
import { borgoParking } from './borgo/parking.ts'
import { nearestRoad } from './borgo/terrain.ts'
import { lawn } from './outer-gardens.ts'
import type { Point, Pose } from './world.ts'
import {
  capitalParking,
  capitalPaving,
  capitalTrack,
  capitalWidth,
  frontage,
  inCapital,
  sector,
  sectorPoint,
} from './outer-capital.ts'
export { sector, sectorPoint } from './outer-capital.ts'

/** One stationing for the road markings, map, traffic and circuit.
 * Start on the airport approach, heading west. Lane offset is positive
 * to the driver's right and the four turns are tangent to the straights. */
export const corner = 440
export const beltway = 632
export const serviceRoad = 704
export const junctions = [-400, -200, 0, 200, 400] as const
export const bridgeOffset = 200
const bend = beltway - corner
const halfPi = Math.PI / 2
const quarter = 2 * corner + bend * halfPi
export const orbitalLength = quarter * 4
const origin = corner - bridgeOffset
const wrap = (m: number) => m - orbitalLength * Math.floor(m / orbitalLength)

export function orbitalRoad(metres: number, lane = 0): Pose {
  const t = wrap(metres + origin)
  const side = Math.floor(t / quarter)
  const along = t - side * quarter
  const turn = Math.max(0, (along - 2 * corner) / bend)
  const u = turn ? -corner - (bend + lane) * Math.sin(turn) : corner - along
  const d = corner + (bend + lane) * Math.cos(turn)
  const yaw = (side + 1) * halfPi + turn
  return { ...sectorPoint(side, u, d), yaw: yaw > Math.PI ? yaw - Math.PI * 2 : yaw }
}

export const outerStops = ['Aeroportul Băneasa', 'Uzinele Roșii', 'Portul Liber', 'Luna Park'].map((name, i) => ({
  ...orbitalRoad(i * quarter),
  name,
}))
export const fightPlaza: Point = { x: 664, z: 132 }
export const heistSpot: Point = { x: -644, z: -150 }
export const portGallery: Point = { x: -126, z: 664 }

// The audience enters from the west. The first bench leaves the central
// aisle free, with the reserved place looking across the full width of the ring.
export const circus = {
  tent: { x: 669.25, z: -78, radius: 24.5 },
  entry: { x: 645.11, z: -78, yaw: -halfPi },
  seat: { x: 654.8, z: -71.4, yaw: Math.atan2(-12.2, 6.6) },
  seatHeight: 0.52,
  camera: { x: 651.46, y: 1.425, z: -71.74 },
  target: { x: 667, y: 5.12, z: -78 },
  duration: 24,
} as const

/** Position shared by the approaching plane and its engine sound. */
export function eveningFlight(time: number) {
  const x = 1200 - ((time * 51 + 943) % 2400)
  const climb = Math.max(0, 0.34 - x * 0.0024)
  return { x, y: 14 + 33 * climb * climb + Math.max(0, x - 185) * 0.12, z: -704 - 12 * climb * climb, climb }
}
const samples = 4 * Math.ceil(quarter / 5)
export const orbitalRoute = Array.from({ length: samples + 1 }, (_, i) =>
  orbitalRoad((i / samples) * orbitalLength)
)

/** Distance travelled to the foot of the perpendicular on the road.
 * Match the nearer half of a bend even if the point is off the pavement. */
export function orbitalProgress(p: Point) {
  const i = sector(p.x, p.z)
  const u = frontage(i, p)
  const d = Math.max(Math.abs(p.x), Math.abs(p.z))
  const a = Math.abs(u)
  const t = a <= corner ? a : corner + bend * Math.atan2(a - corner, d - corner)
  return wrap(i * quarter + bridgeOffset - Math.sign(u) * t)
}

/** The straight edges of the original city give way to a rounded
 * waterfront at the bends. Both rings are concentric on these arcs. */
export function orbitalRadius(x: number, z: number) {
  const a = Math.abs(x),
    b = Math.abs(z)
  if (a <= corner || b <= corner) return Math.max(a, b)
  const dx = a - corner,
    dz = b - corner
  return corner + Math.sqrt(dx * dx + dz * dz)
}

/** Past the last avenue on both sides, only the Borgo highway goes on. */
const onBorgo = (x: number, z: number) => x > 404 && z < -404 && Math.max(x, -z) > 796

/** Lateral distance to the nearest centreline in the new districts.
 * Service roads cross at 0, 200 and 400. Only the 200 m roads lead
 * through the reed beds onto the island. */
export function outerTrack(x: number, z: number) {
  if (onBorgo(x, z)) return Math.min(capitalTrack(x, z), nearestRoad(x, z).distance)
  const a = Math.abs(x),
    b = Math.abs(z)
  const r = Math.max(a, b),
    u = Math.min(a, b)
  const d = orbitalRadius(a, b)
  const link = Math.abs(u - bridgeOffset)
  return Math.min(
    resortTrack(x, z),
    capitalTrack(x, z),
    Math.abs(d - beltway),
    Math.abs(d - serviceRoad),
    Math.max(link, r - serviceRoad, 400 - r),
    Math.max(Math.min(u, Math.abs(u - 400)), beltway - r, r - serviceRoad)
  )
}

/** Signed metres to the edge of the road bed. Also used for vegetation
 * setbacks, grit under the wheels, and collision clearances. */
export function roadEdge(x: number, z: number) {
  if (onBorgo(x, z)) return Math.min(capitalTrack(x, z) - capitalWidth, nearestRoad(x, z).edge)
  const a = Math.abs(x),
    b = Math.abs(z)
  const r = Math.max(a, b),
    u = Math.min(a, b)
  const d = orbitalRadius(a, b)
  const link = Math.abs(u - bridgeOffset)
  return Math.min(
    resortTrack(x, z) - resortRoadHalf,
    capitalTrack(x, z) - capitalWidth,
    Math.abs(d - beltway) - 8,
    Math.abs(d - serviceRoad) - 5,
    Math.max(link - 8, r - beltway, 400 - r),
    Math.max(Math.min(link, u, Math.abs(u - 400)) - 5, beltway - r, r - serviceRoad)
  )
}

/** A clear band of hardstanding on each straight, including Luna Park
 * square, the freight quays, and the longer, striped airport runway. */
export function apron(x: number, z: number) {
  const a = Math.abs(x),
    b = Math.abs(z)
  const d = Math.max(a, b),
    u = Math.min(a, b)
  return (
    (u < 419 && d > 556 && d < (z < -corner ? 724 : z > corner ? 740 : 713)) ||
    resortPaved(x, z) ||
    (capitalPaving(x, z) && !lawn(x, z))
  )
}

export function outerParking(origin: Point): Pose[] {
  if (inPass(origin)) return mountainParking(origin)
  if (inBorgo(origin)) return borgoParking(origin)
  if (atSea(origin) || (origin.x > 408 && origin.z > 408 && resortTrack(origin.x, origin.z) < 18))
    return resortParking(origin)
  if (inCapital(origin)) return capitalParking(origin)
  const { x, z } = origin
  const side = sector(x, z)
  const u = frontage(side, origin)
  const d = Math.max(Math.abs(x), Math.abs(z))
  const m = orbitalProgress(origin)
  const choices: Pose[] = []
  for (const shift of [0, 4, -4, 8, -8, 14, -14, 21, -21]) {
    for (const sign of [-1, 1]) {
      for (const lane of [2.35, 5.65, serviceRoad - beltway + 2.7 * sign]) {
        const p = orbitalRoad(m + shift, lane > 10 ? lane : sign * lane)
        if (sign < 0) p.yaw += Math.PI
        choices.push(p)
      }
      for (const junction of junctions) {
        if (Math.abs(u - junction) > 85) continue
        const reach = Math.min(serviceRoad, Math.max(Math.abs(junction) === bridgeOffset ? 408 : beltway, d))
        const position = sectorPoint(side, junction + sign * 2.65, reach + shift)
        if (roadEdge(position.x, position.z) > -1.5) continue
        choices.push({ ...position, yaw: side * halfPi + (sign < 0 ? Math.PI : 0) })
      }
    }
  }
  const sq = (p: Point) => (p.x - x) ** 2 + (p.z - z) ** 2
  return choices.sort((a, b) => sq(a) - sq(b))
}
