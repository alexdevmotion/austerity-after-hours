import { entrances, inside } from '../../../carpati/places.ts'
import { terraces } from '../../../carpati/terrain.ts'
import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { lathe, slab } from '../../../city/litoral/shape.ts'
import { art } from './art.ts'
import {
  blue,
  bone,
  dark,
  desk,
  guardRail,
  iron,
  lamp,
  ledger,
  masonry,
  oak,
  print,
  red,
  sheet,
  sign,
  telephone,
  wallBoard,
  window,
  zinc,
} from './fixtures.ts'
import { chimney, firewood, gable, planter, porch, shutters, triangle } from './architecture.ts'
import { bench, boardPost, lampPost, picnic, tricolor } from './forecourts.ts'
import { blanketRack, cup, dinner, jar, skis, stove } from './comforts.ts'
import type { Lot } from './lots.ts'

const shadowWood = 0x573927,
  heartwood = 0x7d4a2e
const zincRoof = 0xa4a9a0

// The old cabin had a deep front gable opening into the long hipped roof.
// The front pitches stop on the two valleys, leaving the gallery open.
function roof(g: Batch, f: Batch) {
  const high = 9.977,
    low = 3.23,
    front = 0.724,
    back = -17.452,
    ridge = (front + back) * 0.5
  const west = -16.675,
    east = 20.991,
    hip = 5.612,
    half = 5.924
  const a: Vec = [west, low, front],
    b: Vec = [east, low, front],
    c: Vec = [east, low, back],
    d: Vec = [west, low, back]
  const u: Vec = [west + hip, high, ridge],
    v: Vec = [east - hip, high, ridge],
    mid: Vec = [0, high, ridge]
  const e: Vec = [-half, low, front],
    k: Vec = [half, low, front]
  g.surface = surface.render
  sheet(g, a, e, mid, u, 0.19, zincRoof, shadowWood)
  sheet(g, k, b, v, mid, 0.19, zincRoof, shadowWood)
  sheet(g, c, d, u, v, 0.19, zincRoof, shadowWood)
  g.quad(d, a, u, u, 0x939b95)
  g.quad(b, c, v, v, 0x9ca5a3)
  g.surface = surface.canvas
  for (const [x, z] of [
    [a, u],
    [b, v],
    [c, v],
    [d, u],
    [e, mid],
    [k, mid],
    [u, v],
  ] as [Vec, Vec][])
    g.strut(x, z, 0.083, 0x657277)
  // Narrow zinc battens stop exactly at the hip or valley.
  f.surface = surface.canvas
  for (let i = 0; i < 56; i++) {
    const x = west + 0.29 + (i * (east - west)) / 56
    const fraction = Math.min(1, (x - west) / hip, (east - x) / hip)
    for (const z of [front, back]) {
      if (z === front && Math.abs(x) < half) continue
      f.strut(
        [x, low + 0.014, z],
        [x, low + 0.014 + (high - low) * fraction, z + (ridge - z) * fraction],
        0.023,
        0x6a7171
      )
    }
  }
  gable(g, f, 0, low, -2.698, half * 2, 11.331, high - low + 0.046, zincRoof, shadowWood)
  for (const x of [west, east]) {
    g.box(x, low - 0.117, -8.231, 0.157, 0.223, 18.417, shadowWood, true)
    g.box(x, low - 0.218, -8.231, 0.203, 0.082, 18.422, 0x68757a, true)
  }
  g.box((east + west) * 0.5, low - 0.087, back, east - west, 0.236, 0.153, shadowWood, true)
  for (const [x, w] of [
    [-11.299, 10.76],
    [13.46, 15.071],
  ]) {
    g.box(x, low - 0.099, front, w, 0.206, 0.177, 0x653924, true)
    g.box(x, low - 0.189, front + 0.075, w, 0.093, 0.132, zinc, true)
  }
  for (const x of [-9.867, 8.514, 14.088]) {
    g.surface = surface.vertical
    g.box(x, 5.955, -4.687, 2.58, 1.52, 3.257, shadowWood)
    g.surface = surface.render
    sheet(
      g,
      [x - 1.534, 6.932, -2.808],
      [x + 1.534, 6.932, -2.808],
      [x + 1.534, 7.364, -5.373],
      [x - 1.534, 7.364, -5.373],
      0.148,
      0x8c9793,
      shadowWood
    )
    window(g, x, 6.034, -2.977, 1.808, 1.064, bone, x < 12, 3)
  }
  chimney(g, f, -4.25, -8.35, 11.611, 0.652, 0xad3f36)
  chimney(g, f, 10.238, -7.315, 11.247, 0.742, 0xae4138)
  chimney(g, f, 16.015, -10.217, 10.241, 0.648, 0x8b4637)
  g.overhang(2.158, 6.356, -8.367, 37.667, 6.652, 18.174)
}

