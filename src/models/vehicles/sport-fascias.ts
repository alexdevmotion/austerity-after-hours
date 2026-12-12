import type { P } from '../forms.ts'
import {
  Coach,
  amber,
  black,
  chrome,
  headlight,
  iron,
  mix,
  paint,
  rubber,
  taillight,
  tau,
  trim,
  tube,
} from './fabrication.ts'
import { type Markings } from './markings.ts'
import { tooling } from './period-fascias.ts'
import { Sport, Vfts, R5, W124, M3, Turbo, type Profile } from './profiles.ts'

type Tools = ReturnType<typeof tooling>
const ivory = 0xfff2d3,
  yellow = 0xffc539,
  red = 0xc41b15,
  blue = 0x153994,
  grey = 0x596273

function grille(
  { f, hi, point, block }: Tools,
  x: number,
  y: number,
  w: number,
  h: number,
  slats: number,
  d = 0.026,
  alloy = false
) {
  block(black, x, y, w, h, d, 0.053, 0.008)
  for (let i = 1; i <= slats; i++) {
    const b = y + h * (i / (slats + 1) - 0.5)
    const a = w * 0.481
    f.grid(
      alloy ? chrome : 0x393e42,
      hi ? 9 : 4,
      1,
      (u, v) => point(x + mix(-a, a, u), b + v * (alloy ? 0.0045 : 0.006), d + 0.004 + v * 0.003),
      alloy ? trim : 0.104
    )
  }
}

// The inboard reflector and the indicator are separate pieces, with the
// prismatic ridges following the bend round the wing on the W124.
function lens(
  t: Tools,
  side: number,
  x: number,
  y: number,
  w: number,
  h: number,
  gap: number,
  amberFirst = false
) {
  const { f, hi, point, block } = t
  const xc = side * x
  block(black, xc, y, w + 0.027, h + 0.027, 0.029, 0.083, 0.016)
  block(chrome, xc, y, w + 0.009, h + 0.008, 0.036, trim)
  const half = w * 0.5
  const cut = (u: number) => xc + side * (u * w - half)
  const lamp = (a: number, b: number, c: number, finish: number) => {
    const face = (u: number, v: number): P =>
      point(
        cut(mix(a, b, u)),
        y + h * (v - 0.5),
        0.041 + 0.009 * Math.sin(u * Math.PI) + 0.006 * Math.sin(v * Math.PI)
      )
    f.grid(
      c,
      hi ? 9 : 5,
      hi ? 5 : 2,
      face,
      finish,
      (u, v) => 0.69 + 0.21 * Math.sin(Math.PI * v) + 0.1 * Math.cos(u * 26)
    )
    if (hi)
      for (let i = 1; i < 10; i++) {
        f.grid(
          c === amber ? 0xffae34 : 0xb9c3c0,
          1,
          4,
          (u, v) => {
            const [px, py, pz] = face(i / 10 + u * 0.016, v)
            return [px, py, pz - 0.003]
          },
          finish
        )
      }
  }
  lamp(0, gap - 0.019, amberFirst ? yellow : ivory, headlight)
  lamp(gap, 1, amber, 2.4)
}

function dacia(t: Tools) {
  const { f, hi, block, bright, point, badge } = t
  block(black, 0, 0.592, 1.49, 0.224, 0.029, 0.081)
  grille(t, 0, 0.592, 0.592, 0.207, 7, 0.032)
  for (const s of [-1, 1]) {
    bright(s * 0.411, 0.593, 0.076, 0.066)
    bright(s * 0.601, 0.593, 0.081, 0.071)
    block(amber, s * 0.541, 0.401, 0.219, 0.054, 0.111, 2.36)
    block(black, s * 0.489, 0.26, 0.214, 0.087, 0.091, 0.082)
    block(yellow, s * 0.489, 0.26, 0.189, 0.067, 0.101, 2.45)
    if (hi) {
      f.rod(chrome, point(s * 0.32, 0.486, 0.029), point(s * 0.32, 0.697, 0.029), 0.005, 5, trim)
      for (let i = 0; i < 4; i++) {
        const x = s * (0.418 + i * 0.047)
        f.rod(iron, point(x, 0.222, 0.105), point(x, 0.298, 0.105), 0.004, 4, 0.083)
      }
    }
  }
  const shield = (scale: number, d: number) =>
    [
      [-0.052, 0.062],
      [0.052, 0.062],
      [0.043, -0.029],
      [0, -0.068],
      [-0.043, -0.029],
    ].map(([x, y]) => point(x * scale, 0.595 + y * scale, d))
  f.panel(chrome, shield(1, 0.054), trim)
  f.panel(blue, shield(0.82, 0.058), paint)
  badge('D A C I A', 0, 0.624, 0.071, 0.023, 0.06)
  f.panel(
    ivory,
    [point(-0.027, 0.601, 0.061), point(0, 0.576, 0.062), point(0.028, 0.6, 0.061), point(0, 0.562, 0.062)],
    0.26
  )
}

