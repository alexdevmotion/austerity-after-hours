import { entrances, inside } from '../../../carpati/places.ts'
import { terraces } from '../../../carpati/terrain.ts'
import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { lathe, slab } from '../../../city/litoral/shape.ts'
import { art } from './art.ts'
import {
  bone,
  dark,
  desk,
  guardRail,
  iron,
  lamp,
  ledger,
  masonry,
  paving,
  red,
  sign,
  slate,
  telephone,
  window,
  zinc,
} from './fixtures.ts'
import { bench, lampPost, tricolor } from './forecourts.ts'
import { planter } from './architecture.ts'
import type { Lot } from './lots.ts'

const verdigris = 0x42655d,
  signal = 0xd69539,
  stone = 0xb6b8a5

function switchboard(g: Batch, f: Batch, r: Batch) {
  g.surface = surface.render
  g.box(0, 1.977, -9.491, 15.278, 3.954, 0.366, stone)
  g.solid(0, -9.491, 15.28, 0.366, 3.96, 'concrete')
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = s * (3.548 + i * 1.272)
      g.box(x, 1.572, -8.897, 1.246, 3.088, 0.791, i % 2 ? 0x718476 : 0x567160)
      g.solid(x, -8.899, 1.25, 0.858, 3.12, 'iron')
      f.box(x, 2.316, -8.487, 1.092, 1.332, 0.042, 0x35463f)
      f.panel(x, 2.322, -8.459, 1.026, 1.239, art.louvres)
      f.box(x, 0.381, -8.462, 1.179, 0.241, 0.077, 0x344c47)
      f.box(x, 0.843, -8.467, 1.176, 0.621, 0.079, 0x42594e)
      for (let j = 0; j < 3; j++) {
        r.box(x - 0.389 + 0.382 * j, 1.418, -8.432, 0.294, 0.252, 0.108, bone)
        r.panel(x - 0.389 + 0.382 * j, 1.419, -8.371, 0.206, 0.206, art.hydraulic)
      }
      r.box(x + 0.373, 0.778, -8.386, 0.038, 0.227, 0.098, slate)
      r.box(x, 3.151, -8.816, 0.184, 0.131, 0.207, iron)
      r.surface = i === 2 ? surface.light : surface.canvas
      r.box(x, 3.283, -8.816, 0.126, 0.165, 0.144, i === 2 ? 0xff7c28 : red)
      r.surface = surface.canvas
    }
    sign(f, s * 5.451, 2.288, -8.253, 1.239, 0.32, art.voltage)
  }
  g.box(0, 1.867, -9.048, 5.619, 3.614, 0.537, iron)
  g.panel(0, 1.951, -8.762, 5.461, 3.278, art.circuits)
  for (const s of [-1, 1]) {
    g.box(s * 2.821, 1.909, -8.839, 0.08, 3.512, 0.391, zinc)
    f.box(0, 1.901 + s * 1.688, -8.797, 5.778, 0.079, 0.126, bone)
  }
  for (let i = 0; i < 4; i++) {
    const x = -2.072 + i * 1.379
    r.surface = surface.light
    r.box(x, 2.182, -8.749, 0.067, 0.067, 0.035, i === 1 ? 0xff5132 : 0xb1de5f)
    r.box(x + 0.275, 1.459, -8.743, 0.057, 0.058, 0.039, 0xf5c758)
  }
  r.surface = surface.canvas
  g.solid(0, -9.052, 5.619, 0.537, 3.742, 'iron')
  desk(g, 0, -6.826, 5.941, verdigris)
  sign(f, 0, 0.554, -6.413, 1.811, 0.446, art.dispatch, bone)
  telephone(r, 1.086, -6.943, 1.069, red)
  ledger(r, -0.814, -6.811)
  for (const s of [-1, 1]) {
    const x = s * 2.162
    r.box(x, 1.164, -6.947, 1.144, 0.188, 0.31, 0x697568)
    r.box(x, 1.244, -7.101, 1.165, 0.286, 0.055, 0x3e5548)
    for (const n of [-1, 0, 1]) {
      const u = x + n * 0.33
      r.box(u, 1.145, -6.758, 0.231, 0.159, 0.079, dark)
      r.panel(u, 1.151, -6.716, 0.14, 0.123, art.hydraulic)
      r.box(u, 1.101, -6.559, 0.136, 0.065, 0.132, n === 0 ? red : iron)
      r.box(u, 1.163, -6.563, 0.036, 0.089, 0.036, bone)
    }
  }
}

