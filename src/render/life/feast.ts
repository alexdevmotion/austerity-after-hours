import { Batch } from '../../city/batch.ts'
import {
  type Craft,
  type Update,
  enamel,
  lit,
  cream,
  pine,
  charcoal,
  stool,
  tube,
  lathe,
  ellipsoid,
} from './craft.ts'
import { oak, bark, cedar, snow, birch, lantern } from './timber.ts'
import { vapour, sparks } from './vapour.ts'
import { clamp } from '../../world.ts'

const copper = 0xbd6b39,
  iron = 0x302a2b,
  ivory = 0xeee4cc
function water(g: Craft): Update {
  const x = 12.926,
    z = -31.94
  // The draw pole and its larger counterweight rotate about the same fork.
  g.surface = enamel
  for (let n = 0; n < 3; n++) {
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7 + n * 0.18,
        u = Math.sin(a),
        v = Math.cos(a)
      g.station(x + u * 1.028, z + v * 1.028, a)
      g.box(0, 0.132 + n * 0.288, 0, 0.446, 0.282, 0.289, n % 2 ? 0xa29785 : 0xc2b59b)
    }
  }
  g.reset()
  g.surface = enamel
  lathe(
    g,
    x,
    0.821,
    z,
    [
      [1.215, 0],
      [1.235, 0.118],
      [1.211, 0.159],
      [0.89, 0.173],
      [0.875, 0.003],
    ],
    0x625441,
    18,
    false
  )
  lathe(
    g,
    x,
    0.948,
    z,
    [
      [1.227, 0],
      [1.193, 0.061],
      [0.967, 0.067],
      [0.941, 0.013],
    ],
    snow,
    18,
    false
  )
  tube(g, x, 0.911, z, 0.904, 0.022, 0x293d4a, 18)
  g.solid(x, z, 2.218, 2.206, 1, 'concrete')
  g.pool(x, z, 4.659, 4.451)
  g.pool(x + 3.89, z, 1.633, 1.784)
  const base = x + 3.882
  g.mass(base, z, 0.408, 4.152, 0.386, oak, 'wood')
  for (const s of [-1, 1]) {
    g.strut([base, 3.55, z], [base, 4.759, z + s * 0.222], 0.096, cedar)
    g.box(base + s * 0.162, 1.9, z, 0.036, 3.455, 0.412, cedar)
  }
  g.strut([base, 4.313, z - 0.317], [base, 4.313, z + 0.347], 0.049, iron)
  g.box(base, 2.557, z + 0.291, 0.342, 0.248, 0.18, bark)
  lantern(g, base, 2.241, z + 0.556)
  const sweep = new Batch()
  sweep.surface = enamel
  sweep.box(0.09, 0, 0, 9.212, 0.189, 0.201, bark, true)
  sweep.box(3.708, 0.023, 0, 1.744, 0.356, 0.413, oak, true)
  for (const k of [-1, 1]) sweep.box(3.708 + 0.55 * k, 0.015, 0, 0.122, 0.428, 0.454, iron, true)
  for (let j = 0; j < 4; j++) sweep.box(-4.3 + j * 0.233, 0.016, 0, 0.043, 0.243, 0.254, birch, true)
  sweep.box(0.643, 0.105, 0, 6.439, 0.064, 0.117, snow)
  const pole = sweep.emit(g.local, g.city.material, 'Cumpăna')
  pole.position.set(base, 4.313, z)
  const rig = new Batch()
  rig.surface = enamel
  rig.box(0, -1.653, 0, 0.045, 3.227, 0.045, 0x85694d)
  const rim = -3.403
  for (const i of [-1, 1]) rig.strut([0, -3.123, 0], [0.175 * i, rim, 0.03], 0.014, charcoal)
  lathe(
    rig,
    0,
    rim - 0.343,
    0,
    [
      [0.129, 0.003],
      [0.178, 0.32],
      [0.172, 0.341],
      [0.154, 0.338],
      [0.124, 0.068],
    ],
    0x758586,
    14
  )
  lathe(
    rig,
    0,
    rim - 0.343,
    0,
    [
      [0.172, 0.27],
      [0.188, 0.286],
      [0.188, 0.327],
      [0.162, 0.342],
    ],
    0xb8c3bc,
    14,
    false
  )
  tube(rig, 0, rim - 0.084, 0, 0.157, 0.01, 0x4a7277, 14)
  const bucket = rig.emit(g.local, g.city.material, 'Găleata')
  return (sim) => {
    const t = sim.time - sim.life.drink
    const raised = 0.21 * Math.sin(Math.PI * clamp(t / 2.5, 0, 1))
    const a = -0.289 - 0.011 * Math.sin(sim.time * 1.689) - raised
    pole.rotation.z = a
    bucket.position.set(base - 4.067 * Math.cos(a), 4.313 - 4.067 * Math.sin(a), z)
    bucket.rotation.z = 0.023 * Math.sin(sim.time * 1.711)
  }
}