function lada(t: Tools) {
  const { f, hi, point, block, badge, bright } = t
  grille(t, 0, 0.642, 0.82, 0.191, 8)
  for (const s of [-1, 1]) {
    lens(t, s, 0.568, 0.64, 0.335, 0.157, 0.807)
    block(black, s * 0.557, 0.311, 0.303, 0.084, 0.094, 0.078)
    block(blue, s * 0.557, 0.213, 0.333, 0.029, 0.11, 0.224)
    // Steel light bar bolted through the bumper with two pairs of spot lamps.
    f.rod(iron, point(s * 0.248, 0.412, 0.051), point(s * 0.249, 0.534, 0.093), 0.014, hi ? 7 : 4, 0.211)
    f.rod(iron, point(s * 0.046, 0.503, 0.081), point(s * 0.397, 0.503, 0.081), 0.012, hi ? 7 : 4, trim)
    for (const x of [0.127, 0.336]) {
      bright(s * x, 0.567 - x * 0.112, 0.078, 0.11)
      if (hi) block(black, s * x, 0.648 - x * 0.112, 0.096, 0.015, 0.112, 0.104)
    }
  }
  block(chrome, 0, 0.668, 0.085, 0.087, 0.042, trim)
  badge('L A D A', 0, 0.669, 0.071, 0.065, 0.045)
}

function renault(t: Tools) {
  const { block, f, point, hi, p } = t
  block(black, 0, 0.529, 1.422, 0.22, 0.027, 0.079)
  grille(t, 0, 0.536, 0.701, 0.184, 3, 0.035)
  for (const s of [-1, 1]) {
    lens(t, s, 0.527, 0.538, 0.333, 0.161, 0.831, true)
    block(black, s * 0.531, 0.291, 0.322, 0.166, 0.101, 0.075, 0.017)
    block(ivory, s * 0.517, 0.274, 0.202, 0.089, 0.113, headlight, 0.012)
    block(amber, s * 0.517, 0.351, 0.2, 0.031, 0.114, 2.4)
    for (let j = 0; j < 4; j++)
      block(p.color, s * (0.662 + j * 0.016), 0.286, 0.009, 0.139, 0.108, paint, 0.003, 0.027)
  }
  for (const scale of [1, 0.72]) {
    const rim = [
      [0, 0.071],
      [0.044, 0],
      [0, -0.071],
      [-0.044, 0],
      [0, 0],
    ].map(([x, y]) => point(x * scale, 0.531 + y * scale, 0.051))
    tube(f, chrome, rim, 0.005, trim, hi ? 7 : 4)
  }
}

function star(t: Tools, x: number, y: number, d: number, radius: number) {
  const { f, point, hi } = t
  const section = (a: number, l: number) => point(x + radius * Math.sin(a) * l, y + radius * Math.cos(a) * l, d)
  const n = hi ? 25 : 12
  tube(
    f,
    chrome,
    Array.from({ length: n + 1 }, (_, i) => section((tau * i) / n, 1)),
    radius * 0.056,
    trim,
    hi ? 6 : 4
  )
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3
    f.panel(0xcfd2c4, [section(a, 1), section(a + 1.04, 0.147), section(a - 1.04, 0.147)], 0.59)
    if (hi) f.rod(chrome, point(x, y, d + 0.001), section(a, 1), 0.0019, 4, 0.59)
  }
}

