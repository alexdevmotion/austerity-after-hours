import { Euler, MathUtils, Matrix4, Quaternion } from 'three'
import { cream, ink, skin, tan, type Pattern } from './cut.ts'
import type { Band, P } from '../forms.ts'

const { smoothstep, lerp } = MathUtils
const sole = new Matrix4().makeRotationFromQuaternion(
  new Quaternion().setFromEuler(new Euler(-1.147, 0, Math.PI, 'YXZ')).invert()
)

/** Shape arms around the same poles used for the guard and contacts.
 * Overlap the elbows rather than stretching one surface across the fold. */
export function arms(p: Pattern, side: string, cuff: 'wrap' | 'short' | 'bare' = 'wrap') {
  const { f, colour: c } = p
  const arm = side + 'Arm',
    elbow = side + 'ForeArm',
    hand = side + 'Hand'
  const upper = p.at(arm, elbow).y,
    lower = p.at(elbow, hand).y
  const a = c.arm
  p.bend(arm, elbow, upper, 0.054 * a)
  const sections: Band[] = [
    [-0.082 * a, 0.021 * a, 0.018 * a, 0.001, 0.79],
    [-0.068 * a, 0.05 * a, 0.053 * a, 0, 0.92],
    [-0.041 * a, 0.072 * a, 0.069 * a, 0, 0.995],
    [-0.006, 0.082 * a, 0.08 * a, 0, 1.04],
    [0.039 * a, 0.08 * a, 0.078 * a, 0],
    [upper * 0.337, 0.069 * a, 0.072 * a, 0.001, 0.95],
    [upper * 0.51, 0.064 * a, 0.072 * a, 0.006],
    [upper * 0.63, 0.061 * a, 0.071 * a, 0.009],
    [upper * 0.74, 0.055 * a, 0.064 * a, 0.006, 0.93],
    [upper * 0.86, 0.047 * a, 0.053 * a, 0, 0.86],
    [upper - 0.018, 0.049 * a, 0.053 * a, -0.003, 0.94],
    [upper, 0.05 * a, 0.062 * a, -0.005, 0.97],
    [upper + 0.026, 0.048 * a, 0.052 * a, 0.002, 0.97],
    [upper + lower * 0.21, 0.054 * a, 0.057 * a, 0.008],
    [upper + lower * 0.36, 0.052 * a, 0.053 * a, 0.007],
    [upper + lower * 0.52, 0.047 * a, 0.047 * a, 0.004],
    [upper + lower * 0.744, 0.039 * a, 0.038 * a, 0.002, 0.96],
    [upper + lower * 0.956, 0.033 * a, 0.035 * a, 0, 0.81],
    [upper + lower + 0.02, 0.034 * a, 0.034 * a, 0, 0.75],
  ]
  if (cuff !== 'wrap') {
    if (cuff === 'bare') {
      // Round the deltoid into the sloped shoulder seam. A standing
      // player needs less padding here than a boxer with raised arms.
      for (let i = 0; i < 5; i++) {
        sections[i][0] *= 0.727
        sections[i][1] *= 0.921
        sections[i][2] *= 0.949
      }
    }
    sections[17] = [upper + lower * 0.927, 0.031 * a, 0.031 * a, 0, 0.963]
    sections[18] = [upper + lower + 0.002, 0.027 * a, 0.029 * a, 0, 0.93]
    sections.push([upper + lower + 0.017, 0.023 * a, 0.027 * a, 0, 0.914, side === 'Left' ? 0.004 : -0.004])
  }
  f.loft(c.complexion, 0, cuff === 'short' ? sections.slice(5) : sections, 16, 0.955, skin)
  if (cuff !== 'wrap') {
    p.use(hand)
    f.ball(c.complexion, 0, 0.002, 0, 0.029 * a, 0.023 * a, 0.031 * a, 12, skin)
    return
  }
  p.use(elbow)
  // Cotton hand wraps show behind the moving glove cuff.
  f.loft(
    cream,
    0,
    [
      [lower - 0.081, 0.04 * a, 0.041 * a, 0, 0.74],
      [lower - 0.075, 0.042 * a, 0.044 * a, 0, 0.94],
      [lower - 0.063, 0.04 * a, 0.043 * a],
      [lower - 0.012, 0.038 * a, 0.038 * a],
    ],
    14,
    0.922
  )
}

