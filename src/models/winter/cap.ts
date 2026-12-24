import type { Forms, P } from '../forms.ts'
import { tweed } from './wool.ts'

const tobacco = 0x675e53
const piping = 0x453e37
const leather = 0x362b26

/** The cap is built around the crown in Ilie's head frame. The band rises
 * above his eyebrows and catches the folded front edge of the crown. */
export function flatCap(f: Forms) {
  const count = 48
  const brim = (i: number, j: number): P => {
    const x = (i - 12) / 12
    const a = j / 3
    return [
      (0.079 + a * 0.003) * x,
      0.08 - 0.015 * x * x - (0.007 + 0.005 * x * x) * a + 0.004 * x,
      0.099 - x * x * (0.047 + a * 0.021) + (0.059 - 0.018 * x ** 4) * a,
    ]
  }
  f.patch(0x514638, 24, 3, brim, tweed, (_, j) => 0.62 + j * 0.14)
  f.patch(
    leather,
    24,
    3,
    (i, j) => {
      const [x, y, z] = brim(i, j)
      return [x, y - 0.004, z]
    },
    0.12
  )
  f.patch(piping, 24, 1, (i, j) => {
    const [x, y, z] = brim(i, 3)
    return [x, y - 0.004 * j, z]
  })
  f.patch(0x937e69, 24, 1, (i, j) => {
    const [x, y, z] = brim(i, 2.7 + 0.076 * j)
    return [x, y + 0.0006, z]
  })
  const band = (i: number, j: number): P => {
    const a = (Math.PI * i) / 24
    return [
      (0.086 + j * 0.002) * Math.sin(a),
      0.049 + 0.022 * Math.cos(a) + 0.002 * Math.sin(a) + 0.013 * j,
      0.005 + (0.111 + 0.002 * j) * Math.cos(a),
    ]
  }
  f.patch(piping, count, 2, band, tweed, (_, j) => (j ? 1 : 0.64))
  // Eight wedges run to a cloth-covered button, with a little slack over
  // the ears. Pinch the front to the peak instead of a round visor dome.
  const crown = [
    [0.087, 0.088, 0.111, 0.007, 0.024],
    [0.092, 0.096, 0.128, 0.012, 0.014],
    [0.097, 0.101, 0.136, 0.013, 0.003],
    [0.109, 0.103, 0.137, 0.012, -0.013],
    [0.13, 0.101, 0.132, 0.011, -0.019],
    [0.153, 0.092, 0.121, 0.005, -0.019],
    [0.17, 0.076, 0.094, -0.006, -0.015],
    [0.18, 0.048, 0.052, -0.014, -0.008],
    [0.186, 0.025, 0.026, -0.016, -0.003],
    [0.187, 0.002, 0.002, -0.016, 0],
  ]
  function point(i: number, j: number): P {
    // A pressed cap sits low, with the crown pulled forward on the peak.
    const [high, wide, deep, z, slope] = crown[j]
    const y = 0.087 + (high - 0.087) * 0.74,
      rx = wide * (1 - 0.05 * Math.sin((Math.PI * j) / 9)),
      rz = deep * (1 - 0.04 * Math.sin((Math.PI * j) / 9))
    const a = (i * Math.PI) / 24
    const fold = 1 - 0.018 * Math.cos(8 * a)
    const forward = Math.cos(a)
    const gather = (1 - j / 9) * (Math.sin(a * 5 - 0.34 * j) * 0.0023 + Math.sin(a * 11 + 0.9 * j) * 0.0014)
    const x = rx * Math.sin(a) * fold
    const tuck = 0.016 * Math.max(0, forward) ** 5 * Math.min(1, Math.max(0, (4 - j) * 0.5))
    return [
      x - (0.004 * j) / 9,
      y + forward * slope + 0.087 * x + gather - 0.021 * (1 - j / 9) ** 3 - tuck,
      z + rz * forward * fold,
    ]
  }
  f.patch(
    tobacco,
    count,
    crown.length - 1,
    point,
    tweed,
    (i, j) =>
      (0.87 + 0.17 * Math.sin((i * Math.PI) / 6) ** 2) * [0.58, 0.74, 1, 1.08, 1.08, 1.06, 1.02, 1.01, 1, 0.92][j]
  )
  for (let wedge = 0; wedge < 48; wedge += 6) {
    f.patch(
      piping,
      2,
      crown.length - 1,
      (i, j) => {
        const a = point(wedge, j)
        const b = point(wedge + i - 1, j)
        return [
          a[0] * 1.008 + 0.105 * (b[0] - a[0]),
          a[1] + 0.0007 + 0.105 * (b[1] - a[1]),
          a[2] * 1.008 + 0.105 * (b[2] - a[2]),
        ]
      },
      tweed
    )
  }
  f.ball(0x53463b, -0.004, 0.161, -0.016, 0.009, 0.0055, 0.009, 12, tweed)
}
