import { Forms, type P } from '../forms.ts'
import { brass, cream, front, gold, petrol, rust, surface } from './nylon.ts'

const tau = Math.PI * 2
const canvas = 0x79714e,
  cover = 0x938967,
  beading = 0x524d35
const hide = 0x69412a,
  tab = 0x855732,
  edge = 0x382d24,
  thread = 0xc6a06a
const metal = 0xaaa593,
  shoe = 0x474836

function frame(f: Forms) {
  // Bent external aluminium frame, with rubber ferrules below the bag.
  for (const s of [-1, 1]) {
    const x = s * 0.155
    f.path(
      metal,
      [
        [x, 0.135, -0.211],
        [x, 0.651, -0.227],
        [x * 0.944, 0.67, -0.227],
        [x * 0.83, 0.676, -0.227],
        [0, 0.676, -0.227],
      ],
      0.012,
      0.62
    )
    f.rod(shoe, [x, 0.129, -0.211], [x, 0.156, -0.212], 0.015, 8, 0.21)
    f.rod(metal, [x, 0.165, -0.212], [x, 0.165, -0.369], 0.009, 7, 0.55)
    for (const y of [0.196, 0.518, 0.584]) {
      const z = -0.211 - 0.029 * (y - 0.135)
      f.rod(hide, [x, y - 0.02, z], [x, y + 0.02, z - 0.001], 0.0153, 8, 0.165)
    }
  }
  f.rod(metal, [-0.155, 0.165, -0.369], [0.155, 0.165, -0.369], 0.009, 8, 0.52)
}

function buckle(f: Forms, x: number, y: number, z: number, width = 0.038) {
  const half = width * 0.5
  f.box(edge, x, y, z, width + 0.005, 0.046, 0.006, 0.12)
  for (const s of [-1, 1]) {
    f.box(brass, x + s * half, y, z - 0.004, 0.005, 0.041, 0.005, 0.55)
    f.box(brass, x, y + s * 0.019, z - 0.004, width, 0.005, 0.005, 0.49)
  }
  f.box(tab, x, y - 0.009, z - 0.004, width - 0.006, 0.053, 0.005, 0.19)
  f.box(brass, x, y + 0.002, z - 0.009, width, 0.005, 0.005, 0.52)
  f.rod(brass, [x, y + 0.002, z - 0.012], [x, y + 0.017, z - 0.008], 0.0023, 5, 0.44)
}

function badge(f: Forms) {
  // A sewn mountain patch on the top flap.
  const y = 0.526,
    z = -0.438
  for (const [color, r, d] of [
    [cream, 0.051, 0],
    [rust, 0.046, 0.002],
    [petrol, 0.042, 0.004],
  ]) {
    f.rod(color, [0, y, z - d], [0, y, z - d - 0.002], r, 22, -1)
  }
  const peak = (p: [number, number][], color: number, depth: number) =>
    f.panel(
      color,
      p.map(([x, v]) => [x, y + v, z - depth])
    )
  f.rod(gold, [-0.017, y + 0.018, z - 0.006], [-0.017, y + 0.018, z - 0.008], 0.01, 12)
  peak(
    [
      [-0.036, -0.018],
      [-0.012, 0.008],
      [0.006, -0.018],
    ],
    0x93bac5,
    0.009
  )
  peak(
    [
      [-0.021, -0.021],
      [0.01, 0.026],
      [0.036, -0.021],
    ],
    cream,
    0.01
  )
  peak(
    [
      [-0.009, -0.021],
      [0.01, 0.004],
      [0.009, -0.006],
      [0.026, -0.021],
    ],
    petrol,
    0.011
  )
  f.box(cream, 0, y - 0.027, z - 0.01, 0.036, 0.003, 0.001, -1)
}

/** A rolled sleeping blanket with its selvage and spiral visible at both
 * ends. Straps cinch the wool into the two shallow valleys. */
