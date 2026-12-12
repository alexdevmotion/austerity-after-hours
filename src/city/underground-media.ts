import { Batch, surface, type Vec } from './batch.ts'
import { ink } from './underground-print.ts'
import {
  black,
  cream,
  crimson,
  grey,
  timber,
  gold,
  cord,
  equipmentFoot,
  fascia,
  plaque,
  print,
  shade,
  turn,
  type Stand,
} from './underground-parts.ts'

function news(g: Batch, x: number, y: number, z: number, n: number) {
  for (let i = 0; i < n; i++)
    g.box(x + 0.004 * (i % 3), y + i * 0.025, z, 0.287, 0.024, 0.354, i % 3 ? cream : 0xc2a675)
  const h = y + n * 0.025 - 0.011
  g.quad(
    [x - 0.14, h, z + 0.17],
    [x + 0.14, h, z + 0.17],
    [x + 0.14, h, z - 0.17],
    [x - 0.14, h, z - 0.17],
    0xffffff,
    ink.paper
  )
}

function typewriter(g: Batch, a: Batch) {
  const jade = 0x508278
  g.surface = surface.canvas
  g.box(-0.25, 1.053, 0.302, 0.61, 0.077, 0.5, black)
  g.box(-0.25, 1.13, 0.185, 0.58, 0.134, 0.24, jade)
  for (const s of [-1, 1]) {
    const x = -0.25 + s * 0.29
    g.box(x, 1.142, 0.3, 0.044, 0.104, 0.475, jade)
    g.box(x, 1.195, 0.172, 0.044, 0.076, 0.248, jade)
  }
  g.box(-0.25, 1.138, 0.523, 0.328, 0.016, 0.026, cream)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 10; j++) {
      const x = -0.482 + j * 0.049 + (i % 2) * 0.018
      g.box(x, 1.125 + 0.017 * i, 0.467 - 0.044 * i, 0.028, 0.074, 0.028, black)
      g.box(x, 1.164 + 0.017 * i, 0.467 - 0.044 * i, 0.037, 0.01, 0.036, i === 0 && j === 0 ? crimson : cream)
    }
  // The travelling carriage has its own origin at paper height.
  a.surface = surface.canvas
  turn(a, 0, 0, 0, 'x', black, [
    [0.036, -0.311],
    [0.036, 0.311],
    [0, 0.311],
  ])
  for (const s of [-1, 1])
    turn(a, 0, 0, 0, 'x', grey, [
      [0.05, s * 0.24],
      [0.05, s * 0.286],
      [0, s * 0.286],
    ])
  a.box(0, 0.026, 0.034, 0.448, 0.025, 0.02, grey)
  a.quad([-0.16, 0.041, 0], [0.16, 0.041, 0], [0.16, 0.337, -0.105], [-0.16, 0.337, -0.105], 0xffffff, ink.paper)
  a.strut([-0.27, 0, 0], [-0.302, 0.096, 0], 0.014, grey)
  a.box(-0.351, 0.096, 0, 0.101, 0.017, 0.024, black)
}

