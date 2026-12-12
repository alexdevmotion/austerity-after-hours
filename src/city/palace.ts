import { Color } from 'three'
import { Batch, type Vec } from './batch.ts'
import { facade, flag, notice } from './atlas.ts'

// The skyline is a single unlit mesh. Bake the warm south-facing stone,
// cool gallery shade and hot filament glass into the same vertex stream.
const stone = 0xc3ac91,
  pearl = 0xf2d6af,
  shadow = 0x66514a,
  granite = 0x625754,
  bronze = 0x463526,
  gold = 0xe9b86b,
  clinker = 0x902c2a
const filament = new Color(4.9, 2.86, 1.13)
const stepHeight = 0.18
const run = 0.36
const flight = 9
const landing = 1.53
const foot = 48.26
const summit = 2 * flight * stepHeight
const end = foot - 2 * flight * run - landing

// A small lathe for shafts, brass collars and cut-glass lanterns. Bake
// a streak of reflected light on one facet rather than a flat cylinder.
function shaft(g: Batch, x: number, y: number, z: number, profile: number[][], color: number | Color, n = 10) {
  const pt = (i: number, j: number): Vec => {
    const a = (2 * Math.PI * i) / n,
      [r, h] = profile[j]
    return [x + r * Math.sin(a), y + h, z + r * Math.cos(a)]
  }
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * Math.PI * 2) / n
    const light = 0.48 + 0.45 * Math.max(0, Math.cos(a + 0.48)) + (i === n - 1 ? 0.26 : 0)
    for (let j = 1; j < profile.length; j++)
      g.quad(pt(i, j - 1), pt(i + 1, j - 1), pt(i + 1, j), pt(i, j), color, undefined, light)
  }
}

function medallion(g: Batch, x: number, y: number, z: number, r: number) {
  function pt(a: number, d: number, f: number): Vec {
    return [x + Math.sin(a) * r * d, y + Math.cos(a) * r * d, z + f]
  }
  const tau = Math.PI * 2
  const facets = r < 0.5 ? 10 : 20
  for (let j = 0; j < facets; j++) {
    const a = (tau * j) / facets,
      b = a + tau / facets
    g.quad(pt(a, 0, 0), pt(a, 0.96, 0), pt(b, 0.96, 0), pt(b, 0, 0), 0x78211d)
    g.quad(pt(a, 0.89, 0.02), pt(a, 1, 0.05), pt(b, 1, 0.05), pt(b, 0.89, 0.02), j < facets / 2 ? gold : 0xb47634)
  }
  for (let j = 0; j < 10; j++) {
    const a = (tau * j) / 10,
      b = a + tau / 10
    const c = pt(0, 0, 0.19)
    g.quad(pt(a, j % 2 ? 0.34 : 0.793, 0.05), pt(b, j % 2 ? 0.793 : 0.34, 0.05), c, c, j % 2 ? 0xb57036 : 0xffdc83)
  }
}

function standard(g: Batch, x: number) {
  // Heavy folded wool with a split tail. Reuse just the lettering of the
  // short flags elsewhere on the Palace, without stretching the seal.
  const width = 3.236
  const at = (i: number, top: boolean): Vec => {
    const u = i / 16 - 0.5
    return [x + width * u, top ? 34.12 : 12.41 + Math.abs(u) * 2.71, 36.55 + 0.093 * Math.cos(i * 1.52)]
  }
  for (let i = 0; i < 16; i++) {
    const l = at(i, false),
      r = at(i + 1, false)
    g.quad(l, r, at(i + 1, true), at(i, true), 0xb50e22, undefined, 0.62 + 0.24 * Math.cos((i + 0.5) * 1.52))
    g.quad(l, r, [r[0], r[1] + 0.113, r[2] + 0.021], [l[0], l[1] + 0.113, l[2] + 0.021], gold)
  }
  for (const s of [-1, 1]) g.panel(x + s * 1.465, 23.91, 36.672, 0.058, 20.114, undefined, gold)
  for (const h of [14.395, 17.332, 28.951, 33.709]) g.panel(x, h, 36.688, 3.126, 0.081, undefined, gold)
  g.panel(x, 21.476, 36.704, 2.628, 1.26, [flag[0] + 15, flag[1] + 216, 210, 101])
  medallion(g, x, 25.44, 36.719, 1.148)
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const a = i * 0.19 + 0.07
      const u = x + s * 1.295 * Math.sin(a),
        v = 25.44 - 1.742 * Math.cos(a)
      g.quad(
        [u - s * 0.12, v, 36.815],
        [u + s * 0.071, v + 0.184, 36.815],
        [u + s * 0.22, v + 0.239, 36.815],
        [u + s * 0.097, v + 0.012, 36.815],
        gold
      )
    }
  g.box(x, 34.193, 36.643, 3.649, 0.184, 0.374, gold)
}

