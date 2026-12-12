import { Coach, black, iron, chrome, trim, tube, tau, mix } from './fabrication.ts'
import type { P } from '../forms.ts'
import type { Markings } from './markings.ts'

/** Clamped gutters, a field toolbox and a rain cover tied down with two webbing
 * straps. Keep the rear glass and the leading third of the roof unobstructed. */
export function roofRack(f: Coach, marks: Markings) {
  const rack = 0x343934,
    casePaint = 0x485247,
    ochre = 0xc58a41
  for (const z of [-0.192, 0.498]) {
    for (const s of [-1, 1]) {
      tube(
        f,
        iron,
        [
          [s * 0.611, 1.343, z],
          [s * 0.64, 1.364, z],
          [s * 0.635, 1.456, z],
          [s * 0.55, 1.481, z],
        ],
        0.016,
        0.26
      )
      f.box(0x282825, s * 0.611, 1.364, z, 0.045, 0.02, 0.128)
      f.rod(chrome, [s * 0.635, 1.396, z], [s * 0.65, 1.396, z], 0.013, 6, trim)
    }
    f.box(rack, 0, 1.474, z, 1.274, 0.027, 0.049, 0.19)
  }
  for (let i = 0; i < 7; i++) f.box(rack, (i - 3) * 0.177, 1.492, 0.166, 0.041, 0.013, 0.858, 0.21)
  for (const s of [-1, 1]) {
    tube(
      f,
      rack,
      [
        [s * 0.551, 1.491, -0.25],
        [s * 0.551, 1.551, -0.247],
        [s * 0.551, 1.565, -0.207],
        [s * 0.551, 1.565, 0.562],
        [s * 0.551, 1.551, 0.601],
        [s * 0.551, 1.491, 0.607],
      ],
      0.014,
      0.29
    )
    f.rod(rack, [s * 0.551, 1.494, 0.178], [s * 0.551, 1.566, 0.178], 0.012, 6, 0.22)
  }
  const x = 0.282,
    z = 0.173
  f.loft(
    casePaint,
    x,
    [
      [1.499, 0.232, 0.368, z],
      [1.527, 0.247, 0.371, z],
      [1.682, 0.245, 0.37, z],
      [1.701, 0.231, 0.356, z],
    ],
    24,
    0.19,
    0.175
  )
  f.loft(
    0x65705c,
    x,
    [
      [1.65, 0.249, 0.373, z],
      [1.667, 0.25, 0.375, z],
      [1.671, 0.243, 0.37, z],
    ],
    24,
    0.19,
    0.175
  )
  for (let i = 0; i < 5; i++) f.box(casePaint, x + (i - 2) * 0.082, 1.7, z, 0.029, 0.015, 0.581, 0.16)
  for (const dx of [-0.167, 0.167]) {
    f.box(iron, x + dx, 1.605, 0.548, 0.056, 0.097, 0.019, 0.45)
    f.box(chrome, x + dx, 1.616, 0.562, 0.041, 0.048, 0.009, 0.52)
  }
  marks.flat('B U I L D E R S', [x, 1.592, 0.548], 0.223, 0.066)
  const tarp = 0x4c5546
  f.grid(
    tarp,
    36,
    45,
    (u, v) => {
      const a = tau * u,
        angle = Math.cos(a),
        end = 1 - 0.31 * Math.abs(2 * v - 1) ** 7
      const wrinkle =
        0.009 * Math.sin(v * 60 + u * 31.4) + 0.007 * Math.sin(v * 54 - u * 12.56) + 0.002 * Math.sin(v * 124)
      const span = 0.237 * end + wrinkle
      const pos = -0.262 + span * angle
      return [pos, 1.624 + (0.122 * end + wrinkle) * Math.sin(a), mix(-0.242, 0.573, v)]
    },
    0.035,
    (u, v) => 0.76 + 0.18 * Math.sin(v * 38 + u * 18.85) + 0.13 * Math.cos(u * 6.283)
  )
  for (const sign of [-1, 1]) {
    const end = sign === 1 ? 0.573 : -0.242
    f.ball(0x3e4337, -0.26, 1.614, end, 0.179, 0.088, 0.041, 12, 0.06)
    for (let i = 0; i < 3; i++) {
      const radius = 0.058 - 0.015 * i
      const ring: P[] = []
      for (let j = 0; j <= 16; j++)
        ring.push([
          -0.26 + radius * 2.35 * Math.cos((j * tau) / 16),
          1.615 + radius * Math.sin((j * tau) / 16),
          end + sign * (0.038 - 0.003 * i),
        ])
      tube(f, 0x272a21, ring, 0.006, 0, 4)
    }
  }
  for (const z of [-0.079, 0.391]) {
    f.grid(
      ochre,
      32,
      1,
      (u, v) => [-0.262 + 0.247 * Math.cos(tau * u), 1.622 + 0.139 * Math.sin(tau * u), z + 0.04 * v],
      0.08
    )
    f.box(iron, -0.501, 1.614, z + 0.021, 0.019, 0.072, 0.062, 0.36)
    f.box(chrome, -0.511, 1.612, z + 0.022, 0.011, 0.036, 0.044, 0.52)
    f.grid(
      0x3b3426,
      12,
      1,
      (u, v) => {
        const x = 0.282 + 0.272 * Math.cos(tau * u)
        return [
          x,
          1.601 + 0.108 * Math.sign(Math.sin(tau * u)) * Math.abs(Math.sin(tau * u)) ** 0.3,
          z + v * 0.035,
        ]
      },
      0.07
    )
  }
  f.rod(black, [-0.514, 1.51, -0.14], [-0.512, 1.508, 0.542], 0.012)
}
