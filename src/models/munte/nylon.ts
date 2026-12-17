import { MathUtils } from 'three'
import { Forms, type Band, type P } from '../forms.ts'

export const rust = 0xc74729
export const petrol = 0x134958
export const cuff = 0x183643
export const gold = 0xf6bd55
export const denim = 0x334964
export const brass = 0xd7a351
export const cream = 0xf9eac8
const ink = 0x172b32
const tau = Math.PI * 2
const shine = 0.175
const power = 0.838
const { lerp, smoothstep } = MathUtils
const signed = (n: number) => Math.sign(n) * Math.abs(n) ** power

/** Shoulder and hip sections, in the bind coordinates of the quantised body.
 * The nylon blouses above a gathered knitted waistband. */
const pattern: Band[] = [
  [0.128, 0.196, 0.158, -0.035, 0.74],
  [0.153, 0.201, 0.165, -0.036, 0.72],
  [0.164, 0.217, 0.177, -0.036, 0.91],
  [0.178, 0.227, 0.181, -0.037, 1.05],
  [0.202, 0.229, 0.181, -0.037, 0.98],
  [0.232, 0.228, 0.179, -0.037, 0.87],
  [0.249, 0.23, 0.184, -0.038],
  [0.314, 0.223, 0.181, -0.039, 0.94],
  [0.354, 0.225, 0.184, -0.039],
  [0.392, 0.225, 0.184, -0.038, 0.96],
  [0.445, 0.231, 0.186, -0.037],
  [0.501, 0.233, 0.184, -0.039],
  [0.546, 0.234, 0.182, -0.046],
  [0.596, 0.236, 0.17, -0.05],
  [0.637, 0.233, 0.153, -0.052],
  [0.67, 0.223, 0.134, -0.048],
  [0.695, 0.196, 0.117, -0.043],
  [0.706, 0.165, 0.108, -0.038],
  [0.723, 0.09, 0.082, -0.042, 0.75],
]

function section(y: number): Band {
  const i = pattern.findIndex((p) => p[0] >= y)
  if (i === 0) return pattern[0]
  if (i === -1) return pattern.at(-1)!
  const a = pattern[i - 1],
    b = pattern[i]
  const t = (y - a[0]) / (b[0] - a[0])
  return [y, lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3]!, b[3]!, t), lerp(a[4] ?? 1, b[4] ?? 1, t)]
}

/** A strip can continue over the side seam without a change of curvature. */
export function surface(y: number, angle: number, lift = 0): P {
  const [, width, depth, centre] = section(y)
  return [(width + lift) * signed(Math.sin(angle)), y, centre! + (depth + lift) * signed(Math.cos(angle))]
}

export function front(x: number, y: number, lift = 0.005): P {
  const [, w, d, z] = section(y)
  return [x, y, z! + d * Math.max(0.001, 1 - (Math.abs(x) / w) ** (2 / power)) ** (power * 0.5) + lift]
}

function chest(f: Forms) {
  // The cut crosses both sleeves and the chest diagonally. Draft each
  // coloured panel to a common seam instead of floating trim above it.
  function piece(c: number, rows: number[]) {
    f.patch(
      c,
      44,
      rows.length - 1,
      (i, j) => {
        const a = (i / 44) * tau,
          h = rows[j]
        const bias = smoothstep(h, 0.35, 0.427) * (1 - smoothstep(h, 0.478, 0.571))
        return surface(h + 0.049 * signed(Math.sin(a)) * bias, a)
      },
      shine,
      (i, j) => {
        const h = rows[j]
        const gather = 1 - smoothstep(h, 0.157, 0.344)
        return section(h)[4]! * (1 + 0.092 * Math.cos(i * 3.47 + j * 0.59) * gather)
      }
    )
  }
  piece(rust, [0.128, 0.153, 0.164, 0.178, 0.202, 0.232, 0.249, 0.314, 0.354, 0.392, 0.432])
  piece(ink, [0.432, 0.439])
  piece(gold, [0.439, 0.462])
  piece(cream, [0.462, 0.471])
  piece(petrol, [0.471, 0.501, 0.546, 0.596, 0.637, 0.67, 0.695, 0.706, 0.723])
  f.loft(
    cuff,
    0,
    [
      [0.104, 0.185, 0.15, -0.035, 0.68],
      [0.109, 0.201, 0.165, -0.035],
      [0.139, 0.204, 0.167, -0.036],
      [0.153, 0.209, 0.173, -0.036, 0.74],
    ],
    36,
    power,
    -1
  )
  f.loft(
    0x375661,
    0,
    [
      [0.117, 0.204, 0.168, -0.035],
      [0.121, 0.205, 0.168, -0.035],
    ],
    36,
    power,
    -1
  )
}

