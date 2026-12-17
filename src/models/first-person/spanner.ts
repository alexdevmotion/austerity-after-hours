import type { Object3D } from 'three'
import { SpannerGrip, type Swings } from '../spanner-motion.ts'
import { courierHand } from './hands.ts'

const eye: Swings = {
  slash: [
    [0.282, -0.027, -0.417, 0.295, 0.899, -0.032, -0.073, -0.221],
    [0.057, -0.229, -0.646, -0.217, 0.9, -0.363, 0.009, -0.287],
    [-0.152, -0.329, -0.538, -0.658, 0.332, 0.388, 0.687, -0.615],
    [0.052, -0.249, -0.418, -0.275, 0.822, -0.131, 0.081, -0.37],
  ],
  backhand: [
    [-0.156, -0.13, -0.481, -0.377, 0.79, 0.428, 0.55, -0.43],
    [-0.091, -0.216, -0.646, 0.361, 0.874, -0.363, 0.13, -0.417],
    [0.292, -0.071, -0.402, 0.672, 0.613, -0.127, -0.437, -0.33],
    [0.272, -0.153, -0.418, 0.287, 0.822, -0.131, 0.081, -0.37],
  ],
  chop: [
    [0.204, 0.039, -0.357, 0.086, 0.883, 0.101, -0.073, -0.221],
    [0.024, -0.201, -0.646, -0.093, 0.793, -0.602, 0.009, -0.287],
    [-0.026, -0.433, -0.603, -0.111, 0.643, -0.744, 0.168, -0.353],
    [0.052, -0.249, -0.418, -0.275, 0.822, -0.131, 0.081, -0.37],
  ],
  sweep: [
    [0.328, -0.101, -0.418, 0.626, 0.683, -0.132, -0.73, -0.213],
    [0.11, -0.216, -0.646, -0.425, 0.851, -0.363, 0.33, -0.287],
    [-0.252, -0.179, -0.497, -0.786, 0.291, 0.426, 0.687, -0.615],
    [0.052, -0.249, -0.418, -0.275, 0.822, -0.131, 0.081, -0.37],
  ],
}

/** Place the actual jaws at the centre of the swing. A punch target would
 * put the working end a hand-span above the sight. X narrows on portrait
 * screens and Z takes the extra space needed for the cocked wrist. */
export class EyeSpanner extends SpannerGrip {
  readonly hand = courierHand(true)

  constructor(wrist: Object3D) {
    super(wrist, true)
  }
  aim(
    ready: number,
    lower: number,
    narrow: number,
    fit: number,
    slip: number,
    sway: number,
    tilt: number,
    pan: number
  ) {
    const { guard, deflect } = this
    const width = (1 - 0.554 * narrow) * (1 - narrow * 0.215 * (this.load + this.pass))
    const drop = 1 - ready
    const loose = 1 - this.hit
    const x = 0.226 + 0.042 * drop - 0.097 * guard + 0.033 * slip + 0.021 * deflect
    const y = -0.158 - 0.076 * drop + 0.081 * guard - 0.058 * slip - 0.023 * deflect
    const z = -0.412 + 0.012 * drop - 0.037 * guard + 0.042 * deflect
    this.place.set(x, y, z)
    this.shaft.set(
      -0.165 - 0.036 * drop - 0.652 * guard - 0.1 * deflect + 0.054 * sway,
      0.94 - 0.15 * drop - 0.281 * guard - 0.182 * deflect,
      0.193 - 0.226 * drop + 0.121 * guard + 0.062 * sway
    )
    this.across.set(1, 0.073 + 0.424 * guard, -0.35 - 0.109 * guard)
    this.follow(eye)
    const contact = eye[this.stroke][1]
    this.place.x += (fit - 1) * contact[0] * this.hit + loose * (0.012 * sway + 0.0039 * pan)
    this.place.y +=
      -0.145 * narrow * contact[1] * this.hit +
      loose * (tilt + 0.012 * drop * sway - 0.024 * narrow - 0.49 * lower)
    this.place.z += -narrow * 0.082 + loose * (0.023 * drop * sway + 0.042 * lower)
    this.place.x *= width
    this.shaft.x *= width
    this.align(fit)
  }
}
