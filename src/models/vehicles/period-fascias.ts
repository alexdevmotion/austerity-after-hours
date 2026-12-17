import type { P } from '../forms.ts'
import { registration } from '../../plates.ts'
import {
  Coach,
  black,
  chrome,
  iron,
  mix,
  trim,
  headlight,
  taillight,
  amber,
  tau,
  tube,
  type Surface,
} from './fabrication.ts'
import { Lastun, Trabant, Logan, Volga, type Profile } from './profiles.ts'
import type { Markings } from './markings.ts'
import { ivoryRoof } from './period.ts'

const ruby = 0xb11814,
  clear = 0xefe9d2,
  steel = 0x626666

/** Distances on the end press are measured out from the closing panel. All
 * fittings are wrapped around the corners by the same die as the bonnet. */
export function tooling(p: Profile, f: Coach, marks: Markings, s: number) {
  const front = s < 0,
    hi = f.detailed,
    Z = (d: number) => s * (p.end + d)
  const point = (x: number, y: number, d: number): P => [x, y, Z(d)]
  function badge(text: string, x: number, y: number, w: number, h: number, d = 0.017) {
    marks.print(text, (u, v) => point(x + s * (u - 0.5) * w, y + (v - 0.5) * h, d), hi ? 8 : 4, 2)
  }
  function block(
    c: number,
    x: number,
    y: number,
    w: number,
    h: number,
    d: number,
    finish = 0.11,
    r = 0.009,
    depth = d + 0.004
  ) {
    f.bezel(c, x, y, Z(d - depth), w, h, s * depth, r, finish, hi ? 3 : 1)
  }
  function round(c: number, x: number, y: number, r: number, d: number, finish: number, r2 = r, start = 0) {
    f.rod(c, point(x, y, start), point(x, y, d), r, hi ? 24 : 12, finish, r2)
  }
  function bright(x: number, y: number, r: number, d = 0.068) {
    round(
      p.style === Trabant ? p.color : iron,
      x,
      y,
      r * 1.244,
      d - 0.027,
      p.style === Trabant ? 0.248 : 0.11,
      r * 1.18,
      -0.045
    )
    round(chrome, x, y, r * 1.173, d - 0.006, trim, r * 1.073, d - 0.027)
    round(iron, x, y, r * 1.004, d - 0.003, 0.24, r, d - 0.007)
    // Convex fluted glass over the reflector.
    f.grid(
      clear,
      hi ? 24 : 12,
      hi ? 6 : 3,
      (u, v) => {
        const a = u * tau
        return point(x + Math.sin(a) * r * v, y + Math.cos(a) * r * v, d + 0.019 * (1 - v * v))
      },
      headlight,
      (u, v) => 0.89 + 0.08 * Math.cos(tau * u) * v + 0.067 * Math.sin(32 * v * Math.sin(tau * u))
    )
    if (hi) {
      for (let j = -4; j <= 4; j++) {
        const w = j * 0.196,
          v = Math.sqrt(1 - w * w)
        f.grid(
          0xd0c8aa,
          1,
          6,
          (a, b) => {
            const dx = w + 0.019 * a,
              dy = (b * 2 - 1) * v
            return point(x + dx * r, y + dy * r, d + 0.019 * (1 - dy * dy - dx * dx) + 0.001)
          },
          headlight
        )
      }
    }
  }
  // Returns carry the bumper around each corner to the wheel opening.
  function bumper(c: number, y: number, h: number, w: number, d: number, depth: number, finish: number, sag = 0) {
    const len = hi ? 48 : 24
    const map = (u: number, v: number, extra = 0): P => {
      const t = 2 * u - 1,
        q = Math.abs(t),
        a = Math.max(0, Math.min(1, (q - 0.75) * 6)) * Math.PI * 0.5
      const x = Math.sign(t) * ((w - 0.123) * Math.min(1, q / 0.75) + Math.sin(a) * 0.123)
      const reach = 0.145 * (1 - Math.cos(a)) + Math.max(0, (q - 11 / 12) * 12) * (depth - 0.145)
      return point(
        x + 0.007 * Math.sign(t) * Math.sin(Math.PI * v),
        y + h * (v - 0.5) - sag * (1 - q * q),
        d - reach - 0.019 * Math.abs(2 * v - 1) ** 3 + extra
      )
    }
    f.grid(c, len, hi ? 6 : 4, map, finish, (_, v) => 0.64 + 0.36 * Math.sin(1.95 * v))
    for (const k of [0, 1])
      f.grid(
        c,
        len,
        1,
        (u, v) => {
          const [x, y, z] = map(u, k)
          return [x * (1 - 0.116 * v), y, z - s * 0.096 * v]
        },
        finish
      )
    return map
  }
  function stripe(map: (u: number, v: number, e: number) => P, c: number, v: number, h: number, finish: number) {
    f.grid(c, hi ? 48 : 24, 1, (u, t) => map(u, v + (t - 0.5) * h, 0.006), finish)
  }
  function plate(y: number, d: number, offset = 0, width = 0.527) {
    block(black, offset, y, width + 0.021, 0.139, d, 0.08, 0.012, 0.021)
    if (hi && !front)
      for (const x of [offset - 0.38 * width, offset + 0.38 * width]) {
        f.box(iron, x, y + 0.076, Z(d), 0.082, 0.019, 0.027, 0.265)
        f.box(0xdccda4, x, y + 0.068, Z(d + 0.011), 0.057, 0.006, 0.009, 1.58)
      }
    marks.print(
      registration(p.style),
      (u, v) => point(offset + s * (u - 0.5) * width, y + (v - 0.5) * 0.118, d + 0.006),
      8,
      4
    )
  }
  return { p, f, front, hi, Z, point, badge, block, round, bright, bumper, stripe, plate }
}
type Tools = ReturnType<typeof tooling>