function collar(f: Forms) {
  // Turned wool neck and a weather collar, left open at the throat.
  f.loft(
    0xdac6a0,
    0,
    [
      [0.645, 0.108, 0.107, -0.034, 0.72],
      [0.712, 0.109, 0.106, -0.038, 0.73],
      [0.737, 0.106, 0.102, -0.036],
      [0.755, 0.106, 0.099, -0.033, 1.07],
      [0.763, 0.094, 0.093, -0.035, 0.83],
    ],
    30,
    0.94,
    -1
  )
  for (const height of [0.74, 0.751])
    f.loft(
      0xa48859,
      0,
      [
        [height, 0.107, 0.103, -0.035],
        [height + 0.002, 0.107, 0.103, -0.035],
      ],
      30,
      0.94
    )
  function rim(u: number, t: number, lift = 0): P {
    const a = lerp(0.161 + 0.438 * t, tau - 0.161 - 0.438 * t, u)
    const open = 1 - smoothstep(Math.min(u, 1 - u), 0.014, 0.175)
    const y = 0.647 + 0.122 * t - open * (0.032 - 0.019 * t)
    const x = (0.165 - 0.035 * t + lift) * signed(Math.sin(a))
    const z = -0.027 + (0.134 - 0.018 * t + lift + open * 0.031) * signed(Math.cos(a))
    return [x, y, z]
  }
  f.patch(
    petrol,
    40,
    5,
    (i, j) => rim(i / 40, j / 5),
    shine,
    (_, j) => 0.76 + 0.05 * j
  )
  f.patch(cuff, 40, 2, (i, j) => rim(i / 40, 0.875 + j / 16, 0.003), 0.07)
  // The unfastened part of the zip exposes a wedge of wool between the
  // turned-back edges. Bring the knitted inset out to meet the collar.
  const inside = (x: number, j: number): P => {
    const t = j / 6
    return front((0.009 + 0.052 * t) * x, 0.624 + 0.105 * t, 0.008 + 0.005 * (1 - x * x))
  }
  f.patch(
    0xdac6a0,
    10,
    6,
    (i, j) => inside(i / 5 - 1, j),
    -1,
    (i, j) => (0.78 + (0.18 * j) / 6) * (i % 2 === 0 ? 0.81 : 1.04)
  )
  for (const s of [-1, 1]) f.patch(ink, 1, 6, (i, j) => inside(s * (1 + 0.19 * i), j), 0.08)
  for (const side of [0, 1]) {
    const edge = Array.from({ length: 6 }, (_, j) => rim(side, j / 5, 0.002))
    f.path(gold, edge, 0.003)
    const [x, y, z] = rim(side, 0.76, 0.006)
    f.rod(ink, [x, y, z], [x, y, z + 0.004], 0.0078, 8)
    f.rod(brass, [x, y, z + 0.003], [x, y, z + 0.007], 0.0058, 8, 0.52)
  }
}

