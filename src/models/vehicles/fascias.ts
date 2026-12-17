import { classicFascia } from './classic-fascias.ts'
import type { P } from '../forms.ts'
import {
  Coach,
  amber,
  black,
  iron,
  chrome,
  trim,
  ivory,
  mix,
  rubber,
  headlight,
  taillight,
  smooth,
  tau,
  tube,
  type Surface,
} from './fabrication.ts'
import { Markings } from './markings.ts'
import { periodFascia } from './period-fascias.ts'
import { sportFascia } from './sport-fascias.ts'
import { Break, Nova, Cielo, Liberta, Papuc, Tico, Lastun, Volga, Turbo, type Profile } from './profiles.ts'

const grey = 0x323336,
  lens = 0xf5ebca,
  ruby = 0x9b1513
const badges = [
  ['', ''],
  ['DACIA   1310', 'BREAK'],
  ['OLTCIT', 'CLUB 11 R'],
  ['N O V A', 'GTi'],
  ['DAEWOO', 'Cielo'],
  ['DACIA   1325', 'LIBERTA'],
  ['D A C I A', '1304 D'],
  ['Tico  SX', 'DAEWOO'],
]
const line = (n: number, point: (u: number) => P) => Array.from({ length: n + 1 }, (_, i) => point(i / n))

// Inset and glaze stamped lenses, including the angled end of the Cielo cluster.
function cluster(
  f: Coach,
  sign: number,
  s: number,
  z: number,
  y: number,
  x0: number,
  x1: number,
  h: number,
  skew: number,
  inset: number
) {
  function lensPanel(c: number, u0: number, u1: number, v0: number, v1: number, out: number, finish: number) {
    const map: Surface = (u, v) => {
      const hFrac = mix(v0, v1, v),
        wFrac = mix(u0, u1, u)
      const x = mix(x0 + (hFrac - 0.5) * skew, x1 - inset * hFrac ** 3, wFrac)
      return [s * x, y + (hFrac - 0.5) * h, sign * (z + out - 0.014 * wFrac ** 4)]
    }
    f.grid(c, f.detailed ? 5 : 3, f.detailed ? 4 : 2, map, finish)
    return map
  }
  lensPanel(black, -0.023, 1.027, -0.046, 1.056, 0.022, 0.09)
  for (const a of [0, 1]) {
    f.grid(
      0x282522,
      4,
      1,
      (u, v) => [
        s * mix(x0 + (a - 0.5) * skew, x1 - inset * a, u),
        y + (a - 0.5) * h,
        sign * (z - 0.004 + v * (0.03 - 0.014 * u ** 4)),
      ],
      0.14
    )
    f.grid(
      0x252326,
      4,
      1,
      (u, v) => [
        s * mix(x0 + (u - 0.5) * skew, x1 - inset * u ** 3, a),
        y + (u - 0.5) * h,
        sign * (z - 0.005 + v * (a ? 0.018 : 0.034)),
      ],
      0.12
    )
  }
  return (c: number, u0: number, u1: number, v0: number, v1: number, finish: number) => {
    const pane = lensPanel(c, u0, u1, v0, v1, 0.028, finish)
    if (!f.detailed) return
    const n = sign < 0 ? 8 : 3
    for (let i = 1; i < n; i++) {
      const pin = (t: number): P => {
        const [x, y, z] = sign < 0 ? pane(i / n, t) : pane(t, i / n)
        return [x, y, z + sign * 0.002]
      }
      tube(f, c, line(4, pin), 0.0026, finish === headlight ? 1.54 : finish, 4)
    }
  }
}

function grille(p: Profile, f: Coach, x: number, y: number, h: number, taper: number, metal: boolean) {
  const z = -p.end
  const side = (u: number, v: number, d: number): P => [
    (u - 0.5) * 2 * (x + taper * (v - 0.5)),
    y + h * (v - 0.5),
    z - d,
  ]
  f.grid(0x101212, 6, 3, (u, v) => side(u, v, 0.027), 0.05)
  const n = f.detailed ? 6 : 3
  for (let i = 1; i <= n; i++)
    f.rod(iron, side(0, i / (n + 1), 0.033), side(1, i / (n + 1), 0.033), 0.005, 4, 0.34)
  for (const i of [0, 1]) {
    f.rod(metal ? chrome : grey, side(i, 0, 0.036), side(i, 1, 0.036), 0.009, 6, metal ? trim : 0.14)
    f.rod(metal ? chrome : grey, side(0, i, 0.036), side(1, i, 0.036), 0.008, 6, metal ? trim : 0.14)
  }
  if (p.taxi) {
    for (const s of [-1, 1])
      f.rod(chrome, [s * 0.116, y - h * 0.5, z - 0.042], [s * 0.188, y + h * 0.5, z - 0.042], 0.013, 7, trim)
  }
}

