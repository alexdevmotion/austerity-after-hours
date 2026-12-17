import type { P } from '../forms.ts'
import { iron, mix, tau, trim, tube, type Coach } from './fabrication.ts'
import type { Markings } from './markings.ts'
import { familyRack } from './prize.ts'

const canvas = 0xffedc4,
  red = 0xd63825,
  marine = 0x12517d,
  brass = 0xd3a452,
  leather = 0x543222
const sample = (n: number, fn: (u: number) => P) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))

/** Roll the windbreak around the ash poles. Two webbing belts loop
 * under the slats, holding the roll inside the raised rails. */
function windbreak(f: Coach) {
  const hi = f.detailed
  const centre = 1.637,
    z = 0.391,
    span = 0.506
  function roll(x: number, v: number, out = 0): P {
    const a = v * tau
    const gather = Math.exp(-(((Math.abs(x) - 0.294) / 0.043) ** 2))
    const edge = (Math.abs(x) / span) ** 10
    const fold = 0.003 * Math.sin(55 * x + 3 * a) + 0.002 * Math.cos(37 * x + a)
    const radius = 0.131 - 0.014 * gather + 0.004 * edge + fold + out
    return [x, centre + radius * Math.cos(a), z + radius * Math.sin(a)]
  }
  for (let i = 0; i < 13; i++) {
    f.grid(
      i % 2 ? canvas : red,
      hi ? 5 : 2,
      hi ? 22 : 10,
      (u, v) => roll(span * ((2 * (i + u)) / 13 - 1), v),
      0.048,
      (u, v) => 0.825 + 0.143 * Math.cos(tau * v) + 0.039 * Math.sin(u * 14 + tau * v)
    )
  }
  for (const s of [-1, 1]) {
    const x = s * span
    f.rod(canvas, [x, centre, z], [x + s * 0.004, centre, z], 0.129, hi ? 28 : 10, 0.059)
    if (hi) {
      tube(
        f,
        red,
        sample(104, (u) => {
          const a = 4.7 * u * tau,
            r = 0.125 - 0.09 * u
          return [s * (span + 0.004), centre + r * Math.cos(a), z + r * Math.sin(a)]
        }),
        0.0058,
        0.046,
        4
      )
      tube(
        f,
        canvas,
        sample(28, (v) => roll(x * 0.99, v, 0.002)),
        0.004,
        0.021,
        5
      )
      for (let i = 0; i < 3; i++) {
        const y = centre + 0.019 * Math.cos((tau * i) / 3),
          a = z + 0.019 * Math.sin((tau * i) / 3)
        f.rod(i === 2 ? 0x84512e : 0xb88245, [x, y, a], [x + s * (0.046 + i * 0.012), y, a], 0.016, 9, 0.116)
      }
    }
    const belt = s * 0.294
    f.grid(0x44342b, 3, hi ? 18 : 8, (u, v) => roll(belt + 0.041 * (u - 0.5), 0.5 * v - 0.25, 0.006), 0.071)
    for (const q of [-1, 1]) {
      f.grid(
        leather,
        1,
        1,
        (u, v) => [belt + 0.041 * (u - 0.5), mix(1.493, centre, v), z + q * (0.115 + 0.01 * v)],
        0.068
      )
    }
    f.box(brass, belt, centre + 0.009, z + 0.126, 0.055, 0.053, 0.011, trim)
    f.box(leather, belt, centre + 0.009, z + 0.132, 0.04, 0.036, 0.006, 0.089)
    if (hi) f.box(brass, belt, centre + 0.009, z + 0.136, 0.044, 0.006, 0.004, trim)
  }
}

/** Leatherette case with a sprung handle, corner protectors and the
 * destination sticker on the lid, readable from the chase camera. */
