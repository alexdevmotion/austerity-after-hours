import { surface, type Vec } from '../../city/batch.ts'
import { type Craft, enamel, lathe, turn, lit, cream, gold, charcoal, halfPi } from './craft.ts'

export const oak = 0x734428,
  cedar = 0x915837,
  bark = 0x473025,
  birch = 0xc89155,
  snow = 0xeeeef1
const dark = 0x251d1a,
  spruce = 0x523c31,
  pale = 0xedd9b3

/** Hipped șindrilă roofs. The snow catches on the exposed courses and
 * the raised seams down each hip, leaving a deep, dark eave underneath. */
export function roof(
  g: Craft,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  rise: number,
  hip = 0,
  settled = 0.83
) {
  g.surface = surface.wood
  const top = y + rise
  const mid = Math.max(0, w - hip)
  const count = Math.ceil(Math.hypot(d, rise) / 0.43)
  const v = (s: number, t: number, u: number, dy = 0): Vec => [
    x + s * (w - hip * t) * u,
    y + t * rise + dy,
    z + s * d * (1 - t),
  ]
  g.box(x, y - 0.11, z, 2 * w, 0.22, 2 * d, bark, true)
  for (const s of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const t = i / count,
        f = (i + 1) / count
      const shade = 0.91 + 0.075 * g.random()
      const rise0 = 0.054 + 0.023 * g.random()
      g.surface = settled > 0.8 ? surface.frost : surface.shingle
      g.quad(v(s, t, -1, rise0), v(s, t, 1, rise0), v(s, f, 1, 0.047), v(s, f, -1, 0.047), snow, undefined, shade)
      if (hip)
        g.quad(
          v(s, t, 1, rise0),
          v(-s, t, -1, rise0),
          v(-s, f, -1, 0.047),
          v(s, f, 1, 0.047),
          snow,
          undefined,
          shade * 0.91
        )
      // A low lip closes the sliver beneath each overlapping shingle.
      g.quad(v(s, t, -1, 0.033), v(s, t, 1, 0.033), v(s, t, 1, rise0), v(s, t, -1, rise0), 0xa4a8a9)
      if (hip) g.quad(v(s, t, 1, 0.033), v(-s, t, -1, 0.033), v(-s, t, -1, rise0), v(s, t, 1, rise0), 0xb2b8be)
      g.surface = surface.wood
      g.strut(v(s, t, -1, 0.012), v(s, t, 1, 0.012), 0.029, bark)
    }
    if (!hip) {
      const peak: Vec = [x + s * w, top, z]
      g.quad(v(s, 0, 1), v(-s, 0, -1), peak, peak, oak)
    }
    for (const k of [-1, 1]) g.strut(v(s, 0, k, 0.078), v(s, 1, k, 0.08), 0.076, 0xdddfde)
    g.box(x, y - 0.163, z + s * d, 2 * w + 0.064, 0.181, 0.11, oak, true)
    g.box(x, y + 0.045, z + s * d, 2 * w + 0.076, 0.158, 0.15, snow, true)
    for (let j = 0; j < Math.ceil(w); j++) {
      const u = x - w + (j + 0.1 + 0.6 * g.random()) * 2
      const h = 0.07 + 0.38 * g.random()
      const a: Vec = [u, y - 0.079 - h, z + s * (d + 0.048)]
      g.quad(a, a, [u + 0.048, y + 0.03, z + s * (d + 0.06)], [u - 0.048, y + 0.03, z + s * (d + 0.06)], 0xa7cfe3)
    }
  }
  g.box(x, top + 0.018, z, mid * 2 + 0.18, 0.24, 0.286, bark, true)
  g.box(x, top + 0.169, z, mid * 2 + 0.221, 0.107, 0.319, snow)
  g.overhang(x, y + (rise - 0.21) * 0.5, z, w * 2, rise + 0.27, d * 2)
}
export function carved(g: Craft, x: number, z: number, h: number, r: number, base = 0) {
  g.surface = surface.wood
  g.box(x, base + h * 0.5, z, r * 1.94, h, 1.94 * r, oak)
  for (const y of [0.044, 0.31, 0.76, h - 0.46, h - 0.122])
    g.box(x, base + y, z, 2.38 * r, r * 0.517, r * 2.35, birch, true)
  for (const side of [-1, 1]) {
    const f = z + r * side
    for (let i = 0; i < 3; i++) {
      const y = base + 0.914 + ((h - 1.42) * (i + 0.5)) / 3
      const rr = Math.min(r * 0.8, 0.133)
      const k: Vec = [x, y - rr * 1.64, f],
        l: Vec = [x + rr, y, f],
        m: Vec = [x, y + rr * 1.64, f],
        n: Vec = [x - rr, y, f]
      g.quad(k, l, m, n, cedar)
      g.strut(k, l, 0.019, birch)
      g.strut(l, m, 0.019, birch)
      g.strut(m, n, 0.019, birch)
      g.strut(n, k, 0.019, birch)
    }
  }
}
function crown(g: Craft, x: number, y: number, z: number, r: number) {
  for (let i = 0; i < 10; i++) {
    const a = turn * 0.2 * i,
      b = a + turn * 0.2
    const a1: Vec = [x + Math.cos(a) * r, y + Math.sin(a) * r, z]
    const b1: Vec = [x + Math.cos(b) * r, y + Math.sin(b) * r, z]
    g.strut(a1, b1, 0.014, birch)
    g.strut([x, y, z - 0.015], a1, 0.016, 0xe7be72)
  }
}
export function lantern(g: Craft, x: number, y: number, z: number) {
  g.surface = enamel
  g.box(x, y + 0.223, z, 0.259, 0.041, 0.219, charcoal, true)
  g.box(x, y - 0.166, z, 0.24, 0.08, 0.19, charcoal, true)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) g.box(x + 0.093 * i, y, z + 0.077 * j, 0.017, 0.427, 0.016, bark, true)
  g.surface = lit
  lathe(
    g,
    x,
    y - 0.146,
    z,
    [
      [0.045, 0.002],
      [0.098, 0.089],
      [0.078, 0.207],
      [0.054, 0.317],
      [0.067, 0.337],
    ],
    0xffb76b,
    9
  )
  g.surface = enamel
  g.strut([x - 0.087, y + 0.221, z], [x, y + 0.365, z], 0.011, charcoal)
  g.strut([x + 0.087, y + 0.221, z], [x, y + 0.365, z], 0.011, charcoal)
}
export function fence(g: Craft, x: number, z: number, length: number, yaw = 0, height = 1.42, split = false) {
  g.station(x, z, yaw)
  const n = Math.ceil(length / 2.63),
    w = length / n
  g.surface = surface.wood
  g.solid(0, 0, length, 0.143, height, 'wood')
  for (let j = 0; j <= n; j++) {
    const u = j * w - length * 0.5
    g.box(u, height * 0.5, 0, 0.146, height + 0.14, 0.159, bark)
    g.box(u, height + 0.101, 0, 0.187, 0.117, 0.225, snow, true)
    if (j === n) continue
    for (const y of [0.23 * height, 0.817 * height]) {
      g.box(u + w * 0.5, y, -0.035, w + 0.03, 0.143, 0.112, oak)
      if (split) g.box(u + w * 0.5, y + 0.085, -0.035, w + 0.07, 0.04, 0.124, snow)
    }
    if (split) continue
    const kMax = Math.round(w / 0.221)
    for (let k = 1; k < kMax; k++) {
      const t = u + (k * w) / kMax
      const h = height * (0.84 + 0.17 * g.random()) + 0.041
      g.box(t, h * 0.5, 0.056, 0.152, h, 0.055, g.random() > 0.6 ? cedar : 0x775241)
      const tip: Vec = [t, h + 0.104, 0.084]
      g.quad([t - 0.076, h, 0.084], [t + 0.076, h, 0.084], tip, tip, oak)
      if (g.random() > 0.39) g.strut([t - 0.075, h + 0.013, 0.087], tip, 0.021, snow)
    }
  }
  g.pool(0, 0, length + 0.87, 2.61)
  g.reset()
}

