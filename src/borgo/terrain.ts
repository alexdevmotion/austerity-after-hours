import { chain, type Nearest } from '../carpati/terrain/chain.ts'
import { noise } from '../carpati/terrain/noise.ts'
import { borgo } from '../borgo.ts'
import { borgoLine, borgoRoad, castleLine, castleRoad, lane } from './line.ts'
import { mix, smooth } from '../carpati/terrain/shore.ts'
import { borgoCoast, borgoDeck, borgoDepth, lake, lakeDepth, strait } from './shore.ts'
import { streamRoad } from './stream.ts'
export { streamRoad }
export { borgoDepth, borgoCoast, borgoDeck, lakeDepth, lake, strait } from './shore.ts'
export * from './line.ts'

export const stream = chain(streamRoad)

/** Level ground, as half-extents about a centre. Both agree with the fixed
 * sites whichever way their frontage is measured. */
export const yards = {
  castle: { x: borgo.castle.x, z: borgo.castle.z, u: 46, v: 46, y: borgo.castle.y },
  gate: { x: 1000, z: -1042, u: 14, v: 14, y: borgo.castle.y },
  inn: { x: 1012, z: borgo.inn.z, u: 24, v: 23, y: borgo.inn.y },
} as const
type Yard = { x: number; z: number; u: number; v: number; y: number }
export function yardDistance(x: number, z: number, p: Yard) {
  const u = Math.abs(x - p.x) - p.u,
    v = Math.abs(z - p.z) - p.v
  return Math.min(0, Math.max(u, v)) + Math.hypot(Math.max(0, u), Math.max(0, v))
}

/** The stone viaduct over Colibița brook, by highway station. */
const ford = borgoLine.nearest(958, -918)
export const bridge = { s: ford.s, half: 17 } as const

/** A shelf cut into the bank for the log lorry, level with the road. */
const shelf = borgoLine.at(1230, -14.5)
export const landing = { x: shelf.x, z: shelf.z, yaw: shelf.yaw, y: shelf.y - 0.2, r: 7.6 } as const

// East, north, height, and the two radii of each hill.
const hills = [
  [1206, 1204, 112, 92, 88],
  [1214, 1020, 96, 50, 104],
  [1210, 842, 88, 42, 82],
  [1206, 676, 92, 66, 90],
  [1106, 566, 58, 84, 38],
  [1082, 1212, 78, 96, 40],
  [956, 1214, 104, 78, 46],
  [842, 1218, 124, 86, 52],
  [718, 1212, 108, 82, 46],
  [600, 1168, 98, 54, 78],
  [566, 1066, 58, 36, 46],
  [586, 900, 52, 44, 44],
  [664, 848, 36, 52, 36],
  [728, 1008, 17, 26, 18],
  [854, 880, 30, 42, 40],
  [812, 1064, 36, 22, 40],
  [1096, 862, 9, 40, 26],
  [900, 590, 20, 40, 34],
] as const

function rim(e: number, n: number) {
  const x = e + noise(e * 0.013, n * 0.013) * 24,
    z = n + noise(n * 0.012 + 7.3, e * 0.012) * 24
  let sum = 0
  for (const [a, b, h, ra, rb] of hills) {
    const d = ((x - a) / ra) ** 2 + ((z - b) / rb) ** 2
    if (d < 9) sum += (h * Math.exp(-0.72 * d)) ** 3
  }
  const fold = 1 - Math.abs(noise((e + n * 0.4) * 0.021, n * 0.011 - e * 0.006))
  const h = Math.cbrt(sum)
  return h + 6 + (fold - 0.62) * Math.min(26, h * 0.3) + noise(e * 0.031, n * 0.029) * Math.min(7, 1.6 + h * 0.09)
}

/** Sheer to the south and east, a wooded shoulder on the other two sides. */
function rock(x: number, z: number) {
  const { castle, gate } = yards
  const a = yardDistance(x, z, castle),
    b = yardDistance(x, z, gate)
  const blend = Math.max(0, 1 - Math.abs(a - b) / 12)
  const d = Math.min(a, b) - 3 * blend * blend
  if (d <= 0) return castle.y
  const e = x - castle.x + 12,
    s = z - castle.z
  const facing = smooth(-0.1, 0.55, (0.62 * e + 0.78 * s) / Math.hypot(e, s))
  const crag = 2.4 * noise(x * 0.09, z * 0.09)
  const sheer = 35 * smooth(1.5, 11, d + crag * smooth(2, 6, d)) + 0.3 * Math.max(0, d - 12)
  const gentle = 0.46 * Math.max(0, d - 2)
  return castle.y - mix(gentle, sheer, facing)
}

