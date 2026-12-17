import { entrances, inside, shelters } from '../../../carpati/places.ts'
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
  red,
  sign,
  slate,
  striped,
  telephone,
  wallBoard,
  window,
  zinc,
} from './fixtures.ts'
import { anchor, chimney, gable, planter, porch, triangle } from './architecture.ts'
import { bench, boardPost, lampPost, picnic, tricolor } from './forecourts.ts'
import type { Lot } from './lots.ts'

export function tires(g: Batch, f: Batch, x: number, z: number, n: number) {
  g.surface = surface.canvas
  for (let i = 0; i < n; i++) {
    const y = 0.033 + i * 0.192,
      u = x + 0.036 * Math.cos(i * 4.68)
    lathe(
      g,
      u,
      z,
      [
        [y, 0.294],
        [y + 0.028, 0.316],
        [y + 0.153, 0.316],
        [y + 0.192, 0.285],
        [y + 0.192, 0.177],
        [y + 0.138, 0.156],
        [y, 0.161],
      ],
      0x262727,
      12
    )
    f.surface = surface.canvas
    for (const a of [0.04, 0.082, 0.14])
      lathe(
        f,
        u,
        z,
        [
          [y + a, 0.317],
          [y + a + 0.013, 0.318],
        ],
        0x17181a,
        12
      )
  }
  g.pool(x, z, 1.38, 1.22)
  g.solid(x, z, 0.592, 0.584, n * 0.192, 'rubber')
}

export function oil(g: Batch, f: Batch, x: number, z: number, tint: number) {
  g.surface = surface.metal
  lathe(
    g,
    x,
    z,
    [
      [0.022, 0.31],
      [0.891, 0.31],
      [0.893, 0],
    ],
    tint,
    12
  )
  f.surface = surface.canvas
  for (const a of [0.074, 0.321, 0.649, 0.86])
    lathe(
      f,
      x,
      z,
      [
        [a, 0.324],
        [a + 0.032, 0.324],
      ],
      a < 0.2 ? iron : slate,
      12
    )
  f.box(x, 0.902, z + 0.221, 0.092, 0.032, 0.093, iron)
  f.box(x, 0.51, z + 0.308, 0.389, 0.211, 0.024, bone)
  f.box(x, 0.556, z + 0.324, 0.341, 0.036, 0.011, red)
  f.box(x, 0.496, z + 0.324, 0.221, 0.025, 0.011, blue)
  g.solid(x, z, 0.586, 0.586, 0.899, 'iron')
  g.pool(x, z, 1.62, 1.45)
}

