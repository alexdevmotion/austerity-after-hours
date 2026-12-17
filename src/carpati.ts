import type { Point } from './world.ts'

/** The pass occupies the northwest corner beyond the two quays.
 * Keep this independent of the road survey so physics, saves, traffic
 * and the streaming boundary agree even before the scenery is built. */
export function inPass({ x, z }: Point) {
  return x < -480 && z < -480 && (x < -785 || z < -785 || (x < -607 && z < -607 && x + z < -1368))
}

/** The capital's signed shoreline atlas remains at its native resolution.
 * Only the pass has an additional extent to the west and north. */
export const passLimit = 2560
export const insidePass = (p: Point) => inPass(p) && p.x >= -passLimit && p.z >= -passLimit

/** Bridges also cover the water between the end of the original T
 * junctions and the first spans on the mountain sheet. */
export function deckEdge(x: number, z: number) {
  return Math.min(
    Math.max(Math.abs(x + 984) - 11, z + 400, -654 - z),
    Math.max(Math.abs(z + 984) - 11, x + 400, -654 - x)
  )
}
