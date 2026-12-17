import { type Batch, surface, type Vec } from '../batch.ts'
import type { Place } from './index.ts'
import { art } from './paint.ts'
import { azure, bed, blue, hedgerow, coral, sand, table, tar, white } from './props.ts'
import { slab } from './shape.ts'

const trim = [azure, 0x68a47b, 0xc17a44, 0x417c7d, 0xc2523b, 0xe39c4d]
const east = Math.PI / 2

function roof(g: Batch, w: number, d: number, lo: number, up: number, z: number, paint: number) {
  for (const s of [-1, 1]) {
    const a: Vec = [s * w, lo, z + d],
      b: Vec = [0, up, z + d]
    g.quad(a, b, [0, up, z - d], [s * w, lo, z - d], paint)
    g.quad(a, b, [0, up - 0.171, z + d], [s * w, lo - 0.171, z + d], white)
    for (const k of [-1, 1]) {
      const v = z + k * d * 0.814
      g.quad([s * (w - 0.24), lo - 0.082, v], [0, lo - 0.082, v], [0, up - 0.063, v], [0, up - 0.063, v], sand)
    }
  }
}

// Paired holiday rooms under one shallow gable. The deep loggia,
// shutter colour and white return walls are prominent in 1982 views.
function villa(g: Batch, b: Batch, x: number, z: number, a: number, n: number) {
  for (const q of [g, b]) {
    q.frame(x, z, a)
    q.surface = surface.canvas
  }
  const enamel = trim[n % trim.length]
  g.box(0, 1.473, -0.861, 10.367, 2.947, 6.127, 0xe8cda7)
  g.solid(0, -0.861, 10.367, 6.127, 2.947)
  g.box(0, 0.149, 2.993, 10.36, 0.299, 2.262, white)
  g.solid(0, 3.874, 10.36, 0.428, 0.369)
  g.overhang(0, 3.413, 1.787, 10.83, 1.36, 5.302)
  roof(g, 5.48, 4.527, 3.052, 4.291, 0.021, n % 3 ? 0xb86c50 : 0x9b8067)
  for (const s of [-1, 1]) {
    g.box(s * 5.042, 1.477, 3.091, 0.275, 2.979, 2.021, white)
    g.box(s * 4.29, 1.463, 4.015, 0.716, 2.928, 0.191, white)
    g.solid(s * 5.042, 3.091, 0.275, 2.021, 3.11)
    g.panel(s * 1.336, 1.56, 2.225, 1.969, 2.317, art.glass(3))
    g.panel(s * 3.432, 1.715, 2.223, 2.073, 1.711, art.glass(n % 4 === 0 && s === 1 ? 1 : 0))
    b.box(s * 4.617, 1.631, 2.333, 0.34, 2.413, 0.127, enamel)
    b.box(s * 3.48, 0.826, 2.412, 2.127, 0.116, 0.483, white)
    b.box(s * 2.554, 0.524, 3.927, 3.972, 0.171, 0.144, enamel)
    for (const c of [-1, 1]) b.box(s * 2.826 + c * 0.794, 0.366, 3.937, 0.137, 0.339, 0.127, sand)
    if (s === 1 || n % 2 === 0) {
      b.box(s * 3.041, 0.739, 3.308, 0.83, 0.069, 0.535, sand, true)
      b.box(s * 3.041, 0.503, 3.308, 0.081, 0.423, 0.08, tar)
    }
    if (s < 0 && n % 3 !== 0) {
      b.surface = surface.fabric
      b.panel(s * 2.908, 1.869, 3.749, 1.063, 1.388, art.towel(n % 2))
      b.surface = surface.canvas
      b.strut([s * 0.131, 2.536, 3.754], [s * 4.933, 2.536, 3.755], 0.012, white)
    }
  }
  g.box(0, 1.66, 3.688, 0.451, 3.253, 0.972, white)
  g.solid(0, 3.683, 0.467, 0.982, 3.282)
  for (let i = 0; i < 5; i++) slab(b, 0.28 * Math.sin(i * 3.31), 0.036, 4.863 + i * 1.062, 1.341, 0.897, 0xd1c9aa)
  for (const s of [-1, 1]) hedgerow(b, 3.717 * s, 5.451, 4.821, n + 2.458 * s)
  for (const s of [-1, 1]) {
    g.frame(x, z, a + s * east)
    g.panel(s * 0.96, 1.741, 5.197, 2.04, 1.437, art.glass(0))
    b.frame(x, z, a + s * east)
    for (const d of [-1, 1]) b.box(s * 0.96 + d * 1.253, 1.745, 5.221, 0.394, 1.493, 0.075, enamel)
  }
  g.frame(x, z, a + Math.PI)
  for (const f of [-1, 1]) g.panel(f * 2.712, 1.836, 3.936, 2.541, 1.262, art.glass(2))
}

