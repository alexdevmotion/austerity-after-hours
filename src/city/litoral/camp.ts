import { type Batch, surface, type Vec } from '../batch.ts'
import { art } from './paint.ts'
import {
  awning,
  azure,
  bed,
  bench,
  blue,
  hedgerow,
  cocoa,
  coral,
  lantern,
  navy,
  pennants,
  sand,
  table,
  white,
} from './props.ts'
import { slab } from './shape.ts'
import type { Place } from './index.ts'

const cyan = 0x498aa3
function tent(g: Batch, b: Batch, x: number, z: number, yaw: number, n: number) {
  for (const q of [g, b]) {
    q.frame(x, z, yaw)
    q.surface = surface.canvas
  }
  const low = 0.655,
    high = 2.541,
    w = 2.451,
    d = 2.579
  const cloth = [0x287395, 0x296285, 0x527f98, 0x426880][n % 4]
  g.pool(0.12, 0.217, 8.231, 8.534)
  g.solid(0, 0, 4.761, 5.08, 2.351)
  for (const s of [-1, 1]) {
    const f = s * w,
      v = s * d
    g.quad([f, 0.049, -d], [f, 0.049, d], [f, low, d], [f, low, -d], navy)
    g.quad([f, low, -d - 0.099], [f, low, d + 0.233], [0, high, d + 0.233], [0, high, -d - 0.099], cloth)
    g.quad([-w, 0.049, v], [w, 0.049, v], [w, low, v], [-w, low, v], cloth)
    const peak: Vec = [0, high, v]
    g.quad([-w, low, v], [w, low, v], peak, peak, cloth)
    const u = s * 1.438
    b.strut([0, high + 0.022, u], [f, low, u], 0.028, white)
    for (const j of [-1, 1]) {
      const peg: Vec = [s * 3.296, 0.026, j * 3.032]
      b.strut([f, low, j * d], peg, 0.016, sand)
      b.box(peg[0], 0.088, peg[2], 0.062, 0.172, 0.074, cocoa)
    }
  }
  g.panel(0, 0.761, d + 0.023, 1.614, 1.413, undefined, 0x172b33)
  g.quad(
    [-0.812, 1.453, d + 0.023],
    [0.812, 1.453, d + 0.023],
    [0, 2.277, d + 0.022],
    [0, 2.277, d + 0.022],
    0x172b33
  )
  for (const s of [-1, 1]) {
    const tip: Vec = [0, 2.269, d + 0.043]
    g.quad([s * 0.674, 0.05, d + 0.123], [s * 1.013, 0.051, d + 0.113], tip, tip, cyan)
  }
  b.strut([0, high + 0.013, -d - 0.126], [0, high + 0.013, d + 0.285], 0.029, sand)
  b.strut([0, 2.211, d + 0.078], [0, 0.049, d + 0.081], 0.028, cocoa)
  b.box(-1.11, 0.162, d + 0.271, 0.613, 0.246, 0.548, 0x8c5636)
  b.box(-1.11, 0.162, d + 0.281, 0.058, 0.259, 0.556, 0xf7a041)
}

function chalet(g: Batch, b: Batch, x: number, z: number, yaw: number, n: number) {
  g.frame(x, z, yaw)
  b.frame(x, z, yaw)
  const tint = n % 2 === 0 ? 0xaf7850 : 0xc39163
  g.surface = surface.vertical
  g.solid(0, 0, 5.772, 6.53, 3.226)
  g.pool(0, 0.122, 8.631, 9.21)
  g.box(0, 1.419, 0, 5.842, 2.832, 6.587, tint)
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    const tip: Vec = [0, 4.462, s * 3.316]
    g.quad([-2.93, 2.817, s * 3.316], [2.93, 2.817, s * 3.316], tip, tip, tint)
    const u = s * 3.337
    g.quad(
      [u, 2.687, -3.695],
      [u, 2.687, 4.425],
      [0, 4.483, 4.425],
      [0, 4.483, -3.695],
      n % 3 === 0 ? 0x397c73 : 0x9b4838
    )
    g.strut([u, 2.67, 4.425], [0, 4.489, 4.425], 0.084, white)
    g.box(s * 2.613, 1.437, 4.066, 0.114, 2.877, 0.116, cocoa)
    g.solid(s * 2.613, 4.066, 0.165, 0.161, 2.876)
    b.box(s * 2.605, 0.514, 3.708, 0.116, 0.094, 0.788, white)
  }
  g.panel(-1.364, 1.314, 3.311, 1.763, 2.442, art.glass(3))
  g.panel(1.217, 1.756, 3.313, 2.106, 1.369, art.glass(n % 2 ? 1 : 0))
  b.box(1.217, 1.041, 3.454, 2.221, 0.082, 0.241, white)
  b.surface = surface.fabric
  b.panel(1.973, 1.989, 4.042, 0.585, 0.966, art.towel(n % 2))
  b.surface = surface.canvas
  b.strut([-2.595, 2.456, 4.046], [2.611, 2.46, 4.045], 0.014, sand)
  hedgerow(b, 1.558, 4.831, 3.28, n)
  for (let j = 0; j < 4; j++) slab(b, -1.341, 0.035, 4.819 + j * 1.104, 1.437, 0.963, 0xccbfa4)
  for (const s of [-1, 1]) {
    g.frame(x, z, yaw + (s * Math.PI) / 2)
    g.panel(-0.253, 1.543, 2.938, 2.176, 1.437, art.glass(n % 3 === 0 ? 0 : 2))
  }
}

