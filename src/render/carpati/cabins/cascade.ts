import { entrances, inside, shelters } from '../../../carpati/places.ts'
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
  paving,
  print,
  red,
  sheet,
  sign,
  striped,
  telephone,
  wallBoard,
  window,
  zinc,
} from './fixtures.ts'
import { anchor, chimney, firewood, gable, planter, shutters, triangle } from './architecture.ts'
import { bench, boardPost, lampPost, picnic } from './forecourts.ts'
import { blanketRack, cup, skis } from './comforts.ts'
import type { Lot } from './lots.ts'

function rockets(g: Batch, r: Batch, x: number, z: number) {
  g.surface = surface.wood
  g.box(x, 0.512, z, 1.67, 0.994, 0.715, 0x75502f)
  g.box(x, 1.045, z, 1.734, 0.081, 0.793, oak, true)
  g.solid(x, z, 1.701, 0.778, 1.119, 'wood')
  g.pool(x, z, 2.489, 1.584)
  for (const s of [-1, 1]) r.box(x + 0.74 * s, 1.296, z, 0.067, 0.461, 0.688, 0x623d27)
  for (const y of [1.223, 1.408]) r.box(x, y, z + 0.314, 1.537, 0.049, 0.043, zinc)
  for (let i = 0; i < 6; i++) {
    const u = x - 0.586 + i * 0.232
    r.surface = surface.canvas
    lathe(
      r,
      u,
      z,
      [
        [1.103, 0.083],
        [1.584, 0.083],
      ],
      i % 2 ? 0xa73120 : 0xc66025,
      8
    )
    lathe(
      r,
      u,
      z,
      [
        [1.58, 0.086],
        [1.674, 0.082],
        [1.674, 0],
      ],
      i % 3 ? 0xcc9745 : iron,
      8
    )
    lathe(
      r,
      u,
      z,
      [
        [1.297, 0.084],
        [1.506, 0.084],
      ],
      bone,
      8
    )
    r.box(u, 1.43, z + 0.09, 0.077, 0.022, 0.021, red)
  }
  r.panel(x, 0.582, z + 0.362, 0.781, 0.554, art.louvres)
}

function akia(g: Batch, r: Batch, x: number, z: number) {
  const yellow = 0xdc7627
  // An Akia rescue litter. The metal runners sweep up beneath its high,
  // rounded nose. Long handles let two skiers carry it in tandem.
  g.solid(x, z, 0.966, 3.456, 0.792, 'iron')
  g.pool(x, z, 2.217, 4.619)
  g.surface = surface.canvas
  g.box(x, 0.31, z, 0.792, 0.122, 2.214, yellow, true)
  r.box(x, 0.395, z, 0.714, 0.106, 2.164, 0x664029, true)
  r.box(x, 0.522, z - 0.788, 0.542, 0.139, 0.419, 0xb6ad86, true)
  for (const s of [-1, 1]) {
    const a = x + s * 0.376
    g.box(a, 0.487, z, 0.078, 0.469, 2.268, 0xd96d24, true)
    g.box(a, 0.748, z, 0.097, 0.068, 2.281, yellow, true)
    g.strut([a, 0.681, z + 1.095], [a, 0.857, z + 1.383], 0.071, yellow)
    g.strut([a, 0.284, z + 1.086], [a, 0.536, z + 1.427], 0.064, yellow)
    g.quad([a, 0.273, z + 1.094], [a, 0.547, z + 1.489], [a, 0.913, z + 1.429], [a, 0.671, z + 1.079], yellow)
    for (const d of [-1, 1]) {
      const u = x + s * 0.29
      r.strut([u, 0.548, z + d * 0.846], [u, 0.936, z + d * 1.871], 0.037, iron)
      r.strut([u, 0.936, z + d * 1.871], [u, 0.961, z + d * 2.166], 0.04, dark)
      r.box(x + 0.217 * s, 0.193, z + 0.827 * d, 0.046, 0.183, 0.092, zinc)
    }
    r.box(x + 0.217 * s, 0.083, z, 0.104, 0.071, 2.412, iron, true)
    r.strut([x + 0.217 * s, 0.085, z + 1.18], [x + 0.217 * s, 0.388, z + 1.541], 0.049, iron)
    r.box(x, 0.588, z + 0.483 * s, 0.778, 0.109, 0.177, 0x4a5340)
  }
  g.quad(
    [x - 0.38, 0.535, z + 1.444],
    [x + 0.38, 0.535, z + 1.444],
    [x + 0.38, 0.892, z + 1.419],
    [x - 0.38, 0.892, z + 1.419],
    yellow
  )
  g.box(x, 0.733, z + 1.455, 0.192, 0.07, 0.042, bone)
  g.box(x, 0.733, z + 1.456, 0.068, 0.207, 0.042, bone)
}

