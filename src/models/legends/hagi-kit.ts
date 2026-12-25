import * as T from 'three'
import { Pattern, skin, type Boxer } from '../boxing/cut.ts'
import { legs } from '../boxing/limbs.ts'
import type { Band, P } from '../forms.ts'
import { Locks, scalp } from '../locks.ts'
import { shoePitch } from '../summer/canvas.ts'
import { DistantCloth } from '../summer/distance.ts'
import { summer } from '../summer/index.ts'
import { trunks } from '../summer/trunks.ts'
import { fabric } from '../wardrobe.ts'
import type { Kit } from './kit.ts'

const { lerp, clamp, smoothstep: smooth } = T.MathUtils
const tau = Math.PI * 2
const cotton = 0.055
const white = 0xf1ece0

/** What a man wears out on the grass. */
export interface Strip {
  build: Boxer
  complexion: number
  top: number
  /** Collar, cuffs and the piping on the shorts. */
  trim: number
  accent: number
  /** A band across the chest. */
  hoop?: number
  shorts: number
  /** Long tracksuit bottoms in place of shorts and socks. */
  long?: boolean
  socks: number
  turnover: number
  number?: string
  ink?: number
  captain?: boolean
  gloves?: boolean
  hat?: number
  /** Children carry a larger head. */
  child?: boolean
  /** Multiplies the hair and brows of the body. */
  dye?: number
  curls?: boolean
}

