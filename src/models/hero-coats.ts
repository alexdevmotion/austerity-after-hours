import * as T from 'three'
import { Forms, type P, type Band } from './forms.ts'
import type { Coat } from './unirea.ts'

const cream = 0xf5e4bd
const chalk = 0xe6e1d1
const dark = 0x2d2726
const brass = 0xcb9650
const cherry = 0x9d2933
const frost = 0x86a8bd
const leather = 0x704128
const blue = 0x345d8b
const teal = 0x166c76
const wine = 0x681b32
const smooth = T.MathUtils.smoothstep

/** The hero GLB is quantized in its own bind space. Retain the actual
 * shoulder and waist measurements of that model, including its forward
 * pitch at the hip. Each row is height, width, depth and centre line. */
function cut(id: Coat) {
  const wool = id === 'cojoc'
  const sport = id === 'trening'
  const short = sport || id === 'tribuna'
  const hem = wool ? -0.029 : short ? (sport ? 0.137 : 0.103) : 0.052
  const broad = wool ? 0.017 : short ? 0.008 : 0
  const r = short ? 0.187 : 0.224 + broad
  const d = short ? 0.157 : 0.167 + broad
  const rows: Band[] = [
    [hem, r - 0.009, d - 0.007, -0.039, 0.68],
    [hem + 0.008, r, d, -0.039, 0.85],
    [hem + 0.033, r + 0.002, d + 0.003, -0.039, 0.94],
    [hem + 0.059, r + 0.009, d + 0.004, -0.037, 0.87],
    [0.218, 0.213 + broad, 0.176 + broad, -0.035],
    [0.261, 0.216 + broad, 0.178 + broad, -0.035, 0.97],
    [0.312, 0.21 + broad, 0.18 + broad, -0.038, 0.94],
    [0.36, 0.215 + broad, 0.183 + broad, -0.037],
    [0.436, 0.224 + broad, 0.183 + broad, -0.036],
    [0.496, 0.229 + broad, 0.181 + broad, -0.04],
    [0.549, 0.225 + broad, 0.179 + broad, -0.046],
    [0.598, 0.232 + broad, 0.169 + broad, -0.052],
    [0.636, 0.231 + broad, 0.15 + broad, -0.051],
    [0.668, 0.219 + broad, 0.133 + broad, -0.047],
    [0.692, 0.191 + broad, 0.114 + broad, -0.042],
    [0.708, 0.158 + broad, 0.103 + broad, -0.04],
    [0.718, 0.096, 0.094, -0.046, 0.81],
  ]
  const power = 0.862
  function section(y: number) {
    const j = rows.findIndex((row) => row[0] >= y)
    if (j === 0) return rows[0]
    if (j < 0) return rows[rows.length - 1]
    const from = rows[j - 1],
      to = rows[j]
    const t = (y - from[0]) / (to[0] - from[0])
    const line = (i: number) => T.MathUtils.lerp(from[i]!, to[i]!, t)
    return [y, line(1), line(2), line(3)] as Band
  }
  function at(x: number, y: number, face = 1, extra = 0.004): P {
    const [, w, d, z] = section(y)
    const a = 2 / power
    const radius = d * Math.pow(Math.max(0.001, 1 - Math.pow(Math.abs(x) / w, a)), 1 / a)
    return [x, y, z! + face * (radius + extra)]
  }
  function band(f: Forms, c: number, from: number, to: number, finish = 0, offset = 0) {
    const row = (y: number, delta: number): Band => {
      const [, w, d, z] = section(y)
      return [y, w + delta + offset, d + delta + offset, z]
    }
    f.loft(
      c,
      0,
      [row(from, 0.002), row(from + 0.004, 0.007), row(to - 0.004, 0.007), row(to, 0.002)],
      32,
      power,
      finish
    )
  }
  return { rows, hem, power, at, band }
}
type Pattern = ReturnType<typeof cut>

