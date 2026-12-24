import { smooth } from '../carpati/terrain/shore.ts'

/** Lacul Colibița, in metres. The basin runs along the southwest shore. */
export const lake = { x: 786, z: -756, y: 4, rx: 98, rz: 50 } as const

const fold = (t: number) =>
  0.42 * Math.sin(t * 0.021) +
  0.27 * Math.sin(t * 0.047 + 1.1) +
  0.12 * Math.sin(t * 0.109) +
  0.05 * Math.sin(t * 0.23)

/** Signed metres beyond the outer coast, positive in the reservoir. */
export function borgoCoast(x: number, z: number) {
  const u = x - 890,
    v = -z - 890
  const across = Math.abs(u) - 246 + 22 * fold(v * 1.1 + (u > 0 ? 210 : 0)) * smooth(20, 90, Math.abs(z + 984)),
    along = Math.abs(v) - 246 + 22 * fold(u * 1.1 + (v > 0 ? 90 : 400)) * smooth(20, 90, Math.abs(x - 984))
  const box = Math.min(Math.max(across, along), 0) + Math.hypot(Math.max(0, across), Math.max(0, along)) - 100
  const cut = (1362 - x + z) * Math.SQRT1_2 + 11 * fold(x + z)
  const corner = Math.max(0, 1 - Math.abs(box - cut) / 60)
  return Math.max(box, cut) + 15 * corner * corner
}

/** Signed metres into the lake. */
export function lakeDepth(x: number, z: number) {
  const dx = x - lake.x,
    dz = z - lake.z
  if (Math.abs(dx) > 190 || Math.abs(dz) > 190) return -90
  // Long axis northwest to southeast, parallel to the outer coast.
  const a = (dx + dz) * Math.SQRT1_2,
    b = (dx - dz) * Math.SQRT1_2 + 9 * Math.sin(a * 0.036)
  const k = Math.hypot(a / lake.rx, b / lake.rz),
    g = Math.hypot(a / lake.rx ** 2, b / lake.rz ** 2)
  const d = g < 1e-6 ? lake.rz : Math.min(lake.rz, (k * (1 - k)) / g)
  return Math.max(-90, d + 2.4 * Math.sin(a * 0.071 + b * 0.05) + 1.3 * Math.sin(b * 0.13 - a * 0.06))
}

/** The northern avenue runs on along a low stone causeway. */
const causeway = (x: number, z: number) => Math.max(Math.abs(z + 984) - 9.4, 400 - x, x - 620)

/** Signed metres past the waterline, negative on dry land. The strait under
 * the eastern bridge is open water here; `borgoDeck` keeps its deck dry. */
export function borgoDepth(x: number, z: number) {
  const coast = borgoCoast(x, z),
    c = x < 700 ? causeway(x, z) : 99,
    blend = Math.max(0, 6 - Math.abs(coast - c))
  const land = Math.min(coast, c) - (blend * blend) / 24
  return x < 960 && z > -950 && land < -20 ? Math.max(land, lakeDepth(x, z)) : land
}

/** The concrete bridge across the strait, out to its parapets. */
export const strait = { start: 436, end: 592, half: 5.3 } as const
export const borgoDeck = (x: number, z: number) =>
  Math.max(Math.abs(x - 984) - strait.half - 0.35, z + strait.start - 40, -strait.end - z)
