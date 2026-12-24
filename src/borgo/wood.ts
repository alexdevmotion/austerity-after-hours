import { borgo } from '../borgo.ts'
import { noise } from '../carpati/terrain/noise.ts'
import { smooth } from '../carpati/terrain/shore.ts'
import {
  borgoCoast,
  castleLine,
  borgoLine,
  lakeDepth,
  nearestRoad,
  stream,
  strait,
  yardDistance,
  yards,
} from './terrain.ts'

/** Open ground, as east, north and two radii. They keep the inn's view of
 * the lake, the pasture below the castle and the far side of each hairpin. */
const glades = [
  [906, 688, 62, 56],
  [1072, 860, 58, 34],
  [1060, 968, 62, 24],
  [734, 1096, 30, 24],
  [812, 1000, 17, 26],
  [838, 812, 30, 24],
  [872, 1006, 16, 22],
  [644, 962, 30, 16],
  // The viaduct shows both faces.
  [936, 884, 22, 32],
  [974, 942, 15, 19],
] as const

/** Share of the sky hidden by the trees, from pasture at 0 to beech wood. */
export function canopy(x: number, z: number) {
  const coast = borgoCoast(x, z)
  if (coast > -3) return 0
  let open = 1 - smooth(3, 13, -coast)
  const pond = lakeDepth(x, z)
  if (pond > -22) open = Math.max(open, 1 - smooth(4, 22, -pond))
  if (z > -strait.end - 18 && Math.abs(x - 984) < 40) open = 1
  open = Math.max(
    open,
    1 - smooth(14, 24, yardDistance(x, z, yards.castle)),
    1 - smooth(7, 15, yardDistance(x, z, yards.gate)),
    1 - smooth(5, 16, yardDistance(x, z, yards.inn))
  )
  const ragged = 0.22 * noise(x * 0.06, z * 0.06)
  for (const [e, n, u, v] of glades) {
    const d = Math.hypot((x - e) / u, (-z - n) / v)
    if (d < 1.35) open = Math.max(open, 1 - smooth(0.78, 1.06, d + ragged))
  }
  const brook = stream.nearest(x, z).distance
  if (brook < 9) open = Math.max(open, 0.8 * (1 - smooth(3, 9, brook)))
  return 1 - open
}

/** Eyes that must find the castle over the trees, as x, altitude and z: the
 * long straight from the west, the spur, the belvedere, the bends below and
 * the inn's yard. */
const vistas = [
  [488, 2.6, -982],
  [588, 2.6, -982],
  [857, 46, -1014],
  [866, 41, -984],
  [782, 38, -1129],
  [990, 10, -722],
  [996, 9, -640],
] as const

/** Highest altitude a crown may reach before it hides the castle walls. */
export function skyline(x: number, z: number) {
  const { castle } = borgo
  let top = Infinity
  for (const [ex, ey, ez] of vistas) {
    const u = castle.x - ex,
      v = castle.z - ez,
      d = Math.hypot(u, v)
    const along = ((x - ex) * u + (z - ez) * v) / d
    if (along < 3 || along > d - 30) continue
    const aside = Math.abs((x - ex) * v - (z - ez) * u) / d,
      wide = 2.6 + (34 * along) / d
    if (aside < wide) top = Math.min(top, ey + ((castle.y + 9 - ey) * along) / d)
  }
  return top
}

/** Metres a trunk stands clear of the edge of the carriageway. The inside
 * of a bend is cut back, so a driver sees across the corner. */
export function clearance(x: number, z: number) {
  const p = nearestRoad(x, z)
  const line = p.drive ? castleLine : borgoLine
  const a = line.at(p.s - 14).yaw,
    b = line.at(p.s + 14).yaw
  const turn = Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 28
  // Left bends turn towards negative offsets.
  const inside = Math.max(0, -turn * Math.sign(p.right)) * 260
  return p.edge - (p.drive ? 2.6 : 3.7) - Math.min(7, inside)
}
