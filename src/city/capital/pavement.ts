import { local, type Pose } from '../../world.ts'
import { Batch, surface, type Vec } from '../batch.ts'
import type { District } from '../beltway.ts'
import { turned } from '../estuary.ts'
import { random, foliage } from '../atlas.ts'
import { bench } from '../street.ts'
import type { Clearance } from './placement.ts'
import { face, site, ivory, bone, lettering } from './masonry.ts'
import { cases, columns } from './displays.ts'
import { outsideStops } from './arbor.ts'

const tau = 2 * Math.PI,
  steel = 0x9a9182,
  iron = 0x393e3d,
  tyre = 0x221f1f,
  blue = 0x205d84,
  red = 0x923c32,
  copper = 0x89654b

function pttr(g: Batch, p: Pose) {
  face(g, p)
  g.surface = surface.canvas
  g.beginProp('cabinet')
  g.pool(0.13, 0.01, 3.3, 2.7)
  g.solid(0, -0.17, 1.31, 0.86, 2.36, 'metal')
  g.box(0, 1.075, -0.503, 1.28, 2.15, 0.124, blue)
  g.box(0, 0.15, -0.068, 1.37, 0.3, 1.13, 0x928879)
  g.box(0, 0.92, -0.261, 1.101, 0.075, 0.41, steel, true)
  g.box(0, 2.213, 0, 1.47, 0.31, 1.21, blue, true)
  g.box(0, 2.414, 0, 1.52, 0.092, 1.26, bone, true)
  for (const s of [-1, 1]) {
    g.box(0.609 * s, 1.177, 0.438, 0.077, 2.28, 0.074, steel)
    g.box(0.608 * s, 0.806, 0, 0.088, 1.28, 0.913, blue)
    g.box(0.61 * s, 1.465, 0.016, 0.088, 0.084, 0.945, steel)
    g.box(0.609 * s, 1.847, 0.015, 0.083, 0.045, 0.919, steel)
    g.box(0.616 * s, 0.941, 0, 0.108, 0.13, 0.91, ivory)
  }
  for (const [x, y, z] of [
    [-0.306, 1.531, -0.278],
    [0.283, 1.521, -0.282],
  ]) {
    g.box(x, y, z, 0.454, 0.79, 0.263, 0x1e547b, true)
    g.box(x, y + 0.16, z + 0.148, 0.42, 0.421, 0.074, 0x437a9a, true)
    g.box(x, y - 0.15, z + 0.164, 0.344, 0.17, 0.061, 0x343737)
    g.box(x, y - 0.131, z + 0.194, 0.21, 0.062, 0.032, steel)
    g.box(x + 0.064, y + 0.297, z + 0.188, 0.127, 0.036, 0.027, tyre)
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      g.box(x + 0.038 + 0.079 * Math.cos(a), y + 0.103 + 0.079 * Math.sin(a), z + 0.192, 0.034, 0.035, 0.031, bone)
    }
    const u = x - 0.137
    g.box(u, y + 0.12, z + 0.222, 0.039, 0.266, 0.069, tyre)
    for (const s of [-1, 1]) g.box(u, y + 0.121 + 0.119 * s, z + 0.233, 0.073, 0.089, 0.111, tyre)
    for (let j = 0; j < 7; j++) {
      const wire = (t: number): Vec => [
        u + 0.21 * t,
        y - 0.386 * Math.sin(Math.PI * t) - 0.263 * t,
        z + 0.191 + 0.06 * Math.sin(t * 5.7),
      ]
      g.strut(wire(j / 7), wire((j + 1) / 7), 0.009, tyre)
    }
  }
  g.surface = surface.light
  g.box(0, 2.033, 0.067, 0.78, 0.077, 0.165, 0xffdb94, true)
  lettering(g, 'TELEFON', 0, 2.214, 0.619, 0.151, ivory, true)
  face(g, p, 0, 0, Math.PI)
  lettering(g, 'PTTR', 0, 1.38, 0.589, 0.225, ivory)
  g.endProp()
  face(g, p, 1.23, 0.287)
  g.beginProp('cabinet')
  g.solid(0, 0, 0.671, 0.421, 1.57, 'metal')
  g.pool(0.08, 0.02, 1.52, 1.12)
  g.surface = surface.canvas
  g.box(0, 0.52, 0, 0.18, 1.039, 0.169, iron)
  g.box(0, 1.219, 0, 0.676, 0.791, 0.436, red, true)
  g.box(0, 1.639, 0, 0.721, 0.089, 0.47, 0x794635, true)
  g.box(0, 1.383, 0.222, 0.476, 0.066, 0.052, tyre)
  g.box(0, 1.447, 0.269, 0.538, 0.065, 0.132, copper, true)
  g.box(0, 1.018, 0.228, 0.319, 0.113, 0.042, ivory)
  lettering(g, 'POȘTA', 0, 1.231, 0.228, 0.092, 0xffcb68)
  g.endProp()
}