function service(lot: Lot) {
  const t = terraces.gate,
    p = shelters.workshopBay
  lot('A.C.R. / asistență tehnică', p, t.y, (g, f, room) => {
    g.surface = surface.render
    g.box(0, 2.184, -5.51, 16.75, 4.368, 7.37, 0xc3b89e)
    g.solid(0, -5.51, 16.75, 7.37, 4.37, 'concrete')
    g.box(-5.628, 2.173, -0.918, 5.494, 4.346, 1.873, 0xc3b89e)
    g.solid(-5.628, -0.918, 5.494, 1.873, 4.348, 'concrete')
    g.pool(0, -4.238, 23.44, 14.01)
    g.box(0, 4.472, -3.527, 17.839, 0.241, 12.453, 0x69736c, true)
    g.box(0, 4.433, 2.708, 17.982, 0.61, 0.201, blue, true)
    g.box(0, 4.746, 2.73, 18.016, 0.098, 0.221, 0xf5b33f, true)
    g.overhang(0, 4.482, -3.53, 17.987, 0.567, 12.49)
    for (const x of [-8.29, -2.778, 2.763, 8.29]) {
      g.box(x, 2.211, 1.684, 0.329, 4.422, 0.381, bone)
      g.box(x, 0.65, 1.685, 0.368, 1.305, 0.422, blue)
      g.box(x, 1.383, 1.684, 0.394, 0.156, 0.432, 0xe3aa38)
      g.solid(x, 1.684, 0.383, 0.409, 4.428, 'concrete')
      g.pool(x, 1.684, 1.293, 1.51)
    }
    sign(g, -0.227, 4.522, 2.888, 6.597, 1.236, art.repair)
    window(g, -5.514, 2.369, 0.044, 3.257, 1.652, bone, true, 3)
    masonry(g, -5.633, 0.565, 0.046, 5.486, 1.058)
    g.surface = surface.metal
    g.box(5.453, 1.924, -1.732, 4.928, 3.848, 0.244, 0x495854)
    g.panel(5.453, 1.87, -1.594, 4.714, 3.61, art.louvres)
    sign(f, 5.416, 1.774, -1.465, 1.704, 0.421, art.speed, bone)
    g.box(0.09, 3.638, -1.72, 4.667, 1.117, 0.263, 0x445557)
    g.panel(0.09, 3.671, -1.574, 4.446, 0.974, art.louvres)
    f.surface = surface.wood
    f.box(0.072, 0.502, -1.382, 3.928, 0.993, 0.728, 0x5c513e)
    f.box(0.072, 1.021, -1.382, 4.094, 0.12, 0.837, oak, true)
    g.solid(0.072, -1.382, 3.974, 0.837, 1.068, 'wood')
    f.panel(-0.332, 2.08, -1.673, 2.512, 1.74, art.wall)
    f.panel(1.532, 2.246, -1.642, 0.829, 1.109, art.calendar)
    for (const x of [-4.314, -0.158, 5.235]) lamp(f, x, 4.297, 0.448, 0.383, 1.396)
    for (let i = 0; i < 5; i++) {
      room.box(1.28 - i * 0.242, 1.217, -1.375, 0.165, 0.312, 0.203, [blue, red, iron][i % 3])
      room.box(1.28 - i * 0.242, 1.387, -1.34, 0.073, 0.049, 0.067, dark)
    }
    tires(g, f, -7.066, 2.441, 4)
    tires(g, f, -6.29, 2.652, 2)
    oil(g, f, 7.371, 1.13, 0x9d3e2f)
    oil(g, f, 6.687, 0.822, blue)
    oil(g, f, 6.978, 0.309, 0x9d3e2f)
    for (const x of [-0.903, 0.864]) {
      g.surface = surface.metal
      g.box(x, 0.168, 0.918, 0.512, 0.265, 2.899, 0x635546)
      g.solid(x, 0.918, 0.512, 2.899, 0.306, 'iron')
      for (let j = 0; j < 7; j++) f.box(x, 0.319, j * 0.411 - 0.3, 0.526, 0.063, 0.078, iron)
    }
    g.box(-1.859, 0.745, 1.068, 0.573, 1.49, 0.686, 0xcd9539)
    g.solid(-1.859, 1.068, 0.573, 0.686, 1.49, 'iron')
    f.box(-1.859, 1.188, 1.431, 0.448, 0.323, 0.044, dark)
    f.panel(-1.859, 1.19, 1.466, 0.293, 0.289, art.pressure)
    f.strut([-1.66, 1.199, 1.197], [-1.385, 0.106, 1.741], 0.048, dark)
    f.strut([-1.385, 0.106, 1.741], [-0.834, 0.047, 1.347], 0.048, dark)
  })
}

