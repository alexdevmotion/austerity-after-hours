import { entrances, inside } from '../../../carpati/places.ts'
import { terraces } from '../../../carpati/terrain.ts'
import { Batch, surface } from '../../../city/batch.ts'
import { lathe, slab } from '../../../city/litoral/shape.ts'
import { art } from './art.ts'
import {
  blue,
  bone,
  dark,
  desk,
  iron,
  lamp,
  ledger,
  masonry,
  oak,
  paving,
  print,
  red,
  sign,
  slate,
  telephone,
  wallBoard,
  window,
  zinc,
} from './fixtures.ts'
import { chimney, firewood, gable, shutters, triangle } from './architecture.ts'
import { bench } from './forecourts.ts'
import { cup, jar } from './comforts.ts'
import { oil, tires } from './roads.ts'
import type { Lot } from './lots.ts'

/** Aluminium milk churn with a rolled neck and two lifting handles. */
export function churn(f: Batch, x: number, z: number, y = 0.031, k = 1) {
  f.surface = surface.canvas
  lathe(
    f,
    x,
    z,
    [
      [y, 0.191 * k],
      [y + 0.048 * k, 0.211 * k],
      [y + 0.52 * k, 0.207 * k],
      [y + 0.65 * k, 0.149 * k],
      [y + 0.719 * k, 0.149 * k],
      [y + 0.759 * k, 0.178 * k],
      [y + 0.77 * k, 0.165 * k],
      [y + 0.781 * k, 0],
    ],
    0xa8aaa2,
    10
  )
  lathe(
    f,
    x,
    z,
    [
      [y + 0.045 * k, 0.212 * k],
      [y + 0.091 * k, 0.217 * k],
    ],
    iron,
    10
  )
  lathe(
    f,
    x,
    z,
    [
      [y + 0.474 * k, 0.213 * k],
      [y + 0.51 * k, 0.216 * k],
    ],
    zinc,
    10
  )
  for (const s of [-1, 1]) {
    f.box(x + s * 0.232 * k, y + 0.535 * k, z, 0.118 * k, 0.029 * k, 0.049 * k, iron)
    f.box(x + s * 0.275 * k, y + 0.462 * k, z, 0.027 * k, 0.162 * k, 0.046 * k, zinc)
    f.box(x + s * 0.233 * k, y + 0.393 * k, z, 0.107 * k, 0.027 * k, 0.041 * k, iron)
  }
  f.box(x, y + 0.794 * k, z, 0.124 * k, 0.036 * k, 0.027 * k, dark)
  f.pool(x, z, k * 0.941, k * 0.846)
}

function hinged(g: Batch, f: Batch, s: number) {
  const turn = -s * 1.217
  const p = inside(entrances.workshop, s * 2.761, -0.073, turn)
  for (const b of [g, f]) b.frame(p.x, p.z, p.yaw)
  const x = s * 1.26
  g.surface = surface.vertical
  g.box(x, 1.678, 0, 2.52, 3.257, 0.137, 0x366257, true)
  g.solid(x, 0, 2.52, 0.144, 3.288, 'wood')
  for (const j of [-1, 1]) {
    g.box(x + j * 1.214, 1.674, 0.097, 0.139, 3.258, 0.11, 0x284539)
    g.box(x, 1.66 + j * 1.474, 0.096, 2.473, 0.151, 0.117, 0x284539)
    f.box(s * 0.36, 1.66 + j * 1.279, 0.152, 0.586, 0.078, 0.073, iron)
  }
  g.strut([s * 0.143, 0.194, 0.099], [s * 2.359, 3.113, 0.099], 0.089, 0x284539)
  f.box(s * 2.297, 1.402, 0.128, 0.059, 0.404, 0.051, iron)
  f.box(s * 2.221, 1.474, 0.195, 0.213, 0.057, 0.058, zinc)
}

