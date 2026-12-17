import { surface, type Vec } from '../../city/batch.ts'
import {
  type Craft,
  type Update,
  enamel,
  charcoal,
  pine,
  cream,
  gold,
  stool,
  cabinet,
  lathe,
  tube,
  ellipsoid,
} from './craft.ts'
import { milk } from './market.ts'
import { vapour } from './vapour.ts'

const white = 0xefe3c1,
  chrome = 0x99a9ad,
  iron = 0x372f2e,
  coral = 0xad462d,
  cupboard = 0x659184
function stove(g: Craft) {
  const x = 5.21,
    z = -27.173
  g.surface = enamel
  g.mass(x, z, 1.14, 1.021, 1.012, white, 'metal')
  g.box(x, 0.948, z, 1.178, 0.113, 1.086, 0xd7d1b3, true)
  g.box(x, 0.48, z + 0.51, 0.967, 0.527, 0.044, 0x443c32)
  g.box(x, 0.472, z + 0.544, 0.833, 0.398, 0.026, 0x31343a)
  for (const s of [-1, 1]) {
    g.box(x + s * 0.398, 0.761, z + 0.612, 0.043, 0.039, 0.127, 0x462a1c)
    g.box(x, 0.496 + 0.091 * s, z + 0.56, 0.739, 0.018, 0.02, chrome)
    for (const k of [-1, 1]) {
      const u = x + s * 0.28,
        v = z + k * 0.26
      tube(g, u, 1.022, v, 0.175, 0.038, 0x323837)
      tube(g, u, 1.056, v, 0.121, 0.043, iron)
      g.strut([u - 0.22, 1.101, v], [u + 0.22, 1.102, v], 0.018, iron)
      g.strut([u, 1.1, v - 0.22], [u, 1.1, v + 0.22], 0.018, iron)
    }
  }
  g.box(x, 0.766, z + 0.663, 0.873, 0.054, 0.038, iron)
  for (let i = 0; i < 5; i++) {
    const u = x + (i - 2) * 0.201
    ellipsoid(g, u, 0.907, z + 0.552, 0.117, 0.117, 0.081, iron, 10, 5)
    g.box(u, 0.934, z + 0.592, 0.014, 0.046, 0.017, white)
  }
  g.box(x, 1.542, z - 0.51, 1.146, 1.043, 0.061, white)
  g.box(x, 1.535, z - 0.476, 0.974, 0.879, 0.018, 0xc0c7b1)
  g.box(x, 1.532, z - 0.458, 0.962, 0.865, 0.015, 0xe3d8b8)
  const px = x - 0.271,
    pz = z + 0.203
  lathe(
    g,
    px,
    1.114,
    pz,
    [
      [0.158, 0.001],
      [0.218, 0.059],
      [0.218, 0.253],
      [0.227, 0.261],
      [0.214, 0.274],
      [0.202, 0.246],
      [0.194, 0.126],
    ],
    0xf8e2af,
    16
  )
  tube(g, px, 1.37, pz, 0.229, 0.018, 0x2a455a, 20)
  tube(g, px, 1.39, pz, 0.202, 0.003, 0xa67038, 17)
  for (let i = 0; i < 23; i++) {
    const a = 2.399 * i,
      r = 0.174 * Math.sqrt(i / 23)
    ellipsoid(
      g,
      px + Math.cos(a) * r,
      1.392,
      pz + Math.sin(a) * r,
      0.047,
      0.036,
      0.044,
      [0x777e29, 0x96a242, 0xd07127][i % 3],
      6,
      3
    )
  }
  for (const s of [-1, 1]) {
    g.box(px + s * 0.252, 1.298, pz, 0.094, 0.051, 0.056, 0x293f4f)
    g.box(px + s * 0.302, 1.312, pz, 0.071, 0.043, 0.113, 0x293f4f)
  }
  g.strut([px - 0.068, 1.337, pz + 0.066], [px + 0.263, 1.691, pz + 0.031], 0.018, 0xc89954)
  lathe(
    g,
    x + 0.24,
    1.12,
    z - 0.234,
    [
      [0.162, 0],
      [0.181, 0.097],
      [0.148, 0.183],
      [0.101, 0.252],
      [0.072, 0.291],
      [0.048, 0.309],
    ],
    coral,
    12
  )
  g.strut([x + 0.124, 1.302, z - 0.228], [x + 0.209, 1.585, z - 0.229], 0.019, iron)
  g.strut([x + 0.344, 1.292, z - 0.228], [x + 0.319, 1.584, z - 0.229], 0.02, iron)
  g.strut([x + 0.196, 1.585, z - 0.229], [x + 0.331, 1.585, z - 0.229], 0.024, iron)
  g.strut([x + 0.334, 1.244, z - 0.243], [x + 0.477, 1.414, z - 0.224], 0.041, coral)
  // Freestanding enamel cooker and a hood with a jointed vent.
  g.box(x, 2.214, z - 0.146, 1.482, 0.143, 0.921, 0xb7bba7, true)
  g.box(x, 2.334, z - 0.278, 1.203, 0.107, 0.702, cupboard, true)
  g.box(x, 2.512, z - 0.371, 0.63, 0.374, 0.47, white)
  tube(g, x, 2.701, z - 0.372, 0.21, 0.705, chrome)
  for (const h of [2.78, 2.861, 3.225, 3.307]) tube(g, x, h, z - 0.372, 0.219, 0.031, 0x69716a)
}

