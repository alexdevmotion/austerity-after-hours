import { hash, noise } from '../carpati/terrain/noise.ts'
import type { Box } from '../world.ts'
import { sites } from './sites.ts'
import { borgoElevation, borgoLine, lakeDepth, nearestRoad, stream, yardDistance, yards } from './terrain.ts'

export type Rock = { x: number; y: number; z: number; size: number; flat: number; yaw: number }
const chance = (i: number, k: number) => 0.5 + 0.5 * hash(i * 17 + k * 91, k * 53 - i * 3)

/** Boulders the brook rolled down, blocks fallen from the castle cliffs and
 * stones along the lake. Nothing lies within a door's width of a road. */
export function rocks(): Rock[] {
  const list: Rock[] = []
  const put = (x: number, z: number, size: number, i: number, margin = 2.4) => {
    if (nearestRoad(x, z).edge < margin + size || yardDistance(x, z, yards.inn) < 3) return
    if (sites.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + size)) return
    list.push({
      x,
      z,
      y: borgoElevation(x, z) + size * 0.1,
      size,
      flat: 0.7 + 0.5 * chance(i, 9),
      yaw: chance(i, 8) * 6.28,
    })
  }
  for (let i = 0; i * 3.6 < stream.length - 20; i++) {
    const side = i % 2 ? 1 : -1
    const p = stream.at(i * 3.6 + 2 * chance(i, 1), side * (2.2 + 3.4 * chance(i, 2)))
    put(p.x, p.z, 0.4 + 1.25 * chance(i, 3) ** 2, i)
  }
  const { castle } = yards
  for (let i = 0; i < 60; i++) {
    const a = -0.35 + ((i + 5 * chance(i, 1)) / 60) * 2.4,
      r = 66 + 44 * chance(i, 4) ** 2
    const x = castle.x + Math.cos(a) * r * 0.98,
      z = castle.z + Math.sin(a) * r
    if (noise(x * 0.07, z * 0.07) < -0.35) continue
    put(x, z, 0.7 + 2.3 * chance(i, 5) ** 2, i + 200)
  }
  for (let i = 0; i < 150; i++) {
    const a = i * 2.39996,
      r = 40 + 75 * chance(i, 6)
    const x = 786 + Math.cos(a) * r,
      z = -756 + Math.sin(a) * r
    const d = lakeDepth(x, z)
    if (d < -5 || d > 3) continue
    put(x, z, 0.35 + 0.8 * chance(i, 7) ** 2, i + 400)
  }
  // Blocks shouldered aside when the cutting was blasted.
  for (let i = 0; i < 90; i++) {
    const s = 210 + i * 16.5,
      side = i % 2 ? 1 : -1
    if (s > borgoLine.length - 210) break
    const p = borgoLine.at(s, side * (9.2 + 3 * chance(i, 10)))
    if (borgoElevation(p.x, p.z) - p.y < 0.9) continue
    put(p.x, p.z, 0.35 + 0.8 * chance(i, 11), i + 700, 3.6)
  }
  return list
}

/** Rings along the foot and the lip of the sheer sides, so nobody strolls up
 * a wall of rock. */
export function cliffs(): Box[] {
  const boxes: Box[] = []
  const { castle } = yards
  const ring = (out: number) => {
    const points: { x: number; z: number }[] = []
    const r = 12
    for (let side = 0; side < 4; side++) {
      const c = Math.cos((side * Math.PI) / 2),
        s = Math.sin((side * Math.PI) / 2)
      for (let t = -castle.u - out + r; t < castle.u + out - r; t += 7)
        points.push({ x: castle.x + c * (castle.u + out) - s * t, z: castle.z + s * (castle.u + out) + c * t })
      const a = castle.u + out - r
      for (let k = 0; k < 4; k++) {
        const w = (k * Math.PI) / 8
        const u = a + r * Math.cos(w),
          v = a + r * Math.sin(w)
        points.push({ x: castle.x + c * u - s * v, z: castle.z + s * u + c * v })
      }
    }
    return points
  }
  for (const [out, reach] of [
    [1.6, 11],
    [17, -11],
  ]) {
    const points = ring(out)
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length]
      const x = (a.x + b.x) / 2,
        z = (a.z + b.z) / 2
      const d = Math.hypot(b.x - a.x, b.z - a.z)
      // The outward normal of a ring walked clockwise in x, z.
      const nx = (b.z - a.z) / d,
        nz = -(b.x - a.x) / d
      const fall = Math.abs(borgoElevation(x, z) - borgoElevation(x + nx * reach, z + nz * reach))
      if (fall < 9 || nearestRoad(x, z).edge < 3) return
      boxes.push({ x, z, w: 0.6, d: d + 0.5, yaw: Math.atan2(b.x - a.x, b.z - a.z), height: 9, kind: 'concrete' })
    })
  }
  return boxes
}
