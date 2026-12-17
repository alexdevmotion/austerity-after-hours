import { sweep } from './hair.ts'
import { Forms, type P } from './forms.ts'
import type { Resident } from './residents.ts'

const tau = Math.PI * 2
const wool = 0x342928,
  cream = 0xe6cc9f,
  red = 0x982e2b,
  gold = 0xb17c39

/** Pleated wool with a broad wrap at the waist. The bottom of the apron
 * follows the skirt's own folds. Both use the same leg weights. */
function skirt(f: Forms, village: boolean) {
  const cloth = village ? 0x362832 : 0x282e3a
  const bands = [
    [-0.084, 0.18, 0.143, 0.038],
    [-0.138, 0.202, 0.162, 0.042],
    [-0.227, 0.222, 0.173, 0.032],
    [-0.357, 0.235, 0.193, 0.038],
    [-0.506, 0.243, 0.211, 0.041],
    [-0.646, 0.259, 0.221, 0.044],
    [-0.697, 0.266, 0.228, 0.045],
    [-0.721, 0.268, 0.231, 0.045],
    [-0.789, 0.27, 0.233, 0.046],
  ]
  function fold(i: number, j: number, extra = 0): P {
    const [y, rx, rz, z] = bands[i],
      a = (tau * j) / 40
    const pleat = 0.009 * Math.cos(17 * a + 0.3 * i) + 0.0023 * Math.sin(a * 5 + i)
    const r = extra + pleat * (0.24 + 0.085 * i)
    return [(rx + r) * Math.sin(a), y + 0.008 * Math.sin(7 * a + 0.18 * i), z + (rz + r) * Math.cos(a)]
  }
  for (let i = 1; i < bands.length; i++) {
    for (let j = -20; j < 20; j++) {
      const glow = 0.924 + 0.16 * Math.cos(j * 2.7 + i * 0.19)
      const colour = i === 7 ? (village ? 0x702d32 : 0x3e485f) : cloth
      f.panel(colour, [fold(i - 1, j), fold(i, j), fold(i, j + 1), fold(i - 1, j + 1)], -1, [glow, glow, 1, 1])
      if (!village || j < -6 || j >= 6 || i === 8) continue
      const apron = i === 7 ? cream : i === 6 ? red : 0x544238
      const p = (u: number, v: number) => fold(u, v, 0.009)
      f.panel(apron, [p(i - 1, j), p(i, j), p(i, j + 1), p(i - 1, j + 1)], -1, [glow, glow, 1.08, 1.04])
      if (i === 6 || i === 7) f.rod(i === 6 ? cream : 0x482623, p(i, j), p(i, j + 1), 0.003, 5)
      if (j === -6 || j === 5) {
        const edge = j < 0 ? -6 : 6
        f.rod(cream, p(i - 1, edge), p(i, edge), 0.0025, 4)
      }
    }
  }
  f.loft(
    village ? 0x65262c : 0x453533,
    0,
    [
      [-0.128, 0.206, 0.171, 0.044],
      [-0.077, 0.188, 0.154, 0.039],
    ],
    24,
    0.93
  )
  if (village) {
    for (let i = 0; i < 11; i++) {
      const j = i - 5
      const [x, y, z] = fold(6, j, 0.013)
      f.path(
        cream,
        [
          [x - 0.013, y + 0.021, z],
          [x, y + 0.039, z - 0.004],
          [x + 0.013, y + 0.021, z],
          [x, y + 0.003, z + 0.001],
          [x - 0.013, y + 0.021, z],
        ],
        0.0019
      )
    }
  }
}