export function farmGate(g: Craft) {
  // A double opening for the cart, and the narrow latch gate alongside.
  g.station(-3.58, -6.34)
  for (const x of [-3.34, 3.34, 5.977]) {
    carved(g, x, 0, 3.84, 0.22)
    g.solid(x, 0, 0.49, 0.5, 3.84, 'wood')
    g.box(x, 0.249, 0, 0.627, 0.509, 0.662, 0x776a5d)
    g.box(x, 3.93, 0, 0.64, 0.466, 0.57, bark)
    crown(g, x, 3.812, 0.314, 0.193)
    g.pool(x, 0, 1.841, 1.89)
  }
  for (const s of [-1, 1]) {
    g.strut([3.34 * s, 2.23, 0.003], [1.84 * s, 3.767, 0.003], 0.123, cedar)
    g.strut([3.34 * s, 2.713, 0.033], [2.26 * s, 3.767, 0.033], 0.091, oak)
    lantern(g, 3.34 * s, 2.462, 0.398)
  }
  for (let i = 0; i <= 6; i++) {
    const x = 3.671 + i * 0.327
    g.box(x, 1, 0, 0.298, 2 + 0.25 * Math.sin(i * 0.524), 0.14, cedar)
  }
  g.solid(4.654, 0, 2.51, 0.238, 2.203, 'wood')
  g.box(4.656, 1.193, 0.089, 2.383, 0.151, 0.062, oak)
  g.box(5.5, 1.146, 0.146, 0.414, 0.061, 0.092, charcoal, true)
  g.box(4.567, 2.542, 0, 2.519, 0.316, 0.25, bark, true)
  g.box(1.321, 3.828, 0, 10.05, 0.579, 0.513, cedar, true)
  g.box(1.322, 3.584, 0, 10.32, 0.104, 0.558, birch, true)
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) crown(g, -3.265 + 0.767 * i, 3.88, s * 0.28, 0.122)
  roof(g, 1.343, 4.301, 0, 5.541, 1.06, 1.19, 0.25)
  g.reset()
  fence(g, -22.77, -6.34, 31.54)
  fence(g, 21.385, -6.34, 37.57)
  fence(g, -38.49, -26.44, 40.31, halfPi)
  fence(g, 40.125, -18.05, 23.41, halfPi)
  // Nameplate and a sheltered bench along the fence.
  g.sign(31, 8.981, 2.434, -5.914, 7.77, 0.963, bluePaint)
  for (const s of [-1, 1]) {
    g.mass(8.981 + 3.478 * s, -6.156, 0.16, 3.12, 0.148, oak, 'wood')
    g.mass(8.748 + 1.565 * s, -5.131, 0.134, 0.477, 0.571, bark, 'wood')
  }
  g.box(8.727, 0.476, -5.12, 3.506, 0.117, 0.642, cedar)
  g.box(8.727, 0.873, -5.41, 3.506, 0.343, 0.142, oak)
  g.solid(8.727, -5.12, 3.44, 0.632, 0.86, 'wood')
  roof(g, 8.981, 3.22, -5.61, 4.375, 1.294, 0.746, 0.241)
}
const bluePaint = 0x395470

