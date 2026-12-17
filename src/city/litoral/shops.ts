import { type Tile } from '../atlas.ts'
import { type Batch, surface } from '../batch.ts'
import type { Place } from './index.ts'
import { art } from './paint.ts'
import {
  awning,
  azure,
  bed,
  bench,
  blue,
  canopy,
  cocoa,
  coral,
  lantern,
  navy,
  pennants,
  sand,
  table,
  tar,
  white,
  yellow,
} from './props.ts'
import { slab, sphere } from './shape.ts'
const east = Math.PI / 2

function stand(g: Batch, b: Batch, x: number, z: number, a: number, sign: Tile, c: number) {
  for (const q of [g, b]) {
    q.frame(x, z, a)
    q.surface = surface.canvas
  }
  g.box(0, 1.467, 0, 6.324, 2.944, 3.717, white)
  g.solid(0, 0, 6.345, 3.727, 2.999)
  g.box(0, 3.03, 0.633, 6.783, 0.219, 5.487, c, true)
  g.overhang(0, 3.036, 0.671, 6.796, 0.259, 5.465)
  g.box(0, 1.767, 1.873, 5.619, 1.577, 0.093, navy)
  g.box(0, 0.558, 2.086, 5.819, 0.96, 0.58, c)
  g.box(0, 1.049, 2.142, 6.222, 0.106, 0.855, sand, true)
  g.solid(0, 2.137, 6.219, 0.851, 1.085)
  g.box(0, 3.234, 3.323, 5.13, 0.934, 0.243, navy, true)
  g.panel(0, 3.253, 3.459, 4.946, 0.794, sign)
  for (const s of [-1, 1]) {
    g.box(s * 2.868, 1.926, 2.122, 0.132, 1.982, 0.269, white)
    b.box(s * 2.533, 1.962, 1.977, 0.432, 1.037, 0.09, white)
    b.panel(s * 2.531, 1.966, 2.041, 0.399, 0.961, art.poster(s > 0 ? 3 : 1))
  }
  for (let j = 0; j < 7; j++) {
    const u = j * 0.603 - 1.812
    const clr = [0xe9a33b, 0xd97536, 0xbc4a22, 0x68a067][(j + 1) % 4]
    b.box(u, 1.249, 2.123, 0.526, 0.161, 0.531, cocoa)
    if (sign === art.fruit) {
      for (let i = 0; i < 5; i++) {
        const d = ((i % 2) - 0.5) * 0.177
        sphere(b, u + d, 1.378 + (i === 4 ? 0.142 : 0), 2.059 + (i < 2 ? 0.189 : 0), 0.109, clr, 5)
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const v = u + 0.159 * (i - 1)
        b.box(v, 1.414, 2.172, 0.108, 0.329, 0.099, i % 2 ? white : clr)
        b.box(v, 1.59, 2.172, 0.062, 0.047, 0.067, coral)
      }
    }
  }
  for (let i = 0; i < 2; i++) {
    const y = 1.842 + i * 0.368
    b.box(0, y, 1.982, 4.51, 0.062, 0.203, white)
    for (let j = 0; j < 11; j++)
      b.box(
        -1.907 + j * 0.39,
        y + 0.147,
        1.994,
        0.237,
        0.245,
        0.143,
        [coral, navy, sand, white, azure][(i + j) % 5]
      )
  }
}

