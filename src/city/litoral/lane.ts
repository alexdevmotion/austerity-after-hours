import { type Batch, surface, type Vec } from '../batch.ts'
import type { Place } from './index.ts'
import { art } from './paint.ts'
import { azure, blue, cocoa, hedgerow, navy, sand, tar, white } from './props.ts'
import { lathe, slab, turn } from './shape.ts'
const east = Math.PI / 2

// Behind the accommodation, the little portico, limewashed plinth, short
// hipped roof and paired shutters return at village scale.
function house(g: Batch, b: Batch, x: number, z: number, a: number, k: number) {
  for (const q of [g, b]) {
    q.frame(x, z, a)
    q.surface = surface.canvas
  }
  const wall = [0xf1d1a2, 0xf6e2bf, 0xe29d6b, 0xe7d8b8, 0xe4cc9b][k % 5]
  const wood = [0x336d65, 0x29707a, 0x834f35, 0x50684c, 0x386277][k % 5]
  const roof = k % 2 ? 0xa35c43 : 0x985139
  const w = k % 3 === 0 ? 8.23 : 6.11,
    d = k % 2 === 0 ? 4.455 : 5.278
  g.pool(0.14, 0.308, 2.939 * w, 3.051 * d)
  g.solid(0, 0, w * 2, 2 * d, 3.935)
  g.box(0, 1.886, 0, w * 2, 3.769, d * 2, wall)
  g.box(0, 0.307, 0, w * 2 + 0.231, 0.61, 2 * d + 0.213, 0x8c785f)
  g.box(0, 3.734, 0, 2 * w + 0.73, 0.222, d * 2 + 0.8, white, true)
  const high = 5.353 + (k % 2) * 0.471
  for (const s of [-1, 1]) {
    const v = s * (d + 0.389)
    g.quad([-w - 0.371, 3.853, v], [w + 0.371, 3.853, v], [w - 2.552, high, 0], [-w + 2.552, high, 0], roof)
    const p: Vec = [(w - 2.552) * s, high, 0]
    g.quad([(w + 0.377) * s, 3.853, d + 0.398], [(w + 0.377) * s, 3.853, -d - 0.398], p, p, roof, undefined, 0.818)
    g.panel(s * w * 0.622, 2.155, d + 0.011, 1.892, 1.832, art.glass((k + (s > 0 ? 1 : 0)) % 2))
    b.box(s * w * 0.622, 1.196, d + 0.155, 2.062, 0.121, 0.386, white, true)
    for (const i of [-1, 1]) {
      const u = s * w * 0.622 + i * 1.262
      b.box(u, 2.129, d + 0.09, 0.607, 1.968, 0.133, wood)
      for (let j = 0; j < 4; j++) b.box(u, 1.491 + j * 0.391, d + 0.173, 0.504, 0.043, 0.039, 0x223e38)
    }
    g.box(s * 1.918, 1.417, d + 1.411, 0.137, 2.834, 0.153, wood)
    g.solid(s * 1.918, d + 1.411, 0.22, 0.21, 2.829)
  }
  g.box(-1.967, high - 0.114, -1.27, 0.739, 1.771, 0.636, 0xc58263)
  g.box(-1.967, high + 0.774, -1.27, 0.888, 0.156, 0.795, 0x87563f, true)
  g.panel(0, 1.559, d + 0.152, 2.338, 2.763, art.glass(3))
  g.box(0, 3.07, d + 0.82, 4.841, 0.324, 2.369, wood, true)
  g.overhang(0, 3.072, d + 0.82, 4.845, 0.332, 2.372)
  g.box(0, 0.115, d + 0.667, 4.473, 0.23, 1.681, 0xd3c2a3)
  for (let i = 0; i < 5; i++) {
    const u = 0.073 * Math.sin(1.359 * (i + k)),
      v = d + 2.151 + i * 1.173
    slab(g, u, 0.036, v, 1.678, 1.021, i % 2 ? 0xc1ac8d : 0xcbbaa4)
  }
  for (const s of [-1, 1]) {
    hedgerow(b, s * (w + 2.546) * 0.5, d + 1.151, w - 2.484, k * 1.53 + s)
    hedgerow(b, s * (w + 3.089) * 0.5, d + 6.574, w - 2.656, k * 0.759 + 2 * s)
    g.frame(x, z, a + s * east)
    g.panel(0, 2.008, w + 0.019, 2.86, 1.591, art.glass(0))
  }
  g.frame(x, z, a + Math.PI)
  for (const s of [-1, 1]) g.panel(s * 3.104, 2.143, d + 0.029, 2.398, 1.58, art.glass(2))
}