function emblem(p: Profile, f: Coach, z: number, y: number, rear = false) {
  const s = rear ? 1 : -1
  if (p.taxi) {
    for (const sign of [-1, 1]) {
      tube(
        f,
        chrome,
        line(12, (u) => [sign * 0.064 * u, y - 0.014 + 0.036 * u - 0.021 * Math.sin(u * Math.PI), z]),
        0.005,
        trim,
        5
      )
      tube(
        f,
        chrome,
        line(12, (u) => [sign * 0.064 * u, y + 0.031 - 0.009 * u + 0.004 * Math.sin(u * Math.PI), z]),
        0.005,
        trim,
        5
      )
      f.rod(chrome, [sign * 0.009, y - 0.013, z], [sign * 0.024, y + 0.019, z], 0.005, 5, trim)
    }
  } else if (p.club) {
    tube(
      f,
      chrome,
      line(10, (u) => [0.049 * Math.sin(u * tau), y + 0.041 * Math.cos(u * tau), z]),
      0.006,
      trim,
      5
    )
    for (const d of [-1, 1])
      f.rod(chrome, [0, y + 0.021, z + s * 0.003], [d * 0.039, y - 0.015, z + s * 0.003], 0.007, 5, trim)
  } else {
    f.panel(
      0xaea999,
      [
        [-0.041, y + 0.044, z],
        [0.041, y + 0.044, z],
        [0.032, y - 0.014, z],
        [0, y - 0.041, z],
        [-0.032, y - 0.014, z],
      ],
      trim
    )
    const t = z + s * 0.003
    f.panel(
      0x222730,
      [
        [-0.033, y + 0.037, t],
        [0.033, y + 0.037, t],
        [0.023, y - 0.009, t],
        [0, y - 0.03, t],
        [-0.023, y - 0.009, t],
      ],
      0.07
    )
    for (const d of [-1, 1])
      f.rod(0xe4c993, [d * 0.016, y + 0.026, t + s * 0.003], [0, y - 0.009, t + s * 0.003], 0.004, 4, 0.51)
  }
}

function headlights(p: Profile, f: Coach, marks: Markings) {
  const { style, end, wide, club, small, pickup } = p
  const [, y] = p.lamp(1, false)
  const z = -end
  if (style === Break) {
    f.bezel(black, 0, y, z + 0.004, 1.49, 0.248, -0.033, 0.056, 0.09)
    grille(p, f, 0.349, y, 0.19, 0, false)
    for (const s of [-1, 1]) {
      for (const delta of [-0.095, 0.095]) {
        const x = s * (0.544 + delta)
        f.rod(black, [x, y, z - 0.02], [x, y, z - 0.041], 0.094, f.detailed ? 23 : 10, 0.1)
        f.rod(chrome, [x, y, z - 0.04], [x, y, z - 0.056], 0.086, f.detailed ? 23 : 10, trim)
        f.rod(lens, [x, y, z - 0.052], [x, y, z - 0.067], 0.074, f.detailed ? 23 : 10, headlight)
        if (f.detailed)
          for (let i = -4; i <= 4; i++) {
            const ht = Math.sqrt(0.071 ** 2 - (i * 0.015) ** 2)
            f.rod(ivory, [x + i * 0.015, y - ht, z - 0.068], [x + i * 0.015, y + ht, z - 0.068], 0.002, 4, 1.51)
          }
      }
      f.bezel(amber, s * 0.614, 0.46, z, 0.171, 0.047, -0.042, 0.009, 2.4, 2)
    }
  } else {
    if (style === Tico) {
      grille(p, f, 0.32, y - 0.025, 0.056, 0.032, false)
      marks.flat('Tico  SX', [-0.237, y + 0.032, z - 0.039], 0.129, 0.034, Math.PI)
    } else {
      const span = style === Cielo ? 0.334 : style === Liberta ? 0.374 : club ? 0.35 : pickup ? 0.302 : 0.34
      grille(
        p,
        f,
        span,
        y,
        club ? 0.181 : style === Liberta ? 0.148 : 0.159,
        club ? 0 : pickup ? 0.099 : 0.067,
        p.taxi
      )
    }
    for (const s of [-1, 1]) {
      const x0 = small ? 0.365 : club ? 0.36 : style === Liberta ? 0.394 : pickup ? 0.337 : 0.363
      const x1 = wide - (small ? 0.046 : 0.074)
      const clusterH = club ? 0.189 : small ? 0.171 : pickup ? 0.163 : style === Liberta ? 0.181 : 0.158
      const skew = club ? 0 : small ? 0.054 : style === Liberta ? 0.006 : pickup ? 0.059 : 0.048
      const lamp = cluster(
        f,
        -1,
        s,
        end + 0.009,
        y,
        x0,
        x1,
        clusterH,
        skew,
        small ? 0.024 : pickup ? 0.061 : 0.021
      )
      const split = small ? 0.839 : style === Liberta ? 0.767 : pickup ? 0.775 : 0.823
      lamp(lens, 0.01, split, 0, 1, headlight)
      lamp(pickup || p.taxi || style === Nova ? 0xf3cb8b : amber, split + 0.01, 1, 0, 1, 2.3)
      if (small) f.bezel(amber, s * 0.505, 0.341, z - 0.084, 0.144, 0.043, -0.021, 0.014, 2.4, 2)
    }
  }
  if (!small) emblem(p, f, z - 0.049, y)
  if (pickup) {
    // Steel loop and bash plate on the utility truck.
    tube(
      f,
      0x353c3e,
      [
        [-0.452, 0.271, z - 0.036],
        [-0.43, 0.471, z - 0.126],
        [-0.379, 0.521, z - 0.126],
        [0.379, 0.521, z - 0.126],
        [0.43, 0.471, z - 0.126],
        [0.452, 0.271, z - 0.036],
      ],
      0.023,
      0.39,
      7
    )
    f.rod(iron, [-0.39, 0.295, z - 0.084], [0.39, 0.295, z - 0.084], 0.017, 6, 0.47)
  }
}