function blanket(f: Forms) {
  const wool = 0xc88d43
  const y = 0.685,
    z = -0.33
  const roll = (x: number, a: number, d = 0): P => {
    const edge = Math.abs(x)
    const r =
      0.079 + d - 0.009 * Math.exp(-((edge - 0.102) ** 2) / 0.00081) - 0.006 * Math.max(0, (edge - 0.202) * 40)
    return [x, y + (r - 0.004) * Math.sin(a), z + r * Math.cos(a)]
  }
  const band = (tone: number, rows: number[], d: number, gloss = -1) =>
    f.patch(tone, rows.length - 1, 18, (i, j) => roll(rows[i], (tau * j) / 18, d), gloss)
  for (const s of [-1, 1]) {
    band(wool, [0, s * 0.044, s * 0.079, s * 0.1, s * 0.122, s * 0.161, s * 0.204, s * 0.22], 0)
    band(0x714931, [s * 0.151, s * 0.185], 0.0015)
    band(0xe5cc8e, [s * 0.156, s * 0.168], 0.0027)
    band(0xe6ca8b, [s * 0.193, s * 0.2], 0.002)
    band(hide, [s * 0.084, s * 0.102, s * 0.12], 0.003, 0.17)
    const x = s * 0.222
    f.rod(0x946139, [x * 0.986, y, z], [x, y, z], 0.068, 18, -1)
    const spiral: P[] = Array.from({ length: 28 }, (_, i) => {
      const a = (i / 27) * tau * 2.15
      const r = 0.006 + i * 0.00207
      return [1.002 * x, y + Math.sin(a) * r, z + Math.cos(a) * r]
    })
    f.path(0xd4a15b, spiral, 0.0049, -1)
  }
}

function flap(f: Forms) {
  // A worn canvas lid, underside cord, two broad straps and an enamel pin.
  f.loft(
    cover,
    0,
    [
      [0.456, 0.138, 0.079, -0.34, 0.59],
      [0.464, 0.162, 0.109, -0.323],
      [0.487, 0.165, 0.11, -0.321],
      [0.533, 0.164, 0.112, -0.319, 1.04],
      [0.596, 0.167, 0.105, -0.31],
      [0.616, 0.156, 0.096, -0.304, 0.78],
      [0.621, 0.116, 0.067, -0.303, 0.56],
    ],
    24,
    0.39,
    -1
  )
  f.loft(
    beading,
    0,
    [
      [0.463, 0.16, 0.108, -0.325],
      [0.469, 0.166, 0.11, -0.324],
    ],
    24,
    0.39
  )
  for (const s of [-1, 1]) {
    const webbing = [
      [0.37, -0.402],
      [0.428, -0.413],
      [0.454, -0.427],
      [0.468, -0.434],
      [0.498, -0.434],
      [0.538, -0.433],
      [0.57, -0.425],
      [0.607, -0.409],
      [0.625, -0.389],
      [0.651, -0.392],
      [0.679, -0.399],
    ]
    const x = s * 0.103
    f.patch(
      hide,
      3,
      webbing.length - 1,
      (i, j) => {
        const [y, z] = webbing[j]
        return [x + (i - 1.5) * 0.011, y, z - (i === 0 || i === 3 ? 0 : 0.003)]
      },
      0.19
    )
    f.box(hide, x, 0.433, -0.419, 0.046, 0.08, 0.008, 0.18)
    buckle(f, x, 0.452, -0.434)
    for (let i = 0; i < 3; i++)
      f.rod(edge, [x, 0.493 + i * 0.016, -0.436], [x, 0.493 + i * 0.016, -0.439], 0.0032, 6)
    for (let i = 0; i < 4; i++)
      f.box(thread, x + s * 0.012, 0.54 + i * 0.014, -0.434 + 0.003 * i, 0.0015, 0.008, 0.002)
  }
  badge(f)
}