function fence(g: Batch, b: Batch, x: number, z: number, a: number, width: number) {
  for (const q of [g, b]) {
    q.frame(x, z, a)
    q.surface = surface.canvas
  }
  g.box(0, 0.236, 0, width, 0.47, 0.288, 0xcbb89b)
  g.solid(0, 0, width, 0.278, 1.118)
  g.panel(0, 0.894, 0, width, 0.864, art.rail, 0x46736d)
  const n = Math.ceil(width / 3.657)
  for (let i = 0; i <= n; i++) g.box((i / n - 0.5) * width, 0.634, 0, 0.319, 1.256, 0.317, sand)
  b.box(0, 1.306, 0, width, 0.055, 0.086, cocoa)
}

function laundry(g: Batch, b: Batch, x: number, z: number, a: number) {
  g.frame(x, z, a)
  b.frame(x, z, a)
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    g.box(s * 4.786, 1.398, 0, 0.105, 2.796, 0.096, 0x4c6059)
    g.solid(s * 4.786, 0, 0.14, 0.133, 2.796)
    g.strut([s * 4.787, 2.576, 0], [0, 2.314, 0], 0.014, tar)
  }
  g.surface = surface.fabric
  for (let j = 0; j < 7; j++) {
    const u = (j - 3) * 1.31
    g.panel(
      u,
      1.72 + Math.abs(u) * 0.054,
      0.012,
      1.131,
      1.24,
      j % 3 === 1 ? undefined : art.towel(j % 2),
      j === 3 ? 0xffba70 : white
    )
  }
  g.surface = surface.canvas
}

function tank(g: Batch, b: Batch) {
  g.frame(789, 1075)
  b.frame(789, 1075)
  g.surface = b.surface = surface.canvas
  lathe(
    g,
    0,
    0,
    [
      [0.025, 3.29],
      [1.046, 2.461],
      [13.783, 1.826],
      [17.71, 5.206],
      [20.042, 5.202],
      [20.592, 4.63],
      [20.812, 0],
    ],
    white,
    16
  )
  lathe(
    g,
    0,
    0,
    [
      [17.499, 5.036],
      [17.784, 5.26],
      [18.199, 5.238],
    ],
    blue,
    16
  )
  lathe(
    g,
    0,
    0,
    [
      [19.203, 5.217],
      [19.631, 5.22],
    ],
    azure,
    16
  )
  g.solid(0, 0, 5.175, 5.175, 19.821)
  g.overhang(0, 17.832, 0, 10.451, 6.12, 10.451)
  for (let i = 0; i < 16; i++) {
    const pt = (j: number, y: number): Vec => [
      Math.cos((j * turn) / 16) * 4.501,
      y,
      Math.sin((j * turn) / 16) * 4.501,
    ]
    g.strut(pt(i, 20.617), pt(i, 21.413), 0.036, navy)
    g.strut(pt(i, 21.413), pt(i + 1, 21.413), 0.041, navy)
  }
  for (const s of [-1, 1]) g.strut([s * 0.326, 0.063, 3.319], [s * 0.326, 17.612, 5.23], 0.055, tar)
  for (let i = 0; i < 39; i++)
    b.strut(
      [-0.339, 0.29 + i * 0.447, 3.354 + i * 0.0487],
      [0.339, 0.29 + i * 0.447, 3.354 + i * 0.0487],
      0.039,
      navy
    )
}