/** Folded edges, two lines of stem stitch and three leather fastenings. */
function vest(f: Forms) {
  f.loft(
    0xbd905e,
    0,
    [
      [-0.134, 0.197, 0.16, 0.038],
      [-0.072, 0.19, 0.15, 0.042],
      [0.03, 0.181, 0.144, 0.049],
      [0.119, 0.196, 0.146, 0.042],
      [0.203, 0.19, 0.129, 0.033],
      [0.256, 0.169, 0.108, 0.023],
      [0.284, 0.111, 0.094, 0.014],
    ],
    24,
    0.895,
    -1
  )
  f.loft(
    wool,
    0,
    [
      [-0.138, 0.201, 0.166, 0.038],
      [-0.109, 0.201, 0.164, 0.038],
    ],
    22,
    0.895,
    -3
  )
  f.loft(
    wool,
    0,
    [
      [0.209, 0.196, 0.137, 0.032],
      [0.225, 0.195, 0.139, 0.032],
      [0.271, 0.157, 0.129, 0.024],
      [0.303, 0.117, 0.11, 0.015],
    ],
    22,
    0.895,
    -3
  )
  for (const s of [-1, 1]) {
    const p = (x: number, y: number): P => [
      s * x,
      y,
      0.198 - 0.061 * Math.max(0, y) - 2.51 * Math.max(0, y - 0.103) ** 2 - 1.82 * x * x,
    ]
    const strip = Array.from({ length: 11 }, (_, i) => p(0.014, -0.108 + 0.032 * i))
    f.path(wool, strip, 0.016, -3)
    const line = strip.map(([, y]) => p(0.042, y))
    f.path(red, line, 0.005)
    for (let i = 0; i < 4; i++) {
      const y = -0.083 + i * 0.084
      const stem = [p(0.049, y - 0.012), p(0.081, y + 0.021), p(0.114, y + 0.032)]
      f.path(0x415139, stem, 0.0032)
      const [x, h, z] = stem[1]
      for (let j = 0; j < 5; j++)
        f.ball(
          i % 2 ? red : 0x71354d,
          x + 0.012 * Math.sin((j * tau) / 5),
          h + 0.011 * Math.cos((j * tau) / 5),
          z + 0.003,
          0.0078,
          0.009,
          0.005,
          5
        )
      f.ball(cream, x, h, z + 0.008, 0.006, 0.006, 0.004, 6)
    }
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.161 - i * 0.104,
      z = 0.215 - 0.052 * Math.max(0, y)
    f.rod(0x72422e, [-0.035, y, z], [0.034, y, z], 0.0053, 7)
    f.rod(0x3b2420, [0.024, y - 0.014, z + 0.001], [0.019, y + 0.014, z + 0.003], 0.0078, 6, 0.16)
  }
}

function shawl(f: Forms) {
  const colour = 0x6a3641
  const shape = [
    [-0.115, 0.199, 0.161, 0.038],
    [-0.043, 0.184, 0.146, 0.039],
    [0.04, 0.181, 0.144, 0.045],
    [0.089, 0.188, 0.145, 0.044],
    [0.132, 0.194, 0.143, 0.042],
    [0.168, 0.199, 0.143, 0.04],
    [0.221, 0.199, 0.139, 0.033],
    [0.26, 0.181, 0.123, 0.026],
    [0.296, 0.108, 0.107, 0.026],
  ]
  f.loft(
    0x8e6d5f,
    0,
    shape.map(([h, x, r, z]) => [h, x, r, z]),
    24,
    0.91,
    -1
  )
  f.loft(
    colour,
    0,
    [
      [0.205, 0.206, 0.151, 0.036],
      [0.237, 0.201, 0.147, 0.033],
      [0.268, 0.181, 0.142, 0.028],
      [0.301, 0.116, 0.111, 0.022],
    ],
    24,
    0.9,
    -1
  )
  for (const s of [-1, 1]) {
    const cut = [
      [0.004, 0.04],
      [0.021, 0.096],
      [0.049, 0.14],
      [0.074, 0.159],
      [0.081, 0.169],
      [0.081, 0.159],
      [0.073, 0.106],
    ]
    const fold = (i: number, j: number): P => {
      const [y, rx, rz, z] = shape[i + 2]
      const x = cut[i][0] + j * 0.166667 * (cut[i][1] - cut[i][0])
      const offset = i > 3 ? 0.026 : 0.012
      const depth = z + rz * (1 - (x / rx) ** 2.2) ** 0.455 + offset + 0.004 * Math.sin(j * 1.12)
      return [s * x, y, depth]
    }
    for (let i = 1; i < cut.length; i++) {
      for (let j = 0; j < 6; j++) {
        f.panel(colour, [fold(i - 1, j), fold(i, j), fold(i, j + 1), fold(i - 1, j + 1)], -1, [0.88, 1, 0.93, 1])
      }
      f.rod(0x9f6254, fold(i - 1, 0), fold(i, 0), 0.004, 6)
      f.rod(0x7d4742, fold(i - 1, 6), fold(i, 6), 0.004, 6)
    }
  }
  f.rod(gold, [-0.019, 0.089, 0.198], [-0.019, 0.089, 0.214], 0.021, 12, 0.54)
  f.rod(0x7d3e2e, [-0.019, 0.089, 0.214], [-0.019, 0.089, 0.217], 0.016, 12, 0.17)
  f.ball(cream, -0.019, 0.089, 0.217, 0.008, 0.008, 0.005, 8, 0.35)
}