function pockets(f: Forms) {
  // Tin bottle and folded paper map ride in separate side pockets.
  for (const s of [-1, 1]) {
    const x = s * 0.164,
      z = -0.301
    f.loft(
      canvas,
      x,
      [
        [0.2, 0.032, 0.044, z, 0.44],
        [0.21, 0.046, 0.06, z, 0.83],
        [0.249, 0.055, 0.064, z],
        [0.31, 0.054, 0.064, z, 0.98],
        [0.35, 0.052, 0.059, z, 0.77],
        [0.371, 0.053, 0.061, z],
      ],
      14,
      0.61,
      -1
    )
    f.loft(
      beading,
      x,
      [
        [0.349, 0.055, 0.062, z],
        [0.363, 0.055, 0.062, z],
      ],
      14,
      0.6
    )
    if (s > 0) {
      f.loft(
        0x36635b,
        x,
        [
          [0.37, 0.043, 0.048, z],
          [0.419, 0.043, 0.048, z],
          [0.445, 0.029, 0.035, z],
          [0.452, 0.022, 0.021, z],
        ],
        14,
        0.826,
        0.27
      )
      f.rod(0x8c8f89, [x, 0.449, z], [x, 0.484, z], 0.026, 12, 0.51)
      f.rod(shoe, [x, 0.464, z], [x, 0.484, z], 0.027, 12, 0.37)
      f.path(
        hide,
        [
          [x, 0.469, z + 0.024],
          [x, 0.462, z + 0.046],
          [x, 0.434, z + 0.04],
        ],
        0.004
      )
    } else {
      f.box(0xd8bc80, x, 0.425, z, 0.026, 0.13, 0.076)
      for (let j = 0; j < 4; j++)
        f.box(
          j % 2 ? 0xd4c59f : cream,
          x - 0.013 + j * 0.006,
          0.436,
          z,
          0.004,
          0.119 + 0.007 * Math.cos(j * 2.8),
          0.079
        )
      f.box(petrol, x - 0.016, 0.468, z, 0.003, 0.022, 0.078)
      f.box(rust, x - 0.017, 0.449, z, 0.002, 0.006, 0.078)
      f.panel(cream, [
        [x - 0.018, 0.461, z - 0.015],
        [x - 0.018, 0.476, z - 0.006],
        [x - 0.018, 0.461, z + 0.005],
      ])
      f.panel(0xadc2bb, [
        [x - 0.018, 0.461, z],
        [x - 0.018, 0.472, z + 0.008],
        [x - 0.018, 0.461, z + 0.018],
      ])
      for (let j = 0; j < 4; j++)
        f.box(beading, x - 0.016, 0.406 + j * 0.008, z, 0.002, 0.002, 0.045 + (j % 2) * 0.018)
    }
    f.box(hide, x + s * 0.054, 0.319, z, 0.009, 0.061, 0.031, 0.13)
    f.rod(brass, [x + s * 0.056, 0.328, z], [x + s * 0.061, 0.328, z], 0.006, 8, 0.45)
  }
  f.loft(
    0x686144,
    0,
    [
      [0.21, 0.095, 0.021, -0.402, 0.6],
      [0.224, 0.117, 0.037, -0.412],
      [0.311, 0.118, 0.043, -0.414],
      [0.355, 0.111, 0.038, -0.415, 0.8],
      [0.379, 0.101, 0.031, -0.411],
    ],
    20,
    0.42,
    -1
  )
  f.loft(
    0x8b815a,
    0,
    [
      [0.319, 0.117, 0.039, -0.421, 0.61],
      [0.325, 0.119, 0.043, -0.418],
      [0.379, 0.119, 0.038, -0.416],
      [0.392, 0.099, 0.032, -0.408],
    ],
    20,
    0.45,
    -1
  )
  f.loft(
    beading,
    0,
    [
      [0.325, 0.119, 0.044, -0.418],
      [0.331, 0.12, 0.044, -0.418],
    ],
    20,
    0.45
  )
  // Cloth binding turns both corners of the patch pocket. The high-contrast
  // wale keeps the edge legible behind the player at the chase distance.
  f.patch(
    0xb7a276,
    18,
    2,
    (i, j) => {
      const a = 1.36 * (i / 9 - 1)
      return [
        0.12 * Math.sign(a) * Math.abs(Math.sin(a)) ** 0.45,
        0.333 + j * 0.0024,
        -0.418 - 0.045 * Math.cos(a) ** 0.45,
      ]
    },
    -1,
    (_, j) => (j === 1 ? 1 : 0.79)
  )
  f.box(hide, 0, 0.309, -0.462, 0.031, 0.099, 0.009, 0.18)
  buckle(f, 0, 0.307, -0.468, 0.031)
  for (const s of [-1, 1]) f.rod(brass, [s * 0.061, 0.241, -0.448], [s * 0.061, 0.241, -0.452], 0.0053, 7, 0.45)
}