function rearLights(p: Profile, f: Coach, marks: Markings) {
  const { style, end: z, wide: w } = p
  const high = p.belt(z)
  const [x, y] = p.lamp(1, true)
  const vertical = style === Break || p.club || p.pickup || p.small
  for (const s of [-1, 1]) {
    if (vertical) {
      const h = p.pickup ? 0.335 : p.small ? 0.239 : p.club ? 0.267 : 0.248
      const width = p.club ? 0.176 : p.pickup ? 0.124 : 0.119
      f.bezel(black, s * x, y, z - 0.012, width + 0.029, h + 0.027, 0.042, 0.024, 0.094)
      const sections = p.pickup
        ? [ruby, amber, ivory, ruby]
        : p.small
          ? [amber, ruby]
          : p.club
            ? [ruby, ivory, amber, ruby]
            : [ruby, amber]
      for (let j = 0; j < sections.length; j++) {
        const c = sections[j]
        const h0 = h / sections.length
        f.bezel(
          c,
          s * x,
          y - h * 0.5 + h0 * (j + 0.5),
          z + 0.025,
          width,
          h0 - 0.004,
          0.022,
          0.011,
          c === ruby ? taillight : c === ivory ? 0.44 : 2.3,
          2
        )
        if (f.detailed)
          for (const dy of [-1, 1])
            f.box(
              c,
              s * x,
              y - h * 0.5 + h0 * (j + 0.5) + dy * h0 * 0.226,
              z + 0.048,
              width - 0.007,
              0.003,
              0.003,
              c === ruby ? taillight : 2.32
            )
      }
    } else {
      const h = p.taxi ? 0.237 : style === Liberta ? 0.191 : 0.189
      const wing = cluster(
        f,
        1,
        s,
        z + 0.005,
        y,
        p.taxi ? 0.407 : 0.361,
        w - 0.059,
        h,
        p.taxi ? 0.144 : 0,
        p.taxi ? 0.049 : 0.018
      )
      if (p.taxi) {
        wing(0x821011, 0, 1, 0, 0.603, taillight)
        wing(0xa6a7a0, 0, 0.639, 0.645, 0.999, 0.43)
        wing(0xbd6f21, 0.679, 1, 0.645, 0.999, 2.3)
      } else if (style === Nova) {
        wing(ruby, 0, 1, 0.415, 1, taillight)
        wing(ivory, 0, 0.417, 0, 0.389, 0.39)
        wing(amber, 0.437, 1, 0, 0.389, 2.4)
      } else {
        wing(ruby, 0, 1, 0, 0.52, taillight)
        wing(amber, 0.436, 1, 0.552, 1, 2.4)
        wing(0xbdb6a4, 0, 0.396, 0.552, 1, 0.47)
      }
    }
  }
  const [name, series] = badges[style]
  if (p.pickup) {
    f.grid(0x2d3f43, 9, 3, (u, v) => [(u - 0.5) * 1.216, 0.719 + 0.166 * v, z + 0.013], 0.13)
    marks.flat(name, [0, 0.805, z + 0.018], 0.656, 0.124)
    marks.flat(series, [0.436, 0.58, z + 0.016], 0.184, 0.054)
    for (const s of [-1, 1]) {
      f.box(iron, s * 0.471, 0.653, z + 0.016, 0.116, 0.065, 0.028, 0.21)
      f.rod(black, [s * 0.397, 0.649, z + 0.049], [s * 0.548, 0.649, z + 0.049], 0.019, 7, 0.16)
      f.box(black, s * 0.543, 0.92, z + 0.013, 0.105, 0.044, 0.031, 0.13)
    }
  } else {
    const tagY = p.small
      ? 0.719
      : p.taxi
        ? 0.791
        : style === Nova
          ? 0.784
          : style === Liberta
            ? 0.757
            : style === Break
              ? 0.765
              : 0.756
    const pos = p.small ? 0.352 : p.club ? 0.388 : p.taxi ? 0.286 : 0.453
    marks.flat(name, [-pos, tagY, z + 0.018], style === Break || style === Liberta ? 0.279 : 0.199, 0.044)
    marks.flat(series, [pos, p.taxi ? 0.604 : tagY, z + 0.018], style === Nova ? 0.105 : 0.167, 0.043)
    if (p.taxi) {
      emblem(p, f, z + 0.032, 0.733, true)
      tube(
        f,
        0x45381f,
        line(f.detailed ? 19 : 8, (u) => [(u - 0.5) * 0.622, 0.535 + 0.008 * (2 * u - 1) ** 2, z + 0.006]),
        0.005,
        0.09,
        4
      )
      for (const sign of [-1, 1]) {
        f.rod(0x3f301d, [sign * 0.311, 0.536, z + 0.003], [sign * 0.481, 0.86, z + 0.001], 0.004, 4, 0.09)
      }
    }
    f.rod(iron, [0, high - 0.087, z], [0, high - 0.087, z + 0.031], 0.017, 9, trim)
    if (p.club || style === Break || p.small) {
      f.bezel(black, 0, high - 0.087, z + 0.01, 0.116, 0.037, 0.023, 0.009, 0.088, 2)
      if (p.club) marks.flat('RO', [-0.37, 0.657, z + 0.019], 0.098, 0.059)
    }
    if (style === Liberta || style === Nova) {
      f.rod(iron, [-0.348, 0.735, z + 0.021], [0.348, 0.735, z + 0.021], 0.008, 6, 0.21)
      for (const s of [-1, 1])
        f.bezel(0x801312, s * 0.557, 0.333, z + 0.094, 0.139, 0.058, 0.013, 0.008, taillight, 2)
    }
  }
  f.rod(iron, [-0.414, 0.217, z - 0.314], [-0.414, 0.185, z + 0.112], 0.039, f.detailed ? 14 : 7, 0.48)
  f.rod(black, [-0.414, 0.184, z + 0.102], [-0.414, 0.184, z + 0.116], 0.032, f.detailed ? 14 : 7)
}