export function legs(p: Pattern, side: string, trainers = false) {
  const { f, colour: c } = p
  const up = side + 'UpLeg',
    leg = side + 'Leg',
    foot = side + 'Foot',
    a = c.leg
  const outside = side === 'Left' ? -1 : 1
  const upper = p.at(up, leg).y,
    lower = p.at(leg, foot).y
  const length = upper * c.hem
  p.bend(up, leg, upper, 0.083 * a)
  const calf: Band[] = [
    [length - 0.063, 0.091 * a, 0.102 * a, 0, 0.68],
    [length - 0.037, 0.094 * a, 0.099 * a, 0, 0.72],
    [length + 0.019, 0.088 * a, 0.092 * a, 0.006, 0.88],
    [upper * 0.721, 0.078 * a, 0.085 * a, 0.007],
    [upper * 0.841, 0.066 * a, 0.073 * a, 0.009],
    [upper * 0.938, 0.056 * a, 0.065 * a, 0.005, 0.96],
    [upper, 0.054 * a, 0.065 * a, 0.007, 0.94],
    [upper + 0.027 * a, 0.052 * a, 0.059 * a, 0.004, 0.96],
    [upper + lower * 0.19, 0.053 * a, 0.056 * a, -0.003],
    [upper + lower * 0.32, 0.057 * a, 0.065 * a, -0.011],
    [upper + lower * 0.426, 0.059 * a, 0.069 * a, -0.015, 0.97],
    [upper + lower * 0.56, 0.051 * a, 0.058 * a, -0.015, 0.95],
    [upper + lower * 0.713, 0.044 * a, 0.046 * a, -0.008, trainers ? 0.927 : 0.82],
    [upper + lower * 0.91, 0.035 * a, 0.038 * a, trainers ? -0.003 : 0, trainers ? 0.964 : 0.87],
  ]
  if (trainers)
    calf.push(
      [upper + lower * 0.961, 0.034 * a, 0.037 * a, -0.003, 0.94],
      [upper + lower + 0.014, 0.034 * a, 0.038 * a, -0.002, 0.918]
    )
  f.loft(c.complexion, 0, calf, 16, 0.98, skin)
  if (trainers) return

  // Slightly flared trunks, a French seam down each outside leg and
  // contrasting binding at the two independent hems.
  p.use(up, 'Hips', (v) => 0.62 * (1 - smoothstep(v.y, -0.038, 0.106)))
  const w = 0.109 * a,
    d = 0.119 * a
  const folds: Band[] = [
    [-0.019, w * 0.736, d * 0.81, 0, 0.7],
    [0.014, w * 0.957, d * 1.02, 0.002, 0.86],
    [0.054, w, d * 1.053, 0.005],
    [length * 0.57, w * 0.948, d * 0.994, 0.008, 0.94],
    [length - 0.056, w * 0.976, d * 0.946, 0.009, 1.05],
    [length - 0.038, w, d * 0.997, 0.009, 0.939],
    [length - 0.014, w * 1.041, d * 1.003, 0.009],
    [length, w * 1.018, d * 0.98, 0.009, 0.76],
  ]
  f.loft(c.shorts, 0, folds, 18, 0.862, 0.143)
  const seam = (i: number, z: number): P => {
    const [y, rx, , pivot] = folds[i]
    return [outside * (rx + (Math.abs(z) < 0.008 ? 0.0036 : 0.002)), y, z + (pivot ?? 0)]
  }
  for (let i = 1; i < folds.length - 1; i++) {
    f.panel(c.trim, [seam(i, -0.021), seam(i, 0.021), seam(i + 1, 0.021), seam(i + 1, -0.021)], 0.078)
    f.panel(c.accent, [seam(i, -0.007), seam(i, 0.007), seam(i + 1, 0.007), seam(i + 1, -0.007)], 0.104)
  }
  legTrim(p, length, w, d)

  p.use(leg)
  const cuff = lower * 0.51
  const sock = (offset: number, w: number): Band => [cuff + offset, w * a, (w + 0.006) * a, -0.012]
  f.loft(
    cream,
    0,
    [
      sock(0, 0.056),
      sock(0.004, 0.061),
      sock(0.013, 0.062),
      sock(0.047, 0.058),
      sock(0.065, 0.056),
      [lower * 0.799, 0.043 * a, 0.043 * a, -0.004, 0.89],
      [lower * 0.946, 0.036 * a, 0.034 * a, 0, 0.71],
    ],
    16,
    0.96
  )
  for (const z of [0.012, 0.029])
    f.loft(
      z === 0.012 ? c.vest : c.accent,
      0,
      [sock(z, z === 0.012 ? 0.063 : 0.062), sock(z + 0.009, z === 0.012 ? 0.063 : 0.061)],
      16,
      0.96
    )
  boot(p, foot)
}

