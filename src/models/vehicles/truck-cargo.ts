import type { P } from '../forms.ts'
import { amber, black, iron, ivory, mix, paint, red, tau, tube } from './fabrication.ts'
import type { Layout, Section } from './truck-frame.ts'

function reflectors(f: Section, l: Layout, y: number, z: number) {
  for (const s of [-1, 1]) {
    for (const [h, c] of [
      [0.147, ivory],
      [0.114, red],
    ]) {
      const x = 0.922 * s,
        depth = z + (c === red ? 0.005 : 0)
      f.panel(
        c,
        [
          [x - h, y + h * 0.63, depth],
          [x + h, y + h * 0.63, depth],
          [x, y - h, depth],
        ],
        c === red ? 2.36 : 0.16
      )
    }
  }
  f.marks.flat(l.tipper ? '60' : '80', [-0.524, y, z + 0.008], 0.248, 0.248)
}

function aggregate(f: Section) {
  let seed = 81849
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const colors = [0x595348, 0x645d54, 0x6d6761, 0x857867, 0x544d42, 0x493f36, 0x894834]
  function pile(x: number, z: number) {
    const mound = 1 - Math.abs(x * 0.903) ** 1.68 - Math.abs((z - 1.04) / 2.64) ** 3
    return 2.175 + 0.467 * mound + 0.079 * Math.sin(z * 3.35 + x * 3) + 0.045 * Math.sin(x * 11 - z)
  }
  f.grid(
    0x756960,
    f.detailed ? 21 : 13,
    f.detailed ? 44 : 24,
    (u, v) => {
      const x = (u - 0.5) * 2.277,
        z = mix(-1.455, 3.546, v)
      return [x, pile(x, z) + rand() * 0.134, z]
    },
    0,
    () => 0.354 + rand() * 0.91
  )
  // Vary the fracture plane and silhouette as well as the stone color.
  for (let i = 0; i < (f.detailed ? 242 : 104); i++) {
    const x = (rand() - 0.5) * 1.964,
      z = rand() * 4.736 - 1.29
    const radius = 0.058 + rand() * 0.15,
      h = 0.067 + rand() * 0.096,
      k = colors[Math.floor(rand() * colors.length)]
    const a = rand() * tau
    const foot: P[] = [],
      cap: P[] = []
    for (let j = 0; j < 4; j++) {
      const t = a + j * Math.PI * 0.5 + (rand() - 0.5) * 0.49,
        r = radius * (0.86 + rand() * 0.28)
      const dx = r * Math.cos(t),
        dz = r * Math.sin(t)
      foot.push([x + dx, pile(x + dx, z + dz) - 0.057, z + dz])
      const nx = x + dx * (0.38 + rand() * 0.4),
        nz = z + dz * (0.46 + rand() * 0.3)
      cap.push([nx, pile(nx, nz) + h + rand() * 0.049, nz])
    }
    f.panel(k, cap, 0, [0.84, 1, 0.97, 0.88])
    for (let j = 0; j < 4; j++) {
      const n = (j + 1) % 4
      f.panel(k, [foot[j], cap[j], cap[n], foot[n]], 0, [0.38, 0.83, 0.97, 0.41])
    }
  }
  for (const [x, z, r] of [
    [-0.49, -0.23, -0.52],
    [0.325, 2.1, 0.68],
    [-0.655, 1.58, 0.27],
  ]) {
    const y = pile(x, z) - 0.095
    const p = (u: number, v: number, h: number): P => [
      x + u * Math.cos(r) + v * Math.sin(r),
      y + h - 0.35 * v,
      z - u * Math.sin(r) + v * Math.cos(r),
    ]
    const a = p(-0.346, -0.19, 0.188),
      b = p(0.376, -0.194, 0.142),
      c = p(0.309, 0.22, 0.187),
      d = p(-0.388, 0.166, 0.228)
    f.panel(0x928879, [a, b, c, d])
    f.panel(0x615849, [a, d, p(-0.377, 0.19, -0.058), p(-0.295, -0.124, -0.023)])
    f.panel(0x776b5e, [b, a, p(-0.295, -0.124, -0.023), p(0.351, -0.089, -0.035)])
    f.panel(0x786a5d, [c, b, p(0.351, -0.089, -0.035), p(0.292, 0.197, -0.143)])
    f.panel(0x857a66, [d, c, p(0.292, 0.197, -0.143), p(-0.377, 0.19, -0.058)])
    for (const dir of [-1, 1])
      tube(
        f,
        0x613720,
        [p(dir * 0.151, 0.1, 0.047), p(dir * 0.18, -0.266, 0.138), p(dir * 0.201, -0.343, 0.273)],
        0.014,
        0.118,
        4
      )
  }
}