function sink(g: Craft) {
  const x = 6.9,
    z = -27.2
  cabinet(g, x, z, 2.08, 1.032, 1.04, cupboard)
  g.box(x - 0.078, 1.083, z + 0.02, 1.118, 0.062, 0.741, 0x838775, true)
  g.box(x - 0.078, 1.117, z + 0.02, 1.017, 0.009, 0.683, 0x515f5f)
  g.box(x - 0.078, 1.121, z + 0.02, 0.935, 0.01, 0.593, 0x738b8b)
  const path: Vec[] = [
    [x, 1.068, z - 0.366],
    [x, 1.404, z - 0.366],
    [x, 1.466, z - 0.238],
    [x, 1.453, z - 0.045],
    [x, 1.371, z - 0.027],
  ]
  for (let j = 1; j < path.length; j++) g.strut(path[j - 1], path[j], 0.023, chrome)
  for (const s of [-1, 1]) {
    tube(g, x + 0.187 * s, 1.098, z - 0.321, 0.036, 0.089, chrome, 9)
    tube(g, x + 0.187 * s, 1.178, z - 0.321, 0.048, 0.036, s === -1 ? coral : 0x42738a, 9)
  }
  for (let i = 0; i < 6; i++) tube(g, x + 0.733, 1.08 + i * 0.031, z, 0.21, 0.021, i % 2 ? white : 0xb6b8ae, 13)
  g.box(x, 2.332, z - 0.241, 1.963, 0.94, 0.523, cupboard)
  for (const s of [-1, 1]) {
    g.box(x + 0.483 * s, 2.333, z + 0.027, 0.936, 0.912, 0.029, white)
    g.panel(x + 0.48 * s, 2.364, z + 0.053, 0.84, 0.594, undefined, 0x557270)
    for (let i = 0; i < 6; i++)
      g.box(x + 0.48 * s + 0.078 * (i - 2.5), 2.368, z + 0.062, 0.024, 0.588, 0.019, 0x688b83)
    g.box(x + 0.174 * s, 1.941, z + 0.093, 0.243, 0.023, 0.081, chrome)
  }
}

function jars(g: Craft, x: number, z: number) {
  cabinet(g, x, z, 1.248, 1.023, 1.018, cupboard)
  for (let j = 0; j < 3; j++) {
    const y = 1.714 + j * 0.427
    g.box(x, y, z - 0.171, 1.23, 0.061, 0.55, white, true)
    for (let k = 0; k < 4; k++) {
      const u = x + (k - 1.5) * 0.274,
        h = j % 2 ? 0.227 : 0.29
      const color = [0x697441, 0x745331, 0x9d3724, 0x715631, 0x8e572a][(j + 4 * k) % 5]
      const v = z - 0.134
      lathe(
        g,
        u,
        y + 0.036,
        v,
        [
          [0.087, 0],
          [0.101, 0.032],
          [0.102, h - 0.054],
          [0.073, h - 0.029],
          [0.073, h],
        ],
        color,
        9
      )
      tube(g, u, y + h + 0.036, v, 0.082, 0.021, k % 2 ? 0xa0322b : 0xcfa45a, 11)
      g.panel(u, y + 0.172, v + 0.102, 0.111, 0.063, undefined, cream)
      g.panel(u, y + 0.171, v + 0.105, 0.086, 0.011, undefined, iron)
    }
  }
  milk(g, x + 0.33, 1.059, z + 0.17)
  tube(g, x - 0.171, 1.057, z + 0.2, 0.121, 0.208, 0x69855d, 13)
  tube(g, x - 0.171, 1.258, z + 0.2, 0.123, 0.02, chrome)
}
function fridge(g: Craft) {
  const x = 2.921,
    z = -26.9
  g.surface = enamel
  g.mass(x, z, 1.071, 2.276, 1.314, 0xdbd6b3, 'metal')
  g.box(x, 1.172, z + 0.668, 1.03, 2.118, 0.159, 0x3c453f)
  g.box(x, 0.942, z + 0.71, 1.021, 1.653, 0.166, 0xf6e9c2)
  g.box(x, 2.021, z + 0.71, 1.016, 0.428, 0.167, 0xe6e1ca)
  g.box(x + 0.316, 2.099, z + 0.805, 0.222, 0.068, 0.018, chrome)
  for (let j = 0; j < 6; j++) g.box(x + 0.242 + j * 0.029, 2.103, z + 0.823, 0.016, 0.034, 0.024, pine)
  for (const y of [1.451, 1.87]) g.box(x - 0.347, y, z + 0.831, 0.064, 0.272, 0.091, 0x626154)
  g.panel(x + 0.14, 1.266, z + 0.811, 0.329, 0.394, undefined, cream)
  for (let j = 0; j < 7; j++) g.box(x + 0.14, 1.352 - 0.032 * j, z + 0.816, 0.213, 0.005, 0.006, charcoal)
  ellipsoid(g, x + 0.109, 1.441, z + 0.824, 0.06, 0.062, 0.033, coral, 8, 4)
  lathe(
    g,
    x,
    2.285,
    z + 0.2,
    [
      [0.164, 0],
      [0.279, 0.127],
      [0.281, 0.153],
      [0.231, 0.151],
      [0.157, 0.056],
    ],
    0x55788b,
    12
  )
  for (let i = -1; i < 2; i++)
    ellipsoid(g, x + 0.123 * i, 2.43, z + 0.19, 0.166, 0.178, 0.157, i ? 0xbf432d : 0xc8be68, 8, 5)
}