function boot(p: Pattern, foot: string) {
  const { f, colour: c, name } = p
  const a = name === 'Vera' ? 0.916 : name === 'Anton' ? 1.04 : 1
  const laces = name === 'Vera' ? c.shorts : cream
  const accent = name === 'Vera' ? c.vest : c.trim
  p.use(foot, foot.replace('Foot', 'Leg'), (v) => smoothstep(v.y, -0.038, 0.088), sole)
  const leather: Band[] = [
    [-0.094, 0.061 * a, 0.128 * a, 0.058 * a, 0.52],
    [-0.084, 0.064 * a, 0.131 * a, 0.06 * a, 0.78],
    [-0.062, 0.065 * a, 0.129 * a, 0.061 * a],
    [-0.045, 0.061 * a, 0.123 * a, 0.056 * a, 0.94],
    [-0.029, 0.056 * a, 0.096 * a, 0.034 * a, 0.974],
    [-0.011, 0.055 * a, 0.083 * a, 0.02 * a, 0.92],
    [0.019, 0.056 * a, 0.068 * a, 0.006 * a],
    [0.055, 0.052 * a, 0.057 * a, -0.002 * a, 0.97],
    [0.097, 0.055 * a, 0.058 * a, -0.005 * a],
    [0.113, 0.053 * a, 0.057 * a, -0.006 * a, 0.81],
  ]
  f.loft(c.boot, 0, leather, 20, 0.734, 0.216)
  f.loft(
    tan,
    0,
    [
      [-0.104, 0.061 * a, 0.126 * a, 0.058 * a, 0.56],
      [-0.1, 0.066 * a, 0.133 * a, 0.06 * a, 0.79],
      [-0.091, 0.066 * a, 0.134 * a, 0.06 * a],
      [-0.086, 0.064 * a, 0.131 * a, 0.06 * a],
    ],
    20,
    0.722,
    0.06
  )
  f.loft(
    cream,
    0,
    [
      [-0.094, 0.066 * a, 0.134 * a, 0.06 * a],
      [-0.088, 0.066 * a, 0.134 * a, 0.06 * a],
    ],
    20,
    0.722,
    0.061
  )
  f.loft(
    accent,
    0,
    [
      [0.096, 0.056 * a, 0.059 * a, -0.005 * a],
      [0.104, 0.057 * a, 0.06 * a, -0.005 * a],
      [0.111, 0.055 * a, 0.059 * a, -0.006 * a],
    ],
    20,
    0.74,
    0.112
  )
  // Five crosses follow the curve of the instep and up onto the ankle.
  const row: [number, number][] = [
    [-0.03, 0.129],
    [-0.014, 0.107],
    [0.008, 0.085],
    [0.032, 0.068],
    [0.059, 0.056],
    [0.087, 0.054],
  ]
  const lace = (i: number, s: number): P => [s * 0.022 * a, row[i][0], (row[i][1] + 0.002) * a]
  for (let i = 0; i < row.length - 1; i++) {
    for (const s of [-1, 1]) {
      const from = lace(i, s),
        to = lace(i + 1, -s)
      const mid: P = [0, lerp(from[1], to[1], 0.5) + 0.003, lerp(from[2], to[2], 0.5) + 0.008 + s * 0.0018]
      f.path(laces, [from, mid, to], 0.0025)
      f.rod(ink, [from[0], from[1] - 0.001, from[2] - 0.004], from, 0.0044, 6, 0.41)
    }
  }
  for (const s of [-1, 1]) {
    for (const delta of [-0.019, 0.012]) {
      const pt = (i: number, z: number): P => [
        s * (leather[i][1] + 0.001),
        leather[i][0],
        (leather[i][3] ?? 0) + delta + z,
      ]
      for (let i = 2; i < 7; i++)
        f.panel(accent, [pt(i, -0.007), pt(i, 0.007), pt(i + 1, 0.007), pt(i + 1, -0.007)], 0.137)
    }
  }
}

/** Two bindings around the separate leg openings. */
export function legTrim(p: Pattern, length: number, w: number, d: number) {
  const { f, colour: c } = p
  f.loft(
    c.trim,
    0,
    [
      [length - 0.021, w * 1.037, d * 1.008, 0.009, 0.8],
      [length - 0.017, w * 1.062, d * 1.016, 0.009],
      [length - 0.006, w * 1.044, d * 1.011, 0.009],
      [length + 0.001, w * 1.017, d * 0.992, 0.009, 0.86],
    ],
    18,
    0.86,
    0.116
  )
  f.loft(
    c.accent,
    0,
    [
      [length - 0.033, w * 1.03, d * 1.002, 0.009],
      [length - 0.029, w * 1.034, d * 1.004, 0.009],
    ],
    18,
    0.86,
    0.108
  )
}