/** Shoulders to waistband, tucked in all round as the referee wanted it. */
function jersey(p: Pattern, s: Strip) {
  const { f, colour: c } = p
  const { body, width } = c
  const h = p.at('Spine2', 'Neck').y
  const hip = p.at('Spine2', 'Hips')
  const arm = p.at('Spine2', 'LeftArm')
  const low = hip.y + 0.067
  const slim = p.name === 'Vera'
  const waist = width * (slim ? 0.154 : 0.168)
  const girth = body * (slim ? 0.118 : 0.134)
  const centre = (y: number) => lerp(hip.z, 0.026, smooth(y, hip.y, 0.103))
  const chest = arm.x + width * 0.012
  const radius = (y: number) => lerp(waist, chest, smooth(y, hip.y + 0.122, h * 0.443))
  const shoulder = (x: number) =>
    h * (0.995 - 0.108 * smooth(Math.abs(x), 0.173, 0.974) - 0.041 * smooth(Math.abs(x), 0.817, 1))
  // A shallow V in front, high on the nape behind.
  const collar = (u: number) => {
    const x = Math.abs(Math.sin(u)),
      front = Math.cos(u) > 0
    return h * lerp(front ? 0.665 + 0.3 * Math.min(1, x * 2.4) : 0.845, shoulder(x) / h, smooth(x, 0.05, 0.4))
  }
  const point = (u: number, y: number, offset = 0): P => {
    const a = Math.sin(u),
      b = Math.cos(u)
    const high = smooth(y, 0.525 * h, shoulder(a))
    // The shirt blouses over the drawstring and creases under the arms.
    const slack = 1 - smooth(y, low + 0.03, 0.13)
    const crease =
      0.0048 * Math.sin(u * 9 + y * 31) * slack +
      0.0034 * Math.sin(u * 5 - y * 47 + 1.3) * (1 - high) * smooth(y, -0.05, 0.1)
    const spill = 0.021 * smooth(y, low, low + 0.05) * (1 - smooth(y, low + 0.05, low + 0.16))
    const r = radius(y) + crease + spill
    const depth =
      lerp(girth, (slim ? 0.152 : 0.138) * body, smooth(y, low + 0.089, h * 0.396)) + crease + spill * 1.1
    const brim = Math.sqrt(Math.max(0, 1 - high ** 1.8))
    return [a * (r + offset), y, centre(y) - 0.016 * high + b * (depth * brim + offset)]
  }
  const wrap = (x: number, y: number) => Math.asin(clamp(x / radius(y), -0.993, 0.993))
  const front = (x: number, y: number, off = 0.004): P => {
    const q = point(wrap(x, y), y, off)
    return [x, y, q[2]]
  }
  const back = (x: number, y: number, off = 0.004): P => {
    const q = point(Math.PI - wrap(x, y), y, off)
    return [x, y, q[2]]
  }
  const tucked = (v: { y: number }) => 1 - smooth(v.y, hip.y, 0.025)
  p.use('Spine2', 'Hips', tucked)
  const sides = 36
  const sector = (i: number) => tau * (i / sides - 0.25)
  const hem = h * 0.367
  const fold = (i: number, j: number) => 0.955 + 0.05 * Math.sin(i * 1.7 + j * 0.9)
  if (s.hoop !== undefined) {
    const at = [low, h * 0.06, h * 0.33, h * 0.367]
    for (let k = 0; k < 3; k++)
      f.patch(
        k === 1 ? s.hoop : s.top,
        sides,
        k === 0 ? 8 : 3,
        (i, j) => point(sector(i), lerp(at[k], at[k + 1], j / (k === 0 ? 8 : 3))),
        cotton,
        fold
      )
  } else f.patch(s.top, sides, 13, (i, j) => point(sector(i), lerp(low, hem, j / 13)), cotton, fold)
  f.patch(s.top, sides, 8, (i, j) => point(sector(i), lerp(hem, collar(sector(i)), j / 8)), cotton)
  f.patch(
    c.complexion,
    sides,
    5,
    (i, j) => point(sector(i), lerp(collar(sector(i)), shoulder(Math.sin(sector(i))), j / 5)),
    skin,
    (_, j) => 0.93 - j * 0.02
  )
  // Knitted collar, two ribs of trim with the accent between them.
  for (let i = 0; i < sides; i++) {
    const a = sector(i),
      b = sector(i + 1)
    for (const [lift, col, r] of [
      [0.001, s.trim, 0.0078],
      [-0.0105, s.accent, 0.0042],
    ] as const)
      f.rod(col, point(a, collar(a) + lift, 0.002), point(b, collar(b) + lift, 0.002), r, 5, 0.05)
  }
  if (s.number) {
    // Clear of the shirt between its own coarser vertices.
    const felt = 0.0075
    const wide = s.number.length > 1 ? 0.098 : 0
    for (const [size, x0, y0, side] of [
      [0.225, 0, 0.235, back],
      [0.088, -0.062, 0.1, front],
    ] as const) {
      const turn = side === back ? -1 : 1
      for (let i = 0; i < s.number.length; i++) {
        const step = (i - (s.number.length - 1) / 2) * wide * 1.62 * (size / 0.225)
        numeral(p, s.number[i], size, s.ink ?? white, (u, v) =>
          side(x0 + turn * (step + u * size), y0 - v * size, felt)
        )
      }
    }
  }
  p.use('Neck', 'Spine2', (v) => 1 - smooth(v.y, -0.072, 0.022))
  const r = slim ? 0.049 : 0.058
  f.loft(
    c.complexion,
    0,
    [
      [-0.115, r + 0.008, r + 0.018, 0.035, 0.845],
      [-0.072, r + 0.016, r + 0.011, 0.031, 0.913],
      [-0.028, r + 0.013, r + 0.007, 0.017, 0.962],
      [-0.004, r + 0.002, r + 0.004, 0.01, 0.986],
      [0.031, r - 0.002, r - 0.003, 0.01, 0.864],
      [0.078, r - 0.009, r - 0.008, 0.005, 0.68],
    ],
    22,
    1,
    skin
  )
  p.use('Spine2', 'Hips', tucked)
  const belt = hip.y + 0.103,
    w = waist + 0.013,
    d = girth + 0.012
  f.loft(
    s.shorts,
    0,
    [
      [belt - 0.065, w + 0.005, d + 0.01, centre(belt - 0.065), 0.74],
      [belt - 0.059, w + 0.006, d + 0.01, centre(belt - 0.059)],
      [belt - 0.034, w + 0.005, d + 0.007, centre(belt - 0.034), 0.91],
      [belt - 0.013, w + 0.004, d + 0.006, centre(belt - 0.013)],
      [belt, w, d + 0.003, centre(belt), 0.86],
    ],
    24,
    0.943,
    0.086
  )
}