function balcony(g: Batch, f: Batch) {
  g.surface = surface.boarding
  g.box(0, 3.267, 0.941, 10.186, 0.321, 3.428, shadowWood, true)
  g.box(0, 4.707, -0.689, 5.899, 2.642, 0.217, heartwood)
  triangle(g, 0, 5.972, -0.547, 5.933, 3.667, shadowWood)
  g.surface = surface.vertical
  for (const s of [-1, 1]) {
    const a: Vec = [2.728 * s, 3.351, 2.016],
      b: Vec = [5.811 * s, 3.351, 2.016],
      c: Vec = [2.728 * s, 6.776, 2.016]
    g.quad(a, b, c, c, heartwood)
    g.box(s * 2.761, 5.026, 0.689, 0.227, 3.344, 2.737, shadowWood)
    g.box(s * 2.752, 5.076, 2.077, 0.255, 3.419, 0.202, oak)
    window(g, s * 1.396, 4.942, -0.462, 1.671, 1.548, bone, true)
    f.box(s * 2.737, 5.241, 2.082, 0.302, 0.109, 0.274, bone)
    f.strut([s * 2.691, 5.785, 2.116], [s * 1.674, 6.728, 2.116], 0.084, oak)
  }
  triangle(g, 0, 6.711, 2.019, 5.574, 3.168, heartwood)
  g.box(0, 6.665, 2.05, 5.684, 0.221, 0.218, oak, true)
  g.box(0, 4.563, -0.522, 0.961, 2.262, 0.225, 0x35271f)
  window(g, 0, 5.038, -0.343, 0.723, 0.964, bone, false)
  g.surface = surface.wood
  g.box(0, 4.193, 2.26, 5.673, 0.129, 0.19, bone, true)
  g.box(0, 3.54, 2.27, 5.571, 0.164, 0.155, bone, true)
  for (let j = 0; j < 20; j++) {
    const x = -2.565 + j * 0.27
    g.box(x, 3.852, 2.25, 0.126, 0.614, 0.084, bone)
    f.box(x, 3.85, 2.26, 0.24, 0.181, 0.1, bone)
  }
  for (const x of [-1.829, 1.829]) planter(f, x, 4.226, 2.488, 1.296)
  sign(g, 0, 3.258, 2.765, 6.621, 1.164, art.chalet, 0x654730)
  lamp(f, 0, 6.511, 1.012, 0.806, 1.083)
  f.surface = surface.wood
  for (const s of [-1, 1]) {
    f.strut([s * 5.58, 3.418, 2.903], [0, 9.739, 2.903], 0.058, bone)
    f.strut([s * 4.477, 3.38, 2.165], [s * 2.834, 5.253, 2.165], 0.067, shadowWood)
  }
}

