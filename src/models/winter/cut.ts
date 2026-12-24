import { MathUtils } from 'three'
import type { Forms, P } from '../forms.ts'
import { binding, crease, graphite, lapel, tweed } from './wool.ts'

const { lerp, smoothstep: smooth } = MathUtils

/** Horizontal measurements in Ilie's bind pose. The last column paints
 * the shadow under the collar, the belt and the turn of the hem. */
const pattern = [
  [-0.231, 0.266, 0.179, -0.039, 0.64],
  [-0.222, 0.268, 0.181, -0.039, 0.94],
  [-0.184, 0.265, 0.182, -0.039, 0.98],
  [-0.122, 0.259, 0.18, -0.039, 1.02],
  [-0.067, 0.255, 0.18, -0.039, 0.99],
  [-0.015, 0.25, 0.183, -0.038, 0.98],
  [0.04, 0.246, 0.187, -0.04, 0.94],
  [0.088, 0.243, 0.188, -0.04, 1],
  [0.125, 0.238, 0.186, -0.04, 0.99],
  [0.169, 0.232, 0.185, -0.04, 0.97],
  [0.21, 0.226, 0.183, -0.036, 0.89],
  [0.241, 0.223, 0.181, -0.036, 0.92],
  [0.262, 0.22, 0.181, -0.036, 0.99],
  [0.292, 0.222, 0.183, -0.039, 0.97],
  [0.344, 0.22, 0.189, -0.039, 0.97],
  [0.398, 0.228, 0.192, -0.04, 1],
  [0.448, 0.234, 0.197, -0.04, 1],
  [0.51, 0.241, 0.193, -0.043, 0.97],
  [0.573, 0.249, 0.18, -0.047, 0.95],
  [0.618, 0.253, 0.164, -0.045, 0.92],
  [0.649, 0.248, 0.149, -0.044, 0.88],
  [0.674, 0.228, 0.13, -0.044, 0.86],
  [0.697, 0.21, 0.113, -0.044, 0.8],
  [0.712, 0.169, 0.088, -0.048, 0.72],
  [0.724, 0.079, 0.066, -0.049, 0.68],
]
export const hem = pattern[0][0]
const power = 0.867

/** Coordinates at the surface of the same sweep used for the shell. */
export function at(x: number, y: number, face = 1, raise = 0.004): P {
  const k = pattern.findIndex((row) => row[0] >= y)
  const j = k < 0 ? pattern.length - 1 : Math.max(1, k)
  const a = pattern[j - 1],
    b = pattern[j]
  const t = (y - a[0]) / (b[0] - a[0])
  const w = lerp(a[1], b[1], t)
  const z = lerp(a[3], b[3], t)
  const d = lerp(a[2], b[2], t)
  return [
    x,
    y,
    z + face * (raise + d * Math.pow(Math.max(0.001, 1 - (Math.abs(x) / w) ** (2 / power)), power / 2)),
  ]
}

const cols = 36,
  rows = 46
/** The front closes above this row, so its edges stay unbound. */
const lap = 18
/** The pattern between its drafted rows, so the cloth can fold there. */
function row(j: number) {
  const t = (j / rows) * (pattern.length - 1)
  const k = Math.min(pattern.length - 2, Math.floor(t))
  return pattern[k].map((v, n) => lerp(v, pattern[k + 1][n], t - k))
}

