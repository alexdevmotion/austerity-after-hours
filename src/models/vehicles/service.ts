import { exteriorBlades } from './blades.ts'
import { Coach, amber, black, iron, chrome, glass, ivory, red, rubber, tube, mix } from './fabrication.ts'
import type { P } from '../forms.ts'
import type { Markings } from './markings.ts'
import { wheel } from './runningGear.ts'
import { wingMirror } from './mirrors.ts'
import { doorSpace, ministryVan, vanStyle } from '../../fleet.ts'
import { vanPlate } from '../../plates.ts'

const dark = 0x303535
export const vanMirrors = {
  size: ministryVan,
  wide: 1.015,
  vintage: false,
  modern: false,
  pickup: true,
  doorStart: doorSpace({ style: vanStyle }).hinge,
  color: 0x233339,
  belt: () => 1.369,
  side: (s: number, z: number, y: number): P => [s * 0.985, y, z],
}
/** Ribbed, moulded light-bar covers. The inner reflector sweeps are
 * animated in the steel pass, with the sockets and mounting feet. */
function warningBar(f: Coach) {
  f.box(iron, 0, 2.393, -1.117, 1.386, 0.051, 0.35, 0.36)
  f.box(chrome, 0, 2.412, -1.117, 1.334, 0.016, 0.344, 0.57)
  f.box(black, 0, 2.474, -1.117, 0.146, 0.133, 0.302, 0.097)
  for (let i = 0; i < 4; i++) f.box(iron, 0, 2.432 + i * 0.027, -1.272, 0.127, 0.009, 0.023, 0.244)
  for (const s of [-1, 1]) {
    const centre = 0.362 * s
    const bands = [
      [2.414, 0.94],
      [2.429, 1],
      [2.522, 0.982],
      [2.544, 0.895],
      [2.551, 0.789],
      [2.551, 0],
    ]
    const shape = (t: number) => Math.sign(t) * Math.pow(Math.abs(t), 0.384)
    f.grid(
      s < 0 ? 0xb41720 : 0x174dc8,
      24,
      5,
      (u, v) => {
        const t = 2 * Math.PI * u
        const [y, r] = bands[Math.round(v * 5)]
        return [centre + 0.309 * r * shape(Math.sin(t)), y, -1.117 + 0.16 * r * shape(Math.cos(t))]
      },
      4
    )
    for (const dx of [-0.238, 0.238]) {
      f.rod(chrome, [centre + dx, 2.541, -1.117], [centre + dx, 2.556, -1.117], 0.012, 7, 0.54)
    }
  }
}

// A pressed rear step with rubber overriders, and three separate lenses in
// each upright lamp. The narrow dark gaps remain visible under braking.
function vanTail(f: Coach, detailed: boolean) {
  f.bezel(dark, 0, 0.414, 2.273, 1.944, 0.204, 0.21, 0.067, 0.121, detailed ? 3 : 1)
  if (detailed) {
    f.box(iron, 0, 0.439, 2.483, 1.592, 0.024, 0.009, 0.47)
    for (let i = 0; i < 3; i++) f.box(rubber, 0, 0.517, 2.382 + i * 0.034, 1.482, 0.012, 0.023, 0.063)
    f.rod(iron, [-0.642, 0.267, 2.073], [-0.677, 0.235, 2.486], 0.042, 10, 0.51)
    f.rod(black, [-0.677, 0.235, 2.483], [-0.677, 0.235, 2.488], 0.034, 10, 0.032)
  }
  for (const s of [-1, 1]) {
    const x = s * 0.848
    if (!detailed) {
      f.box(red, x, 0.945, 2.403, 0.134, 0.27, 0.082, 1.82)
      f.box(amber, x, 1.142, 2.403, 0.134, 0.105, 0.082, 2.25)
      f.box(ivory, x, 0.765, 2.403, 0.134, 0.069, 0.082, 2.25)
      f.box(ivory, s * 0.417, 0.931, 2.436, 0.721, 0.185, 0.081)
      continue
    }
    f.bezel(black, x, 0.966, 2.344, 0.149, 0.495, 0.091, 0.031, 0.049, 2)
    f.bezel(red, x, 0.945, 2.417, 0.127, 0.271, 0.043, 0.018, 1.82, 1)
    f.bezel(amber, x, 1.142, 2.417, 0.127, 0.105, 0.043, 0.018, 2.25, 1)
    f.bezel(ivory, x, 0.765, 2.417, 0.127, 0.069, 0.043, 0.018, 2.25, 1)
    f.bezel(0xdacdb1, s * 0.417, 0.931, 2.389, 0.711, 0.176, 0.088, 0.026, 0.148, 2)
    f.bezel(rubber, s * 0.77, 0.422, 2.417, 0.298, 0.156, 0.087, 0.043, 0.056, 2)
    f.bezel(0xa41f1d, s * 0.769, 0.422, 2.501, 0.148, 0.047, 0.009, 0.011, 0.29, 1)
    f.rod(chrome, [s * 0.559, 0.406, 2.477], [s * 0.559, 0.406, 2.498], 0.011, 6, 0.54)
    for (const y of [1.223, 1.995]) f.box(dark, s * 0.43, y, 2.478, 0.706, 0.033, 0.042, 0.132)
    f.box(chrome, s * 0.139, 1.16, 2.501, 0.123, 0.014, 0.019, 0.551)
  }
}