function fasten(f: Forms, p: Pattern, low: number, high: number, zip = false) {
  const seam = (x: number, offset: number) =>
    Array.from({ length: 15 }, (_, j) => p.at(x, low + ((high - low) * j) / 14, 1, offset))
  if (zip) {
    f.path(dark, seam(0, 0.006), 0.008)
    f.path(chalk, seam(0, 0.014), 0.003, 0.41)
    const [x, y, z] = p.at(0, high, 1, 0.021)
    f.box(brass, x, y - 0.009, z, 0.012, 0.033, 0.007, 0.5)
    f.box(dark, x, y - 0.017, z + 0.004, 0.006, 0.009, 0.002)
  } else {
    f.path(dark, seam(-0.013, 0.003), 0.003)
    for (let i = 0; i < 5; i++) {
      const y = high - ((high - low - 0.031) * i) / 4
      const [x, , z] = p.at(0.002, y)
      f.rod(dark, [x, y, z], [x, y, z + 0.004], 0.012, 10)
      f.rod(brass, [x, y, z + 0.004], [x, y, z + 0.007], 0.008, 10, 0.5)
    }
  }
}

function pockets(f: Forms, p: Pattern, trim: number) {
  for (const s of [-1, 1]) {
    const a = p.at(s * 0.09, 0.221, 1, 0.009)
    const b = p.at(s * 0.169, 0.311, 1, 0.009)
    f.rod(trim, a, b, 0.012, 8)
    f.rod(dark, [a[0], a[1], a[2] + 0.01], [b[0], b[1], b[2] + 0.01], 0.0025, 5)
  }
}

/** Short dressed sheepskin with hand-set toggles, turned edges and
 * blanket-stitch rosettes at the back. */
function cojoc(f: Forms, p: Pattern) {
  const fur = 0xf2d49a
  const cord = 0x723522
  p.band(f, fur, p.hem, p.hem + 0.049, -3)
  p.band(f, leather, p.hem + 0.048, p.hem + 0.061)
  f.loft(
    fur,
    0,
    [
      [0.573, 0.117, 0.141, -0.009, 0.69],
      [0.606, 0.156, 0.168, -0.018, 0.85],
      [0.639, 0.177, 0.173, -0.024],
      [0.671, 0.182, 0.171, -0.028],
      [0.702, 0.163, 0.161, -0.034],
      [0.724, 0.141, 0.138, -0.032],
      [0.739, 0.124, 0.125, -0.029, 0.92],
      [0.735, 0.109, 0.107, -0.026, 0.84],
    ],
    34,
    0.9,
    -3
  )
  for (const s of [-1, 1]) {
    const edge = (x: number, offset: number) =>
      Array.from({ length: 16 }, (_, i) => p.at(s * x, 0.025 + i * 0.0375, 1, offset))
    f.path(fur, edge(0.014, 0.007), 0.021, -3)
    f.path(cord, edge(0.043, 0.008), 0.004)
    f.path(
      leather,
      Array.from({ length: 12 }, (_, i) => p.at(s * (0.139 - 0.038 * Math.sin(i * 0.27)), 0.064 + i * 0.048, -1)),
      0.003
    )
    for (let i = 0; i < 10; i++) {
      const y = 0.067 + i * 0.051
      const dot = (x: number, dy = 0) => p.at(s * x, y + dy, 1, 0.006)
      f.path(
        i % 2 ? cord : leather,
        [dot(0.064, -0.018), dot(0.078), dot(0.064, 0.018), dot(0.05), dot(0.064, -0.018)],
        0.0026
      )
      f.ball(cream, ...dot(0.064), 0.004, 0.005, 0.004, 6)
    }
  }
  for (const y of [0.133, 0.248, 0.363, 0.478, 0.56]) {
    const [, , z] = p.at(0, y, 1, 0.031)
    f.rod(dark, [-0.061, y, z - 0.014], [0.061, y, z - 0.014], 0.006, 6)
    f.rod(leather, [-0.025, y - 0.018, z + 0.001], [-0.021, y + 0.018, z + 0.001], 0.009, 7, 0.14)
  }
  const flower = (x: number, y: number, r: number) => {
    const rosette = Array.from({ length: 33 }, (_, i) => {
      const a = (i * Math.PI) / 16
      const d = r * (i % 4 === 0 ? 1 : i % 4 === 2 ? 0.33 : 0.63)
      return p.at(x + Math.sin(a) * d, y + Math.cos(a) * d, -1, 0.007)
    })
    f.path(cord, rosette, 0.0038)
    f.ball(cream, ...p.at(x, y, -1, 0.008), 0.011, 0.011, 0.004, 9)
  }
  flower(0, 0.468, 0.054)
  for (const s of [-1, 1]) flower(s * 0.071, 0.49, 0.032)
  for (const y of [0.389, 0.544]) {
    f.path(
      leather,
      Array.from({ length: 21 }, (_, i) => p.at((i - 10) * 0.018, y + (0.045 * Math.abs(i - 10)) / 10, -1)),
      0.004
    )
  }
}

