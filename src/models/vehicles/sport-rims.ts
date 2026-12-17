import type { P } from '../forms.ts'
import { Coach, black, chrome, iron, mix, rubber, tau, trim } from './fabrication.ts'

export const sportRims = ['argent', 'gravel', 'turbine', 'eightHole', 'basket', 'petal930'] as const
export type SportRim = (typeof sportRims)[number]

// The spoke count sets both the actual casting and the frequency at which
// the moving spokes cross a pixel. The basket weave has two crossed rows.
export const casting = {
  argent: { color: 0xe9e5d6, radius: 0.209, spokes: 6 },
  gravel: { color: 0xfff8de, radius: 0.195, spokes: 8 },
  turbine: { color: 0xb9c4c5, radius: 0.209, spokes: 11 },
  eightHole: { color: 0xb1b5b4, radius: 0.226, spokes: 8 },
  basket: { color: 0xb48539, radius: 0.209, spokes: 12 },
  petal930: { color: 0x232528, radius: 0.218, spokes: 5 },
}

/** The rear-engined cars carry wider rear tyres. The traffic wheels stay in
 * the shell batch, where a negative finish selects the spinning axle shader. */
export function tyreWidth(rim: SportRim, rear: boolean) {
  if (rim === 'petal930') return rear ? 1.33 : 1.124
  if (rim === 'turbine') return rear ? 1.298 : 1.06
  return rim === 'basket' || rim === 'eightHole' ? 1.128 : 1
}