function zipper(f: Forms) {
  const sections = [
    0.105, 0.122, 0.147, 0.152, 0.162, 0.169, 0.207, 0.235, 0.259, 0.303, 0.349, 0.388, 0.427, 0.466, 0.517, 0.552,
    0.595, 0.625, 0.631,
  ]
  const at = (x: number, y: number, d: number): P => {
    const v = front(x, y, d)
    if (y < 0.161) v[2] += 0.01 * (1 - smoothstep(y, 0.15, 0.161))
    return v
  }
  f.patch(
    ink,
    4,
    sections.length - 1,
    (i, j) => at(0.006 * (i - 2), sections[j], i === 0 || i === 4 ? 0.003 : 0.011),
    0.08
  )
  f.patch(0x938256, 1, sections.length - 1, (i, j) => at(i ? 0.0035 : -0.0035, sections[j], 0.012), 0.49)
  for (let n = 0; n < 39; n++) {
    const y = 0.115 + n * 0.013
    f.panel(
      cream,
      [
        at(-0.0038, y, 0.013),
        at(0.0038, y + 0.002, 0.013),
        at(0.0038, y + 0.007, 0.013),
        at(-0.0038, y + 0.005, 0.013),
      ],
      0.33
    )
  }
  const [x, y, z] = at(0, 0.622, 0.016)
  f.box(brass, x, y, z, 0.017, 0.024, 0.01, 0.5)
  f.box(0x78532b, x, y - 0.007, z + 0.007, 0.008, 0.021, 0.005, 0.48)
  f.path(
    cream,
    [
      [0, y, z + 0.01],
      [0.018, y - 0.036, z + 0.022],
      [0.007, y - 0.047, z + 0.024],
      [0, y, z + 0.011],
    ],
    0.003
  )
  f.box(ink, 0.014, y - 0.049, z + 0.024, 0.017, 0.028, 0.009, 0.12)
  f.box(rust, 0.014, y - 0.055, z + 0.03, 0.016, 0.005, 0.002, 0.22)
  for (const s of [-1, 1]) {
    const welt = (x: number, v: number, d: number) =>
      front(s * (0.087 + 0.089 * v + x), 0.203 + 0.121 * v - 0.62 * x, d)
    f.patch(0x912d20, 3, 7, (i, j) => welt((i - 1.5) * 0.008, j / 7, i === 1 || i === 2 ? 0.016 : 0.004), 0.2)
    f.patch(0x6a2d24, 1, 7, (i, j) => welt((i - 0.5) * 0.005, j / 7, 0.017), 0.12)
    f.path(
      0xe56d42,
      Array.from({ length: 8 }, (_, j) => welt(0.008, j / 7, 0.015)),
      0.0022
    )
    f.rod(ink, welt(0, 0.965, 0.018), welt(0.004, 0.757, 0.021), 0.0044, 6, 0.1)
    f.ball(brass, ...welt(0.001, 0.94, 0.021), 0.006, 0.007, 0.004, 6, 0.46)
  }
  // Slim breast pocket beneath the harness.
  f.patch(
    ink,
    8,
    2,
    (i, j) => front(0.035 + 0.011 * i, 0.543 + 0.01 * j + 0.002 * i, j === 1 ? 0.012 : 0.006),
    0.11
  )
  f.path(
    0x48828a,
    Array.from({ length: 9 }, (_, i) => front(0.035 + 0.011 * i, 0.558 + 0.002 * i, 0.012)),
    0.0024
  )
  f.rod(brass, front(0.044, 0.554, 0.013), front(0.042, 0.539, 0.019), 0.0046, 6, 0.46)
}

export function anorak(f: Forms) {
  chest(f)
  collar(f)
  zipper(f)
}

