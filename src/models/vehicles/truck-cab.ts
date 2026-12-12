import type { P } from '../forms.ts'
import {
  Coach,
  amber,
  black,
  chrome,
  clamp,
  glass,
  headlight,
  iron,
  ivory,
  mix,
  paint,
  parked,
  tau,
  trim,
  tube,
  windowFinish,
} from './fabrication.ts'
import { Section, mirrorPose, type Layout } from './truck-frame.ts'

// The steel wraps around the front corners. Glass, seals and the waist stripe
// follow this surface, leaving a true opening onto the dashboard and driver.
function shell(f: Section, l: Layout) {
  const { tipper, cab, out, belt, nose, roof, cabBack, hinge, floor } = l
  const side = (x: number, y: number) =>
    nose + 0.018 * x * x + 0.142 * clamp((Math.abs(x) - out + 0.176) / 0.176) ** 2 + 0.113 * Math.max(0, y - belt)
  const n = f.detailed ? 26 : 16
  const spread = (u: number) => Math.sin(Math.PI * (u - 0.5))
  const bottom = tipper ? 1.004 : 0.887
  const strip = (c: number, y: number, y1: number, z: number, shine = paint) => {
    f.grid(
      c,
      n,
      1,
      (u, v) => {
        const x = out * spread(u),
          h = mix(y, y1, v)
        return [x, h, side(x, h) - z]
      },
      shine
    )
  }
  strip(cab, bottom, belt + 0.054, 0)
  strip(cab, roof - 0.167, roof - 0.065, 0)
  strip(black, belt - 0.018, belt - 0.008, 0.005, 0)
  strip(tipper ? 0xe58134 : ivory, belt - 0.311, belt - 0.108, 0.009)
  if (tipper) strip(0x482b1b, belt - 0.107, belt - 0.078, 0.009, 0.08)
  // Sample the corner arcs more densely than the straight middle of the
  // pane so a rounded seal and the glass share every point along the edge.
  const corner = (v: number) => Math.max(0, 1 - Math.min(v, 1 - v) * 3)
  const glassAt = (u: number, v: number): P => {
    const a = corner(v) * Math.PI * 0.5
    const cut = 0.107 * (1 - Math.cos(a))
    const x = (out - 0.091 - cut) * spread(u)
    const y =
      v < 1 / 3
        ? belt + 0.157 - 0.107 * Math.sin(a)
        : v > 2 / 3
          ? roof - 0.272 + 0.107 * Math.sin(a)
          : mix(belt + 0.157, roof - 0.272, (v - 1 / 3) * 3)
    return [x, y, side(x, y) - 0.004]
  }
  f.glass.grid(glass, 10, 12, glassAt, windowFinish)
  for (const s of [-1, 1]) {
    f.grid(cab, 4, 12, (u, v) => {
      const [edge, y] = glassAt(s < 0 ? 0 : 1, v)
      const x = mix(edge, s * out, u)
      return [x, y, side(x, y)]
    })
    f.grid(cab, 2, 5, (u, v) => {
      const h = mix(bottom, roof - 0.065, v)
      return [s * out, h, mix(side(out, h) - 0.001, hinge - 0.008, u)]
    })
    const postEnd = hinge + l.size.doorWidth
    f.box(
      cab,
      s * (out - 0.045),
      (floor + roof - 0.055) * 0.5,
      (postEnd + cabBack) * 0.5,
      0.09,
      roof - floor - 0.055,
      cabBack - postEnd,
      paint
    )
    f.box(0x282522, s * (out - 0.044), floor - 0.033, (hinge + postEnd) * 0.5, 0.094, 0.084, postEnd - hinge)
    f.box(cab, s * (out - 0.031), roof - 0.102, (hinge + postEnd) * 0.5, 0.061, 0.099, postEnd - hinge, paint)
    if (!tipper)
      f.box(
        ivory,
        s * (out + 0.003),
        belt - 0.209,
        (postEnd + cabBack) * 0.5,
        0.009,
        0.202,
        cabBack - postEnd,
        paint
      )
    const pts: P[] = []
    for (let i = 0; i <= 12; i++) pts.push(glassAt(s < 0 ? 0 : 1, i / 12))
    tube(f, black, pts, 0.028, 0.03, 5)
    for (const h of [belt + 0.05, roof - 0.165]) {
      const x0 = out - 0.194
      const start: P = [0, h, side(0, h) - 0.01]
      tube(
        f,
        black,
        [start, [s * x0 * 0.65, h, side(x0 * 0.65, h) - 0.01], [s * x0, h, side(x0, h) - 0.01]],
        0.026,
        0.03,
        5
      )
    }
    wingMirror(f, l, s, s < 0)
    const p = s * 0.445
    tube(
      f,
      black,
      [
        [p + 0.26, belt + 0.003, side(p + 0.26, belt) - 0.031],
        [p - 0.032, belt + 0.113, nose - 0.042],
        [p - 0.216, belt + 0.144, nose - 0.032],
      ],
      0.011,
      parked(0.12),
      4
    )
    f.rod(
      black,
      [p - 0.483, belt + 0.111, side(p - 0.483, belt) - 0.017],
      [p + 0.193, belt + 0.161, side(p + 0.193, belt) - 0.017],
      0.012,
      4,
      parked(0)
    )
    const z = side(s * out, bottom)
    const beltZ = side(s * out, belt - 0.206)
    f.box(
      tipper ? 0xe58134 : ivory,
      s * (out + 0.003),
      belt - 0.209,
      (hinge + beltZ) * 0.5,
      0.009,
      0.202,
      hinge - beltZ - 0.012,
      paint
    )
    if (tipper)
      f.box(
        0x482b1b,
        s * (out + 0.004),
        belt - 0.092,
        (hinge + beltZ) * 0.5,
        0.009,
        0.029,
        hinge - beltZ - 0.012,
        0.15
      )
    f.box(
      cab,
      s * (out - 0.042),
      roof - 0.055,
      (nose + cabBack + 0.472) * 0.5,
      0.086,
      0.084,
      cabBack - nose - 0.414,
      paint
    )
    f.box(
      cab,
      s * (out - 0.095),
      (floor + bottom) * 0.5,
      (z + hinge) * 0.5,
      0.188,
      floor - bottom,
      hinge - z - 0.016,
      paint
    )
  }
  if (tipper)
    f.rod(
      0x302a26,
      [0, belt + 0.05, nose - 0.012],
      [0, roof - 0.154, side(0, roof - 0.154) - 0.012],
      0.022,
      5,
      0.31
    )
  f.box(0x342f2b, 0, floor - 0.089, (nose + cabBack) * 0.5, out * 1.94, 0.152, cabBack - nose - 0.095)
  f.box(cab, 0, (roof + floor) * 0.5, cabBack - 0.043, out * 1.984, roof - floor - 0.026, 0.086, paint)
  f.box(0x312d29, 0, (roof + floor) * 0.5, cabBack - 0.098, out * 1.89, roof - floor - 0.092, 0.032)
  f.box(0x51483e, 0, roof - 0.114, (cabBack + nose) * 0.5, out * 1.906, 0.032, cabBack - nose - 0.461)
  f.box(0x594e41, 0, roof - 0.142, nose + 0.312, 0.241, 0.044, 0.098)
  f.box(0x928977, 0, roof - 0.144, nose + 0.364, 0.211, 0.028, 0.012, 0.43)
  const top = nose + 0.116
  f.loft(
    cab,
    0,
    [
      [roof - 0.099, out - 0.022, (cabBack - top) * 0.5, (top + cabBack) * 0.5, 0.63],
      [roof - 0.076, out + 0.016, (cabBack - top) * 0.5 + 0.029, (top + cabBack) * 0.5],
      [roof - 0.027, out - 0.006, (cabBack - top) * 0.5 + 0.003, (top + cabBack) * 0.5],
      [roof + 0.015, out - 0.086, (cabBack - top) * 0.5 - 0.064, (top + cabBack) * 0.5],
      [roof + 0.052, out - 0.26, (cabBack - top) * 0.5 - 0.194, (top + cabBack) * 0.5],
    ],
    f.detailed ? 28 : 16,
    0.212,
    paint
  )
  for (const s of [-1, 1]) {
    f.box(0x393734, s * 0.922, roof - 0.073, top - 0.026, 0.162, 0.065, 0.09)
    f.box(tipper ? amber : ivory, s * 0.922, roof - 0.066, top - 0.078, 0.134, 0.042, 0.032, 2.38)
    f.box(0x343330, s * out, roof - 0.085, (top + cabBack) * 0.5, 0.034, 0.027, cabBack - top - 0.11, 0.14)
    if (tipper) {
      const x = s * 0.86
      f.rod(black, [x, roof + 0.003, top + 0.38], [x, roof + 0.12, top + 0.38], 0.036, 5)
      f.rod(0x978e7a, [x, roof + 0.117, top + 0.438], [x, roof + 0.117, top + 0.016], 0.028, 9, trim, 0.077)
      f.rod(0x1d1b19, [x, roof + 0.117, top + 0.015], [x, roof + 0.117, top + 0.007], 0.065, 8)
    }
  }
  if (tipper) {
    f.grid(
      0x332d25,
      14,
      1,
      (u, v) => {
        const x = (2 * u - 1) * (out - 0.058)
        return [x, roof - 0.14 - v * 0.083, side(x, roof - 0.14) - 0.012 - v * 0.141]
      },
      0.15
    )
    f.box(black, 0, roof + 0.075, top + 0.307, 0.242, 0.071, 0.241)
    f.rod(0xf47619, [0, roof + 0.1, top + 0.307], [0, roof + 0.247, top + 0.307], 0.102, 12, 2.36, 0.083)
  } else {
    f.rod(black, [0.823, roof - 0.018, nose + 0.443], [0.899, roof + 0.353, nose + 0.581], 0.009, 4)
  }
}