function rescueRoom(g: Batch, f: Batch, r: Batch) {
  g.surface = surface.boarding
  slab(g, 0, 0.03, -4.416, 13.632, 9.217, 0xaf8054)
  g.box(0, 3.427, -4.51, 13.932, 0.186, 9.076, 0x754f34, true)
  g.overhang(0, 3.427, -4.51, 13.932, 0.186, 9.076)
  for (const z of [-1.183, -3.681, -6.176, -8.589]) {
    f.surface = surface.wood
    f.box(0, 3.254, z, 13.515, 0.206, 0.23, 0x402c1f, true)
    for (const s of [-1, 1]) f.strut([s * 6.591, 2.322, z], [s * 5.589, 3.267, z], 0.085, 0x41291e)
  }
  for (const x of [-3.23, 0, 3.23]) lamp(f, x, 3.214, -3.732, 0.329, 0.921)
  lamp(f, 0.073, 3.211, -6.203, 0.216, 0.972)
  desk(g, 0, -5.627, 5.492, 0x643e29)
  sign(f, 0, 0.521, -5.176, 2.724, 0.558, art.rescue, red)
  ledger(r, -0.531, -5.611)
  telephone(r, -2.047, -5.671, 1.068, 0x9e3529)
  cup(r, 2.102, 1.069, -5.572, bone)
  wallBoard(f, 0.285, 1.764, -8.679, 3.112, 2.335, art.route)
  wallBoard(f, -2.267, 1.895, -8.667, 1.114, 1.379, art.rescuePlan)
  wallBoard(f, 3.013, 1.862, -8.668, 1.38, 1.907, art.ski)
  // Two-way set with a cloth speaker, tuning scales and coiled lead.
  r.surface = surface.canvas
  r.box(2.093, 1.296, -5.942, 0.874, 0.462, 0.377, 0x354c42)
  r.panel(1.967, 1.277, -5.745, 0.477, 0.357, art.louvres)
  r.panel(2.34, 1.369, -5.745, 0.173, 0.172, art.tuning)
  r.box(2.343, 1.173, -5.718, 0.171, 0.089, 0.073, dark)
  r.strut([2.399, 1.45, -6.013], [2.697, 2.537, -6.081], 0.012, iron)
  r.strut([2.182, 1.524, -5.963], [2.182, 1.677, -5.963], 0.018, iron)
  r.strut([1.943, 1.524, -5.963], [1.943, 1.677, -5.963], 0.018, iron)
  r.box(2.071, 1.674, -5.963, 0.277, 0.047, 0.061, iron, true)
  blanketRack(g, r, -4.991, -8.238)
  rockets(g, r, 5.226, -7.711)
  akia(g, r, -4.911, -3.782)
  bench(g, r, 4.763, -4.502, 2.677)
  skis(g, r, 4.695, -6.596, 6)
  print(r, 0, 0.035, -1.272, 2.46, 2.24, art.rug)
  for (const s of [-1, 1]) {
    const q = inside(entrances.rescue, 6.602 * s, 4.417, -s * Math.PI * 0.5)
    r.frame(q.x, q.z, q.yaw)
    window(r, 0, 2.018, 0, 2.975, 1.637, bone, true, 3)
    r.panel(2.657, 1.94, 0.04, 0.899, 1.349, art.calendar)
  }
}