// Incised strokes stay legible independent of the selected atlas resolution.
// Pairs of digits are the pen positions on a 6 × 9 grid.
const letters: Record<string, string> = {
  C: '601001081969',
  A: '093069 1656',
  S: '601001045465685909',
  P: '09005061645505',
  O: '105061685919080110',
  R: '09005061645505 3569',
  U: '000819596860',
  L: '000969',
  I: '3039 1050 1959',
  E: '60000969 0454',
  N: '09006960',
  T: '0060 3039',
  Z: '00600969',
}
function inscription(g: Batch, word: string, cx: number, cy: number, front: number, scale: number) {
  for (let i = 0; i < word.length; i++) {
    const glyph = letters[word[i]]
    if (!glyph) continue
    for (const stroke of glyph.split(' '))
      for (let j = 2; j < stroke.length; j += 2) {
        const xy = (k: number) => [
          (i - (word.length - 1) / 2) * 0.936 + (Number(stroke[k]) - 3) * 0.085,
          (4.5 - Number(stroke[k + 1])) * 0.074,
        ]
        const [x, y] = xy(j - 2),
          [u, v] = xy(j)
        const l = Math.hypot(u - x, v - y)
        if (!l) continue
        const a = (0.049 * (u - x)) / l,
          b = (0.049 * (v - y)) / l
        for (const depth of [0, 0.035]) {
          const pt = (x: number, y: number): Vec => [
            cx + (x + depth) * scale,
            cy + (y + depth) * scale,
            front + depth,
          ]
          g.quad(
            pt(x - a + b, y - a - b),
            pt(x - a - b, y + a - b),
            pt(u + a - b, v + a + b),
            pt(u + a + b, v - a + b),
            depth ? 0xffdda2 : 0x241815
          )
        }
      }
  }
}

function portLight(g: Batch, x: number, h: number, z: number, branched: boolean) {
  const tower = branched ? 1.32 : 0.92
  shaft(
    g,
    x,
    h,
    z,
    [
      [0.25, 0],
      [0.25, 0.09],
      [0.135, 0.24],
      [0.085, 0.31],
      [0.068, tower],
      [0.17, tower + 0.07],
    ],
    bronze,
    6
  )
  for (const s of branched ? [-1, 0, 1] : [0]) {
    const u = x + s * 0.496,
      v = h + tower + (s ? -0.072 : branched ? 0.34 : 0.11)
    if (s) g.strut([x, h + tower - 0.42, z], [u, v - 0.07, z], 0.05, bronze)
    else if (branched) g.box(x, v - 0.16, z, 0.11, 0.32, 0.11, bronze)
    shaft(
      g,
      u,
      v,
      z,
      [
        [0.09, -0.11],
        [0.181, -0.03],
        [0.18, 0.03],
      ],
      gold,
      6
    )
    shaft(
      g,
      u,
      v,
      z,
      [
        [0.12, 0.02],
        [0.224, 0.128],
        [0.244, 0.31],
        [0.18, 0.448],
        [0.081, 0.504],
      ],
      filament,
      8
    )
    shaft(
      g,
      u,
      v,
      z,
      [
        [0.115, 0.48],
        [0, 0.642],
      ],
      bronze,
      6
    )
  }
}