/** Rolled-lip aggregate body. The forward edge is swept back at the bottom,
 * so the vertical stiffeners, ladder and paint all follow a common rake. */
function tipper(f: Section, l: Layout) {
  const high = 2.484,
    low = 1.286,
    end = l.rear - 0.053,
    start = -1.68
  const body = 0x96602a,
    lip = 0xb87834,
    shade = 0x734522
  const rake = (v: number) => 0.328 * (1 - v)
  const center = (start + end) * 0.5
  const length = end - start
  f.box(0x443222, 0, low - 0.054, center + 0.159, 2.224, 0.156, length - 0.266, 0.13)
  f.box(body, 0, (high + low) * 0.5, end, 2.247, high - low, 0.084, paint)
  f.grid(shade, 4, 1, (u, v) => [2.343 * (u - 0.5), mix(low, high, v), start + rake(v)])
  f.grid(0x322c25, 4, 1, (u, v) => [2.23 * (u - 0.5), mix(low, high, v), start + rake(v) + 0.028])
  for (const s of [-1, 1]) {
    const x = s * 1.168
    const wall = (w: number, y: number, z: number): P => [
      s * (1.138 + 0.032 * y + w),
      mix(low, high, y),
      z + rake(y),
    ]
    f.grid(
      body,
      6,
      3,
      (u, v) => wall(0, v, mix(start, end - rake(v), u)),
      paint,
      (_u, v) => 0.58 + 0.42 * v
    )
    f.grid(shade, 5, 1, (u, v) => wall(-0.034, v, mix(start, end - rake(v), u)), paint)
    f.box(lip, x, high, center, 0.148, 0.156, length + 0.095, paint)
    f.box(0x8e552b, x, low, center + 0.158, 0.157, 0.141, length - 0.19, paint)
    f.box(0x4c3320, x + s * 0.002, high + 0.075, center, 0.144, 0.016, length + 0.079, 0.16)
    for (let j = 0; j < 7; j++) {
      const z = start + 0.057 + (j * (length - 0.443)) / 6
      const w = j === 0 ? 0.178 : 0.117
      f.grid(
        lip,
        3,
        1,
        (u, v) => {
          const k = Math.round(u * 3)
          return wall([-0.019, 0.072, 0.072, -0.019][k], v, z + w * [-0.643, -0.424, 0.424, 0.643][k])
        },
        paint,
        (u, v) => 0.611 + 0.36 * v + 0.167 * Math.sin(u * Math.PI)
      )
      if (j !== 6) {
        const depth = 0.57 + 0.28 * Math.sin(j * 3.11 + s * 1.26)
        f.marks.print(
          j % 2 ? 'rust' : 'scuffs',
          (u, v) => wall(0.006, 0.937 - depth * (1 - v), z + 0.077 + 0.641 * ((s + j * 3) % 4 < 2 ? u : 1 - u)),
          2,
          2
        )
      }
      if (f.detailed)
        for (const h of [0.129, 0.837]) {
          const v = wall(0.071, h, z),
            p = wall(0.084, h, z)
          f.rod(0x4b3324, v, p, 0.019, 6, 0.22)
        }
    }
    for (let k = 0; k < 4; k++) {
      const h = 0.14 + 0.211 * k
      f.rod(0x775030, wall(0.072, h, start + 0.127), wall(0.072, h, start + 0.798), 0.019, 5, 0.24)
    }
    f.box(0x633f25, x, high - 0.554, end - 0.03, 0.146, 1.217, 0.161, 0.2)
    f.rod(iron, [s * 1.001, high + 0.017, end], [s * 1.247, high + 0.017, end], 0.096, 8, 0.153)
    f.box(0x4b3825, x, low - 0.092, end - 0.11, 0.166, 0.231, 0.256, 0.14)
    for (const z of [-1.127, 0.37, 1.87, 3.282]) {
      f.box(black, x + s * 0.07, low - 0.085, z, 0.02, 0.095, 0.152)
      f.box(amber, x + s * 0.087, low - 0.085, z, 0.014, 0.063, 0.117, 2.36)
    }
    f.panel(
      shade,
      [
        [x, high, start + 0.036],
        [x, high, start - 0.131],
        [x, 3.209, start - 0.69],
        [x, 3.209, start - 0.193],
      ],
      paint
    )
    f.panel(
      lip,
      [
        [x, high, start + 0.033],
        [x, high, start - 0.081],
        [x, 3.232, start - 0.263],
        [x, 3.232, start - 0.135],
      ],
      paint
    )
    f.box(body, x, 3.221, -2.323, 0.098, 0.132, 0.949, paint)
    f.marks.flat('DAC', [s * 1.219, 3.22, -2.219], 0.315, 0.076, s * Math.PI * 0.5)
    for (const y of [low + 0.092, high - 0.096]) {
      f.box(lip, s * 0.506, y, end + 0.061, 1.151, 0.147, 0.117, paint)
    }
    for (const z of [start + 0.404, end - 0.312]) {
      f.rod(iron, [s * 0.76, low - 0.155, z], [s * 0.76, low - 0.04, z], 0.086, 8, 0.151)
    }
  }
  f.grid(body, 5, 1, (u, v) => [2.334 * (u - 0.5), mix(high, 3.22, v), start - 0.194 * v], paint)
  f.box(0x71431e, 0, 3.204, -2.329, 2.334, 0.071, 0.915, paint)
  f.box(0xcc8d43, 0, 3.243, -2.805, 2.417, 0.087, 0.089, paint)
  for (const x of [-0.78, -0.392, 0, 0.392, 0.78]) f.box(shade, x, 3.248, -2.297, 0.055, 0.064, 0.877, paint)
  for (const x of [-1.064, -0.723, 0, 0.723, 1.064])
    f.box(lip, x, (low + high) * 0.5, end + 0.062, 0.09, high - low, 0.121, paint)
  f.marks.flat('scuffs', [0, 1.856, end + 0.047], 2.152, 1.005)
  f.box(0x432d1b, 0, 2.109, end + 0.127, 1.283, 0.204, 0.021)
  f.marks.flat('PĂSTRAȚI  DISTANȚA', [0, 2.113, end + 0.143], 1.192, 0.135)
  reflectors(f, l, 1.634, end + 0.065)
  aggregate(f)
}