const cell = 5,
  west = 520,
  south = 520,
  N = 153
let field: Float32Array | undefined

/** Hills with every road, yard and stream bank already cut into them. The
 * banks bound the ground by slope, so two bends never fight over a node. */
function survey() {
  const high = new Float32Array(N * N).fill(1e3),
    low = new Float32Array(N * N).fill(-1e3),
    bed = new Float32Array(N * N).fill(1e3)
  function bound(px: number, pz: number, reach: number, set: (k: number, d: number) => void) {
    const u = (px - west) / cell,
      v = (-pz - south) / cell,
      r = reach / cell
    for (let j = Math.max(0, Math.ceil(v - r)); j <= Math.min(N - 1, v + r); j++)
      for (let i = Math.max(0, Math.ceil(u - r)); i <= Math.min(N - 1, u + r); i++)
        set(i + j * N, Math.hypot(i - u, j - v) * cell)
  }
  const roads = [
    { road: borgoRoad, flat: lane.verge, cut: 0.86, fill: 0.62 },
    { road: castleRoad, flat: 5.6, cut: 1.15, fill: 0.95 },
  ]
  for (const { road, flat, cut, fill } of roads)
    for (const p of road)
      bound(p.x, p.z, 92, (k, d) => {
        const e = Math.max(0, d - flat)
        high[k] = Math.min(high[k], p.y + e * cut + e * e * 0.012)
        low[k] = Math.max(low[k], p.y - e * fill - e * e * 0.012)
      })
  for (const p of streamRoad)
    bound(p.x, p.z, 60, (k, d) => {
      const e = Math.max(0, d - 3)
      bed[k] = Math.min(bed[k], p.y - 0.4 + e * 0.62 + e * e * 0.011)
    })
  const h = new Float32Array(N * N),
    pin = new Uint8Array(N * N)
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = i + j * N,
        e = west + i * cell,
        n = south + j * cell,
        x = e,
        z = -n
      const coast = borgoCoast(x, z)
      let y = rim(e, n) * smooth(0, 40, -coast)
      const crag = rock(x, z)
      const t = Math.max(0, 1 - Math.abs(crag - y) / 12)
      y = Math.max(crag, y) + 3 * t * t
      const pond = lakeDepth(x, z)
      if (pond > -80) {
        y = Math.min(y, lake.y + 0.5 + Math.max(0, -pond) * 0.42)
        y = Math.max(y, lake.y + 0.3 + Math.min(1.2, Math.max(0, -pond) * 0.1))
      }
      const yard = yardDistance(x, z, yards.inn)
      if (yard < 60) {
        const d = Math.max(0, yard - 3)
        y = Math.min(yards.inn.y + 0.5 * d, Math.max(y, yards.inn.y - 0.4 * d))
      }
      // Two banks that cannot both hold meet halfway, as a retaining wall.
      y = high[k] < low[k] ? (high[k] + low[k]) / 2 : Math.min(high[k], Math.max(low[k], y))
      y = Math.min(y, Math.max(bed[k], lake.y - 0.2))
      const fixed = yardDistance(x, z, yards.castle) < 4 || yardDistance(x, z, yards.gate) < 4 || yard < 4
      h[k] = y
      pin[k] = fixed ? 1 : 0
    }
  for (let pass = 0; pass < 2; pass++) {
    const from = h.slice()
    for (let j = 1; j < N - 1; j++)
      for (let i = 1; i < N - 1; i++) {
        const k = i + j * N
        if (pin[k] || bed[k] < from[k] + 1) continue
        h[k] = from[k] * 0.6 + (from[k - 1] + from[k + 1] + from[k - N] + from[k + N]) * 0.1
      }
  }
  return h
}

/** Quadratic B-spline over the survey: smooth, and never overshoots. */
function broad(x: number, z: number) {
  const a = (field ??= survey())
  const u = Math.min(N - 2.001, Math.max(1, (x - west) / cell)),
    v = Math.min(N - 2.001, Math.max(1, (-z - south) / cell))
  const i = Math.round(u),
    j = Math.round(v),
    s = u - i,
    t = v - j
  const p = 0.5 * (0.5 - s) ** 2,
    q = 0.75 - s * s,
    r = 0.5 * (0.5 + s) ** 2
  const row = (k: number) => p * a[k - 1] + q * a[k] + r * a[k + 1]
  const k = i + j * N
  return 0.5 * (0.5 - t) ** 2 * row(k - N) + (0.75 - t * t) * row(k) + 0.5 * (0.5 + t) ** 2 * row(k + N)
}