/** Returns the vertex ranges of the two loose halves. */
export function coatPanels(f: Forms) {
  const loose: [number, number][] = []
  // Separate halves can follow opposite knees. Rounded, turned edges
  // continue round the back into a pair of flaps below the half-belt.
  for (const s of [-1, 1]) {
    const edge = (i: number, j: number): P => {
      const a = (i / cols) * Math.PI,
        b = Math.cos(a)
      const [y, w, d, z] = row(j)
      const open = 1 - smooth(y, hem, 0.087)
      const gap = open * (b > 0 ? 0.041 : 0.003)
      const x = gap + (w - gap) * Math.sin(a) ** power
      const length = y + open * (0.009 * s + 0.014 * b * b + 0.009 * Math.sin(a * 4))
      return [s * x, length, z + Math.sign(b) * d * Math.abs(b) ** power]
    }
    const start = f.length
    f.patch(graphite, cols, rows, edge, tweed, (i, j) => {
      const x = (i / cols - 0.5) * Math.PI
      return row(j)[4] * (0.91 + 0.094 * Math.abs(Math.sin(x)))
    })
    loose.push([start, f.length])
    for (const i of [0, cols]) {
      const dy = (j: number, d: number): P => {
        const [x, y, z] = edge(i, j)
        return [x + s * d * 0.006, y, z + (i === 0 ? -1 : 1) * d * 0.009]
      }
      f.patch(crease, 1, lap, (d, j) => dy(j, d), tweed)
      f.path(
        binding,
        Array.from({ length: lap / 2 + 1 }, (_, j) => edge(i, j * 2)),
        0.0025
      )
    }
    f.patch(
      binding,
      cols,
      1,
      (i, j) => {
        const [x, y, z] = edge(i, 0)
        return [x * (1 - 0.025 * j), y + 0.002 * j, z * (1 - 0.032 * j)]
      },
      tweed
    )
    f.patch(
      lapel,
      cols,
      1,
      (i, j) => {
        const [x, y, z] = edge(i, 1.5)
        return [x * 1.004, y + 0.0014 * j, z * 1.005]
      },
      tweed
    )
  }
  return loose
}

function button(f: Forms, base: P, face: number, r = 0.014) {
  const [x, y, z] = base
  const p = (n: number): P => [x, y, z + face * n]
  f.rod(0x231e1c, p(-0.002), p(0.003), r * 1.1, 14, 0.17)
  f.rod(0x856041, p(0.003), p(0.005), r, 14, 0.29)
  f.rod(0x382a23, p(0.005), p(0.0065), r * 0.78, 12, 0.23)
  for (const s of [-1, 1]) {
    const point = (d: number): P => [x + 0.0034 * s * d, y + 0.0034 * d, z + face * 0.0073]
    f.rod(0xab8962, point(-1), point(1), 0.001, 4)
  }
}

function pocket(f: Forms, s: number) {
  const onPocket = (i: number, j: number, offset = 0) => {
    const t = i / 8
    return at(s * (0.087 + t * 0.093 - 0.009 * j), 0.051 + 0.123 * t + 0.008 * j, 1, 0.005 + offset)
  }
  f.patch(crease, 8, 2, (i, j) => onPocket(i, j - 1), tweed)
  f.patch(
    lapel,
    8,
    3,
    (i, j) => onPocket(i, j, 0.004),
    tweed,
    (_, j) => [0.6, 0.93, 1, 0.66][j]
  )
  f.path(
    0x64717b,
    Array.from({ length: 9 }, (_, i) => onPocket(i, 2.4, 0.0048)),
    0.00091
  )
  for (const i of [0, 8]) f.rod(binding, onPocket(i, -0.8, 0.005), onPocket(i, 3, 0.005), 0.0025)
}