function ribs(g: Batch, f: Batch) {
  const cream = 0xd4cbb0
  g.surface = surface.render
  g.box(0, 4.099, -4.333, 18.897, 0.45, 13.366, cream, true)
  g.overhang(0, 4.099, -4.333, 18.897, 0.45, 13.366)
  g.box(0, 4.332, -4.336, 19.112, 0.105, 13.559, zinc, true)
  g.box(-1.043, 4.767, -4.72, 13.355, 0.876, 8.927, 0x5c655c)
  const center = inside(entrances.hydro, -1.043, 4.72)
  // The cantilevered watch room splays out at the top. Its ribbon
  // glazing continues around all four corners under the concrete cap.
  for (let i = 0; i < 4; i++) {
    const a = inside(center, 0, 0, i * Math.PI * 0.5)
    for (const b of [g, f]) b.frame(a.x, a.z, a.yaw)
    const w = i % 2 ? 8.895 : 13.338,
      z = (i % 2 ? 13.354 : 8.948) / 2
    const n = i % 2 ? 6 : 9
    const edge = (u: number, t: number): Vec => [(w + 1.131 * t) * (u / n - 0.5), 5.099 + t * 2.214, z + 0.57 * t]
    for (let j = 0; j < n; j++) {
      g.surface = surface.canvas
      g.quad(
        edge(j, 0),
        edge(j + 1, 0),
        edge(j + 1, 1),
        edge(j, 1),
        0xd7e9e9,
        art.glass((i * 3 + j) % 7 === 0),
        0.67
      )
      g.strut(edge(j, 0), edge(j, 1), 0.064, iron)
      f.strut(edge(j, 0.742), edge(j + 1, 0.742), 0.032, bone)
    }
    g.strut(edge(n, 0), edge(n, 1), 0.064, iron)
    g.box(0, 5.082, z + 0.079, w + 0.139, 0.143, 0.264, bone, true)
    g.box(0, 7.236, z + 0.644, w + 1.431, 0.154, 0.211, signal, true)
  }
  const p = entrances.hydro
  for (const b of [g, f]) b.frame(p.x, p.z, p.yaw)
  g.surface = surface.render
  g.box(-1.043, 7.532, -4.716, 16.104, 0.391, 11.603, cream, true)
  g.box(-1.043, 7.791, -4.716, 16.161, 0.118, 11.669, zinc, true)
  g.box(6.39, 4.127, -5.148, 2.374, 9.102, 8.326, 0x9f7756)
  g.box(6.39, 8.716, -5.148, 2.606, 0.206, 8.606, bone, true)
  g.solid(6.39, -5.148, 2.374, 8.326, 8.806, 'concrete')
  for (let i = 0; i < 7; i++) {
    g.box(5.41 + 0.322 * i, 5.8, -0.824, 0.149, 5.087, 0.341, bone)
  }
  f.panel(6.328, 5.833, -0.618, 1.319, 1.326, art.clock)
  sign(g, -1.082, 4.081, 2.449, 9.911, 1.512, art.vidraru, bone)
  for (const x of [-7.581, 4.894]) {
    g.surface = surface.render
    g.box(x, 1.959, 1.858, 0.627, 3.918, 0.711, cream)
    g.solid(x, 1.858, 0.627, 0.711, 3.926, 'concrete')
    g.pool(x, 1.858, 1.87, 1.894)
    f.box(x, 0.41, 1.858, 0.688, 0.793, 0.806, iron)
    f.box(x, 0.841, 1.858, 0.695, 0.132, 0.812, signal)
  }
  for (const k of [-1, 1]) {
    const x = k < 0 ? -4.702 : 4.449,
      w = k < 0 ? 5.708 : 5.203
    g.surface = surface.render
    g.box(x, 1.922, -0.196, w, 3.833, 0.413, 0xb7b199)
    g.solid(x, -0.196, w, 0.418, 3.833, 'concrete')
    masonry(g, x, 0.556, 0.021, w, 1.053)
    window(g, x, 2.236, 0.051, w - 0.327, 1.839, verdigris, k === 1, 4)
    planter(f, x, 1.063, 0.255, 2.746)
    f.box(x, 1.289, 0.321, 3.102, 0.088, 0.321, zinc)
  }
  g.box(0, 3.51, -0.188, 4.214, 0.671, 0.421, cream, true)
  g.overhang(0, 3.51, -0.188, 4.214, 0.671, 0.421)
  sign(f, 0, 3.105, 0.112, 2.385, 0.57, art.operator)
  // Transmitters and a narrow ladder up to the watch room aerial.
  g.surface = surface.metal
  g.box(6.313, 11.67, -4.752, 0.139, 5.992, 0.142, iron)
  for (const s of [-1, 1])
    g.strut([6.314, 13.141, -4.752], [6.313 + s * 1.02, 8.718, -4.751 + s * 3.22], 0.025, iron)
  for (let i = 0; i < 4; i++) g.box(6.313, 12.631 + i * 0.492, -4.752, 2.493 - 0.296 * i, 0.054, 0.06, slate)
  g.surface = surface.beacon
  g.box(6.313, 14.689, -4.752, 0.213, 0.226, 0.221, red)
}