function portal(g: Batch, x: number, n: number) {
  const hinge = 6.47,
    r = 1.752
  const panel = (w: number, y: number, h: number, z: number, col: number | Color) =>
    g.panel(x, y, z, w, h, undefined, col)
  // Recessed paired bronze doors, fanlight and voussoirs.
  panel(3.84, 4.889, 3.368, 36.89, 0x231e21)
  const pt = (a: number, radius: number, z: number): Vec => [
    x + radius * Math.cos(a),
    hinge + radius * Math.sin(a),
    z,
  ]
  const warm = n === 0 || Math.abs(n) === 3
  for (let i = 0; i < 14; i++) {
    const a = (Math.PI * i) / 14,
      b = a + Math.PI / 14
    const lit = warm || Math.abs(n) === 2
    g.quad(
      pt(a, 0.08, 36.94),
      pt(a, r, 36.94),
      pt(b, r, 36.94),
      pt(b, 0.08, 36.94),
      lit ? 0xfead4b : 0x58666c,
      undefined,
      0.31 + 0.57 * Math.sin(a)
    )
    g.quad(
      pt(a, 0.08, 36.949),
      pt(a, r * 0.638, 36.949),
      pt(b, r * 0.638, 36.949),
      pt(b, 0.08, 36.949),
      lit ? 0xffdc93 : 0x9b8064,
      undefined,
      0.46 + 0.61 * Math.sin(a)
    )
    g.quad(
      pt(a, r * 0.605, 36.957),
      pt(a, r * 0.638, 36.957),
      pt(b, r * 0.638, 36.957),
      pt(b, r * 0.605, 36.957),
      bronze
    )
    g.quad(pt(a, 0.089, 36.965), pt(a, r, 36.965), pt(a + 0.035, r, 36.965), pt(a + 0.035, 0.089, 36.965), bronze)
    g.quad(pt(a, r - 0.063, 37.05), pt(a, r + 0.06, 37.05), pt(b, r + 0.06, 37.05), pt(b, r - 0.063, 37.05), gold)
    g.quad(
      pt(a, r + 0.08, 37.101),
      pt(a, r + 0.412, 37.223),
      pt(b - 0.007, r + 0.412, 37.223),
      pt(b - 0.007, r + 0.08, 37.101),
      i % 3 ? stone : pearl
    )
  }
  for (const s of [-1, 1]) {
    const u = x + s * 0.843
    g.box(x + s * 1.987, 4.845, 37.09, 0.34, 3.249, 0.324, stone)
    g.box(x + s * 1.989, 6.432, 37.169, 0.59, 0.19, 0.441, pearl)
    g.panel(u, 4.836, 36.927, 1.596, 3.134, undefined, 0x50372c)
    g.panel(u, 5.282, 36.947, 1.373, 1.961, undefined, warm ? 0x9f542a : 0x253139)
    g.panel(u, 5.602, 36.952, 1.373, 1.32, undefined, warm ? 0xe89652 : 0x2d3e48)
    g.panel(u, 5.871, 36.957, 1.373, 0.73, undefined, warm ? 0xffb961 : 0x41494b)
    if (warm) {
      g.panel(u - 0.29 * s, 5.981, 36.962, 0.036, 0.55, undefined, bronze)
      g.panel(u - 0.29 * s, 5.723, 36.965, 0.267, 0.203, undefined, filament)
    }
    for (const dy of [-0.584, 0, 0.584]) g.panel(u, 5.27 + dy, 36.967, 1.416, 0.053, undefined, bronze)
    for (const dx of [-0.45, 0, 0.45]) g.panel(u + dx, 5.282, 36.971, 0.042, 2.079, undefined, bronze)
    g.panel(u, 3.774, 36.976, 1.337, 0.652, undefined, 0xae7e41)
    g.panel(u, 3.774, 36.988, 1.26, 0.582, undefined, 0x342626)
    g.box(x + 0.15 * s, 4.698, 37.041, 0.051, 0.725, 0.099, gold)
  }
  g.box(x, 6.436, 37.091, 3.689, 0.135, 0.137, bronze)
  g.box(x, 6.449, 37.17, 3.52, 0.045, 0.045, gold)
  g.box(x, 8.36, 37.352, 0.434, 0.721, 0.291, pearl)
  if (n === 0) medallion(g, 0, 7.11, 37.203, 0.61)
}