function apron(p: Profile, f: Coach, s: number) {
  const { wide: w, style, end: z, modern, small } = p
  const front = s < 0
  const simple = style === Break
  const hi = f.detailed
  const upper = simple
    ? 0.425
    : p.pickup
      ? 0.536
      : p.taxi
        ? 0.523
        : p.club
          ? 0.433
          : small
            ? 0.421
            : style === Nova
              ? 0.468
              : 0.491
  const lower = simple ? 0.328 : p.pickup ? 0.284 : p.club ? 0.289 : p.taxi ? 0.216 : 0.208
  const c = simple ? chrome : style === Papuc || p.taxi ? p.color : 0x35373a
  // The return follows the side past the corner. Sweeping along its normal
  // keeps the rubber insert proud of the bumper on both the side and face.
  const behind = front ? -p.hub.front : p.hub.rear
  const run = Math.min(z - behind - p.arch - 0.012, modern ? 0.383 : 0.301)
  const corner = Math.min(modern ? 0.182 : 0.129, run + 0.009)
  const outer = w + 0.008
  const wrap: Surface = (u, v) => {
    const x = 2 * u - 1,
      t = Math.abs(x)
    const a = 2 * Math.PI * v
    const signed = (x: number) => Math.sign(x) * Math.abs(x) ** 0.571
    const angle = Math.PI * 0.5 * Math.min(1, Math.max(0, (t - 0.65) / 0.24))
    const dx = Math.sin(angle),
      dz = Math.cos(angle)
    const along = Math.max(0, (t - 0.89) / 0.11)
    const thick = 0.043 * signed(Math.cos(a))
    const side = outer - 0.027
    const axisX = (side - corner) * Math.min(1, t / 0.65) + corner * dx
    const axisZ = z + 0.043 - corner * (1 - dz) - (run + 0.034 - corner) * along
    return [
      Math.sign(x) * (axisX + thick * dx - 0.007 * along),
      mix(lower, upper, 0.5 + signed(Math.sin(a)) * 0.5) + 0.013 * along,
      s * (axisZ + thick * dz),
    ]
  }
  const rings = hi ? 48 : 24
  f.grid(c, rings, hi ? 12 : 6, wrap, simple ? trim : c === p.color ? 0.245 : 0.09)
  for (const i of [0, 1])
    f.panel(
      c,
      line(12, (v) => wrap(i, v)),
      0.15
    )
  if (simple || p.taxi || small || p.pickup) {
    f.grid(
      rubber,
      rings,
      2,
      (u, v) => {
        const [x, y, z] = wrap(u, 0)
        const t = 2 * u - 1,
          curve = smooth((Math.abs(t) - 0.65) / 0.24)
        return [
          x + 0.004 * Math.sign(t) * curve,
          y + (v - 0.5) * (simple ? 0.022 : 0.031),
          z + s * 0.004 * (1 - curve),
        ]
      },
      0.092
    )
  }
  if (front && !simple) {
    const w = small ? 0.312 : 0.379
    const y = lower + 0.067
    f.bezel(black, 0, y, -z - 0.077, 2 * w, 0.083, -0.021, 0.023, 0.04, 2)
    for (let j = 0; j < 2; j++)
      f.rod(
        iron,
        [-w + 0.01, y - 0.019 + j * 0.036, -z - 0.102],
        [w - 0.01, y - 0.019 + j * 0.036, -z - 0.102],
        0.005,
        4,
        0.22
      )
    if (!small && !p.club)
      for (const sign of [-1, 1]) {
        f.bezel(black, sign * 0.514, y, -z - 0.065, 0.147, 0.072, -0.028, 0.012, 0.12, 2)
        f.bezel(0xb5b5a2, sign * 0.514, y, -z - 0.09, 0.127, 0.056, -0.009, 0.011, 0.59, 2)
      }
  }
}