export function ministry(f: Coach, marks: Markings, panes: Coach, detailed = false) {
  const navy = 0x233339
  const doors = detailed ? [-1, 1].map((s) => ({ s, shell: new Coach(), glass: new Coach() })) : []
  const rings = [
    [0.274, 0, 0, 0],
    [0.274, 0.877, 2.308, 0],
    [0.463, 0.98, 2.43, 0],
    [1.129, 0.993, 2.417, 0],
    [1.298, 0.981, 2.343, 0.068],
    [2.256, 0.932, 2.065, 0.301],
    [2.362, 0.873, 1.998, 0.285],
    [2.362, 0, 0, 0.285],
  ]
  const hull = (u: number, v: number): P => {
    const segment = Math.floor(4 * u) % 4,
      t = ((4 * u) % 1) * 2 - 1
    const a = segment === 0 ? 1 : segment === 1 ? -t : segment === 2 ? -1 : t
    const b = segment === 0 ? t : segment === 1 ? 1 : segment === 2 ? -t : -1
    const r = (a ** 12 + b ** 12) ** (-1 / 12)
    const row = Math.min(6, Math.floor(v)),
      weight = v - row
    const at = (i: number) => mix(rings[row][i], rings[row + 1][i], weight)
    return [at(1) * r * a, at(0), at(3) + at(2) * r * b]
  }
  // Cut both leading doors out of the same pressed surface that the
  // passing van uses. The moving panels and static jambs share each seam.
  const sill = detailed ? 2.533 : 4
  f.grid(
    navy,
    64,
    12,
    (u, v) => hull(u, v * sill),
    0.234,
    (_u, v) => 0.58 + 0.42 * Math.min(1, v * sill * 0.445)
  )
  if (detailed) {
    const height = (v: number) => mix(sill, 4, v)
    for (const start of [0.25, 0.75]) f.grid(navy, 16, 5, (u, v) => hull(start + u * 0.25, height(v)), 0.234)
    for (const { s, shell } of doors) {
      // Inverse of the superellipse above, in the local side quadrant.
      const seam = (z: number, v: number) => {
        const row = Math.min(3, Math.floor(v))
        const at = (i: number) => mix(rings[row][i], rings[row + 1][i], v - row)
        const r = (z - at(3)) / at(2)
        return (1 + r * (1 - r ** 12) ** (-1 / 12)) / 8
      }
      const strip = (batch: Coach, from: number | null, to: number | null, n: number) => {
        batch.grid(
          navy,
          n,
          5,
          (u, v) => {
            const y = height(v)
            const t = mix(from === null ? 0 : seam(from, y), to === null ? 0.25 : seam(to, y), s < 0 ? 1 - u : u)
            return hull(s < 0 ? 0.75 - t : t, y)
          },
          0.234
        )
      }
      const front = vanMirrors.doorStart,
        rear = front + ministryVan.doorWidth
      strip(f, null, front, 3)
      strip(shell, front, rear, 7)
      strip(f, rear, null, 11)
      // The inside of the panel stays visible when the door swings out.
      shell.box(0x29302f, s * 0.949, 1.057, -1.353, 0.063, 0.472, 1.388, 0.056)
      shell.box(black, s * 0.907, 1.09, -1.371, 0.059, 0.068, 0.492, 0.035)
      for (const z of [-1.583, -1.162]) shell.box(iron, s * 0.889, 1.09, z, 0.036, 0.077, 0.023, 0.28)
      for (let i = 0; i < 4; i++) shell.box(0x414848, s * 0.915, 0.862 + i * 0.046, -1.367, 0.009, 0.013, 1.16)
      shell.box(iron, s * 0.89, 1.203, -1.719, 0.043, 0.029, 0.173, 0.417)
      f.box(0x12171a, s * 0.939, 0.794, -1.347, 0.179, 0.046, 1.408)
      f.box(iron, s * 0.996, 0.401, -0.884, 0.264, 0.051, 0.448, 0.24)
      for (let i = 0; i < 5; i++) f.box(black, s * 1.041, 0.432, -1.051 + i * 0.083, 0.166, 0.013, 0.049)
      f.box(0x1d2121, s * 0.48, 1.089, -1.158, 0.528, 0.132, 0.535)
      f.box(0x303533, s * 0.48, 0.906, -1.158, 0.452, 0.309, 0.483)
    }
    f.box(black, 0, 0.777, -1.335, 1.87, 0.049, 1.734)
  }
  f.grid(navy, 64, 6, (u, v) => hull(u, 5 + v * 2), 0.234)
  f.grid(navy, 36, 3, (u, v) => hull((6 + u * 36) / 64, 4 + v), 0.234)
  const windshield = (u: number, v: number): P => [
    (u * 2 - 1) * mix(0.865, 0.814, v),
    mix(1.27, 2.179, v),
    mix(-2.339, -1.844, v),
  ]
  panes.grid(glass, 12, 6, windshield, 0.83)
  exteriorBlades(f, vanStyle, windshield, { left: -0.773, right: 0.051, reach: 0.743, arc: 1.385 })
  f.box(0x171d1e, 0, 1.269, -1.993, 1.825, 0.099, 0.565)
  f.box(0x1d2121, 0, 2.227, -1.112, 1.704, 0.059, 1.15)
  f.box(0x292c2c, 0, 1.701, -0.613, 1.854, 1.04, 0.074)
  f.grid(navy, 14, 2, (u, v) => [mix(-0.902, 0.902, u), 2.174 + 0.096 * v, -1.848 + 0.1 * v], 0.24)
  for (const s of [-1, 1]) {
    const door = doors.find((d) => d.s === s)
    const panel = door?.shell ?? f
    const pane = (u: number, v: number): P => [
      s * mix(1.001, 0.961, v),
      mix(1.285, 2.181, v),
      mix(mix(-2.168, -1.61, v), -0.675, u),
    ]
    const window = door?.glass ?? panes
    window.grid(glass, 7, 5, pane, 0.77)
    const upright = (a: P, b: P, w: number): P => [mix(a[0], b[0], w), mix(a[1], b[1], w), mix(a[2], b[2], w)]
    const post = (u: number, v: number) => upright(windshield(s < 0 ? 0 : 1, v), pane(0, v), u)
    f.grid(navy, 3, 6, post, 0.23)
    f.grid(
      navy,
      4,
      2,
      (u, v) => upright(post(u, 0), [s * mix(0.793, 0.922, u), 1.209, mix(-2.245, -2.083, u)], v),
      0.23
    )
    f.grid(
      navy,
      4,
      2,
      (u, v) => upright(post(u, 1), [s * mix(0.769, 0.914, u), 2.279, mix(-1.715, -1.511, u)], v),
      0.23
    )
    f.grid(navy, 3, 6, (u, v) => upright(pane(1, v), hull((s < 0 ? 42 : 6) / 64, 4 + v), u), 0.23)
    f.grid(navy, 7, 2, (u, v) => upright(pane(u, 1), [s * 0.932, 2.261, mix(-1.654, -0.26, u)], v), 0.23)
    for (const i of [0, 1]) {
      panel.rod(black, pane(0, i), pane(1, i), 0.022, 5, 0.12)
      panel.rod(black, pane(i, 0), pane(i, 1), 0.023, 5, 0.12)
    }
    const x = s * 0.48
    f.box(0x161b1c, x, 1.407, -0.878, 0.498, 0.456, 0.144)
    f.box(0x141819, x, 1.726, -0.864, 0.294, 0.215, 0.131)
    f.rod(iron, [x - 0.1, 1.54, -0.857], [x - 0.1, 1.714, -0.861], 0.014, 6, 0.45)
    f.rod(iron, [x + 0.1, 1.54, -0.857], [x + 0.1, 1.714, -0.861], 0.014, 6, 0.45)
    if (detailed) continue
    f.rod(0x253332, [-0.48 + s * 0.194, 1.594, -1.131], [-0.48 + s * 0.211, 1.365, -1.542], 0.071, 7)
    f.rod(0x282728, [-0.48 + s * 0.197, 1.387, -1.527], [-0.48 + s * 0.138, 1.463, -1.618], 0.049, 7)
    f.rod(0xbea264, [-0.48 + s * 0.201, 1.543, -1.219], [-0.48 + s * 0.197, 1.522, -1.256], 0.074, 8, 0.35)
    f.ball(0x78523e, -0.48 + s * 0.097, 1.799, -1.165, 0.019, 0.033, 0.024, 6)
    f.ball(0x1b2020, -0.48 + s * 0.043, 1.807, -1.306, 0.044, 0.026, 0.014, 7, 0.31)
  }
  if (!detailed) {
    f.loft(
      0x243232,
      -0.48,
      [
        [1.196, 0.204, 0.121, -1.071],
        [1.577, 0.258, 0.172, -1.132],
        [1.688, 0.126, 0.112, -1.166],
      ],
      10
    )
    f.rod(0x604336, [-0.48, 1.646, -1.15], [-0.48, 1.791, -1.186], 0.078, 7)
    f.loft(
      0x92614c,
      -0.48,
      [
        [1.702, 0.061, 0.085, -1.225],
        [1.781, 0.099, 0.123, -1.202],
        [1.901, 0.097, 0.118, -1.183],
      ],
      10
    )
    f.loft(
      0x1b2728,
      -0.48,
      [
        [1.837, 0.114, 0.145, -1.179],
        [1.935, 0.126, 0.142, -1.183],
        [1.971, 0.083, 0.086, -1.172],
      ],
      10
    )
    f.ball(0x151819, -0.48, 1.855, -1.327, 0.105, 0.019, 0.079, 8)
    f.ball(0xa87251, -0.48, 1.776, -1.319, 0.021, 0.032, 0.029, 6)
    f.rod(0xc5ac71, [-0.48, 1.898, -1.303], [-0.48, 1.898, -1.323], 0.024, 6, 0.45)
    f.rod(iron, [-0.48, 1.216, -1.849], [-0.48, 1.362, -1.635], 0.048, 8, 0.27)
    tube(
      f,
      rubber,
      Array.from({ length: 17 }, (_, i) => [
        -0.48 + 0.172 * Math.sin((i * Math.PI) / 8),
        1.361 + 0.137 * Math.cos((i * Math.PI) / 8),
        -1.632 - 0.099 * Math.cos((i * Math.PI) / 8),
      ]),
      0.019,
      0.05
    )
  } else {
    f.rod(black, [-0.48, 1.288, -1.832], [-0.48, 1.544, -1.505], 0.043, 10, 0.097)
  }
  marks.print(vanPlate, (u, v) => [(0.5 - u) * 0.525, 0.423 + (v - 0.5) * 0.123, -2.519], 8, 4)
  marks.flat(vanPlate, [-0.421, 0.931, 2.482], 0.521, 0.12)
  marks.flat('ORDINE', [0.42, 0.931, 2.482], 0.628, 0.134)
  f.rod(iron, [0.705, 2.347, 1.839], [0.754, 3.012, 2.037], 0.009, 6, 0.41, 0.003)
  for (const s of [-1, 1]) {
    marks.print('MINISTERUL', (u, v) => [s * 1.02, 1.054 + (v - 0.5) * 0.22, 0.764 - s * 1.951 * (u - 0.5)], 16, 4)
    marks.flat('07 / 19', [s * 0.988, 1.736, 1.66], 0.765, 0.224, (s * Math.PI) / 2)
    for (const z of [-1.52, 1.812]) f.box(black, s * 0.832, 2.347, z, 0.051, 0.081, 0.224, 0.17)
    f.box(iron, s * 0.838, 2.399, 0.121, 0.052, 0.044, 3.61, 0.39)
    f.rod(black, [s * 0.869, 1.27, -2.34], [s * 0.816, 2.179, -1.845], 0.018, 6, 0.18)
    f.rod(iron, [s * 0.952, 1.27, -0.281], [s * 0.937, 2.184, -0.281], 0.018, 6, 0.37)
    for (let i = 0; i < 6; i++)
      f.rod(iron, [s * 0.99, 1.356 + i * 0.127, -0.252], [s * 0.985, 1.356 + i * 0.127, 1.222], 0.016, 6, 0.31)
    for (const y of [1.261, 1.665, 2.069]) {
      if (detailed) {
        f.bezel(iron, s * 0.783, y, 2.38, 0.121, 0.069, 0.102, 0.014, 0.41, 1)
        const x = s * 0.829
        f.rod(chrome, [x, y - 0.044, 2.481], [x, y + 0.044, 2.481], 0.011, 5, 0.54)
      } else f.box(iron, s * 0.783, y, 2.46, 0.121, 0.075, 0.05, 0.41)
    }
    f.box(black, s * 0.137, 1.141, 2.449, 0.145, 0.045, 0.093)
    for (const z of [-1.593, 1.591]) {
      tube(
        f,
        rubber,
        Array.from({ length: 15 }, (_, i) => [
          s * 1.009,
          0.357 + 0.437 * Math.sin((i * Math.PI) / 14),
          z + 0.454 * Math.cos((i * Math.PI) / 14),
        ]),
        0.034,
        0.08
      )
      f.box(0x191b1c, s * 0.93, 0.208, z + 0.438, 0.224, 0.249, 0.018)
    }
  }
  for (const x of [-0.69, 0, 0.69]) f.box(chrome, x, 2.416, 0.131, 0.039, 0.037, 3.213, 0.33)
  f.rod(black, [-0.818, 2.177, -1.843], [0.818, 2.177, -1.843], 0.018, 6, 0.18)
  f.bezel(black, 0, 0.698, -2.3, 1.79, 0.366, -0.154, 0.072, 0.054)
  for (const s of [-1, 1]) {
    f.bezel(iron, s * 0.633, 0.745, -2.448, 0.431, 0.204, -0.021, 0.034, 0.56)
    f.bezel(ivory, s * 0.627, 0.745, -2.465, 0.372, 0.16, -0.02, 0.024, 3)
    f.bezel(amber, s * 0.826, 0.742, -2.467, 0.052, 0.151, -0.022, 0.013, 2.25)
    f.bezel(0x282925, s * 0.643, 0.395, -2.45, 0.321, 0.149, -0.036, 0.016, 0.027)
    f.bezel(0xecd99b, s * 0.659, 0.397, -2.48, 0.232, 0.064, -0.012, 0.014, 1.47)
    f.rod(iron, [s * 0.402, 0.299, -2.488], [s * 0.402, 0.553, -2.49], 0.036, 6, 0.24)
    f.rod(iron, [s * 0.868, 0.618, -2.423], [s * 0.876, 0.915, -2.414], 0.022, 6, 0.41)
    f.box(0x262727, s * 0.833, 0.233, -2.156, 0.184, 0.132, 0.025)
  }
  f.grid(
    dark,
    26,
    6,
    (u, v) => {
      const x = 2 * u - 1
      return [0.967 * x, 0.424 + 0.226 * (v - 0.5), -2.485 + 0.116 * x ** 12 + 0.019 * Math.abs(2 * v - 1) ** 5]
    },
    0.142
  )
  f.box(dark, 0, 0.421, -2.249, 1.916, 0.176, 0.262, 0.098)
  vanTail(f, detailed)
  warningBar(f)
  f.box(black, 0, 0.743, -2.459, 0.756, 0.237, 0.046)
  for (let i = 0; i < 5; i++) f.box(pewterColor, 0, 0.663 + i * 0.044, -2.484, 0.714, 0.013, 0.018, 0.29)
  f.box(chrome, 0, 0.742, -2.506, 0.124, 0.147, 0.022, 0.61)
  f.rod(black, [0, 1.267, -2.349], [0, 2.182, -1.855], 0.019)
  f.rod(black, [-0.882, 1.268, -2.353], [0.882, 1.268, -2.353], 0.029)
  for (const s of [-1, 1]) {
    const panel = doors.find((d) => d.s === s)?.shell ?? f
    const stripe = (batch: Coach, start: number, end: number, n: number) => {
      batch.grid(0xcebfa5, n, 2, (u, v) => [s * 1.009, 0.934 + 0.237 * v, mix(start, end, u)], 0.12)
      batch.grid(red, n, 1, (u, v) => [s * 1.009, 0.8285 + 0.077 * v, mix(start, end, u)], 0.32)
    }
    if (detailed) stripe(panel, -1.98, -0.646, 8)
    stripe(f, detailed ? -0.634 : -1.98, 2.284, detailed ? 18 : 26)
    f.box(black, s * 0.43, 1.601, 2.398, 0.756, 0.866, 0.067)
    f.box(glass, s * 0.43, 1.609, 2.44, 0.693, 0.787, 0.038, 0.81)
    for (let i = 0; i < 5; i++) {
      const x = s * (0.184 + i * 0.127)
      if (detailed) f.rod(dark, [x, 1.222, 2.479], [x, 1.999, 2.479], 0.0145, 6, 0.22)
      else f.box(dark, x, 1.609, 2.479, 0.032, 0.8, 0.034, 0.22)
    }
    if (detailed) wingMirror(panel, vanMirrors, s)
    else {
      f.rod(black, [s * 0.94, 1.354, -1.975], [s * 1.092, 1.441, -1.942], 0.022, 5, 0.24)
      f.bezel(black, s * 1.048, 1.508, -1.889, 0.195, 0.303, -0.11, 0.037, 0.08)
      f.bezel(chrome, s * 1.048, 1.508, -1.895, 0.166, 0.265, 0.009, 0.025, 0.59)
    }
    f.path(
      black,
      [
        [s * 0.99, 0.716, -0.64],
        [s * 1.015, 1.182, -0.64],
        [s * 0.965, 2.212, -0.64],
      ],
      0.014
    )
    panel.box(black, s * 1.016, 1.203, -0.882, 0.051, 0.063, 0.219)
    panel.box(chrome, s * 1.038, 1.199, -0.882, 0.018, 0.024, 0.153, 0.63)
    f.box(0xf7a02f, s * 1.005, 0.628, 2.051, 0.042, 0.093, 0.162, 1.63)
    f.box(black, s * 0.047, 1.362, 2.397, 0.017, 1.709, 0.096)
    for (const z of [-1.593, 1.591]) {
      f.rod(black, [s * 0.95, 0.398, z], [s * 1.018, 0.398, z], 0.394, 16)
      if (!detailed) wheel(f, s, 0.982, 0.356, z, 0.355, false, true)
    }
  }
  return doors
}

