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

const copper = 0xd0723e,
  energized = 0x40ffcc
function bushing(g: Batch, x: number, y: number, z: number) {
  g.surface = surface.metal
  turn(g, x, y, z, 'y', black, [
    [0.111, 0],
    [0.111, 0.055],
    [0.045, 0.076],
    [0.045, 0.432],
    [0, 0.432],
  ])
  g.surface = surface.canvas
  for (let i = 0; i < 4; i++)
    turn(g, x, y + i * 0.076, z, 'y', i % 2 ? 0xaac6aa : cream, [
      [0.108, 0.061],
      [0.108, 0.079],
      [0.055, 0.122],
      [0.043, 0.125],
    ])
  turn(g, x, y, z, 'y', copper, [
    [0.067, 0.367],
    [0.067, 0.415],
    [0, 0.423],
  ])
}

export const power: Stand = (g, f, m, lit) => {
  const steel = 0x6a8275
  equipmentFoot(g)
  g.box(0, 1.262, -0.061, 2.082, 2.24, 0.998, steel)
  g.box(0, 2.558, -0.018, 2.424, 0.108, 1.21, black)
  g.box(0, 2.39, -0.062, 2.255, 0.3, 1.074, steel)
  // Wide radiator fins and red oxide rails break up the transformer silhouette.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++)
      g.box(1.113 * s, 1.106, -0.47 + i * 0.09, 0.235, 1.593, 0.038, i % 2 ? 0x4f675a : steel)
    for (const y of [0.368, 1.858]) g.box(s * 1.14, y, -0.021, 0.239, 0.116, 1.109, 0x444238)
    g.box(0.98 * s, 1.124, 0.482, 0.069, 1.791, 0.063, black)
    g.box(1.14 * s, 2.258, 0, 0.137, 0.49, 1.189, steel)
    g.frame(s * 1.243, 0, (s * Math.PI) / 2)
    print(g, 0, 1.858, 0.021, 1.047, 0.098, ink.stripe)
    g.frame()
  }
  fascia(g, ink.power, 2.265, 0.618, black)
  for (const x of [-0.84, -0.28, 0.28, 0.84]) {
    bushing(g, x, 2.615, -0.132)
    if (x > -0.84) cord(f, [x - 0.56, 3.019, -0.132], [x, 3.019, -0.132], 0.078, 0.019, copper)
    cord(f, [x, 3.037, -0.132], [x + 0.25, 2.641, 0.308], 0.02, 0.024, black)
  }
  g.box(-0.472, 1.139, 0.464, 0.842, 1.597, 0.076, 0x3f4b47)
  g.box(0.432, 1.139, 0.465, 0.898, 1.602, 0.072, 0x4a524b)
  for (let i = 0; i < 6; i++) g.box(-0.475, 0.415 + i * 0.062, 0.528, 0.7, 0.038, 0.058, black)
  plaque(g, -0.468, 1.013, 0.528, 0.746, 0.311, ink.readings, 'soft')
  g.surface = surface.canvas
  turn(
    g,
    -0.473,
    1.555,
    0.506,
    'z',
    black,
    [
      [0.34, 0],
      [0.34, 0.039],
      [0.328, 0.064],
      [0, 0.064],
    ],
    28
  )
  print(g, -0.473, 1.555, 0.574, 0.628, 0.628, ink.meter, 'soft')
  m.surface = surface.canvas
  m.box(0, 0.104, 0, 0.019, 0.283, 0.025, crimson)
  turn(m, 0, 0, 0, 'z', black, [
    [0.036, 0],
    [0.036, 0.02],
    [0, 0.02],
  ])
  f.surface = surface.canvas
  for (let i = 0; i < 3; i++) {
    const x = 0.189 + i * 0.252
    f.box(x, 1.526, 0.547, 0.152, 0.606, 0.095, black)
    f.box(x, 1.519, 0.592, 0.076, 0.495, 0.061, 0x6c644e)
    for (const y of [1.32, 1.71]) {
      f.box(x, y, 0.579, 0.117, 0.127, 0.097, cream)
      f.box(x, y, 0.623, 0.091, 0.053, 0.032, copper)
    }
    cord(f, [x, 1.84, 0.566], [x + 0.083, 1.895, 0.551], 0.039, 0.016, crimson)
    lit.surface = surface.light
    lit.box(x, 1.519, 0.631, 0.083, 0.237, 0.025, energized)
    g.box(x, 0.428, 0.52, 0.153, 0.064, 0.053, black)
    g.surface = surface.light
    g.box(x, 0.428, 0.549, 0.101, 0.042, 0.022, 0xd53513)
    lit.box(x, 0.428, 0.568, 0.116, 0.048, 0.022, energized)
    g.surface = surface.canvas
  }
  plaque(g, 0.438, 1.067, 0.546, 0.781, 0.201, ink.lights, 'soft')
  g.box(0.44, 0.767, 0.53, 0.746, 0.342, 0.065, steel)
  for (const s of [-1, 1]) {
    g.box(0.429 + s * 0.213, 0.749, 0.583, 0.062, 0.27, 0.112, black)
    f.strut([0.429 + s * 0.213, 0.837, 0.606], [0.429 + s * 0.213, 0.671, 0.64], 0.027, copper)
  }
  g.box(0.43, 0.673, 0.649, 0.62, 0.087, 0.086, crimson)
  print(g, 0, 0.106, 0.613, 2.294, 0.134, ink.stripe)
  g.frame(0, 0, Math.PI)
  plaque(g, 0, 2.265, 0.591, 2.142, 0.436, ink.power)
  for (let j = 0; j < 10; j++) g.box(0, 0.474 + j * 0.13, 0.588, 1.675, 0.066, 0.094, 0x39413d)
  g.frame()
  lit.surface = surface.light
  for (const s of [-1, 1]) lit.box(0.982 * s, 1.109, 0.525, 0.046, 1.699, 0.023, energized)
  lit.box(0, 1.994, 0.55, 2.007, 0.041, 0.039, 0xbaffdc, true)
  return {
    glow: [
      [-0.981, 1.403, 0.608],
      [0.981, 1.403, 0.608],
      [0, 1.951, 0.602],
    ],
    color: energized,
    pose(machine, t, running, on) {
      machine.position.set(-0.473, 1.555, 0.594)
      machine.rotation.z = on
        ? -0.21 + Math.sin(t * 17) * 0.034
        : running
          ? 0.6 + Math.sin(t * 4.8) * 0.33
          : 0.995 + Math.sin(t * 2) * 0.021
    },
  }
}