function grille(f: Section, l: Layout) {
  const { nose, tipper, plate, lampX, lampY, belt, out, rail } = l
  const center = tipper ? 1.377 : 1.208,
    w = tipper ? 1.91 : 1.237,
    h = tipper ? 0.552 : 0.526
  const depth = nose - 0.036
  f.bezel(0x716653, 0, center, nose + 0.071, w + 0.063, h + 0.063, -0.096, 0.05, 0.22, 2)
  f.bezel(0x141718, 0, center, nose + 0.026, w, h, -0.064, 0.04, 0.04, 2)
  for (let i = -4; i <= 4; i++)
    f.box(0x3c3934, 0, center + i * 0.052, depth - 0.008, w - 0.033, 0.016, 0.018, 0.12)
  if (f.detailed)
    for (let i = -15; i <= 15; i++)
      f.box(0x36322e, ((w - 0.065) * i) / 30, center, depth - 0.003, 0.011, h - 0.014, 0.012)
  if (tipper) {
    for (let i = -1; i <= 1; i++) {
      f.box(0xb24b21, 0, center + i * 0.164, depth - 0.022, w - 0.018, 0.065, 0.054, paint)
      f.box(0xdda05e, 0, center + i * 0.164 + 0.028, depth - 0.048, w - 0.032, 0.009, 0.009, 0.15)
    }
    f.bezel(0x39271f, 0, belt - 0.207, nose - 0.011, 0.622, 0.202, -0.031, 0.02, 0.08, 2)
    f.marks.flat('DAC', [0, belt - 0.205, nose - 0.048], 0.529, 0.139, Math.PI)
    f.box(black, -0.638, center - 0.163, depth - 0.046, 0.415, 0.114, 0.044)
    f.marks.flat('6 TURBO', [-0.638, center - 0.162, depth - 0.072], 0.36, 0.082, Math.PI)
    for (let j = -5; j <= 5; j++) f.box(black, j * 0.113, 1.052, nose - 0.016, 0.093, 0.041, 0.045)
  } else {
    f.box(0x171816, 0, center + 0.046, depth - 0.023, 1.04, 0.173, 0.03)
    f.marks.flat('R O M A N', [0, center + 0.055, depth - 0.043], 0.923, 0.118, Math.PI)
    f.marks.flat('DIESEL', [0, center - 0.107, depth - 0.039], 0.426, 0.078, Math.PI)
  }
  const bumper = tipper ? 0x383432 : rail
  const z = nose - 0.108,
    height = tipper ? 0.485 : 0.385
  f.bezel(bumper, 0, lampY - 0.034, nose + 0.225, 2 * out + 0.073, height, -0.323, 0.079, 0.18, 3)
  f.box(black, 0, lampY + 0.005, z, 0.652, 0.166, 0.011)
  f.marks.flat(plate, [0, lampY + 0.008, z - 0.006], 0.565, 0.14, Math.PI)
  f.box(black, 0, lampY - height * 0.574, z + 0.051, 1.15, 0.079, 0.057)
  for (const s of [-1, 1]) {
    const x = lampX * s
    f.box(black, s * (out - 0.091), center, nose + 0.037, 0.184, 0.236, 0.135)
    for (const dir of [-1, 1])
      f.box(dir > 0 ? amber : ivory, s * (out - 0.091), center + 0.05 * dir, nose - 0.04, 0.154, 0.089, 0.03, 2.37)
    f.bezel(black, x, lampY, z + 0.078, 0.475, 0.235, -0.079, 0.054, 0.04, 2)
    if (tipper) {
      f.bezel(chrome, x, lampY, z + 0.048, 0.348, 0.176, -0.05, 0.048, trim, 2)
      f.bezel(0xffe6b2, x, lampY, z + 0.031, 0.32, 0.151, -0.035, 0.037, headlight, 2)
      f.box(0xecbd64, x, lampY - 0.178, z + 0.009, 0.205, 0.082, 0.024, 2.37)
      if (f.detailed)
        for (let i = -2; i <= 2; i++) f.box(iron, x + i * 0.084, lampY, z - 0.006, 0.008, 0.174, 0.008)
    } else {
      for (const dir of [1, -1]) {
        const a = x + 0.099 * dir
        f.rod(chrome, [a, lampY, z + 0.043], [a, lampY, z - 0.002], 0.093, 12, trim)
        f.rod(0xffe5b3, [a, lampY, z], [a, lampY, z - 0.006], 0.078, 12, headlight)
      }
    }
    f.box(0x25231f, s * 0.541, lampY, z, 0.135, 0.071, 0.019)
    if (f.detailed)
      for (const y of [lampY + 0.073, lampY - 0.076])
        f.rod(chrome, [s * 0.528, y, z + 0.004], [s * 0.528, y, z - 0.007], 0.015, 6, 0.25)
  }
}