function factory(f: Forms, p: Pattern) {
  p.band(f, 0x243b59, p.hem + 0.008, p.hem + 0.023)
  fasten(f, p, p.hem + 0.024, 0.527)
  f.loft(
    0xd2c292,
    0,
    [
      [0.549, 0.068, 0.094, -0.026],
      [0.715, 0.103, 0.097, -0.038],
      [0.73, 0.086, 0.092, -0.041],
    ],
    20
  )
  f.panel(0xdbcda7, [p.at(-0.067, 0.663), p.at(0, 0.525), p.at(0.067, 0.663)])
  // Broad turn-down collar and two bellows pockets with a pen sleeve.
  for (const s of [-1, 1]) {
    const stitch = (x: number, y: number, z = 0.009) => p.at(s * x, y, 1, z)
    f.panel(0x214365, [stitch(0.107, 0.71), stitch(0.161, 0.627), stitch(0.091, 0.585), stitch(0.013, 0.524)])
    f.panel(0x4f7796, [
      stitch(0.108, 0.711, 0.016),
      stitch(0.155, 0.628, 0.016),
      stitch(0.094, 0.601, 0.016),
      stitch(0.045, 0.639, 0.017),
    ])
    f.path(frost, [stitch(0.154, 0.628, 0.019), stitch(0.094, 0.601, 0.019), stitch(0.045, 0.639, 0.019)], 0.0019)
    const flap = [
      stitch(0.043, 0.495),
      stitch(0.048, 0.367),
      stitch(0.109, 0.355),
      stitch(0.171, 0.367),
      stitch(0.174, 0.495),
    ]
    f.panel(0x2d5178, flap)
    f.path(frost, flap, 0.0017)
    f.panel(0x426e94, [
      stitch(0.038, 0.499, 0.016),
      stitch(0.042, 0.468, 0.021),
      stitch(0.108, 0.453, 0.025),
      stitch(0.177, 0.468, 0.021),
      stitch(0.177, 0.499, 0.016),
    ])
    f.ball(brass, ...stitch(0.108, 0.465, 0.025), 0.008, 0.008, 0.004, 9, 0.5)
    if (s < 0) {
      for (const x of [0.057, 0.071])
        f.rod(x < 0.06 ? 0xc88047 : dark, stitch(x, 0.49, 0.014), stitch(x, 0.548, 0.016), 0.005, 6, 0.16)
    }
  }
  f.path(
    0x213f5b,
    Array.from({ length: 25 }, (_, i) => p.at((i - 12) * 0.017, 0.552 + (0.009 * Math.abs(12 - i)) / 12, -1)),
    0.005
  )
  // Faded circular workshop patch, embroidered gear teeth and a brass rivet.
  const wheel = (x: number, y: number) => {
    const [, , z] = p.at(x, y, -1, 0.009)
    f.rod(0x1e3549, [x, y, z + 0.005], [x, y, z - 0.001], 0.058, 26)
    f.rod(frost, [x, y, z], [x, y, z - 0.003], 0.05, 26)
    f.rod(0x224867, [x, y, z - 0.003], [x, y, z - 0.005], 0.044, 26)
    const edge = Array.from({ length: 41 }, (_, i) => {
      const t = (i * Math.PI) / 20
      const r = i % 4 < 2 ? 0.039 : 0.03
      return [x + Math.cos(t) * r, y + Math.sin(t) * r, z - 0.007] as P
    })
    f.path(0xe4c094, edge, 0.0033)
    f.rod(cherry, [x, y, z - 0.005], [x, y, z - 0.009], 0.02, 10)
    f.rod(brass, [x, y, z - 0.009], [x, y, z - 0.011], 0.008, 8, 0.37)
  }
  wheel(0, 0.438)
}

