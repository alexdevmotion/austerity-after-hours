import type { P } from '../forms.ts'
import { type Coach, type Surface, black, iron, chrome, mix, smooth, tau, trim, tube } from './fabrication.ts'
import type { Markings } from './markings.ts'

const vermilion = 0xe63220,
  ultramarine = 0x164797,
  ochre = 0xffb723
const bands = [
  [ultramarine, 0, 0.585],
  [ochre, 0.585, 0.716],
  [vermilion, 0.716, 1],
]
type Flank = (side: number, z: number, y: number, out?: number) => P

/** Cut the livery at the pressed shut lines. The front roundels belong to
 * the hinged skin, while the little county transfers stay with the shell. */
export function rallyStripe(f: Coach, m: Markings, side: number, z0: number, z1: number, flank: Flank) {
  const panel = (z: number, y: number, dz = 0.006) => flank(side, z, y, dz)
  const offset = f.detailed ? 0.006 : 0.012
  const wing = z0 < -1 || z0 > 0.7
  for (const [c, a, b] of bands)
    f.grid(
      c,
      f.detailed || wing ? 16 : 8,
      3,
      (u, v) => {
        const z = mix(z0 + 0.004, z1 - 0.004, u)
        const rise = smooth((z - 0.081) / 1.099)
        const front = smooth((-z - 0.51) / 0.627)
        const t = Math.max(rise, front)
        const lower = 0.392 + 0.309 * t - 0.038 * smooth((z - 1.5) / 0.55)
        const upper =
          0.632 +
          0.182 * rise +
          0.099 * front +
          0.054 * front * smooth((z + 2.013) / 0.48) -
          0.052 * smooth((z - 1.65) / 0.41)
        return panel(z, mix(lower, upper, mix(a, b, v)), offset)
      },
      0.241
    )
  if (z0 > -1 && z0 < 0) {
    m.print(
      '23',
      (u, v) => panel(-0.407 + side * (0.5 - u) * 0.43, 0.595 + (v - 0.5) * 0.436, offset + 0.007),
      f.detailed ? 14 : 8,
      f.detailed ? 14 : 8
    )
  } else if (z0 > 0 && z0 < 0.7) {
    m.print(
      'A.C.R.',
      (u, v) => panel(0.313 + side * (0.5 - u) * 0.37, 0.746 + (v - 0.5) * 0.098, offset + 0.009),
      8,
      4
    )
    if (f.detailed)
      m.print('ARGEȘ', (u, v) =>
        panel(0.598 + side * (0.5 - u) * 0.235, 0.431 + (v - 0.5) * 0.061, offset + 0.004)
      )
  }
}

function raised(p: P, dy: number): P {
  return [p[0], p[1] + dy, p[2]]
}

/** Mask each bonnet and roof in metres, not fractions of panel width. */
export function rallyLid(f: Coach, m: Markings, skin: Surface, where: 'roof' | 'bonnet' | 'boot') {
  const front = where === 'bonnet'
  const point = (x: number, v: number, h = 0.005) => raised(skin(0.5 + (0.5 * x) / skin(1, v)[0], v), h)
  for (const [color, a, b] of bands)
    f.grid(color, 3, f.detailed ? 16 : 7, (u, v) => point(0.154 + 0.32 * mix(a, b, u), v), 0.253)
  f.grid(ultramarine, 1, f.detailed ? 14 : 7, (u, v) => point(0.108 + 0.023 * u, v), 0.253)
  if (where === 'roof') {
    m.print('23', (u, v) => point(-0.211 + 0.55 * (u - 0.5), 0.5 - (v - 0.5) * 0.49, 0.008), 12, 12)
    return
  }
  if (front) {
    m.print('RALIUL FĂGĂRAȘULUI', (u, v) => point(-0.251 + 0.516 * (0.5 - u), 0.641 - 0.155 * v, 0.009), 8, 4)
    if (f.detailed)
      for (const side of [-1, 1]) {
        const [x, y, z] = point(side * 0.522, 0.827)
        f.rod(iron, [x, y - 0.008, z], [x, y + 0.004, z], 0.029, 13, 0.29)
        f.rod(chrome, [x, y + 0.004, z], [x, y + 0.014, z], 0.008, 8, trim)
        f.rod(chrome, [x - 0.02, y + 0.016, z - 0.011], [x + 0.023, y + 0.016, z + 0.014], 0.0029, 5, trim)
        tube(
          f,
          chrome,
          [
            [x, y + 0.012, z],
            [x - 0.048 * side, y + 0.014, z - 0.013],
            [x - 0.066 * side, y + 0.012, z - 0.074],
            [x - 0.055 * side, y + 0.005, z - 0.132],
            point(x - 0.033 * side, 0.988),
          ],
          0.0019,
          trim,
          4
        )
      }
  } else {
    m.print('ECHIPAJ  •  23', (u, v) => point(-0.224 + 0.455 * (u - 0.5), 0.46 - 0.133 * v, 0.008), 8, 3)
  }
}