function transformer(lot: Lot) {
  const p = inside(terraces.dam, 22.764, 31, -0.27)
  lot(
    'Vidraru / transformator',
    p,
    terraces.dam.y,
    (g, f) => {
      g.surface = surface.render
      g.box(0, 0.193, 0, 11.66, 0.366, 7.355, stone)
      g.solid(0, 0, 11.674, 7.379, 3.725, 'iron')
      g.pool(0, 0, 16.928, 10.367)
      for (const x of [-2.848, 2.848]) {
        g.surface = surface.metal
        g.box(x, 1.737, 0, 3.777, 2.767, 3.176, 0x596668)
        g.box(x, 3.159, 0, 3.94, 0.298, 3.369, slate)
        g.box(x, 3.402, 0, 3.749, 0.196, 3.18, iron)
        g.box(x, 3.15, -1.113, 3.894, 0.825, 0.936, 0x516059)
        for (let i = 0; i < 10; i++) g.box(x - 1.773 + i * 0.401, 1.816, 1.732, 0.186, 2.217, 0.568, 0x8a9487)
        for (let j = -1; j <= 1; j++) {
          const u = x + j * 1.284
          g.surface = surface.canvas
          lathe(
            g,
            u,
            0.651,
            [
              [3.397, 0.144],
              [4.592, 0.109],
              [4.813, 0.087],
            ],
            0x684338,
            8
          )
          for (let i = 0; i < 6; i++)
            lathe(
              f,
              u,
              0.651,
              [
                [3.521 + i * 0.175, 0.187],
                [3.589 + i * 0.175, 0.203],
                [3.677 + i * 0.175, 0.109],
              ],
              0x945536,
              8
            )
          g.strut([u, 4.79, 0.65], [u, 5.26, -1.067], 0.043, dark)
          g.strut([u, 5.26, -1.067], [u, 6.073, -2.619], 0.043, dark)
        }
      }
      for (const s of [-1, 1]) {
        g.box(s * 5.402, 3.143, -2.718, 0.198, 6.286, 0.19, iron)
        guardRail(g, 0, s * 3.755, 11.996, 0, 1.6, iron, false)
        sign(g, s * 3.127, 1.415, 3.859, 2.46, 0.563, art.voltage)
      }
      g.box(0, 6.159, -2.666, 11.246, 0.307, 0.251, iron, true)
    },
    80,
    412
  )
}