function lastun({ p, f, front, hi, point, block, bright, badge, bumper, stripe, plate }: Tools) {
  const wrap = bumper(0xbcbba7, front ? 0.331 : 0.34, front ? 0.188 : 0.19, p.wide - 0.004, 0.094, 0.218, 0.14)
  stripe(wrap, 0x828378, 0.227, 0.059, 0.12)
  if (front) {
    for (const k of [-1, 1]) {
      block(black, k * 0.456, 0.535, 0.186, 0.183, 0.026, 0.076)
      bright(k * 0.456, 0.535, 0.069, 0.056)
      block(steel, k * 0.596, 0.535, 0.084, 0.183, 0.021, 0.211)
      block(amber, k * 0.596, 0.536, 0.076, 0.166, 0.035, 0.267, 0.011, 0.016)
      for (const y of [0.507, 0.568]) {
        block(black, k * 0.181, y, 0.293, 0.031, 0.013, 0.067, 0.006)
        if (hi) f.rod(iron, point(k * 0.039, y - 0.01, 0.015), point(k * 0.321, y - 0.01, 0.015), 0.003, 4, 0.244)
      }
      block(black, k * 0.164, 0.228, 0.296, 0.043, 0.088, 0.071, 0.006, 0.061)
    }
    f.panel(
      chrome,
      [
        point(-0.04, 0.559, 0.017),
        point(0.04, 0.559, 0.017),
        point(0.027, 0.518, 0.017),
        point(0, 0.503, 0.017),
        point(-0.027, 0.518, 0.017),
      ],
      0.473
    )
    f.panel(0x1d4374, [point(-0.032, 0.553, 0.021), point(0.032, 0.553, 0.021), point(0, 0.512, 0.021)], 0.314)
    plate(0.347, 0.111)
  } else {
    block(black, 0, 0.596, 0.795, 0.19, 0.014, 0.078)
    for (const k of [-1, 1]) {
      const x = k * 0.516
      block(0x583028, x, 0.606, 0.232, 0.235, 0.025, 0.201)
      block(amber, x, 0.663, 0.217, 0.092, 0.044, 0.251, 0.005, 0.023)
      block(ruby, x, 0.553, 0.219, 0.119, 0.047, taillight, 0.009, 0.025)
      if (hi)
        for (let j = -3; j <= 3; j++)
          f.rod(
            0x99231b,
            point(x + j * 0.026, 0.511, 0.048),
            point(x + j * 0.026, 0.6, 0.048),
            0.0025,
            4,
            taillight
          )
      block(k < 0 ? ruby : clear, k * 0.341, 0.476, 0.106, 0.066, 0.049, 0.19, 0.008)
    }
    badge('DACIA   500', -0.424, 0.776, 0.306, 0.051)
    badge('LĂSTUN', 0.472, 0.775, 0.214, 0.051)
    block(0x8e2616, 0, 0.77, 0.494, 0.108, 0.023, 0.24, 0.005)
    badge('ÎMPINGE, TOVARĂȘE!', 0, 0.773, 0.49, 0.103, 0.028)
    plate(0.603, 0.031)
  }
}