export function rallyBanner(f: Coach, m: Markings, screen: Surface) {
  const at = (u: number, v: number, h: number): P => {
    const [x, y, z] = screen(u, v)
    return [x, y + h * 0.68, z - h * 0.74]
  }
  f.grid(ultramarine, 20, 2, (u, v) => at(u, 0.854 + 0.132 * v, 0.006), 0.219)
  f.grid(ochre, 16, 1, (u, v) => at(u, 0.848 + 0.01 * v, 0.007), 0.226)
  m.print('D A C I A    •    A.C.R.', (u, v) => at(0.889 - 0.778 * u, 0.861 + 0.116 * v, 0.01), 16, 2)
}

/** Detachable stay, rubber-backed lamps and rolled steel stone guards. */
export function rallyEquipment(f: Coach, m: Markings) {
  const hi = f.detailed
  const n = hi ? 24 : 12
  for (const s of [-1, 1]) {
    const x = s * 0.175,
      y = 0.615
    f.rod(iron, [x, 0.456, -2.14], [x, 0.566, -2.188], 0.017, 7, 0.35)
    f.box(black, x, 0.47, -2.147, 0.071, 0.013, 0.067, 0.19)
    f.rod(black, [x, y, -2.122], [x, y, -2.198], 0.067, n, 0.18, 0.112)
    f.rod(chrome, [x, y, -2.195], [x, y, -2.219], 0.112, n, 0.62, 0.109)
    f.rod(black, [x, y, -2.217], [x, y, -2.223], 0.103, n, 0.227)
    f.grid(
      0xffc247,
      n,
      hi ? 5 : 2,
      (u, v) => {
        const r = 0.098 * v
        return [x + r * Math.cos(tau * u), y + r * Math.sin(tau * u), -2.222 - 0.014 * (1 - v * v)]
      },
      3,
      (u, v) => 0.765 + 0.212 * Math.sin(u * 48) * v + 0.307 * (1 - v)
    )
    if (hi) {
      for (let i = -5; i <= 5; i++) {
        const a = i * 0.0168,
          h = Math.sqrt(0.095 ** 2 - a * a)
        const arc = (t: number): P => [
          x + a,
          y + t * h,
          -2.223 - 0.014 * (1 - (a * a + t * t * h * h) / 0.098 ** 2),
        ]
        tube(f, 0xffdb82, [arc(-1), arc(-0.5), arc(0), arc(0.5), arc(1)], 0.0017, 3, 4)
      }
      for (const b of [-1, 1]) {
        tube(
          f,
          iron,
          [
            [x - 0.088, y + 0.053 * b, -2.224],
            [x - 0.068, y + 0.045 * b, -2.24],
            [x + 0.068, y + 0.045 * b, -2.24],
            [x + 0.088, y + 0.053 * b, -2.224],
          ],
          0.0033,
          0.41,
          5
        )
      }
      f.rod(iron, [x, y - 0.103, -2.225], [x, y + 0.103, -2.225], 0.0042, 6, 0.47)
      f.rod(chrome, [x, y - 0.105, -2.242], [x, y + 0.105, -2.242], 0.0029, 5, 0.45)
    }
  }
  f.box(iron, 0, 0.199, -1.695, 0.885, 0.035, 0.776, 0.272)
  f.box(0xb7af97, 0, 0.223, -2.095, 0.91, 0.037, 0.119, 0.349)
  if (hi)
    for (const x of [-0.374, -0.239, 0, 0.239, 0.374])
      f.rod(black, [x, 0.226, -2.128], [x, 0.226, -2.161], 0.007, 6, 0.14)
  for (const s of [-1, 1]) {
    const x = s * 0.374,
      z = s * 2.166,
      y = 0.293
    f.rod(iron, [x, y + 0.054, z - s * 0.112], [x, y, z], 0.017, 8, 0.35)
    tube(
      f,
      vermilion,
      Array.from(
        { length: 15 },
        (_, i): P => [x + 0.054 * Math.cos((i * tau) / 14), y + 0.043 * Math.sin((i * tau) / 14), z]
      ),
      0.011,
      0.252,
      hi ? 8 : 4
    )
  }
  m.flat('RALIUL FĂGĂRAȘULUI', [-0.19, 0.727, 2.079], 0.25, 0.069)
  m.flat('A.C.R.', [0.328, 0.729, 2.079], 0.182, 0.056)
  if (hi) {
    f.box(black, 0.515, 0.277, 2.024, 0.155, 0.095, 0.105, 0.15)
    f.bezel(0xb60c12, 0.515, 0.277, 2.076, 0.134, 0.072, 0.012, 0.009, 2)
  }
  f.rod(chrome, [-0.472, 0.224, 2.071], [-0.472, 0.212, 2.231], 0.048, hi ? 20 : 9, 0.48)
  f.rod(black, [-0.472, 0.22, 2.166], [-0.472, 0.212, 2.234], 0.041, hi ? 20 : 9, 0.027)
  if (!hi)
    for (const side of [-1, 1]) {
      f.rod(
        chrome,
        [side * 0.54, 1.264, 0.408 + side * 0.025],
        [-side * 0.56, 0.472, 0.409 + side * 0.025],
        0.022,
        5,
        0.296
      )
      f.rod(black, [side * 0.62, 0.881, -0.777], [side * 0.53, 1.305, -0.397], 0.029, 6, 0.067)
    }
}