function dinette(g: Craft) {
  const x = 5.093,
    z = -18.341
  g.surface = surface.wood
  g.box(x, 0.853, z, 2.277, 0.116, 1.341, 0xb97f42, true)
  g.solid(x, z, 2.25, 1.348, 0.896, 'wood')
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) g.box(x + 0.98 * s, 0.409, z + 0.525 * k, 0.081, 0.838, 0.091, 0x885232)
    stool(g, x + 0.602 * s, z - 0.913, true)
    stool(g, x + 0.559 * s, z + 1.062, true)
  }
  g.shadow(x, z, 4.311, 3.821)
  g.cloth.drape(x, 0.918, z, 2.284, 1.353, 0.292)
  const y = 0.921
  g.surface = enamel
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const u = x + 0.533 * s,
        v = z + k * 0.363
      lathe(
        g,
        u,
        y,
        v,
        [
          [0.147, 0.01],
          [0.199, 0.045],
          [0.196, 0.056],
          [0.169, 0.04],
          [0.129, 0.017],
        ],
        white,
        12
      )
      tube(g, u + 0.243, y, v - 0.11, 0.048, 0.169, pine, 9)
    }
  lathe(
    g,
    x,
    y,
    z,
    [
      [0.128, 0.01],
      [0.167, 0.157],
      [0.053, 0.28],
      [0.041, 0.371],
      [0.077, 0.4],
    ],
    coral,
    12
  )
  for (let i = 0; i < 7; i++) {
    const u = x + Math.sin(i * 2.39) * 0.231,
      v = z + Math.cos(i * 2.39) * 0.24
    g.strut([x, 1.224, z], [u, 1.554 + 0.056 * (i % 3), v], 0.009, 0x466235)
    ellipsoid(g, u, 1.554 + 0.056 * (i % 3), v, 0.122, 0.125, 0.133, i % 2 ? 0xac1d32 : gold)
  }
  g.cloth.hang('stergar', 5.38, 1.752, -15.478, 2.697, 1.293)
  for (const s of [-1, 1]) g.box(5.38, 1.752 + s * 0.668, -15.507, 2.941, 0.058, 0.068, 0x54351c)
}

export function kitchen(g: Craft): Update {
  g.surface = enamel
  g.box(5.21, 1.235, -27.807, 5.479, 1.728, 0.044, 0x495955)
  for (let i = 0; i < 17; i++)
    for (let j = 0; j < 5; j++) {
      g.panel(
        2.789 + i * 0.302,
        1.135 + j * 0.299,
        -27.759,
        0.296,
        0.293,
        undefined,
        (i + j) % 3 ? 0xbad1bc : 0x9abdb6
      )
    }
  fridge(g)
  jars(g, 4.061, -27.22)
  stove(g)
  sink(g)
  dinette(g)
  g.shadow(5.27, -26.91, 7.669, 3.479)
  const steam = vapour(g.local, [
    {
      source: [4.95, 1.392, -26.967],
      wind: [0.131, 0.817, 0.091],
      size: 0.297,
      colour: 0xf4eece,
      alpha: 0.275,
      seconds: 1.9,
    },
  ])
  return (sim) => steam(sim.time + sim.life.panelTime, sim.time - sim.life.home.panTime < 16)
}