function trabant({ p, f, front, hi, point, badge, block, round, bright, bumper, stripe, plate }: Tools) {
  const wrap = bumper(ivoryRoof, 0.347, 0.117, p.wide + 0.005, 0.102, 0.206, 0.32, 0.012)
  stripe(wrap, chrome, 0.573, 0.092, trim)
  for (const k of [-1, 1]) {
    block(black, k * 0.61, 0.348, 0.074, 0.134, 0.111, 0.094, 0.012, 0.053)
    if (front) {
      bright(k * 0.552, 0.714, 0.099, 0.063)
      block(iron, k * 0.573, 0.522, 0.142, 0.069, 0.033, 0.24, 0.023)
      block(amber, k * 0.573, 0.522, 0.131, 0.056, 0.042, 0.298, 0.02, 0.014)
    } else {
      const x = k * 0.594
      round(chrome, x, 0.443, 0.042, 0.024, trim)
      round(ruby, x, 0.443, 0.034, 0.033, 0.198)
      // Taper the top of each stalk into the fin.
      const lens = (c: number, a: number, b: number, w: number, d: number, finish: number) => {
        f.grid(
          c,
          hi ? 9 : 5,
          hi ? 7 : 4,
          (u, v) => {
            const t = mix(a, b, v),
              q = u * 2 - 1,
              taper = 1 - 0.82 * t ** 5
            return point(
              x + k * (q * w * taper - 0.039 * t ** 3),
              0.506 + 0.374 * t,
              d + 0.024 * (1 - q * q) * taper
            )
          },
          finish
        )
      }
      lens(chrome, -0.022, 1.033, 0.071, 0.046, trim)
      lens(0x531a14, 0, 0.999, 0.063, 0.051, 0.23)
      lens(amber, 0.684, 0.991, 0.058, 0.056, 0.269)
      lens(ruby, 0.168, 0.67, 0.059, 0.06, taillight)
      lens(0x972018, 0.01, 0.147, 0.058, 0.057, 0.25)
    }
  }
  if (front) {
    block(chrome, 0, 0.577, 0.828, 0.125, 0.027, 0.44, 0.056)
    block(0x242a2d, 0, 0.577, 0.802, 0.105, 0.034, 0.137, 0.052, 0.016)
    for (let i = 0; i < 5; i++) {
      const y = 0.537 + i * 0.02
      f.rod(i % 2 ? steel : chrome, point(-0.378, y, 0.037), point(0.378, y, 0.037), 0.005, 5, 0.424)
    }
    round(chrome, 0, 0.678, 0.057, 0.022, trim)
    round(0x36413d, 0, 0.678, 0.05, 0.024, 0.195)
    tube(
      f,
      chrome,
      [
        [0.036, 0.702],
        [-0.008, 0.713],
        [-0.033, 0.696],
        [-0.012, 0.68],
        [0.024, 0.677],
        [0.035, 0.662],
        [0.012, 0.646],
        [-0.032, 0.65],
      ].map(([x, y]) => point(x, y, 0.031)),
      0.0056,
      trim,
      6
    )
    plate(0.361, 0.112)
  } else {
    for (const h of [0.706, 0.727]) {
      const a = Array.from({ length: 15 }, (_, j) => point((j - 7) * 0.071, h + 0.008 * Math.cos(j * 0.46), 0.012))
      tube(f, h > 0.72 ? chrome : 0x50736a, a, 0.0057, 0.356, hi ? 6 : 4)
    }
    round(chrome, 0, 0.761, 0.025, 0.028, trim)
    badge('Trabant', -0.364, 0.773, 0.24, 0.062)
    badge('601 S', 0.377, 0.78, 0.156, 0.051)
    badge('DDR', 0.396, 0.596, 0.161, 0.079)
    badge('ATENȚIE!  CARTON UD', 0, 0.449, 0.501, 0.073, 0.029)
    round(steel, -0.41, 0.235, 0.033, 0.128, 0.26, 0.034, -0.38)
    round(iron, -0.41, 0.235, 0.026, 0.13, 0.09, 0.028, 0.127)
    plate(0.602, 0.032)
  }
}