function hotel(g: Batch, b: Batch, x: number, z: number, a: number, n: number, count: number, levels: number) {
  const step = 3.149,
    w = count * step,
    h = 3.034 * levels
  const enamel = trim[n % trim.length]
  for (const q of [g, b]) {
    q.frame(x, z, a)
    q.surface = surface.canvas
  }
  g.box(0, h / 2, 0, w, h, 10.698, 0x805642)
  g.solid(0, 0, w, 10.698, h)
  g.box(0, h + 0.153, 0.727, w + 1.339, 0.443, 13.093, white, true)
  g.box(0, h + 0.501, -0.259, w * 0.773, 0.349, 8.064, sand)
  g.overhang(0, h / 2 + 1.54, 6.246, w, h - 2.624, 1.942)
  for (let j = 0; j < levels; j++) {
    const y = 3.034 * j
    g.box(0, y + 0.116, 6.144, w + 0.437, 0.218, 1.977, white, true)
    g.box(0, y + 0.697, 7.011, w + 0.407, j === 0 ? 0.735 : 0.427, 0.149, j === 0 ? enamel : white)
    if (j) {
      g.box(0, y + 0.967, 7.042, w + 0.437, 0.082, 0.124, tar, true)
      g.panel(0, y + 0.611, 7.003, w, 0.764, art.rail)
    } else g.solid(0, 6.838, w, 0.373, 0.924)
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) * 0.5) * step
      g.panel(u, y + 1.572, 5.371, 3.023, 2.651, art.glass((i + 2 * j + n) % 7 < 2 ? 1 : 0))
      b.box(u - 1.506, y + 1.548, 5.457, 0.093, 2.896, 0.297, white)
      if ((i + j) % 3 === 0) {
        b.surface = surface.fabric
        b.panel(u + 0.391, y + 0.766, 7.148, 0.814, 0.817, art.towel((i + j + n) % 2))
        b.surface = surface.canvas
      }
    }
  }
  for (let i = 0; i <= count; i++) {
    const u = (i - count * 0.5) * step
    g.box(u, h / 2, 6.065, 0.128, h, 1.511, enamel)
    if (i === 0 || i === count) g.box(u, h * 0.5, -0.106, 0.379, h + 0.237, 11.38, white)
    b.box(u, h + 0.11, 7.013, 0.185, 0.411, 0.531, white)
  }
  for (const s of [-1, 1]) {
    g.frame(x, z, a + s * east)
    g.box(0, h * 0.5, w * 0.5 + 0.197, 2.718, h, 0.271, enamel)
    for (let i = 0; i < levels; i++) g.panel(0, 1.525 + i * 3.034, w / 2 + 0.356, 1.699, 1.429, art.glass(2))
  }
  g.frame(x, z, a + Math.PI)
  for (let j = 0; j < levels; j++) {
    const y = j * 3.034
    g.box(0, y + 0.62, 5.352, w + 0.367, 1.24, 0.281, white)
    g.box(0, y + 2.874, 5.361, w + 0.444, 0.369, 0.376, sand)
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) * 0.5) * step
      g.panel(u, y + 1.967, 5.373, 2.802, 1.449, art.glass(2))
    }
  }
  g.box(0, h * 0.5, 6.596, 5.011, h + 0.117, 2.822, white)
  g.solid(0, 6.596, 5.011, 2.82, h)
  g.panel(0, 1.462, 8.032, 2.782, 2.761, art.glass(3))
  g.box(0, 2.978, 8.623, 6.292, 0.294, 2.874, enamel, true)
  g.overhang(0, 2.978, 8.624, 6.292, 0.314, 2.874)
  for (let j = 1; j < levels; j++) g.panel(0, j * 3.034 + 1.563, 8.022, 2.531, 1.442, art.glass(2))
}