function supplies(f: Section, z: number) {
  // Rear curtain left partly rolled up. An offset stack of slatted bread trays
  // is visible in the chase view. The rope and retaining rail span the opening.
  f.box(0x322b21, 0, 1.906, z - 1.138, 2.261, 1.735, 0.111)
  for (let i = 0; i < 3; i++) {
    const x = -0.732 + i * 0.72,
      p = z - 0.433 - i * 0.076
    for (let j = 0; j < (i === 1 ? 4 : 3); j++) {
      const h = 1.332 + j * 0.318
      f.box(0x583f25, x, h, p, 0.661, 0.26, 0.591)
      for (const s of [-1, 1]) {
        f.box(0x8c6237, x, h + 0.078 * s, p + 0.304, 0.665, 0.088, 0.041)
        f.box(0x74512f, x + 0.304 * s, h, p + 0.33, 0.049, 0.299, 0.043)
      }
      if (j === (i === 1 ? 3 : 2))
        for (let k = -1; k <= 1; k++) {
          f.ball(0xc68a44, x + k * 0.198, h + 0.155, p, 0.095, 0.058, 0.259, 6)
          if (f.detailed)
            for (let b = -1; b <= 1; b++)
              f.rod(
                0x9b6036,
                [x + k * 0.198 - 0.043, h + 0.209, p + b * 0.098 - 0.018],
                [x + k * 0.198 + 0.049, h + 0.203, p + b * 0.098 + 0.028],
                0.008,
                4
              )
        }
    }
  }
  for (const s of [-1, 1]) {
    f.loft(
      0xa7885d,
      s * 0.685,
      [
        [2.097, 0.182, 0.194, z - 0.682],
        [2.149, 0.243, 0.241, z - 0.673],
        [2.395, 0.222, 0.245, z - 0.647],
        [2.49, 0.065, 0.067, z - 0.616],
        [2.537, 0.084, 0.093, z - 0.611],
      ],
      8,
      0.782
    )
  }
  tube(
    f,
    0xb7a381,
    [
      [-1.126, 2.288, z - 0.16],
      [-0.552, 2.239, z - 0.143],
      [0.24, 2.201, z - 0.148],
      [1.174, 2.32, z - 0.16],
    ],
    0.018,
    0.021,
    5
  )
}