function drill(g: Batch, r: Batch) {
  const teal = 0x45675b
  g.surface = surface.metal
  g.box(4.55, 0.471, -5.75, 1.227, 0.893, 1.089, teal)
  g.box(4.55, 0.997, -5.75, 1.381, 0.169, 1.168, iron, true)
  g.pool(4.55, -5.75, 2.652, 2.366)
  g.solid(4.55, -5.75, 1.38, 1.165, 2.12, 'iron')
  r.surface = surface.canvas
  lathe(
    r,
    4.55,
    -6.022,
    [
      [1.076, 0.206],
      [1.113, 0.234],
      [1.177, 0.083],
      [2.329, 0.082],
      [2.365, 0.044],
      [2.365, 0],
    ],
    zinc,
    10
  )
  r.box(4.55, 2.135, -5.794, 0.564, 0.492, 0.988, teal, true)
  r.box(4.55, 2.388, -5.748, 0.582, 0.077, 1.076, iron, true)
  r.box(4.55, 2.167, -5.284, 0.376, 0.204, 0.059, bone)
  r.box(4.412, 2.166, -5.225, 0.083, 0.086, 0.07, red)
  r.box(4.579, 2.166, -5.225, 0.083, 0.086, 0.07, 0x658442)
  r.box(4.55, 1.653, -5.502, 0.544, 0.091, 0.474, zinc, true)
  lathe(
    r,
    4.55,
    -5.472,
    [
      [1.708, 0.018],
      [1.807, 0.018],
      [1.832, 0.079],
      [1.975, 0.1],
    ],
    iron,
    8
  )
  for (const a of [-1.468, 0.576, 2.716]) {
    const x = 4.884,
      z = -5.652,
      y = 2.081,
      v = z + 0.267 * Math.cos(a),
      u = y + 0.267 * Math.sin(a)
    r.strut([x, y, z], [x, u, v], 0.018, zinc)
    r.box(x, u, v, 0.068, 0.072, 0.076, red)
  }
  r.box(4.443, 1.713, -5.589, 0.179, 0.037, 0.164, 0xc37651)
  r.panel(4.559, 0.597, -5.198, 0.732, 0.399, art.louvres)
  r.strut([4.536, 0.281, -5.168], [4.471, 0.139, -4.674], 0.022, dark)
  r.strut([4.471, 0.139, -4.674], [5.221, 0.056, -4.32], 0.022, dark)
  r.strut([5.221, 0.056, -4.32], [6.121, 0.056, -5.086], 0.022, dark)
}

function depot(g: Batch, f: Batch, r: Batch) {
  const timber = 0x583524
  desk(g, 0, -5.228, 5.441, 0x3e594e)
  sign(f, 0, 0.554, -4.801, 2.816, 0.544, art.produce, bone)
  ledger(r, -0.604, -5.229)
  cup(r, 2.167, 1.069, -5.144)
  telephone(r, -1.993, -5.282, 1.069, iron)
  g.surface = surface.render
  g.box(0, 1.91, -8.659, 13.661, 3.981, 0.325, 0xc4b491)
  g.solid(0, -8.659, 13.661, 0.325, 4.004, 'concrete')
  g.box(0, 3.843, -4.413, 13.578, 0.277, 8.835, 0x917567, true)
  g.overhang(0, 3.843, -4.414, 13.58, 0.278, 8.835)
  f.surface = surface.wood
  for (const z of [-1.051, -3.441, -5.832, -8.123]) f.box(0, 3.612, z, 13.394, 0.238, 0.218, timber, true)
  for (const x of [-3.584, 0, 3.584]) lamp(f, x, 3.569, -3.443, 0.476, 1.119)
  lamp(f, 0.146, 3.567, -5.861, 0.307, 1.023)
  wallBoard(f, 3.367, 2.179, -8.324, 3.516, 2.095, art.wall)
  wallBoard(f, -1.524, 2.191, -8.311, 1.319, 1.868, art.calendar)
  wallBoard(f, 0.064, 2.197, -8.31, 1.168, 1.838, art.rally)
  window(g, -4.391, 2.227, -8.432, 2.731, 1.612, 0x30473e, true, 3)
  g.surface = surface.vertical
  g.box(3.378, 0.571, -8.047, 4.643, 1.103, 0.956, 0x695a40)
  g.solid(3.378, -8.047, 4.643, 0.956, 1.134, 'wood')
  g.box(3.378, 1.143, -8.047, 4.764, 0.113, 1.05, 0x855437, true)
  f.surface = surface.canvas
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 3; j++) {
      const x = 1.592 + i * 0.894,
        y = 0.216 + j * 0.342
      f.box(x, y, -7.521, 0.858, 0.32, 0.086, 0x624531)
      f.box(x, y, -7.465, 0.215, 0.067, 0.067, iron)
    }
  }
  for (const x of [1.451, 1.707, 2.037, 4.832, 5.194]) jar(r, x, 1.199, -7.944, x > 2 ? red : blue, 0.245)
  r.surface = surface.metal
  r.box(3.727, 1.283, -7.731, 0.405, 0.164, 0.366, iron)
  r.box(3.797, 1.441, -7.722, 0.361, 0.151, 0.352, blue)
  r.box(3.577, 1.541, -7.693, 0.157, 0.301, 0.348, blue)
  r.box(3.954, 1.557, -7.686, 0.135, 0.269, 0.352, blue)
  r.strut([3.477, 1.411, -7.717], [3.233, 1.411, -7.717], 0.033, zinc)
  r.strut([3.251, 1.187, -7.717], [3.251, 1.639, -7.717], 0.021, zinc)
  drill(g, r)
  tires(g, f, 4.816, -1.426, 5)
  tires(g, f, 5.656, -1.507, 3)
  oil(g, f, 5.889, -3.266, 0x476761)
  oil(g, f, 5.212, -3.518, red)
  for (const [x, z, k] of [
    [-5.461, -2.523, 1.14],
    [-4.873, -2.67, 0.96],
    [-5.001, -1.997, 0.96],
    [-4.387, -2.058, 0.687],
  ]) {
    churn(f, x, z, 0.032, k)
    g.solid(x, z, 0.391 * k, 0.392 * k, 0.821 * k, 'iron')
  }
  g.surface = surface.wood
  g.box(-4.583, 0.849, -5.644, 2.896, 1.618, 0.982, 0x684b32)
  g.solid(-4.583, -5.644, 2.896, 0.982, 1.68, 'wood')
  g.box(-4.583, 1.687, -5.644, 3.121, 0.154, 1.138, bone, true)
  for (const x of [-5.804, -4.958, -4.106, -3.428]) {
    churn(r, x, -5.573, 1.767, 0.859)
    for (const y of [0.339, 0.922]) {
      r.box(x, y, -5.106, 0.557, 0.427, 0.071, 0x834f2f)
      r.box(x, y, -5.058, 0.139, 0.032, 0.057, iron)
    }
  }
  for (const x of [-5.921, -4.826]) churn(f, x, -7.232, 0.026, 1.123)
  g.solid(-5.372, -7.232, 1.623, 0.471, 0.882, 'iron')
  f.surface = surface.canvas
  f.panel(-4.604, 2.988, -5.721, 2.447, 0.568, art.produce)
  for (const x of [-5.664, -3.55]) f.box(x, 3.376, -5.782, 0.045, 0.749, 0.041, iron)
  for (let i = 0; i < 14; i++) slab(f, -2.464 + i * 0.371, 0.038, -0.131, 0.138, 0.434, 0xd7b563)
  f.pool(4.641, -2.322, 4.173, 2.798, 0x171420)
}