function hut(lot: Lot) {
  const p = entrances.rescue
  lot(
    'Bîlea / Salvamont',
    p,
    terraces.falls.y,
    (g, f, r) => {
      const timber = 0x684533,
        frame = 0x432d24
      g.surface = surface.boarding
      g.box(0, 1.682, -8.991, 13.806, 3.375, 0.474, timber)
      g.solid(0, -8.991, 13.806, 0.474, 3.375, 'wood')
      g.pool(0, -4.361, 20.636, 16.817)
      for (const s of [-1, 1]) {
        g.surface = surface.boarding
        g.box(6.853 * s, 1.731, -4.617, 0.434, 3.46, 9.169, timber)
        g.solid(6.853 * s, -4.617, 0.434, 9.169, 4.452, 'wood')
        g.box(4.241 * s, 1.673, -0.109, 5.411, 3.349, 0.404, timber)
        g.solid(4.241 * s, -0.109, 5.411, 0.404, 3.371, 'wood')
        masonry(g, 4.232 * s, 0.393, 0.104, 5.429, 0.772, 0.898)
        window(g, 4.203 * s, 1.959, 0.126, 2.514, 1.592, bone, s === -1, 3)
        shutters(g, 4.203 * s, 1.969, 0.153, 2.514, 1.59, red)
        f.box(s * 1.545, 1.414, 0.078, 0.209, 2.826, 0.267, red)
        for (let j = 0; j < 7; j++) f.box(s * 1.545, 0.177 + j * 0.414, 0.219, 0.209, 0.191, 0.021, bone)
        anchor(g, 6.17 * s, 1.938, 3.434, 0.194, frame)
        g.strut([6.17 * s, 2.374, 1.937], [5.277 * s, 3.194, 1.937], 0.076, frame)
        striped(g, 2.021 * s, 3.799, 1.065, 0.194)
        const side = inside(p, 7.088 * s, 4.439, s * Math.PI * 0.5)
        for (const b of [g, f]) b.frame(side.x, side.z, side.yaw)
        masonry(g, 0, 0.39, 0.02, 8.963, 0.746, 0.839)
        window(g, -1.961, 1.992, 0.032, 2.361, 1.577, bone, s < 0, 3)
        window(g, 1.907, 1.976, 0.037, 2.386, 1.592, bone, s > 0, 3)
        for (const b of [g, f]) b.frame(p.x, p.z, p.yaw)
      }
      g.box(0, 3.101, -0.129, 3.19, 0.579, 0.41, frame, true)
      g.overhang(0, 3.101, -0.129, 3.19, 0.579, 0.41)
      gable(g, f, 0, 3.176, -3.792, 15.718, 12.974, 6.931, 0x798684, frame)
      triangle(g, 0, 3.164, 0.591, 15.399, 6.779, timber)
      triangle(g, 0, 3.164, -9.327, 15.399, 6.779, timber)
      g.surface = surface.wood
      g.box(0, 3.308, 1.117, 13.986, 0.191, 3.363, frame, true)
      g.overhang(0, 3.308, 1.117, 13.986, 0.191, 3.363)
      g.box(0, 3.301, 2.722, 13.92, 0.27, 0.25, 0x563526, true)
      sign(g, 0, 3.681, 2.853, 6.527, 1.219, art.rescue, frame)
      sign(f, 0, 2.662, 0.284, 2.375, 0.459, art.hike)
      for (const s of [-1, 1]) {
        window(g, 3.286 * s, 4.933, 0.677, 1.571, 1.292, bone, true)
        f.box(3.296 * s, 4.079, 0.733, 1.936, 0.121, 0.292, 0x986039, true)
        g.box(1.937 * s, 3.823, 2.714, 0.088, 0.939, 0.088, frame)
        g.strut([s * 6.821, 3.612, 0.721], [0, 9.511, 0.721], 0.081, frame)
        f.box(s * 1.249, 5.353, 0.653, 0.103, 3.829, 0.149, frame)
      }
      g.surface = surface.canvas
      g.box(0, 6.392, 0.746, 1.866, 1.854, 0.187, bone, true)
      g.box(0, 6.392, 0.856, 1.479, 0.466, 0.044, red, true)
      g.box(0, 6.392, 0.861, 0.469, 1.481, 0.046, red, true)
      g.box(-6.326, 6.067, -4.429, 0.074, 12.047, 0.082, iron)
      for (let i = 0; i < 4; i++) g.box(-6.325, 10.691 + 0.415 * i, -4.429, 2.222 - 0.27 * i, 0.052, 0.045, bone)
      g.surface = surface.beacon
      g.box(-6.325, 12.291, -4.429, 0.167, 0.217, 0.151, red)
      chimney(g, f, 3.026, -6.927, 8.694)
      firewood(g, 5.017, 0.993, 1.974, 0.891)
      skis(g, f, -4.957, 0.924, 5)
      bench(g, f, -2.936, 1.445, 1.684, false)
      rescueRoom(g, f, r)
    },
    93,
    641,
    58
  )
}

/** The lower hotel recedes behind each successive terrace. Each level ends
 * at the same rear wall but the depth of its sun deck is independent. */