function sportCoat(f: Forms, p: Pattern) {
  const orange = 0xee5f31
  const petrol = 0x103850
  p.band(f, petrol, p.hem, p.hem + 0.06, -1)
  p.band(f, cream, p.hem + 0.014, p.hem + 0.024, 0, 0.005)
  f.loft(
    petrol,
    0,
    [
      [0.642, 0.141, 0.129, -0.034],
      [0.69, 0.13, 0.117, -0.038],
      [0.755, 0.105, 0.114, -0.036],
      [0.766, 0.1, 0.111, -0.037],
    ],
    24,
    0.86,
    -1
  )
  f.loft(
    chalk,
    0,
    [
      [0.74, 0.116, 0.117, -0.037],
      [0.751, 0.11, 0.116, -0.037],
    ],
    24,
    0.86
  )
  for (const face of [-1, 1]) {
    // A broad V yoke wraps across the shoulder blades.
    const tip = (i: number, y: number) => p.at(i * 0.015, y + 0.103 * Math.abs(i / 14), face, 0.005)
    for (let i = -14; i < 14; i++) {
      for (const [a, b, c] of [
        [0.364, 0.426, petrol],
        [0.426, 0.446, orange],
        [0.446, 0.501, cream],
        [0.501, 0.519, petrol],
      ]) {
        f.panel(c, [tip(i, a), tip(i + 1, a), tip(i + 1, b), tip(i, b)], 0.11)
      }
    }
  }
  fasten(f, p, p.hem, 0.68, true)
  const [x, y, z] = p.at(0.1, 0.575, 1, 0.01)
  for (const s of [-1, 1]) {
    f.path(
      s > 0 ? orange : cream,
      [
        [x - 0.031, y + 0.014 * s, z + 0.011],
        [x, y + 0.016 * s - 0.012, z],
        [x + 0.026, y + 0.014 * s + 0.009, z - 0.01],
      ],
      0.0048
    )
  }
}

/** A ribbed club scarf, folded over one shoulder with a longer fringed
 * tail down the back so the stripes read from the chase camera. */