const ring = Array.from({ length: 17 }, (_, i): [number, number] => [
  0.215 * Math.sin((i * tau) / 16),
  0.5 - 0.5 * Math.cos((i * tau) / 16),
])
/** Block numerals, one unit high and hung from their top edge. */
const numerals: Record<string, [number, number][][]> = {
  0: [ring],
  1: [
    [
      [-0.17, 0.2],
      [0.03, 0],
      [0.03, 1],
    ],
  ],
  2: [
    [
      [-0.21, 0.2],
      [-0.12, 0.03],
      [0.1, 0.02],
      [0.21, 0.17],
      [0.18, 0.4],
      [-0.22, 0.98],
      [0.23, 0.98],
    ],
  ],
  3: [
    [
      [-0.21, 0.03],
      [0.2, 0.03],
      [-0.02, 0.4],
      [0.18, 0.52],
      [0.19, 0.82],
      [0.02, 0.98],
      [-0.22, 0.88],
    ],
  ],
  4: [
    [
      [0.1, 1],
      [0.1, 0],
      [-0.24, 0.7],
      [0.26, 0.7],
    ],
  ],
  5: [
    [
      [0.2, 0.02],
      [-0.16, 0.02],
      [-0.2, 0.44],
      [0.08, 0.4],
      [0.21, 0.58],
      [0.17, 0.88],
      [-0.02, 0.99],
      [-0.22, 0.9],
    ],
  ],
  6: [
    [
      [0.17, 0.05],
      [-0.08, 0.2],
      [-0.21, 0.62],
      [-0.13, 0.92],
      [0.07, 0.99],
      [0.21, 0.82],
      [0.17, 0.58],
      [-0.02, 0.5],
      [-0.19, 0.64],
    ],
  ],
  8: [
    ring.map(([x, y]): [number, number] => [x * 0.86, y * 0.48]),
    ring.map(([x, y]): [number, number] => [x, 0.48 + y * 0.52]),
  ],
}

/** Felt figures ironed on to the curve of the shirt. */
function numeral(p: Pattern, digit: string, size: number, ink: number, at: (u: number, v: number) => P) {
  const half = 0.074
  for (const line of numerals[digit] ?? []) {
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1],
        [bx, by] = line[i]
      const d = Math.hypot(bx - ax, by - ay)
      const nx = (-(by - ay) / d) * half,
        ny = ((bx - ax) / d) * half
      const ux = ((bx - ax) / d) * half * 0.8,
        uy = ((by - ay) / d) * half * 0.8
      const n = Math.max(1, Math.round((d * size) / 0.018))
      p.f.patch(
        ink,
        n,
        2,
        (k, j) => {
          const t = k / n,
            s = j - 1
          return at(lerp(ax - ux, bx + ux, t) + nx * s, lerp(ay - uy, by + uy, t) + ny * s)
        },
        0.09
      )
    }
  }
}

