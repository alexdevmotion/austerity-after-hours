import type { Plant, Species } from '../render/flora/index.ts'
import { hash, noise } from '../carpati/terrain/noise.ts'
import { smooth } from '../carpati/terrain/shore.ts'
import type { Box } from '../world.ts'
import { sites } from './sites.ts'
import {
  borgoElevation,
  borgoLine,
  bridge,
  lakeDepth,
  nearestRoad,
  stream,
  yardDistance,
  yards,
} from './terrain.ts'
import { canopy, clearance, skyline } from './wood.ts'

const chance = (i: number, j: number, k: number) => 0.5 + 0.5 * hash(i * 7 + k * 131, j * 13 - k * 57)

/** Straights where the road runs between two rows of old beeches. */
export const avenues = [
  { from: 300, to: 352 },
  { from: 1476, to: 1562 },
] as const
const inAvenue = (s: number, margin = 6) => avenues.some((a) => s > a.from - margin && s < a.to + margin)

function slope(x: number, z: number) {
  const u = borgoElevation(x + 2.5, z) - borgoElevation(x - 2.5, z),
    v = borgoElevation(x, z + 2.5) - borgoElevation(x, z - 2.5)
  return Math.hypot(u, v) / 5
}

function pick(r: number, y: number, wet: boolean, stand: number): Species {
  // Conifers take over with height and in old plantations on the shoulders.
  const dark = 0.14 + 0.36 * smooth(24, 78, y) + 0.34 * smooth(0.18, 0.5, stand)
  if (r < dark) return r < dark * 0.72 ? 'spruce' : 'fir'
  const t = (r - dark) / (1 - dark)
  if (wet) return t < 0.55 ? 'birch' : t < 0.75 ? 'maple' : 'beech'
  return t < 0.58 ? 'beech' : t < 0.74 ? 'maple' : t < 0.88 ? 'oak' : 'birch'
}

const open = (x: number, z: number, reach: number) =>
  sites.every((s) => (s.x - x) ** 2 + (s.z - z) ** 2 > (s.r + reach) ** 2)

function plant(species: Species, x: number, z: number, height: number, r: number): Plant {
  const turn = Math.max(0.05, Math.min(1, 0.55 + 0.42 * noise(x * 0.021, z * 0.021) + 0.36 * (r - 0.5)))
  return { species, x, z, y: borgoElevation(x, z) - 0.12, height, yaw: r * 6.283, turn }
}

const cell = 4.85,
  across = Math.ceil(740 / cell)
/** Trees within a car's reach of a road or yard, or all the others. */
function trees(near: boolean): Plant[] {
  const list: Plant[] = []
  for (let j = 0; j < across; j++)
    for (let i = 0; i < across; i++) {
      const x = 522 + (i + 0.12 + 0.76 * chance(i, j, 1)) * cell,
        z = -522 - (j + 0.12 + 0.76 * chance(i, j, 2)) * cell
      if (x - z < 1366) continue
      const r = chance(i, j, 3)
      if (r > 0.88) continue
      const p = nearestRoad(x, z)
      const reached = p.edge < 27 || yardDistance(x, z, yards.inn) < 30 || yardDistance(x, z, yards.gate) < 30
      if (reached !== near) continue
      const wall = 1 - smooth(30, 62, p.edge)
      if (r > 0.33 + 0.55 * wall || r > canopy(x, z) * (0.33 + 0.55 * wall)) continue
      const room = clearance(x, z)
      if (room < 0 || !open(x, z, 1.2)) continue
      if (!p.drive && inAvenue(p.s) && p.distance < 15) continue
      if (!p.drive && Math.abs(p.s - bridge.s) < bridge.half + 6 && p.distance < 12) continue
      const brook = stream.nearest(x, z).distance
      if (brook < 5.5 || slope(x, z) > 1.25) continue
      const y = borgoElevation(x, z)
      const wet = lakeDepth(x, z) > -30 || brook < 16
      const species = pick(chance(i, j, 4), y, wet, noise(x * 0.012, z * 0.012 + 40))
      const size = chance(i, j, 5)
      // The front row is younger, and leans over the verge.
      const front = 1 - smooth(1.5, 11, room)
      const height = Math.min(
        (species === 'spruce' || species === 'fir' ? 12 + 13 * size : 10.5 + 9.5 * size) *
          (1 - 0.34 * front) *
          (1 + 0.24 * (1 - wall)),
        skyline(x, z) - y - 0.3 - 2 * size
      )
      if (height < 4) continue
      list.push(plant(species, x, z, height, chance(i, j, 6)))
    }
  return list
}

/** Shrubs crowd the light at the edge of the wood and under it. */
function shrubs(): Plant[] {
  const list: Plant[] = []
  const bush = 2.9,
    n = Math.ceil(740 / bush)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const r = chance(i, j, 11)
      if (r > 0.68) continue
      const x = 522 + (i + 0.5 + 0.8 * (chance(i, j, 12) - 0.5)) * bush,
        z = -522 - (j + 0.5 + 0.8 * (chance(i, j, 13) - 0.5)) * bush
      if (x - z < 1366) continue
      const p = nearestRoad(x, z)
      if (p.edge > 22 || p.edge < 2) continue
      const room = clearance(x, z) + 1.2
      if (room < 0 || !open(x, z, 0.4)) continue
      if (stream.nearest(x, z).distance < 4) continue
      const wood = canopy(x, z)
      const hem = Math.max(1 - smooth(4, 14, room), 4 * wood * (1 - wood))
      if (wood < 0.1 || r > 0.68 * hem) continue
      if (!p.drive && Math.abs(p.s - bridge.s) < bridge.half + 3 && p.distance < 10) continue
      const t = chance(i, j, 14)
      const [species, height] = (
        t < 0.36 ? ['hazel', 2.6] : t < 0.58 ? ['dogwood', 1.7] : t < 0.8 ? ['bramble', 0.95] : ['fern', 0.85]
      ) as [Species, number]
      list.push(plant(species, x, z, height * (0.7 + 0.7 * chance(i, j, 15)), chance(i, j, 16)))
    }
  return list
}

let edge: Plant[] | undefined
/** The avenues and the wall of the wood along both roads. */
function roadside() {
  if (edge) return edge
  edge = []
  for (const a of avenues)
    for (let s = a.from, i = 0; s <= a.to; s += 8.6, i++)
      for (const side of [-1, 1]) {
        const p = borgoLine.at(s + side * 1.2, side * (8.3 + 0.5 * chance(i, side, 1)))
        if (open(p.x, p.z, 1)) edge.push(plant('beech', p.x, p.z, 15 + 4 * chance(i, side, 2), chance(i, side, 3)))
      }
  edge.push(...trees(true))
  return edge
}

let grown: Plant[] | undefined
/** The whole wood, the same in every session: dense walls along the road,
 * wider crowns on the far slopes, and a hem of shrubs on every margin. */
export const planting = (): readonly Plant[] => (grown ??= [...roadside(), ...trees(false), ...shrubs()])

/** Trunks a car can reach from either road. Deeper in, the wood stays open. */
export function trunks(): Box[] {
  return roadside().map((p) => {
    const w = Math.max(0.42, p.height * 0.036)
    return { x: p.x, z: p.z, w, d: w, height: 4.6, kind: 'wood', yaw: p.yaw % 1.57 }
  })
}