export function atelier(lot: Lot) {
  const t = terraces.village,
    p = entrances.workshop
  lot(
    'Cîrțișoara / atelier',
    p,
    t.y,
    (g, f, r) => {
      paving(g, 0, -4.23, 13.617, 9.186, 0x948578)
      g.pool(0, -4.281, 20.689, 14.597)
      for (const s of [-1, 1]) {
        g.surface = surface.render
        g.box(s * 6.711, 1.952, -4.392, 0.417, 3.918, 8.955, 0xc5c5a5)
        g.solid(s * 6.711, -4.392, 0.417, 8.955, 4.127, 'concrete')
        g.box(s * 4.892, 1.938, -0.079, 4.05, 3.87, 0.345, 0xcac89d)
        g.solid(s * 4.892, -0.079, 4.05, 0.345, 3.874, 'concrete')
        masonry(g, s * 4.89, 0.479, 0.106, 4.038, 0.882, 0.785)
        window(g, s * 4.827, 2.207, 0.116, 1.927, 1.645, 0x32564a, s < 0, 2)
        shutters(g, s * 4.844, 2.202, 0.189, 1.927, 1.637, 0x4c694e)
        f.box(s * 2.837, 1.754, 0.095, 0.193, 3.497, 0.216, 0x51341d)
        g.box(s * 6.757, 2.43, 0.169, 0.288, 2.958, 0.192, 0xe6d7b8)
        const side = inside(p, 6.917 * s, 4.41, s * Math.PI * 0.5)
        for (const b of [g, f]) b.frame(side.x, side.z, side.yaw)
        masonry(g, 0, 0.455, 0.027, 8.693, 0.881, 0.773)
        for (const z of [-2.121, 2.047]) window(g, z, 2.34, 0.039, 1.826, 1.378, 0x46584a, s < 0, 2)
        hinged(g, f, s)
        for (const b of [g, f]) b.frame(p.x, p.z, p.yaw)
      }
      g.box(0, 3.639, -0.091, 5.817, 0.599, 0.455, 0x71442d, true)
      g.overhang(0, 3.639, -0.091, 5.817, 0.599, 0.455)
      triangle(g, 0, 3.79, 0.084, 13.894, 4.332, 0x865435)
      triangle(g, 0, 3.79, -8.817, 13.894, 4.332, 0x76472f)
      gable(g, f, 0, 3.701, -4.182, 15.331, 11.132, 4.825, 0xe9d5b9, 0x50381f, true)
      chimney(g, f, 4.422, -6.219, 6.861, 0.798)
      sign(g, 0, 4.149, 0.311, 6.772, 1.205, art.mechanic, bone)
      for (const s of [-1, 1]) {
        g.strut([s * 6.481, 3.971, 0.169], [0, 8.024, 0.169], 0.091, 0x553928)
        window(g, s * 0.884, 5.83, 0.186, 1.21, 1.317, bone, s < 0)
        f.box(s * 3.646, 3.869, 0.201, 0.217, 0.34, 0.497, 0x5f3b26)
        f.strut([s * 3.646, 3.208, 0.216], [s * 3.646, 3.791, 1.222], 0.081, 0x5f3b26)
        lamp(f, s * 3.651, 3.798, 1.093, 0.218, 0.818)
      }
      bench(g, f, -5.621, 0.868, 2.247)
      firewood(g, 5.493, 0.915, 2.314, 0.946)
      sign(f, -4.876, 1.132, 0.386, 2.071, 0.441, art.produce)
      depot(g, f, r)
    },
    86,
    546,
    48
  )
}