function colonnade(g: Batch) {
  // Deep, shaded five-storey loggia. Keep everything under local Z=38
  // on this level; the evening cinema unrolls across these columns.
  g.box(0, 23.5, 17.4, 46, 26, 32, stone)
  for (let i = 0; i < 2; i++) {
    const tile = facade(3)
    tile[3] *= 5 / 6
    g.panel(i ? 11 : -11, 23.5, 33.44, 22, 26, tile, 0xb5a290)
  }
  for (let j = 0; j < 5; j++) {
    const h = 10.63 + 5.2 * j
    g.box(0, h, 34.71, 45.52, 0.357, 2.69, shadow)
    g.box(0, h + 0.183, 34.744, 45.614, 0.108, 2.744, pearl)
    for (let i = -5; i < 5; i++) {
      const x = (i + 0.5) * 4.4
      if (j === 0 || j === 3) {
        g.box(x, h + 1.14, 35.764, 3.667, 0.129, 0.19, bronze)
        for (let k = -4; k <= 4; k++) g.panel(x + k * 0.395, h + 0.65, 35.77, 0.091, 0.97, undefined, bronze)
      }
    }
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * 4.4
    g.box(x, 23.517, 35.719, 1.569, 25.89, 1.258, 0x8c7663)
    for (const s of [-1, 1]) {
      const u = x + s * 0.455
      shaft(
        g,
        u,
        10.5,
        36.735,
        [
          [0.432, 0.61],
          [0.386, 1.34],
          [0.321, 24.38],
          [0.469, 25.11],
        ],
        0xeec694,
        10
      )
      g.box(u, 11.02, 36.714, 0.907, 1.06, 1.087, stone)
      g.box(u, 35.832, 36.739, 1.113, 1.19, 1.411, pearl)
    }
    for (const h of [11.67, 34.954, 36.149]) g.box(x, h, 36.736, 2.071, 0.223, 1.481, pearl)
  }
  for (const s of [-1, 1]) {
    g.box(s * 24.575, 23.5, 32.175, 3.629, 25.99, 8.332, stone)
    g.panel(s * 24.57, 23.04, 36.398, 3.286, 23.842, undefined, 0x4c3435)
    standard(g, s * 24.57)
  }
  g.box(0, 36.52, 20.034, 53.561, 0.523, 34.871, shadow, true)
  g.box(0, 36.921, 20.034, 54.202, 0.414, 35.528, pearl, true)
  g.box(0, 37.262, 20.034, 53.111, 0.342, 35.014, stone)
  for (let i = -21; i <= 21; i++) g.box(1.195 * i, 36.493, 37.56, 0.419, 0.377, 0.383, stone)
}