/** Three-sided porch, carved oak braces, ceramic pots and a little
 * television aerial on the roof. The chimney lines up with the vapour. */
export function farmhouse(g: Craft) {
  const x = 0.53,
    z = -40.13,
    w = 20.714
  const paint = 0x477072,
    latch = 0x3c4748
  g.surface = enamel
  g.mass(x, z, w, 4.24, 10.84, oak, 'wood')
  g.box(x, 0.38, z, w + 0.14, 0.726, 11.06, 0x806f60)
  g.box(x, 2.364, z, w + 0.07, 3.291, 10.91, 0xf2d6ae)
  for (let i = 0; i < 20; i++) {
    const u = z + 5.516
    g.box(x, 0.753 + i * 0.152, u, w + 0.336, 0.065, 0.16, 0xd1ad87)
  }
  g.box(x, 1.174, z + 5.583, w + 0.15, 1.641, 0.116, 0x477475)
  g.box(x, 2.503, z + 5.645, w + 0.12, 2.124, 0.142, pale)
  g.surface = surface.wood
  g.box(x, 3.997, z + 5.733, w + 0.537, 0.339, 0.404, spruce)
  g.box(x, 0.448, z + 5.821, w + 0.297, 0.246, 0.361, bark)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const u = x + s * (2.821 + j * 2.832)
      g.box(u, 2.299, z + 5.791, 1.886, 2.213, 0.189, oak)
      g.box(u, 2.297, z + 5.902, 1.689, 2.058, 0.09, paint)
      g.surface = lit
      g.panel(u, 2.301, z + 5.956, 1.446, 1.839, undefined, j % 2 === 0 ? 0xc57634 : 0xb7864f)
      g.surface = enamel
      for (const q of [-1, 1]) {
        g.box(u + 0.793 * q, 2.314, z + 5.998, 0.064, 1.978, 0.057, cream)
        g.panel(u + 0.534 * q, 2.258, z + 5.969, 0.304, 1.695, undefined, 0xe4c28d)
      }
      g.box(u, 2.314, z + 5.993, 0.063, 1.931, 0.083, cream)
      g.box(u, 2.697, z + 5.991, 1.563, 0.09, 0.071, cream)
      g.box(u, 1.221, z + 5.98, 2.02, 0.113, 0.511, paint, true)
      g.box(u, 3.399, z + 5.934, 1.92, 0.13, 0.373, paint, true)
    }
    for (let j = 0; j < 4; j++) {
      const u = x + s * (1.46 + j * 2.913),
        v = z + 8.071
      carved(g, u, v, 3.386, 0.122, 0.413)
      g.solid(u, v, 0.258, 0.25, 3.899, 'wood')
      for (const q of [-1, 1]) g.strut([u, 2.817, v], [u + 0.77 * q, 3.651, v], 0.082, oak)
      if (j === 3) continue
      const a = u + s * 1.45
      g.solid(a, v, 2.92, 0.156, 1.521, 'wood')
      for (const y of [1.476, 0.684]) g.box(a, y, v, 2.931, 0.119, 0.191, oak, true)
      for (let k = 1; k <= 10; k++) {
        const c = u + s * k * 0.261
        g.box(c, 1.077, v, 0.076, 0.731, 0.088, cedar)
        const peak: Vec = [c, 1.344, v + 0.046],
          bottom: Vec = [c, 0.796, v + 0.046]
        g.quad(bottom, [c + 0.115, 1.031, v + 0.056], peak, [c - 0.115, 1.031, v + 0.056], birch)
      }
    }
    g.box(x + 10.452 * s, 2.092, z + 0.42, 0.219, 3.816, 11.872, spruce)
    g.box(x + 10.578 * s, 1.208, z + 0.65, 0.139, 0.884, 11.49, paint)
  }
  g.surface = surface.vertical
  g.box(x, 1.932, z + 5.817, 2.184, 3.219, 0.374, oak)
  g.box(x, 1.927, z + 6.03, 1.936, 3.072, 0.107, paint)
  for (let j = 0; j < 3; j++)
    for (const s of [-1, 1]) {
      const u = x + 0.46 * s,
        y = 1.067 + j * 0.919
      g.panel(u, y, z + 6.099, 0.77, 0.822, undefined, bark)
      g.panel(u, y, z + 6.114, 0.716, 0.767, undefined, j === 2 ? 0xa6663d : bluePaint)
      if (j === 2) g.box(u, y, z + 6.123, 0.042, 0.822, 0.029, cream)
    }
  g.box(x + 0.812, 1.441, z + 6.167, 0.306, 0.05, 0.101, gold)
  for (const s of [-1, 1]) lantern(g, x + s * 1.323, 2.73, z + 6.482)
  g.surface = surface.boarding
  g.mass(x, z + 7.128, 20.981, 0.448, 2.862, cedar, 'wood')
  g.mass(x, z + 8.79, 3.233, 0.296, 0.621, 0x8c8173, 'stair')
  g.mass(x, z + 9.289, 3.521, 0.129, 0.45, 0xa99d8d, 'stair')
  g.box(x, 3.897, z + 8.02, 21.435, 0.405, 0.326, bark, true)
  g.box(x, 3.808, z + 8.029, 21.413, 0.083, 0.392, birch, true)
  for (const s of [-1, 1])
    for (let j = 0; j < 20; j++) {
      g.box(x + s * (j * 0.539 + 0.268), 4.213, z + 7.42, 0.156, 0.198, 3.56, cedar, true)
    }
  g.cloth.hang('traversa', -5.743, 1.341, z + 8.229, 3.67, 1.17)
  g.cloth.hang('stergar', 6.316, 1.298, z + 8.212, 2.379, 0.853)
  g.pool(x, z + 3.26, w + 9, 23.71)
  g.pool(x, z + 8.258, 12.653, 8.4, 0x76451f)
  roof(g, x, 4.381, z + 1.39, 11.56, 7.979, 5.794, 5.283, 0.91)
  const y = 10.209
  for (const s of [-1, 1]) {
    g.strut([x + 6.3 * s, y - 0.065, z + 1.39], [x + 5.5 * s, y + 0.798, z + 1.39], 0.051, oak)
    g.strut([x + 6.13 * s, y + 0.095, z + 1.39], [x + 6.74 * s, y + 0.54, z + 1.39], 0.073, oak)
  }
  g.surface = surface.brick
  g.box(-3.183, 8.258, -39.593, 1.026, 5.967, 0.894, 0x823f29)
  g.surface = enamel
  g.box(-3.183, 11.338, -39.593, 1.246, 0.258, 1.104, snow, true)
  g.box(-3.183, 11.448, -39.593, 0.898, 0.199, 0.679, charcoal, true)
  g.strut([2.641, 9.362, z + 1.329], [2.641, 12.311, z + 1.329], 0.04, latch)
  g.strut([1.51, 12.307, z + 1.329], [3.57, 12.307, z + 1.329], 0.037, latch)
  for (let j = 0; j < 7; j++) {
    const u = 1.53 + 0.333 * j
    g.strut([u, 12.307, z + 0.601 + j * 0.058], [u, 12.307, z + 2.057 - j * 0.058], 0.027, latch)
  }
}

