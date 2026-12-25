import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import type { Pattern } from '../boxing/cut.ts'
import type { Band, P } from '../forms.ts'

const { smoothstep: smooth, lerp, clamp } = MathUtils
const tau = Math.PI * 2

export interface Colours {
  jacket: number
  yoke: number
  trousers: number
  collar: number
  /** Three stripes, front to back. */
  stripes: readonly [number, number, number]
}
/** The federation's white and royal blue, with the flag down every seam. */
export const national: Colours = {
  jacket: 0xeee8d8,
  yoke: 0x2c4a7c,
  trousers: 0x2a4470,
  collar: 0x263d66,
  stripes: [0xb23a30, 0xdcae45, 0x2c4a7c],
}
export const cotton = 0.09
const knit = 0.05

/** Gym slippers: thin canvas on a chamois sole, soft enough to point.
 * The sole is this far below the ankle when standing flat. */
export const slipperPitch = -1.005
export const slipperDrop = 0.094
const sole = new Matrix4().makeRotationFromQuaternion(
  new Quaternion().setFromEuler(new Euler(slipperPitch, 0, Math.PI, 'YXZ')).invert()
)
export function slippers(p: Pattern, side: string, a: number, color = 0xe9e2d0) {
  const { f } = p
  const leg = side + 'Leg',
    foot = side + 'Foot'
  const drop = slipperDrop / a
  p.use(foot, leg, (v) => smooth(v.y, -0.03, 0.05), sole)
  const s = (y: number, w: number, l: number, z: number, light = 1): Band => [
    -drop * a + y * a,
    w * a,
    l * a,
    z * a,
    light,
  ]
  f.loft(
    color,
    0,
    [
      s(0.004, 0.034, 0.108, 0.05, 0.7),
      s(0.01, 0.041, 0.119, 0.051, 0.86),
      s(0.02, 0.0435, 0.122, 0.05),
      s(0.034, 0.042, 0.115, 0.044),
      s(0.046, 0.039, 0.097, 0.028, 1.02),
      s(0.057, 0.036, 0.074, 0.008, 0.97),
      s(0.066, 0.035, 0.06, -0.004, 0.86),
      s(0.071, 0.033, 0.054, -0.006, 0.6),
    ],
    22,
    0.86,
    0.07
  )
  f.loft(
    0xb99a6c,
    0,
    [s(0, 0.034, 0.108, 0.05, 0.6), s(0.003, 0.0395, 0.117, 0.051, 0.8), s(0.009, 0.041, 0.119, 0.051, 0.9)],
    22,
    0.86,
    0.02
  )
  // A short white sock, from inside the slipper to well up the trouser leg:
  // the hem ends above the ankle and rides higher when the foot points.
  f.loft(
    0xf1ece1,
    0,
    [
      s(0.05, 0.0315, 0.052, -0.004, 0.62),
      s(0.071, 0.0305, 0.047, -0.007, 0.84),
      s(0.09, 0.0305, 0.0425, -0.009),
      s(0.113, 0.032, 0.041, -0.01, 0.97),
      s(0.138, 0.0335, 0.041, -0.009, 0.86),
      s(0.172, 0.0355, 0.042, -0.006, 0.6),
    ],
    18,
    0.95,
    knit
  )
  // Elastic over the instep.
  f.path(
    0xd8cfb9,
    [
      [-0.037 * a, (0.046 - drop) * a, 0.03 * a],
      [0, (0.067 - drop) * a, 0.052 * a],
      [0.037 * a, (0.046 - drop) * a, 0.03 * a],
    ],
    0.0055 * a
  )
  p.use(leg)
  const end = p.at(leg, foot).y
  return end
}