function arcade(g: Batch, b: Batch, x: number, z: number, a: number, labels: Tile[], c: number) {
  const n = labels.length,
    w = n * 9.472
  for (const q of [g, b]) {
    q.frame(x, z, a)
    q.surface = surface.canvas
  }
  g.box(0, 1.893, -0.679, w, 3.782, 10.611, 0xcfac87)
  g.solid(0, -0.674, w, 10.617, 3.806)
  g.pool(0.121, -0.56, w * 1.448, 15.419)
  g.box(0, 3.904, 0.97, w + 1, 0.393, 14.213, white, true)
  g.overhang(0, 3.904, 3.217, w + 1, 0.387, 9.748)
  g.box(0, 4.462, -1.246, w - 2.423, 0.841, 8.729, c, true)
  g.box(0, 4.894, -1.244, w - 2.174, 0.191, 8.993, white, true)
  g.box(0, 0.373, 4.611, w, 0.682, 0.345, c)
  for (let j = 0; j < n; j++) {
    const u = (j - (n - 1) / 2) * 9.472
    const label = labels[j],
      tint = j % 2 ? c : azure
    g.panel(u, 1.616, 4.802, 2.467, 3.015, art.glass(3))
    for (const s of [-1, 1]) {
      g.panel(u + s * 2.91, 1.869, 4.678, 3.143, 2.334, art.glass((j + (s === 1 ? 1 : 0)) % 3))
      g.box(u + s * 1.144, 1.774, 4.756, 0.173, 3.558, 0.486, white)
      b.box(u + s * 2.993, 0.64, 4.928, 3.356, 0.126, 0.722, sand)
      if (s === -1) {
        b.box(u - 3.136, 1.59, 4.85, 0.866, 1.398, 0.086, navy)
        b.panel(u - 3.136, 1.59, 4.907, 0.798, 1.327, art.poster((n + j) % 4))
      }
    }
    g.box(u, 3.987, 7.982, 7.216, 1.213, 0.305, tint, true)
    g.panel(u, 3.992, 8.15, 7.092, 1.131, label)
    if (n === 2 || j % 2 === 0) awning(g, u, 3.536, 4.775, 7.971, 1.594, tint)
  }
  for (let j = 0; j <= n; j++) {
    const u = j * 9.472 - w / 2
    g.box(u, 1.855, 7.653, 0.232, 3.715, 0.29, white)
    g.solid(u, 7.653, 0.273, 0.312, 3.716)
    if (j < n) bed(g, u + 2.493, 7.661, 3.731, 0.993)
  }
  for (const s of [-1, 1]) {
    g.frame(x, z, a + s * east)
    g.panel(0, 1.907, w / 2 + 0.033, 7.112, 2.646, art.screen)
    g.box(0, 0.444, w / 2 + 0.264, 7.819, 0.418, 0.659, white)
    g.solid(0, w / 2 + 0.243, 7.761, 0.695, 0.677)
  }
  g.frame(x, z, a + Math.PI)
  for (let j = 0; j < n * 3; j++) {
    const u = (j + 0.5 - n * 1.5) * 3.154
    g.panel(
      u,
      j % 6 === 1 ? 1.542 : 2.471,
      6.006,
      2.459,
      j % 6 === 1 ? 2.846 : 1.021,
      art.glass(j % 6 === 1 ? 3 : 2)
    )
  }
}

function postOffice(g: Batch, b: Batch) {
  g.frame(757, 868, Math.PI)
  b.frame(757, 868, Math.PI)
  g.surface = b.surface = surface.canvas
  g.box(0, 2.337, 0, 38.414, 4.659, 15.132, 0xe3bd8a)
  g.solid(0, 0, 38.413, 15.138, 4.65)
  g.box(0, 4.7, 0.975, 40.252, 0.413, 18.947, white, true)
  g.box(0, 6.903, -1.519, 31.034, 4.302, 11.311, navy)
  g.box(0, 9.121, -1.482, 32.077, 0.362, 12.41, sand, true)
  for (let i = -5; i <= 5; i++) {
    const u = i * 3.455
    g.panel(u, 2.201, 7.604, 3.139, 3.581, art.glass(i === 0 ? 3 : 2))
    if (Math.abs(i) < 5) g.panel(u, 6.929, 4.163, 3.244, 3.058, art.glass(i % 3 === 0 ? 1 : 0))
    if (i % 2 !== 0) {
      g.box(u, 2.26, 9.996, 0.364, 4.516, 0.404, white)
      g.solid(u, 9.994, 0.369, 0.406, 4.59)
    }
  }
  g.box(0, 4.863, 10.333, 9.352, 1.511, 0.284, blue, true)
  g.panel(0, 4.883, 10.489, 9.108, 1.358, art.post)
  g.box(-6.34, 0.919, 11.07, 0.929, 1.719, 0.722, yellow)
  g.solid(-6.34, 11.07, 0.961, 0.732, 1.811)
  g.box(-6.341, 1.33, 11.442, 0.759, 0.093, 0.041, tar)
  g.panel(-6.341, 1.564, 11.443, 0.768, 0.213, art.post)
  for (let i = 0; i < 3; i++) {
    const u = 7.975 + i * 1.677
    g.box(u, 1.157, 10.85, 1.229, 2.316, 0.333, blue)
    g.solid(u, 11.125, 1.243, 0.906, 2.321)
    g.box(u, 2.345, 11.352, 1.311, 0.123, 1.379, white, true)
    b.box(u, 1.419, 11.148, 0.494, 0.781, 0.29, 0x55584f)
    b.box(u - 0.197, 1.47, 11.35, 0.107, 0.55, 0.189, tar)
    b.strut([u - 0.2, 1.252, 11.322], [u - 0.113, 0.878, 11.161], 0.023, tar)
    b.box(u, 1.666, 11.313, 0.236, 0.191, 0.059, sand)
    for (const s of [-1, 1]) b.box(u + s * 0.572, 1.515, 11.489, 0.067, 1.559, 1.11, white)
  }
  for (const s of [-1, 1]) {
    g.frame(757, 868, east * s)
    for (let j = -2; j <= 2; j++) g.panel(j * 2.8, 2.188, 19.236, 2.069, 2.766, art.glass(2))
    for (let j = -1; j <= 1; j++) g.panel(j * 2.452, 6.872, 15.552, 2.252, 2.79, art.glass(0))
  }
  g.frame(757, 868)
  for (let i = -4; i <= 4; i++) {
    g.panel(i * 3.094, 6.924, 7.183, 2.779, 2.929, art.glass(0))
    g.panel(i * 3.83, 2.072, 7.587, 3.029, 3.267, art.glass(i === 0 ? 3 : 2))
  }
}