function mercedes(t: Tools) {
  const { f, point, block, hi } = t
  block(chrome, 0, 0.643, 0.643, 0.268, 0.044, trim, 0.031)
  grille(t, 0, 0.641, 0.588, 0.221, 7, 0.048, true)
  f.rod(chrome, point(0, 0.524, 0.059), point(0, 0.759, 0.058), 0.006, 6, trim)
  f.rod(chrome, point(0, 0.77, -0.037), point(0, 0.804, -0.033), 0.024, hi ? 14 : 7, trim, 0.009)
  star(t, 0, 0.844, -0.032, 0.043)
  for (const s of [-1, 1]) {
    lens(t, s, 0.555, 0.637, 0.438, 0.188, 0.794)
    block(chrome, s * 0.484, 0.639, 0.008, 0.187, 0.057, trim)
    block(black, s * 0.537, 0.297, 0.299, 0.101, 0.103, 0.086)
    block(ivory, s * 0.537, 0.298, 0.259, 0.079, 0.111, 2.47)
    if (hi) {
      f.rod(iron, point(s * 0.385, 0.523, 0.048), point(s * 0.483, 0.581, 0.062), 0.0053, 5, 0.108)
      f.rod(black, point(s * 0.354, 0.56, 0.068), point(s * 0.628, 0.594, 0.064), 0.0058, 5, 0.058)
    }
  }
}

function bmw(t: Tools) {
  const { f, point, block, bright, hi } = t
  block(black, 0, 0.581, 1.52, 0.218, 0.023, 0.059)
  for (const s of [-1, 1]) {
    grille(t, s * 0.343, 0.578, 0.397, 0.193, 8, 0.026)
    block(chrome, s * 0.069, 0.582, 0.123, 0.204, 0.051, trim, 0.031)
    block(black, s * 0.069, 0.582, 0.092, 0.173, 0.054, 0.072, 0.024)
    for (let i = 0; i < 5; i++) {
      const x = s * (0.038 + i * 0.0155)
      f.rod(iron, point(x, 0.511, 0.057), point(x, 0.657, 0.057), 0.0035, hi ? 5 : 3, 0.1)
    }
    bright(s * 0.427, 0.58, 0.074, 0.055)
    bright(s * 0.619, 0.58, 0.079, 0.062)
    block(amber, s * 0.512, 0.391, 0.179, 0.046, 0.107, 2.4)
    block(black, s * 0.536, 0.249, 0.293, 0.09, 0.103, 0.062)
    block(yellow, s * 0.501, 0.25, 0.173, 0.068, 0.11, 2.48)
  }
  t.badge('M3', -0.264, 0.594, 0.074, 0.044, 0.042)
  for (const [i, c] of [0x2d99ca, 0x293f8c, red].entries()) {
    const x = -0.185 - i * 0.012
    f.panel(
      c,
      [
        point(x, 0.572, 0.043),
        point(x + 0.01, 0.572, 0.043),
        point(x - 0.006, 0.616, 0.043),
        point(x - 0.016, 0.616, 0.043),
      ],
      paint
    )
  }
}