function lodge(g: Batch, f: Batch) {
  const west = -15.871,
    east = 20.192
  for (const [x, w] of [
    [-11.174, 9.381],
    [13.336, 13.711],
  ]) {
    g.surface = surface.boarding
    g.box(x, 1.626, -8.207, w, 3.252, 16.676, shadowWood)
    g.solid(x, -8.207, w, 16.676, 6.542, 'wood')
    masonry(g, x, 0.419, 0.142, w, 0.819, 0.852)
    g.box(x, 0.83, 0.139, w, 0.13, 0.373, 0x756951, true)
    g.pool(x, -7.936, w + 5.26, 22.269)
    for (const u of [x - w * 0.5, x + w * 0.5]) {
      g.box(u, 1.861, 0.177, 0.23, 2.626, 0.271, 0x705038)
      f.box(u, 1.731, 0.346, 0.113, 2.753, 0.12, 0x697477)
    }
  }
  for (const x of [-13.808, -9.327, 8.719, 13.116, 17.705]) {
    window(g, x, 1.88, 0.17, 1.762, 1.493, bone, x !== 13.116)
    shutters(g, x, 1.899, 0.192, 1.762, 1.495, 0xaf3937)
    if (x > 0) planter(f, x, 0.942, 0.471, 1.773)
  }
  g.surface = surface.boarding
  g.box(0, 1.803, -13.489, 13.33, 3.606, 6.112, 0x6b452f)
  g.solid(0, -13.489, 13.294, 6.112, 6.07, 'wood')
  g.box(0, 3.39, -5.266, 13.306, 0.274, 10.54, heartwood, true)
  for (const s of [-1, 1]) {
    g.box(4.087 * s, 1.63, -0.033, 4.871, 3.247, 0.343, 0x66442e)
    g.solid(4.087 * s, -0.033, 4.871, 0.347, 3.251, 'wood')
    masonry(g, 4.084 * s, 0.424, 0.147, 4.812, 0.821, 0.894)
    window(g, s * 4.067, 1.832, 0.197, 2.69, 1.663, bone, s < 0, 3)
    f.box(s * 1.679, 1.466, 0.147, 0.213, 2.931, 0.427, 0x93542c)
    f.box(s * 1.566, 1.421, 0.139, 0.029, 2.676, 0.418, bone)
    sign(f, s * 2.093, 2.364, 0.422, 0.68, 0.158, s < 0 ? art.lodge : art.noSmoking)
    const w = s < 0 ? west : east,
      p = inside(entrances.chalet, w, 8.181, (s * Math.PI) / 2)
    for (const b of [g, f]) b.frame(p.x, p.z, p.yaw)
    masonry(g, 0, 0.411, 0.036, 16.523, 0.78, 0.874)
    for (const q of [-5.713, -1.882, 1.972, 5.691]) {
      window(g, q, 1.881, 0.05, 1.764, 1.316, bone, q < 2.1)
      shutters(f, q, 1.881, 0.062, 1.764, 1.316)
    }
    const a = entrances.chalet
    for (const b of [g, f]) b.frame(a.x, a.z, a.yaw)
  }
  const rear = inside(entrances.chalet, 2.172, 16.576, Math.PI)
  for (const b of [g, f]) b.frame(rear.x, rear.z, rear.yaw)
  masonry(g, 0, 0.396, 0.019, 36.071, 0.786, 0.864)
  for (let j = -4; j <= 4; j++) window(g, j * 3.743, 1.821, 0.03, 1.693, 1.351, bone, j % 3 === 0)
  const p = entrances.chalet
  for (const b of [g, f]) b.frame(p.x, p.z, p.yaw)
  g.box(0, 2.966, -0.017, 3.703, 0.574, 0.385, heartwood, true)
  g.overhang(0, 2.966, -0.017, 3.703, 0.574, 0.385)
  g.overhang(0, 3.194, 1.307, 10.333, 0.362, 3.125)
  porch(g, f, 0, 1.993, 10.691, 3.155, 3, shadowWood)
  for (const x of [-3.553, 3.565]) bench(g, f, x, 1.069, 2.457, false)
  g.surface = surface.wood
  slab(g, 0, 0.03, 1.286, 11.123, 2.713, 0x97683c)
  firewood(g, 16.136, 1.104, 3.946, 0.763)
  skis(g, f, -6.956, 0.863, 5)
  roof(g, f)
  balcony(g, f)
}