/** Anica has changed out of her work clothes. The comb and the wisps
 * in front of the ears turn with the head, clear of the cardigan. */
export function pinnedHair(f: Forms) {
  const chestnut = 0x5d4838,
    silver = 0xa9977f,
    ash = 0x806956
  f.loft(
    ash,
    0,
    [
      [-0.022, 0.023, 0.023, -0.082],
      [-0.008, 0.047, 0.048, -0.093],
      [0.021, 0.061, 0.057, -0.102],
      [0.055, 0.063, 0.056, -0.103],
      [0.079, 0.054, 0.049, -0.098],
      [0.097, 0.034, 0.029, -0.089],
      [0.104, 0.014, 0.017, -0.081],
    ],
    19,
    0.94
  )
  // Wind the hair into a loose coil. Shorter ridges near the centre
  // catch the light when she turns to look along the landing.
  for (let i = 0; i < 13; i++) {
    const coil = (j: number): P => {
      const t = j / 6,
        a = (tau * i) / 13 - 1.42 * t,
        r = 0.06 * (1 - 0.79 * t)
      return [r * Math.cos(a), 0.04 + r * Math.sin(a), -0.105 - 0.053 * Math.sqrt(1 - (1 - 0.95 * t) ** 2)]
    }
    f.path(
      [silver, ash, chestnut, ash][i % 4],
      Array.from({ length: 7 }, (_, j) => coil(j)),
      0.0056,
      0.03
    )
  }
  for (const s of [-1, 1]) {
    f.ball(gold, s * 0.075, -0.011, 0.009, 0.0051, 0.0055, 0.0048, 9, 0.56)
    f.ball(cream, s * 0.076, -0.013, 0.012, 0.0036, 0.0039, 0.0038, 8, 0.16)
    const bias = s < 0 ? -0.014 : 0
    const twist: P[] = [
      [s * 0.019, 0.114, 0.082],
      [s * 0.046, 0.089, 0.083],
      [s * 0.064 + bias, 0.069, 0.061],
      [s * 0.073 + bias, 0.047, 0.034],
      [s * 0.076 + bias, 0.041, -0.006],
      [s * 0.07 + bias, 0.048, -0.041],
      [s * 0.052 + bias, 0.06, -0.068],
      [s * 0.034, 0.062, -0.095],
    ]
    sweep(f, twist, 0.021, 0.009, ash)
    sweep(
      f,
      twist.map(([x, y, z]): P => [x * 0.99, y - 0.012, z]),
      0.009,
      0.008,
      0x8c7c68
    )
    sweep(
      f,
      [
        [s * 0.064 + bias, 0.068, 0.054],
        [s * 0.067, 0.036, 0.049],
        [s * 0.067, 0.016, 0.034],
        [s * 0.064, 0.004, 0.021],
      ],
      0.006,
      0.0044,
      chestnut
    )
  }
  for (let i = 0; i < 4; i++) {
    const h = 0.011 * i
    sweep(
      f,
      [
        [0.034, 0.107 + h * 0.41, 0.075 - h * 0.61],
        [0.024, 0.09 + h * 0.79, 0.101 - h * 0.42],
        [-0.003, 0.071 + h, 0.106 - h * 0.051],
        [-0.042, 0.077 + h, 0.094 - h * 0.28],
        [-0.068, 0.066 + h, 0.073 - h * 0.22],
        [-0.081, 0.053 + h, 0.037],
      ],
      0.012,
      0.006,
      [ash, 0x8e7b66, 0x9d8b73, 0x85705e][i]
    )
  }
  f.rod(0x543329, [-0.043, 0.08, -0.138], [0.046, 0.058, -0.154], 0.0042, 7, 0.13)
  f.path(
    gold,
    [
      [0.064, 0.074, 0.071],
      [0.076, 0.064, 0.06],
      [0.082, 0.054, 0.044],
    ],
    0.0023,
    0.53
  )
  for (let i = 0; i < 3; i++)
    f.ball(
      i === 1 ? cream : gold,
      0.067 + i * 0.007,
      0.072 - 0.008 * i,
      0.071 - 0.012 * i,
      0.0046,
      0.0048,
      0.004,
      7,
      0.43
    )
}