function sleeve(p: Pattern, side: string, s: Strip) {
  const { f, colour: c } = p
  const arm = side + 'Arm',
    fore = side + 'ForeArm',
    hand = side + 'Hand'
  const upper = p.at(arm, fore).y,
    lower = p.at(fore, hand).y
  const a = c.arm
  p.use(arm, side + 'Shoulder', (v) => 0.21 * (1 - smooth(v.y, -0.075, 0.079)))
  f.loft(
    s.top,
    0,
    [
      [-0.054 * a, 0.024 * a, 0.035 * a, 0, 0.87],
      [-0.033 * a, 0.055 * a, 0.061 * a, 0, 0.92],
      [-0.005 * a, 0.073 * a, 0.08 * a, 0, 0.98],
      [0.025, 0.08 * a, 0.083 * a, 0, 1.02],
      [0.067, 0.077 * a, 0.083 * a, 0.002],
      [upper * 0.5, 0.071 * a, 0.077 * a, 0.004, 0.96],
      [upper * 0.62, 0.067 * a, 0.073 * a, 0.005],
    ],
    16,
    0.945,
    cotton
  )
  p.bend(arm, fore, upper, 0.062 * a)
  const wrist = upper + lower
  const bands: Band[] = [
    [upper * 0.55, 0.069 * a, 0.075 * a, 0.005],
    [upper * 0.68, 0.064 * a, 0.071 * a, 0.007, 1.02],
    [upper * 0.79, 0.063 * a, 0.069 * a, 0.004, 0.92],
    [upper * 0.89, 0.057 * a, 0.064 * a, 0, 1.03],
    [upper - 0.012, 0.059 * a, 0.066 * a, -0.004, 0.9],
    [upper + 0.018, 0.056 * a, 0.063 * a, -0.001, 1.03],
    [upper + lower * 0.18, 0.059 * a, 0.063 * a, 0.006, 0.93],
    [upper + lower * 0.36, 0.055 * a, 0.058 * a, 0.006, 1.02],
    [upper + lower * 0.55, 0.052 * a, 0.053 * a, 0.004, 0.94],
    [upper + lower * 0.75, 0.048 * a, 0.049 * a, 0.002, 1.02],
    [wrist - 0.05, 0.047 * a, 0.049 * a, 0.001, 0.93],
    [wrist - 0.034, 0.036 * a, 0.038 * a, 0, 0.8],
  ]
  f.loft(s.top, 0, bands, 16, 0.95, cotton)
  // A knitted cuff with the two colours of the collar.
  for (const [from, to, col] of [
    [0.036, 0.022, s.trim],
    [0.022, 0.014, s.accent],
    [0.014, -0.004, s.trim],
  ] as const)
    f.loft(
      col,
      0,
      [
        [wrist - from, 0.0365 * a, 0.0385 * a, 0, 0.9],
        [wrist - (from + to) / 2, 0.038 * a, 0.04 * a],
        [wrist - to, 0.0355 * a, 0.0375 * a, 0, 0.86],
      ],
      14,
      0.95,
      cotton
    )
  if (s.captain && side === 'Left')
    for (const [y0, y1, r, col] of [
      [0.44, 0.7, 0.0745, white],
      [0.485, 0.525, 0.0755, 0x2a55b4],
      [0.545, 0.595, 0.0755, 0xf0c02c],
      [0.615, 0.655, 0.0755, 0xc22d2c],
    ] as const)
      f.loft(
        col,
        0,
        [
          [upper * y0, r * a, (r + 0.006) * a, 0.005, 0.9],
          [upper * (y0 + 0.02), (r + 0.002) * a, (r + 0.008) * a, 0.005],
          [upper * (y1 - 0.02), (r - 0.001) * a, (r + 0.005) * a, 0.006],
          [upper * y1, (r - 0.004) * a, (r + 0.002) * a, 0.006, 0.88],
        ],
        18,
        0.95,
        0.075
      )
  p.use(hand)
  if (!s.gloves) {
    f.ball(c.complexion, 0, 0.002, 0, 0.029 * a, 0.023 * a, 0.031 * a, 12, skin)
    return
  }
  const t = 1
  f.loft(
    0x2c6b46,
    0,
    [
      [-0.05, 0.037, 0.041, 0, 0.82],
      [-0.044, 0.042, 0.046, 0],
      [0.006, 0.041, 0.047, 0],
      [0.012, 0.036, 0.043, 0, 0.86],
    ],
    14,
    0.92,
    0.06
  )
  f.loft(
    white,
    0,
    [
      [0.004, 0.03, 0.043, 0, 0.86],
      [0.03, 0.031, 0.052, 0.002],
      [0.072, 0.029, 0.057, 0],
      [0.106, 0.026, 0.055, -0.002],
      [0.118, 0.019, 0.05, -0.002, 0.9],
    ],
    14,
    0.8,
    0.06
  )
  for (let i = 0; i < 4; i++) {
    const z = (1.5 - i) * 0.0275
    const long = [0.196, 0.21, 0.204, 0.182][i]
    f.rod(i % 2 ? white : 0xe6dfcd, [0, 0.1, z], [0, long - 0.03, z * 1.14], 0.0165, 7, 0.06, 0.0155)
    f.ball(i % 2 ? white : 0xe6dfcd, 0, long - 0.024, z * 1.14, 0.0155, 0.018, 0.0155, 7, 0.06)
  }
  f.rod(white, [0, 0.03, 0.042 * t], [0, 0.098, 0.083 * t], 0.0175, 7, 0.06, 0.0155)
  f.ball(white, 0, 0.101, 0.0845 * t, 0.0155, 0.017, 0.0155, 7, 0.06)
}

