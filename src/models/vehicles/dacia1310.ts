import type { P } from '../forms.ts'
import { amber, black, chrome, iron, mix, rubber, taillight, trim, tube, type Surface } from './fabrication.ts'
import { tooling } from './period-fascias.ts'

type Tools = ReturnType<typeof tooling>

/** Recessed paired reflectors sit in the broad sloping mid-eighties mask.
 * The outer pair supplies the light centres used for the road projection. */
export function txFace({ f, hi, point, block, bright, round, bumper, stripe, plate }: Tools) {
  const mask = 0x22252a
  block(mask, 0, 0.608, 1.482, 0.258, 0.037, 0.103, 0.057, 0.062)
  block(0x0b0c0f, 0, 0.606, 0.633, 0.221, 0.04, 0.025, 0.013, 0.007)
  for (let i = -2; i <= 2; i++) {
    const y = 0.604 + 0.044 * i
    f.box(mask, 0, y, -2.111, 0.632, 0.019, 0.024, 0.128)
    if (hi) f.box(0x495052, 0, y + 0.008, -2.123, 0.628, 0.0025, 0.0028, 0.325)
  }
  for (const s of [-1, 1]) {
    if (hi) {
      for (const x of [0.136, 0.256]) f.box(black, s * x, 0.607, -2.105, 0.009, 0.224, 0.005)
      f.box(iron, s * 0.314, 0.607, -2.111, 0.009, 0.225, 0.018, 0.149)
    }
    for (const a of [0.425, 0.624]) {
      const x = s * a
      round(black, x, 0.607, 0.099, 0.054, 0.08, 0.094, 0.033)
      bright(x, 0.607, 0.074, a > 0.5 ? 0.064 : 0.06)
      if (hi) {
        for (const dy of [-0.078, 0.078])
          round(0x95948b, x + s * 0.056, 0.607 + dy, 0.0043, 0.056, 0.37, 0.0038, 0.049)
      }
    }
  }

  // The pointed shield and its silver edge are part of the grille.
  for (const [k, d, colour] of [
    [1, 0.066, 0xc9cbc5],
    [0.853, 0.067, 0x193046],
  ]) {
    f.panel(
      colour,
      [
        point(-0.034 * k, 0.609 + k * 0.045, d),
        point(0.034 * k, 0.609 + k * 0.045, d),
        point(0.028 * k, 0.609 - k * 0.018, d),
        point(0, 0.609 - k * 0.049, d),
        point(-0.028 * k, 0.609 - k * 0.018, d),
      ],
      k === 1 ? trim : 0.21
    )
  }
  if (hi) {
    f.box(chrome, 0, 0.632, -2.131, 0.053, 0.008, 0.004, trim)
    for (const x of [-0.015, 0, 0.015]) f.box(0x232627, x, 0.632, -2.134, 0.004, 0.005, 0.002)
    tube(
      f,
      0xd1b47b,
      [point(-0.016, 0.615, 0.069), point(0, 0.592, 0.069), point(0.012, 0.619, 0.069)],
      0.003,
      0.412,
      5
    )
  }
  const wrap = bumper(chrome, 0.415, 0.108, 0.817, 0.102, 0.339, trim)
  stripe(wrap, iron, 0.11, 0.074, 0.16)
  // Vented lower air dam. It turns up under both front wings.
  f.grid(
    rubber,
    hi ? 34 : 14,
    4,
    (u, v) => {
      const a = u * 2 - 1
      return point(
        a * (0.758 + 0.039 * v),
        0.215 + v * 0.153 + 0.044 * a ** 4,
        0.022 + 0.063 * v - 0.203 * a ** 12
      )
    },
    0.092,
    (_, v) => 0.51 + 0.44 * v
  )
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const a = s * (0.055 + j * 0.108)
      const slot: Surface = (u, v) =>
        point(
          a + 0.036 * Math.cos(2 * Math.PI * u) * v,
          0.28 + 0.02 * Math.sin(2 * Math.PI * u) * v,
          0.051 + 0.0083 * Math.sin(2 * Math.PI * u) * v
        )
      f.grid(0x080a0b, hi ? 12 : 7, 1, slot, 0.018)
    }
    block(rubber, 0.367 * s, 0.411, 0.145, 0.076, 0.127, 0.077, 0.019, 0.045)
    block(black, 0.586 * s, 0.415, 0.207, 0.084, 0.108, 0.133, 0.013, 0.018)
    block(amber, 0.622 * s, 0.415, 0.124, 0.068, 0.114, 2.26, 0.008, 0.014)
    block(0xe4ddbb, 0.525 * s, 0.415, 0.06, 0.068, 0.114, 2.25, 0.008, 0.014)
    if (hi)
      for (const dx of [-0.071, 0.071]) round(iron, 0.586 * s + dx, 0.415, 0.0041, 0.116, trim, 0.0041, 0.112)
  }
  endCaps(f, wrap)
  plate(0.407, 0.119, 0, 0.492)
}