export function competitionWheel(
  f: Coach,
  rim: SportRim,
  s: number,
  x: number,
  y: number,
  z: number,
  size: number,
  hi: boolean,
  motorized: boolean
) {
  const scale = size * (motorized ? tyreWidth(rim, z > 0) : 1)
  const finish = (n: number) => (motorized ? -2 - n : n)
  // Only the moving spokes and the backing visible between them receive
  // angular filtering. The centre cap, studs and outer lip stay sharp.
  const spokeFinish = (n: number) => (hi && !motorized ? n + 8 : n)
  const point = (a: number, r: number, d: number): P => [
    s * (x + d * scale),
    y + size * r * Math.cos(a),
    z + size * r * Math.sin(a),
  ]
  function lathe(c: number, bands: number[][], coat: number, segments = hi ? 32 : 12) {
    f.grid(
      c,
      segments,
      bands.length - 1,
      (u, v) => {
        const [d, r] = bands[Math.round(v * (bands.length - 1))]
        return point(u * tau, r, d)
      },
      finish(coat)
    )
  }
  const mesh = rim === 'basket',
    turbo = rim === 'petal930',
    alloy = rim === 'eightHole',
    fan = rim === 'turbine',
    gravel = rim === 'gravel'
  const { color, radius, spokes } = casting[rim]
  lathe(
    black,
    [
      [-0.092, 0],
      [-0.094, 0.271],
      [-0.072, 0.306],
      [0.067, 0.306],
      [0.094, 0.282],
      [0.1, 0.253],
      [0.094, radius - 0.007],
    ],
    0.016
  )
  if (hi) {
    for (const k of [-1, 1]) {
      f.grid(
        0x282b2a,
        68,
        4,
        (u, v) => {
          const d = 0.004 + v * 0.078
          const a = u * tau + d * 0.79 + 0.013 * Math.sin(v * Math.PI)
          return point(a, (Math.round(u * 68) % 2 ? 0.311 : 0.307) - Math.pow(v, 4) * 0.012, k * d)
        },
        0.011
      )
      lathe(
        0x343535,
        [
          [0.099, 0.256 + k * 0.018],
          [0.101, 0.258 + k * 0.018],
          [0.099, 0.26 + k * 0.018],
        ],
        0.043
      )
    }
  }
  const outer = radius - 0.023
  lathe(
    chrome,
    [
      [0.091, radius],
      [0.103, radius + 0.001],
      [0.107, radius - 0.009],
      [0.086, outer],
      [0.053, outer],
    ],
    trim
  )
  lathe(
    rubber,
    [
      [0.054, outer + 0.001],
      [0.051, 0],
    ],
    spokeFinish(0.035)
  )
  if (hi) {
    lathe(
      0x595c5c,
      [
        [0.054, outer - 0.029],
        [0.06, outer - 0.035],
        [0.056, 0.067],
      ],
      spokeFinish(0.32)
    )
    lathe(
      0xd3cfc6,
      [
        [0.107, radius - 0.003],
        [0.111, radius - 0.006],
        [0.102, radius - 0.008],
      ],
      0.42
    )
  }
  const spoke = (a: number, bend: number) => {
    const wide = turbo ? 0.46 : gravel ? 0.204 : fan ? 0.191 : mesh ? 0.128 : alloy ? 0.365 : 0.235
    const tip = turbo ? 0.241 : mesh ? 0.048 : fan ? 0.201 : gravel ? 0.095 : alloy ? 0.227 : 0.132
    f.grid(
      color,
      hi ? 4 : 2,
      hi ? 5 : 2,
      (u, v) => {
        const edge = 2 * u - 1
        const taper = mix(wide, tip, v) + (turbo ? 0.059 * Math.sin(v * tau) : 0)
        const theta = a + edge * taper + bend * v
        const front = 0.091 + (turbo ? -0.013 : 0.005) * v + 0.008 * Math.sin(v * Math.PI)
        return point(theta, mix(0.048, outer + 0.004, v), front - (hi ? 0.021 : 0.01) * edge ** 6)
      },
      finish(spokeFinish(turbo ? 0.13 : mesh ? 0.324 : 0.368))
    )
  }
  if (alloy)
    lathe(
      color,
      [
        [0.087, outer],
        [0.091, outer - 0.021],
        [0.087, 0.196],
        [0.086, 0.186],
      ],
      0.32
    )
  for (let i = 0; i < spokes; i++) {
    const a = (tau * i) / spokes
    spoke(a, mesh ? 0.482 : fan ? 0.309 : 0)
    if (mesh) spoke(a, -0.482)
    if (hi && (mesh || gravel)) {
      for (const d of [-0.059, 0.059]) {
        f.grid(
          iron,
          6,
          1,
          (u, v) =>
            point(a + d + 0.017 * Math.sin(u * tau) * v, radius - 0.012 + 0.0036 * Math.cos(u * tau) * v, 0.108),
          0.229
        )
      }
    }
  }
  if (alloy)
    lathe(
      color,
      [
        [0.094, 0.136],
        [0.102, 0.115],
        [0.103, 0],
      ],
      0.364
    )
  else
    lathe(
      color,
      [
        [0.078, 0.074],
        [0.099, 0.063],
        [0.101, 0],
      ],
      turbo ? 0.09 : 0.324
    )
  if (hi) {
    const count = gravel || fan || rim === 'argent' ? 4 : 5
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count
      for (const [color, r, d] of [
        [black, 0.012, 0.104],
        [chrome, 0.007, 0.108],
      ]) {
        f.grid(
          color,
          6,
          1,
          (u, v) => point(a + (v * r * Math.sin(u * tau)) / 0.046, 0.049 + r * Math.cos(u * tau) * v, d),
          color === chrome ? trim : 0.033
        )
      }
    }
  }
  lathe(
    turbo ? iron : chrome,
    [
      [0.101, 0.035],
      [0.113, 0.033],
      [0.114, 0.026],
      [0.113, 0],
    ],
    trim,
    hi ? 16 : 9
  )
  lathe(
    mesh || fan ? 0x20447a : gravel || rim === 'argent' ? 0xb9211b : 0x222326,
    [
      [0.113, 0.027],
      [0.116, 0.025],
      [0.116, 0],
    ],
    0.176,
    hi ? 16 : 9
  )
  if (hi && alloy)
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3
      f.panel(0xe4e1d1, [point(a, 0.024, 0.119), point(a + 1.1, 0.004, 0.119), point(a - 1.1, 0.004, 0.119)], trim)
    }
}