function leg(p: Pattern, side: string, s: Strip) {
  const { f, colour: c } = p
  const up = side + 'UpLeg',
    shin = side + 'Leg',
    foot = side + 'Foot',
    a = c.leg
  const upper = p.at(up, shin).y,
    lower = p.at(shin, foot).y
  const hem = upper * c.hem
  if (s.long) {
    p.bend(up, shin, upper, 0.09 * a)
    f.loft(
      s.shorts,
      0,
      [
        [hem - 0.066, 0.094 * a, 0.104 * a, 0.008, 0.98],
        [hem - 0.03, 0.098 * a, 0.1085 * a, 0.008],
        [hem + 0.03, 0.097 * a, 0.107 * a, 0.008],
        [upper * 0.76, 0.088 * a, 0.096 * a, 0.007, 0.95],
        [upper * 0.9, 0.079 * a, 0.09 * a, 0.006, 1.03],
        [upper, 0.075 * a, 0.087 * a, 0.006, 0.92],
        [upper + 0.04, 0.071 * a, 0.081 * a, 0.002, 1.02],
        [upper + lower * 0.25, 0.072 * a, 0.079 * a, -0.006, 0.95],
        [upper + lower * 0.45, 0.07 * a, 0.077 * a, -0.009, 1.02],
        [upper + lower * 0.68, 0.063 * a, 0.066 * a, -0.006, 0.92],
        [upper + lower * 0.85, 0.061 * a, 0.066 * a, -0.002, 1.03],
        [upper + lower * 0.93, 0.05 * a, 0.054 * a, -0.002, 0.8],
        [upper + lower, 0.042 * a, 0.046 * a, 0, 0.75],
      ],
      16,
      0.94,
      cotton
    )
    // Two stripes down the outside seam of the tracksuit.
    const out = side === 'Left' ? -1 : 1
    for (const z of [-0.014, 0.014])
      f.path(
        s.trim,
        [
          [out * 0.1 * a, hem, z + 0.008],
          [out * 0.089 * a, upper * 0.76, z + 0.007],
          [out * 0.076 * a, upper, z + 0.006],
          [out * 0.073 * a, upper + lower * 0.25, z - 0.006],
          [out * 0.071 * a, upper + lower * 0.45, z - 0.009],
          [out * 0.062 * a, upper + lower * 0.85, z - 0.002],
        ],
        0.0042,
        0.05
      )
  } else {
    legs(p, side, true)
    p.use(shin)
    // Wool socks over a shin pad, held up with a bandage.
    const top = lower * 0.13
    f.loft(
      s.socks,
      0,
      [
        [top, 0.058 * a, 0.061 * a, -0.001, 0.74],
        [top + 0.02, 0.061 * a, 0.067 * a, -0.003],
        [lower * 0.32, 0.063 * a, 0.075 * a, -0.006],
        [lower * 0.43, 0.064 * a, 0.077 * a, -0.009, 0.97],
        [lower * 0.56, 0.057 * a, 0.068 * a, -0.007],
        [lower * 0.7, 0.05 * a, 0.055 * a, -0.002, 0.95],
        [lower * 0.8, 0.044 * a, 0.047 * a, -0.002, 1.03],
        [lower * 0.88, 0.043 * a, 0.046 * a, -0.003, 0.9],
        [lower * 0.95, 0.043 * a, 0.047 * a, -0.001, 1.02],
        [lower + 0.012, 0.043 * a, 0.047 * a, 0, 0.84],
      ],
      16,
      0.95,
      cotton
    )
    for (const [y, hgt, r, col] of [
      [top - 0.006, 0.046, 0.0045, s.turnover],
      [top + 0.012, 0.01, 0.006, s.accent],
    ] as const)
      f.loft(
        col,
        0,
        [
          [y, (0.06 + r) * a, (0.064 + r) * a, -0.002, 0.8],
          [y + hgt * 0.15, (0.062 + r) * a, (0.067 + r) * a, -0.002],
          [y + hgt * 0.85, (0.062 + r) * a, (0.069 + r) * a, -0.003],
          [y + hgt, (0.06 + r * 0.6) * a, (0.067 + r * 0.6) * a, -0.003, 0.78],
        ],
        16,
        0.95,
        cotton
      )
  }
  boot(p, side)
}

