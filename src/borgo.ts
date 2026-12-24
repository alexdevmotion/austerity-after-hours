import type { Point, Pose } from './world.ts'

/** Pasul Bârgăului fills the open corner northeast of the capital, inside
 * the city's own shoreline atlas. Two avenues run on into its road. */
export function inBorgo({ x, z }: Point) {
  return x > 520 && z < -520 && x - z > 1338
}

/** Fixed points shared by the terrain, the road, the castle and the story.
 * `y` is the altitude of the level ground, in metres above the city. */
export const borgo = {
  /** The road leaves the capital grid at these two avenue ends. */
  south: { x: 984, z: -400 },
  west: { x: 400, z: -984 },
  /** Hanul Coroana de Aur, a lay-by on the first bend. */
  inn: { x: 1010, z: -648, yaw: Math.PI / 2, w: 44, d: 30, y: 7 },
  /** Level rock under the castle. The gate faces the spur road on −X. */
  castle: { x: 1064, z: -1056, yaw: Math.PI / 2, w: 92, d: 76, y: 66 },
} as const satisfies Record<string, Point & Partial<Pose> & { w?: number; d?: number; y?: number }>