function logan({ p, f, front, hi, point, badge, block, bumper, stripe, plate }: Tools) {
  const belt = bumper(
    0x282e35,
    front ? 0.437 : 0.468,
    front ? 0.155 : 0.178,
    p.wide + 0.003,
    0.088,
    0.298,
    0.119,
    front ? 0.013 : 0.018
  )
  stripe(belt, 0x191c20, 0.154, 0.063, 0.082)
  bumper(p.color, front ? 0.272 : 0.303, front ? 0.17 : 0.185, p.wide - 0.015, 0.067, 0.27, 0.249)
  for (const k of [-1, 1]) {
    // Molded inset, clear outer facets, coloured reflector behind the glass.
    const facet = (c: number, l: number, r: number, b: number, t: number, d: number, finish: number) => {
      const map: Surface = (u, v) => {
        const i = mix(l, r, u),
          j = mix(b, t, v)
        const x = front
          ? 0.348 + 0.374 * i + 0.117 * j * (1 - i) - 0.039 * j * j * i
          : 0.504 + 0.204 * i + 0.073 * j - 0.093 * i * j
        const y = front
          ? 0.516 + 0.239 * j - 0.008 * i - 0.029 * (2 * i - 1) ** 4 * j
          : 0.559 + 0.404 * j - 0.024 * i - 0.04 * (2 * i - 1) ** 4 * j
        return point(k * x, y, d + 0.019 * Math.sin(Math.PI * i) * Math.sin(Math.PI * j) - 0.035 * i ** 3)
      }
      f.grid(c, hi ? 8 : 4, hi ? 6 : 3, map, finish)
      return map
    }
    const back = facet(0x202327, -0.035, 1.04, -0.029, 1.047, 0.042, 0.123)
    for (const a of [0, 1])
      f.grid(
        a === 1 ? (front ? clear : ruby) : iron,
        hi ? 8 : 4,
        1,
        (u, v) => {
          const [x, y, z] = back(a, u)
          return [x + k * (a === 1 ? 0.036 : 0) * v, y, z + (front ? 1 : -1) * 0.096 * v]
        },
        0.21
      )
    if (front) {
      facet(chrome, 0, 1, 0, 1, 0.046, trim)
      facet(clear, 0.018, 0.699, 0.061, 0.951, 0.053, headlight)
      facet(0xddd4bd, 0.723, 0.981, 0.06, 0.957, 0.054, 0.343)
      facet(amber, 0.753, 0.964, 0.13, 0.442, 0.057, 0.29)
      if (hi)
        for (let i = 0; i < 8; i++)
          facet(0xc8beaa, 0.044 + i * 0.08, 0.052 + i * 0.08, 0.097, 0.923, 0.057, headlight)
      block(0x3e4445, k * 0.604, 0.286, 0.149, 0.111, 0.082, 0.172, 0.051, 0.053)
      block(black, k * 0.604, 0.286, 0.114, 0.092, 0.086, 0.091, 0.045, 0.018)
      block(0xc5c7b9, k * 0.604, 0.281, 0.079, 0.06, 0.094, 0.39, 0.027, 0.016)
    } else {
      facet(0x68120e, 0, 1, 0, 1, 0.049, 0.23)
      facet(ruby, 0.043, 0.951, 0.478, 0.975, 0.06, taillight)
      facet(amber, 0.151, 0.93, 0.256, 0.459, 0.058, 0.313)
      facet(clear, 0.126, 0.922, 0.04, 0.235, 0.056, 0.342)
      block(steel, k * 0.519, 0.297, 0.096, 0.063, 0.071, 0.189)
      block(redReflector, k * 0.519, 0.297, 0.082, 0.037, 0.078, 0.219, 0.006, 0.013)
    }
  }
  if (front) {
    const grille: Surface = (u, v) => {
      const t = 2 * u - 1
      return point(
        t * (0.237 + 0.206 * v),
        0.515 + 0.191 * v + 0.019 * t * t,
        0.027 + 0.007 * Math.sin(v * Math.PI)
      )
    }
    f.grid(black, hi ? 20 : 8, 5, grille, 0.08)
    for (let i = 0; i < 4; i++) {
      const t = 0.114 + i * 0.242
      f.grid(
        i === 3 ? chrome : iron,
        hi ? 16 : 6,
        1,
        (u, v) => {
          const [x, y, z] = grille(u, t + 0.061 * v)
          return [x, y, z - 0.007]
        },
        i === 3 ? 0.492 : 0.233
      )
    }
    for (const k of [0, 1])
      tube(
        f,
        chrome,
        Array.from({ length: 9 }, (_, i) => grille(k, i / 8)),
        0.016,
        trim,
        6
      )
    block(black, 0, 0.264, 0.836, 0.088, 0.07, 0.092, 0.033, 0.049)
    f.rod(steel, point(-0.401, 0.261, 0.075), point(0.401, 0.261, 0.075), 0.005, 4, 0.226)
    if (hi)
      for (let i = -5; i <= 5; i++)
        f.rod(iron, point(i * 0.066, 0.221, 0.073), point(i * 0.066, 0.304, 0.073), 0.005, 4, 0.171)
  } else {
    badge('D A C I A', -0.371, 0.858, 0.211, 0.047)
    badge('LOGAN', 0.365, 0.856, 0.21, 0.048)
    block(0x193c74, 0, 0.652, 0.613, 0.134, 0.022, 0.184, 0.01)
    badge('REVENIȚI IERI', 0, 0.653, 0.599, 0.126, 0.029)
  }
  const h = front ? 0.627 : 0.841,
    d = front ? 0.064 : 0.028
  for (const [color, r, out] of [
    [chrome, 1, d],
    [0x164477, 0.844, d + 0.004],
  ]) {
    f.panel(
      color,
      [
        [-0.073, 0.063],
        [0.073, 0.063],
        [0.056, -0.031],
        [0, -0.076],
        [-0.056, -0.031],
      ].map(([x, y]) => point(x * r, h + y * r, out)),
      0.387
    )
  }
  badge('D A C I A', 0, h + 0.016, 0.092, 0.027, d + 0.009)
  plate(front ? 0.411 : 0.319, front ? 0.097 : 0.082)
}
const redReflector = 0x811718