function gates(g: Batch) {
  g.box(0, 5.084, 35.591, 52.866, 10.168, 2.487, 0x806758)
  g.solid(0, 35.81, 52.866, 2.54, 10.168)
  // The middle bay is wider so both column bases clear the carpet.
  const columns = [-18.9, -13.6, -8.3, -3.08, 3.08, 8.3, 13.6, 18.9]
  for (const [i, x] of columns.entries()) {
    if (i) portal(g, (x + columns[i - 1]) / 2, i - 4)
    g.solid(x, 38.072, 1.56, 1.62, 8.75)
    g.box(x, 3.762, 38.072, 1.427, 1.055, 1.467, 0xa48d76)
    g.box(x, 3.369, 38.072, 1.593, 0.249, 1.626, stone)
    shaft(
      g,
      x,
      4.29,
      38.072,
      [
        [0.684, 0],
        [0.671, 0.176],
        [0.564, 0.232],
        [0.487, 0.341],
      ],
      0xffd385,
      12
    )
    shaft(
      g,
      x,
      4.29,
      38.072,
      [
        [0.487, 0.341],
        [0.44, 3.731],
        [0.523, 3.898],
        [0.678, 4.036],
      ],
      pearl,
      12
    )
    g.box(x, 4.271, 38.814, 0.635, 0.172, 0.31, bronze)
    g.panel(x, 4.301, 38.974, 0.52, 0.057, undefined, filament)
    g.box(x, 8.491, 38.089, 1.509, 0.401, 1.438, stone)
    g.box(x, 8.747, 38.134, 1.834, 0.153, 1.714, pearl)
    if (Math.abs(x) < 4) g.panel(x, 3.871, 38.817, 0.379, 0.559, notice)
  }
  for (const s of [-1, 1]) {
    const x = 23.186 * s
    g.solid(x, 37.83, 6.12, 2.32, 8.76)
    g.box(x, 6.075, 37.655, 6.074, 5.826, 2.033, shadow)
    g.box(x, 6.048, 38.717, 5.58, 5.37, 0.185, stone)
    g.panel(x, 6.021, 38.845, 4.903, 4.715, undefined, 0x675044)
    g.panel(x, 6.021, 38.871, 4.677, 4.488, undefined, 0x3c3937)
    medallion(g, x, 5.803, 38.917, 1.61)
    // The Palace of the People, and the instructions at the people's gate.
    g.box(x, 7.905, 38.928, 4.77, 0.615, 0.12, gold)
    g.panel(x, 7.905, 39.007, 4.673, 0.521, undefined, 0x451c1f)
    inscription(g, 'ACCES INTERZIS', x, 7.894, 39.026, 0.342)
    for (const q of [-1, 1]) {
      const px = x + q * 2.868
      g.box(px, 6.124, 38.807, 0.557, 5.281, 0.59, pearl)
      g.box(px, 8.658, 38.816, 0.772, 0.326, 0.757, stone)
    }
  }
  g.box(0, 8.877, 37.884, 53.163, 0.353, 3.261, granite, true)
  g.box(0, 9.534, 37.822, 53.394, 1.096, 3.104, stone)
  g.box(0, 10.199, 37.802, 53.858, 0.331, 3.617, pearl, true)
  g.box(0, 10.421, 37.776, 53.338, 0.121, 3.287, shadow)
  g.box(0, 9.522, 39.406, 18.78, 1.148, 0.163, 0x534135)
  g.panel(0, 9.522, 39.504, 18.593, 1.027, undefined, 0x45201f)
  for (const s of [-1, 1]) {
    for (const h of [9.056, 9.981]) g.panel(s * 4.608, h, 39.531, 9.217, 0.041, undefined, gold)
    medallion(g, s * 7.597, 9.503, 39.59, 0.357)
    for (let j = 0; j < 9; j++) {
      const u = s * (10.493 + 1.812 * j)
      g.box(u, 9.491, 39.441, 0.425, 0.829, 0.214, 0xaa8763)
      g.box(u, 9.764, 39.571, 0.257, 0.293, 0.074, pearl)
    }
  }
  inscription(g, 'CASA POPORULUI', 0, 9.501, 39.55, 1)
}