function bicycle(g: Batch, p: Pose, ink: number) {
  face(g, p)
  g.surface = surface.canvas
  g.beginProp('barrier')
  g.solid(0, 0, 1.94, 0.56, 1.051, 'metal')
  g.pool(0.018, 0.012, 2.84, 1.19)
  for (const s of [-1, 1]) {
    const x = s * 0.581
    const centre: Vec = [x, 0.363, 0]
    const tyreAt = (j: number, r: number): Vec => [
      x + r * Math.cos((tau * j) / 22),
      0.363 + r * Math.sin((tau * j) / 22),
      0,
    ]
    for (let j = 0; j < 22; j++) {
      g.strut(tyreAt(j, 0.352), tyreAt(j + 1, 0.352), 0.022, tyre)
      g.strut(tyreAt(j, 0.324), tyreAt(j + 1, 0.324), 0.012, steel)
      if (j % 2) g.strut(centre, tyreAt(j, 0.336), 0.005, steel)
      if (j < 11) g.strut(tyreAt(j, 0.396), tyreAt(j + 1, 0.396), 0.013, steel)
    }
    g.box(x, 0.365, 0, 0.062, 0.061, 0.14, steel)
  }
  const b: Vec = [-0.581, 0.363, 0],
    front: Vec = [0.581, 0.363, 0],
    saddle: Vec = [-0.181, 0.866, 0],
    hub: Vec = [-0.083, 0.346, 0],
    stem: Vec = [0.386, 0.853, 0]
  for (const [a, c] of [
    [b, saddle],
    [saddle, stem],
    [b, hub],
    [hub, saddle],
    [hub, stem],
    [stem, front],
    [stem, [0.368, 1.07, 0] as Vec],
  ])
    g.strut(a, c, 0.024, ink)
  g.box(-0.208, 0.946, 0, 0.248, 0.084, 0.164, 0x4e3128, true)
  g.box(-0.208, 0.846, 0, 0.043, 0.19, 0.058, steel)
  g.box(0.368, 1.067, 0, 0.051, 0.041, 0.641, steel)
  g.box(-0.615, 0.772, 0, 0.554, 0.044, 0.231, steel)
  g.box(-0.883, 0.743, 0, 0.063, 0.068, 0.114, red)
  g.box(0.538, 0.795, 0, 0.111, 0.084, 0.09, bone)
  for (const s of [-1, 1]) {
    g.box(0.319, 1.068, s * 0.274, 0.19, 0.06, 0.073, tyre)
    g.strut([-0.082, 0.35, 0.08 * s], [-0.076, 0.35 + s * 0.146, 0.08 * s], 0.021, iron)
    g.box(-0.076, 0.35 + s * 0.146, 0.13 * s, 0.089, 0.039, 0.127, tyre)
    g.strut([-0.581, 0.364, 0.02], [-0.586 + 0.194 * s, 0.747, 0.017], 0.012, steel)
    g.box(0.293 * s, 0.346, -0.189, 0.048, 0.692, 0.055, iron)
  }
  g.box(0, 0.71, -0.189, 0.634, 0.065, 0.057, iron)
  for (let i = 0; i < 8; i++) {
    const loop = (t: number): Vec => [
      0.157,
      0.732 + 0.089 * Math.cos((t * tau) / 8),
      -0.076 + 0.156 * Math.sin((t * tau) / 8),
    ]
    g.strut(loop(i), loop(i + 1), 0.012, tyre)
  }
  g.endProp()
}

function urn(g: Batch, p: Pose, seed: number) {
  face(g, p)
  const colour = seed % 2 ? 0xa2977d : 0xa98c68
  g.beginProp('planter')
  g.solid(0, 0, 1.33, 1.33, 0.79)
  g.pool(0.12, -0.028, 3.6, 3.2)
  g.surface = surface.render
  turned(
    g,
    0,
    0,
    [
      [0.009, 0.631],
      [0.11, 0.631],
      [0.159, 0.469],
      [0.61, 0.768],
      [0.68, 0.78],
      [0.749, 0.797, bone],
      [0.76, 0.66],
      [0.74, 0.059, 0x4c3726],
    ],
    colour,
    9
  )
  g.surface = surface.canvas
  const rng = random(seed)
  for (let i = 0; i < 10; i++) {
    const h = 0.431 + rng() * 0.319
    const w = 0.43 + rng() * 0.259
    face(g, p, 0, 0, tau * rng())
    g.quad(
      [-w, 0.64, 0.26],
      [w, 0.64, -0.26],
      [w * 0.83, 0.74 + h, 0.41],
      [-w * 0.67, 0.74 + h, 0.63],
      i % 3 ? 0x9bc07a : 0xdfa068,
      foliage(i % 3 ? 1 : 0)
    )
  }
  for (let i = 0; i < 14; i++) {
    const x = (rng() - 0.5) * 0.81,
      z = (rng() - 0.5) * 0.76
    g.box(x, 0.97 + rng() * 0.34, z, 0.067, 0.061, 0.073, i % 3 ? 0xc15732 : 0xf2bc64)
  }
  g.endProp()
}

