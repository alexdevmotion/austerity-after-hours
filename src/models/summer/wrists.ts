import { Forms } from '../forms.ts'

export const bronze = 0xb87654
export const palm = 0xc07d5a
export const nail = 0xe6b497

/** Shared by the street camera and the steering wheel. Local +Y leads
 * to the knuckles, local +Z is the back of the hand. */
export function forearm(watch: boolean) {
  const f = new Forms()
  f.loft(
    bronze,
    0,
    [
      [-0.56, 0.061, 0.064, 0, 0.796],
      [-0.354, 0.062, 0.059, -0.003, 0.928],
      [-0.274, 0.064, 0.061, -0.005],
      [-0.222, 0.059, 0.055, -0.003],
      [-0.153, 0.047, 0.046, -0.001],
      [-0.105, 0.04, 0.039, 0, 0.982],
      [-0.059, 0.035, 0.034, 0, 0.951],
      [-0.025, 0.035, 0.031, 0, 0.962],
      [-0.012, 0.033, 0.029, 0, 0.942],
      [0.002, 0.026, 0.023, 0, 0.922],
    ],
    22,
    0.958,
    -0.28
  )
  if (watch) {
    // Worn russet strap, thin brass case and raised hourly indices.
    f.loft(
      0x48322a,
      0,
      [
        [-0.084, 0.039, 0.037, 0, 0.75],
        [-0.081, 0.042, 0.04],
        [-0.055, 0.041, 0.039],
        [-0.052, 0.038, 0.036, 0, 0.776],
      ],
      24,
      0.91,
      0.14
    )
    const y = -0.068
    f.rod(0x86745a, [0, y, 0.034], [0, y, 0.043], 0.022, 24, 0.57)
    f.rod(0xcbad80, [0, y, 0.042], [0, y, 0.045], 0.021, 24, 0.62)
    f.rod(0x1e2b30, [0, y, 0.044], [0, y, 0.0456], 0.0188, 24, 0.32)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        x = Math.sin(a),
        z = Math.cos(a)
      const r = i % 3 ? 0.015 : 0.0125
      f.rod(0xe4dab6, [x * r, y + z * r, 0.046], [x * 0.017, y + z * 0.017, 0.046], 0.00052, 5, 0.25)
    }
    f.rod(0xf6e8cb, [0.006, y - 0.006, 0.046], [-0.009, y + 0.009, 0.046], 0.00081, 5, 0.29)
    f.rod(0xf6e8cb, [0, y, 0.046], [0.012, y + 0.004, 0.046], 0.00093, 5, 0.29)
    f.ball(0xcbad80, 0, y, 0.0465, 0.002, 0.002, 0.0012, 8, 0.41)
  }
  return f.geometry()
}