/** One leg from the seat to the ankle, with a stripe down the outside. */
export function trousers(p: Pattern, side: string, c: Colours, loose = 1) {
  const { f, colour: k } = p
  const a = k.leg * loose
  const hips = p.at('Spine2', 'Hips')
  const up = side + 'UpLeg',
    leg = side + 'Leg',
    foot = side + 'Foot',
    sign = side === 'Left' ? 1 : -1
  const upper = p.at(up, leg).y,
    lower = p.at(leg, foot).y
  const drop = upper * 0.5
  const toLeg = p.frame(up, 'Spine2'),
    fromLeg = p.frame('Spine2', up)
  const v = new Vector3()
  const female = p.name === 'Vera'
  const waist = k.width * (female ? 0.15 : 0.166) + 0.007
  const depth = k.body * (female ? 0.118 : 0.132) + 0.007
  const w = 0.086 * a,
    d = 0.099 * a
  const pelvis = p.frame('Hips', 'Spine2')
  const onHips = () =>
    p.use(
      'Hips',
      up,
      (pos: Vector3) => {
        const y = v.copy(pos).applyMatrix4(toLeg).y
        const hem = drop - 0.03
        return smooth(y, -0.02, hem) * Math.max(smooth(Math.abs(pos.x), 0, 0.072), smooth(y, 0.084, hem))
      },
      pelvis
    )
  onHips()
  const power = (u: number) => Math.sign(u) * Math.abs(u) ** 0.9
  const seat = (u: number, t: number, lift = 0): P => {
    const q = u * Math.PI * 1.5
    const b = 2 * (q - Math.PI)
    const outside = u <= 2 / 3
    const x0 = outside ? waist * power(Math.sin(q)) : 0
    const base = hips.y + 0.066
    const y0 = outside ? base : base - 0.186 * Math.sin(b)
    const z0 = hips.z + (outside ? power(Math.cos(q)) : -Math.cos(b)) * depth
    const angle = (u - 1 / 3) * tau
    const x = -sign * (w + lift) * power(Math.cos(angle))
    const z = 0.006 - (d + lift) * power(Math.sin(angle))
    v.set(x, drop, z).applyMatrix4(fromLeg)
    const fold = Math.sin(Math.PI * t)
    const spread = (outside ? Math.sin(q) : 0) * fold
    const middle = (outside ? Math.cos(q) : -Math.cos(b)) * fold
    // The seat is fuller behind, and a crease runs in from the hip.
    const full = middle < 0 ? 0.03 : 0.008
    const crease = 0.0035 * Math.sin(t * 13 + u * 21) * fold * smooth(t, 0.1, 0.5)
    return [
      lerp(sign * x0, v.x, t) + sign * ((female ? 0.021 : 0.014) * spread + lift * Math.sin(q) * (1 - t) + crease),
      lerp(y0, v.y, t),
      lerp(z0, v.z, t) + full * middle + crease,
    ]
  }
  f.patch(
    c.trousers,
    30,
    12,
    (i, j) => seat(i / 30, j / 12),
    knit,
    (i, j) => 0.97 + 0.045 * Math.sin(i * 1.3 + j * 1.9)
  )
  const width = 0.13
  c.stripes.forEach((color, s) => {
    const seam = (i: number) => 1 / 3 + ((s - 1.5 + i) * width) / tau
    f.patch(color, 1, 12, (i, j) => seat(seam(i), j / 12, 0.0018), cotton)
  })
  // Knitted cloth hangs from the knee and gathers at the ankle.
  p.bend(up, leg, upper, 0.078 * k.leg)
  const n = 26,
    m = 24
  const calf: [number, number, number, number][] = [
    // Share of the way down, half width, half depth, set back.
    [0, 0.086, 0.099, 0.006],
    [0.12, 0.083, 0.094, 0.007],
    [0.27, 0.075, 0.084, 0.008],
    [0.4, 0.068, 0.078, 0.007],
    [0.48, 0.066, 0.076, 0.004],
    [0.58, 0.066, 0.076, -0.004],
    [0.7, 0.066, 0.078, -0.011],
    [0.84, 0.06, 0.068, -0.009],
    [0.94, 0.055, 0.06, -0.005],
    [0.985, 0.05, 0.055, -0.003],
    [1, 0.044, 0.05, -0.003],
  ]
  const from = drop - 0.012,
    to = upper + lower - 0.028
  const ring = (t: number) => {
    let i = 1
    while (i < calf.length - 1 && calf[i][0] < t) i++
    const [p0, p1] = [calf[i - 1], calf[i]]
    const s = clamp((t - p0[0]) / (p1[0] - p0[0]), 0, 1)
    const e = s * s * (3 - 2 * s)
    return [lerp(p0[1], p1[1], e) * a, lerp(p0[2], p1[2], e) * a, lerp(p0[3], p1[3], e)]
  }
  const tube = (angle: number, t: number, lift = 0): P => {
    const [rx, rz, back] = ring(t)
    // Folds bunch behind the knee and above the cuff, never on the shin.
    const knee = Math.exp(-(((t - 0.49) / 0.09) ** 2)),
      cuff = smooth(t, 0.72, 0.95)
    const behind = 0.5 - 0.5 * Math.sin(angle)
    const fold =
      (0.0042 * knee * behind + 0.0036 * cuff) * Math.sin(t * 118 + 1.4 * Math.sin(angle * 2 + t * 9)) +
      0.0022 * Math.sin(angle * 5 + t * 17)
    return [
      (rx + fold + lift) * power(Math.cos(angle)),
      lerp(from, to, t),
      back + (rz + fold + lift) * power(Math.sin(angle)),
    ]
  }
  f.patch(
    c.trousers,
    m,
    n * 2,
    (i, j) => tube((-i / m) * tau, j / (n * 2)),
    knit,
    (_, j) => (j > n * 2 - 2 ? 0.7 : 0.98)
  )
  // The outer side of either leg is −X of the thigh bone on the left.
  const out = sign > 0 ? Math.PI : 0
  c.stripes.forEach((color, s) => {
    const at = (i: number) => out + sign * ((s - 1.5) * width + i * width) * 1
    f.patch(color, 1, n * 2, (i, j) => tube(sign > 0 ? at(1 - i) : at(i), j / (n * 2), 0.0016), cotton)
  })
}