function hotel(lot: Lot) {
  const p = shelters.hotel
  lot(
    'Hotel Bîlea Cascadă',
    p,
    terraces.falls.y,
    (g, f) => {
      const w = 24.17,
        d = 22.696,
        cement = 0xddd4bb,
        rail = 0x573c2b
      g.surface = surface.render
      g.box(0, 1.774, -d / 2 - 0.952, w, 3.548, d, 0x7d8074)
      g.solid(0, -d / 2 - 0.952, w, d, 16.85, 'concrete')
      g.pool(0, -10.433, 32.33, 30.973)
      masonry(g, 0, 1.735, -0.942, w, 3.441)
      for (let j = 0; j < 6; j++) {
        const x = -9.92 + j * 3.976
        g.box(x, 1.813, 1.041, 0.46, 3.616, 0.485, cement)
        g.solid(x, 1.041, 0.46, 0.485, 3.61, 'concrete')
        g.pool(x, 1.041, 2.015, 2.167)
        if (j !== 2 && j !== 3) window(g, x, 1.843, -0.878, 2.535, 1.568, bone, j % 2 === 0, 3)
      }
      g.box(0, 1.537, -0.826, 4.715, 3.041, 0.149, rail)
      for (const s of [-1, 1]) {
        window(g, s * 1.045, 1.687, -0.71, 1.989, 2.504, bone, false, 2)
        bench(g, f, s * 6.236, 2.221, 3.797)
      }
      const slabDepth = d + 4.415
      for (let j = 0; j < 4; j++) {
        const y = 3.478 + j * 3.199,
          edge = 2.853 - 2.706 * j
        const length = slabDepth - 2.706 * j
        g.surface = surface.render
        g.box(0, y, edge - length / 2, w + 2.604, 0.365, length, cement, true)
        g.box(0, y + 1.747, edge - 3.727 - (length - 4.619) / 2, w, 3.135, length - 4.619, cement, true)
        g.overhang(0, y, edge - 1.742, w + 2.609, 0.365, 3.486)
        for (const s of [-1, 1]) {
          g.box(s * 12.98, y + 0.217, edge - 0.149, 0.346, 0.291, 0.434, bone)
          g.strut([s * 12.43, y + 0.279, edge - 0.377], [s * 12.43, y + 3.263, edge - 3.056], 0.171, cement)
        }
        guardRail(g, 0, edge - 0.242, w + 1.948, y + 0.19, 1.081, rail, false)
        for (let k = 0; k < 6; k++) {
          const x = -9.937 + k * 3.991
          window(g, x, y + 1.721, edge - 3.684, 2.747, 1.824, bone, (k + 2 * j) % 5 === 0, 3)
          f.box(x + 1.796, y + 1.745, edge - 3.533, 0.139, 3.163, 0.438, 0xadac97)
          if ((2 * k + j) % 3 === 0) planter(f, x, y + 1.263, edge - 0.208, 1.939)
        }
      }
      g.surface = surface.render
      sheet(
        g,
        [-13.55, 16.498, -7.729],
        [13.55, 16.498, -7.729],
        [13.55, 17.245, -24.12],
        [-13.55, 17.245, -24.12],
        0.375,
        0x8e9488,
        cement
      )
      for (const s of [-1, 1]) {
        const a = inside(p, 12.13 * s, 0, Math.PI * 0.5 * s)
        for (const b of [g, f]) b.frame(a.x, a.z, a.yaw)
        masonry(g, s * 12.331, 1.697, 0.057, 22.335, 3.363)
        for (let j = 0; j < 4; j++) {
          const y = 5.251 + j * 3.199
          for (let i = j; i < 6; i++) {
            window(g, s * (3.28 + i * 3.574), y, 0.065, 1.744, 1.283, bone, (j + i) % 5 === 0)
          }
        }
        for (const b of [g, f]) b.frame(p.x, p.z, p.yaw)
      }
      sign(g, 0, 3.745, 3.048, 8.247, 1.509, art.hotel, 0x583929)
      // The accessible stone rand and benches under the projecting first deck.
      paving(g, 0, 1.987, 28.343, 5.698, 0x928e7d)
      for (const s of [-1, 1]) guardRail(g, 8.646 * s, 4.635, 9.588, 0, 1.068, iron)
    },
    82,
    795
  )
}

export function cascade(lot: Lot) {
  const t = terraces.falls
  hut(lot)
  hotel(lot)
  lot('Cascadă / trasee', t, t.y, (g, f) => {
    boardPost(g, 13.741, -17.953, art.roadLow, 3.697, 0.813)
    lampPost(g, f, -19.548, -18.295)
    lampPost(g, f, 21.737, -21.296)
    for (const x of [6.418, 12.54]) picnic(g, f, x, -26.839)
    for (const x of [-38.286, -31.145]) picnic(g, f, x, -19.844)
    bench(g, f, 25.463, -30.173)
    for (const k of [-1, 1]) {
      anchor(g, 4.824 + k * 1.536, -18.921, 2.675, 0.146, oak)
      f.box(4.824 + k * 1.536, 1.086, -18.838, 0.151, 0.093, 0.092, bone)
      f.box(4.824 + k * 1.536, 1.179, -18.838, 0.151, 0.093, 0.092, red)
    }
    wallBoard(g, 4.824, 1.558, -18.883, 2.921, 2.029, art.route)
    g.solid(4.824, -18.881, 3.076, 0.152, 2.683, 'wood')
    g.box(4.824, 2.83, -18.903, 3.653, 0.175, 0.866, oak, true)
  })
}