function ceramic(g: Batch, x: number, y: number, z: number, r = 0.139) {
  g.surface = enamel
  lathe(
    g,
    x,
    y,
    z,
    [
      [r * 0.562, 0.002],
      [r * 0.593, 0.019],
      [r, 0.051],
      [r * 0.939, 0.055],
      [r * 0.776, 0.031],
    ],
    ivory,
    14
  )
  lathe(
    g,
    x,
    y,
    z,
    [
      [r * 0.989, 0.047],
      [r, 0.049],
      [r, 0.058],
      [r * 0.941, 0.059],
    ],
    pine,
    14,
    false
  )
}
function jug(g: Batch, x: number, y: number, z: number, k: number) {
  g.surface = enamel
  lathe(
    g,
    x,
    y,
    z,
    [
      [0.09, 0],
      [0.116, 0.027],
      [0.154, 0.128],
      [0.161, 0.209],
      [0.047, 0.346],
      [0.074, 0.44],
      [0.082, 0.461],
      [0.061, 0.459],
    ],
    copper,
    14
  )
  for (let j = 0; j < 3; j++) tube(g, x, y + 0.132 + j * 0.034, z, 0.163, 0.016, (j + k) % 2 ? cream : pine, 14)
  g.strut([x + 0.068, y + 0.317, z], [x + 0.211, y + 0.325, z], 0.019, oak)
  g.strut([x + 0.211, y + 0.325, z], [x + 0.224, y + 0.2, z], 0.021, oak)
  g.strut([x + 0.224, y + 0.2, z], [x + 0.109, y + 0.148, z], 0.019, oak)
}
function food(g: Batch, x: number, y: number, z: number, r: number) {
  y += 0.033
  lathe(
    g,
    x - r * 0.281,
    y,
    z,
    [
      [0.591 * r, 0.01],
      [0.552 * r, 0.246 * r],
      [0.399 * r, 0.453 * r],
      [0.24 * r, 0.541 * r],
    ],
    0xf8bd32,
    11
  )
  for (let k = 0; k < 8; k++) {
    const u = x + r * (0.364 + 0.182 * Math.sin(k * 2.7)),
      v = z + r * ((k % 3) - 1) * 0.349
    g.box(
      u,
      y + r * (0.116 + 0.202 * Math.floor(k / 4)),
      v,
      0.308 * r,
      0.268 * r,
      0.319 * r,
      k % 2 ? 0xa15638 : 0xcd814b
    )
  }
  for (const s of [-1, 1]) {
    ellipsoid(g, x + 0.5 * r * s, y + 0.23 * r, z + 0.561 * r, 0.154 * r, 0.186 * r, 0.512 * r, 0x4b6434, 7, 3)
    g.strut(
      [x - 0.31 * r, y + 0.451 * r, z + 0.11 * r],
      [x + 0.287 * r, y + 0.41 * r, z + 0.54 * r],
      0.013,
      0x426342
    )
  }
}
function meal(g: Craft): Update {
  const x = 4.465,
    z = -21.208,
    h = 0.892
  g.surface = enamel
  g.box(x, h - 0.087, z, 6.676, 0.163, 1.688, oak, true)
  for (const s of [-1, 1]) {
    g.box(x, h - 0.133, z + 0.738 * s, 6.486, 0.214, 0.114, cedar)
    for (const k of [-1, 1]) {
      g.box(x + 2.812 * s, 0.453, z + k * 0.598, 0.181, 0.9, 0.181, bark)
      g.strut([x + 2.812 * s, 0.296, z + k * 0.598], [x + 2.115 * s, 0.732, z + k * 0.598], 0.037, birch)
    }
  }
  g.solid(x, z, 6.663, 1.659, h, 'wood')
  g.cloth.cover('broderie', x, h - 0.004, z, 6.679, 1.689)
  g.cloth.hang('broderie', x, h - 0.194, z + 0.856, 6.646, 0.379)
  g.cloth.hang('broderie', x, h - 0.201, z - 0.854, 6.628, 0.409)
  g.cloth.drape(x, h + 0.002, z, 6.713, 1.444, 0.514)
  g.pool(x, z, 8.981, 3.859)
  const plates = new Batch()
  plates.surface = enamel
  for (let j = 0; j < 6; j++) {
    const u = x + 1.052 * (j - 2.5)
    for (const s of [-1, 1]) {
      const v = z + s * 0.518
      ceramic(g, u, h + 0.006, v, 0.187)
      const n = (j + (s === -1 ? 1 : 0)) % 3
      tube(g, u + 0.316, h + 0.007, v - s * 0.144, 0.06, 0.142, n === 1 ? 0x597878 : 0x9b543a, 9)
      tube(g, u + 0.316, h + 0.149, v - s * 0.144, 0.062, 0.009, cream, 9)
      tube(g, u + 0.316, h + 0.157, v - s * 0.144, 0.052, 0.002, n ? 0x391f23 : 0x412b2d, 9)
      g.box(u - 0.234, h + 0.019, v, 0.026, 0.023, 0.274, 0xb18252)
      ellipsoid(g, u - 0.234, h + 0.03, v - s * 0.118, 0.051, 0.035, 0.086, 0xd2995b, 7, 3)
      if (j !== 1 || s === -1) food(plates, u, h + 0.007, v, 0.162)
    }
    if (j === 0 || j === 5) jug(g, u - 0.06, h + 0.005, z, j)
    else if (j === 1 || j === 4) {
      lathe(
        g,
        u,
        h + 0.007,
        z,
        [
          [0.156, 0.009],
          [0.211, 0.119],
          [0.199, 0.136],
          [0.09, 0.088],
        ],
        birch,
        12
      )
      for (let k = -1; k <= 1; k++) {
        ellipsoid(g, u + 0.021 * k, h + 0.144, z + 0.086 * k, 0.261, 0.182, 0.101, 0xd49654, 9, 4)
        g.box(u, h + 0.223, z + 0.086 * k, 0.077, 0.014, 0.026, cream)
      }
    } else {
      ceramic(g, u, h + 0.004, z, 0.217)
      food(plates, u, h + 0.004, z, 0.197)
    }
  }
  for (const [x, z] of [
    [0.28, -21.38],
    [8.49, -21.12],
    [1.948, -22.827],
    [6.799, -22.691],
    [6.928, -19.67],
    [1.831, -19.663],
  ])
    stool(g, x, z, true)
  const hot = plates.emit(g.local, g.city.material, 'Mămăligă și pomana porcului')
  const steam = vapour(g.local, [
    {
      source: [3.94, 1.043, z],
      wind: [0.262, 0.791, -0.16],
      size: 0.294,
      colour: 0xf9f3dd,
      alpha: 0.243,
      seconds: 1.67,
    },
    {
      source: [5.01, 1.043, z],
      wind: [0.172, 0.72, -0.063],
      size: 0.316,
      colour: 0xffe6be,
      alpha: 0.221,
      seconds: 1.31,
    },
  ])
  return (sim) => {
    hot.visible = sim.pocket.book.ignat
    steam(sim.time + sim.life.panelTime, hot.visible)
  }
}

