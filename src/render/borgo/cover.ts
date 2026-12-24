import { noise } from '../../carpati/terrain/noise.ts'
import { smooth } from '../../carpati/terrain/shore.ts'
import { borgoCoast, lakeDepth, nearestRoad, stream, yardDistance, yards } from '../../borgo/terrain.ts'
import { canopy } from '../../borgo/wood.ts'

/** What lies on the ground, for both the terrain and the verge of the road:
 * the share of forest floor, damp, bare stone, and the light that is left. */
export function coverAt(x: number, z: number, out: Float32Array | number[], i: number) {
  const wood = canopy(x, z)
  const p = nearestRoad(x, z)
  const coast = borgoCoast(x, z)
  const brook = stream.nearest(x, z).distance
  const pond = x < 960 && z > -950 ? lakeDepth(x, z) : -90
  const castle = yardDistance(x, z, yards.castle)
  const yard = Math.min(castle, yardDistance(x, z, yards.gate), yardDistance(x, z, yards.inn))
  let stony = 0.72 * (1 - smooth(0.3, 2, p.edge))
  stony = Math.max(stony, 1 - smooth(1.5, 4.5, brook), 1.1 * (1 - smooth(-2, 3, yard)))
  stony = Math.max(stony, 0.95 * (1 - smooth(1, 7, -coast)), 0.8 * (1 - smooth(0, 5, -pond)))
  // Scree under the castle cliffs.
  if (castle > 14 && castle < 52 && x + z * 0.4 > 640)
    stony = Math.max(stony, 0.8 * (1 - smooth(26, 50, castle)) * (0.6 + 0.4 * noise(x * 0.11, z * 0.11)))
  // Grass holds the verge that the road men still scythe twice a year.
  out[i] = wood * smooth(2.4, 7.6, p.edge + 1.3 * noise(x * 0.13, z * 0.13))
  out[i + 1] = Math.min(
    1,
    0.22 * wood + (1 - smooth(2, 13, brook)) + 0.8 * (1 - smooth(0, 14, -pond)) + 0.18 * noise(x * 0.03, z * 0.03)
  )
  out[i + 2] = stony
  out[i + 3] = 1 - 0.34 * wood * smooth(3, 10, p.edge)
}
