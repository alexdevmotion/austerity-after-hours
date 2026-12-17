import { Mesh, type Material, type Object3D } from 'three'
import { Forms } from './forms.ts'

/** Padded leather covers both the articulated courier hands and the
 * simpler, rigid palms on the street cast. Blue and red mark the corners. */
export function ringGloves(left: Object3D, right: Object3D, blue: boolean, leather: Material) {
  const hide = blue ? 0x1260d2 : 0xcf2136
  const seam = blue ? 0x112e65 : 0x641928
  const tape = 0xffe6bb
  return [left, right].map((hand, i) => {
    const sign = i === 0 ? 1 : -1
    const f = new Forms()
    const radius = (y: number) => 0.063 - 0.127 * y
    f.loft(
      hide,
      0,
      [
        [-0.113, 0.066, 0.068, 0, 0.65],
        [-0.105, radius(-0.105), radius(-0.105) + 0.002],
        [-0.066, radius(-0.066), radius(-0.066) + 0.002],
        [0.013, radius(0.013), radius(0.013) + 0.002],
        [0.032, 0.058, 0.059],
      ],
      14,
      0.78,
      0.25
    )
    for (const [y, width] of [
      [-0.09, 0.008],
      [-0.062, 0.028],
      [-0.033, 0.006],
    ]) {
      f.loft(
        tape,
        0,
        [
          [y, radius(y) + 0.002, radius(y) + 0.004],
          [y + width, radius(y + width) + 0.002, radius(y + width) + 0.004],
        ],
        14,
        0.78
      )
    }
    const x = 0.008 * sign
    f.loft(
      hide,
      x,
      [
        [0.007, 0.051, 0.063, 0, 0.55],
        [0.033, 0.068, 0.085, 0, 0.93],
        [0.083, 0.08, 0.099],
        [0.151, 0.082, 0.099, 0, 1.06],
        [0.185, 0.068, 0.089],
        [0.207, 0.048, 0.065, 0, 0.9],
        [0.216, 0.02, 0.035, 0, 0.75],
      ],
      16,
      0.87,
      0.26
    )
    f.ball(seam, -sign * 0.044, 0.073, 0.049, 0.052, 0.08, 0.046, 10, 0.12)
    f.ball(hide, -sign * 0.052, 0.076, 0.048, 0.047, 0.078, 0.046, 10, 0.19)
    for (const side of [-1, 1]) {
      const z = 0.099 * side
      f.path(
        seam,
        [
          [x, 0.036, z * 0.86],
          [x, 0.083, z],
          [x, 0.151, z],
          [x, 0.185, z * 0.89],
        ],
        0.003
      )
    }
    // The white chevron matches the stitch on the exterior of each cuff.
    for (const side of [-1, 1]) {
      f.rod(tape, [sign * 0.091, 0.15, 0], [sign * 0.085, 0.117, side * 0.035], 0.006, 5)
    }
    // Narrow leather closure with a contrasting stitch on the palm side.
    f.box(seam, -sign * 0.071, -0.051, 0, 0.01, 0.049, 0.064, 0.17)
    for (const z of [-0.018, 0, 0.018]) {
      f.rod(tape, [-sign * 0.076, -0.061, z], [-sign * 0.076, -0.041, z + 0.005], 0.0018, 4)
    }
    const glove = new Mesh(f.geometry(), leather)
    glove.name = blue ? 'Blue corner' : 'Red corner'
    glove.castShadow = glove.receiveShadow = true
    hand.add(glove)
    return glove
  })
}