/** In driver view the rigid mirror frame stays with the rear camera plane,
 * clear of any crushed exterior sheet metal. */
export function wingMirror(f: Coach, l: Layout, s: number, proxy = false) {
  const coat = (x: number) => (proxy ? parked(x) : x)
  const m = mirrorPose(l)
  const point = (u: number, v: number, z: number): P => [
    -s * (m.x + u * Math.cos(m.yaw) + z * Math.sin(m.yaw)),
    m.y + v,
    m.z + z * Math.cos(m.yaw) - u * Math.sin(m.yaw),
  ]
  tube(
    f,
    black,
    [
      [s * l.out, l.belt + 0.086, l.hinge - 0.059],
      point(0, -0.139, -0.086),
      point(0, 0.141, -0.086),
      [s * l.out, l.belt + 0.698, l.hinge - 0.062],
    ],
    0.013,
    coat(0.09),
    6
  )
  const trim = (z: number, w: number, h: number) => [
    point(-w, -h, z),
    point(w, -h, z),
    point(w, h, z),
    point(-w, h, z),
  ]
  const a = trim(-0.004, m.w * 0.5 + 0.013, m.h * 0.5 + 0.012)
  const b = trim(-0.094, m.w * 0.5 - 0.004, m.h * 0.5 - 0.007)
  for (let i = 0; i < 4; i++) f.panel(0x282728, [a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]], coat(0.11))
  f.panel(0x292927, b, coat(0.148))
  f.panel(black, a, coat(0.08))
  f.panel(0x707975, trim(-0.002, m.w * 0.5, m.h * 0.5), coat(0.44))
}

