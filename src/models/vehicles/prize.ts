import type { P } from '../forms.ts'
import { type Coach, chrome, iron, rubber, trim, tube } from './fabrication.ts'

/** Slim bolt-on carrier. The crossbars sit clear of the domed 1300 roof
 * and the four hooks turn back under its welded rain gutters. */
export function familyRack(f: Coach) {
  const ash = 0xc38743,
    walnut = 0x7d4323,
    mounts = [-0.258, 0.475]
  for (const z of mounts) {
    for (const s of [-1, 1]) {
      f.box(rubber, 0.616 * s, 1.403, z, 0.034, 0.021, 0.103)
      if (!f.detailed) {
        f.rod(chrome, [0.616 * s, 1.406, z], [0.574 * s, 1.48, z], 0.017, 5, trim)
        continue
      }
      tube(
        f,
        chrome,
        [
          [0.61 * s, 1.386, z],
          [0.635 * s, 1.391, z],
          [0.635 * s, 1.41, z],
          [0.607 * s, 1.467, z],
          [0.593 * s, 1.48, z],
          [0.57 * s, 1.48, z],
        ],
        0.012,
        trim,
        8
      )
      f.rod(iron, [0.607 * s, 1.401, z], [0.65 * s, 1.401, z], 0.01, 6, 0.49)
    }
    f.rod(chrome, [-0.582, 1.48, z], [0.582, 1.48, z], 0.014, f.detailed ? 10 : 5, trim)
    for (const s of [-1, 1]) {
      f.rod(chrome, [0.523 * s, 1.48, z], [0.544 * s, 1.563, z], 0.009, 7, trim)
      f.box(rubber, 0.523 * s, 1.491, z, 0.027, 0.016, 0.031)
    }
  }
  for (const s of [-1, 1]) {
    const z = 0.1085 + s * 0.47
    tube(
      f,
      chrome,
      [
        [-0.544, 1.562, z - s * 0.05],
        [-0.536, 1.562, z - s * 0.021],
        [-0.511, 1.562, z - s * 0.004],
        [-0.487, 1.562, z],
        [0.487, 1.562, z],
        [0.511, 1.562, z - s * 0.004],
        [0.536, 1.562, z - s * 0.021],
        [0.544, 1.562, z - s * 0.05],
      ],
      0.01,
      trim,
      f.detailed ? 8 : 4
    )
    f.rod(chrome, [0.544 * s, 1.562, -0.312], [0.544 * s, 1.562, 0.529], 0.01, 8, trim)
    f.rod(chrome, [0.518 * s, 1.495, -0.343], [0.518 * s, 1.495, 0.56], 0.008, 7, trim)
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.147
    f.box(walnut, x, 1.499, 0.1085, 0.064, 0.014, 0.898, 0.115)
    if (!f.detailed) continue
    // Crown each lath. Slightly meandering growth rings run along the grain.
    f.grid(
      i % 2 ? ash : 0xb47839,
      16,
      3,
      (u, v) => [x + 0.064 * (u - 0.5), 1.5085 - 0.003 * (2 * u - 1) ** 14, 0.1085 + 0.898 * (v - 0.5)],
      0.14,
      (u, v) => 0.875 + 0.09 * Math.sin(u * 45 + i + v) + 0.06 * Math.sin(29 * u + 9 * i - 2 * v)
    )
    for (const z of mounts) f.rod(chrome, [x, 1.507, z], [x, 1.511, z], 0.0075, 7, trim)
  }
}

