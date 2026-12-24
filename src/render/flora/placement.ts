/** Which plants are drawn as models, and where the ground cover grows. Pure,
 * so that Node tests can walk through it. Distances are metres. */
export interface Reach {
  /** Full model up to here, the lighter model up to `middle`, a card beyond. */
  near: number
  middle: number
  /** Metres over which one hands over to the next. */
  blend: number
  /** Ground cover ends here, with this many plants per square metre at the feet. */
  cover: number
  lush: number
}
export const reaches: readonly Reach[] = [
  { near: 13, middle: 44, blend: 5, cover: 30, lush: 3 },
  { near: 34, middle: 80, blend: 7, cover: 60, lush: 7 },
  { near: 54, middle: 125, blend: 9, cover: 84, lush: 11 },
]

export interface Gaze {
  x: number
  y: number
  z: number
  /** Unit view direction. */
  dx: number
  dy: number
  dz: number
  /** Half the angle across the corners of the picture, in radians. */
  half: number
}
/** Whether a plant may be on screen. Shared with the vertex shader of the
 * cards, which take over wherever this says no. */
export function facing(g: Gaze, x: number, y: number, z: number, radius: number) {
  const a = x - g.x,
    b = y - g.y,
    c = z - g.z
  const d = Math.hypot(a, b, c)
  if (d < radius * 1.5 + 4) return true
  const angle = Math.acos(Math.max(-1, Math.min(1, (a * g.dx + b * g.dy + c * g.dz) / d)))
  return angle < g.half + Math.asin(Math.min(1, radius / d)) + 0.05
}
/** 0 none, 1 the full model, 2 the lighter one, 3 both while they blend. */
export function levels(r: Reach, distance: number) {
  return (
    (distance < r.near + r.blend / 2 ? 1 : 0) |
    (distance > r.near - r.blend / 2 && distance < r.middle + r.blend / 2 ? 2 : 0)
  )
}

const mix32 = (k: number) => {
  k = Math.imul(k ^ (k >>> 15), 0x2c1b3c6d)
  k = Math.imul(k ^ (k >>> 12), 0x297a2d39)
  return (k ^ (k >>> 15)) >>> 0
}
/** A stable number from 0 to 1 for a cell of the world. */
export const cellHash = (i: number, j: number, k: number) =>
  mix32(Math.imul(i, 11959) ^ Math.imul(j, 57859) ^ Math.imul(k + 1, 0x9e3779b1)) / 4294967296

export const plot = 3
/** Up to this many plants in each 3 metre plot, thinned by `lush`. */
export const crowd = 100
export interface Sprig {
  x: number
  z: number
  /** 0 to 1. Plants with a high rank leave first as the ground recedes. */
  rank: number
  yaw: number
  size: number
  pick: number
}
/** Candidate place `k` of a plot, lowest rank first. It never moves, whoever
 * looks at it. Pass `out` to reuse one record. */
export function sprig(i: number, j: number, k: number, out = {} as Sprig): Sprig {
  out.x = (i + cellHash(i, j, k * 6)) * plot
  out.z = (j + cellHash(i, j, k * 6 + 1)) * plot
  out.rank = (k + cellHash(i, j, k * 6 + 2)) / crowd
  out.yaw = cellHash(i, j, k * 6 + 3) * Math.PI * 2
  out.size = cellHash(i, j, k * 6 + 4)
  out.pick = cellHash(i, j, k * 6 + 5)
  return out
}
export const sprigs = (i: number, j: number) => Array.from({ length: crowd }, (_, k) => sprig(i, j, k))
/** Distance at which a plant of this rank has shrunk to nothing. Half the
 * crowd is gone by the middle, so the far rim stays cheap and never pops. */
export const horizon = (r: Reach, rank: number) => {
  const share = (rank * crowd) / (plot * plot) / r.lush
  return share >= 1 ? 0 : r.cover * (1 - 0.66 * Math.sqrt(share))
}
/** How many places of a plot can still show at this distance. */
export const crowded = (r: Reach, distance: number) =>
  distance >= r.cover
    ? 0
    : Math.min(crowd, Math.ceil(Math.min(1, ((1 - distance / r.cover) / 0.66) ** 2) * r.lush * plot * plot))

export interface Cover {
  /** Share of the ground hidden by each, 0 to 1. */
  grass: number
  fern: number
  leaves: number
  /** 0 is summer green, 1 is dry autumn grass. */
  turn: number
}
/** Smooth noise over the plain, for patches of the same grass. */
export function patches(x: number, z: number, wide: number, seed: number) {
  const a = Math.floor(x / wide),
    b = Math.floor(z / wide)
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const u = smooth(x / wide - a),
    v = smooth(z / wide - b)
  const top = cellHash(a, b, seed) * (1 - u) + cellHash(a + 1, b, seed) * u,
    low = cellHash(a, b + 1, seed) * (1 - u) + cellHash(a + 1, b + 1, seed) * u
  return top * (1 - v) + low * v
}
/** What grows at a place, or nothing where the ground stays bare. Tufts are
 * numbered 0 turf, 1-2 meadow grass, 3-4 dry stems, 5-6 broad herbs. */
export function growing(
  c: Cover,
  s: Sprig
):
  | ({ what: 'fern' | 'litter' } & { tall: number; tuft: number })
  | { what: 'tuft'; tall: number; tuft: number }
  | undefined {
  let p = s.pick
  // One fern or one patch of leaves hides as much as several tufts.
  if (p < c.fern * 0.22) return { what: 'fern', tall: 0.55 + 0.6 * s.size, tuft: 0 }
  p -= c.fern * 0.22
  if (p < c.leaves * 0.3) return { what: 'litter', tall: 0, tuft: 0 }
  p = (p - c.leaves * 0.3) / (1 - c.fern * 0.22 - c.leaves * 0.3)
  if (p > c.grass) return
  const own = p / c.grass,
    dry = patches(s.x, s.z, 5.5, 71) + (own - 0.5) * 0.5 + (c.turn - 0.5) * 0.35,
    rich = patches(s.x, s.z, 7.5, 72) + (cellHash(Math.round(s.x * 9), Math.round(s.z * 9), 73) - 0.5) * 0.5
  const lush = 0.45 + 0.55 * c.grass
  // Broad leaves want the damp soil of the woods; above the trees it is all grass.
  if (rich > 0.98 - Math.min(0.26, (c.fern + c.leaves) * 1.6))
    return { what: 'tuft', tall: (0.42 + 0.34 * s.size) * lush, tuft: own < 0.6 ? 5 : 6 }
  if (dry > 0.62) return { what: 'tuft', tall: (0.6 + 0.5 * s.size) * lush, tuft: own < 0.5 ? 3 : 4 }
  if (own < 0.5) return { what: 'tuft', tall: (0.5 + 0.42 * s.size) * lush, tuft: own < 0.25 ? 1 : 2 }
  return { what: 'tuft', tall: (0.42 + 0.3 * s.size) * lush, tuft: 0 }
}