function hearth(g: Craft) {
  const x = -0.267,
    z = -28.825
  g.surface = enamel
  tube(g, x, 0.005, z, 1.08, 0.054, 0x3c3934, 18)
  g.solid(x, z, 1.923, 1.788, 1.29, 'metal')
  g.pool(x, z, 3.929, 3.776, 0xf2672a)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    ellipsoid(
      g,
      x + 0.98 * Math.cos(a),
      0.12,
      z + 0.98 * Math.sin(a),
      0.541,
      0.284,
      0.487,
      i % 2 ? 0x817772 : 0x706150
    )
  }
  for (let k = 0; k < 3; k++) {
    const a = (k * 2 * Math.PI) / 3
    g.strut([x + 1.144 * Math.cos(a), 0.011, z + 1.144 * Math.sin(a)], [x, 2.381, z], 0.052, bark)
    g.strut(
      [x + 0.817 * Math.cos(a), 0.139, z + 0.817 * Math.sin(a)],
      [x - 0.698 * Math.cos(a), 0.211, z - 0.698 * Math.sin(a)],
      0.098,
      cedar
    )
  }
  g.surface = lit
  for (let j = 0; j < 19; j++) {
    const a = g.random() * Math.PI * 2,
      r = g.random() * 0.656
    ellipsoid(
      g,
      x + r * Math.cos(a),
      0.192,
      z + r * Math.sin(a),
      0.304,
      0.324,
      0.308,
      j % 2 ? 0xeb5116 : 0xff9d21,
      7,
      4
    )
  }
  g.surface = enamel
  lathe(
    g,
    x,
    0.435,
    z,
    [
      [0.239, 0],
      [0.448, 0.12],
      [0.548, 0.323],
      [0.576, 0.66],
      [0.597, 0.697],
      [0.606, 0.743],
      [0.545, 0.736],
      [0.528, 0.614],
    ],
    iron,
    20,
    false
  )
  tube(g, x, 1.144, z, 0.543, 0.017, copper, 18)
  for (let j = 0; j < 15; j++) {
    const a = 2 * Math.PI * g.random(),
      r = 0.479 * g.random()
    ellipsoid(
      g,
      x + r * Math.cos(a),
      1.161,
      z + r * Math.sin(a),
      0.143,
      0.051,
      0.14,
      j % 2 ? 0xaa5231 : 0xe79847,
      7,
      3
    )
  }
  g.strut([x, 1.778, z], [x, 2.374, z], 0.03, iron)
  for (const s of [-1, 1]) g.strut([x + 0.534 * s, 1.093, z], [x, 1.811, z], 0.028, iron)
  g.strut([x + 0.176, 1.125, z], [x + 0.973, 1.491, z + 0.219], 0.037, birch)
  const flame = sparks(g.local, [x, 0.28, z], 27, 0.318)
  const steam = vapour(g.local, [
    {
      source: [x, 1.128, z],
      wind: [0.982, 2.845, -0.611],
      size: 0.896,
      colour: 0xfff0d8,
      alpha: 0.572,
      seconds: 3.74,
      count: 19,
    },
    {
      source: [x - 0.314, 0.337, z + 0.197],
      wind: [0.748, 2.374, -0.311],
      size: 0.73,
      colour: 0x928689,
      alpha: 0.273,
      seconds: 2.739,
      count: 14,
    },
    {
      source: [x + 0.194, 0.197, z + 0.356],
      wind: [-0.116, 0.447, 0.009],
      size: 0.216,
      colour: 0xff690d,
      alpha: 0.91,
      seconds: 0.377,
      count: 13,
    },
    {
      source: [x - 0.195, 0.206, z + 0.182],
      wind: [-0.07, 0.451, 0.026],
      size: 0.18,
      colour: 0xff9b1d,
      alpha: 0.81,
      seconds: 0.431,
      count: 11,
    },
    {
      source: [-3.183, 11.412, -39.593],
      wind: [5.23, 9.951, -2.253],
      size: 3.783,
      colour: 0xc4bdb6,
      alpha: 0.445,
      seconds: 10.34,
      count: 36,
    },
  ])
  return (time: number) => {
    steam(time)
    flame(time, 0.81 + 0.19 * Math.sin(10.49 * time))
  }
}

export function feast(g: Craft): Update {
  const well = water(g)
  const table = meal(g)
  const kettle = hearth(g)
  return (sim) => {
    well(sim)
    table(sim)
    kettle(sim.time + sim.life.panelTime + (sim.life.moving?.at ?? 0))
  }
}