function stadium(f: Forms, p: Pattern, tail: number) {
  const grenat = 0xb41e37
  const white = 0xf4e8c9
  p.band(f, 0x531d2b, p.hem, p.hem + 0.057, -1)
  p.band(f, white, p.hem + 0.019, p.hem + 0.029, 0, 0.005)
  fasten(f, p, p.hem + 0.061, 0.591, true)
  const wrap: Band[] = [
    [0.554, 0.121, 0.133, -0.02],
    [0.571, 0.134, 0.159, -0.028],
    [0.598, 0.155, 0.175, -0.032],
    [0.62, 0.16, 0.173, -0.032],
    [0.646, 0.155, 0.169, -0.035],
    [0.674, 0.147, 0.165, -0.038],
    [0.696, 0.149, 0.153, -0.041],
    [0.726, 0.128, 0.145, -0.038],
    [0.745, 0.106, 0.133, -0.037],
  ]
  for (let i = 1; i < wrap.length; i++)
    f.loft(i === 2 || i === 5 || i === 7 ? white : grenat, 0, [wrap[i - 1], wrap[i]], 28, 0.91, -1)
  f.joint = tail
  for (const face of [1, -1]) {
    const seam = (i: number, u: number): P => {
      const t = i / (face > 0 ? 9 : 11)
      const fold = Math.exp(-1.3 * i)
      const x = (0.096 - 0.043 * fold) * face + 0.025 * Math.sin(t * 5.2) + u * (0.061 - 0.014 * fold)
      const y = 0.639 + 0.036 * fold - i * 0.04 + t * 0.022 * u
      const extra = 0.016 + 0.006 * Math.sin(u * 6 + t * 3) + 0.014 * t + 0.009 * Math.sin(10 * t)
      const a = p.at(x, y, face, extra)
      // Tuck the end under the collar instead of crossing the chin.
      a[2] += face * (0.015 * (1 - t) - 0.034 * fold)
      return a
    }
    const last = face > 0 ? 9 : 11
    const edges = [-1, -0.923, -0.851, -0.68, -0.46, -0.23, 0, 0.23, 0.46, 0.68, 0.851, 0.923, 1]
    for (let i = 0; i < last; i++) {
      for (let j = 1; j < edges.length; j++) {
        const a = edges[j - 1],
          b = edges[j]
        // A continuous woven edge keeps the dark red bands distinct
        // against the burgundy jacket, even from the chase camera.
        const edge = Math.min(j, edges.length - j)
        const thread = edge === 1 ? 0x471321 : edge === 2 ? 0xdfb894 : i % 2 ? white : grenat
        f.panel(thread, [seam(i, a), seam(i + 1, a), seam(i + 1, b), seam(i, b)], -1)
      }
    }
    for (let j = -6; j <= 6; j++) {
      const a = seam(last, j / 6)
      const b: P = [a[0] + Math.cos(j * 2.7) * 0.004, a[1] - 0.036 - 0.006 * Math.sin(j * 4), a[2] + 0.009 * face]
      const mid: P = [a[0] - 0.003 * Math.cos(j * 0.72), a[1] - 0.013, a[2] + 0.007 * face]
      f.path(j % 2 ? grenat : white, [a, mid, b], 0.0033, -1)
    }
  }
}