function porsche(t: Tools) {
  const { f, p, point, block, hi } = t
  for (const s of [-1, 1]) {
    // Swept tubes are continuous with the bonnet haunches. The face is
    // canted back at the top, rather than a disc on the front closing panel.
    const ring = (a: number, r: number, d: number): P => {
      const h = Math.sin(a) * r
      const fall = Math.max(0, -d - 0.131)
      return point(s * (0.579 + Math.cos(a) * r), 0.645 + h * 0.936 - fall * 0.141, 0.011 + d - h * 0.351)
    }
    const bands = [
      [-0.557, 0.079],
      [-0.291, 0.128],
      [-0.125, 0.141],
      [-0.044, 0.129],
      [-0.009, 0.124],
      [0, 0.114],
    ]
    const n = hi ? 28 : 12
    f.grid(
      p.color,
      n,
      bands.length - 1,
      (u, v) => {
        const [d, r] = bands[Math.round(v * (bands.length - 1))]
        return ring(u * tau, r, d)
      },
      paint
    )
    f.grid(black, n, 1, (u, v) => ring(u * tau, 0.115 - v * 0.012, 0.003), 0.078)
    f.grid(chrome, n, 2, (u, v) => ring(u * tau, 0.11 - v * 0.012, 0.005 + v * 0.009), trim)
    f.grid(
      ivory,
      n,
      hi ? 5 : 2,
      (u, v) => ring(u * tau, 0.099 * v, 0.017 + 0.024 * (1 - v * v)),
      headlight,
      (u, v) => 0.877 + 0.086 * Math.cos(44 * Math.sin(u * tau) * v)
    )
    block(black, s * 0.561, 0.386, 0.314, 0.114, 0.121, 0.068, 0.026)
    block(amber, s * 0.593, 0.389, 0.183, 0.078, 0.127, 2.38)
    block(ivory, s * 0.461, 0.389, 0.063, 0.078, 0.128, 2.49)
    block(black, s * 0.45, 0.231, 0.207, 0.092, 0.099, 0.078)
    block(ivory, s * 0.45, 0.231, 0.191, 0.071, 0.11, 2.31)
  }
}

function rear(t: Tools) {
  const { p, block, hi, badge, f, point, plate } = t
  const { style } = p
  if (style === Turbo) {
    block(black, 0, 0.55, 1.419, 0.159, 0.032, 0.054)
    block(red, 0, 0.549, 1.386, 0.122, 0.039, taillight)
    badge('P O R S C H E', 0, 0.544, 0.884, 0.09, 0.043)
    for (const s of [-1, 1]) {
      block(amber, s * 0.663, 0.552, 0.107, 0.109, 0.047, 2.34)
      block(ivory, s * 0.507, 0.53, 0.061, 0.049, 0.047, 2.31)
      block(black, s * 0.399, 0.338, 0.151, 0.247, 0.131, 0.057, 0.024)
    }
    plate(0.345, 0.116)
    return
  }
  if (style === R5) {
    for (const s of [-1, 1]) {
      block(black, s * 0.634, 0.642, 0.139, 0.359, 0.037, 0.081, 0.021)
      block(amber, s * 0.634, 0.762, 0.119, 0.094, 0.043, 2.32)
      block(red, s * 0.634, 0.642, 0.119, 0.139, 0.046, taillight)
      block(ivory, s * 0.634, 0.516, 0.118, 0.09, 0.045, 2.31)
    }
    badge('RENAULT   5', -0.386, 0.769, 0.298, 0.057, 0.026)
    badge('turbo', 0.412, 0.769, 0.198, 0.063, 0.023)
    badge('PLAN DEPĂȘIT', 0, 0.467, 0.265, 0.042, 0.036)
    grille(t, 0, 0.289, 0.881, 0.113, 4, 0.107)
    plate(0.615, 0.039)
    return
  }
  const [x, y, w, h] =
    style === Sport
      ? [0.531, 0.598, 0.373, 0.137]
      : style === Vfts
        ? [0.537, 0.642, 0.357, 0.158]
        : style === W124
          ? [0.588, 0.65, 0.447, 0.176]
          : [0.541, 0.636, 0.447, 0.163]
  for (const s of [-1, 1]) {
    const center = x * s
    block(black, center, y, w + 0.018, h + 0.018, 0.029, 0.072)
    block(red, center, y, w, h, 0.036, taillight)
    if (style === W124) {
      // The deep horizontal corrugations on the rear lights are separate
      // coloured facets. Their silhouette survives even without textures.
      for (let j = 0; j < 6; j++) {
        const a = y - h * 0.5 + ((j + 0.5) * h) / 6
        f.grid(
          j === 5 ? amber : j === 3 ? ivory : red,
          hi ? 11 : 5,
          3,
          (u, v) => point(center + (u - 0.5) * w, a + ((v - 0.5) * h) / 6, 0.04 + 0.012 * Math.sin(v * Math.PI)),
          j === 3 || j === 5 ? 2.36 : taillight
        )
      }
    } else {
      block(amber, center + s * w * 0.34, y + h * 0.176, w * 0.292, h * 0.557, 0.043, 2.34)
      block(
        ivory,
        center - s * w * 0.349,
        y + (style === Sport ? 0 : h * 0.182),
        w * 0.235,
        h * (style === Sport ? 0.864 : 0.477),
        0.042,
        2.35
      )
      if (hi)
        for (let j = 0; j < 3; j++) {
          const a = y + (j - 1) * h * 0.33
          f.grid(0x5d1612, 7, 1, (u, v) => point(center + w * (u - 0.5), a + v * 0.0025, 0.045), 0.161)
        }
    }
  }
  if (style === W124) {
    badge('500 E', -0.514, 0.793, 0.181, 0.052, 0.022)
    star(t, 0, 0.806, 0.029, 0.044)
  } else if (style === M3) {
    badge('M3', 0.533, 0.769, 0.094, 0.053, 0.02)
    t.round(chrome, 0, 0.796, 0.039, 0.019, trim)
    t.round(blue, 0, 0.796, 0.029, 0.022, paint)
    for (let i = 0; i < 2; i++) {
      f.grid(
        ivory,
        6,
        1,
        (u, v) =>
          point(
            0.026 * Math.cos((i + u * 0.5) * Math.PI) * v,
            0.796 + 0.026 * Math.sin((i + u * 0.5) * Math.PI) * v,
            0.023
          ),
        paint
      )
    }
  } else if (style === Sport) {
    badge('1410  Sport', 0.437, 0.722, 0.242, 0.042, 0.021)
    badge('CINCINAL ÎN 4 TREPTE', 0, 0.393, 0.35, 0.043, 0.119)
  } else {
    badge('L A D A', -0.471, 0.778, 0.215, 0.048)
    badge('VFTS', 0.48, 0.785, 0.148, 0.066)
    badge('CAER  /  05', 0, 0.405, 0.18, 0.043, 0.121)
  }
  plate(y, 0.041)
}