function volga({ p, f, front, hi, point, badge, block, round, bright, bumper, stripe, plate }: Tools) {
  const wrap = bumper(chrome, front ? 0.347 : 0.371, 0.111, p.wide + 0.006, 0.1, 0.326, trim)
  stripe(wrap, black, 0.447, 0.19, 0.133)
  for (const k of [-1, 1]) {
    block(chrome, k * 0.447, front ? 0.35 : 0.368, 0.069, 0.188, 0.113, trim, 0.019, 0.06)
    block(black, k * 0.447, front ? 0.343 : 0.366, 0.054, 0.157, 0.119, 0.121, 0.011, 0.011)
    if (front) {
      round(chrome, k * 0.674, 0.643, 0.15, 0.046, trim, 0.142, -0.014)
      bright(k * 0.674, 0.643, 0.111, 0.079)
      block(chrome, k * 0.721, 0.455, 0.175, 0.064, 0.043, trim, 0.013)
      block(amber, k * 0.721, 0.455, 0.153, 0.048, 0.052, 0.28, 0.009, 0.014)
      block(chrome, k * 0.492, 0.454, 0.181, 0.086, 0.083, trim, 0.012, 0.061)
      block(0xf0c984, k * 0.492, 0.454, 0.162, 0.067, 0.092, 1.52, 0.012, 0.015)
    } else {
      const x = k * 0.689
      block(chrome, x, 0.637, 0.159, 0.319, 0.032, trim, 0.032)
      block(0x382222, x, 0.637, 0.142, 0.303, 0.043, 0.18, 0.029, 0.017)
      block(amber, x, 0.738, 0.127, 0.081, 0.055, 0.26, 0.014, 0.018)
      block(ruby, x, 0.628, 0.128, 0.123, 0.064, taillight, 0.012, 0.023)
      block(clear, x, 0.525, 0.125, 0.066, 0.055, 0.262, 0.011, 0.018)
      block(ruby, k * 0.489, 0.499, 0.102, 0.044, 0.037, 0.257, 0.014)
      if (hi)
        for (const y of [0.561, 0.694])
          f.rod(chrome, point(x - 0.066, y, 0.059), point(x + 0.066, y, 0.059), 0.0044, 5, trim)
    }
  }
  if (front) {
    block(chrome, 0, 0.643, 1.21, 0.283, 0.027, trim, 0.037)
    block(black, 0, 0.643, 1.15, 0.242, 0.043, 0.092, 0.029, 0.026)
    // Bent vertical ribs give the early GAZ grille its central ridge.
    for (let j = -18; j <= 18; j++) {
      const x = j * 0.03,
        taper = 1 - Math.abs(j / 18)
      const at = (y: number, d: number) => point(x, y, d + 0.015 * taper)
      const mid = at(0.649, 0.071)
      if (hi) {
        f.rod(chrome, at(0.523, 0.046), mid, 0.0054, 6, 0.517)
        f.rod(chrome, mid, at(0.761, 0.044), 0.0054, 6, 0.517)
      } else
        f.grid(
          chrome,
          2,
          2,
          (u, v) =>
            point(
              x + 0.012 * (u - 0.5),
              0.523 + 0.238 * v,
              0.044 + 0.023 * (1 - Math.abs(2 * v - 1)) + 0.007 * Math.sin(u * Math.PI) + 0.015 * taper
            ),
          trim
        )
    }
    block(chrome, 0, 0.654, 0.078, 0.127, 0.092, trim, 0.022, 0.03)
    badge('ГАЗ', 0, 0.659, 0.071, 0.095, 0.095)
    plate(0.316, 0.113)
  } else {
    for (const y of [0.705, 0.794]) {
      tube(
        f,
        chrome,
        Array.from({ length: 17 }, (_, j) =>
          point((j - 8) * 0.076, y + 0.013 * Math.sin((j * Math.PI) / 16), 0.017)
        ),
        0.008,
        0.519,
        hi ? 6 : 4
      )
    }
    block(chrome, 0, 0.753, 0.08, 0.078, 0.035, trim, 0.017)
    badge('ГАЗ', 0, 0.753, 0.065, 0.059, 0.039)
    badge('Волга', -0.422, 0.753, 0.216, 0.062, 0.025)
    badge('MAI EGAL', 0.417, 0.755, 0.244, 0.065, 0.025)
    badge('PROTOCOL', 0, 0.444, 0.31, 0.053, 0.019)
    plate(0.593, 0.03)
  }
}
export function periodFascia(p: Profile, f: Coach, marks: Markings, s: number) {
  const tools = tooling(p, f, marks, s)
  if (p.style === Lastun) lastun(tools)
  if (p.style === Trabant) trabant(tools)
  if (p.style === Logan) logan(tools)
  if (p.style === Volga) volga(tools)
}