function endCaps(f: Tools['f'], wrap: ReturnType<Tools['bumper']>) {
  for (const s of [-1, 1]) {
    f.grid(
      rubber,
      f.detailed ? 12 : 6,
      4,
      (u, v) => {
        const [x, y, z] = wrap(0.5 + s * (0.376 + 0.124 * u), v, 0.009)
        return [x + 0.006 * u * s, y + 0.009 * (2 * v - 1), z]
      },
      0.086
    )
  }
}

export function txTail({ f, hi, point, badge, block, round, bumper, stripe, plate }: Tools) {
  // A low rubber lip follows the falling corners of the boot pressing.
  const lip = [
    [0.766, 0.011],
    [0.813, 0.033],
    [0.841, 0.032],
    [0.849, 0.021],
    [0.819, -0.077],
    [0.791, -0.099],
  ]
  f.grid(
    0x202327,
    hi ? 28 : 10,
    lip.length - 1,
    (u, v) => {
      const [y, d] = lip[Math.round(v * (lip.length - 1))]
      const a = 2 * u - 1
      return point(a * 0.689, y - 0.026 * a ** 4, d - 0.012 * a ** 8)
    },
    0.102
  )
  badge('DACIA   1310', -0.475, 0.729, 0.281, 0.042, 0.012)
  badge('TX', 0.571, 0.728, 0.073, 0.037, 0.012)
  round(iron, 0, 0.75, 0.018, 0.02, trim)
  round(black, 0, 0.75, 0.012, 0.023, 0.079)
  const wrap = bumper(chrome, 0.411, 0.108, 0.817, 0.116, 0.336, trim)
  stripe(wrap, iron, 0.141, 0.068, 0.161)
  endCaps(f, wrap)
  for (const s of [-1, 1]) {
    block(0x252326, s * 0.548, 0.595, 0.391, 0.204, 0.031, 0.093, 0.019)
    block(0xa21815, s * 0.548, 0.551, 0.373, 0.099, 0.056, taillight, 0.011, 0.031)
    block(0xe6dbbc, s * 0.415, 0.647, 0.11, 0.082, 0.054, 2.24, 0.009, 0.029)
    block(0xdb6916, s * 0.606, 0.647, 0.256, 0.082, 0.055, 2.24, 0.009, 0.029)
    if (!hi) continue
    for (const dy of [-0.026, 0.026])
      f.box(0xe2331a, s * 0.548, 0.551 + dy, 2.12, 0.353, 0.0032, 0.0014, taillight)
    for (const dx of [-0.157, 0.157]) {
      for (const y of [0.551, 0.647]) round(iron, s * 0.548 + dx, y, 0.0046, 0.061, 0.27, 0.0046, 0.052)
    }
    round(chrome, s * 0.475, 0.411, 0.011, 0.121, trim, 0.01, 0.113)
  }
  // The cap is next to the number plate, under the boot release.
  round(black, 0.301, 0.588, 0.052, 0.028, 0.076)
  round(iron, 0.301, 0.588, 0.045, 0.043, 0.257)
  round(black, 0.301, 0.588, 0.04, 0.051, 0.152)
  block(iron, 0.301, 0.588, 0.056, 0.015, 0.058, 0.236, 0.007, 0.013)
  f.rod(iron, [-0.472, 0.243, 1.824], [-0.472, 0.217, 2.181], 0.033, hi ? 16 : 8, 0.408)
  f.rod(0x101212, [-0.472, 0.217, 2.175], [-0.472, 0.216, 2.184], 0.028, hi ? 16 : 8)
  plate(0.587, 0.033, -0.047, 0.501)
}

/** Ventilator behind each rear quarter light. */
export function txLouvres(f: Tools['f'], s: number, pillar: Surface) {
  const locate = (u: number, v: number, h: number): P => {
    const [x, y, z] = pillar(mix(0.12, 0.794, u), 0.207 + 0.143 * v)
    return [x + h * s, y, z]
  }
  f.grid(black, f.detailed ? 6 : 3, 3, (u, v) => locate(u, v, 0.005), 0.065)
  if (f.detailed)
    for (let j = 0; j < 5; j++) {
      f.grid(iron, 6, 1, (u, v) => locate(0.04 + u * 0.92, 0.128 + 0.17 * j + v * 0.076, 0.009), 0.17)
    }
}
