import { headband } from '../boxing/index.ts'
import type { Pattern } from '../boxing/cut.ts'
import type { P } from '../forms.ts'
import type { Style } from './style.ts'

/** Costinești's soft canvas caps have a contrast peak, a piped crown
 * and a rising sun embroidered into the front panel. */
function cap(p: Pattern, style: Style) {
  const { f } = p
  const { brim, edge, accent } = style
  const tall = style.crest
  const crown = [
    [0.059, 0.088, 0.111, 0.004, 0.021],
    [0.075, 0.09, 0.116, 0.005, 0.017],
    [0.111, 0.089, 0.115, 0.003, 0.01],
    [0.139, 0.079, 0.102, 0.001, 0.005],
    [0.164, 0.058, 0.078, -0.002, 0.003],
    [0.18, 0.035, 0.041, -0.005, 0],
    [0.185, 0.009, 0.011, -0.008, 0],
  ]
  const at = (a: number, j: number, z = 0.0): P => {
    const [y, w, d, pivot, slope] = crown[j]
    const pinch = 0.002 * Math.sin(a * 6) ** 2
    return [
      (w + z + pinch) * Math.sin(a),
      y + slope * Math.cos(a) - (tall ? 0 : j * 0.0024),
      pivot + (d + z + pinch) * Math.cos(a),
    ]
  }
  const n = tall ? 36 : 24
  f.patch(
    brim,
    n,
    6,
    (i, j) => at((i * Math.PI * 2) / n, j),
    0.1,
    (_, j) => (j ? 0.997 : 0.693)
  )
  f.patch(
    edge,
    n,
    1,
    (i, j) => {
      const [x, y, z] = at((i * Math.PI * 2) / n, 0, 0.001)
      return [x, y + j * 0.009, z]
    },
    0.084
  )
  f.ball(edge, 0, tall ? 0.184 : 0.17, -0.008, 0.012, 0.007, 0.012, 9, 0.139)
  if (tall) {
    for (let i = 0; i < 6; i++)
      f.patch(0x9ca893, 1, 6, (k, j) => at(((i + 0.5) * Math.PI) / 3 + k * 0.026, j, 0.0009), 0.097)
    f.rod(edge, [0, 0.124, 0.108], [0, 0.124, 0.117], 0.021, 12)
    f.rod(accent, [0, 0.126, 0.117], [0, 0.126, 0.118], 0.015, 12)
    f.box(brim, 0, 0.119, 0.119, 0.037, 0.005, 0.002)
    f.box(brim, 0, 0.113, 0.119, 0.031, 0.003, 0.002)
  }
}

function visor(p: Pattern, style: Style) {
  const { f } = p
  const brim = style.hat === 'cap'
  const color = brim ? style.edge : style.brim
  const binding = brim ? style.accent : style.edge
  const at = (i: number, j: number): P => {
    const x = (i - 10) * 0.1,
      t = j / 4
    return [
      (0.078 + 0.005 * t) * x,
      0.086 - 0.021 * x * x + 0.014 * t - 0.019 * t * t,
      0.093 - 0.051 * x * x + t * (0.078 - 0.025 * x ** 4),
    ]
  }
  f.patch(color, 20, 4, at, 0.104, (_, j) => 0.791 + 0.067 * j)
  f.patch(
    binding,
    20,
    1,
    (i, j) => {
      const [x, y, z] = at(i, 3.8 + j * 0.2)
      return [x, y + 0.001, z]
    },
    0.074
  )
  f.patch(
    binding,
    20,
    1,
    (i, j) => {
      const [x, y, z] = at(i, 4)
      return [x, y - 0.003 * j, z]
    },
    0.074
  )
  if (!brim) {
    f.patch(
      color,
      24,
      2,
      (i, j) => {
        const a = (i * Math.PI) / 12
        return [0.091 * Math.sin(a), 0.045 + 0.023 * Math.cos(a) + 0.016 * j, 0.005 + 0.108 * Math.cos(a)]
      },
      0.069
    )
  }
}

function straw(p: Pattern, style: Style) {
  const { f } = p
  const n = 32
  const ring = (i: number, j: number): P => {
    const a = (2 * Math.PI * i) / n
    const r = 0.092 + 0.0228 * j
    return [
      r * Math.sin(a),
      0.071 + 0.014 * Math.cos(a) + j * (0.0047 * Math.sin(2 * a + 0.71) - 0.0036),
      r * 1.142 * Math.cos(a),
    ]
  }
  f.patch(style.brim, n, 4, ring, -0.818, (_, j) => 0.816 + 0.048 * j)
  f.patch(style.accent, n, 1, (i, j) => ring(i, 3.86 + j * 0.14), 0.089)
  f.loft(
    style.brim,
    0,
    [
      [0.064, 0.097, 0.117, 0, 0.78],
      [0.091, 0.102, 0.123],
      [0.131, 0.099, 0.111],
      [0.168, 0.082, 0.091],
      [0.175, 0.071, 0.082],
      [0.168, 0.047, 0.061, 0, 0.86],
    ],
    22,
    0.97,
    -0.816
  )
  f.loft(
    style.accent,
    0,
    [
      [0.073, 0.1, 0.121],
      [0.085, 0.106, 0.126],
      [0.11, 0.105, 0.122],
    ],
    22,
    0.99,
    0.048
  )
}

function glasses(p: Pattern) {
  const { f } = p
  const edge = 0x613925
  const glass = 0x293d43
  for (const s of [-1, 1]) {
    const pt = (i: number): P => {
      const a = (i * Math.PI) / 6,
        x = Math.sin(a)
      return [s * (0.037 + 0.033 * x), 0.033 + 0.026 * Math.cos(a), 0.105 - 0.013 * x]
    }
    const contour = Array.from({ length: 13 }, (_, i) => pt(i))
    f.panel(glass, contour, 0.468)
    f.path(edge, contour, 0.003, 0.18)
    f.rod(edge, [s * 0.069, 0.042, 0.093], [s * 0.078, 0.033, -0.006], 0.0037, 5, 0.131)
  }
  f.rod(edge, [-0.011, 0.036, 0.115], [0.011, 0.036, 0.115], 0.0034, 6, 0.189)
}

export function head(p: Pattern, style: Style) {
  p.use('Head')
  if (style.cut === 'uniform') {
    for (const s of [-1, 1]) {
      p.f.ball(0xc69b58, s * 0.074, -0.004, -0.003, 0.0068, 0.007, 0.006, 10, 0.51)
      p.f.ball(0xfff0d7, s * 0.076, -0.014, -0.002, 0.0067, 0.009, 0.0068, 10, 0.37)
    }
  }
  if (p.name === 'Doru' || style.hat === 'ribbon') headband(p)
  if (style.hat === 'straw') straw(p, style)
  if (style.hat === 'cap') cap(p, style)
  if (style.hat === 'visor' || style.hat === 'cap') visor(p, style)
  if (style.shades) glasses(p)
}