/** Hand-knit wool with a ring of cream and madder diamonds. The motifs
 * narrow with the yoke and stop at the two front button bands. */
function cardigan(f: Forms, p: Resident) {
  const edge = 0x22423e
  const rows: [number, number, number, number][] = [
    [-0.136, 0.206, 0.17, 0.041],
    [-0.096, 0.209, 0.168, 0.04],
    [-0.036, 0.189, 0.153, 0.045],
    [0.072, 0.187, 0.149, 0.046],
    [0.148, 0.201, 0.154, 0.038],
    [0.215, 0.201, 0.143, 0.031],
    [0.259, 0.18, 0.124, 0.027],
    [0.292, 0.12, 0.104, 0.021],
    [0.302, 0.083, 0.086, 0.016],
  ]
  f.loft(p.coat, 0, rows, 36, 0.94, -1)
  f.loft(
    edge,
    0,
    [
      [-0.141, 0.208, 0.173, 0.041],
      [-0.116, 0.211, 0.174, 0.041],
      [-0.089, 0.211, 0.172, 0.04],
    ],
    30,
    0.94,
    -1
  )
  f.loft(
    cream,
    0,
    [
      [0.248, 0.193, 0.141, 0.027],
      [0.267, 0.183, 0.137, 0.025],
      [0.291, 0.147, 0.122, 0.021],
      [0.308, 0.094, 0.084, 0.013],
    ],
    30,
    0.94,
    -1
  )
  f.loft(
    p.accent,
    0,
    [
      [0.248, 0.194, 0.142, 0.027],
      [0.256, 0.191, 0.141, 0.027],
    ],
    30,
    0.94,
    -1
  )
  const rim = (i: number, y: number, d = 0): P => {
    const a = (tau * i) / 24
    const hi = Math.max(
      1,
      rows.findIndex((r) => r[0] >= y)
    )
    const b = rows[hi],
      from = rows[hi - 1]
    const t = (y - from[0]) / (b[0] - from[0])
    const value = (n: number) => from[n] + (b[n] - from[n]) * t
    const power = (u: number) => Math.sign(u) * Math.abs(u) ** 0.94
    return [(value(1) + 0.006 + d) * power(Math.sin(a)), y, value(3) + (value(2) + 0.006 + d) * power(Math.cos(a))]
  }
  for (let j = 1; j < 24; j++) {
    for (let i = 0; i < 2; i++) {
      const w = i ? 0.219 : 0.469,
        h = i ? 0.017 : 0.034
      f.panel(
        i ? p.accent : cream,
        [
          rim(j, 0.188 - h, 0.003 * i),
          rim(j - w, 0.188, 0.003 * i),
          rim(j, 0.188 + h, 0.003 * i),
          rim(j + w, 0.188, 0.003 * i),
        ],
        -1
      )
    }
    if (j < 23) {
      for (const y of [0.148, 0.229]) f.rod(cream, rim(j - 0.5, y), rim(j + 0.5, y), 0.0025, 5)
    }
  }
  const front = (y: number) => rim(0, y, 0.003)[2]
  const border = (x: number, y: number): P => [x, y, front(y)]
  for (let j = 0; j < 14; j++) {
    const low = -0.137 + 0.029 * j,
      high = low + 0.029
    f.panel(edge, [border(-0.019, low), border(0.019, low), border(0.019, high), border(-0.019, high)], -1)
    for (const s of [-1, 1]) f.rod(cream, border(s * 0.017, low), border(s * 0.017, high), 0.0014, 5)
  }
  for (let j = 0; j < 5; j++) {
    const y = 0.224 - 0.078 * j,
      z = front(y)
    f.rod(0x4e2d21, [0, y, z - 0.003], [0, y, z + 0.006], 0.011, 11, 0.16)
    f.rod(0xae7044, [0, y, z + 0.005], [0, y, z + 0.007], 0.0083, 11, 0.19)
    for (const s of [-1, 1]) f.ball(edge, s * 0.003, y, z + 0.007, 0.00146, 0.00146, 0.0015, 5)
  }
}

