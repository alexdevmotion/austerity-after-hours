import { Euler, MathUtils, Matrix4, Quaternion } from 'three'
import type { Pattern } from '../boxing/cut.ts'
import { bareFoot } from './waterwear.ts'
import type { P } from '../forms.ts'
import type { Style } from './style.ts'

const ivory = 0xfff0d7
export const shoePitch = -1.005
const sole = new Matrix4().makeRotationFromQuaternion(
  new Quaternion().setFromEuler(new Euler(shoePitch, 0, Math.PI, 'YXZ')).invert()
)

/** Low canvas court shoes. The flat outsole, curved rubber toe and laces
 * use the same foot orientation as the two-link standing pose. */
export function shoes(p: Pattern, side: string, style: Style) {
  const { f } = p
  const leg = side + 'Leg',
    foot = side + 'Foot'
  const length = p.at(leg, foot).y
  const a = p.name === 'Vera' ? 0.883 : p.name === 'Anton' ? 1.015 : 1
  if (style.kit === 'swim') return bareFoot(p, side, a, sole)
  const uniform = style.cut === 'uniform'
  const trainer = style.cut === 'court' || style.crest
  const rubber = trainer ? 0xf3ebd7 : 0xe9dcc3
  const accent = style.crest ? style.edge : style.top
  const depth = trainer ? 0.146 : 0.077
  p.use(leg)
  if (style.cut !== 'dress' && !uniform) {
    f.loft(
      ivory,
      0,
      [
        [length - depth, 0.046 * a, 0.05 * a, -0.009, 0.7],
        [length - depth + 0.003, 0.049 * a, 0.053 * a, -0.009],
        [length - depth + 0.035, 0.048 * a, 0.052 * a, -0.009, 0.94],
        [length - 0.018, 0.04 * a, 0.042 * a, -0.003, 0.85],
        [length + 0.013, 0.039 * a, 0.041 * a, -0.002, 0.62],
      ],
      14,
      0.93,
      0.042
    )
    for (const [offset, col] of [
      [0.009, accent],
      [0.024, style.accent],
    ]) {
      const y = length - depth + offset
      f.loft(
        col,
        0,
        [
          [y, 0.05 * a, 0.054 * a, -0.009],
          [y + 0.008, 0.05 * a, 0.054 * a, -0.009],
        ],
        14,
        0.93,
        0.096
      )
    }
  }
  p.use(foot, leg, (v) => MathUtils.smoothstep(v.y, -0.034, 0.061), sole)
  f.loft(
    uniform ? style.pants : style.cut === 'camp' ? 0x375986 : ivory,
    0,
    [
      [-0.084, 0.062 * a, 0.134 * a, 0.059 * a, 0.62],
      [-0.074, 0.064 * a, 0.133 * a, 0.06 * a],
      [-0.058, 0.061 * a, 0.132 * a, 0.058 * a],
      [-0.044, 0.059 * a, 0.118 * a, 0.047 * a],
      [-0.029, 0.056 * a, 0.091 * a, 0.03 * a, 0.956],
      [-0.007, 0.048 * a, 0.071 * a, 0.008 * a, 0.897],
      [0.006, 0.049 * a, 0.065 * a, 0.002 * a, 0.83],
      [0.012, 0.046 * a, 0.059 * a, 0.001 * a, 0.67],
    ],
    18,
    0.777,
    0.158
  )
  f.loft(
    uniform ? 0x493729 : rubber,
    0,
    [
      [-0.103, 0.061 * a, 0.128 * a, 0.06 * a, 0.54],
      [-0.099, 0.065 * a, 0.133 * a, 0.06 * a, 0.946],
      [-0.084, 0.065 * a, 0.135 * a, 0.06 * a],
      [-0.079, 0.064 * a, 0.134 * a, 0.06 * a],
    ],
    18,
    0.764,
    0.06
  )
  f.loft(
    0x865c3a,
    0,
    [
      [-0.104, 0.061 * a, 0.129 * a, 0.06 * a, 0.6],
      [-0.101, 0.064 * a, 0.133 * a, 0.06 * a],
    ],
    18,
    0.756,
    0.097
  )
  if (uniform) {
    f.rod(style.accent, [-0.021, -0.015, 0.077], [0.021, -0.015, 0.077], 0.004, 6, 0.47)
    return
  }
  const n = trainer ? 4 : 3
  for (let i = 0; i < n; i++) {
    const a0 = i / (n - 1)
    const z = (0.081 + 0.056 * a0) * a,
      y = -0.012 - 0.024 * a0
    f.path(
      0xfaf5e9,
      [
        [-0.024 * a, y - 0.003, z],
        [0, y + 0.004, z + 0.008],
        [0.024 * a, y - 0.003, z + 0.009],
      ],
      0.00225
    )
  }
  for (const s of [-1, 1]) {
    const pt = (z: number, y: number): P => [s * (0.064 + y * -0.087) * 0.929 * a, y, z * a]
    f.panel(accent, [pt(-0.026, -0.074), pt(0.043, -0.044), pt(0.082, -0.071), pt(0.044, -0.059)], 0.183)
    f.rod(style.accent, pt(-0.02, -0.074), pt(0.06, -0.074), 0.0025, 5)
  }
}