const letters: Record<string, string> = {
  R: '600002122130 3162',
  O: '01105061521201',
  M: '6000410262',
  Â: '6010011262 3032 7a7b7c',
  N: '60006202',
  I: '0161',
  A: '6010011262 3032',
}
/** Zipped jacket: white body, blue yoke, the flag across the chest. */
export function jacket(p: Pattern, c: Colours) {
  const { f, colour: k } = p
  const h = p.at('Spine2', 'Neck').y
  const hip = p.at('Spine2', 'Hips')
  const arm = p.at('Spine2', 'LeftArm')
  const female = p.name === 'Vera'
  const low = hip.y - 0.012
  const waist = k.width * (female ? 0.158 : 0.18)
  const girth = k.body * (female ? 0.132 : 0.142)
  const chest = arm.x + 0.006
  const centre = (y: number) => lerp(hip.z, 0.018, smooth(y, hip.y, 0.1))
  const shoulder = (x: number) => h * (1.03 - 0.12 * smooth(Math.abs(x), 0.2, 0.97))
  // The hem has to clear the gathered top of the trousers all the way round.
  const hem = k.width * (female ? 0.15 : 0.166) + 0.031,
    seat = k.body * (female ? 0.118 : 0.132) + 0.034
  const radius = (y: number) =>
    lerp(lerp(hem, waist, smooth(y, low + 0.045, low + 0.17)), chest, smooth(y, low + 0.12, h * 0.55))
  const depthOf = (y: number) =>
    lerp(
      lerp(seat, girth * 0.95, smooth(y, low + 0.045, low + 0.17)),
      (female ? 0.146 : 0.144) * k.body,
      smooth(y, low + 0.12, h * 0.4)
    )
  const point = (u: number, y: number, lift = 0): P => {
    const x = Math.sin(u),
      z = Math.cos(u)
    const high = smooth(y, 0.5 * h, shoulder(x))
    const slack = 1 - smooth(y, low + 0.02, 0.09)
    const gather = 1 - smooth(y, low, low + 0.035)
    const fold =
      (0.0052 * Math.sin(u * 9 + y * 31) + 0.0038 * Math.sin(u * 15 - y * 47)) * slack * (1 - gather) +
      0.004 * Math.exp(-(((y - low - 0.055) / 0.03) ** 2)) -
      0.006 * gather +
      0.003 * Math.sin(u * 5 + y * 22) * smooth(y, 0, h * 0.4) * (1 - high)
    const brim = Math.sqrt(Math.max(0, 1 - high ** 3))
    // The yoke rounds over before it meets the sleeve, so no corner stands on the shoulder.
    return [
      x * ((radius(y) + fold) * (1 - 0.09 * high ** 3) + lift),
      y,
      centre(y) - 0.012 * high + z * (depthOf(y) * brim + fold * brim + lift),
    ]
  }
  const blend = (v: { y: number }) => 1 - smooth(v.y, hip.y, 0.03)
  p.use('Spine2', 'Hips', blend)
  const around = 44
  const angle = (i: number) => tau * (i / around - 0.25)
  const band = (
    lo: (u: number) => number,
    hi: (u: number) => number,
    rows: number,
    color: number,
    finish = cotton,
    lift = 0
  ) =>
    f.patch(
      color,
      around,
      rows,
      (i, j) => point(angle(i), lerp(lo(angle(i)), hi(angle(i)), j / rows), lift),
      finish
    )
  const top = (u: number) => shoulder(Math.sin(u))
  const waistband = low + 0.036
  const flat = (y: number) => () => y
  band(flat(low), flat(waistband), 3, c.collar, knit)
  const a = h * 0.14,
    b = h * 0.5
  band(flat(waistband), flat(a), 12, c.jacket)
  const t = (b - a) / 3
  ;[c.stripes[2], c.stripes[1], c.stripes[0]].forEach((color, i) =>
    band(flat(a + t * i * 0.62), flat(a + t * (i + 1) * 0.62), 1, color)
  )
  band(flat(a + t * 1.86), flat(b + 0.012), 3, c.jacket)
  band(flat(b + 0.012), top, 9, c.yoke)
  // Zip, from the waistband to the open collar.
  const zip = (y: number, x: number): P => {
    const q = point(Math.asin(clamp(x / radius(y), -1, 1)), y, 0.0022)
    return q
  }
  f.patch(0x9aa0a0, 1, 26, (i, j) => zip(lerp(low, h * 0.93, j / 26), (0.5 - i) * -0.009), 0.62)
  for (const s of [-1, 1])
    f.patch(
      0xd7d1c0,
      1,
      26,
      (i, j) => zip(lerp(low, h * 0.93, j / 26), s * 0.0085 + (i - 0.5) * 0.007),
      cotton,
      () => 0.86
    )
  // Lettering across the shoulders, read from behind.
  const text = 'ROMÂNIA'
  const cell = (0.225 * k.width) / text.length
  for (let i = 0; i < text.length; i++)
    for (const line of letters[text[i]].split(' ')) {
      if (line.startsWith('7a')) {
        const x = -(i + 0.5 - text.length / 2) * cell
        const y = h * 0.62 + cell * 0.72
        const at = (dx: number, dy: number): P => {
          const q = point(Math.PI - Math.asin(clamp((x + dx) / radius(y), -1, 1)), y + dy, 0.003)
          return q
        }
        f.rod(0xf3ecd8, at(-0.007, -0.004), at(0, 0.004), 0.0021, 5)
        f.rod(0xf3ecd8, at(0, 0.004), at(0.007, -0.004), 0.0021, 5)
        continue
      }
      for (let j = 2; j < line.length; j += 2) {
        const at = (n: number): P => {
          const x = -(i + 0.5 - text.length * 0.5 + (+line[n + 1] - 1) * 0.31) * cell
          const y = h * 0.62 + (3 - +line[n]) * cell * 0.19
          return point(Math.PI - Math.asin(clamp(x / radius(y), -1, 1)), y, 0.003)
        }
        f.rod(0xf3ecd8, at(j - 2), at(j), cell * 0.075, 5)
      }
    }
  // Stand-up collar, turned down and open at the throat.
  p.use('Neck', 'Spine2', (v) => 1 - smooth(v.y, -0.07, 0.03))
  const r = female ? 0.058 : 0.067
  const fold = (u: number, t: number): P => {
    const q = (u - 0.5) * tau * 0.84 + Math.PI
    const open = Math.abs(u - 0.5) * 2
    const y = lerp(-0.075, 0.018 - 0.03 * open ** 3, t)
    const rr = r + 0.011 + 0.012 * (1 - t) + 0.007 * t * open + (t > 0.94 ? 0.004 : 0)
    return [Math.sin(q) * rr, y, 0.008 + 0.012 * (1 - t) + Math.cos(q) * rr * 1.08]
  }
  f.patch(c.collar, 30, 6, (i, j) => fold(i / 30, j / 6), knit)
  f.patch(
    c.collar,
    30,
    6,
    (i, j) => {
      const [x, y, z] = fold(1 - i / 30, j / 6)
      return [x * 0.93, y, 0.008 + (z - 0.008) * 0.93]
    },
    knit,
    () => 0.72
  )
}

