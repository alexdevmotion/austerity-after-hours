import { exteriorBlades, passengerPattern, postalGlass } from './blades.ts'
import type { P } from '../forms.ts'
import {
  Coach,
  black,
  chrome,
  glass,
  iron,
  ivory,
  mix,
  rubber,
  smooth,
  tau,
  tube,
  windowFinish,
  type Surface,
} from './fabrication.ts'
import { Markings } from './markings.ts'
import { wingMirror } from './mirrors.ts'
import type { Profile } from './profiles.ts'
import { commuter, interior, rimFor, wheel } from './runningGear.ts'
import { classicFascia } from './classic-fascias.ts'

const midnight = 0x23364e
const postalRed = 0x90231c
const sample = (n: number, fn: (v: number) => P) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))

/** R2136 panel van. The rail on the driver's left carries its entire door
 * past the cargo bay. The curbside passenger keeps a conventional hinge.
 * Each door and window is cut out of the parent body, including in the cab. */
export function estafette(p: Profile, detailed: boolean) {
  const f = new Coach(detailed),
    panes = new Coach(detailed),
    marks = new Markings()
  const doors: Array<{ s: number; shell: Coach; glass: Coach; labels: Markings }> = []
  const { color, wide, end, hub, doorStart, doorEnd } = p
  const sill = 0.709,
    { shoulder, top } = postalGlass
  const side = (s: number, z: number, y: number, offset = 0): P => [
    s *
      (wide -
        0.051 * smooth((y - 1.11) / 0.714) -
        0.029 * smooth((0.448 - y) / 0.194) -
        0.027 * smooth((Math.abs(z) - end + 0.221) / 0.22) +
        offset),
    y,
    z,
  ]
  const press = (batch: Coach, s: number, a: number, b: number, lo: number, hi: number, c = color, offset = 0) => {
    batch.grid(
      c,
      detailed ? 10 : 4,
      detailed ? 7 : 3,
      (u, v) => side(s, mix(a, b, u), mix(lo, hi, v), offset),
      0.28,
      (_, v) => 0.858 + 0.142 * v
    )
  }
  for (const s of [-1, 1]) {
    const panel = detailed ? new Coach() : f,
      pane = detailed ? new Coach() : panes,
      labels = detailed ? new Markings() : marks
    if (detailed) doors.push({ s, shell: panel, glass: pane, labels })
    const bar = (batch: Coach, z: number, y0: number, y1: number, r: number, c: number, extra = 0.005) =>
      tube(
        batch,
        c,
        sample(6, (v) => side(s, z, mix(y0, y1, v), extra)),
        r,
        0.17,
        6
      )
    // The full-length pressed wings turn into flat-topped wheel openings.
    let last = -end
    for (const z of [hub.front, hub.rear]) {
      const r = 0.354
      press(f, s, last, z - r, 0.258, sill)
      const curve = (u: number): [number, number] => [
        z - r * Math.cos(u * Math.PI),
        0.258 + 0.392 * Math.max(0, Math.sin(Math.PI * u)) ** 0.39,
      ]
      f.grid(
        color,
        detailed ? 26 : 14,
        3,
        (u, v) => {
          const [a, y] = curve(u)
          return side(s, a, mix(y, sill, v))
        },
        0.268
      )
      f.grid(
        0x171719,
        16,
        2,
        (u, v) => {
          const [a, y] = curve(u)
          return side(s, a, y, -0.207 * v)
        },
        0.043
      )
      tube(
        f,
        color,
        sample(detailed ? 27 : 13, (u) => {
          const [a, y] = curve(u)
          return side(s, a, y + 0.026, 0.032)
        }),
        0.034,
        0.26,
        detailed ? 7 : 4
      )
      if (!detailed) wheel(f, s, hub.x, p.radius, z, p.radius, false, true, rimFor(p.style))
      last = z + r
    }
    press(f, s, last, end, 0.258, sill)
    press(f, s, doorEnd, end, sill, top)
    press(f, s, p.frontGlass, doorStart, sill, shoulder)
    const upright = (v: number) => mix(p.frontGlass, p.header, v)
    f.grid(color, 4, 7, (u, v) => side(s, mix(upright(v), doorStart, u), mix(shoulder, top, v)), 0.283)
    // Return from the tall glass to the radius on the front post.
    f.grid(
      color,
      5,
      7,
      (u, v) => {
        const [x, y, z] = side(s, upright(v), mix(shoulder, top, v))
        return [mix(x, s * mix(0.769, 0.732, v), u), y, mix(z, upright(v) - 0.011, u)]
      },
      0.28
    )

    press(panel, s, doorStart, doorEnd, sill, shoulder)
    press(panel, s, doorStart, doorEnd, top - 0.058, top)
    const a = doorStart + 0.066,
      b = doorEnd - 0.066,
      lo = shoulder + 0.066,
      hi = top - 0.093
    press(panel, s, doorStart, a, shoulder, top)
    press(panel, s, b, doorEnd, shoulder, top)
    press(panel, s, a, b, shoulder, lo)
    press(panel, s, a, b, hi, top)
    pane.grid(glass, 7, 5, (u, v) => side(s, mix(a, b, u), mix(lo, hi, v)), windowFinish)
    for (const z of [doorStart, doorEnd]) bar(panel, z, sill, top, 0.006, black)
    for (const z of [a, b]) bar(panel, z, lo, hi, 0.018, rubber)
    for (const y of [lo, hi])
      tube(
        panel,
        rubber,
        sample(6, (u) => side(s, mix(a, b, u), y, 0.004)),
        0.017,
        0.089
      )
    bar(panel, a + 0.266, lo, hi, 0.011, chrome, 0.012)
    const handle = doorEnd - 0.107
    bar(panel, handle, 0.939, 1.068, 0.015, chrome, 0.025)
    for (const y of [0.943, 1.067]) fitting(panel, s, handle, y)
    function fitting(batch: Coach, s: number, z: number, y: number) {
      batch.box(iron, ...side(s, z, y, 0.014), 0.044, 0.022, 0.034, 0.13)
    }
    // A tall flat mirror and its two steel struts live on each door.
    wingMirror(panel, p, s)
    if (detailed) {
      panel.box(
        0x504839,
        s * (wide - 0.049),
        0.934,
        (doorEnd + doorStart) / 2,
        0.071,
        0.386,
        doorEnd - doorStart - 0.027,
        0.062
      )
      for (let j = 0; j < 4; j++)
        panel.box(
          0x796048,
          s * (wide - 0.087),
          0.796 + j * 0.037,
          (doorStart + doorEnd) / 2,
          0.014,
          0.012,
          0.846,
          0.072
        )
      panel.box(black, s * (wide - 0.098), 1.024, (doorEnd + doorStart) / 2, 0.036, 0.042, 0.294, 0.063)
      f.box(iron, s * 0.729, 0.692, p.size.seatZ, 0.267, 0.046, 0.96, 0.147)
    }
    if (s < 0) {
      for (const y of [sill, top])
        f.box(iron, s * (wide + 0.015), y, (doorStart + 0.532) / 2, 0.032, 0.023, 0.532 - doorStart, 0.197)
    } else {
      for (const y of [0.808, 1.068]) fitting(panel, s, doorStart + 0.024, y)
      // Outside rail, latch and two vertical seams of the cargo slider.
      for (const z of [doorEnd + 0.076, 0.672]) bar(f, z, sill, top, 0.006, iron)
      bar(f, doorEnd + 0.158, 0.868, 1.036, 0.015, chrome, 0.027)
      f.box(iron, s * 0.857, 1.794, 0.695, 0.039, 0.023, 2.284, 0.191)
    }
    // Rolled shoulder line, recessed side press and two full-height ribs.
    const rib = (batch: Coach, a: number, b: number, y: number, r: number, c: number) =>
      tube(
        batch,
        c,
        sample(detailed ? 12 : 5, (u) => side(s, mix(a, b, u), y, 0.014)),
        r,
        0.225,
        6
      )
    rib(f, doorEnd + 0.011, end - 0.065, shoulder, 0.031, color)
    rib(f, doorEnd + 0.011, end - 0.065, 0.713, 0.013, midnight)
    rib(panel, doorStart + 0.018, doorEnd - 0.016, 0.713, 0.013, midnight)
    rib(f, -end + 0.115, doorStart - 0.011, 0.713, 0.013, midnight)
    for (const z of [0.68, 1.744]) bar(f, z, sill + 0.07, 1.743, 0.017, color, 0.016)
    for (const [a, b] of [
      [doorEnd + 0.153, 0.626],
      [0.747, 1.744],
    ]) {
      for (const y of [1.223, 1.716]) rib(f, a, b, y, 0.016, color)
    }
    const sign = (batch: Markings, text: string, z: number, y: number, w: number, h: number, extra = 0.016) =>
      batch.print(text, (u, v) => side(s, z - s * (u - 0.5) * w, y + (v - 0.5) * h, extra), 8, 3)
    sign(labels, 'P.T.T.R.', (doorStart + doorEnd) / 2, 0.94, 0.414, 0.095)
    sign(marks, 'POȘTA   ROMÂNĂ', 0.672, 1.465, 1.631, 0.286, 0.041)
    sign(marks, 'CARTARE   •   06', 1.193, 0.941, 0.633, 0.102)
    // Enamel post horn, built from tube and a flared bell with red tassels.
    const horn = (z: number, y: number): P => side(s, 0.141 - s * z, 0.922 + y, 0.051)
    tube(
      f,
      midnight,
      sample(27, (u) => {
        const a = 0.25 + u * tau * 1.024
        return horn(0.128 * Math.sin(a), 0.128 * Math.cos(a))
      }),
      0.019,
      0.137,
      6
    )
    f.rod(midnight, horn(-0.253, 0.128), horn(0.157, 0.128), 0.016, 6)
    f.rod(midnight, horn(0.145, 0.128), horn(0.269, 0.097), 0.017, 8, 0.136, 0.063)
    for (const a of [-0.094, 0.057])
      f.rod(postalRed, horn(a, -0.084), horn(a + 0.036, -0.169), 0.009, 6, 0.17, 0.021)
  }

  // Rounded upper corners, gutter and the repeating shallow roof swages.
  f.grid(
    ivory,
    detailed ? 32 : 17,
    detailed ? 19 : 8,
    (u, v) => {
      const x = u * 2 - 1
      return [
        x * 0.814,
        top + 0.133 * Math.sqrt(Math.max(0, 1 - x ** 8)) + 0.006 * Math.sin(v * tau * 7),
        mix(p.header, end, v),
      ]
    },
    0.239
  )
  for (const s of [-1, 1]) {
    f.rod(iron, [s * 0.807, top, p.header], [s * 0.807, top, end], 0.017, 9, 0.186)
    const z = s === 1 ? end : p.header
    f.grid(
      ivory,
      22,
      3,
      (u, v) => {
        const x = 2 * u - 1
        return [x * 0.815, top + v * 0.133 * Math.sqrt(Math.max(0, 1 - x ** 8)), z]
      },
      0.26
    )
  }
  for (const s of [-1, 1]) {
    const front = s === -1,
      z = s * end
    const base = front ? 1.031 : shoulder
    f.grid(
      color,
      22,
      9,
      (u, v) => {
        const y = mix(0.258, base, v)
        return [(2 * u - 1) * side(1, z, y)[0], y, z]
      },
      0.265
    )
    if (front) {
      f.grid(
        color,
        17,
        5,
        (u, v) => {
          const y = mix(base, shoulder, v),
            z = mix(-end, p.frontGlass, v)
          return [(2 * u - 1) * side(1, z, y)[0], y, z]
        },
        0.26
      )
      for (const k of [-1, 1]) {
        f.grid(
          color,
          4,
          4,
          (u, v) => side(k, mix(-end, p.frontGlass, u), mix(sill, mix(base, shoulder, u), v)),
          0.28
        )
      }
    }
    const wind: Surface = (u, v) => {
      const x = 2 * u - 1
      return front
        ? [x * mix(0.769, 0.732, v), mix(shoulder, top, v), mix(p.frontGlass, p.header, v) - 0.027 * (1 - x * x)]
        : [x * 0.661, mix(1.205, 1.704, v), end + 0.006]
    }
    if (!front) {
      for (const a of [-1, 1]) {
        f.box(color, a * 0.739, 1.466, end - 0.019, 0.16, 0.686, 0.042, 0.276)
        for (const y of [0.756, 0.904]) f.box(iron, a * 0.502, y, end + 0.009, 0.012, 0.301, 0.012, 0.217)
      }
      f.box(color, 0, 1.17, end - 0.021, 1.56, 0.074, 0.048, 0.263)
      f.box(color, 0, 1.76, end - 0.022, 1.55, 0.114, 0.048, 0.263)
      f.box(black, 0, 0.753, end + 0.004, 0.009, 0.732, 0.014, 0.063)
      f.box(black, 0, 1.142, end + 0.003, 1.108, 0.012, 0.014, 0.063)
    }
    panes.grid(glass, 18, 8, wind, windowFinish)
    for (const edge of [0, 1]) {
      tube(
        f,
        rubber,
        sample(17, (a) => wind(a, edge)),
        0.024,
        0.066
      )
      tube(
        f,
        rubber,
        sample(7, (b) => wind(edge, b)),
        0.024,
        0.072
      )
    }
    if (front) exteriorBlades(f, p.style, wind, passengerPattern(p, false))
    classicFascia(p, f, marks, s)
  }

  // The hardboard divider has a through-window. Parcels on the raised
  // platform and canvas sacks stay below the driver's line of sight.
  f.box(0x38302a, 0, 0.343, 0.616, 1.648, 0.068, 2.534, 0.078)
  f.box(0x333632, 0, 0.75, -0.408, 1.636, 0.79, 0.064, 0.071)
  for (const s of [-1, 1]) f.box(0x464337, s * 0.628, 1.47, -0.404, 0.358, 0.667, 0.049, 0.085)
  if (detailed) {
    f.box(0x846441, -0.276, 0.498, 0.961, 0.847, 0.252, 1.209, 0.076)
    for (let i = 0; i < 3; i++) {
      const z = 0.584 + i * 0.427
      f.loft(
        0xa89876,
        0.443,
        [
          [0.377, 0.207, 0.166, z, 0.37],
          [0.432, 0.241, 0.214, z, 0.56],
          [0.858, 0.234, 0.202, z - 0.012, 0.8],
          [0.983, 0.181, 0.141, z - 0.025],
          [1.046, 0.047, 0.059, z - 0.054],
          [1.098, 0.081, 0.069, z - 0.061],
        ],
        13,
        0.87,
        0.044
      )
      f.rod(0x483a26, [0.443, 1.032, z - 0.054], [0.443, 1.049, z - 0.054], 0.074, 13, 0.062)
    }
    for (let i = 0; i < 6; i++) {
      const z = 0.49 + i * 0.186
      f.box(i % 2 ? 0xa38a5d : 0x957751, -0.276, 0.731, z, 0.814, 0.211, 0.168, 0.112)
      f.box(0xd0bb92, -0.13, 0.842, z, 0.057, 0.003, 0.172, 0.042)
      f.box(ivory, -0.277, 0.842, z, 0.118, 0.003, 0.07, 0.052)
    }
  }
  const seat = p.size
  const room = new Coach(detailed)
  if (detailed) interior(room, 1.445, -0.769, 0.5, { single: true, lining: false })
  else commuter(room, p.style - 1)
  f.include(room, (x, y, z) => [(x * seat.seatX) / 0.37, y + seat.seatY + 0.02, z + seat.seatZ + 0.1])
  return { f, panes, marks, doors }
}