export function vidraru(lot: Lot) {
  const t = terraces.dam,
    p = entrances.hydro
  lot('Vidraru / post de comandă', p, t.y, (g, f, r) => {
    paving(g, 0, -3.299, 21.905, 14.1, 0x99978a)
    g.pool(0, -4.261, 23.274, 15.162)
    g.surface = surface.render
    g.box(-7.523, 1.969, -4.933, 0.363, 3.941, 9.184, stone)
    g.solid(-7.523, -4.933, 0.363, 9.184, 3.94, 'concrete')
    g.box(6.039, 1.972, -0.831, 2.485, 3.944, 1.116, stone)
    g.solid(6.039, -0.831, 2.485, 1.116, 3.941, 'concrete')
    switchboard(g, f, r)
    ribs(g, f)
    for (const s of [-1, 1]) {
      guardRail(g, 6.78 * s, 3.672, 8.217, 0, 1.02, verdigris)
      g.box(6.78 * s, 0.13, 3.672, 8.294, 0.211, 0.339, stone)
      g.solid(6.78 * s, 3.672, 8.294, 0.339, 0.221, 'concrete')
      lamp(f, s * 2.749, 3.836, -4.695, 0.185, 1.499)
      lamp(f, s * 2.749, 3.838, -7.786, 0.228, 1.262)
      f.box(s * 1.768, 1.523, -0.122, 0.132, 3.12, 0.366, verdigris)
      f.box(s * 1.673, 1.334, -0.099, 0.044, 0.531, 0.079, bone)
    }
    f.panel(-1.637, 2.183, -9.067, 1.746, 1.056, art.pulse)
    for (let k = 0; k < 8; k++) slab(f, -1.55 + 0.45 * k, 0.034, 0.331, 0.24, 0.63, 0xe3c779)
    const side = inside(p, -7.314, 4.668, Math.PI * 0.5)
    for (const b of [g, f, r]) b.frame(side.x, side.z, side.yaw)
    window(g, 0, 2.277, 0.037, 5.726, 1.954, verdigris, false, 5)
    bench(g, f, 0, 0.826, 3.295)
    for (const b of [g, f, r]) b.frame(p.x, p.z, p.yaw)
    r.surface = surface.canvas
    r.box(-5.372, 1.021, -7.369, 1.72, 2.001, 0.687, 0x637066)
    g.solid(-5.373, -7.369, 1.721, 0.689, 2.008, 'iron')
    for (let i = 0; i < 4; i++) {
      r.box(-5.372, 0.314 + i * 0.476, -7.021, 1.649, 0.451, 0.08, 0x415248)
      r.box(-5.372, 0.341 + i * 0.476, -6.904, 0.289, 0.067, 0.118, bone)
      r.box(-5.372, 0.469 + i * 0.476, -6.951, 0.221, 0.07, 0.059, 0xeee0bf)
    }
    for (const x of [-2.861, 2.785]) r.box(x, 3.766, -4.356, 0.155, 0.202, 8.79, iron)
    r.box(0, 3.783, -4.479, 13.702, 0.166, 0.314, zinc)
    for (let x = -5; x <= 5; x++) slab(f, x * 1.127, 0.029, -4.732, 0.016, 8.685, 0x676851)
    for (let j = 0; j < 8; j++) slab(f, -0.252, 0.0291, -0.531 - 1.146 * j, 12.357, 0.019, 0x676851)
    tricolor(g, f, -9.571, -0.718, 7.988)
  })
  lot('Vidraru / belvedere', t, t.y, (g, f) => {
    for (const x of [-18.739, 17.832]) {
      lampPost(g, f, x, -14.141)
      bench(g, f, x, -17.638, 3.93)
    }
    for (let k = 0; k < 5; k++) guardRail(g, -24.316 + k * 8.478, -43.129, 8.493, 0, 1.073, iron)
    for (const s of [-1, 1]) {
      g.box(13.328 * s, 0.182, -43.143, 23.782, 0.362, 0.456, slate)
      g.solid(13.328 * s, -43.143, 23.782, 0.456, 0.362, 'concrete')
    }
    bench(g, f, -16.729, -37.945)
  })
  transformer(lot)
}