export function tramBody(f: Coach, marks: Markings) {
  marks.flat('41   PIAȚA PRESEI', [0, 2.782, -6.787], 1.763, 0.285, Math.PI)
  marks.flat('41   GHENCEA', [0, 2.782, 6.787], 1.763, 0.285)
  const jade = 0x317569,
    shell = 0xbfb8a4
  f.loft(
    shell,
    0,
    [
      [0.38, 1.071, 6.569, 0, 0.44],
      [0.685, 1.192, 6.705],
      [1.615, 1.21, 6.73],
      [3.079, 1.185, 6.699],
      [3.232, 1.116, 6.586],
    ],
    24,
    0.143,
    0.12
  )
  f.loft(
    jade,
    0,
    [
      [0.673, 1.211, 6.728],
      [1.191, 1.22, 6.739],
    ],
    24,
    0.141,
    0.15
  )
  f.box(pewterColor, 0, 3.239, 0, 2.06, 0.169, 12.869, 0.32)
  f.box(dark, 0, 3.376, -1.156, 1.51, 0.169, 0.31)
  for (const s of [-1, 1]) {
    marks.flat('BUCUREȘTI', [s * 1.272, 1.314, 1.582], 1.863, 0.225, (s * Math.PI) / 2)
    for (const side of [-1, 1]) {
      f.rod(black, [s * 0.172, 1.453, side * 6.782], [s * 0.788, 1.608, side * 6.782], 0.014, 6, 0.18)
      f.rod(iron, [s * 0.55, 1.526, side * 6.782], [s * 0.227, 1.336, side * 6.782], 0.014, 6, 0.23)
      f.box(black, side * 1.244, 1.578, s * 6.164, 0.063, 0.272, 0.235, 0.12)
      f.box(iron, side * 1.284, 1.584, s * 6.164, 0.02, 0.205, 0.174, 0.47)
    }
    for (let i = 0; i < 12; i++) {
      f.box(iron, s * 1.202, 0.564, -5.7 + i * 1.033, 0.063, 0.217, 0.024, 0.4)
      f.box(iron, s * 1.207, 3.005, -5.7 + i * 1.033, 0.025, 0.041, 0.88, 0.41)
    }
    f.box(glass, 0, 2.181, s * 6.724, 2.036, 1.538, 0.054, 0.81)
    f.box(black, 0, 2.782, s * 6.752, 1.834, 0.353, 0.054)
    f.box(dark, 0, 0.538, s * 6.689, 2.101, 0.283, 0.13)
    f.box(black, 0, 1.986, s * 6.763, 0.041, 1.142, 0.022)
    f.box(shell, 0, 1.21, s * 6.744, 0.621, 0.177, 0.024)
    f.box(dark, 0, 0.329, s * 4.283, 1.571, 0.316, 2.106)
    f.box(black, 0, 0.313, s * 6.74, 0.243, 0.212, 0.154)
    for (const side of [-1, 1]) {
      f.box(s < 0 ? ivory : red, side * 0.769, 0.928, s * 6.743, 0.315, 0.16, 0.037, 2.08)
      for (let j = 0; j < 2; j++) wheel(f, side, 0.9, 0.338, s * (3.681 + j * 1.335), 0.333)
    }
    for (let i = 0; i < 10; i++) {
      const z = 1.244 * (i - 4.5)
      const door = s === 1 && (i === 0 || i === 4 || i === 9)
      f.box(black, s * 1.213, door ? 1.766 : 2.182, z, 0.059, door ? 2.459 : 1.381, 1.171)
      f.box(glass, s * 1.241, door ? 1.86 : 2.191, z, 0.031, door ? 2.128 : 1.263, 1.069, 0.81)
      f.box(
        door ? jade : dark,
        s * 1.258,
        door ? 1.763 : 2.641,
        z,
        0.046,
        door ? 2.49 : 0.041,
        door ? 0.078 : 1.081
      )
      if (!door) {
        f.box(0xffc653, s * 1.258, 2.756, z, 0.014, 0.061, 1.017, 1.8)
        f.box(black, s * 1.254, 1.682, z, 0.018, 0.099, 1.025)
        f.box(pewterColor, s * 1.255, 2.196, z + 0.356, 0.019, 0.844, 0.027)
      } else {
        f.box(amber, s * 1.257, 1.264, z + 0.408, 0.036, 0.088, 0.084, 1.32)
      }
    }
    f.box(dark, 0, 3.428, s * 3.905, 1.855, 0.29, 3.095)
    for (let i = 0; i < 11; i++) f.box(pewterColor, 0, 3.578, s * (2.605 + i * 0.252), 1.761, 0.056, 0.095)
    f.path(
      dark,
      [
        [s * 0.612, 3.408, -1.156],
        [s * 0.553, 4.345, 1.225],
        [s * 0.533, 5.797, -0.843],
      ],
      0.047,
      0.36
    )
  }
  f.rod(black, [-1.064, 5.797, -0.843], [1.064, 5.797, -0.843], 0.064)
}
const pewterColor = 0x626678