function stair(g: Batch) {
  // The protocol car unfurls a 4.46 m carpet across the street. Carry that
  // width up both flights, turning the fabric over each individual nosing.
  function runner(y: number, z: number, depth: number, step: boolean, i: number) {
    const strip = (x: number, w: number, col: number, dark: number) => {
      const left = x - w / 2,
        right = x + w / 2
      const top = y + 0.009,
        f = z + 0.011
      g.quad([left, top, f], [right, top, f], [right, top, z - depth], [left, top, z - depth], col)
      if (step) g.panel(x, y - stepHeight * 0.5 + 0.003, f, w, stepHeight + 0.012, undefined, dark)
    }
    strip(0, 3.911, i % 2 ? 0xa71324 : 0x9b1920, 0x851523)
    for (const s of [-1, 1]) {
      strip(s * 1.996, 0.081, 0xefbc65, 0xac753d)
      strip(s * 2.091, 0.109, clinker, 0x7d1928)
      strip(s * 2.188, 0.084, 0xd99051, 0xc17a39)
    }
  }
  g.box(0, summit / 2, (36.714 + end) / 2, 52.663, summit, end - 36.714, stone)
  g.solid(0, (36.714 + end) / 2, 52.663, end - 36.714, summit, 'stair')
  runner(summit, end, end - 36.841, false, 0)
  const half = 16.48
  for (let k = 0; k < 2; k++) {
    const base = flight * stepHeight * k,
      front = foot - (flight * run + landing) * k
    for (let i = 0; i < flight; i++) {
      const y = base + (i + 1) * stepHeight,
        z = front - i * run
      g.solid(0, z - run / 2, 2 * half, run, y, 'stair')
      const tint = [0xa69384, 0x9f8c7d, 0xaf9989][i % 3]
      // Tile joints, the lip of each tread and the narrow line of shadow underneath.
      g.panel(0, y - 0.095, z, 2 * half, 0.173, undefined, tint)
      g.panel(0, y - 0.072, z + 0.004, 2 * half, 0.054, undefined, 0x806f66)
      g.panel(0, y - 0.023, z + 0.007, 2 * half, 0.046, undefined, 0xd3b89f)
      g.quad(
        [-half, y, z + 0.008],
        [half, y, z + 0.008],
        [half, y, z - run],
        [-half, y, z - run],
        i % 3 ? stone : 0xcbb8a4
      )
      for (let j = -6; j <= 6; j++) {
        const x = (j + (i % 2 ? 0.5 : 0)) * 2.411
        if (Math.abs(x) > 2.24) g.panel(x, y - 0.111, z + 0.008, 0.022, 0.133, undefined, 0x65594f)
      }
      runner(y, z, run, true, i)
    }
    if (!k) {
      const z = front - flight * run,
        y = flight * stepHeight
      g.solid(0, z - landing / 2, 2 * half, landing, y, 'stair')
      g.quad([-half, y, z], [half, y, z], [half, y, z - landing], [-half, y, z - landing], 0xe4caaa)
      runner(y, z, landing, false, 1)
    }
    for (const s of [-1, 1]) {
      const x = 4.261 * s
      g.beginProp('rail')
      for (let j = 0; j < flight; j += 3)
        g.solid(x, front - (j + 1.5) * run, 0.113, run * 3, 1.25, 'metal', base + j * stepHeight)
      if (!k) g.solid(x, front - flight * run - landing / 2, 0.113, landing, 1.1, 'metal', flight * stepHeight)
      for (let j = 0; j <= flight; j += 3) {
        const y = base + (j + 0.32) * stepHeight,
          z = front - j * run
        g.box(x, y + 0.473, z, 0.106, 1.08, 0.106, bronze)
        g.box(x, y + 0.174, z, 0.198, 0.119, 0.201, gold)
        g.box(x, y + 0.914, z, 0.151, 0.117, 0.148, gold)
      }
      for (const h of [0.46, 1.059]) {
        const a: Vec = [x, base + h, front],
          b: Vec = [x, base + h + flight * stepHeight, front - run * flight]
        g.strut(a, b, 0.055, h < 1 ? bronze : gold)
        if (k === 0) g.strut(b, [x, b[1], b[2] - landing], 0.055, h < 1 ? bronze : gold)
      }
      g.endProp()
    }
  }
}