const sole = new T.Matrix4().makeRotationFromQuaternion(
  new T.Quaternion().setFromEuler(new T.Euler(shoePitch, 0, Math.PI, 'YXZ')).invert()
)
/** Black leather, white laces, a wet shine and mud on the welt. */
function boot(p: Pattern, side: string) {
  const { f } = p
  const a = p.name === 'Vera' ? 0.883 : p.name === 'Anton' ? 1.015 : 1
  const leather = 0x17161a
  p.use(side + 'Foot', side + 'Leg', (v) => smooth(v.y, -0.034, 0.061), sole)
  f.loft(
    leather,
    0,
    [
      [-0.092, 0.055 * a, 0.126 * a, 0.058 * a, 0.6],
      [-0.082, 0.06 * a, 0.133 * a, 0.06 * a],
      [-0.064, 0.058 * a, 0.131 * a, 0.058 * a, 1.1],
      [-0.048, 0.055 * a, 0.117 * a, 0.047 * a, 1.2],
      [-0.031, 0.051 * a, 0.092 * a, 0.03 * a, 1.1],
      [-0.008, 0.046 * a, 0.07 * a, 0.009 * a, 0.95],
      [0.008, 0.048 * a, 0.063 * a, 0.002 * a, 1.1],
      [0.016, 0.046 * a, 0.059 * a, 0.001 * a, 0.7],
    ],
    20,
    0.8,
    0.3
  )
  f.loft(
    0x2b2520,
    0,
    [
      [-0.099, 0.053 * a, 0.122 * a, 0.058 * a, 0.7],
      [-0.095, 0.061 * a, 0.133 * a, 0.06 * a],
      [-0.086, 0.061 * a, 0.134 * a, 0.06 * a],
    ],
    20,
    0.78,
    0.06
  )
  for (const [x, z] of [
    [-0.03, 0.15],
    [0.03, 0.15],
    [-0.036, 0.1],
    [0.036, 0.1],
    [-0.026, -0.03],
    [0.026, -0.03],
  ])
    f.rod(0xcfc9ba, [x * a, -0.097, z * a], [x * a, -0.112, z * a], 0.0072, 6, 0.3, 0.0055)
  for (let i = 0; i < 4; i++) {
    const t = i / 3
    const z = (0.077 + 0.056 * t) * a,
      y = -0.011 - 0.026 * t
    f.path(
      white,
      [
        [-0.023 * a, y - 0.003, z],
        [0, y + 0.004, z + 0.008],
        [0.023 * a, y - 0.003, z + 0.009],
      ],
      0.0024
    )
  }
  // The laces go twice under the sole, as everybody tied them.
  f.path(
    white,
    [
      [-0.049 * a, -0.05, 0.07 * a],
      [-0.062 * a, -0.082, 0.062 * a],
      [-0.03 * a, -0.101, 0.058 * a],
      [0.03 * a, -0.101, 0.058 * a],
      [0.062 * a, -0.082, 0.062 * a],
      [0.049 * a, -0.05, 0.07 * a],
    ],
    0.0026
  )
}

/** Hand-knitted, with a pompom that somebody's grandmother insisted on. */
function woolHat(p: Pattern, colour: number, trim: number) {
  p.use('Head')
  p.f.loft(
    colour,
    0,
    [
      [0.04, 0.086, 0.106, 0.002, 0.7],
      [0.05, 0.092, 0.113, 0.002],
      [0.078, 0.093, 0.114, 0.002, 0.94],
      [0.088, 0.088, 0.109, 0.002, 0.8],
      [0.12, 0.086, 0.106, -0.002],
      [0.155, 0.069, 0.087, -0.006],
      [0.182, 0.036, 0.046, -0.01, 0.95],
      [0.19, 0.008, 0.01, -0.012],
    ],
    20,
    1,
    -1
  )
  p.f.loft(
    trim,
    0,
    [
      [0.056, 0.0935, 0.1145, 0.002],
      [0.064, 0.0945, 0.1155, 0.002],
      [0.072, 0.0935, 0.1145, 0.002],
    ],
    20,
    1,
    -1
  )
  p.f.ball(trim, 0, 0.205, -0.012, 0.025, 0.024, 0.025, 8, -1)
}

function tailor(mesh: T.SkinnedMesh, s: Strip, distant: boolean) {
  const p = new Pattern(mesh, s.build)
  if (distant) p.f = new DistantCloth()
  p.colour = {
    ...p.colour,
    vest: s.top,
    shorts: s.shorts,
    trim: s.long ? s.shorts : s.trim,
    accent: s.long ? s.shorts : s.accent,
    complexion: s.complexion,
    // Footballers, not boxers.
    width: p.colour.width * 0.93,
    body: p.colour.body * 0.9,
    arm: p.colour.arm * 0.79,
    leg: p.colour.leg * 0.9,
    // Nobody wore them longer.
    hem: s.long ? 0.5 : 0.475,
  }
  jersey(p, s)
  for (const side of ['Left', 'Right']) {
    sleeve(p, side, s)
    leg(p, side, s)
    // Swimming trunks are cut wide. These are cut for running, with
    // daylight between the legs.
    const cut = p.colour
    p.colour = { ...cut, leg: cut.leg * (s.long ? 0.865 : 1.045) }
    trunks(p, side, !s.long, s.long ? 1 : 0.875)
    p.colour = cut
  }
  if (s.hat !== undefined) woolHat(p, s.hat, s.trim)
  return p.finish()
}

