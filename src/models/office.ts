import { Forms, type P } from './forms.ts'
import type { Resident } from './residents.ts'
import { sweep } from './hair.ts'

const gold = 0xc79a54,
  ivory = 0xf6e9cd,
  ink = 0x29354a
const tau = 2 * Math.PI

/** An upswept amber frame and a low twist for the CEC cashier. The other
 * clerk has a dark braid, gold hoops and a small tortoiseshell barrette. */
export function officeHair(f: Forms, p: Resident) {
  const teller = p.key === 'ana'
  for (const s of [-1, 1]) {
    const x = (teller ? 0.074 : 0.078) * s
    f.ball(gold, x, -0.011, 0.006, 0.0037, 0.0037, 0.0037, 8, 0.64)
    if (teller) {
      f.rod(gold, [x, -0.011, 0.006], [x, -0.018, 0.006], 0.0013, 6, 0.58)
      f.ball(ivory, x, -0.02, 0.006, 0.0053, 0.0066, 0.0053, 9, 0.29)
    } else {
      const hoop = (j: number): P => [
        x + 0.005 * s * Math.sin((tau * j) / 10),
        -0.024 + 0.014 * Math.cos((tau * j) / 10),
        0.011 + 0.012 * Math.sin((tau * j) / 10),
      ]
      for (let j = 0; j < 10; j++) f.rod(gold, hoop(j), hoop(j + 1), 0.0014, 5, 0.62)
    }
  }
  if (!teller) {
    f.path(
      0x633425,
      [
        [0.085, 0.06, 0.02],
        [0.089, 0.052, 0.041],
        [0.083, 0.049, 0.063],
      ],
      0.0051,
      0.19
    )
    f.path(
      gold,
      [
        [0.089, 0.06, 0.02],
        [0.093, 0.052, 0.041],
        [0.087, 0.049, 0.063],
      ],
      0.0019,
      0.59
    )
    return
  }
  // The side part curls away from the top of the glasses, crossing the
  // temple before the hair is pulled back towards the pin and low bun.
  for (let i = 0; i < 4; i++) {
    const r = [0, 0.006, 0.014, 0.026][i]
    const tint = [0x98704c, 0xb99365, 0xac825b, 0xab8762][i]
    sweep(
      f,
      [
        [0.046 - r * 0.12, 0.11 + 0.39 * r, 0.074 - 0.71 * r],
        [0.028, 0.086 + r * 0.84, 0.098 - r * 0.41],
        [0.01, 0.072 + r, 0.106 - r * 0.047],
        [-0.016, 0.066 + r * 1.33, 0.105 - r * 0.14],
        [-0.053, 0.061 + r * 1.31, 0.094 - r * 0.18],
        [-0.074, 0.042 + r * 1.18, 0.069 - r * 0.34],
        [-0.086, 0.034 + r * 0.95, 0.032 - r * 0.27],
        [-0.084, 0.038 + r, -0.011],
        [-0.066, 0.041 + 0.63 * r, -0.05],
      ],
      [0.0091, 0.0075, 0.012, 0.01][i],
      0.003,
      tint
    )
  }
  for (let i = 0; i < 3; i++) {
    const r = [0, 0.011, 0.024][i]
    sweep(
      f,
      [
        [0.038, 0.115 + r * 0.31, 0.07 - r * 0.65],
        [0.05, 0.088 + r * 0.71, 0.075 - r * 0.53],
        [0.058, 0.071 + r * 0.78, 0.059 - r * 0.16],
        [0.066, 0.061 + r * 0.9, 0.036 - r * 0.27],
        [0.069, 0.047 + r, 0.016],
        [0.071, 0.041 + r, -0.012],
        [0.071, 0.042 + r * 0.91, -0.038],
        [0.062, 0.04 + r * 0.58, -0.062],
        [0.036, 0.033 + r * 0.37, -0.087],
        [0.021, 0.024, -0.111],
      ],
      [0.011, 0.008, 0.014][i],
      0.0032,
      [0xa37c54, 0xba9469, 0xac855b][i]
    )
  }
  for (const s of [-1, 1]) {
    const frame = (i: number): P => {
      const a = (i / 20) * tau,
        dx = Math.cos(a),
        dy = Math.sin(a)
      const u = Math.sign(dx) * Math.abs(dx) ** 0.8
      return [s * (0.035 + 0.028 * u + 0.002 * dy), 0.031 + 0.021 * dy + 0.003 * u, 0.101 - 0.009 * u]
    }
    for (let i = 0; i < 20; i++)
      f.rod(i < 10 ? 0x503125 : 0x9b6840, frame(i), frame(i + 1), i < 10 ? 0.00256 : 0.00136, 5, 0.31)
    f.path(
      0x4f3124,
      [
        [s * 0.061, 0.038, 0.093],
        [s * 0.078, 0.037, 0.071],
        [s * 0.081, 0.027, 0.014],
        [s * 0.08, 0.018, -0.003],
      ],
      0.002
    )
    f.rod(gold, [s * 0.007, 0.035, 0.11], [0, 0.039, 0.112], 0.0017, 6, 0.61)
    f.ball(gold, s * 0.063, 0.038, 0.094, 0.0028, 0.0029, 0.003, 6, 0.54)
  }
  f.loft(
    0xa27b51,
    0,
    [
      [-0.034, 0.012, 0.014, -0.092],
      [-0.025, 0.034, 0.034, -0.096],
      [0.002, 0.049, 0.049, -0.103],
      [0.029, 0.052, 0.052, -0.103],
      [0.053, 0.046, 0.039, -0.097],
      [0.068, 0.029, 0.031, -0.088],
      [0.071, 0.013, 0.017, -0.082],
    ],
    18,
    1,
    -1
  )
  for (let i = 0; i < 11; i++) {
    const a = (tau * i) / 11
    const tress = (j: number): P => {
      const t = j / 6,
        b = a + 0.91 * t,
        r = 0.048 * (1 - 0.784 * t)
      return [r * Math.cos(b), 0.018 + r * Math.sin(b), -0.106 - 0.052 * Math.sqrt(1 - (1 - 0.95 * t) ** 2)]
    }
    const strand = Array.from({ length: 7 }, (_, i) => tress(i))
    f.path(i % 3 === 0 ? 0x956a44 : 0xb38a5a, strand, 0.0049)
  }
  f.rod(gold, [-0.04, 0.037, -0.128], [0.038, 0.052, -0.121], 0.0023, 6, 0.47)
}