export function ends(p: Profile, f: Coach, marks: Markings) {
  const { end, belt, half, color, sill, style } = p
  for (const s of [-1, 1]) {
    const front = s < 0,
      hi = f.detailed
    f.grid(
      color,
      style === Turbo && front ? (hi ? 20 : 9) : hi ? 27 : 10,
      hi ? 11 : 5,
      (u, v) => {
        const x = u * 2 - 1
        if (style === Turbo && front) {
          const w = half(-end, mix(sill, belt(-end), v))
          return [x * w, mix(sill, p.frontDeck(x, 1), v), -end]
        }
        const y = mix(sill, belt(s * end) + 0.024 * (1 - x ** 4), v)
        return [half(s * end, y) * x, y, s * end]
      },
      0.252,
      (_u, v) => 0.57 + 0.43 * smooth(v / 0.72)
    )
    if (p.classic) {
      classicFascia(p, f, marks, s)
      continue
    }
    if (p.fit) {
      sportFascia(p, f, marks, s)
      continue
    }
    if (style >= Lastun && style <= Volga) {
      periodFascia(p, f, marks, s)
      continue
    }
    apron(p, f, s)
    if (front) headlights(p, f, marks)
    else rearLights(p, f, marks)
    const low = front || p.taxi || p.pickup || p.small
    const y = front
      ? p.pickup
        ? 0.388
        : p.club
          ? 0.344
          : p.small
            ? 0.306
            : 0.366
      : low
        ? p.pickup
          ? 0.418
          : 0.314
        : style === Break
          ? 0.581
          : p.club
            ? 0.566
            : 0.619
    const z = s * (end + (low ? 0.112 : 0.029))
    f.bezel(0x232320, 0, y, z - s * 0.016, 0.561, 0.148, s * 0.021, 0.012, 0.085, 2)
    marks.print(style, (u, v) => [s * (u - 0.5) * 0.527, y + (v - 0.5) * 0.118, z + s * 0.011], 8, 4)
    if (hi && !front)
      for (const x of [-0.214, 0.214]) {
        f.box(iron, x, y + 0.083, z, 0.078, 0.022, 0.027, 0.29)
        f.box(0xdac493, x, y + 0.075, z + s * 0.016, 0.06, 0.008, 0.01, 1.56)
      }
  }
}