function collar(f: Forms, s: number) {
  // Shape the revers as a folded piece, with the lip standing clear of
  // the chest. Sample the curve below at each row to prevent a floating tip.
  const roll = [
    [0.387, 0.005, 0.006, 0.004],
    [0.408, 0.009, 0.056, 0.008],
    [0.486, 0.032, 0.103, 0.015],
    [0.551, 0.056, 0.142, 0.019],
    [0.57, 0.066, 0.155, 0.019],
    [0.582, 0.071, 0.112, 0.018],
    [0.6, 0.076, 0.156, 0.021],
    [0.628, 0.087, 0.162, 0.024],
    [0.668, 0.093, 0.143, 0.018],
    [0.698, 0.086, 0.117, 0.012],
  ]
  const cut = (i: number, j: number, h = 0): P => {
    const [y, inside, outside, fold] = roll[j]
    const t = i / 4
    return at(s * lerp(inside, outside, t), y, 1, 0.006 + fold * (1 - t * t) + h)
  }
  f.patch(lapel, 4, roll.length - 1, cut, tweed, (i, j) => (1.07 - 0.044 * i) * (j === 5 ? 0.77 : 1))
  f.patch(crease, 1, roll.length - 1, (i, j) => cut(4, j, -0.013 * i))
  f.patch(binding, 1, roll.length - 1, (i, j) => cut(0, j, -0.019 * i))
  f.path(
    0x647179,
    roll.map((_, j) => cut(3.76, j, 0.001)),
    0.0013,
    tweed
  )
  f.path(
    binding,
    roll.map((_, j) => cut(4, j)),
    0.002,
    tweed
  )
  const side = (i: number, j: number): P => {
    const a = (i / 21) * (Math.PI / 2 + 0.68) - 0.68
    const radius = 0.139 + (0.013 * j) / 3
    return [
      s * radius * Math.cos(a),
      0.629 + (0.077 * j) / 3 + 0.042 * Math.sin(a),
      -0.033 - (0.154 + (0.011 * j) / 3) * Math.sin(a),
    ]
  }
  f.patch(binding, 21, 3, side, tweed, (_, j) => 0.76 + 0.088 * j)
  f.patch(
    0x46525b,
    21,
    1,
    (i, j) => {
      const [x, y, z] = side(i, 3)
      return [x * (1 - 0.043 * j), y + 0.001 * j, z * (1 - 0.043 * j)]
    },
    tweed
  )
}

export function details(f: Forms) {
  for (const s of [-1, 1]) {
    pocket(f, s)
    collar(f, s)
    // Two seams below the shoulder yoke roll into the half-belt.
    const back = Array.from({ length: 9 }, (_, i) =>
      at(s * (0.148 - 0.012 * Math.sin((i * Math.PI) / 8)), 0.229 + 0.042 * i, -1, 0.002)
    )
    f.path(binding, back, 0.002)
    for (let i = 0; i < 3; i++) button(f, at(s * (0.065 + i * 0.009), 0.136 + i * 0.142, 1, 0.005), 1)
  }
  const placket = (i: number, j: number) => at(0.075 - 0.004 * i, 0.079 + 0.029 * j, 1, 0.004)
  f.patch(crease, 2, 12, placket)
  f.path(
    lapel,
    Array.from({ length: 13 }, (_, j) => placket(0, j)),
    0.0022
  )

  const yoke = (i: number, j: number): P => {
    const x = (i - 12) * 0.016
    return at(x, 0.548 + (0.046 * j) / 3 + 0.032 * (x / 0.2) ** 2, -1, 0.005)
  }
  f.patch(graphite, 24, 3, yoke, tweed, (_, j) => [0.66, 1.04, 1, 0.98][j])
  f.path(
    binding,
    Array.from({ length: 25 }, (_, i) => yoke(i, 0)),
    0.0031,
    tweed
  )
  f.path(
    lapel,
    Array.from({ length: 25 }, (_, i) => yoke(i, 0.35)),
    0.00115,
    tweed
  )
  const seam = (x: number) => Array.from({ length: 12 }, (_, i) => at(x, 0.185 + 0.033 * i, -1, 0.002))
  f.path(binding, seam(0), 0.0024)
  f.path(lapel, seam(0.0035), 0.0014)
  const belt = (i: number, j: number, h = 0): P => {
    const x = (i - 12) * 0.0145
    const y = 0.224 + 0.016 * (x / 0.174) ** 2 + (0.014 + (i === 0 || i === 24 ? -0.004 : 0)) * (j - 2)
    return at(x, y, -1, 0.008 + h)
  }
  f.patch(crease, 24, 1, (i, j) => belt(i, -0.42 + 0.5 * j, -0.004))
  f.patch(0x48555c, 24, 4, belt, tweed, (_, j) => [0.74, 0.9, 1, 1.08, 0.87][j])
  for (const seam of [0.33, 3.53]) f.patch(0x59676c, 24, 1, (i, j) => belt(i, seam + 0.17 * j, 0.001))
  for (const i of [2.4, 21.6]) button(f, belt(i, 2, 0.002), -1)
}