export function sleeves(p: Pattern, side: string, style: Style) {
  const { f, colour: c } = p
  const arm = side + 'Arm',
    forearm = side + 'ForeArm'
  const a = c.arm
  const player = style.cut === 'court'
  const short = style.cut === 'polo' || style.cut === 'camp' || style.cut === 'uniform'
  if (short) {
    p.use(arm, side + 'Shoulder', (v) => 0.21 * (1 - MathUtils.smoothstep(v.y, -0.075, 0.079)))
    const end = p.at(arm, forearm).y * (style.cut === 'polo' ? 0.538 : 0.683)
    const hem = 0.079 * a
    const dye = style.cut === 'camp' && style.print ? -2 : 0.065
    f.loft(
      c.vest,
      0,
      [
        [-0.052 * a, 0.026 * a, 0.037 * a, 0, 0.869],
        [-0.031 * a, 0.057 * a, 0.063 * a, 0, 0.91],
        [-0.005 * a, 0.074 * a, 0.084 * a, 0, 0.979],
        [0.025, 0.084 * a, 0.088 * a, 0, 1.025],
        [0.067, 0.085 * a, 0.091 * a, 0.002],
        [end - 0.035, 0.087 * a, 0.089 * a, -0.002, 0.962],
        [end - 0.02, hem + 0.004, hem + 0.007, 0.004],
        [end, hem, hem + 0.003, 0.004, 0.814],
      ],
      16,
      0.945,
      dye
    )
    f.loft(
      style.edge,
      0,
      [
        [end - 0.025, hem + 0.007, hem + 0.009, 0.004],
        [end - 0.006, hem + 0.004, hem + 0.008, 0.004],
        [end + 0.004, hem, hem + 0.003, 0.004, 0.878],
      ],
      16,
      0.94,
      0.055
    )
    f.loft(
      style.accent,
      0,
      [
        [end - 0.021, hem + 0.007, hem + 0.011, 0.004],
        [end - 0.015, hem + 0.008, hem + 0.011, 0.004],
      ],
      16,
      0.944,
      0.12
    )
  }
  const left = side === 'Left'
  if ((!style.crest && !player) || !left) return
  p.use(forearm)
  const y = p.at(forearm, side + 'Hand').y
  const color = player ? style.top : 0x49332b
  f.loft(
    color,
    0,
    [
      [y - 0.072, 0.041 * a, 0.044 * a, 0.002, 0.83],
      [y - 0.064, 0.044 * a, 0.047 * a, 0.002],
      [y - 0.038, 0.041 * a, 0.045 * a, 0.002],
      [y - 0.033, 0.039 * a, 0.043 * a, 0.002, 0.917],
    ],
    16,
    0.956,
    0.143
  )
  if (player) {
    f.loft(
      ivory,
      0,
      [
        [y - 0.06, 0.045 * a, 0.048 * a, 0.002],
        [y - 0.053, 0.045 * a, 0.047 * a, 0.002],
      ],
      16,
      0.961,
      0.06
    )
    return
  }
  f.rod(0x998365, [-0.04, y - 0.051, 0], [-0.046, y - 0.051, 0], 0.021, 12, 0.572)
  f.rod(0x1e2c32, [-0.045, y - 0.051, 0], [-0.049, y - 0.051, 0], 0.017, 12, 0.326)
  f.rod(ivory, [-0.049, y - 0.052, 0], [-0.049, y - 0.062, 0.01], 0.00098, 5)
  f.rod(ivory, [-0.049, y - 0.052, 0], [-0.049, y - 0.052, -0.01], 0.0009, 5)
}
