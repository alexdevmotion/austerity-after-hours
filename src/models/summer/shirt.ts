import { MathUtils as M } from 'three'
import { skin, type Pattern } from '../boxing/cut.ts'
import type { P } from '../forms.ts'
import type { Style } from './style.ts'
import { reception } from './reception.ts'
import { lifeVest } from './waterwear.ts'

const tau = Math.PI * 2
const { lerp, smoothstep: smooth } = M
const cream = 0xffefd3

/** The collar, armholes and coloured yoke are all taken from the same
 * shirt pattern. The painted stripes turn the corners and continue
 * around the back, even on the gathered cloth above the waistband. */
export function shirt(p: Pattern, style: Style) {
  const { f, colour: c } = p
  const { vest, body, complexion, width, shorts } = c
  const { cut, accent, edge, number } = style
  const polo = cut === 'polo',
    game = cut === 'court',
    dress = cut === 'dress',
    beach = cut === 'camp'
  const female = p.name === 'Vera'
  const h = p.at('Spine2', 'Neck').y
  const hip = p.at('Spine2', 'Hips')
  const arm = p.at('Spine2', 'LeftArm')
  const low = hip.y + 0.067
  const belt = hip.y + 0.103
  const waist = width * (female ? 0.154 : 0.168)
  const girth = body * (female ? 0.118 : 0.134)
  const centre = (y: number) => lerp(hip.z, 0.026, smooth(y, hip.y, 0.103))
  const chest = arm.x + width * (game ? 0.004 : 0.011)
  const radius = (y: number) => lerp(waist, chest, smooth(y, hip.y + 0.122, h * 0.443))
  const shoulder = (x: number) =>
    h * (0.995 - 0.108 * smooth(Math.abs(x), 0.173, 0.974) - 0.041 * smooth(Math.abs(x), 0.817, 1))
  const collar = (u: number) => {
    const x = Math.abs(Math.sin(u)),
      front = Math.cos(u) > 0
    const base = front ? (game ? 0.633 : beach ? 0.49 : polo ? 0.6 : 0.683) : 0.817
    const line = lerp(base, shoulder(x) / h, smooth(x, 0.048, game ? 0.504 : 0.409))
    return h * (game || dress ? lerp(line, 0.384, smooth(x, 0.689, 0.982)) : line)
  }
  const point = (u: number, y: number, offset = 0): P => {
    const a = Math.sin(u),
      b = Math.cos(u)
    const high = smooth(y, 0.525 * h, shoulder(a))
    const fold = 1 - smooth(y, low + 0.091, 0.107)
    const ruffle = (0.0037 * Math.cos(u * 17 - y * 35) + 0.0032 * Math.sin(u * 11 + y * 15)) * fold
    const pinch = smooth(y, low + 0.017, low + 0.042) * (1 - smooth(y, low + 0.047, low + 0.074))
    const spread = fold * 0.005
    const r = radius(y) + ruffle + spread + 0.009 * pinch
    const depth =
      lerp(girth, (female ? 0.152 : 0.136) * body, smooth(y, low + 0.089, h * 0.396)) +
      ruffle +
      spread +
      0.01 * pinch
    const brim = Math.sqrt(Math.max(0, 1 - high ** 1.8))
    return [a * (r + offset), y, centre(y) - 0.016 * high + b * (depth * brim + offset)]
  }
  const front = (x: number, y: number, off = 0.003) =>
    point(Math.asin(M.clamp(x / radius(y), -0.993, 0.993)), y, off)[2]
  const back = (x: number, y: number, off = 0.003) =>
    point(Math.PI - Math.asin(M.clamp(x / radius(y), -0.993, 0.993)), y, off)[2]
  const blend = (v: { y: number }) => 1 - smooth(v.y, hip.y, 0.025)
  const finish = dress ? -5 : beach && style.print ? -2 : 0.06
  p.use('Spine2', 'Hips', blend)
  // Keep the side seam under the arm. A shallow fold gives the striped
  // cotton a little weight even when there is no moving light on the court.
  const sides = 32
  const sector = (i: number) => tau * (i / sides - 0.25)
  const panel = (y: number, z: number, n: number, col: number, material: number) => {
    f.patch(
      col,
      sides,
      n,
      (i, j) => point(sector(i), lerp(y, z, j / n)),
      material,
      (_, j) => 0.967 + 0.034 * Math.sin((j / n) * Math.PI)
    )
  }
  const stripe = h * 0.367
  if (polo || style.kit === 'swim') {
    const y0 = low + 0.064
    panel(low, y0, 4, vest, finish)
    let y = y0
    for (const [dy, col] of [
      [0.013, accent],
      [0.024, cream],
      [0.052, edge],
      [0.021, accent],
      [0.025, cream],
      [0.033, edge],
      [0.014, cream],
      [0.011, accent],
    ]) {
      const next = y + (dy * (stripe - y0)) / 0.217
      panel(y, next, Math.ceil(dy / 0.036), col, 0.072)
      y = next
    }
    panel(y, stripe, 3, vest, finish)
  } else panel(low, stripe, 11, vest, finish)
  f.patch(
    vest,
    sides,
    7,
    (i, j) => {
      const a = sector(i)
      return point(a, lerp(stripe, collar(a), j / 7))
    },
    finish
  )
  f.patch(
    complexion,
    sides,
    5,
    (i, j) => {
      const a = sector(i)
      return point(a, lerp(collar(a), shoulder(Math.sin(a)), j / 5))
    },
    skin,
    (_, j) => 0.972 - j * 0.018
  )
  for (let i = 0; i < sides; i++) {
    const a = sector(i),
      b = sector(i + 1)
    if (!(game || dress)) continue
    f.rod(
      game ? edge : dress ? accent : vest,
      point(a, collar(a), 0.001),
      point(b, collar(b), 0.001),
      game ? 0.0058 : 0.0038,
      6,
      0.067
    )
  }
  if (style.kit === 'row') {
    lifeVest(f, point, h, low)
  } else if (game && number) {
    const lines = (dir: number, top: number, thick: number, col: number) => {
      const cap = (u: number, y: number): P => {
        const x = u * 0.137 * width
        const stripe = number === 2 ? 0.042 * Math.abs(u) : 0.031 * u
        return [x, y + stripe, (dir === 1 ? front : back)(x, y + stripe, 0.009)]
      }
      f.patch(col, 14, 1, (i, j) => cap(i / 7 - 1, top - j * thick), 0.127)
    }
    for (const d of [1, -1]) {
      lines(d, -0.026, 0.018, edge)
      lines(d, -0.05, 0.011, accent)
    }
    // A wide, stitched number on the back of a club vest.
    const patches =
      number === 1
        ? [
            [0, 0, 0, 1],
            [-0.244, 0.238, 0, 0],
            [-0.174, 1, 0.174, 1],
          ]
        : [
            [-0.22, 0.129, -0.113, 0],
            [-0.113, 0, 0.135, 0],
            [0.135, 0, 0.234, 0.147],
            [0.234, 0.147, 0.234, 0.306],
            [0.234, 0.306, -0.231, 0.856],
            [-0.231, 0.856, -0.231, 1],
            [-0.231, 1, 0.25, 1],
          ]
    for (const d of [1, -1]) {
      const size = d === 1 ? 0.068 : 0.119
      const pt = (x: number, u: number): P => {
        x = x * size * d + (d === 1 ? -0.056 : 0)
        const y = (d === 1 ? 0.126 : 0.166) - u * size
        return [x, y, (d === 1 ? front : back)(x, y, 0.009)]
      }
      for (const [x0, u0, x1, u1] of patches) f.rod(edge, pt(x0, u0), pt(x1, u1), size * 0.077, 7, 0.108)
    }
  } else if (cut === 'uniform') {
    reception(p, front, back, h)
  } else if (!dress && style.kit !== 'swim') {
    const y = h * (polo ? 0.618 : 0.512)
    const placket = (x: number, t: number): P => [x, t, front(x, t, 0.005)]
    const bottom = polo ? 0.064 : low + 0.062
    f.patch(beach ? edge : vest, 1, 7, (i, j) => placket((i - 0.5) * 0.021, lerp(bottom, y, j / 7)), 0.071)
    for (let i = 0; i < (polo ? 3 : 5); i++) {
      const level = lerp(y - 0.041, bottom + 0.025, i / (polo ? 2 : 4))
      const [x, t, z] = placket(0, level)
      f.rod(cream, [x, t, z - 0.002], [x, t, z + 0.004], 0.0053, 8, 0.296)
    }
    // Two pointed knit collar leaves and their narrow contrasting edge.
    for (const s of [-1, 1]) {
      const leaf = (i: number, j: number): P => {
        const u = i / 5,
          v = j / 5
        const x = s * lerp(lerp(0.008, 0.071, u), lerp(0.078, 0.118, u), v)
        const y0 = lerp(y - 0.012, y - 0.044, u)
        const t = lerp(y0, h * lerp(0.888, 0.732, u), v)
        return [x, t, front(x, t, 0.012 + 0.003 * Math.sin(u * Math.PI))]
      }
      f.patch(polo ? edge : vest, 5, 5, leaf, 0.084, (_, j) => 1 - j * 0.027)
      for (let j = 0; j < 5; j++) {
        f.rod(accent, leaf(j, 0), leaf(j + 1, 0), 0.0027, 5)
        f.rod(accent, leaf(5, j), leaf(5, j + 1), 0.0027, 5)
      }
    }
    if (style.crest) {
      const x = 0.096,
        y = h * 0.218,
        z = front(x, y, 0.007)
      f.rod(edge, [x, y, z - 0.007], [x, y, z + 0.004], 0.026, 16, 0.061)
      f.rod(cream, [x, y, z + 0.001], [x, y, z + 0.006], 0.021, 16, 0.061)
      f.rod(accent, [x, y + 0.004, z + 0.005], [x, y + 0.004, z + 0.007], 0.0125, 12, 0.061)
      f.panel(
        edge,
        [
          [x - 0.019, y - 0.001, z + 0.008],
          [x + 0.019, y - 0.001, z + 0.008],
          [x + 0.015, y - 0.011, z + 0.008],
          [x - 0.015, y - 0.011, z + 0.008],
        ],
        0.086
      )
    }
  }
  p.use('Neck', 'Spine2', (v) => 1 - smooth(v.y, -0.072, 0.022))
  const r = female ? 0.049 : 0.058
  f.loft(
    complexion,
    0,
    [
      [-0.115, r + 0.008, r + 0.018, 0.035, 0.845],
      [-0.072, r + 0.016, r + 0.011, 0.031, 0.913],
      [-0.028, r + 0.013, r + 0.007, 0.017, 0.962],
      [-0.004, r + 0.002, r + 0.004, 0.01, 0.986],
      [0.031, r - 0.002, r - 0.003, 0.01, 0.864],
      [0.078, r - 0.009, r - 0.008, 0.005, 0.68],
    ],
    22,
    1,
    skin
  )
  p.use('Spine2', 'Hips', blend)

  const w = waist + 0.013,
    d = girth + 0.012
  f.loft(
    dress ? accent : shorts,
    0,
    [
      [belt - 0.065, w + 0.005, d + 0.01, centre(belt - 0.065), 0.74],
      [belt - 0.059, w + 0.006, d + 0.01, centre(belt - 0.059)],
      [belt - 0.034, w + 0.005, d + 0.007, centre(belt - 0.034), 0.91],
      [belt - 0.013, w + 0.004, d + 0.006, centre(belt - 0.013)],
      [belt, w, d + 0.003, centre(belt), 0.86],
    ],
    24,
    0.943,
    0.086
  )
  if (game || polo) {
    const y = belt - 0.024,
      z = centre(y) + d + 0.018
    for (const s of [-1, 1]) {
      f.path(
        cream,
        [
          [0, y, z],
          [0.021 * s, y + 0.011, z + 0.008],
          [0.034 * s, y + 0.002, z + 0.01],
          [0.018 * s, y - 0.006, z + 0.008],
          [0, y, z],
        ],
        0.0028
      )
      f.rod(cream, [0, y, z], [0.017 * s, y - 0.036 + s * 0.009, z + 0.004], 0.0023)
    }
  }
}