function door(f: Section, l: Layout, s: number) {
  const { out, hinge, tipper, floor, roof, belt, cab, size } = l
  const x = s * out,
    z0 = hinge + 0.001,
    z1 = hinge + size.doorWidth - 0.012,
    mid = (z0 + z1) * 0.5
  const d = z1 - z0,
    top = roof - 0.151
  f.box(cab, x - s * 0.043, (floor + belt) * 0.5, mid, 0.086, belt - floor, d, paint)
  f.box(tipper ? 0xe58134 : ivory, x + s * 0.003, belt - 0.209, mid, 0.01, 0.202, d, paint)
  if (tipper) {
    f.box(0x482b1b, x + s * 0.004, belt - 0.092, mid, 0.011, 0.029, d, 0.11)
    for (const j of [0, 1, 2]) {
      const z = z0 + 0.125 + j * 0.135
      f.panel(
        0x79331f,
        [
          [x + s * 0.011, belt - 0.311, z],
          [x + s * 0.011, belt - 0.11, z + 0.131],
          [x + s * 0.011, belt - 0.11, z + 0.232],
          [x + s * 0.011, belt - 0.311, z + 0.101],
        ],
        paint
      )
    }
  }
  f.marks.flat(
    tipper ? 'ȘANTIER  •  06' : 'I.C.R.A.',
    [x + s * 0.006, belt - 0.499, mid - 0.095],
    0.564,
    0.138,
    s * Math.PI * 0.5
  )
  f.box(black, x + s * 0.014, belt - 0.334, z1 - 0.162, 0.047, 0.049, 0.177)
  f.box(chrome, x + s * 0.039, belt - 0.319, z1 - 0.162, 0.012, 0.026, 0.167, trim)
  f.box(black, x + s * 0.002, belt - 0.492, z1 - 0.153, 0.014, 0.078, 0.245)
  f.marks.flat(
    tipper ? '26.280' : '8.135 F',
    [x + s * 0.011, belt - 0.492, z1 - 0.153],
    0.218,
    0.059,
    Math.PI * 0.5 * s
  )
  const q = z0 + 0.26
  const opening = (u: number, v: number): P => {
    const a = Math.max(0, 1 - Math.min(v, 1 - v) * 3) * Math.PI * 0.5
    const cut = 0.058 * (1 - Math.cos(a))
    const y =
      v < 1 / 3
        ? belt + 0.128 - 0.058 * Math.sin(a)
        : v > 2 / 3
          ? top - 0.116 + 0.058 * Math.sin(a)
          : mix(belt + 0.128, top - 0.116, (v - 1 / 3) * 3)
    const above = (y - belt) / (top - belt)
    return [x - s * 0.024, y, mix(z0 + 0.074 + cut + 0.044 * above, z1 - 0.075 - cut - 0.016 * above, u)]
  }
  f.glass.grid(glass, 2, 9, opening, windowFinish)
  for (const u of [0, 1]) {
    const z = u ? z1 : z0
    f.grid(cab, 1, 9, (k, v) => {
      const pt = opening(u, v)
      return [x, pt[1], mix(z, pt[2], k)]
    })
    f.box(cab, x - s * 0.049, (belt + top) * 0.5, z + (u ? -0.026 : 0.025), 0.092, top - belt, 0.052, paint)
    const seal: P[] = []
    for (let k = 0; k <= 9; k++) seal.push(opening(u, k / 9))
    tube(f, black, seal, 0.029, 0.035, 5)
  }
  for (const [h, b] of [
    [belt + 0.03, 0.09],
    [top - 0.023, 0.072],
  ]) {
    f.box(cab, x - s * 0.047, h, mid, 0.092, b, d, paint)
    f.box(black, x - s * 0.019, h + (h > belt + 0.2 ? -0.028 : 0.034), mid, 0.044, 0.041, d - 0.165)
  }
  f.box(black, x - s * 0.019, (belt + top) * 0.5, q, 0.041, top - belt - 0.113, 0.022)
  if (f.detailed) {
    f.box(0x413b32, x - s * 0.093, (floor + belt) * 0.5, mid, 0.049, belt - floor - 0.106, d - 0.052)
    f.box(0x292622, x - s * 0.143, belt - 0.444, mid - 0.073, 0.114, 0.054, 0.483)
    f.box(chrome, x - s * 0.12, belt - 0.141, mid - 0.195, 0.022, 0.035, 0.119, trim)
    tube(
      f,
      black,
      [
        [x - s * 0.121, belt - 0.474, z0 + 0.257],
        [x - s * 0.167, belt - 0.516, z0 + 0.318],
        [x - s * 0.159, belt - 0.557, z0 + 0.382],
      ],
      0.018,
      0.03
    )
  }
}

