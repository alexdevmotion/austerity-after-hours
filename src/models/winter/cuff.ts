import type { Forms, P } from '../forms.ts'
import { binding, graphite, lapel, tweed } from './wool.ts'

/** In both views the end of the sleeve is measured from the wrist joint.
 * Keep the welt behind the leather glove when the hand flexes. */
export function winterCuff(f: Forms, wrist: number, side = 1) {
  f.loft(
    binding,
    0,
    [
      [wrist - 0.058, 0.054, 0.056],
      [wrist - 0.042, 0.055, 0.057],
      [wrist - 0.022, 0.049, 0.051],
      [wrist - 0.016, 0.042, 0.044],
    ],
    24,
    1,
    -1
  )
  f.loft(
    graphite,
    0,
    [
      [wrist - 0.112, 0.062, 0.066, 0, 0.7],
      [wrist - 0.104, 0.069, 0.072, 0, 0.89],
      [wrist - 0.087, 0.071, 0.074],
      [wrist - 0.063, 0.069, 0.071],
      [wrist - 0.041, 0.067, 0.068],
      [wrist - 0.038, 0.062, 0.064, 0, 0.63],
      [wrist - 0.045, 0.049, 0.053, 0, 0.51],
    ],
    24,
    1,
    tweed
  )
  const span = 15
  const p = (i: number, j: number): P => {
    const a = (2.24 * i) / span - 0.14
    const y = (j - 2) * (i === span ? 0.0046 : 0.008)
    return [side * (0.073 - 0.112 * y) * Math.cos(a), wrist - 0.073 + y, (0.076 - 0.115 * y) * Math.sin(a)]
  }
  f.patch(lapel, span, 4, p, tweed, (_, j) => [0.6, 0.93, 1, 1, 0.69][j])
  for (const seam of [0.49, 3.54])
    f.patch(0x697077, span, 1, (i, j) => {
      const [x, y, z] = p(i, seam + 0.21 * j)
      return [1.01 * x, y, 1.01 * z]
    })
  const [x, y, z] = p(12, 2)
  f.ball(0x281f1b, x, y, z, 0.0115, 0.0115, 0.0039, 12, 0.23)
  f.ball(0x96714d, x, y, z + 0.003, 0.0098, 0.0098, 0.0032, 10, 0.29)
  f.ball(0x43332a, x, y, z + 0.005, 0.008, 0.008, 0.0029, 10, 0.17)
  for (const s of [-1, 1])
    f.rod(0xc3a372, [x - 0.0027, y + s * 0.0027, z + 0.0079], [x + 0.0027, y - s * 0.0027, z + 0.0079], 0.00069, 4)
}