const sewn = new Map<string, T.BufferGeometry>()
const heads = new Map<string, T.MeshStandardMaterial>()

/** Same head, other hair. The dye covers brows, beard and moustache too. */
function dyed(source: T.MeshStandardMaterial, dye: number, key: string) {
  let m = heads.get(key)
  if (m) return m
  m = source.clone()
  const tint = { value: new T.Color(dye) }
  m.onBeforeCompile = (s, r) => {
    source.onBeforeCompile.call(source, s, r)
    s.uniforms.uBarber = tint
    s.fragmentShader =
      'uniform vec3 uBarber;\n' +
      s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>`).replace(
        '#include <roughnessmap_fragment>',
        `if(vFabric.x>.075&&vFabric.x<.149){
    float strand=dot(diffuseColor.rgb,vec3(.3,.5,.2));
    diffuseColor.rgb=uBarber*(.35+1.9*sqrt(strand));
  }
  #include <roughnessmap_fragment>`
      )
  }
  m.customProgramCacheKey = () => 'hagi-barber'
  heads.set(key, m)
  return m
}

/** Short, tight, nearly black curls, longer at the back of the neck. */
function curls(body: T.SkinnedMesh, weave: T.Texture) {
  const centre = new T.Vector3(0, 0.056, -0.002)
  const radius = scalp(body, centre)
  let seed = 10101989
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const locks = new Locks(centre)
  const root = new T.Vector3(),
    flow = new T.Vector3(),
    side = new T.Vector3(),
    tint = new T.Color()
  const golden = Math.PI * (3 - Math.sqrt(5))
  const count = 820
  for (let i = 0; i < count; i++) {
    const y = 1 - 1.5 * ((i + 0.5) / count)
    const a = i * golden + 0.4 * (rand() - 0.5)
    const s = Math.sqrt(Math.max(0, 1 - y * y))
    root.set(s * Math.sin(a), y, s * Math.cos(a))
    const r = radius(root)
    if (!r) continue
    const top = smooth(root.y, 0.2, 0.8),
      nape = 1 - smooth(root.y, -0.35, 0.1),
      ahead = smooth(root.z, 0.3, 0.8)
    // Every curl goes its own way, but on the whole away from the crown.
    flow.set(rand() - 0.5, rand() - 0.62 + 0.3 * ahead * (1 - top), rand() - 0.5 + 0.45 * ahead - 0.3 * nape)
    flow.addScaledVector(root, -flow.dot(root)).normalize()
    side.crossVectors(root, flow)
    const long = (0.026 + 0.017 * rand()) * (1 + 0.3 * top + 0.35 * nape - 0.25 * ahead * (1 - top))
    const lift = (0.01 + 0.011 * rand()) * (0.62 + 0.75 * top + 0.4 * nape)
    const coil = (0.0065 + 0.0045 * rand()) * (rand() < 0.5 ? -1 : 1)
    const phase = rand() * tau
    const path = Array.from({ length: 5 }, (_, j) => {
      const t = j / 4
      const turn = (long * t) / r
      const swing = (coil * Math.sin(t * 5.6 + phase)) / r
      const d = new T.Vector3()
        .copy(root)
        .multiplyScalar(Math.cos(turn))
        .addScaledVector(flow, Math.sin(turn))
        .addScaledVector(side, swing)
        .normalize()
      return d.multiplyScalar(r - 0.003 + lift * Math.sin(Math.min(1, 0.12 + t * 0.95) * Math.PI * 0.82))
    })
    tint.setHex(0x1c120d).multiplyScalar(0.8 + 0.5 * rand())
    locks.add({
      path,
      half: 0.0036 + 0.0026 * rand(),
      taper: (t) => (0.5 + 0.5 * smooth(t, 0, 0.3)) * Math.sqrt(Math.max(0.05, 1 - t ** 3)),
      tint,
      shade: 0.8 + 0.4 * rand(),
      phase,
    })
  }
  return locks.build('Hagi · bucle', weave).mesh
}

/** A whole player for `makePerson`: cut once, shared by every man in the
 * same shirt number. */