function cabin(f: Section, l: Layout) {
  const {
    size: { seatX: x, seatY: y, seatZ: z },
    nose,
    belt,
    out,
  } = l
  f.box(0x332e28, 0, belt - 0.162, nose + 0.269, 1.953, 0.287, 0.372, parked(0))
  f.box(0x201e1c, 0, belt - 0.059, nose + 0.303, out * 1.792, 0.091, 0.431, parked(0))
  f.box(0x352f26, 0, y + 0.279, z - 0.066, 0.541, 0.334, 1.08)
  f.box(0x211f1e, 0, y + 0.47, z - 0.053, 0.592, 0.063, 1.135)
  const helmZ = z - 0.39
  f.rod(iron, [-x, y + 0.379, nose + 0.395], [-x, y + 0.854, helmZ], 0.044, 8, parked(0))
  for (const s of [-1, 1]) {
    f.box(0x242322, s * x, y + 0.205, z, 0.429, 0.355, 0.383)
    f.box(0x504635, s * x, y + 0.367, z, 0.511, 0.13, 0.514)
    f.box(0x453d31, s * x, y + 0.704, z + 0.18, 0.511, 0.657, 0.145)
    f.box(0x2d2923, s * x, y + 1.068, z + 0.221, 0.297, 0.209, 0.148)
    if (f.detailed) {
      for (let j = -2; j <= 2; j++) f.box(0x60523d, s * x + 0.071 * j, y + 0.718, z + 0.101, 0.048, 0.482, 0.017)
      for (const h of [y + 0.979, y + 1.414])
        tube(
          f,
          black,
          [
            [s * (out - 0.044), h, z + 0.375],
            [s * (out - 0.132), h, z + 0.37],
            [s * (out - 0.13), h + 0.138, z + 0.356],
          ],
          0.015
        )
    }
  }
  if (f.detailed) {
    f.rod(black, [-0.246, y + 0.422, z - 0.39], [-0.317, y + 0.832, z - 0.207], 0.017, 6)
    f.ball(iron, -0.317, y + 0.839, z - 0.207, 0.037, 0.053, 0.037, 7)
    for (let j = -1; j < 2; j++) {
      const ax = -x + j * 0.117
      f.rod(black, [ax, belt - 0.081, nose + 0.511], [ax, belt - 0.081, nose + 0.537], 0.049, 12, parked(0))
      f.rod(
        ivory,
        [ax, belt - 0.081, nose + 0.54],
        [ax + j * 0.031, belt - 0.049, nose + 0.54],
        0.004,
        4,
        parked(0)
      )
    }
    for (let j = -3; j <= 3; j++)
      f.box(iron, 0.015 * j, belt - 0.103, nose + 0.523, 0.008, 0.127, 0.013, parked(0))
    f.box(0xc8bc96, 0.713, belt + 0.001, nose + 0.308, 0.338, 0.023, 0.174, parked(0))
    return
  }
  const coat = l.tipper ? 0x594431 : 0x45473c,
    skin = 0xc99065
  // Traffic cabs include a driver in their single opaque batch. The detailed
  // cabin is empty and seats the animated character received from the street.
  f.loft(
    coat,
    -x,
    [
      [y + 0.484, 0.179, 0.159, z],
      [y + 0.939, 0.23, 0.157, z],
      [y + 1.016, 0.134, 0.109, z - 0.031],
    ],
    8
  )
  for (const s of [-1, 1]) {
    f.rod(coat, [-x + 0.188 * s, y + 0.927, z - 0.033], [-x + s * 0.222, y + 0.712, z - 0.135], 0.074, 6)
    f.rod(coat, [-x + 0.222 * s, y + 0.714, z - 0.135], [-x + s * 0.206, y + 0.916, helmZ], 0.068, 6, 0.02, 0.043)
    f.ball(skin, -x + 0.206 * s, y + 0.916, helmZ, 0.041, 0.069, 0.048, 6)
  }
  f.rod(skin, [-x, y + 0.977, z - 0.026], [-x, y + 1.092, z - 0.051], 0.071, 7)
  f.loft(
    skin,
    -x,
    [
      [y + 1.028, 0.051, 0.056, z - 0.083, 0.46],
      [y + 1.056, 0.082, 0.091, z - 0.066, 0.59],
      [y + 1.131, 0.097, 0.112, z - 0.055],
      [y + 1.217, 0.1, 0.111, z - 0.048],
      [y + 1.272, 0.079, 0.087, z - 0.044],
    ],
    10,
    0.783
  )
  f.ball(0x322c25, -x, y + 1.177, z + 0.012, 0.108, 0.107, 0.079, 7)
  const cap = l.tipper ? 0x494134 : 0x21435a
  f.loft(
    cap,
    -x,
    [
      [y + 1.217, 0.109, 0.128, z - 0.047],
      [y + 1.274, 0.118, 0.124, z - 0.056],
      [y + 1.306, 0.092, 0.098, z - 0.047],
      [y + 1.318, 0.036, 0.027, z - 0.057],
    ],
    10,
    0.821
  )
  f.ball(cap, -x, y + 1.227, z - 0.155, 0.107, 0.017, 0.089, 8)
  f.box(0xbeba92, -x, y + 1.264, z - 0.18, 0.053, 0.025, 0.009)
  for (const s of [-1, 1]) {
    f.ball(0xa36747, -x + s * 0.1, y + 1.121, z - 0.031, 0.021, 0.036, 0.022, 5)
    f.box(0x2f2922, -x + s * 0.04, y + 1.163, z - 0.16, 0.055, 0.013, 0.012)
    f.box(0x2f261c, -x + s * 0.04, y + 1.147, z - 0.161, 0.024, 0.01, 0.013)
    f.panel(0x786c55, [
      [-x + s * 0.145, y + 1.003, z - 0.093],
      [-x + s * 0.077, y + 1.031, z - 0.129],
      [-x + s * 0.064, y + 0.907, z - 0.15],
    ])
  }
  f.rod(skin, [-x, y + 1.166, z - 0.15], [-x, y + 1.107, z - 0.181], 0.01, 5, 0, 0.022)
  f.box(0x51331f, -x, y + 1.085, z - 0.162, 0.088, 0.015, 0.009)
  f.box(0x41291e, -x, y + 1.063, z - 0.156, 0.037, 0.005, 0.006)
  const rim: P[] = []
  for (let i = 0; i <= 16; i++)
    rim.push([
      -x + 0.213 * Math.sin((tau * i) / 16),
      y + 0.863 + 0.139 * Math.cos((tau * i) / 16),
      helmZ - 0.16 * Math.cos((tau * i) / 16),
    ])
  tube(f, 0x211e1a, rim, 0.018, 0.045, 4)
}

export function buildCab(f: Section, l: Layout) {
  shell(f, l)
  grille(f, l)
  cabin(f, l)
  const doors = []
  for (const s of [-1, 1]) {
    const panel = f.detailed ? new Section() : f
    door(panel, l, s)
    if (f.detailed) doors.push({ s, parts: panel.bake() })
  }
  return doors
}