function refectory(g: Batch, b: Batch) {
  g.frame(761, 713)
  b.frame(761, 713)
  g.surface = b.surface = surface.canvas
  g.box(0, 2.017, 0, 48.811, 3.986, 16.391, 0xd3be96)
  g.solid(0, 0, 48.811, 16.391, 3.986)
  g.box(0, 4.097, 0.763, 50.622, 0.385, 19.442, white, true)
  g.overhang(0, 4.096, 0.763, 50.622, 0.392, 19.442)
  g.box(0, 4.827, -0.749, 35.131, 1.239, 13.096, 0x846a54)
  g.box(0, 5.427, -0.749, 35.988, 0.204, 14.431, white)
  g.box(18.533, 5.567, -3.824, 2.581, 3.534, 2.411, peach)
  for (let i = -6; i <= 6; i++) {
    const u = i * 3.741
    g.panel(u, 1.982, 8.237, 3.524, 3.237, art.glass(i === 0 ? 3 : i % 3 === 0 ? 1 : 2))
    if (i % 2 !== 0) {
      g.box(u, 1.952, 10.024, 0.238, 3.917, 0.247, white)
      g.solid(u, 10.024, 0.268, 0.268, 3.929)
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) table(g, b, (6.91 + i * 4.144) * s, 13.203, azure)
    bed(g, s * 14.19, 15.137, 16.74, 0.973)
  }
  awning(g, 0, 3.903, 10.217, 9.417, 1.692, coral)
  g.panel(0, 4.579, 10.508, 6.667, 1.07, art.kitchen)
  g.frame(761, 713, Math.PI)
  for (let i = -6; i <= 6; i++) g.panel(i * 3.637, 2.159, 8.212, 3.161, 1.83, art.glass(i % 5 === 0 ? 3 : 2))
}
const peach = 0xce9b70

function common(g: Batch, b: Batch) {
  refectory(g, b)
  g.frame(760, 818)
  b.frame(760, 818)
  g.surface = b.surface = surface.canvas
  for (const s of [-1, 1]) {
    g.box(s * 5.818, 2.234, 0, 0.539, 4.495, 0.521, blue)
    g.solid(s * 5.818, 0, 0.594, 0.592, 4.49)
    g.box(s * 5.818, 0.481, 0, 0.723, 0.963, 0.756, white)
    g.box(s * 5.818, 4.58, 0, 0.108, 3.18, 0.117, navy)
    for (let i = 0; i < 3; i++) g.box(s * 5.818, 2.335 + 0.264 * i, 0, 0.544, 0.116, 0.535, white)
    const u = s * 11.927
    g.box(u, 1.116, 0, 10.181, 0.217, 0.151, navy)
    g.box(u, 0.339, 0, 10.181, 0.129, 0.143, blue)
    g.solid(u, 0, 10.181, 0.144, 1.197)
    for (let i = 0; i <= 6; i++) b.box(u + (i - 3) * 1.613, 0.616, 0, 0.108, 1.227, 0.113, white)
    bed(g, u, 1.261, 8.34, 1.341)
  }
  g.box(0, 4.274, 0, 12.566, 1.48, 0.271, white, true)
  g.panel(0, 4.287, 0.155, 12.299, 1.284, art.camp)
  g.overhang(0, 4.274, 0, 12.566, 1.48, 0.271)
  pennants(b, [-5.802, 6.138, 0], [5.802, 6.138, 0], 0.94)
  for (let i = 0; i < 51; i++) slab(g, 0, 0.031, 5.838 - i * 1.98, 3.762, 1.925, i % 3 ? 0xc6b796 : 0xc7bba3)
  for (const d of [-27.018, -42.673, -58.527, -74.26])
    for (const s of [-1, 1]) slab(g, 22.603 * s, 0.033, d, 41.28, 1.798, 0xc0ad8e)
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      lantern(g, 760 + s * 3.452, 806.148 - i * 33.171)
      bench(g, 760 + s * 4.565, 801.675 - i * 33.171, (-s * Math.PI) / 2, blue)
    }
}

export function camping(place: Place) {
  place(
    'Tabăra Albastră',
    (g, b) => {
      for (let n = 0; n < 3; n++)
        for (const s of [-1, 1])
          for (let i = 0; i < 4; i++)
            tent(
              g,
              b,
              760 + (13.072 + 10.385 * i) * s,
              739.792 + 15.937 * n + 0.371 * Math.sin(i),
              n % 2 ? Math.PI - 0.029 : 0.05 * s,
              n + i
            )
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) chalet(g, b, 760 + s * (13.996 + i * 10.089), 798.735 + (i % 2), s * 0.13, i)
    },
    51,
    235
  )
  place('Cantină și poartă', common, 41, 227)
}