/** The imported blazers have different shoulder slopes. The blouse and
 * the facings follow the measured front of each jacket in chest space. */
export function officeSuit(f: Forms, p: Resident, neck: number) {
  const teller = p.key === 'ana'
  const lining = teller ? 0x344c49 : 0x384766
  const seam = teller ? 0x6f8278 : 0x586783
  const blouse = teller ? 0xeedfc3 : 0xf5ebd6
  const front = (y: number, x = 0) => {
    const rise = Math.max(0, y - 0.095)
    const centre = teller ? 0.159 - 0.433 * rise : 0.183 - 0.28 * rise - 0.533 * rise * rise
    return centre - x * x * (teller ? 1.69 : 1.381) - 0.06 * Math.max(0, -y)
  }
  const bodice = [
    [0.043, 0.005],
    [0.096, 0.027],
    [0.158, 0.048],
    [0.213, 0.068],
    [0.24, 0.068],
    [0.269, 0.052],
  ]
  const panel = (i: number, u: number): P => {
    const [y, w] = bodice[i]
    return [w * u, y, front(y, w * u) + 0.006]
  }
  for (let i = 1; i < bodice.length; i++)
    for (let j = -3; j < 3; j++) {
      const u = j / 3
      f.panel(
        blouse,
        [panel(i - 1, u), panel(i, u), panel(i, u + 1 / 3), panel(i - 1, u + 1 / 3)],
        0.046,
        [0.88, 0.96, 1, 0.97]
      )
    }
  for (const h of [0.091, 0.135, 0.18]) {
    f.ball(0xc8ae8a, 0, h, front(h) + 0.006, 0.0044, 0.0044, 0.002, 7, 0.14)
  }
  for (const s of [-1, 1]) {
    const path = (x: number, y: number, d = 0): P => [s * x, y, front(y, x) + 0.007 + d]
    const lapel = [
      [path(0.001, 0.043), path(0.009, 0.049)],
      [path(0.021, 0.094), path(0.055, 0.108, teller ? 0.005 : 0)],
      [path(0.047, 0.154), path(0.098, 0.165, teller ? 0.005 : 0)],
      [path(0.064, 0.207), path(0.128, 0.218, teller ? 0.001 : -0.008)],
      [path(0.069, 0.234), path(0.103, 0.251, teller ? -0.014 : -0.018)],
    ]
    for (let i = 1; i < lapel.length; i++) {
      const [a, b] = lapel[i - 1],
        [c, d] = lapel[i]
      f.panel(lining, [a, b, d, c], -1, [1, 0.86, 0.92, 1.08])
      f.rod(seam, b, d, 0.00125, 5)
    }
    const collar: P[] = [
      lapel[4][0],
      path(0.11, 0.237, -0.006),
      path(0.125, 0.263, -0.015),
      path(0.063, 0.295, -0.018),
    ]
    f.panel(lining, collar, -1, [1.11, 1.13, 0.91, 1])
    f.rod(seam, collar[1], collar[2], 0.00154, 5)
  }
  for (let i = 0; i < 3; i++) {
    const h = 0.024 - i * 0.079
    const z = front(h) - 0.002 * i
    f.rod(0x392c28, [0.008, h, z - 0.009], [0.008, h, z + 0.002], 0.008, 10, 0.21)
    f.rod(gold, [0.008, h, z + 0.002], [0.008, h, z + 0.004], 0.006, 10, 0.55)
  }
  // The teller's enamel pin and the travel clerk's pocket welt.
  const x = 0.097,
    y = 0.169,
    z = front(y, x) + 0.011
  if (teller) {
    f.rod(gold, [x, y, z - 0.013], [x, y, z + 0.004], 0.0145, 12, 0.51)
    f.rod(0x205d52, [x, y, z + 0.004], [x, y, z + 0.006], 0.0116, 12, 0.24)
    f.rod(ivory, [x - 0.006, y, z + 0.007], [x + 0.006, y, z + 0.007], 0.0017, 4, 0.21)
    for (const i of [-1, 0, 1])
      f.rod(ivory, [x + 0.005 * i, y - 0.004, z + 0.008], [x + 0.005 * i, y + 0.004, z + 0.008], 0.00091, 4, 0.12)
  } else {
    f.panel(0x29364f, [
      [0.073, 0.115, 0.174],
      [0.145, 0.128, 0.145],
      [0.145, 0.138, 0.145],
      [0.073, 0.125, 0.174],
    ])
    f.rod(gold, [0.078, 0.139, 0.174], [0.138, 0.149, 0.153], 0.0027, 6, 0.55)
  }
  for (const s of [-1, 1]) {
    // Let the folded tips cover the lower scarf as the head turns.
    const h = teller ? 0.008 : 0.019
    const tab: P[] = [
      [0.008 * s, teller ? 0.26 : 0.268, 0.115 + h],
      [0.065 * s, teller ? 0.272 : 0.283, 0.079 + h],
      [0.079 * s, 0.238, 0.091 + h],
      [0.04 * s, 0.203, 0.13 + h],
    ]
    f.panel(blouse, tab, 0.034, [1, 0.89, 0.92, 0.99])
  }
  const chest = f.joint
  f.joint = neck
  f.loft(
    p.accent,
    0,
    [
      [-0.016, teller ? 0.069 : 0.087, teller ? 0.07 : 0.083, 0.029],
      [0.002, teller ? 0.077 : 0.087, teller ? 0.074 : 0.084, 0.023],
      [0.022, 0.076, 0.078, 0.017],
      [0.039, 0.063, 0.064, 0.012],
    ],
    22,
    0.93
  )
  // An off-centre silk knot, with a nested cream stripe on each tail.
  f.loft(
    p.accent,
    0,
    [
      [0.009, 0.081, 0.089, 0.02],
      [0.018, 0.084, 0.089, 0.018],
      [0.029, 0.073, 0.081, 0.016],
      [0.041, 0.066, 0.067, 0.012],
    ],
    22,
    0.96,
    0.08
  )
  const stripe = (j: number, t: number): P => {
    const a = (tau * j) / 22
    const shape = (u: number) => Math.sign(u) * Math.abs(u) ** 0.96
    return [
      (0.086 - 0.011 * t) * shape(Math.cos(a)),
      0.018 + 0.011 * t,
      (0.091 - 0.008 * t) * shape(Math.sin(a)) + 0.018 - 0.002 * t,
    ]
  }
  for (let i = 0; i < 22; i++)
    f.panel(0xdda86c, [stripe(i, 0.33), stripe(i, 0.62), stripe(i + 1, 0.62), stripe(i + 1, 0.33)], 0.15)
  f.joint = chest
  const knot: P = [teller ? 0.009 : -0.024, 0.259, teller ? 0.124 : 0.144]
  for (const s of [-1, 1]) {
    const long = s < 0
    const column = (i: number, side: number): P => {
      const t = i / 5,
        w = 0.01 + 0.018 * Math.sin(Math.PI * t * 0.83)
      const x = knot[0] + s * (teller ? 0.022 : 0.041) * t + (teller ? 0 : 0.039) * t
      const y = knot[1] - (long ? 0.11 : 0.087) * t + 0.012 * t * side
      const z = front(y, x) + 0.021 + 0.009 * (1 - t) + 0.008 * Math.sin(t * Math.PI)
      return [x + side * w, y, z + w * 0.18 * (1 - Math.abs(side))]
    }
    for (let j = 1; j <= 5; j++) {
      for (let k = -1; k < 1; k++)
        f.panel(
          p.accent,
          [column(j - 1, k), column(j, k), column(j, k + 1), column(j - 1, k + 1)],
          0.108,
          [0.8, 0.92, 1.08, 0.94]
        )
      for (const row of [0.75, 0.522])
        f.rod(0xe4b879, column(j - 1, s * row), column(j, s * row), 0.00148, 5, 0.14)
    }
  }
  f.ball(p.accent, ...knot, 0.024, 0.019, 0.017, 12, 0.131)
  f.ball(gold, knot[0] - 0.003, knot[1], knot[2] + 0.017, 0.006, 0.006, 0.003, 8, 0.58)
}