export const press: Stand = (g, f, m, lit) => {
  const wine = 0x782423,
    mint = 0x83a795
  equipmentFoot(g)
  g.box(0, 1.32, -0.55, 2.38, 2.35, 0.105, wine)
  for (const s of [-1, 1]) {
    g.box(1.13 * s, 1.23, -0.028, 0.105, 2.29, 1.067, wine)
    g.box(1.175 * s, 1.72, 0.484, 0.086, 1.403, 0.132, cream)
    g.strut([s * 1.14, 1.87, 0.511], [s * 1.14, 2.226, 0], 0.033, grey)
    g.frame(s * 1.187, 0, (s * Math.PI) / 2)
    plaque(g, 0, 1.55, 0, 0.645, 0.832, s === 1 ? ink.paper : ink.decree)
    g.frame()
  }
  g.box(0, 2.301, 0.012, 2.418, 0.117, 1.17, wine, true)
  g.box(0, 2.604, 0, 2.531, 0.079, 1.247, wine, true)
  fascia(g, ink.press, 2.352, 0.602, wine)
  g.box(0, 1.006, 0.05, 2.478, 0.077, 1.19, timber, true)
  g.box(0, 1.023, 0.637, 2.465, 0.035, 0.038, cream)
  g.box(0, 0.473, 0.523, 2.221, 0.589, 0.08, mint)
  g.box(0, 0.862, -0.122, 2.215, 0.218, 0.76, 0x423629)
  for (let i = 0; i < 15; i++) g.box((i - 7) * 0.14, 0.453, 0.571, 0.116, 0.508, 0.038, 0x6c9281)
  plaque(g, 0, 0.49, 0.611, 1.598, 0.454, ink.copies, 'soft')
  g.surface = surface.canvas
  g.box(0, 1.652, -0.485, 2.144, 1.204, 0.067, 0x352820)
  print(g, -0.73, 1.66, -0.447, 0.548, 0.725, ink.decree, 'soft')
  cord(f, [-0.396, 2.043, -0.42], [1.003, 2.053, -0.42], 0.139, 0.007, cream)
  for (let i = 0; i < 4; i++) {
    const x = -0.226 + i * 0.355
    const y = 1.907 + (0.292 - x) ** 2 * 0.295
    print(f, x, y - 0.179, -0.407, 0.287, 0.375, ink.paper, 'soft')
    f.box(x, y, -0.395, 0.031, 0.083, 0.026, timber)
  }
  typewriter(f, m)
  for (const [x, z, n] of [
    [-0.89, 0.242, 5],
    [-0.938, -0.189, 8],
    [0.54, -0.265, 7],
    [0.866, -0.284, 5],
  ])
    news(f, x, 1.056, z, n)
  // Printer bed, rollers and folded sheet.
  g.box(0.618, 1.096, 0.242, 0.778, 0.109, 0.567, black)
  for (const s of [-1, 1]) {
    g.box(0.616 + s * 0.326, 1.306, 0.195, 0.068, 0.354, 0.42, wine)
    for (const y of [1.352, 1.51])
      turn(f, 0.616 + s * 0.35, y, 0.226, 'x', grey, [
        [0.043, -0.055],
        [0.043, 0.055],
        [0, 0.055],
      ])
  }
  turn(
    g,
    0.62,
    1.349,
    0.226,
    'x',
    black,
    [
      [0.083, -0.309],
      [0.083, 0.309],
    ],
    16
  )
  turn(
    g,
    0.62,
    1.5,
    0.226,
    'x',
    mint,
    [
      [0.076, -0.309],
      [0.076, 0.309],
    ],
    16
  )
  f.surface = surface.canvas
  f.quad([0.401, 1.403, 0.301], [0.845, 1.403, 0.301], [0.845, 1.432, 0.236], [0.401, 1.432, 0.236], cream)
  f.quad(
    [0.401, 1.16, 0.546],
    [0.845, 1.16, 0.546],
    [0.845, 1.403, 0.301],
    [0.401, 1.403, 0.301],
    0xffffff,
    ink.paper
  )
  f.strut([0.979, 1.357, 0.23], [0.979, 1.207, 0.35], 0.018, grey)
  f.box(1.026, 1.207, 0.35, 0.116, 0.036, 0.035, black)
  for (const x of [-0.61, 0.57]) {
    cord(f, [x - 0.19, 2.222, -0.383], [x, 2.181, 0.091], 0.061)
    shade(f, x, 2.001, 0.091, 0xffdb94)
  }
  g.frame(0, 0, Math.PI)
  plaque(g, 0, 1.887, 0.617, 1.8, 0.383, ink.press)
  for (let i = -1; i <= 1; i++) print(g, 0.531 * i, 1.098, 0.606, 0.445, 0.587, i ? ink.paper : ink.decree)
  g.frame()
  lit.surface = surface.light
  for (let i = 0; i < 4; i++) print(lit, -0.75 + 0.5 * i, 0.857, 0.349, 0.165, 0.188, ink.paper, 'soft')
  lit.box(0.6, 1.073, 0.535, 0.129, 0.027, 0.02, 0x61ffc8)
  return {
    glow: [
      [-0.61, 1.977, 0.099],
      [0.57, 1.977, 0.099],
    ],
    color: 0xffae56,
    pose(machine, t, running, on, close) {
      const step = Math.floor(t * (running ? 14 : 4)) % 18
      machine.position.set(-0.25 + (close || on ? 0.114 - step * 0.013 : 0), 1.266, 0.173)
    },
  }
}