function phone(g: Batch, f: Batch) {
  g.surface = surface.canvas
  g.box(0.776, 1.372, -0.192, 0.535, 0.869, 0.486, 0x385d5b)
  g.box(0.779, 1.831, -0.057, 0.687, 0.066, 0.89, gold, true)
  for (const s of [-1, 1]) g.box(0.781 + s * 0.301, 1.368, -0.112, 0.045, 0.912, 0.748, gold)
  g.surface = surface.canvas
  g.box(0.723, 1.328, 0.073, 0.355, 0.403, 0.052, 0xadc2ab)
  print(g, 0.727, 1.321, 0.103, 0.288, 0.288, ink.phone, 'soft')
  g.box(0.716, 1.628, 0.092, 0.225, 0.054, 0.096, grey)
  g.box(0.713, 1.638, 0.144, 0.101, 0.013, 0.028, black)
  turn(
    f,
    0.994,
    1.368,
    0.173,
    'y',
    black,
    [
      [0.056, -0.196],
      [0.033, -0.126],
      [0.033, 0.143],
      [0.056, 0.196],
    ],
    12
  )
  for (const y of [1.173, 1.579]) {
    turn(
      f,
      0.992,
      y,
      0.102,
      'z',
      black,
      [
        [0.093, 0],
        [0.094, 0.038],
        [0.065, 0.116],
        [0, 0.139],
      ],
      12
    )
    g.box(0.952, y, 0.114, 0.149, 0.061, 0.084, black)
  }
  // The helix hangs below a chipped coin-return tray.
  let p: Vec = [0.992, 1.137, 0.179]
  for (let i = 1; i <= 38; i++) {
    const q: Vec = [0.989 + 0.022 * Math.sin(i * 1.9), 1.137 - i * 0.015, 0.183 + 0.022 * Math.cos(i * 1.9)]
    f.strut(p, q, 0.009, black)
    p = q
  }
  cord(f, p, [0.631, 0.967, 0.07], 0.135, 0.011, black)
  g.box(0.757, 0.991, 0.123, 0.325, 0.059, 0.186, black)
}