function breadLorry(f: Section, l: Layout) {
  const start = -1.956,
    end = l.rear - 0.027,
    center = (start + end) * 0.5,
    length = end - start
  const blue = 0x326d86,
    light = 0x51889a,
    canvas = 0x65634c,
    hem = 0x383c31
  const y0 = 1.153,
    y1 = 1.782,
    top = 3.012
  const bays = 7,
    n = f.detailed ? 70 : 35
  f.box(0x4c3728, 0, 1.094, center, 2.381, 0.167, length + 0.114, 0.132)
  for (const s of [-1, 1]) {
    const x = s * 1.155
    f.box(blue, x, (y1 + y0) * 0.5, center, 0.053, y1 - y0, length, paint)
    for (let j = 0; j < 5; j++) {
      const y = mix(y0, y1, j / 4)
      f.box(
        j % 2 ? 0x2d5872 : light,
        x + s * (j === 4 ? -0.014 : 0.033),
        y,
        center,
        0.047,
        j > 0 && j < 4 ? 0.027 : 0.069,
        length,
        0.145
      )
    }
    for (let i = 0; i <= 6; i++) {
      const z = start + (length * i) / 6
      f.box(
        i % 2 ? 0x304c58 : light,
        x + s * 0.034,
        (y0 + y1) * 0.5 - 0.054,
        z,
        0.063,
        y1 - y0 - 0.051,
        i % 2 ? 0.054 : 0.097,
        paint
      )
      f.box(0x322e29, x + s * 0.047, 1.182, z, 0.066, 0.148, 0.119, 0.119)
      f.rod(0x978369, [x + s * 0.051, 1.145, z - 0.1], [x + s * 0.051, 1.145, z + 0.1], 0.032, 5, 0.121)
      if (i % 2 === 0) f.box(amber, s * 1.202, 1.059, z, 0.024, 0.065, 0.114, 2.36)
    }
    // Seams pull the faded canvas into scallops between hoops. Transfer
    // tessellation samples exactly the same folds to avoid floating signage.
    const cloth = (u: number, v: number): P => {
      const phase = u * bays
      const sag = Math.sin(Math.PI * phase) ** 2
      const ripple = Math.sin(phase * 13 + v * 5) * 0.019 + Math.sin(phase * 22 - v * 4.5) * 0.009
      const w =
        1.151 +
        0.011 * sag +
        0.034 * (1 - v) +
        ripple * 0.62 * (1 - v) ** 1.9 -
        0.018 * Math.sin(v * Math.PI) +
        0.04 * (1 - v) ** 2
      return [s * w, mix(1.761 - 0.064 * sag, top - 0.036 * sag, v), mix(start, end, u)]
    }
    f.grid(
      canvas,
      n,
      7,
      cloth,
      0.029,
      (u, v) => 0.81 + 0.16 * v + 0.083 * Math.cos(tau * bays * u) + 0.054 * Math.sin(63 * u - 8 * v)
    )
    f.marks.print(
      'PÂINE',
      (u, v) => {
        const p = cloth(0.226 + 0.548 * (s < 0 ? u : 1 - u), 0.262 + 0.532 * v)
        p[0] += s * 0.017
        return p
      },
      f.detailed ? 44 : 24,
      5
    )
    for (let i = 0; i < bays; i++) {
      const a = i / bays,
        b = (i + 1) / bays
      const rope: P[] = []
      for (let j = 0; j < 5; j++) {
        const p = cloth(mix(a, b, j * 0.25), j === 0 || j === 4 ? 0.94 : 0.051)
        p[0] = s * 1.247
        if (j === 0 || j === 4) {
          const g = cloth(j ? b : a, 0.048)
          g[0] = s * 1.245
          if (j === 0) {
            const high = cloth(a, 1)
            high[0] += s * 0.013
            const mid = cloth(a, 0.43)
            mid[0] += s * 0.014
            tube(f, 0x474536, [g, mid, high], 0.014, 0.016, 4)
          }
          rope.push(g)
        } else rope.push([p[0], j === 2 ? 1.403 : p[1], p[2]])
      }
      tube(f, 0xbdab80, rope, 0.012, 0.014, 4)
      f.box(0x403429, x + s * 0.054, 1.414, center + length * ((i + 0.5) / bays - 0.5), 0.041, 0.068, 0.084)
      const hemPts: P[] = []
      for (let j = 0; j < 6; j++) hemPts.push(cloth(mix(a, b, j * 0.2), 0.006))
      tube(f, hem, hemPts, 0.017, 0.024, 4)
    }
    f.box(blue, x, 2.045, start, 0.069, 1.879, 0.075, paint)
    f.box(light, x, 1.761, end, 0.069, 1.267, 0.067, paint)
  }
  const ridge = (u: number, v: number): P => [
    (u - 0.5) * 2.302,
    top + 0.146 * Math.sin(u * Math.PI) - 0.036 * Math.sin(v * bays * Math.PI) ** 2,
    mix(start, end, v),
  ]
  f.grid(canvas, 10, n, ridge, 0.022, (_u, v) => 0.91 + 0.108 * Math.cos(tau * bays * v))
  f.grid(canvas, 10, 1, (u, v) => [2.302 * (u - 0.5), mix(1.17, ridge(u, 0)[1], v), start + 0.018], 0.02)
  f.box(blue, 0, 1.529, end, 2.32, 0.726, 0.061, paint)
  for (let j = 0; j < 5; j++) f.box(light, 0, y0 + j * 0.177, end + 0.042, 2.349, 0.032, 0.047, paint)
  for (const x of [-1.111, -0.388, 0.39, 1.119]) {
    f.box(0x365466, x, 1.523, end + 0.052, 0.066, 0.774, 0.049, paint)
    f.rod(iron, [x - 0.098, 1.181, end + 0.071], [x + 0.098, 1.181, end + 0.071], 0.033, 7, 0.167)
  }
  reflectors(f, l, 1.578, end + 0.073)
  f.marks.flat('I.C.R.A.', [0, 1.526, end + 0.072], 0.632, 0.164)
  supplies(f, end)
  const curtain = (u: number, v: number): P => {
    const sag = 1.708 + 0.794 * Math.min(1, u * 2.85) + 0.162 * Math.sin(u * 3.628) - 0.222 * u ** 4
    return [
      mix(-1.151, 1.151, u),
      mix(sag, ridge(u, 1)[1], v),
      end - 0.039 + 0.048 * Math.cos(53 * u + 3 * v) * (1 - v),
    ]
  }
  f.grid(canvas, 36, 6, curtain, 0.018, (u, v) => 0.836 + 0.11 * v + 0.093 * Math.sin(55 * u + 3 * v))
  const roll: P[] = []
  for (let i = 0; i <= 30; i++) roll.push(curtain(i / 30, 0))
  tube(f, hem, roll, 0.046, 0.023, 6)
  for (const u of [0.241, 0.619, 0.88]) {
    const [x, y, z] = curtain(u, 0)
    tube(
      f,
      0xa89562,
      [
        [x, y - 0.025, z - 0.05],
        [x, y - 0.046, z + 0.027],
        [x, y + 0.068, z + 0.064],
        [x, top + 0.044, end + 0.023],
      ],
      0.022,
      0.025,
      5
    )
  }
}

export function cargo(f: Section, l: Layout) {
  if (l.tipper) tipper(f, l)
  else breadLorry(f, l)
}
