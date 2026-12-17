import { MathUtils } from 'three'
import type { P } from '../forms.ts'
import { cream, skin, stitch, type Pattern } from './cut.ts'

const { smoothstep, lerp, clamp } = MathUtils
const tau = 2 * Math.PI

/** The top is one fitted surface from the elastic to the shoulder
 * seam. Cut both sides from the same arc, with a deeper scoop in front. */
export function singlet(p: Pattern) {
  const { f, colour: c, name } = p
  const { vest, accent, trim, width, body, complexion } = c
  const vera = name === 'Vera',
    large = name === 'Anton',
    ilie = name === 'Ilie'
  const h = p.at('Spine2', 'Neck').y
  const hips = p.at('Spine2', 'Hips')
  const hem = hips.y + 0.068
  const arm = p.at('Spine2', 'LeftArm')
  const waist = (large ? 0.176 : 0.155) * width
  const depth = body * (large ? 0.143 : 0.127)
  const chest = arm.x + 0.009 * width
  const centre = (y: number) => lerp(hips.z, 0.023, smoothstep(y, hips.y, 0.067))
  const radius = (y: number) => lerp(waist, chest, smoothstep(y, -0.089, h * 0.589))
  const girth = (y: number) => lerp(depth, (vera ? 0.153 : 0.139) * body, smoothstep(y, -0.041, h * 0.33))
  const shoulder = (x: number) => h * (0.974 - 0.19 * smoothstep(Math.abs(x), 0.19, 0.989))
  const opening = (x: number, front: boolean) => {
    const a = Math.abs(x)
    const neck = front ? (vera ? 0.565 : ilie ? 0.508 : 0.534) : 0.68
    return lerp(lerp(neck * h, shoulder(x), smoothstep(a, 0.21, 0.53)), h * 0.354, smoothstep(a, 0.759, 0.97))
  }
  const point = (angle: number, y: number, trim = 0): P => {
    const x = Math.sin(angle)
    const z = Math.cos(angle)
    const high = smoothstep(y, 0.53 * h, shoulder(x))
    const fold = smoothstep(y, hem, hem + 0.064) * (1 - smoothstep(y, hem + 0.069, 0.052))
    const crease = fold * (0.0028 * Math.sin(16 * angle + 19 * y) + 0.0023 * Math.sin(21 * angle - 12 * y))
    const brim = Math.sqrt(Math.max(0, 1 - high ** 1.85))
    const depth = girth(y) * brim + 0.004 * Number(!vera && z > 0) * Math.sin(2 * Math.PI * x) ** 2 * high
    return [x * (radius(y) + crease + trim), y, centre(y) - 0.013 * high + z * (depth + trim + crease)]
  }
  const depthAt = (dir: number, raise: number) => (x: number, y: number) => {
    const a = Math.asin(clamp(x / radius(y), -0.989, 0.989))
    return point(dir > 0 ? a : Math.PI - a, y)[2] + dir * raise
  }
  const blend = (v: { y: number }) => 1 - smoothstep(v.y, hips.y, 0.019)
  // Place rows at fixed heights below the arms to keep the club lettering
  // on an even face. Taper the top rows to the two shoulder straps.
  p.use('Spine2', 'Hips', blend)
  p.sheet(vest, 48, 8, (u, v) => point(u * tau, lerp(hem, h * 0.34, v)), 0.136)
  const edge = (a: number) => opening(Math.sin(a), Math.cos(a) > 0)
  p.sheet(vest, 48, 6, (u, v) => point(u * tau, lerp(h * 0.34, edge(u * tau), v)), 0.136)
  p.sheet(complexion, 48, 5, (u, v) => point(u * tau, lerp(edge(u * tau), shoulder(Math.sin(u * tau)), v)), skin)
  p.use('Spine2', 'Hips', blend)
  const border = (a: number) => point(a, edge(a), 0.0008)
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * tau,
      b = ((i + 1) / 48) * tau
    const strap = Math.abs(Math.sin(0.5 * (a + b)))
    if (strap > 0.568 && strap < 0.708) continue
    f.rod(trim, border(a), border(b), 0.0057 * width, 6, 0.1)
    if (strap > 0.408 && strap < 0.904)
      f.ball(trim, ...border(b), 0.006 * width, 0.006 * width, 0.006 * width, 6, 0.1)
  }

  // Sew contrasting bands directly over the drafted curve. The back is
  // read from the opposite direction when the actor turns.
  const front = depthAt(1, 0.004),
    back = depthAt(-1, 0.004)
  const band = (colour: number, dir: number, lo: number, hi: number, slope: number, chevron = 0) => {
    const z = dir > 0 ? front : back
    const seam = (u: number, y: number): P => {
      const x = u * 0.145 * width
      y += slope * u + Math.abs(u) * chevron
      return [x, y, z(x, y)]
    }
    for (let i = -9; i < 9; i++) {
      const a = i / 9,
        b = (i + 1) / 9
      f.panel(colour, [seam(a, lo), seam(b, lo), seam(b, hi), seam(a, hi)], 0.126)
    }
  }
  if (ilie) {
    band(trim, 1, 0.005, 0.033, 0.044)
    band(accent, 1, -0.011, 0.001, 0.044)
  } else if (vera) {
    band(trim, 1, -0.013, 0.018, 0, 0.057)
    band(accent, 1, -0.031, -0.017, 0, 0.057)
  } else if (large) {
    for (let i = 0; i < 3; i++) band(i === 1 ? accent : trim, 1, -0.023 + 0.019 * i, -0.008 + 0.019 * i, 0)
  } else {
    band(trim, 1, -0.003, 0.011, 0)
    band(trim, 1, 0.021, 0.039, 0)
  }
  stitch(f, c.club, trim, 0.17 * width, vera ? 0.091 : 0.105, front)
  stitch(f, c.club, trim, 0.176 * width, vera ? 0.132 : 0.159, back, true)
  stitch(f, String(c.number), cream, 0.148 * width, 0.02, back, true)
  for (const s of [-1, 1]) {
    const side = (y: number, x: number): P => point(s * (Math.PI * 0.5 + x), y, 0.0014)
    for (let i = 0; i < 6; i++) {
      const a = lerp(hem, h * 0.34, i / 6),
        b = lerp(hem, h * 0.34, (i + 1) / 6)
      f.panel(trim, [side(a, -0.087), side(a, 0.087), side(b, 0.087), side(b, -0.087)], 0.156)
      f.rod(accent, side(a, -0.141), side(b, -0.141), 0.0032, 5)
    }
  }

  // Neck overlaps the skinned jaw. The shape widens into the trapezius
  // below the head so it remains closed when a glove meets the cheek.
  p.use('Neck', 'Spine2', (v) => 1 - smoothstep(v.y, -0.072, 0.021))
  const r = vera ? 0.051 : large ? 0.062 : 0.057
  f.loft(
    complexion,
    0,
    [
      [-0.104, r + 0.009, r + 0.017, 0.032, 0.9],
      [-0.066, r + 0.018, r + 0.012, 0.027, 0.95],
      [-0.034, r + 0.013, r + 0.007, 0.016, 0.95],
      [-0.004, r + 0.001, r + 0.002, 0.011, 0.94],
      [0.037, r - 0.003, r - 0.004, 0.01, 0.88],
      [0.075, r - 0.009, r - 0.008, 0.005, 0.72],
    ],
    24,
    1,
    skin
  )

  // High waist elastic, narrow ribbing, folded shorts and a cotton tie.
  p.use('Spine2', 'Hips', blend)
  const y = hem + 0.042,
    w = waist + 0.011,
    d = depth + 0.01
  const down = hips.y - (vera ? 0.087 : 0.105)
  const rise = (large ? 0.222 : 0.211) * width
  f.loft(
    c.shorts,
    0,
    [
      [down, 0.105 * width, 0.068, hips.z, 0.58],
      [down + 0.016, rise * 0.785, 0.109 * body, hips.z, 0.78],
      [hips.y - 0.039, rise, 0.139 * body, hips.z, 0.9],
      [hips.y + 0.014, rise * 0.955, 0.145 * body, hips.z],
      [y - 0.074, w + 0.004, d + 0.003, centre(y - 0.074), 0.88],
      [y - 0.064, w - 0.008, d - 0.007, centre(y - 0.064)],
      [y - 0.052, w - 0.021, d - 0.021, centre(y - 0.052)],
    ],
    28,
    0.901,
    0.151
  )
  f.loft(
    trim,
    0,
    [
      [y - 0.069, w + 0.004, d + 0.007, centre(y - 0.069), 0.62],
      [y - 0.063, w + 0.004, d + 0.006, centre(y - 0.063), 0.89],
      [y - 0.043, w + 0.005, d + 0.005, centre(y - 0.043)],
      [y - 0.022, w + 0.003, d + 0.003, centre(y - 0.022), 0.93],
      [y - 0.006, w + 0.004, d + 0.006, centre(y - 0.006)],
      [y, w, d + 0.002, centre(y), 0.83],
    ],
    36,
    0.952,
    0.082
  )
  for (const offset of [-0.055, -0.014]) {
    const h = y + offset
    f.loft(
      accent,
      0,
      [
        [h - 0.003, w + 0.007, d + 0.008, centre(h - 0.003)],
        [h + 0.003, w + 0.007, d + 0.008, centre(h + 0.003)],
      ],
      36,
      0.95,
      0.072
    )
  }
  const knot = y - 0.032,
    z = centre(knot) + d + 0.011
  for (const s of [-1, 1]) {
    f.path(
      cream,
      [
        [0, knot, z],
        [0.022 * s, knot + 0.011, z + 0.007],
        [0.031 * s, knot + 0.004, z + 0.008],
        [0.013 * s, knot - 0.006, z + 0.008],
        [0, knot, z],
      ],
      0.0033
    )
    f.path(
      cream,
      [
        [0, knot, z],
        [0.017 * s, knot - 0.029, z + 0.006],
        [0.012 * s, knot - 0.053 + 0.008 * s, z + 0.002],
      ],
      0.0029
    )
  }
  f.ball(cream, 0, knot, z + 0.004, 0.008, 0.007, 0.007, 7)
}