/** The throat inside an open collar. */
export function neck(p: Pattern, r: number) {
  const { f, colour: c } = p
  p.use('Neck', 'Spine2', (v) => 1 - smooth(v.y, -0.072, 0.021))
  f.loft(
    c.complexion,
    0,
    [
      [-0.104, r + 0.009, r + 0.017, 0.032, 0.9],
      [-0.066, r + 0.016, r + 0.012, 0.027, 0.95],
      [-0.034, r + 0.01, r + 0.007, 0.016, 0.95],
      [-0.004, r + 0.001, r + 0.002, 0.011, 0.94],
      [0.037, r - 0.003, r - 0.004, 0.01, 0.88],
      [0.075, r - 0.009, r - 0.008, 0.005, 0.72],
    ],
    24,
    1,
    -6
  )
}

/** A raglan sleeve with the three stripes from the collar to the cuff. */
export function sleeve(p: Pattern, side: string, c: Colours) {
  const { f, colour: k } = p
  const arm = side + 'Arm',
    elbow = side + 'ForeArm',
    hand = side + 'Hand'
  const upper = p.at(arm, elbow).y,
    lower = p.at(elbow, hand).y
  const a = k.arm
  const sign = side === 'Left' ? 1 : -1
  p.bend(arm, elbow, upper, 0.05 * a)
  const profile: [number, number, number, number][] = [
    [-0.066 * a, 0.01, 0.01, 0],
    [-0.056 * a, 0.036, 0.042, 0],
    [-0.036 * a, 0.053, 0.061, 0],
    [-0.004 * a, 0.064, 0.073, 0],
    [0.04, 0.069, 0.078, 0],
    [upper * 0.42, 0.069, 0.076, 0.001],
    [upper * 0.7, 0.064, 0.07, 0.002],
    [upper * 0.93, 0.058, 0.063, -0.001],
    [upper, 0.057, 0.064, -0.003],
    [upper + 0.03, 0.057, 0.062, 0],
    [upper + lower * 0.3, 0.056, 0.059, 0.003],
    [upper + lower * 0.6, 0.051, 0.053, 0.002],
    [upper + lower * 0.8, 0.047, 0.049, 0.001],
    [upper + lower * 0.88, 0.045, 0.047, 0],
  ]
  const rows = 40
  const first = profile[0][0],
    last = profile[profile.length - 1][0]
  const at = (angle: number, t: number, lift = 0): P => {
    const y = lerp(first, last, t ** 0.92)
    let i = 1
    while (i < profile.length - 1 && profile[i][0] < y) i++
    const [q, r] = [profile[i - 1], profile[i]]
    const s = clamp((y - q[0]) / (r[0] - q[0]), 0, 1)
    const e = i < 4 ? s : s * s * (3 - 2 * s)
    const bend = Math.exp(-(((y - upper) / 0.055) ** 2)),
      cuff = smooth(y, upper + lower * 0.5, last)
    const wrinkle =
      (0.0036 * bend + 0.0036 * cuff + 0.001) *
      Math.sin(y * 210 + 1.6 * Math.sin(angle * 2 + y * 15)) *
      smooth(y, 0, 0.05)
    const w = lerp(q[1], r[1], e) * a + wrinkle + lift,
      d = lerp(q[2], r[2], e) * a + wrinkle + lift
    // The cap leans in over the joint, so it grows out of the yoke instead of sitting beside it.
    const inset = sign * 0.017 * a * (1 - smooth(y, -0.05, 0.09))
    return [w * Math.cos(angle) + inset, y, lerp(q[3], r[3], e) + d * Math.sin(angle)]
  }
  const cap = 8
  f.patch(c.yoke, 22, cap, (i, j) => at((-i / 22) * tau, j / rows), cotton)
  f.patch(
    c.jacket,
    22,
    rows - cap,
    (i, j) => at((-i / 22) * tau, (j + cap) / rows),
    cotton,
    (_, j) => 0.99 + 0.02 * Math.sin(j * 2.1)
  )
  const wide = 0.24
  // Outside of the arm, seen with the arms down. Same rows as the cloth, so they crease together.
  c.stripes.forEach((color, s) => {
    const mid = sign > 0 ? Math.PI : 0
    const q = (i: number) => mid + sign * ((s - 1.5) * wide + i * wide)
    f.patch(color, 2, rows - 3, (i, j) => at(sign > 0 ? q(1 - i / 2) : q(i / 2), (j + 3) / rows, 0.0022), cotton)
  })
  p.use(elbow)
  const y = lower
  f.loft(
    c.collar,
    0,
    [
      [y * 0.86, 0.046 * a, 0.048 * a, 0, 0.9],
      [y * 0.875, 0.047 * a, 0.049 * a],
      [y * 0.93, 0.041 * a, 0.043 * a],
      [y * 0.985, 0.036 * a, 0.038 * a, 0, 0.95],
      [y * 0.995, 0.031 * a, 0.033 * a, 0, 0.6],
    ],
    18,
    0.96,
    knit
  )
}
