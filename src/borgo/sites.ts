import { borgo } from '../borgo.ts'
import type { Pose } from '../world.ts'
import { borgoLine, castleLine, crest, landing, stream, yards } from './terrain.ts'

const beside = (s: number, right: number) => {
  const { x, z, yaw } = borgoLine.at(s, right)
  return { x, z, yaw }
}

/** Everything people built along the road, one place each. The wood leaves
 * `r` metres clear around it. */
export const shrine = { ...beside(596, 9.4), r: 5 }
export const sheepfold = { x: 893, z: -664, yaw: 0.5, r: 20 }
export const timber = { ...landing, r: 10 }
export const lookout = { ...beside(crest.s - 34, 12), r: 8 }
export const mushrooms = { ...beside(583.5, 9.2), r: 4 }
/** A point in a site's own frame: metres to its right, then towards its back. */
const within = (site: Pose, u: number, v: number, turn = 0): Pose => ({
  x: site.x + Math.cos(site.yaw) * u + Math.sin(site.yaw) * v,
  z: site.z - Math.sin(site.yaw) * u + Math.cos(site.yaw) * v,
  yaw: site.yaw + turn,
})
/** Offsets of the block from the log pile, shared with the drawing. */
export const block = { u: 4.3, v: 1.4 } as const
export const chopping = within(timber, block.u, block.v - 1.14, Math.PI)
export const crook = { ...within(sheepfold, 2.2, 9.2), yaw: -Math.PI / 2 }
export const kennel = within(sheepfold, 4.6, 9.4, 2.4)
export const ewes = within(sheepfold, 0.5, -0.5)
export const basket = within(mushrooms, 0, 0, 0.7)
/** Lit lamps, in metres above the ground: the porch of the inn, its desk and
 * three posts on the way up to the hotel. */
export const driveLamps = [60, 150, 240].map((s) => castleLine.at(s, 4.7))
export const lamps = [
  ...[-3, 3].map((u) => ({ x: borgo.inn.x + 3.9, z: borgo.inn.z + u, up: 2.2, power: 15 })),
  { x: borgo.inn.x + 5.2, z: borgo.inn.z - 1.25, up: 1.62, power: 6 },
  ...driveLamps.map(({ x, z }) => ({ x, z, up: 2.4, power: 14 })),
]
export const signs = {
  tiha: { ...beside(200, 7.4), r: 3 },
  piatra: { ...beside(742, 7.2), r: 3 },
  pass: { ...beside(crest.s - 13, 7.6), r: 3.4 },
  castle: { ...castleLine.at(13, 5.4), r: 3 },
} as const
export const spring = { x: stream.at(38).x, z: stream.at(38).z, r: 9 }
export const sites = [
  shrine,
  sheepfold,
  timber,
  lookout,
  mushrooms,
  spring,
  ...Object.values(signs),
  { x: yards.inn.x, z: yards.inn.z, r: 30 },
]