function bazaar(g: Batch, b: Batch) {
  postOffice(g, b)
  arcade(g, b, 719, 930, east, [art.fish, art.fruit, art.bakery, art.market], coral)
  arcade(g, b, 798, 911, -east, [art.drinks, art.sports, art.photos], navy)
  for (const s of [-1, 1]) {
    const x = 759 + s * 15.69
    for (let i = 0; i < 3; i++) {
      const z = 896 + i * 19.243
      g.frame(x, z)
      b.frame(x, z)
      table(g, b, 0, 0, i === 0 ? azure : coral)
      canopy(g, 0, 0, 2.291, 2.112, i === 1 ? blue : coral)
      table(g, b, s * 3.618, 0, blue)
      canopy(g, s * 3.618, 0, 2.193, 1.803, i === 2 ? yellow : azure)
    }
    g.frame(759, 962)
    bed(g, s * 11.827, 0, 13.544, 1.512)
    lantern(g, 759 + s * 6.529, 951)
    lantern(g, 759 + s * 6.529, 897)
  }
  g.frame(759, 923)
  g.surface = surface.canvas
  slab(g, 0, 0.0387, 0, 69.118, 93.832, 0xbcaa8d)
  slab(g, -2.116, 0.0387, -69.043, 42.01, 8.613, 0xccb99d)
  for (let i = -9; i <= 9; i++) slab(g, 0, 0.042, i * 4.932, 7.672, 4.89, i % 2 ? 0xb7aa8d : 0xc9bea5)
  for (const i of [-1, 1]) slab(g, 0, 0.045, i * 15.78, 54.397, 3.119, 0xd7c9a8)
  for (const s of [-1, 1]) {
    bench(g, 759 + s * 6.424, 918, -s * east, blue)
    bench(g, 759 + s * 6.424, 934, -s * east, blue)
    for (const z of [886.43, 907.04, 925.93, 944.83]) {
      g.frame(759 + s * 9.332, z, east)
      bed(g, 0, 0, 9.467, 1.457, s > 0 ? 0xffe6bd : white)
    }
  }
}

function seaShops(g: Batch, b: Batch) {
  arcade(g, b, 1005.819, 884, east, [art.drinks, art.ice, art.photos, art.bakery], coral)
  for (let i = 0; i < 4; i++) {
    const v = 869.8 + i * 9.456
    g.frame(1019.31, v)
    b.frame(1019.31, v)
    canopy(g, 0, 0, 2.174, 1.672, i % 2 ? azure : coral)
    table(g, b, 0, 0, i % 2 ? coral : blue)
  }
  stand(g, b, 1011.512, 963, Math.PI, art.fruit, coral)
  stand(g, b, 1021.241, 963, Math.PI, art.ice, blue)
  stand(g, b, 1004.641, 823, 0, art.photos, navy)
  stand(g, b, 1016.196, 823, 0, art.drinks, azure)
  for (const s of [-1, 1]) {
    g.frame(1015, 967)
    bed(g, s * 5.521, 0, 7.921, 1.124)
  }
  b.frame(1016, 962.831)
  pennants(b, [-7.39, 3.382, 0], [7.851, 3.382, 0])
}

export function shops(place: Place) {
  place('Piațeta comercială', bazaar, 47, 249)
  place('Terasele falezei', seaShops, 49, 237)
}