export const taxi: Stand = (g, f, m, lit) => {
  const enamel = 0xe6a419
  g.surface = surface.metal
  g.box(0, 1.297, -0.531, 2.378, 1.89, 0.094, 0x415558)
  g.box(0, 2.472, -0.008, 2.39, 0.328, 1.106, enamel)
  g.box(0, 2.624, 0, 2.521, 0.084, 1.271, black, true)
  for (const s of [-1, 1]) {
    for (const z of [-0.521, 0.444]) {
      const x = s * 1.139
      g.box(x, 0.09, z, 0.198, 0.18, 0.208, black)
      g.surface = surface.canvas
      g.box(x, 1.243, z, 0.076, 2.384, 0.081, enamel)
      g.surface = surface.metal
      for (let j = 0; j < 3; j++) g.box(x, 0.298 + j * 0.111, z, 0.084, 0.057, 0.091, black)
    }
    g.box(s * 1.139, 1.843, -0.048, 0.1, 0.057, 1.068, black)
    g.strut([1.139 * s, 1.873, -0.432], [1.139 * s, 2.261, 0.386], 0.036, grey)
    g.box(s * 1.139, 0.793, -0.021, 0.089, 0.073, 1.018, black)
  }
  fascia(g, ink.taxi, 2.362, 0.607, black)
  g.box(0.774, 1.139, -0.407, 0.701, 1.757, 0.102, black)
  g.surface = surface.canvas
  for (let j = 0; j < 4; j++) {
    g.box(-0.377, 0.497, -0.27 + j * 0.134, 1.493, 0.061, 0.123, j % 2 ? timber : 0x9f5931)
    g.box(-0.377, 0.659 + j * 0.104, -0.331, 1.493, 0.092, 0.045, j % 2 ? timber : 0x9f5931)
  }
  for (const x of [-0.959, 0.234]) {
    g.box(x, 0.24, -0.078, 0.077, 0.48, 0.443, black)
    g.box(x, 0.675, -0.389, 0.074, 0.773, 0.07, black)
  }
  f.quad(
    [-0.456, 0.531, 0.133],
    [-0.12, 0.531, 0.117],
    [-0.158, 0.531, -0.234],
    [-0.498, 0.531, -0.222],
    0xffffff,
    ink.paper
  )
  plaque(g, -0.73, 1.424, -0.401, 0.667, 0.587, ink.route, 'soft')
  plaque(g, -0.047, 1.424, -0.399, 0.571, 0.439, ink.fares, 'soft')
  phone(g, f)
  shade(f, 0.784, 1.658, 0.241, 0xffdb9e)
  g.box(0, 2.03, -0.08, 1.493, 0.042, 0.093, grey)
  g.box(-0.386, 1.996, 0.389, 0.842, 0.24, 0.122, black)
  print(g, -0.386, 1.996, 0.455, 0.794, 0.213, ink.idle, true)
  print(lit, -0.386, 1.996, 0.462, 0.797, 0.214, ink.busy, true)
  for (const x of [-0.719, -0.045]) g.strut([x, 2.294, 0.389], [x, 2.019, 0.389], 0.023, grey)
  // The slot pulses when there is a fare waiting.
  m.surface = surface.light
  m.box(0, 0, 0, 0.126, 0.024, 0.021, 0xffcb49)
  g.frame(0, 0, Math.PI)
  plaque(g, 0, 2.365, 0.588, 2.318, 0.463, ink.taxi, true)
  print(g, -0.606, 1.302, 0.59, 0.907, 0.656, ink.fares)
  print(g, 0.503, 1.313, 0.59, 1.035, 0.854, ink.route)
  print(g, 0, 0.501, 0.589, 2.235, 0.208, ink.checks)
  g.frame()
  return {
    glow: [
      [0.796, 1.58, 0.371],
      [-0.386, 1.996, 0.51],
    ],
    color: 0xffbe38,
    pose(machine, t, running, on, close) {
      machine.position.set(0.713, 1.638, 0.169)
      machine.visible = running || (close && t % 1.7 < 0.78)
    },
  }
}

function tires(g: Batch, x: number, z: number, n: number) {
  g.surface = surface.canvas
  for (let i = 0; i < n; i++) {
    const y = 0.003 + i * 0.202,
      u = x + 0.025 * Math.sin(i * 4)
    turn(
      g,
      u,
      y,
      z,
      'y',
      0x1c1c1e,
      [
        [0.195, 0.021],
        [0.255, 0],
        [0.293, 0.018],
        [0.316, 0.043],
        [0.316, 0.161],
        [0.28, 0.197],
        [0.192, 0.203],
        [0.195, 0.021],
      ],
      16
    )
    turn(
      g,
      u,
      y,
      z,
      'y',
      i % 2 ? 0xd4c59f : 0xa42521,
      [
        [0.319, 0.075],
        [0.319, 0.103],
      ],
      16
    )
  }
}