/** Oatmeal slipcovers with a narrow, two-colour diamond weave on both faces. */
export function familySeat(f: Coach, x: number) {
  const ecru = 0xe7d2a4,
    red = 0x8c3328,
    green = 0x245044
  // Stow the webbing alongside the bolster so it clears the woven insert.
  const side = Math.sign(x)
  f.box(rubber, 0.642 * side, 1.169, 0.12, 0.043, 0.064, 0.078)
  f.grid(
    0x242321,
    2,
    5,
    (u, v) => [side * (0.622 - 0.007 * Math.sin(v * Math.PI)), 1.18 - 0.74 * v, 0.096 + 0.048 * u],
    0
  )
  f.box(iron, 0.616 * side, 0.891, 0.12, 0.014, 0.025, 0.057, 0.39)
  f.box(rubber, 0.1 * side, 0.514, 0.065, 0.039, 0.09, 0.057)
  f.box(red, 0.1 * side, 0.559, 0.065, 0.031, 0.006, 0.043)
  // Align the centre insert with the bends in the standard seat back.
  const bends = [
    [0.545, 0.016],
    [0.673, 0.041],
    [0.894, 0.109],
    [0.951, 0.12],
  ]
  const cloth = (u: number, v: number, layer = 0): P => {
    const [y, z] = bends[Math.round(3 * v)]
    return [x + 0.155 * u, y, z - 0.005 + 0.004 * u ** 4 - layer * 0.001]
  }
  f.grid(
    0xcba778,
    24,
    3,
    (u, v) => cloth(2 * u - 1, v),
    0,
    (u, v) => 0.79 + 0.086 * Math.cos(24 * Math.PI * u) + 0.13 * v
  )
  for (const s of [-1, 1]) {
    f.grid(red, 1, 3, (u, v) => cloth(s * (0.78 + u * 0.052), v, 1), 0)
    f.grid(green, 1, 3, (u, v) => cloth(s * (0.86 + u * 0.023), v, 1), 0)
  }
  f.loft(
    0xb59970,
    x,
    [
      [1.01, 0.135, 0.06, 0.195, 0.61],
      [1.046, 0.156, 0.064, 0.199],
      [1.158, 0.152, 0.063, 0.208],
      [1.182, 0.109, 0.044, 0.219],
    ],
    16,
    0.48
  )
  for (const side of [-1, 1]) {
    const weave = (u: number, v: number, layer = 0): P => [
      x + u * 0.121,
      1.101 + v * 0.049,
      0.203 + v * 0.004 + side * (0.065 - 0.008 * u ** 4 + layer * 0.001),
    ]
    f.grid(ecru, 12, 2, (u, v) => weave(2 * u - 1, 2 * v - 1), 0)
    for (const row of [-1, 1]) {
      f.grid(red, 10, 1, (u, v) => weave(2 * u - 1, row * (0.78 + 0.12 * v), 1), 0)
    }
    for (let j = -2; j <= 2; j++) {
      const centre = j * 0.397
      for (const [w, h, c, k] of [
        [0.185, 0.62, j % 2 ? green : red, 1],
        [0.067, 0.28, ecru, 2],
      ])
        f.panel(c, [weave(centre - w, 0, k), weave(centre, h, k), weave(centre + w, 0, k), weave(centre, -h, k)])
    }
  }
}

/** A small brass and green enamel CEC keepsake below the mirror. */
export function savingsCharm(f: Coach) {
  const brass = 0xe6b95e
  f.rod(0x90623a, [0, 0, 0], [0, -0.044, 0], 0.001, 6)
  f.ball(brass, 0, -0.042, 0, 0.004, 0.005, 0.004, 8, 0.23)
  for (const [r, y, z, c] of [
    [0.023, 0.024, 0, brass],
    [0.02, 0.021, 0.001, 0x115038],
    [0.02, 0.021, -0.001, 0x115038],
  ]) {
    f.panel(
      c,
      [
        [-r, -0.068 + y, z],
        [r, -0.068 + y, z],
        [r, -0.068 - y * 0.52, z],
        [0, -0.068 - y, z],
        [-r, -0.068 - y * 0.52, z],
      ],
      0.09
    )
  }
  for (const x of [-0.012, 0, 0.012]) {
    f.box(0xffdf8b, x - 0.0035, -0.064, 0.0015, 0.0025, 0.014, 0.0007)
    for (const y of [-0.0578, -0.0702]) f.box(0xffdf8b, x, y, 0.0015, 0.009, 0.0022, 0.0007)
    if (!x) f.box(0xffdf8b, x, -0.064, 0.0015, 0.0075, 0.002, 0.0007)
  }
  f.ball(brass, 0, -0.079, 0.0012, 0.0025, 0.0025, 0.0012, 7, 0.23)
}