function plinth(g: Batch, s: number) {
  const front = 43.196
  const x = s * 21.565
  g.solid(x, (front + 39.4) / 2, 9.614, front - 39.4, summit, 'stair')
  g.box(x, 1.614, (front + 39.4) / 2, 9.614, 3.228, front - 39.4, 0x8c786a)
  g.box(x, 0.237, front, 9.81, 0.465, 0.529, granite)
  g.box(x, 2.966, front, 9.81, 0.526, 0.414, shadow)
  g.box(x, 3.192, front, 9.835, 0.197, 0.693, stone, true)
  for (const n of [-1, 1]) {
    const u = x + n * 1.973
    g.panel(u, 1.55, front + 0.037, 3.288, 1.861, undefined, stone)
    g.panel(u, 1.55, front + 0.053, 3.085, 1.663, undefined, shadow)
    g.panel(u, 1.55, front + 0.065, 2.814, 1.456, undefined, 0x241e20)
    for (let j = -4; j <= 4; j++) g.box(u + j * 0.288, 1.55, front + 0.125, 0.066, 1.406, 0.105, 0x615341)
    g.box(u, 1.565, front + 0.182, 2.86, 0.091, 0.064, bronze)
  }
  // The cheek wall is continuous all the way down to the last tread.
  const rail = s * 16.754
  for (let i = 0; i < 2; i++) {
    const z = foot - i * (flight * run + landing),
      y = i * flight * stepHeight
    const a = flight * run,
      h = flight * stepHeight
    for (let j = 0; j < flight; j++) g.solid(rail, z - run * (j + 0.5), 0.89, run, y + (j + 1) * stepHeight + 0.31)
    if (!i) g.solid(rail, z - a - landing / 2, 0.91, landing, 2.994)
    for (const edge of [-0.441, 0.441]) {
      const u = rail + edge
      g.quad([u, 0, z], [u, 0, z - a], [u, y + h + 0.312, z - a], [u, y + 0.312, z], 0x8a7568)
    }
    g.quad(
      [rail - 0.461, y + 0.312, z],
      [rail + 0.461, y + 0.312, z],
      [rail + 0.461, y + h + 0.312, z - a],
      [rail - 0.461, y + h + 0.312, z - a],
      stone
    )
    g.beginProp('rail')
    for (let j = 0; j < flight; j += 3)
      g.solid(rail, z - run * (j + 1.5), 0.23, 3 * run, 1.37, 'concrete', y + j * stepHeight + 0.31)
    for (let j = 1; j < 6; j++) {
      const v = z - (a * j) / 6,
        u = y + (h * j) / 6
      g.box(rail, u + 0.734, v, 0.209, 0.896, 0.213, stone)
      g.box(rail, u + 0.569, v, 0.302, 0.231, 0.306, pearl)
    }
    g.strut([rail, y + 1.242, z], [rail, y + h + 1.242, z - a], 0.117, pearl)
    g.endProp()
    if (i === 0) {
      g.box(rail, 1.183, z - a - landing / 2, 0.894, 2.366, landing, 0x8a7568)
      g.box(rail, 2.552, z - a - landing / 2, 1.047, 0.687, landing, stone)
      g.box(rail, 2.886, z - a - landing / 2, 1.244, 0.216, landing + 0.037, pearl)
    }
  }
  for (const [u, z, y] of [
    [rail, 47.927, 0],
    [rail, 40.615, summit],
    [s * 25.636, 42.535, summit],
  ]) {
    g.beginProp('pole')
    g.solid(u, z, 1.5, 1.514, 3.88, 'metal', y)
    g.box(u, y + 0.734, z, 1.251, 1.468, 1.31, granite)
    g.box(u, y + 0.176, z, 1.503, 0.349, 1.514, shadow)
    g.box(u, y + 1.517, z, 1.526, 0.201, 1.52, pearl)
    g.panel(u, y + 0.861, z + 0.667, 0.887, 0.918, undefined, stone)
    g.panel(u, y + 0.861, z + 0.681, 0.799, 0.841, undefined, 0x423738)
    medallion(g, u, y + 0.861, z + 0.705, 0.31)
    portLight(g, u, y + 1.611, z, true)
    g.endProp()
  }
  g.beginProp('rail')
  g.solid(x, 42.542, 8.107, 0.388, 1.08, 'concrete', summit)
  g.box(x, summit + 1.012, 42.542, 8.107, 0.136, 0.389, pearl)
  for (let j = -5; j <= 5; j++) {
    const u = x + j * 0.756
    g.box(u, summit + 0.496, 42.542, 0.228, 0.914, 0.245, 0xb7a185)
    g.box(u, summit + 0.319, 42.542, 0.357, 0.281, 0.347, stone)
  }
  g.endProp()
  for (const [z, y] of [
    [48.131, 0],
    [40.479, summit],
  ]) {
    g.beginProp('pole')
    g.solid(s * 4.242, z, 0.7, 0.732, 2.68, 'metal', y)
    g.box(s * 4.242, y + 0.478, z, 0.605, 0.941, 0.618, granite)
    g.box(s * 4.242, y + 0.941, z, 0.736, 0.122, 0.732, pearl)
    portLight(g, s * 4.242, y + 1.002, z, false)
    g.endProp()
  }
}