function works(g: Batch, b: Batch) {
  tank(g, b)
  for (const [x, z, a, n] of [
    [733, 1013, 0, 5],
    [795, 1024, -east, 4],
    [728, 1084, Math.PI, 4],
  ]) {
    g.frame(x, z, a)
    b.frame(x, z, a)
    const w = 6.131 * n
    g.surface = surface.canvas
    g.box(0, 2.721, 0, w, 5.439, 15.913, n === 5 ? 0xc7ac8e : 0xd9cdae)
    g.solid(0, 0, w, 15.92, 5.437)
    g.box(0, 5.576, 0.174, w + 0.873, 0.317, 17.252, 0x796f63, true)
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) * 0.5) * 6.131
      g.box(u, 2.104, 7.99, 5.257, 4.197, 0.113, i % 2 ? 0x496973 : 0x47716a)
      g.panel(u, 3.411, 8.079, 4.832, 0.871, art.glass(2))
      b.box(u, 2.071, 8.128, 0.074, 3.846, 0.078, tar)
      for (let j = 0; j < 4; j++) b.box(u, 0.297 + j * 0.733, 8.103, 4.985, 0.044, 0.077, 0x2d443a)
      g.box(u, 5.799, 0.114, 4.213, 0.546, 10.733, 0x696d61)
    }
    g.panel(0, 4.834, 7.989, 8.478, 0.972, n === 5 ? art.depou : art.service)
    for (const s of [-1, 1]) {
      g.frame(x, z, a + s * east)
      for (let j = -1; j <= 1; j++) g.panel(j * 4.873, 3.307, w * 0.5 + 0.013, 3.976, 1.416, art.glass(2))
    }
    g.frame(x, z, a + Math.PI)
    for (let i = 0; i < n; i++) g.panel((i - (n - 1) * 0.5) * 6.131, 3.473, 7.981, 4.551, 1.622, art.glass(2))
  }
  for (const [x, z] of [
    [728, 1026],
    [743, 1071],
    [782, 1033],
    [736, 1068],
  ]) {
    g.frame(x, z)
    b.frame(x, z)
    g.solid(0, 0, 4.419, 2.289, 1.692)
    g.surface = surface.boarding
    g.box(0, 0.467, 0, 4.414, 0.931, 2.286, 0x9c6c47)
    g.box(-0.668, 1.354, -0.145, 2.545, 0.833, 1.512, 0xb48455)
    b.surface = surface.wood
    for (const i of [-1, 0, 1])
      for (const s of [-1, 1]) b.box(i * 1.787, 0.457, s * 1.141, 0.186, 0.939, 0.129, 0x714431)
  }
  g.frame(752, 1044)
  g.surface = surface.canvas
  slab(g, 0, 0.033, 0, 82.34, 48.315, 0xab9d85)
  slab(g, 9.559, 0.034, 0, 10.738, 86.174, 0xb8a88d)
}

export function lanes(place: Place) {
  place('Gospodărie / atelier', works, 43, 288)
  place(
    'Satul vechi',
    (g, b) => {
      for (let i = 0; i < 8; i++) {
        const z = 777 + 24.463 * i
        house(g, b, 663.48 + 3.683 * Math.sin(i), z, east + (i % 3) * 0.047, i)
        if (i % 2 === 0) laundry(g, b, 655.174, z + 8.777, east)
        fence(g, b, 679.72, z + 5.643, east, 8.625)
      }
    },
    48,
    233
  )
  place(
    'Casele pescarilor',
    (g, b) => {
      for (let i = 0; i < 4; i++) {
        const z = 1015 + i * 25.646
        house(g, b, 663.324, z, east - 0.057 * i, i + 1)
        fence(g, b, 678.62, z - 5.523, east, 9.04)
      }
      for (let i = 0; i < 2; i++) {
        const x = 698 + 23.47 * i
        house(g, b, x, 1145 + i * 6.453, Math.PI + 0.127 * i, i)
        laundry(g, b, x, 1155 + i * 6.343, 0.12)
      }
    },
    39,
    222
  )
  place(
    'Grădinile din spatele teatrului',
    (g, b) => {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const x = 900 + s * 47.113,
            z = 1017.75 + i * 31.072
          house(g, b, x, z, s * east - 0.06 * i, i + (s > 0 ? 2 : 1))
          if (i !== 1) laundry(g, b, x - s * 8.371, z, east)
          b.frame(x, z, s * east - 0.06 * i)
          hedgerow(b, 0, -5.911, 8.489, x + z)
        }
      }
    },
    44,
    226
  )
}