export function rucksack(f: Forms) {
  frame(f)
  f.loft(
    canvas,
    0,
    [
      [0.222, 0.154, 0.106, -0.298, 0.73],
      [0.236, 0.154, 0.107, -0.299, 0.92],
      [0.284, 0.155, 0.106, -0.301, 0.99],
      [0.341, 0.151, 0.108, -0.309, 0.96],
      [0.386, 0.153, 0.104, -0.308],
      [0.464, 0.153, 0.102, -0.307, 0.87],
      [0.509, 0.154, 0.096, -0.308, 0.77],
      [0.561, 0.131, 0.079, -0.309, 0.82],
    ],
    24,
    0.54,
    -1
  )
  f.loft(
    hide,
    0,
    [
      [0.16, 0.124, 0.074, -0.298, 0.49],
      [0.177, 0.146, 0.094, -0.298],
      [0.204, 0.154, 0.102, -0.298],
      [0.222, 0.154, 0.106, -0.298, 0.96],
    ],
    24,
    0.54,
    0.18
  )
  flap(f)
  pockets(f)
  blanket(f)
}

/** The front straps follow the same shoulder and waist curves as the coat.
 * An inside return runs under each arm and clips to the bottom crossbar. */
export function harness(f: Forms) {
  for (const s of [-1, 1]) {
    const rows: P[] = [
      front(s * 0.14, 0.364, 0.017),
      front(s * 0.136, 0.447, 0.017),
      front(s * 0.133, 0.512, 0.017),
      front(s * 0.128, 0.584, 0.017),
      front(s * 0.121, 0.64, 0.018),
      front(s * 0.114, 0.683, 0.017),
      [s * 0.116, 0.712, 0.051],
      [s * 0.122, 0.725, 0.018],
      [s * 0.128, 0.728, -0.042],
      [s * 0.127, 0.711, -0.11],
      [s * 0.121, 0.678, -0.159],
      [s * 0.12, 0.663, -0.204],
      [s * 0.12, 0.616, -0.241],
    ]
    const strap = (i: number, j: number): P => {
      const [x, y, z] = rows[j],
        u = i / 4 - 0.5
      const d = (j === 0 ? 0.037 : 0.053) * u
      const padding = i === 0 || i === 4 ? 0 : 0.006
      if (j < 6) return front(x + s * d, y, 0.013 + padding)
      return [x + s * d, y + padding - 0.19 * d, z]
    }
    f.patch(0x554b34, 4, rows.length - 1, strap, -1, (i) => [0.5, 0.83, 1, 0.86, 0.49][i])
    for (const i of [1, 3]) {
      f.path(
        0x8f8055,
        rows.map((_, j) => strap(i, j)),
        0.0018,
        -1
      )
    }
    const turn = (i: number, j: number): P => {
      if (j === 15) return [s * 0.151, 0.196 + 0.014 * (i - 1), -0.216]
      const t = j / 14
      const angle = 0.528 + t * 1.94
      const y = 0.411 - 0.208 * t - 0.035 * Math.sin(Math.PI * t) + 0.014 * (i - 1)
      return surface(y, s * angle, 0.008)
    }
    f.patch(hide, 2, 15, turn, 0.15, (i) => (i === 1 ? 1.12 : 0.84))
    f.rod(brass, [s * 0.164, 0.196, -0.212], [s * 0.173, 0.196, -0.212], 0.0064, 6, 0.45)
    const corner = (u: number, v: number) => front(s * (0.139 + u), 0.412 + v, 0.025)
    for (const sign of [-1, 1]) {
      f.rod(brass, corner(0.023 * sign, -0.023), corner(0.023 * sign, 0.023), 0.0032, 6, 0.45)
      f.rod(brass, corner(-0.023, 0.022 * sign), corner(0.023, 0.022 * sign), 0.0032, 6, 0.45)
    }
    f.rod(brass, corner(-0.023, 0), corner(0.023, 0), 0.0036, 6, 0.5)
    f.patch(tab, 2, 2, (i, j) => front(s * (0.134 + 0.015 * (i - 1)), 0.371 + j * 0.018, 0.026), 0.18)
    f.rod(brass, corner(0, -0.031), front(s * 0.139, 0.381, 0.033), 0.0049, 6, 0.49)
  }
}