// Wrap the pleats around the lap and bend the hem over both knees.
// The back panel clears the bench before it falls towards the shins.
function lap(f: Forms, village: boolean) {
  const rows = [
    [0.138, 0.013, 0.184, 0, 0.151],
    [0.064, 0.014, 0.196, 0.035, 0.149],
    [-0.014, 0.09, 0.221, 0.126, 0.112],
    [-0.029, 0.184, 0.236, 0.123, 0.127],
    [-0.047, 0.31, 0.241, 0.125, 0.09],
    [-0.079, 0.357, 0.241, 0.082, 0.097],
    [-0.167, 0.334, 0.242, 0.016, 0.115],
    [-0.191, 0.335, 0.243, 0.009, 0.118],
    [-0.235, 0.337, 0.243, 0.004, 0.119],
  ]
  const cut = (i: number, j: number): P => {
    const [y, z, w, h, d] = rows[i],
      a = (tau * j) / 36
    const fold = 0.0047 * Math.cos(a * 15 + i * 0.17)
    return [(w + fold) * Math.sin(a), y + (h + fold) * Math.cos(a), z + (d + fold) * Math.cos(a)]
  }
  for (let i = 1; i < rows.length; i++)
    for (let j = -18; j < 18; j++) {
      const cloth = village ? 0x362832 : 0x282e3a
      const band = village ? 0x702d32 : 0x3e485f
      const shade = 0.97 + 0.104 * Math.cos(j * 2.7 + 0.17 * i)
      const apron = village && j >= -5 && j < 5
      const colour = apron ? (i === 7 ? cream : i === 6 ? red : 0x544238) : i === 7 ? band : cloth
      f.panel(colour, [cut(i - 1, j), cut(i, j), cut(i, j + 1), cut(i - 1, j + 1)], -1, [shade, shade, 1, 1])
    }
}

export function elderDress(f: Forms, p: Resident, seat?: number) {
  const village = p.elder === 'village'
  if (seat === undefined) skirt(f, village)
  else {
    const chest = f.joint
    f.joint = seat
    lap(f, village)
    f.joint = chest
  }
  if (village) vest(f)
  else if (p.elder === 'apartment') cardigan(f, p)
  else shawl(f)
}