export const rally: Stand = (g, f, m, lit) => {
  const red = 0xc22920
  g.surface = surface.metal
  g.box(0, 1.324, -0.49, 2.359, 1.827, 0.096, red)
  g.box(0, 2.378, -0.024, 2.356, 0.417, 1.169, black)
  g.box(0, 2.639, 0, 2.501, 0.082, 1.241, red)
  for (const s of [-1, 1]) {
    g.box(s * 1.117, 1.263, -0.47, 0.112, 2.522, 0.13, grey)
    g.box(s * 1.117, 0.089, 0.007, 0.176, 0.178, 1.192, black)
    g.strut([s * 1.117, 0.12, 0.537], [s * 1.117, 1.772, -0.452], 0.042, grey)
    g.strut([s * 1.117, 1.504, -0.431], [s * 1.117, 2.182, 0.502], 0.037, grey)
    g.frame(s * 1.013, 0, (s * Math.PI) / 2)
    g.box(0, 2.139, 0, 1.091, 0.052, 0.043, grey)
    g.surface = surface.fabric
    g.panel(0, 1.975, 0.013, 1.034, 0.28, ink.checks)
    g.surface = surface.metal
    g.frame()
  }
  fascia(g, ink.rally, 2.362, 0.613, red)
  g.surface = surface.canvas
  g.box(0, 1.49, -0.306, 2.209, 1.23, 0.222, black)
  print(g, 0, 1.009, -0.186, 2.078, 0.213, ink.checks)
  g.box(0, 0.691, -0.302, 2.212, 0.369, 0.221, cream)
  print(g, 0.181, 0.688, -0.181, 0.8, 0.298, ink.raceNo)
  print(g, 0.491, 1.568, -0.177, 1.043, 0.303, ink.timing, true)
  print(g, 0.494, 1.257, -0.174, 0.742, 0.234, ink.crossing, true)
  turn(
    g,
    -0.54,
    1.593,
    -0.187,
    'z',
    grey,
    [
      [0.417, 0],
      [0.417, 0.217],
      [0.391, 0.258],
      [0, 0.258],
    ],
    32
  )
  print(g, -0.54, 1.593, 0.077, 0.766, 0.766, ink.timer, 'soft')
  m.surface = surface.canvas
  m.box(0, 0.119, 0, 0.021, 0.401, 0.026, crimson)
  turn(m, 0, 0, 0, 'z', black, [
    [0.039, 0],
    [0.039, 0.028],
    [0, 0.028],
  ])
  g.box(0.491, 1.885, -0.132, 1.082, 0.266, 0.137, 0x44484b, true)
  for (let i = 0; i < 5; i++) {
    const x = 0.491 + (i - 2) * 0.211
    turn(
      g,
      x,
      1.88,
      -0.069,
      'z',
      0x2d2325,
      [
        [0.096, 0],
        [0.096, 0.066],
        [0, 0.066],
      ],
      14
    )
    g.surface = surface.light
    turn(
      g,
      x,
      1.88,
      -0.001,
      'z',
      i < 3 ? red : 0x303e38,
      [
        [0.077, 0],
        [0.075, 0.011],
        [0, 0.022],
      ],
      14
    )
    lit.surface = surface.light
    turn(
      lit,
      x,
      1.88,
      0.022,
      'z',
      0x38f9ac,
      [
        [0.079, 0],
        [0, 0.017],
      ],
      14
    )
    g.surface = surface.canvas
  }
  tires(f, -0.773, 0.24, 4)
  tires(f, 0.794, 0.257, 2)
  g.box(0.08, 0.191, 0.17, 0.875, 0.361, 0.596, red)
  g.box(0.08, 0.377, 0.17, 0.926, 0.06, 0.612, black)
  for (const s of [-1, 1]) g.box(0.08 + s * 0.27, 0.326, 0.473, 0.086, 0.122, 0.043, grey)
  print(g, 0.08, 0.157, 0.471, 0.767, 0.138, ink.checks)
  g.frame(0, 0, Math.PI)
  plaque(g, 0, 2.366, 0.614, 2.314, 0.496, ink.rally, true)
  print(g, 0, 1.472, 0.549, 1.967, 0.754, ink.raceNo)
  print(g, 0, 0.756, 0.551, 2.116, 0.3, ink.checks)
  g.frame()
  return {
    glow: [
      [0.07, 1.88, 0.061],
      [0.489, 1.88, 0.061],
      [0.91, 1.88, 0.061],
    ],
    color: 0xff3d26,
    pose(machine, t, running) {
      machine.position.set(-0.54, 1.593, 0.102)
      machine.rotation.z = (-Math.floor(t * (running ? 50 : 5)) * Math.PI) / 150
    },
  }
}