/** An embossed savings book or the travel agent's carbon copy. Local Y
 * is up, and the centre of the bottom cover rests on the open left palm. */
export function ledger(f: Forms, teller: boolean) {
  if (teller) {
    const green = 0x246057
    f.box(green, 0, 0.002, 0, 0.111, 0.008, 0.156)
    f.box(0xe2cb99, 0.002, 0.009, 0.001, 0.102, 0.008, 0.148)
    f.box(green, 0, 0.015, 0, 0.111, 0.005, 0.156)
    f.rod(green, [-0.052, 0.008, -0.078], [-0.052, 0.008, 0.078], 0.01, 8)
    f.path(
      gold,
      [
        [-0.038, 0.018, -0.066],
        [0.045, 0.018, -0.066],
        [0.045, 0.018, 0.066],
        [-0.038, 0.018, 0.066],
        [-0.038, 0.018, -0.066],
      ],
      0.0013,
      0.39
    )
    for (const i of [-1, 0, 1]) {
      const x = i * 0.024
      f.path(
        gold,
        [
          [x + 0.008, 0.019, -0.015],
          [x - 0.007, 0.019, -0.015],
          [x - 0.007, 0.019, 0.01],
          [x + 0.008, 0.019, 0.01],
        ],
        0.0017,
        0.35
      )
      if (!i) f.rod(gold, [x - 0.006, 0.019, -0.003], [x + 0.006, 0.019, -0.003], 0.0017, 6, 0.34)
    }
    f.box(gold, 0, 0.019, 0.027, 0.048, 0.001, 0.003, 0.32)
    return
  }
  f.box(0x584233, 0, 0.003, 0, 0.148, 0.011, 0.201)
  f.box(0x4d7291, 0.002, 0.01, 0.004, 0.137, 0.005, 0.183)
  f.box(ivory, 0, 0.014, -0.002, 0.137, 0.004, 0.181)
  for (let i = 0; i < 7; i++)
    f.box(ink, -0.002, 0.0165, 0.045 - 0.014 * i, 0.094 + 0.011 * Math.sin(i), 0.001, 0.0017)
  f.box(0x8c332b, 0.017, 0.017, 0.069, 0.062, 0.0015, 0.008)
  f.box(gold, 0, 0.019, -0.081, 0.065, 0.007, 0.018, 0.54)
}