export function player(body: Kit['body'], strip: Strip, size: { height?: number; width?: number } = {}): Kit {
  const id = body + JSON.stringify(strip)
  return {
    body,
    ...size,
    dress({ actor, near, far, weave }) {
      const cloth = fabric(weave)
      const head =
        strip.dye === undefined ? undefined : dyed(near.material as T.MeshStandardMaterial, strip.dye, id)
      near.geometry = summer(near, near.geometry)
      near.updateMorphTargets()
      if (far) far.geometry = summer(far, far.geometry, near.name)
      for (const [mesh, distant] of [
        [near, false],
        [far, true],
      ] as const) {
        if (!mesh) continue
        if (head) mesh.material = head
        const key = id + distant
        let geo = sewn.get(key)
        if (!geo) sewn.set(key, (geo = tailor(near, strip, distant)))
        const layer = new T.SkinnedMesh(geo, cloth)
        layer.bind(near.skeleton, near.bindMatrix)
        layer.name = 'Echipament' + (distant ? ' · departe' : '')
        layer.castShadow = layer.receiveShadow = true
        layer.boundingSphere = near.boundingSphere
        mesh.add(layer)
      }
      if (strip.curls) actor.getObjectByName('Head')!.add(curls(near, weave))
      if (strip.child) actor.getObjectByName('Head')!.scale.setScalar(1.17)
      // Portraits at the ball, cheap men on the goal line.
      const lod = near.parent
      if (lod instanceof T.LOD) lod.levels[1].distance = 27
    },
  }
}

const olive = 0xb97b56
export const hagi = player(
  'commuter',
  {
    build: 'Anton',
    complexion: olive,
    top: 0xf2b90d,
    trim: 0x1d3f9c,
    accent: 0xc2272d,
    shorts: 0x1c3c98,
    socks: 0xb92229,
    turnover: 0xf2b90d,
    number: '10',
    ink: 0x1b347f,
    captain: true,
    dye: 0x1a110c,
    curls: true,
  },
  { height: 0.985, width: 1.02 }
)
export const goalkeeper = player(
  'anton',
  {
    build: 'Anton',
    complexion: 0xc08a68,
    top: 0x2e7d55,
    trim: 0x15181d,
    accent: 0xe8e2d2,
    shorts: 0x17191f,
    long: true,
    socks: 0x17191f,
    turnover: 0x17191f,
    number: '1',
    ink: white,
    gloves: true,
    dye: 0x3a2518,
  },
  { height: 1.045, width: 1.03 }
)
const workers = { build: 'Anton', top: 0xe9e4d6, hoop: 0x27549a, trim: 0x27549a, accent: 0xe9e4d6 } as const
const lads: [Kit['body'], number, number, number, string, number, number][] = [
  ['commuter', 0x4a3020, 0xbf7c57, 1.0, '4', 0x27407c, 1.0],
  ['nicu', 0x2b1b12, 0xc08a68, 1.03, '5', 0x27407c, 1.02],
  ['anton', 0x57402c, 0xb87e5c, 0.99, '2', 0x27407c, 1.05],
  ['commuter', 0x7a5a37, 0xc78d69, 1.045, '6', 0x27407c, 0.98],
  ['nicu', 0x3b2a1d, 0xb87e5c, 0.965, '3', 0x27407c, 1.0],
]
/** The wall: five men from the machine-tool plant. */
export const wallMen = lads.map(([body, dye, complexion, height, number, shorts, width]) =>
  player(
    body,
    {
      ...workers,
      complexion,
      dye,
      number,
      shorts,
      socks: 0xe9e4d6,
      turnover: 0x27549a,
      ink: 0x1d3a72,
    },
    { height, width }
  )
)
const tracksuits = [
  [0x9c2f36, 0xe9e4d6, 0x2f4f86],
  [0x2f5f8f, 0xf0c343, 0xa83232],
  [0x4d7a4a, 0xe9e4d6, 0xc77a2c],
  [0x7a3f77, 0xf0c343, 0x2d6e72],
  [0x365a9c, 0xe9e4d6, 0xb83a32],
] as const
/** Four kids at the north goal and the ball boy behind the south one. */
export const youngsters = tracksuits.map(([top, trim, hat], i) =>
  player(
    'commuter',
    {
      build: 'Anton',
      complexion: 0xc98d6b,
      top,
      trim,
      accent: trim,
      shorts: top,
      long: true,
      socks: top,
      turnover: top,
      hat,
      child: true,
      dye: [0x3a2517, 0x6b4a2b, 0x2a1b12, 0x8a6437, 0x3a2517][i],
    },
    { height: [0.79, 0.84, 0.76, 0.82, 0.86][i], width: [0.8, 0.83, 0.79, 0.82, 0.84][i] }
  )
)