/** Shoulder straps run back through the high-back shells to the transverse
 * harness bar. The rear seat gives way to the spare and its steel mounting. */
export function rallyCabin(f: Coach) {
  const seat = 0x213044,
    pad = 0x151a21,
    webbing = 0xc42219
  f.box(0x17181a, 0, 1.367, 0.083, 1.094, 0.019, 0.981, 0.055)
  for (const side of [-1, 1]) {
    const x = side * 0.367
    f.box(black, x, 0.391, -0.111, 0.48, 0.12, 0.476)
    f.loft(
      seat,
      x,
      [
        [0.436, 0.24, 0.239, -0.096],
        [0.48, 0.239, 0.242, -0.102],
        [0.503, 0.201, 0.226, -0.093],
      ],
      14,
      0.064
    )
    f.loft(
      seat,
      x,
      [
        [0.463, 0.225, 0.082, 0.084],
        [0.727, 0.211, 0.074, 0.134],
        [0.912, 0.236, 0.088, 0.161],
        [0.957, 0.188, 0.064, 0.172],
        [1.026, 0.119, 0.047, 0.18],
        [1.147, 0.126, 0.05, 0.208],
        [1.176, 0.085, 0.044, 0.214],
      ],
      16,
      0.069
    )
    for (const q of [-1, 1]) {
      const dx = x + q * 0.193
      f.loft(
        pad,
        dx,
        [
          [0.441, 0.048, 0.213, -0.089],
          [0.541, 0.047, 0.223, -0.089],
          [0.598, 0.025, 0.167, -0.073],
        ],
        10,
        0.061
      )
      f.loft(
        pad,
        dx,
        [
          [0.494, 0.052, 0.095, 0.049],
          [0.764, 0.042, 0.083, 0.093],
          [0.897, 0.052, 0.108, 0.107],
          [0.945, 0.042, 0.071, 0.139],
        ],
        10,
        0.048
      )
      const strap = x + q * 0.077
      f.box(black, strap, 0.923, 0.067, 0.077, 0.037, 0.018, 0.13)
      f.grid(
        webbing,
        2,
        10,
        (a, v) => [
          strap + 0.044 * (a - 0.5) + q * 0.026 * Math.sin(v * Math.PI),
          0.507 + 0.418 * v,
          0.004 + 0.053 * v - 0.041 * Math.sin(Math.PI * v),
        ],
        0.091
      )
      f.box(0xe4dab8, strap, 0.825, 0.015, 0.039, 0.037, 0.006, 0.056)
      f.box(0x1b2850, strap, 0.827, 0.011, 0.036, 0.022, 0.005, 0.044)
      f.grid(webbing, 1, 1, (a, v) => [strap + 0.044 * (a - 0.5), 0.921 - 0.091 * v, 0.069 + 0.418 * v], 0.071)
      f.rod(chrome, [strap, 0.51, -0.015], [strap, 0.534, 0.004], 0.02, 7, trim)
    }
    f.box(pad, side * 0.637, 0.544, 0.48, 0.045, 0.36, 0.723, 0.049)
    // The front stays follow the inside edges of the screen and turn back
    // above the doors, leaving the view into the hairpin open.
    const a: P = [side * 0.606, 0.367, -0.654],
      b: P = [side * 0.62, 0.881, -0.777],
      c: P = [side * 0.53, 1.305, -0.397],
      d: P = [side * 0.526, 1.304, 0.37]
    tube(f, 0xb7bdbe, [a, b, c, d, [side * 0.605, 0.352, 0.404]], 0.0225, 0.27, 9)
    f.rod(pad, b, c, 0.029, 10, 0.065)
    f.rod(pad, c, d, 0.031, 10, 0.052)
    for (const t of [0.09, 0.84])
      f.rod(
        ochre,
        [mix(b[0], c[0], t), mix(b[1], c[1], t), mix(b[2], c[2], t)],
        [mix(b[0], c[0], t + 0.028), mix(b[1], c[1], t + 0.028), mix(b[2], c[2], t + 0.028)],
        0.03,
        9,
        0.097
      )
    f.rod(0xa6a9a7, d, [side * 0.504, 0.636, 1.06], 0.022, 9, 0.251)
    f.rod(
      0xb9bdb9,
      [side * 0.54, 1.264, 0.408 + side * 0.025],
      [-side * 0.56, 0.472, 0.409 + side * 0.025],
      0.022,
      8,
      0.296
    )
    f.box(iron, side * 0.592, 0.352, 0.41, 0.105, 0.032, 0.148, 0.194)
  }
  f.rod(black, [-0.543, 1.298, -0.397], [0.542, 1.298, -0.397], 0.031, 9, 0.072)
  f.rod(0xd0cec2, [-0.528, 1.303, 0.372], [0.528, 1.303, 0.372], 0.022, 9, 0.266)
  f.rod(iron, [-0.552, 0.825, 0.472], [0.552, 0.825, 0.472], 0.023, 8, 0.195)
  f.box(0x22272b, 0, 0.387, 0.689, 1.26, 0.103, 0.531, 0.036)
  f.box(0x282b2d, 0, 0.796, 1.116, 1.32, 0.048, 0.42, 0.054)
  const axle = (c: number, y: number, d: number, r: number, coat: number) =>
    f.rod(c, [-0.165, y, 0.673], [-0.165, y + d, 0.673], r, 28, coat)
  axle(0x19191b, 0.441, 0.168, 0.261, 0.052)
  axle(0xd9d0b9, 0.594, 0.021, 0.162, 0.26)
  axle(iron, 0.613, 0.006, 0.115, 0.22)
  axle(0xc8c6b8, 0.618, 0.024, 0.044, 0.31)
  for (const s of [-1, 1])
    f.grid(
      0x765034,
      1,
      13,
      (u, v) => [
        -0.165 + (u - 0.5) * 0.045 + s * (v - 0.5) * 0.57,
        0.428 + 0.231 * (1 - (v * 2 - 1) ** 6),
        0.489 + v * 0.361,
      ],
      0.079
    )
  f.rod(0xb51d13, [0.308, 0.51, 0.51], [0.308, 0.51, 0.808], 0.071, 13, 0.192)
  for (const z of [0.564, 0.757]) f.rod(chrome, [0.308, 0.51, z], [0.308, 0.51, z + 0.021], 0.073, 13, 0.346)
  f.rod(0xc32813, [0.308, 0.51, 0.808], [0.308, 0.51, 0.842], 0.071, 13, 0.218, 0.019)
  f.box(iron, 0.308, 0.535, 0.849, 0.023, 0.109, 0.032, 0.225)
  f.box(0xb1120c, 0.308, 0.584, 0.799, 0.034, 0.022, 0.125, 0.186)
}