function casework(f: Coach, marks: Markings) {
  const hi = f.detailed,
    x = -0.188,
    z = -0.083
  f.loft(
    0x933b1e,
    x,
    [
      [1.507, 0.279, 0.215, z, 0.6],
      [1.531, 0.304, 0.239, z, 0.82],
      [1.677, 0.304, 0.239, z],
      [1.705, 0.299, 0.232, z],
      [1.718, 0.282, 0.216, z],
    ],
    hi ? 32 : 12,
    0.15,
    0.126
  )
  f.loft(
    0xd38f4c,
    x,
    [
      [1.634, 0.304, 0.239, z],
      [1.639, 0.308, 0.242, z],
      [1.648, 0.308, 0.242, z],
      [1.652, 0.304, 0.239, z],
    ],
    hi ? 32 : 12,
    0.15,
    0.119
  )
  for (const s of [-1, 1]) {
    const a = x + s * 0.188
    const outline = [
      [-0.234, 1.494],
      [-0.246, 1.563],
      [-0.247, 1.68],
      [-0.235, 1.706],
      [-0.216, 1.722],
      [0.216, 1.722],
      [0.235, 1.706],
      [0.246, 1.68],
      [0.246, 1.549],
      [0.231, 1.494],
    ]
    f.grid(
      leather,
      2,
      outline.length - 1,
      (u, v) => {
        const [d, h] = outline[Math.round(v * (outline.length - 1))]
        return [a + (u - 0.5) * 0.047, h, z + d]
      },
      0.095,
      (u) => (u === 0.5 ? 1.08 : 0.67)
    )
    f.box(brass, a, 1.641, -0.336, 0.057, 0.074, 0.013, 0.447)
    f.box(0x725129, a, 1.646, -0.344, 0.036, 0.048, 0.007, 0.317)
    f.box(brass, a, 1.648, -0.351, 0.03, 0.029, 0.009, trim)
    f.box(brass, x + s * 0.074, 1.623, -0.33, 0.031, 0.039, 0.027, trim)
    if (!hi) continue
    for (const k of [-1, 1]) {
      // Fitted leather guards follow the quarter of the lid's superellipse.
      const border = [
        [1.661, 0.308, 0.243],
        [1.681, 0.307, 0.242],
        [1.708, 0.302, 0.236],
        [1.721, 0.284, 0.218],
        [1.721, 0.257, 0.191],
      ]
      f.grid(
        0x5c2618,
        14,
        border.length - 1,
        (u, v) => {
          const a = 0.047 + (Math.PI / 2 - 0.094) * u
          const [h, w, d] = border[Math.round(v * (border.length - 1))]
          return [x + s * w * Math.cos(a) ** 0.15, h, z + k * d * Math.sin(a) ** 0.15]
        },
        0.159
      )
      for (const [w, d] of [
        [0.227, 0.203],
        [0.263, 0.159],
      ]) {
        const l = x + s * w,
          r = z + k * d
        f.rod(brass, [l, 1.719, r], [l, 1.724, r], 0.0058, 7, 0.419)
      }
    }
  }
  tube(
    f,
    leather,
    [
      [x - 0.075, 1.623, -0.34],
      [x - 0.071, 1.619, -0.371],
      [x - 0.058, 1.614, -0.381],
      [x + 0.058, 1.614, -0.381],
      [x + 0.071, 1.619, -0.371],
      [x + 0.075, 1.623, -0.34],
    ],
    0.011,
    0.097,
    hi ? 8 : 4
  )
  marks.print('COSTINEȘTI', (u, v) => [
    x + (u - 0.5) * 0.249 - (v - 0.5) * 0.016,
    1.72,
    z - (v - 0.5) * 0.067 - 0.054 * (u - 0.5),
  ])
}

function beachBall(f: Coach) {
  const hi = f.detailed,
    x = 0.324,
    y = 1.698,
    z = -0.084,
    r = 0.19
  // The welded panels are tilted on the rack. Keep the seams on the sphere
  // so the valve and caps still touch the vinyl after rotation.
  const air = (u: number, v: number, bump = 0): P => {
    const lat = (v - 0.5) * Math.PI
    const span = (r + bump) * Math.cos(lat)
    const a = span * Math.cos(u * tau),
      b = (r + bump) * Math.sin(lat),
      c = span * Math.sin(u * tau)
    const h = 0.8 * b - 0.6 * c
    return [x + 0.8 * a + 0.6 * h, y + 0.8 * h - 0.6 * a, z + 0.6 * b + 0.8 * c]
  }
  const panels = [marine, canvas, red, 0xffca34, marine, canvas, 0xf05224, 0xffc127]
  for (const [j, pigment] of panels.entries()) {
    f.grid(
      pigment,
      hi ? 6 : 3,
      hi ? 18 : 8,
      (u, v) => air((j + u) / panels.length, v),
      0.199,
      (u, v) => 0.956 - 0.094 * (2 * u - 1) ** 8 + 0.031 * Math.cos(v * Math.PI)
    )
  }
  if (hi)
    for (const s of [0, 1]) {
      f.grid(canvas, 20, 3, (u, v) => air(u, mix(s, 0.5, v * 0.146), 0.001), 0.16)
      f.rod(0xe4c889, air(0, s), air(0, s, 0.006), 0.013, 10, 0.129)
    }

  // Cross two sets of cords at right angles over the curved upper half.
  // The perimeter cord sits below the equator and ties off at the rack.
  const twine = 0x574029,
    cord = 0x896744
  const rad = 0.194,
    fall = 0.061
  const loop = Math.sqrt(rad * rad - fall * fall)
  tube(
    f,
    twine,
    sample(hi ? 32 : 14, (u) => [x + loop * Math.cos(u * tau), y - fall, z + loop * Math.sin(u * tau)]),
    0.0045,
    0.048,
    5
  )
  for (const s of [-1, 1]) {
    for (const t of hi ? [-0.82, -0.48, -0.158, 0.158, 0.48, 0.82] : [-0.58, 0, 0.58]) {
      const a = t * loop,
        arc = Math.sqrt(rad * rad - a * a)
      const limit = Math.acos(-fall / arc)
      tube(
        f,
        s > 0 ? twine : cord,
        sample(hi ? 18 : 10, (u) => {
          const angle = (2 * u - 1) * limit,
            b = arc * Math.sin(angle)
          return [x + (a - s * b) * Math.SQRT1_2, y + arc * Math.cos(angle), z + (s * a + b) * Math.SQRT1_2]
        }),
        hi ? 0.0024 : 0.0039,
        0.035,
        hi ? 5 : 4
      )
    }
    for (const q of [-1, 1]) {
      const start: P = [x + s * loop * Math.SQRT1_2, y - fall, z + q * loop * Math.SQRT1_2]
      const clip: P = [s > 0 ? 0.544 : 0.147, s > 0 ? 1.567 : 1.506, z + q * 0.182]
      f.rod(twine, start, clip, 0.0048, 5)
      if (hi) f.ball(iron, ...clip, 0.014, 0.009, 0.009, 7, 0.28)
    }
  }
}