function litterBin(g: Batch, p: Pose) {
  face(g, p)
  g.beginProp('bin')
  g.solid(0, 0, 0.524, 0.518, 0.993, 'metal')
  g.pool(0.06, 0.046, 1.56, 1.33)
  g.surface = surface.canvas
  turned(
    g,
    0,
    0,
    [
      [0.01, 0.213],
      [0.18, 0.216],
      [0.22, 0.254],
      [0.803, 0.258],
      [0.841, 0.29],
      [0.899, 0.29, iron],
      [0.899, 0.193],
      [0.704, 0.184, tyre],
    ],
    0x557064,
    9
  )
  g.box(0.11, 0.783, 0.031, 0.099, 0.156, 0.123, bone)
  g.box(-0.061, 0.841, 0.022, 0.14, 0.12, 0.17, 0xa58451)
  for (let i = 0; i < 8; i++) {
    face(g, p, 0, 0, (i * tau) / 8)
    g.box(0, 0.569, 0.251, 0.051, 0.418, 0.04, iron)
  }
  g.endProp()
}

const phones = [
  site(0, 43.72, 1005, -0.4),
  site(0, -75, 964, 2.89),
  site(0, 54, 870, -2),
  site(1, 21.5, 1004, -0.23),
  site(1, -261, 1017, 0.1),
  site(1, 321, 1030, -0.86),
  site(2, -43, 1041, 0.1),
  site(2, 34.4, 1043, 0.14),
  site(2, 275, 965, Math.PI),
  site(3, -59, 1007, -0.08),
  site(3, 62.2, 1004, 0.06),
  site(3, 18.3, 968, Math.PI),
]
const squares = [
  [0, 0],
  [1, 0],
  [1, 292],
  [2, 0],
  [3, -104],
  [3, 82],
  [1, -296],
  [0, -300],
  [2, 302],
]
export function furniture(d: District, room: Clearance) {
  for (const p of phones)
    if (room(p, 2.53) && outsideStops(p, 1.58)) d.patch('PTTR / cabină ' + p.x, (g) => pttr(g, p))
  for (const [i, p] of [...cases, ...columns].entries()) {
    const q = { ...local(p, i % 2 ? 4.6 : -4.6, 0.083), yaw: p.yaw + (i % 4) * 0.19 }
    if (room(q, 1.44) && outsideStops(q, 1.54))
      d.patch('Rastel / ' + i, (g) => bicycle(g, q, [blue, red, 0x739290][i % 3]))
  }
  for (const [side, u] of squares) {
    d.patch('Piațetă / ' + side + ' / ' + u, (g) => {
      const rng = random(33 * side + 5 * u + 899)
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const w = i % 2 ? 25.67 : 13.12
          const p = site(side, u + s * w, 1006.3 + i * 8.46, (-s * Math.PI) / 2)
          if (room(p, 2.61) && outsideStops(p, 1.65)) {
            urn(g, p, Math.floor(rng() * 200))
            const t = local(p, 3.31, 0)
            if (room(t, 2.15) && outsideStops(t, 1.36)) bench(g, t.x, t.z, p.yaw)
            const b = { ...local(p, 5.43, 0.21), yaw: p.yaw }
            if (room(b, 1.03) && outsideStops(b, 0.64)) litterBin(g, b)
          }
        }
    })
  }
}

// A bevel meets the asphalt, with short inset drains. The low kerb is
// flush at each crosswalk and junction to maintain accessible approaches.
export function kerb(g: Batch, p: Pose) {
  face(g, p)
  const rng = random(Math.abs(117 * p.x + p.z * 981 + 4))
  g.surface = surface.render
  for (const sign of [-1, 1]) {
    const z = sign * 6.61
    for (let i = -26; i <= 26; i++) {
      const a = i * 3.23 - 1.6,
        b = a + 3.19
      const h = 0.076 + rng() * 0.033,
        colour = i % 3 ? 0xaa9e87 : 0x9c917e
      const x = z - sign * 0.132,
        y = z + sign * 0.129
      g.quad([a, 0.006, x], [b, 0.006, x], [b, h, x + 0.049 * sign], [a, h, x + 0.049 * sign], colour)
      g.quad([a, h, x + 0.049 * sign], [b, h, x + 0.049 * sign], [b, h, y], [a, h, y], colour)
      g.quad([a, h, y], [b, h, y], [b, 0.001, y + 0.11 * sign], [a, 0.001, y + 0.11 * sign], colour)
      if (i % 8) continue
      const r = z - 0.5 * sign
      // A gully: a worn cast frame, a dark pit and nine bars across it.
      const slab = (x0: number, x1: number, half: number, y: number, colour: number) =>
        g.quad([x0, y, r + half], [x1, y, r + half], [x1, y, r - half], [x0, y, r - half], colour)
      g.surface = surface.metal
      slab(a, a + 0.76, 0.28, 0.014, 0x77726a)
      g.surface = surface.canvas
      slab(a + 0.05, a + 0.71, 0.23, 0.017, 0x1f1d1b)
      g.surface = surface.metal
      for (let k = 0; k < 9; k++) slab(a + 0.068 + k * 0.073, a + 0.108 + k * 0.073, 0.23, 0.02, 0x8a847a)
      g.surface = surface.render
    }
  }
}