export function sportFascia(p: Profile, f: Coach, marks: Markings, s: number) {
  const t = tooling(p, f, marks, s)
  const { bumper, stripe, plate, front, block, point, hi } = t
  const { style, wide, color } = p
  const rubberStrip = style === R5 || style === Vfts
  const tone = style === W124 ? grey : color
  const height = style === Turbo ? 0.382 : style === R5 ? 0.375 : style === W124 ? 0.437 : 0.401
  const width = wide - (style === Turbo ? 0.069 : style === R5 ? 0.034 : 0.011)
  const skirt = bumper(tone, height - 0.091, 0.285, width - 0.008, 0.085, 0.306, paint)
  stripe(skirt, black, 0.054, 0.072, 0.073)
  const mould = bumper(
    rubberStrip ? tone : rubber,
    height,
    0.122,
    width,
    0.101,
    0.329,
    rubberStrip ? paint : 0.082
  )
  if (style === W124 || style === Sport) stripe(mould, chrome, 0.786, 0.072, trim)
  if (style === M3 || style === Vfts) stripe(mould, style === M3 ? red : blue, 0.594, 0.081, paint)
  if (front) {
    if (style !== R5) grille(t, 0, height - 0.142, 0.709, 0.079, 3, 0.092)
    if (style === Sport) dacia(t)
    else if (style === Vfts) lada(t)
    else if (style === R5) renault(t)
    else if (style === W124) mercedes(t)
    else if (style === M3) bmw(t)
    else porsche(t)
    plate(height, 0.116)
  } else {
    const twin = style === M3 || style === W124
    const radius = style === Turbo ? 0.051 : twin ? 0.032 : 0.039
    for (let i = 0; i < (twin ? 2 : 1); i++) {
      const x = -0.517 + i * 0.072
      const y = height - 0.236
      f.rod(iron, point(x, y, -0.185), point(x, y, 0.086), radius, hi ? 14 : 7, trim)
      f.rod(black, point(x, y, 0.081), point(x, y, 0.087), radius * 0.844, hi ? 14 : 7, 0.029)
    }
    if (style === W124) block(chrome, 0, height + 0.067, 1.492, 0.015, 0.086, trim)
    rear(t)
  }
}
