import { coast } from '../../litoral.ts'

// Lloyd's entry 23596 gives 431.4 ft registered and 450.4 ft overall.
// The flared bow and cruiser stern overhang the shorter waterline.
// Bow to the south, on the right when seen from the beach.
export const shipStations = [
  [-68.64, 0.01, 6.88],
  [-67.91, 2.74, 7.09],
  [-65.68, 5.741, 7.23],
  [-62.04, 7.37, 7.14],
  [-56.22, 8.05, 6.7],
  [-48, 8.612, 6.5],
  [-40, 8.73, 6.31],
  [-30, 8.73, 6.23],
  [-19.1, 8.73, 6.09],
  [-6, 8.73, 6.05],
  [4.5, 8.73, 6.1],
  [12.72, 8.73, 6.21],
  [21.5, 8.73, 6.41],
  [29, 8.68, 6.59],
  [38, 8.62, 6.86],
  [47, 8.21, 7.13],
  [53.412, 6.98, 7.5],
  [59.413, 5.091, 8.07],
  [65.022, 2.73, 8.73],
  [68.64, 0.061, 9.62],
] as const

export type Station = readonly [length: number, halfBeam: number]

/** She settled on the sandbar leaning towards the beach. Everything built or
 * walked in her own frame turns by this about the keel line first. */
export const list = 0.038
const lean = { c: Math.cos(list), s: Math.sin(list) }
export const listed = ([x, y, z]: readonly [number, number, number]): [number, number, number] => [
  x,
  y * lean.c - z * lean.s,
  y * lean.s + z * lean.c,
]

// Each [height, flare] pair is a vertex of the steel plating. Cameras
// and moving bodies sample between the same ribs as the rendered shell.
const ribs = shipStations.map(
  ([, , h]) =>
    [
      [-1.6, 0],
      [0.24, 0.18],
      [1.45, 0.42],
      [h - 0.39, 0.932],
      [h, 1],
    ] as const
)

function wreckProfile(i: number, above: number): Station {
  const [x, w] = shipStations[i]
  const tail = Math.max(0, (-x - 53) / 15.64),
    bow = Math.max(0, (x - 55) / 13.64)
  const edge = w * (1 - (0.04 + 0.305 * tail + 0.113 * bow) * (1 - above))
  return [x + (tail * 4.44 - bow * 2.52) * (1 - above), edge]
}

export function wreckSide(i: number, side: number, row: number): [number, number, number] {
  const [height, flare] = ribs[i][row]
  const [x, width] = wreckProfile(i, flare)
  return [x, height, width * side]
}

/** Half-breadth of the shell at each station, at a height above the keel. */
export function horizontalSlice(height: number): Station[] {
  return ribs.map((rib, i) => {
    for (let j = 1; j < rib.length; j++) {
      const [top, b] = rib[j]
      if (top < height) continue
      const [low, a] = rib[j - 1]
      return wreckProfile(i, a + ((b - a) * (height - low)) / (top - low))
    }
    return wreckProfile(i, 1)
  })
}

/** What twenty winters left of the rails, on each side of the deck. `tops`
 * has one entry per length between two stanchions. */
export type Railing = { span: number; side: number; tops: boolean[] }
export const railings: readonly Railing[] = (() => {
  let seed = 19681015
  const roll = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const left: Railing[] = []
  for (const side of [-1, 1])
    for (let span = 2; span < 18; span++) {
      if (roll() < 0.24) continue
      const count = Math.floor((shipStations[span + 1][0] - shipStations[span][0]) / 2.579)
      left.push({ span, side, tops: Array.from({ length: count }, () => roll() > 0.15) })
    }
  return left
})()

export const keel = [
  [-2.147, 0.391],
  [-1.423, 0.712],
  [0.041, 0.851],
  [1.381, 0.592],
  [2.421, 0.027],
] as const

function hull(x: number, z: number, yaw: number, profile: readonly Station[]) {
  return { x, z, yaw, profile, c: Math.cos(yaw), s: Math.sin(yaw) }
}

// Check clearance at the gunwales and at the height of a swimmer's
// shoulders in a swell. The deck flares out high above this waterline.
const shoulders = 1.1475
export const wreckHull = hull(coast.wreck.x, coast.wreck.z, -1.74, horizontalSlice(shoulders))
export const lakeHulls = [
  hull(886, 912, 0.672, keel),
  hull(917, 899, -0.43, keel),
  hull(932, 920, -0.973, keel),
  hull(947, 909, 1.569, keel),
  hull(947, 916, 1.565, keel),
]

// Round the lens up to a shared cross-section every 25 cm. All pitches
// share them so a spring-arm sweep through the stern allocates nothing.
const step = 0.25
const highest = Math.max(...shipStations.map(([, , h]) => h))
const cameraHulls = Array.from({ length: Math.ceil((highest - shoulders) / step) }, (_, k) =>
  hull(wreckHull.x, wreckHull.z, wreckHull.yaw, horizontalSlice(shoulders + (k + 1) * step))
)

function signedDistance(x: number, z: number, h: ReturnType<typeof hull>) {
  const { c, s, profile } = h
  return outline((x - h.x) * c - (z - h.z) * s, (x - h.x) * s + (z - h.z) * c, profile)
}
/** Signed metres to a symmetrical outline, in its own frame. */
export function outline(u: number, side: number, profile: readonly Station[]) {
  // Symmetry means only one side and half of each transom need projecting.
  const v = Math.abs(side)
  const [start, a] = profile[0],
    [end, b] = profile[profile.length - 1]
  let min = Math.min((u - start) ** 2 + Math.max(0, v - a) ** 2, (u - end) ** 2 + Math.max(0, v - b) ** 2),
    inside = false
  for (let i = 1; i < profile.length; i++) {
    const [x0, z0] = profile[i - 1],
      [x1, z1] = profile[i]
    const dx = x1 - x0,
      dz = z1 - z0,
      rx = u - x0,
      rz = v - z0
    const t = Math.max(0, Math.min(1, (rx * dx + rz * dz) / (dx * dx + dz * dz)))
    min = Math.min(min, (rx - dx * t) ** 2 + (rz - dz * t) ** 2)
    if (u >= x0 && u <= x1 && rz * dx < rx * dz) inside = true
  }
  return (inside ? -1 : 1) * Math.sqrt(min)
}

/** Signed metres to a moored hull. Physics uses the default waterline.
 * Pass a world-space lens height to sweep a camera past the upper decks. */
export function hullDistance(x: number, z: number, sea: boolean, eyeHeight = 0): number {
  if (sea) {
    if (eyeHeight <= shoulders) return signedDistance(x, z, wreckHull)
    const i = Math.min(cameraHulls.length - 1, Math.ceil((eyeHeight - shoulders) / step) - 1)
    return signedDistance(x, z, cameraHulls[i])
  }
  let d = Infinity
  for (const h of lakeHulls) d = Math.min(d, signedDistance(x, z, h))
  return d
}