const reelColors = [0xcd485a, 0x8db5a8, 0xda9b40, 0x3271a4, 0x82464f, 0x859cc9, 0xc97940, 0xbf977b]
function spines(g: Batch, x: number, y: number, z: number, count: number) {
  for (let i = 0; i < count; i++) {
    const u = x + i * 0.047
    const h = 0.242 + (i % 3) * 0.008
    g.box(u, y + h / 2, z, 0.046, h, 0.135, black)
    const col = reelColors[i % 8]
    g.panel(u, y + 0.126, z + 0.069, 0.039, 0.223, undefined, col)
    g.panel(u, y + 0.171, z + 0.071, 0.03, 0.095, undefined, cream)
    g.panel(u, y + 0.058, z + 0.071, 0.02, 0.025, undefined, black)
  }
}

function fish(g: Batch) {
  g.surface = surface.canvas
  // Cobalt glass stretched from nose to tail, with a bright line of reflected sky.
  const profile = [
    [0, -0.238],
    [0.053, -0.176],
    [0.086, -0.073],
    [0.091, -0.01],
    [0.055, 0.084],
    [0.012, 0.154],
  ]
  turn(g, 0, 1.873, 0.23, 'x', 0x207aa2, profile, 10)
  const fin = (a: Vec, b: Vec, c: Vec, col: number) => g.quad(a, b, c, c, col)
  fin([0.117, 1.873, 0.23], [0.254, 1.992, 0.216], [0.25, 1.784, 0.238], 0x40b8c2)
  fin([-0.06, 1.937, 0.23], [0.028, 2.015, 0.212], [0.085, 1.906, 0.23], 0x42c7c4)
  fin([-0.042, 1.871, 0.315], [0.085, 1.823, 0.345], [0.046, 1.891, 0.308], 0x66cbdf)
  g.surface = surface.light
  g.strut([-0.146, 1.908, 0.276], [-0.001, 1.941, 0.287], 0.009, 0x85e6de)
  g.strut([-0.001, 1.941, 0.287], [0.126, 1.89, 0.26], 0.009, 0x85e6de)
  g.surface = surface.canvas
  turn(g, -0.164, 1.883, 0.29, 'z', gold, [
    [0.017, 0],
    [0.017, 0.012],
    [0, 0.012],
  ])
  turn(g, -0.164, 1.883, 0.303, 'z', black, [
    [0.011, 0],
    [0.011, 0.005],
    [0, 0.005],
  ])
  turn(g, -0.021, 1.77, 0.23, 'y', 0x197996, [
    [0.093, 0],
    [0.09, 0.027],
    [0.045, 0.04],
  ])
}