/** The closest of the two roads, with its own half-widths. */
export type Way = Nearest & { drive: boolean; edge: number }
export function nearestRoad(x: number, z: number): Way {
  const p = borgoLine.nearest(x, z)
  if (x < 830 || x > 1040 || z > -990 || z < -1170) return { ...p, drive: false, edge: p.distance - lane.highway }
  const q = castleLine.nearest(x, z)
  const a = p.distance - lane.highway,
    b = q.distance - lane.drive
  return b < a ? { ...q, drive: true, edge: b } : { ...p, drive: false, edge: a }
}

/** 1 on the stone bridge, easing to 0 beyond its wing walls. */
export const onBridge = (p: Way) =>
  p.drive ? 0 : 1 - smooth(bridge.half - 3, bridge.half + 5, Math.abs(p.s - bridge.s))

/** Ground without the roads, for the bed under a bridge. */
function wild(x: number, z: number, p: Way) {
  let h = broad(x, z)
  const e = p.edge + 1
  // Tussocks and stones stay out of the verge.
  h += (0.34 * noise(x * 0.19, z * 0.19) + 0.13 * noise(x * 0.52, z * 0.5)) * smooth(6, 16, e)
  const yard = Math.min(
    yardDistance(x, z, yards.castle),
    yardDistance(x, z, yards.gate),
    yardDistance(x, z, yards.inn)
  )
  if (yard < 7) {
    const y = x > 990 && z > -700 ? yards.inn.y : yards.castle.y
    h = mix(y, h, smooth(1, 7, yard))
  }
  const cut = Math.hypot(x - landing.x, z - landing.z)
  if (cut < landing.r + 7) h = mix(landing.y, h, smooth(landing.r, landing.r + 7, cut))
  const pond = x < 960 && z > -950 ? lakeDepth(x, z) : -90
  if (pond > -14) {
    const bank = lake.y + 0.02 - 0.06 * pond
    h = pond > 0 ? lake.y - Math.min(3.4, pond * 0.4) : mix(bank, h, smooth(0, 14, -pond))
  }
  return h
}

function surface(x: number, z: number, p: Way) {
  const b = onBridge(p)
  const near = mix(p.drive ? 4.6 : 6.4, 5.5, b),
    far = mix(p.drive ? 9 : 13, 6.6, b)
  if (p.distance <= near) return p.y
  const w = smooth(near, far, p.distance)
  let h = wild(x, z, p)
  if (w < 1) {
    // A shallow ditch drains the shoulder before the bank begins.
    const ditch = p.drive
      ? 0
      : 0.34 * smooth(near, near + 1.6, p.distance) * (1 - smooth(near + 2, far, p.distance))
    h = mix(p.y, h, w) - ditch * (1 - b)
  }
  return h
}

const shoreline = (h: number, coast: number) => mix(Math.min(h, 0.1), h, smooth(0.2, 15, -coast))

/** Altitude of the ground in metres. Zero outside the corner. */
export function borgoElevation(x: number, z: number) {
  if (x <= 520 || z >= -400) return 0
  if (z > -strait.end && borgoDeck(x, z) < 0) return borgoLine.nearest(x, z).y
  const coast = borgoCoast(x, z)
  if (coast >= 0) return 0
  const p = nearestRoad(x, z)
  const h = surface(x, z, p)
  return Math.max(0, mix(h, shoreline(h, coast), smooth(5.5, 12, p.distance)))
}

/** The ground as drawn: clear of the pavement, open below the bridges, and
 * running on under the water. */
export function borgoBedrock(x: number, z: number) {
  const coast = borgoCoast(x, z)
  const p = nearestRoad(x, z)
  const crossing = z > -strait.end - 4 && Math.abs(x - 984) < 26
  if (coast > 0) return Math.max(-4, -0.25 - 0.4 * coast)
  const deck = Math.max(onBridge(p), crossing ? 1 - smooth(10, 26, -coast) : 0)
  let h = deck > 0 ? mix(surface(x, z, p), wild(x, z, { ...p, edge: 40 }), deck) : surface(x, z, p)
  h = mix(h, shoreline(h, coast), crossing ? 1 : smooth(5.5, 12, p.distance))
  return h - 0.09 * (1 - smooth(5.6, 7.4, p.distance)) * (1 - deck) - 0.25 * (1 - smooth(0, 3, -coast))
}

/** Whole metres of water over the bed of the lake or the reservoir. */
export const borgoWet = (x: number, z: number) => borgoDepth(x, z) > 0