/** The upper and lower halves meet on the same elbow loop. */
export function sleeve(f: Forms, side: number) {
  const seam = 0.132 - side * 0.035
  const rows: Band[] = [
    [-0.109, 0.028, 0.039, 0, 0.8],
    [-0.086, 0.053, 0.066, -0.002, 0.96],
    [-0.054, 0.073, 0.092, -0.005],
    [-0.008, 0.09, 0.107, -0.008],
    [0.039, 0.092, 0.109, -0.008],
    [0.073, 0.089, 0.1, -0.005, 0.96],
    [seam, 0.081, 0.09, -0.003],
    [seam + 0.009, 0.081, 0.09, -0.003],
    [seam + 0.032, 0.079, 0.086, -0.002],
    [seam + 0.039, 0.078, 0.084, -0.002],
    [0.215, 0.075, 0.081, 0.001, 0.89],
    [0.24, 0.066, 0.071, 0.002, 0.79],
    [0.265, 0.072, 0.076, 0.002, 1.06],
    [0.286, 0.073, 0.076, 0.005, 0.91],
    [0.308, 0.067, 0.067, 0.004, 0.8],
    [0.332, 0.073, 0.072, 0.002, 1.04],
    [0.354, 0.072, 0.071, 0.002],
    [0.374, 0.065, 0.067, 0, 0.8],
    [0.389, 0.071, 0.069, 0.004],
    [0.413, 0.068, 0.07, 0.002],
    [0.428, 0.063, 0.064, 0, 0.84],
    [0.44, 0.066, 0.068, 0.003],
    [0.46, 0.054, 0.054, 0, 0.88],
    [0.477, 0.046, 0.046, 0, 0.7],
  ]
  function panel(a: number, n: number, lift = 0): P {
    const [y, w, d, z] = rows[n]
    const fold = 1 + 0.026 * Math.sin(a * 5 + 12 * y) + 0.018 * Math.cos(a * 3 + 27 * y)
    const bias = smoothstep(y, 0.07, seam) * (1 - smoothstep(y, seam + 0.039, 0.215))
    return [(w + lift) * Math.sin(a) * fold, y + 0.019 * bias * Math.cos(a), z! + (d + lift) * Math.cos(a) * fold]
  }
  function piece(c: number, from: number, to: number) {
    f.patch(
      c,
      22,
      to - from,
      (i, n) => panel((tau * i) / 22, from + n),
      shine,
      (i, n) => (rows[from + n][4] ?? 1) * (1 + 0.046 * Math.sin(i + 3 * n))
    )
  }
  piece(petrol, 0, 6)
  piece(cream, 6, 7)
  piece(gold, 7, 8)
  piece(ink, 8, 9)
  piece(rust, 9, rows.length - 1)
  // A felled seam follows the taped line on the close first-person sleeve.
  for (const [color, start, end] of [
    [0x123947, 1, 6],
    [0x9e3422, 9, rows.length - 1],
  ]) {
    f.patch(
      color,
      3,
      end - start,
      (i, j) => panel(side * (-1.45 - 0.026 * i), j + start, i < 1 || i > 2 ? 0.001 : 0.003),
      0.133,
      (i) => [0.94, 0.76, 1.56, 1.07][i]
    )
  }
}

export function knit(f: Forms, wrist: number) {
  f.loft(
    cuff,
    0,
    [
      [wrist - 0.069, 0.05, 0.05, 0, 0.64],
      [wrist - 0.058, 0.061, 0.061],
      [wrist - 0.032, 0.058, 0.056],
      [wrist + 0.001, 0.053, 0.05],
      [wrist + 0.009, 0.047, 0.044, 0, 0.69],
    ],
    18,
    0.95,
    -1
  )
  f.loft(
    gold,
    0,
    [
      [wrist - 0.044, 0.061, 0.061],
      [wrist - 0.036, 0.0605, 0.059],
    ],
    18,
    0.95,
    -1
  )
  f.loft(
    cream,
    0,
    [
      [wrist - 0.035, 0.06, 0.058],
      [wrist - 0.031, 0.059, 0.058],
    ],
    18,
    0.95,
    -1
  )
}