export const video: Stand = (g, f, m, lit) => {
  const violet = 0x3e2855,
    rose = 0xe03c77,
    sky = 0x49e1ce
  equipmentFoot(g)
  g.box(0, 1.262, -0.536, 2.412, 2.19, 0.166, violet)
  g.box(0, 0.554, 0.061, 2.4, 0.74, 1.062, violet)
  g.box(0, 0.925, 0.045, 2.48, 0.065, 1.2, black)
  g.box(0, 2.392, 0, 2.408, 0.397, 1.146, violet)
  g.box(0, 2.63, 0, 2.5, 0.069, 1.3, black)
  fascia(g, ink.video, 2.36, 0.652, violet)
  g.surface = surface.light
  g.box(0, 2.053, 0.582, 2.426, 0.029, 0.04, sky, true)
  g.box(0, 0.919, 0.654, 2.406, 0.026, 0.024, rose)
  for (const s of [-1, 1]) {
    g.surface = surface.canvas
    g.box(s * 1.166, 1.467, 0.037, 0.109, 1.256, 1.131, violet)
    g.box(s * 0.833, 1.536, -0.149, 0.566, 1.186, 0.525, black)
    g.frame(1.222 * s, 0, (s * Math.PI) / 2)
    print(g, 0, 1.419, 0.008, 0.78, 1.001, ink.film)
    print(g, 0, 0.587, 0.008, 0.817, 0.338, ink.club)
    g.frame()
    g.surface = surface.light
    g.box(s * 1.163, 1.469, 0.609, 0.026, 1.195, 0.024, s > 0 ? sky : rose)
  }
  g.surface = surface.canvas
  for (let j = 0; j < 4; j++) {
    const y = 0.962 + j * 0.277
    g.box(-0.835, y, 0.125, 0.549, 0.024, 0.427, violet, true)
    spines(f, -1.052, y + 0.011, 0.247, 10)
  }
  print(g, 0.832, 1.553, 0.121, 0.537, 0.821, ink.film, 'soft')
  g.box(0.83, 1.019, 0.233, 0.537, 0.127, 0.262, black)
  print(g, 0.83, 1.023, 0.372, 0.43, 0.089, ink.vcr, true)
  g.box(0, 1.071, 0.103, 1.049, 0.229, 0.839, 0x36343c)
  g.box(-0.199, 1.081, 0.524, 0.574, 0.068, 0.04, black)
  print(g, 0.285, 1.082, 0.533, 0.328, 0.124, ink.vcr, true)
  // A deep woodgrain CRT, scalloped crochet lace and a blue glass fish.
  g.box(0, 1.478, 0.084, 1.02, 0.593, 0.724, timber)
  g.box(0, 1.472, 0.449, 0.982, 0.554, 0.053, 0x534f49)
  g.box(-0.091, 1.475, 0.498, 0.728, 0.538, 0.063, black)
  print(g, -0.09, 1.473, 0.533, 0.64, 0.484, ink.test, true)
  print(lit, -0.09, 1.473, 0.537, 0.64, 0.484, ink.pirate, true)
  m.surface = surface.light
  m.panel(0, 0, 0, 0.631, 0.012, undefined, 0x98efe0)
  for (let i = 0; i < 8; i++) g.box(0.379, 1.243 + i * 0.022, 0.487, 0.137, 0.01, 0.013, black)
  for (const y of [1.49, 1.645]) {
    turn(
      f,
      0.38,
      y,
      0.478,
      'z',
      black,
      [
        [0.068, 0],
        [0.068, 0.043],
        [0.056, 0.058],
        [0, 0.058],
      ],
      16
    )
    f.strut([0.38, y, 0.54], [0.408, y + 0.037, 0.54], 0.007, cream)
  }
  g.box(0, 1.774, 0.09, 0.81, 0.008, 0.724, cream)
  print(g, 0, 1.71, 0.543, 0.81, 0.161, ink.lace)
  g.box(0, 1.773, 0.493, 0.81, 0.013, 0.105, cream)
  fish(f)
  g.box(0, 0.54, 0.601, 2.357, 0.666, 0.054, black)
  plaque(g, 0, 0.525, 0.638, 1.983, 0.481, ink.tapes, 'soft')
  g.frame(0, 0, Math.PI)
  plaque(g, 0, 2.264, 0.63, 2.39, 0.487, ink.video, true)
  print(g, -0.71, 1.214, 0.626, 0.78, 1.016, ink.film)
  print(g, 0.43, 1.46, 0.626, 1.289, 0.532, ink.club)
  print(g, 0.43, 0.936, 0.626, 1.289, 0.359, ink.tapes)
  g.frame()
  return {
    glow: [
      [-1.147, 1.563, 0.656],
      [1.147, 1.563, 0.656],
      [0, 2.07, 0.62],
    ],
    color: sky,
    pose(machine, t, running, on) {
      machine.position.set(-0.09, 1.689 - ((t * (on || running ? 1.82 : 0.47)) % 1) * 0.431, 0.543)
    },
  }
}