/** Maramureș silhouette. Two courses of overhanging shingles, a small
 * open belfry and an eight-sided helm high above the entrance. */
export function bellChurch(g: Craft) {
  const x = 35,
    z = -64
  g.station(x, z, -0.387)
  g.surface = enamel
  g.mass(0, -3.15, 9.862, 6.037, 20.453, spruce, 'wood')
  g.mass(0, 8.739, 9.064, 0.573, 3.546, 0x776a5d, 'stair')
  g.mass(0, 10.891, 2.973, 0.37, 1.091, 0x7d7467, 'stair')
  g.mass(0, 11.599, 3.236, 0.171, 0.621, 0xaf9982, 'stair')
  g.surface = surface.wood
  for (let i = 0; i < 19; i++) {
    const y = 0.833 + i * 0.273
    g.box(0, y, -3.148, 10.32, 0.236, 20.588, i % 3 ? oak : spruce)
    for (const s of [-1, 1]) {
      g.box(5.036 * s, y, 6.96, 0.307, 0.232, 0.827, cedar)
      if (i % 2 === 0) g.box(4.962 * s, y, 6.984, 0.975, 0.248, 0.291, birch)
    }
  }
  g.box(0, 2.163, 7.308, 2.921, 3.941, 0.328, dark, true)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) g.box(s * (0.139 + 0.216 * i), 2.205, 7.497, 0.197, 3.681, 0.136, cedar)
    for (const y of [1.052, 2.97]) g.box(s * 0.758, y, 7.602, 1.071, 0.127, 0.106, dark, true)
    crown(g, s * 0.657, 2.037, 7.644, 0.297)
    for (let j = 0; j < 2; j++) {
      const u = s * (1.783 + 2.473 * j),
        v = 9.531
      carved(g, u, v, 3.879, 0.199, 0.591)
      g.solid(u, v, 0.44, 0.432, 4.52, 'wood')
      for (const q of [-1, 1]) {
        g.strut([u, 3.058, v], [u + 0.869 * q, 4.239, v], 0.132, oak)
        g.strut([u, 3.704, v], [u + 0.581 * q, 4.288, v], 0.108, cedar)
      }
    }
    lantern(g, 1.758 * s, 2.99, 9.894)
    for (const h of [0.884, 1.768]) g.box(3.018 * s, h, 9.51, 2.499, 0.138, 0.237, cedar, true)
    for (let j = 0; j <= 9; j++) g.box((1.887 + j * 0.252) * s, 1.311, 9.51, 0.154, 0.948, 0.161, oak)
  }
  g.pool(0, -1.47, 20.221, 30.18)
  g.box(0, 4.437, 9.491, 10.661, 0.461, 0.491, oak, true)
  for (let i = -6; i <= 6; i++) crown(g, i * 0.711, 4.414, 9.778, 0.144)
  g.box(0, 4.533, -1.49, 11.631, 0.315, 24.426, bark, true)
  for (const y of [4.689, 6.442]) {
    const w = 6.927,
      d = 13.714
    for (const s of [-1, 1]) {
      const a: Vec = [-w, y, d * s - 1.42],
        b: Vec = [w, y, d * s - 1.42],
        c: Vec = [4.981, y + 1.692, (d - 2.101) * s - 1.42],
        e: Vec = [-4.981, y + 1.692, (d - 2.101) * s - 1.42]
      g.surface = surface.frost
      g.quad(a, b, c, e, 0xccd2cc)
      g.quad(b, [w, y, -d * s - 1.42], [4.981, y + 1.692, (2.101 - d) * s - 1.42], c, snow)
      g.surface = surface.wood
      g.box(0, y - 0.061, d * s - 1.42, w * 2, 0.24, 0.221, cedar, true)
      g.box(w * s, y - 0.061, -1.42, 0.271, 0.24, d * 2, cedar, true)
      g.box(0, y + 0.112, d * s - 1.42, w * 2 + 0.05, 0.166, 0.273, snow, true)
      g.box(w * s, y + 0.112, -1.42, 0.293, 0.165, d * 2 + 0.013, snow, true)
    }
  }
  g.box(0, 6.22, -1.42, 10.288, 0.521, 23.91, oak)
  g.overhang(0, 5.541, -1.42, 13.592, 2.37, 27.14)
  // Narrow arched windows cut between the stacked logs along the nave.
  for (const s of [-1, 1]) {
    g.station(x + Math.cos(-0.387) * 5.161 * s, z - Math.sin(-0.387) * 5.161 * s, -0.387 + s * halfPi)
    for (const t of [-9, -5, -1, 3.5]) {
      const u = s * t
      g.box(u, 2.71, 0, 1.312, 2.05, 0.133, dark)
      g.surface = lit
      g.panel(u, 2.74, 0.073, 0.912, 1.732, undefined, 0xac612d)
      g.surface = enamel
      g.box(u, 2.74, 0.078, 0.073, 1.808, 0.083, spruce)
      g.box(u, 2.918, 0.084, 1.015, 0.071, 0.084, spruce)
    }
  }
  g.station(x, z, -0.387 + halfPi)
  roof(g, 1.39, 7.88, 0, 12.59, 5.616, 5.98, 3.741, 0.76)
  g.station(x, z, -0.387)
  g.box(0, 11.371, 6.21, 3.681, 6.388, 3.811, oak)
  for (let i = 0; i < 27; i++) g.box(0, 8.794 + 0.215 * i, 6.21, 3.758, 0.111, 3.863, 0x49382d)
  g.box(0, 14.61, 6.21, 4.382, 0.311, 4.429, cedar, true)
  g.box(0, 15.133, 6.21, 4.176, 0.748, 4.071, bark)
  for (const i of [-1, 1])
    for (const j of [-1, 0, 1]) {
      const a = 1.935 * i,
        b = 1.922 * j
      g.box(a, 16.387, 6.21 + b, 0.217, 2.74, 0.217, cedar)
      g.box(b, 16.387, 6.21 + a, 0.211, 2.74, 0.212, cedar)
      for (const k of [-1, 1]) {
        g.strut([a, 16.85, 6.21 + b], [a, 17.521, 6.21 + b + 0.55 * k], 0.104, cedar)
        g.strut([b, 16.85, 6.21 + a], [b + 0.55 * k, 17.521, 6.21 + a], 0.104, cedar)
      }
    }
  lathe(
    g,
    0,
    15.611,
    6.211,
    [
      [0.711, 0],
      [0.721, 0.121],
      [0.48, 0.29],
      [0.327, 1.126],
      [0.138, 1.311],
    ],
    0xc88b46,
    14
  )
  g.box(0, 17.785, 6.212, 5.14, 0.483, 5.16, 0x724b38, true)
  lathe(
    g,
    0,
    17.914,
    6.212,
    [
      [3.71, 0],
      [3.714, 0.123],
      [1.715, 1.221],
    ],
    0xcdd1d7,
    8
  )
  lathe(
    g,
    0,
    19.112,
    6.212,
    [
      [1.793, 0],
      [1.363, 1.07],
      [0.588, 5.428],
      [0.09, 8.47],
    ],
    0x62544b,
    8
  )
  for (let i = 0; i < 8; i++) {
    const a = (i * turn) / 4,
      point = (r: number, h: number): Vec => [Math.sin(a) * r, h, 6.211 + Math.cos(a) * r]
    g.strut(point(3.77, 18.016), point(1.812, 19.171), 0.087, snow)
    g.strut(point(1.812, 19.171), point(1.384, 20.244), 0.063, snow)
    g.strut(point(1.384, 20.244), point(0.09, 27.622), 0.055, snow)
  }
  g.box(0, 28.021, 6.21, 0.117, 2.16, 0.101, gold, true)
  g.box(0, 28.618, 6.21, 1.261, 0.119, 0.099, gold, true)
  g.reset()
}