function pantry(g: Batch, f: Batch, r: Batch) {
  g.surface = surface.boarding
  slab(g, 0, 0.033, -5.21, 13.077, 10.981, 0xa77448)
  for (const s of [-1, 1]) {
    g.box(s * 6.413, 1.644, -5.239, 0.211, 3.27, 10.473, 0x805a3b)
    g.solid(s * 6.413, -5.239, 0.211, 10.473, 3.27, 'wood')
    r.box(s * 6.267, 0.793, -5.241, 0.125, 1.53, 10.373, shadowWood)
    r.box(s * 6.21, 1.503, -5.241, 0.136, 0.101, 10.419, oak)
  }
  for (const z of [-1.257, -3.381, -5.335, -7.336, -9.441]) {
    f.surface = surface.wood
    f.box(0, 3.172, z, 12.784, 0.257, 0.231, shadowWood, true)
    for (const s of [-1, 1]) f.strut([s * 6.199, 2.119, z], [s * 5.365, 3.131, z], 0.081, shadowWood)
  }
  // Carpets, two service aisles and a bench along either wall leave a
  // 3.7 m centre passage from the porch to the tea counter.
  for (const z of [-1.275, -3.464, -5.655]) print(r, 0, 0.039, z, 2.246, 2.181, art.rug)
  for (const x of [-3.971, 3.971])
    for (const z of [-2.014, -4.934]) {
      dinner(g, r, x, z, x < 0 === z < -3)
      lamp(f, x, 3.047, z, 0.469, 1.073)
    }
  for (const z of [-2.41, -5.285, -8.333]) lamp(f, 0, 3.009, z, 0.263, 0.814)
  desk(g, 0, -7.028, 5.587, 0x7f4e32)
  sign(f, 0, 0.511, -6.586, 2.782, 0.547, art.kitchen, heartwood)
  wallBoard(f, 1.98, 1.918, -10.311, 1.333, 2.037, art.menu)
  sign(f, -0.209, 2.736, -9.847, 2.423, 0.484, art.food, oak)
  r.surface = surface.wood
  for (const q of [-2.68, 0.874]) r.box(q, 1.741, -10.131, 0.104, 2.298, 0.593, 0x582e1d)
  for (let j = 0; j < 3; j++) {
    const y = 1.038 + j * 0.564
    r.box(-0.916, y, -10.103, 3.682, 0.108, 0.618, 0x905935, true)
    for (let i = 0; i < 11; i++) {
      const x = -2.441 + i * 0.293
      if ((j + 7 * i) % 5 === 0) continue
      if (j === 0 && i % 3) cup(r, x, y + 0.056, -9.988, i % 2 ? bone : blue)
      else
        jar(
          r,
          x,
          y + 0.056,
          -10.032,
          [0x485426, 0x8a3025, 0x9e6229, 0x532c35][(j + i) % 4],
          0.212 + 0.078 * (i % 3)
        )
    }
  }
  for (const x of [-1.677, 1.131, 1.474]) cup(r, x, 1.068, -6.913, x < 0 ? bone : blue)
  ledger(r, -0.657, -7.118)
  telephone(r, 2.318, -7.034)
  // Enamel stockpot with a black bakelite lid grip.
  lathe(
    r,
    -2.239,
    -7.126,
    [
      [1.071, 0.172],
      [1.339, 0.194],
      [1.369, 0.196],
      [1.402, 0.039],
      [1.402, 0],
    ],
    0xd7e0bf,
    12
  )
  r.box(-2.237, 1.437, -7.123, 0.086, 0.061, 0.079, dark)
  for (const s of [-1, 1]) r.box(-2.239 + s * 0.218, 1.266, -7.126, 0.094, 0.051, 0.056, dark)
  stove(g, f, r, -4.25, -8.35, 3.288)
  blanketRack(g, r, 4.823, -9.684)
  wallBoard(r, 4.954, 2.687, -9.198, 1.443, 0.319, art.lodge)
  const p = entrances.chalet
  for (const s of [-1, 1]) {
    const q = inside(p, 6.204 * s, 4.218, -s * Math.PI * 0.5)
    r.frame(q.x, q.z, q.yaw)
    for (const u of [-2.33, 1.408]) window(r, u, 2.091, 0.002, 2.363, 1.358, bone, u > 0, 3)
    r.panel(-0.248, 2.211, 0.035, 0.782, 1.171, s < 0 ? art.ski : art.calendar)
  }
  r.frame(p.x, p.z, p.yaw)
}

export function chalet(lot: Lot) {
  const t = terraces.summit,
    p = entrances.chalet
  lot(
    'Cabana Bîlea Lac',
    p,
    t.y,
    (g, f, r) => {
      lodge(g, f)
      pantry(g, f, r)
    },
    103,
    847,
    56
  )
  lot('Bîlea / terasa cabanei', t, t.y, (g, f) => {
    // The stone retaining wall breaks for a broad approach from the road.
    for (const [x, w] of [
      [-23.863, 27.522],
      [14.68, 27.166],
    ]) {
      g.surface = surface.render
      g.box(x, 0.436, -14.646, w, 0.833, 0.686, 0x777871)
      g.box(x, 0.911, -14.646, w + 0.124, 0.137, 0.764, 0xacaa91, true)
      masonry(g, x, 0.447, -14.297, w, 0.838, 1.032)
      g.solid(x, -14.646, w, 0.748, 0.964, 'concrete')
      g.pool(x, -14.646, w + 3.985, 2.603)
    }
    for (const x of [-20.703, -14.85, 2.381, 8.109]) picnic(g, f, x, -19.314)
    tricolor(g, f, -10.971, -15.683, 7.447)
    lampPost(g, f, -27.294, -16.237)
    lampPost(g, f, 12.354, -16.532)
    boardPost(g, 19.624, -18.956, art.roadLow, 3.346, 0.797)
    guardRail(g, -35.403, -34.891, 22.247, 0, 1.036, iron)
    bench(g, f, -35.289, -32.225)
    bench(g, f, -29.673, -32.225)
  })
}
