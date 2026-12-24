import { borgo, inBorgo } from '../borgo.ts'

// world.ts names the districts from here, so it cannot be imported back.
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

const ease = (t: number) => t * t * (3 - 2 * t)

/** Altitude of the ground in metres. Zero outside the pass. */
export function borgoElevation(x: number, z: number) {
  if (!inBorgo({ x, z })) return 0
  const { castle, inn } = borgo
  const u = Math.max(0, Math.abs(x - castle.x) - castle.w / 2),
    v = Math.max(0, Math.abs(z - castle.z) - castle.d / 2)
  const crag = castle.y * ease(clamp(1 - Math.hypot(u, v) / 190, 0, 1))
  const a = Math.max(0, Math.abs(x - inn.x) - inn.w / 2),
    b = Math.max(0, Math.abs(z - inn.z) - inn.d / 2)
  const yard = clamp(Math.hypot(a, b) / 60, 0, 1)
  return inn.y * (1 - yard) + crag * yard
}

/** Signed metres past the waterline, negative on dry land. */
export function borgoDepth(x: number, z: number) {
  const u = Math.abs(x - 890) - 290,
    v = Math.abs(z + 890) - 290
  const land = Math.max(
    Math.min(Math.max(u, v), 0) + Math.hypot(Math.max(0, u), Math.max(0, v)) - 60,
    (1353 - x + z) * Math.SQRT1_2
  )
  const south = Math.max(Math.abs(x - 984) - 11.4, z + 400, -600 - z)
  const west = Math.max(Math.abs(z + 984) - 11.4, 400 - x, x - 600)
  return Math.min(land, south, west)
}