function rest(lot: Lot) {
  const t = terraces.gate,
    p = shelters.rest
  lot('A.C.R. / popas', p, t.y, (g, f) => {
    g.surface = surface.boarding
    g.box(0, 1.674, -4.911, 11.081, 3.314, 9.832, 0x6d4937)
    g.solid(0, -4.911, 11.081, 9.832, 6.583, 'wood')
    g.pool(0, -4.822, 16.166, 16.512)
    triangle(g, 0, 3.269, 0.043, 11.21, 3.621, 0x855536)
    triangle(g, 0, 3.269, -9.873, 11.21, 3.621, 0x855536)
    gable(g, f, 0, 3.158, -4.162, 12.942, 13.787, 4.218, 0x839295)
    chimney(g, f, -2.728, -6.844, 7.393)
    porch(g, f, 0, 2.026, 10.994, 3.212, 3)
    g.surface = surface.wood
    g.box(0, 1.319, 0.067, 1.668, 2.606, 0.119, 0x422e25)
    window(g, 0, 1.839, 0.161, 1.229, 0.991, bone)
    for (const x of [-3.283, 3.283]) {
      window(g, x, 1.955, 0.088, 2.574, 1.656, bone, x > 0, 3)
      planter(f, x, 0.947, 0.368, 2.604)
    }
    window(g, 0, 5.044, 0.138, 1.612, 1.472, bone, true)
    sign(g, 0, 3.327, 2.232, 3.892, 0.97, art.lodge, oak)
    picnic(g, f, -4.854, 5.705)
    picnic(g, f, 4.621, 6.243)
    picnic(g, f, -0.164, 10.783)
  })
}