export function jacket(id: Coat, skeleton: T.Skeleton) {
  const f = new Forms()
  const p = cut(id)
  const wool = id === 'cojoc',
    sport = id === 'trening'
  const base = wool ? 0xab7143 : sport ? teal : id === 'salopeta' ? blue : wine
  const joint = (name: string) => skeleton.bones.findIndex((b) => b.name === name)
  const hip = joint('Hips'),
    spine = joint('Spine'),
    middle = joint('Spine1'),
    chest = joint('Spine2')
  const sides = ['Left', 'Right'].map((s) => ({
    shoulder: joint(s + 'Arm'),
    thigh: joint(s + 'UpLeg'),
    cuff: joint(s + 'ForeArm'),
  }))
  f.joint = chest
  f.loft(base, 0, p.rows, 36, p.power, wool ? 0.04 : sport ? 0.16 : 0)
  for (const s of [-1, 1]) {
    f.joint = sides[s > 0 ? 0 : 1].shoulder
    const sleeve = id === 'tribuna' ? 0x481e2a : base
    f.loft(
      sleeve,
      s * 0.203,
      [
        [0.477, 0.041, 0.067, -0.051, 0.66],
        [0.503, 0.067, 0.098, -0.047, 0.79],
        [0.542, 0.084, 0.117, -0.049, 0.84],
        [0.593, 0.091, 0.119, -0.048, 0.97],
        [0.625, 0.087, 0.11, -0.048],
        [0.657, 0.07, 0.092, -0.046],
        [0.678, 0.047, 0.065, -0.047],
        [0.691, 0.022, 0.032, -0.045],
      ],
      20,
      0.925,
      sport ? 0.16 : 0
    )
  }
  f.joint = chest
  pockets(f, p, wool ? leather : sport ? cream : id === 'salopeta' ? 0x375273 : 0x50202c)
  if (wool) cojoc(f, p)
  else if (sport) sportCoat(f, p)
  else if (id === 'salopeta') factory(f, p)
  else stadium(f, p, middle)
  for (const { cuff } of sides) {
    f.joint = cuff
    const color = wool ? 0xf0cd91 : sport ? 0x103850 : id === 'salopeta' ? 0x24496e : wine
    const r = wool ? 0.079 : 0.065
    const y = skeleton.bones[cuff].children[0].position.y
    f.loft(
      color,
      0,
      [
        [y - 0.076, r - 0.008, r],
        [y - 0.067, r, r + 0.003],
        [y - 0.021, r - 0.004, r],
        [y - 0.012, r - 0.01, r - 0.006],
      ],
      18,
      0.96,
      wool ? -3 : -1
    )
    if (sport || id === 'tribuna')
      f.loft(
        cream,
        0,
        [
          [y - 0.045, r, r + 0.003],
          [y - 0.033, r, r + 0.003],
        ],
        18
      )
  }
  // Stronger shoulder weights keep the armhole closed in the overhead
  // pose. The two sides of the hem follow the thighs when sitting down.
  const geo = f.geometry(true)
  const { position, skinIndex, skinWeight } = geo.attributes
  const frames = skeleton.boneInverses.map((m) => m.clone().invert())
  const settle = new Float32Array(position.count * 3)
  const flutter = id === 'tribuna' ? new Float32Array(settle.length) : undefined
  const sway = flutter ? new Float32Array(settle.length) : undefined
  const v = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const bone = skinIndex.getX(i)
    v.fromBufferAttribute(position, i)
    if (bone === sides[0].cuff || bone === sides[1].cuff) {
      v.applyMatrix4(frames[bone])
    } else {
      const { x, y, z } = v
      const a = Math.abs(x)
      const { shoulder, thigh } = sides[x >= 0 ? 0 : 1]
      // Carry the same fold through seams, appliqués and pocket flaps.
      const wrinkle =
        0.0031 * Math.sin(x * 39 + y * 14) +
        0.0026 * Math.cos(y * 51 + x * 12) +
        0.0018 * Math.sin(107 * y + x * 17)
      v.z += Math.sign(z + 0.039) * wrinkle
      const front = smooth(z, -0.143, 0.052)
      const lift = Math.max(0, 0.271 - y) / (0.271 - p.hem)
      settle[i * 3 + 1] = lift * (0.197 - p.hem) * (0.41 + 0.59 * front)
      settle[i * 3 + 2] = 0.04 * lift * front
      if (bone === middle && flutter && sway) {
        const loose = 1 - smooth(y, 0.146, 0.622)
        const trail = z < 0 ? 1 : 0.21
        flutter[i * 3 + 1] = loose ** 2 * 0.041 * trail
        flutter[i * 3 + 2] = loose * (z < 0 ? -0.2 : 0.034)
        sway[i * 3] = loose * 0.123 * trail
      }
      if (y > 0.424) {
        const arm =
          bone === shoulder
            ? 0.27 + 0.65 * smooth(a, 0.155, 0.264)
            : 0.53 * smooth(y, 0.443, 0.652) * smooth(a, 0.105, 0.247)
        skinIndex.setXYZW(i, chest, shoulder, 0, 0)
        skinWeight.setXYZW(i, 1 - arm, arm, 0, 0)
      } else {
        const c = smooth(y, 0.25, 0.428)
        const m = smooth(y, 0.19, 0.334) * (1 - c)
        const s = smooth(y, 0.096, 0.234) * (1 - c - m)
        const h = 1 - c - m - s
        // The free end of the scarf trails behind the body. It must not
        // inherit the thigh rotation when either knee comes up.
        const leg = bone === middle ? 0 : (0.18 + 0.456 * smooth(a, 0.036, 0.204)) * (1 - smooth(y, 0.065, 0.187))
        if (leg > 0) {
          skinIndex.setXYZW(i, thigh, hip, spine, middle)
          skinWeight.setXYZW(i, leg, h * (1 - leg), s * (1 - leg), m * (1 - leg))
        } else {
          skinIndex.setXYZW(i, hip, spine, middle, chest)
          skinWeight.setXYZW(i, h, s, m, c)
        }
      }
    }
    position.setXYZ(i, v.x, v.y, v.z)
  }
  const morph = [new T.BufferAttribute(settle, 3)]
  if (flutter && sway) morph.push(new T.BufferAttribute(flutter, 3), new T.BufferAttribute(sway, 3))
  geo.morphAttributes.position = morph
  geo.morphTargetsRelative = true
  geo.computeVertexNormals()
  return geo
}