function pavilion(g: Batch, b: Batch, x: number, z: number, n: number) {
  g.frame(x, z)
  b.frame(x, z)
  g.surface = b.surface = surface.canvas
  const shade = trim[n % 6]
  g.box(0, 1.668, 0, 20.873, 3.33, 9.434, 0xd3c09d)
  g.solid(0, 0, 20.873, 9.434, 3.33)
  g.box(0, 3.418, 0.866, 21.749, 0.238, 12.267, white, true)
  g.overhang(0, 3.418, 5.419, 21.749, 0.238, 3.267)
  for (const s of [-1, 1]) {
    const f = s === 1 ? 0 : Math.PI
    g.frame(x, z, f)
    b.frame(x, z, f)
    for (let j = 0; j < 5; j++) {
      const u = (j - 2) * 4.179
      g.box(u, 1.417, 4.798, 4.169, 2.864, 0.217, shade)
      g.panel(u - 0.777, 1.489, 4.937, 2.111, 2.657, art.glass(j % 4 === 0 ? 1 : 3))
      g.panel(u + 1.179, 1.761, 4.938, 1.317, 1.547, art.glass(0))
      if (s === 1) for (let k = 0; k < 4; k++) slab(b, u - 0.818, 0.037, 5.52 + k * 0.954, 1.132, 0.823, 0xd3c3a7)
    }
    for (let i = 0; i <= 5; i++) {
      const u = (i - 2.5) * 4.17
      const end = s === 1 ? 6.957 : 5.371
      const mid: Vec = [u, 1.45, end - 0.421]
      const wing: Vec = [u, 3.437, end + 0.49]
      const foot: Vec = [u, 0.043, end - 0.192]
      const at = (p: Vec, m: number): Vec => [p[0], p[1], p[2] + m]
      g.quad(foot, mid, at(mid, -1.23), at(foot, -1.452), white)
      g.quad(mid, wing, at(wing, -2.09), at(mid, -1.23), white)
      for (const [a, d] of [
        [foot, mid],
        [mid, wing],
      ]) {
        const q = (p: Vec): Vec => [p[0] + 0.149, p[1], p[2]]
        g.quad(a, d, q(d), q(a), white)
      }
      g.solid(u, (end + 4.83) * 0.5, 0.165, end - 4.831, 3.236)
    }
  }
}

export function lodging(place: Place) {
  place(
    'Vilele din grădină',
    (g, b) => {
      for (let i = 0; i < 4; i++)
        villa(g, b, 852 + i * 23.782, 761 + 3.263 * Math.sin(i * 3.82), -0.15 + i * 0.109, i)
      for (let i = 0; i < 4; i++)
        villa(g, b, 855 + i * 21.622, 796 + 3.539 * Math.cos(i * 3.536), Math.PI + 0.177 * Math.cos(i), i + 2)
    },
    51,
    222
  )
  place(
    'Minihotel',
    (g, b) => {
      hotel(g, b, 864, 714, 0, 1, 13, 3)
      hotel(g, b, 936, 716, 0, 3, 14, 3)
      hotel(g, b, 959, 787, east, 0, 18, 3)
      for (let i = 0; i < 5; i++) {
        g.frame(854 + i * 23, 740)
        bed(g, 0, 0, 5.418, 1.148, i % 2 ? 0xeed99c : 0xfffcee)
      }
    },
    52
  )
  place(
    'Vile la malul mării',
    (g, b) => {
      pavilion(g, b, 1014, 682, 0)
      pavilion(g, b, 1014, 708, 1)
      pavilion(g, b, 1014, 734, 2)
      for (const z of [693, 719, 744]) {
        g.frame(1012, z)
        b.frame(1012, z)
        bed(g, 0, 0, 11.745, 0.724)
        table(g, b, -8, 0.29, coral)
        table(g, b, 8, 0.29, blue)
      }
    },
    46,
    236
  )
  place(
    'Vilele falezei nordice',
    (g, b) => {
      for (let i = 0; i < 6; i++)
        villa(g, b, 775 + 31.748 * i, 647 + 8.772 * Math.sin(i), 0.318 * Math.cos(i), i + 3)
      hotel(g, b, 908, 666, 0, 4, 11, 2)
    },
    36,
    223
  )
  place(
    'Pavilioanele de sud',
    (g, b) => {
      hotel(g, b, 775, 1148, Math.PI, 0, 15, 2)
      for (let i = 0; i < 3; i++) pavilion(g, b, 847 + i * 48.81, 1147 + 6.101 * Math.sin(i), i + 4)
      for (let i = 0; i < 3; i++) villa(g, b, 968 + i * 24.72, 1142 + 1.321 * i, Math.PI - 0.144 * i, i + 1)
    },
    45,
    221
  )
}