export function beachRack(f: Coach, marks: Markings) {
  familyRack(f)
  casework(f, marks)
  windbreak(f)
  beachBall(f)
}

/** Painted cork, with a cotton grab line looping from band to band. The
 * origin sits at the mirror tab so the same charm works inside and out. */
export function seaCharm(f: Coach) {
  const centre = -0.061
  f.rod(0x9d7043, [0, 0, 0], [0, -0.037, 0], 0.0009, 6)
  f.ball(brass, 0, -0.035, 0, 0.0031, 0.0044, 0.0031, 8, 0.33)
  for (let k = 0; k < 4; k++) {
    for (const [pigment, start, span] of [
      [red, -0.15, 0.3],
      [canvas, 0.15, 0.7],
    ]) {
      f.grid(
        pigment,
        pigment === red ? 4 : 8,
        8,
        (u, v) => {
          const a = ((k + start + span * u) * tau) / 4
          const r = 0.018 + 0.0061 * Math.cos(v * tau)
          return [r * Math.cos(a), centre + r * Math.sin(a), 0.0061 * Math.sin(v * tau)]
        },
        0.133
      )
    }
    tube(
      f,
      canvas,
      sample(10, (u) => {
        const a = ((k + u) * tau) / 4,
          r = 0.023 + 0.0043 * Math.sin(u * Math.PI)
        return [r * Math.cos(a), centre + r * Math.sin(a), 0]
      }),
      0.00094,
      0.048,
      5
    )
  }
}

/** A rush sunhat tucked below the bottom of the rear glass. */
export function sunhat(f: Coach) {
  const x = 0.073,
    z = 1.132,
    straw = 0xd4a75d
  const brim = (a: number, r: number): P => [
    x + r * 0.17 * Math.cos(a),
    0.922 + r ** 3 * (0.008 + 0.018 * Math.sin(2 * a + 0.4) + 0.005 * Math.cos(a * 3)),
    z + r * 0.134 * Math.sin(a),
  ]
  f.grid(
    straw,
    34,
    10,
    (u, v) => brim(u * tau, v),
    0.042,
    (u, v) => 0.8 + 0.088 * Math.cos(10 * Math.PI * v) + 0.051 * Math.sin(11 * tau * u)
  )
  tube(
    f,
    0x916533,
    sample(34, (u) => brim(u * tau, 1)),
    0.004,
    0.019,
    5
  )
  f.loft(
    straw,
    x,
    [
      [0.92, 0.099, 0.088, z],
      [0.955, 0.095, 0.082, z],
      [0.99, 0.083, 0.07, z],
      [1.002, 0.073, 0.066, z],
      [1.005, 0.054, 0.049, z],
      [0.996, 0.039, 0.031, z],
    ],
    25,
    1,
    0.04
  )
  f.loft(
    0x16344d,
    x,
    [
      [0.923, 0.101, 0.09, z],
      [0.941, 0.099, 0.087, z],
    ],
    25,
    1,
    0.075
  )
}