export function roadClub(lot: Lot) {
  const t = terraces.gate,
    p = entrances.control
  lot('A.C.R. / control orar', p, t.y, (g, f, room) => {
    const ochre = 0xe6a931,
      blueWall = 0x326171
    paving(g, 0, -1.768, 9.074, 8.445, 0x8d8980)
    g.pool(0, -2.651, 13.753, 11.876)
    g.surface = surface.render
    g.box(0, 1.711, -4.223, 8.413, 3.407, 3.416, 0xcabf9e)
    g.solid(0, -4.223, 8.413, 3.416, 3.432, 'concrete')
    for (const s of [-1, 1]) {
      g.box(s * 3.761, 1.639, -1.231, 0.879, 3.284, 2.781, blueWall)
      g.solid(s * 3.761, -1.231, 0.879, 2.781, 3.287, 'concrete')
      g.box(s * 3.711, 1.669, 0.247, 0.945, 3.318, 0.181, ochre)
      g.box(s * 3.711, 0.403, 0.366, 0.971, 0.836, 0.099, blueWall)
      g.box(s * 4.044, 1.977, 1.928, 0.19, 3.926, 0.194, iron)
      g.box(s * 4.044, 0.218, 1.928, 0.336, 0.401, 0.347, slate)
      g.solid(s * 4.044, 1.928, 0.31, 0.31, 3.946, 'iron')
      g.pool(s * 4.044, 1.928, 1.365, 1.275)
      g.strut([s * 4.044, 2.671, 1.933], [s * 4.044, 3.832, 0.689], 0.053, iron)
      f.box(s * 4.044, 1.638, 1.928, 0.228, 0.329, 0.23, ochre)
      window(g, s * 2.412, 1.997, -2.439, 1.287, 1.393, bone, s < 0)
      lamp(f, s * 2.041, 3.462, 0.197, 0.396, 1.087)
    }
    g.surface = surface.canvas
    g.box(0, 3.464, -1.663, 9.862, 0.147, 8.658, bone, true)
    g.box(0, 3.715, -1.663, 10.09, 0.366, 8.981, blueWall, true)
    g.box(0, 3.957, -1.663, 10.111, 0.125, 8.996, ochre, true)
    g.box(0, 4.084, -1.663, 10.273, 0.143, 9.041, zinc, true)
    g.overhang(0, 3.789, -1.653, 10.274, 0.777, 9.046)
    // The main club fascia is set back from the lip so the opening camera
    // sees both the canopy and the timekeeper's face.
    sign(g, 0, 2.875, 0.733, 6.696, 0.956, art.control, bone)
    for (const s of [-1, 1]) g.box(s * 2.737, 3.589, 0.721, 0.079, 0.735, 0.077, iron)
    sign(g, 0, 4.803, -1.114, 4.847, 0.942, art.road)
    for (const s of [-1, 1]) g.box(s * 1.771, 4.387, -1.275, 0.108, 0.745, 0.123, iron)
    desk(g, 0, 0.017, 6.769, 0x754836)
    g.surface = surface.canvas
    g.box(0, 0.542, 0.433, 6.721, 0.694, 0.071, blueWall)
    g.box(0, 0.83, 0.474, 6.673, 0.055, 0.028, ochre)
    sign(g, 0, 0.509, 0.489, 2.897, 0.579, art.guard, bone)
    f.panel(-3.724, 1.984, 0.349, 0.795, 1.168, art.rally)
    f.panel(3.721, 1.954, 0.349, 0.801, 1.106, art.calendar)
    wallBoard(f, 0, 1.881, -2.357, 2.693, 1.922, art.route)
    sign(f, 2.504, 1.56, -0.014, 1.354, 0.274, art.time)
    for (const x of [-2.504, 2.501]) {
      f.box(x, 1.836, -0.16, 0.116, 3.02, 0.087, blueWall)
      f.box(x, 2.366, -0.164, 1.373, 0.088, 0.097, blueWall)
      f.box(x, 1.213, -0.174, 1.484, 0.224, 0.183, blueWall)
    }
    ledger(room, -0.824, 0.036)
    telephone(room, 1.46, 0.096, 1.069, 0x89332a)
    room.box(2.221, 1.199, -0.081, 0.341, 0.261, 0.155, iron)
    room.panel(2.221, 1.198, 0.001, 0.301, 0.214, art.louvres)
    room.strut([2.31, 1.311, -0.064], [2.697, 1.969, -0.113], 0.009, iron)
    room.box(-1.813, 1.12, -0.033, 0.311, 0.096, 0.441, blueWall)
    room.box(-1.813, 1.181, -0.033, 0.299, 0.033, 0.43, paperWhite)
    room.box(-1.813, 1.221, -0.033, 0.342, 0.044, 0.447, red)
    sign(f, -2.504, 1.849, -0.028, 0.572, 0.572, art.clock, iron)
    sign(f, 2.504, 2.027, -0.03, 0.633, 0.331, art.badge, blue)
    g.surface = surface.metal
    g.box(-4.693, 3.551, 0.261, 0.149, 7.106, 0.151, iron)
    g.solid(-4.693, 0.261, 0.171, 0.171, 7.111, 'iron')
    sign(g, -4.681, 5.972, 0.406, 3.672, 1.972, art.badge, blue)
    tricolor(g, f, 3.988, -1.287, 7.599)
    for (let j = 0; j < 2; j++) {
      const x = -5.547 - 1.719 * j
      striped(g, x, 0.024, 1.144, 0.18)
    }
    tires(g, f, -5.894, -1.293, 4)
    tires(g, f, -6.631, -1.238, 3)
    oil(g, f, -7.548, -1.281, blue)
    planter(f, 2.536, 0.143, 0.631, 1.442)
    planter(f, -2.569, 0.148, 0.631, 1.442)
    bench(g, f, 6.769, 0.301, 3.04)
    // A boom parked upright at the service lane never crosses the player path.
    g.surface = surface.canvas
    g.box(9.176, 0.571, -0.277, 0.598, 1.153, 0.671, red)
    g.solid(9.176, -0.277, 0.602, 0.682, 1.271, 'iron')
    for (let i = 0; i < 13; i++) {
      const point = (k: number): [number, number, number] => [9.176 + 0.117 * k, 1.064 + 0.374 * k, -0.295]
      g.strut(point(i), point(i + 1), 0.093, i % 2 ? red : bone)
    }
    g.pool(9.176, -0.277, 1.56, 1.61)
  })
  lot('A.C.R. / intrare', t, t.y, (g, f) => {
    boardPost(g, -13.952, -14.722, art.road, 5.606, 1.031)
    boardPost(g, 25.72, -15.521, art.start, 3.754, 0.899)
    for (const x of [-28.322, 28.773]) lampPost(g, f, x, -15.748)
    for (const s of [-1, 1])
      for (let j = 0; j < 7; j++) slab(g, s * 11.246, 0.027, -(15.388 + j * 1.559), 0.109, 0.86, 0xe4cda2)
    bench(g, f, -9.721, -29.618)
    picnic(g, f, 8.249, -44.681)
  })
  service(lot)
  rest(lot)
}
const paperWhite = 0xd6c6a9