export function portico(g: Batch) {
  colonnade(g)
  gates(g)
  stair(g)
  for (const s of [-1, 1]) plinth(g, s)
}

/** Recessed loading door on each return of the ministry. */
export function serviceEntrance(g: Batch, x: number) {
  g.solid(x, 0.6, 6.41, 1.2, 6.7)
  g.box(x, 3.37, 0.59, 6.49, 6.74, 1.12, granite)
  g.panel(x, 2.88, 1.165, 5.64, 5.4, undefined, 0x2a2221)
  for (const s of [-1, 1]) {
    const u = x + 2.993 * s
    g.box(u, 2.79, 1.13, 0.53, 5.58, 0.44, stone)
    g.box(u, 0.454, 1.19, 0.751, 0.91, 0.59, granite)
    g.box(u, 5.39, 1.16, 0.85, 0.39, 0.66, pearl)
    g.box(x + 1.345 * s, 2.83, 1.2, 2.605, 5.41, 0.054, 0x372b24)
    for (let i = 0; i < 5; i++) {
      const px = x + s * (0.342 + i * 0.495)
      g.panel(px, 3.816, 1.239, 0.435, 2.03, undefined, 0x746054)
      g.panel(px, 3.816, 1.256, 0.348, 1.901, undefined, i === 1 ? 0x9a7046 : 0x534135)
      g.panel(px, 1.346, 1.241, 0.425, 2.124, undefined, 0x4a3831)
    }
    g.box(x + s * 0.167, 1.762, 1.295, 0.058, 0.673, 0.118, gold)
    g.box(u, 3.657, 1.408, 0.34, 0.714, 0.29, bronze)
    g.panel(u, 3.639, 1.561, 0.274, 0.554, undefined, filament)
  }
  g.box(x, 5.647, 1.034, 6.96, 0.21, 1.711, pearl)
  g.box(x, 6.071, 1.201, 6.158, 0.805, 0.212, 0x4a2421)
  inscription(g, 'ACCES PERSONAL', x, 6.078, 1.318, 0.401)
  g.box(x, 6.61, 1.022, 7.109, 0.221, 1.223, stone)
  g.panel(x + 0.826, 1.86, 1.29, 0.634, 0.873, notice)
}
