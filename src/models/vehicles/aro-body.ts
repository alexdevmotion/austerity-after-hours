import { exteriorBlades } from './blades.ts'
import type { P } from '../forms.ts'
import {
  Coach,
  black,
  iron,
  chrome,
  glass,
  paint,
  amber,
  headlight,
  taillight,
  trim,
  windowFinish,
  parked,
  tau,
  tube,
  mix,
  clamp,
} from './fabrication.ts'
import { drawEmblem } from './emblems/index.ts'
import { stand } from './emblems/stand.ts'
import { wingMirror } from './mirrors.ts'
import {
  axle,
  belt,
  cream,
  forestGlass,
  gold,
  green,
  hinge,
  mounting,
  post,
  rear,
  roof,
  size,
  wide,
  wind,
  Shell,
} from './aro-kit.ts'
import { runningBoard, timberRack, tyre } from './aro-running.ts'

const nose = -1.988
const edge = 0x20201f
const waist = (y: number) => wide - 0.032 * clamp((0.59 - y) / 0.129) - 0.035 * clamp((y - 0.994) / 0.125)
const upper = (y: number) => 0.82 - 0.087 * clamp((y - belt) / (roof - belt))
const bottom = (z: number) => {
  const d = Math.min(Math.abs(axle.front - z), Math.abs(axle.rear - z))
  return 0.45 + 0.409 * Math.sqrt(Math.max(0, 1 - (d / 0.434) ** 2))
}

// Form a rounded aperture in a rectangular stamping. The same boundary
// defines the pane, gasket, and folded return of the pillar.
function opening(f: Shell, point: (u: number, v: number, depth: number) => P, marginX: number, marginY: number) {
  const n = f.detailed ? 5 : 3
  const contour = (t: number, pad: number, depth: number) => {
    const k = Math.round(t * 4 * (n + 1)) % (4 * (n + 1)),
      j = Math.floor(k / (n + 1))
    const a = (j + (k % (n + 1)) / n) * Math.PI * 0.5
    const dx = j === 0 || j === 3 ? 1 : -1,
      dy = j === 0 || j === 1 ? 1 : -1
    const x = 0.5 + dx * (0.5 - marginX * 1.76) + Math.cos(a) * marginX * (0.76 + pad)
    const y = 0.5 + dy * (0.5 - marginY * 1.73) + Math.sin(a) * marginY * (0.73 + pad)
    return point(x, y, depth)
  }
  const count = 4 * (n + 1)
  f.grid(green, count, 1, (u, v) => {
    if (!v) return contour(u, 0.31, 0.004)
    const k = Math.floor(Math.round(u * count) / (n + 1)) % 4
    return point(k === 0 || k === 3 ? 1 : 0, k < 2 ? 1 : 0, 0)
  })
  f.grid(black, count, 2, (u, v) => contour(u, 0.385 - v * 0.49, v === 0.5 ? 0.012 : -0.003), 0.061)
  const pane = [point(0.5, 0.5, -0.009)]
  for (let i = 0; i <= count; i++) pane.push(contour(i / count, 0.038, -0.007))
  f.panes.panel(glass, pane, windowFinish)
}

function shoulder(f: Shell, s: number, a: number, b: number) {
  const axis = (z: number, h: number, dx = 0): P => [s * (waist(h) + dx), h, z]
  const rows = [0.45, 0.533, 0.59, 0.9, 0.972, 0.994, 1.055, belt]
  const top = (z: number) => (a === nose ? mix(1.002, 1.029, (z - a) / (b - a)) : belt)
  const lower = (z: number, k: number) => Math.min(top(z), Math.max(rows[k], bottom(z)))
  const points = [a, b]
  for (const z of [axle.front, axle.rear]) {
    const n = f.detailed ? 22 : 14
    for (let i = 0; i <= n; i++) {
      const t = z - 0.434 * Math.cos((i * Math.PI) / n)
      if (t > a + 0.0001 && t < b - 0.0001) points.push(t)
    }
  }
  points.sort((a, b) => a - b)
  const at = (u: number) => points[Math.round(u * (points.length - 1))]
  f.grid(
    green,
    points.length - 1,
    rows.length - 1,
    (u, v) => {
      const z = at(u),
        k = Math.round(v * (rows.length - 1))
      return axis(z, lower(z, k))
    },
    paint,
    (_u, v) => 0.58 + 0.42 * clamp(v * 1.8)
  )
  for (const [h0, h1, c] of [
    [0.958, 0.988, gold],
    [0.989, 1.009, cream],
    [1.049, 1.056, 0x243b30],
  ]) {
    if (a === nose && h0 > 1) continue
    f.grid(c, Math.min(points.length, 5), 1, (u, v) => axis(mix(a, b, u), mix(h0, h1, v), 0.003), 0.24)
  }
  // Folded wheel tub and flared arch with a dark return.
  const fit = (t: number, v: number): P => {
    const z = at(t),
      y = bottom(z)
    return [s * mix(waist(y), 0.59, v), y, z]
  }
  f.grid(0x302d28, points.length - 1, 1, fit, 0.032)
  if (points.length > 2)
    f.grid(
      green,
      points.length - 1,
      3,
      (u, v) => {
        const z = at(u),
          y = bottom(z),
          blend = clamp((y - 0.451) * 12)
        return axis(z, y + v * 0.046, 0.003 + (0.041 - 0.038 * v * v) * blend)
      },
      0.224
    )
  if (a <= hinge || a >= post + 0.7) {
    f.grid(
      black,
      points.length - 1,
      1,
      (u, v) => {
        const z = at(u),
          y = bottom(z)
        return axis(z, y + 0.012 * v, 0.006 + 0.041 * clamp((y - 0.451) * 12))
      },
      0.018
    )
  }
}

function door(f: Shell, s: number, front: boolean) {
  const a = front ? hinge + 0.005 : post + 0.012,
    b = front ? post - 0.005 : 0.992
  shoulder(f, s, a, b)
  const side = (u: number, v: number, d: number): P => {
    const h = mix(belt, roof, v)
    return [s * (upper(h) + d), h, mix(a + (front ? 0.295 * v : 0), b, u)]
  }
  opening(f, side, 0.061, 0.07)
  if (front) {
    const u = 0.258
    tube(f, black, [side(u, 0, 0.001), side(0.043, 0.914, 0.001)], 0.008, 0.07, 6)
    wingMirror(f, mounting, s)
    f.labels.flat('door', [s * (wide + 0.004), 0.761, (a + b) * 0.5], 0.681, 0.302, s * Math.PI * 0.5)
    f.box(edge, s * 0.793, 0.695, (a + b) * 0.5, 0.045, 0.457, b - a - 0.021, 0.04)
    if (f.detailed) {
      f.box(0x493f32, s * 0.763, 0.759, (a + b) * 0.5, 0.018, 0.337, b - a - 0.039, 0.031)
      f.box(0x2d2925, s * 0.736, 0.827, b - 0.352, 0.064, 0.053, 0.281, 0.033)
      f.box(chrome, s * 0.747, 0.914, b - 0.519, 0.026, 0.025, 0.089, trim)
      f.rod(iron, [s * 0.746, 0.739, a + 0.186], [s * 0.702, 0.739, a + 0.186], 0.023, 8, 0.27)
      f.rod(chrome, [s * 0.702, 0.739, a + 0.186], [s * 0.697, 0.801, a + 0.253], 0.009, 6, 0.47)
      f.rod(black, [s * 0.702, 0.801, a + 0.253], [s * 0.669, 0.801, a + 0.253], 0.021, 8)
      f.box(0x393225, s * 0.765, 1.012, (a + b) * 0.5, 0.067, 0.135, b - a - 0.028, 0.04)
    }
  } else {
    f.labels.flat('serial', [s * (wide + 0.004), 0.874, 0.405], 0.457, 0.093, s * Math.PI * 0.5)
    f.grid(gold, 1, 1, (u, v) => [s * (wide + 0.005), 0.54 + v * 0.102 + u * 0.167, 0.245 + u * 0.242], 0.161)
    f.grid(cream, 1, 1, (u, v) => [s * (wide + 0.006), 0.54 + v * 0.102 + u * 0.167, 0.366 + u * 0.242], 0.155)
    f.box(iron, s * 0.782, 0.992, (a + b) * 0.5, 0.064, 0.224, b - a - 0.026)
  }
  for (const z of [a, b])
    f.grid(
      black,
      1,
      2,
      (u, v) => {
        const h = mix(bottom(z), belt, v)
        return [s * (waist(h) - 0.006), h, z + (u - 0.5) * 0.021]
      },
      0.034
    )
  const latch = b - 0.15
  f.box(edge, s * (wide + 0.009), 0.91, latch, 0.021, 0.054, 0.191, 0.047)
  f.box(chrome, s * (wide + 0.027), 0.923, latch, 0.015, 0.021, 0.156, trim)
  f.rod(iron, [s * 0.866, 0.896, latch + 0.069], [s * 0.89, 0.896, latch + 0.069], 0.011, 7, 0.35)
  if (front)
    for (const h of [0.602, 0.893]) {
      f.box(0x294638, s * 0.862, h, a + 0.025, 0.02, 0.057, 0.091, 0.169)
      f.rod(iron, [s * 0.876, h - 0.034, a - 0.002], [s * 0.876, h + 0.034, a - 0.002], 0.011, 8, 0.373)
    }
}

function bonnet(f: Shell) {
  // Recessed quad lamps, three black openings, flush indicators in the bumper
  // and the broad, stepped central bonnet pressing of the later ARO 24.
  f.box(0x232422, 0, 0.736, -1.481, 1.208, 0.593, 1.098)
  f.grid(green, 22, 6, (u, v) => {
    const x = 2 * u - 1,
      z = mix(nose, wind.start, v)
    return [x * mix(0.807, 0.819, v), 1.042 + 0.076 * v + 0.015 * (1 - x ** 4), z]
  })
  f.grid(
    green,
    12,
    4,
    (u, v) => {
      const q = 2 * u - 1
      const z = mix(nose + 0.08, wind.start - 0.053, v)
      return [q * mix(0.545, 0.599, v), 1.107 + 0.065 * v - 0.042 * Math.abs(q) ** 6, z]
    },
    0.284
  )
  for (const s of [-1, 1]) {
    f.grid(0x2b4d40, 4, 1, (u, v) => [
      s * (mix(0.545, 0.599, u) + 0.007 * v),
      mix(1.065 + 0.065 * u, 1.049 + 0.074 * u, v),
      mix(nose + 0.08, wind.start - 0.053, u),
    ])
    f.grid(green, 9, 1, (u, v) => [
      s * mix(0.806 + 0.013 * u, waist(1.002 + 0.027 * u), v),
      mix(1.043 + 0.078 * u, 1.002 + 0.027 * u, v),
      mix(nose, hinge, u),
    ])
    f.panel(
      green,
      [
        [s * 0.82, 1.121, hinge],
        [s * 0.846, 1.026, hinge],
        [s * 0.816, 1.027, hinge],
      ],
      paint
    )
    f.box(0x141b1a, s * 0.568, 1.035, -1.421, 0.009, 0.028, 1.051)
    if (f.detailed)
      for (let k = 0; k < 8; k++) f.box(0x182720, s * (0.202 + k * 0.03), 1.171, -0.972, 0.014, 0.006, 0.106)
    f.rod(iron, [s * 0.689, 1.028, -1.807], [s * 0.689, 1.078, -1.807], 0.046, 9, 0.227)
    f.rod(amber, [s * 0.689, 1.078, -1.807], [s * 0.689, 1.107, -1.807], 0.036, 9, 2.4, 0.032)
    f.box(black, s * 0.86, 0.912, -1.681, 0.017, 0.05, 0.101)
    f.box(amber, s * 0.869, 0.912, -1.681, 0.01, 0.038, 0.084, 2.33)
  }
  f.grid(
    green,
    12,
    1,
    (u, v) => [(u - 0.5) * 1.091, mix(1.046, 1.107 - 0.042 * Math.abs(2 * u - 1) ** 6, v), nose + 0.08],
    0.23
  )
  f.bezel(0x242724, 0, 0.826, -1.912, 1.688, 0.431, -0.107, 0.046, 0.078, 3)
  f.bezel(black, 0, 0.827, -2.015, 0.817, 0.327, -0.006, 0.023, 0.02, 3)
  for (let i = -1; i <= 1; i++) {
    const h = 0.826 + i * 0.098
    f.bezel(0x3e403f, 0, h - 0.049, -2.019, 0.865, 0.035, -0.026, 0.007, 0.13, 1)
    if (f.detailed) for (let j = -4; j <= 4; j++) f.box(0x222522, 0.086 * j, h, -2.026, 0.011, 0.061, 0.012)
  }
  for (const s of [-1, 1]) {
    f.bezel(0x353934, s * 0.617, 0.822, -2.009, 0.425, 0.383, -0.026, 0.034, 0.105, 2)
    for (const x of [s * 0.518, s * 0.716]) {
      f.rod(black, [x, 0.818, -2.026], [x, 0.818, -2.045], 0.098, 18, 0.041)
      f.rod(chrome, [x, 0.818, -2.043], [x, 0.818, -2.053], 0.089, 20, trim)
      f.rod(0xffe6b7, [x, 0.818, -2.052], [x, 0.818, -2.063], 0.078, 20, headlight, 0.071)
      if (f.detailed)
        for (let j = -3; j <= 3; j++) {
          const dx = j * 0.019,
            h = Math.sqrt(0.071 ** 2 - dx ** 2)
          f.box(0xefcca1, x + dx, 0.818, -2.064, 0.0024, 2 * h, 0.002, 2.19)
        }
    }
    for (const dz of [s * 0.444, s * 0.794])
      for (const y of [0.66, 0.982]) f.rod(chrome, [dz, y, -2.033], [dz, y, -2.039], 0.007, 6, 0.33)
  }
  f.include(stand(drawEmblem('aro', f.detailed), [0, 0.795, -2.054, 0, 0, -1, 0, 1, 0]))
  f.bezel(0x292c2c, 0, 0.525, -1.944, 1.77, 0.196, -0.174, 0.031, 0.127, 2)
  for (const s of [-1, 1]) {
    const x = s * 0.581
    f.bezel(black, x, 0.529, -2.115, 0.242, 0.112, -0.012, 0.011, 0.11, 1)
    for (const m of [-1, 1])
      f.box(m < 0 ? cream : amber, x + s * m * 0.049, 0.531, -2.128, 0.093, 0.081, 0.013, 2.32)
    if (f.detailed)
      for (const j of [0, 0.061])
        f.rod(chrome, [s * (0.312 + j), 0.539, -2.115], [s * (0.312 + j), 0.539, -2.126], 0.009, 6, trim)
  }
  // Bent tube brush guard clears all four optical units and the narrow badge.
  for (const s of [-1, 1]) {
    const rail = 0x323532
    const corner = (x: number, y: number): P => [s * x, y, -2.099 + 0.018 * clamp((x - 0.711) * 5)]
    tube(
      f,
      rail,
      [
        corner(0.403, 0.568),
        corner(0.403, 1.008),
        corner(0.405, 1.031),
        corner(0.426, 1.052),
        corner(0.451, 1.055),
        corner(0.769, 1.055),
        corner(0.81, 1.047),
        corner(0.842, 1.017),
        corner(0.85, 0.984),
        corner(0.85, 0.686),
        corner(0.837, 0.649),
        corner(0.798, 0.624),
        corner(0.407, 0.624),
      ],
      0.021,
      0.18,
      7
    )
    f.box(edge, s * 0.406, 0.581, -2.091, 0.074, 0.129, 0.054, 0.093)
    f.rod(chrome, [s * 0.407, 0.558, -2.119], [s * 0.407, 0.558, -2.126], 0.012, 7, trim)
  }
  f.rod(iron, [-0.404, 0.978, -2.096], [0.404, 0.978, -2.096], 0.022, 8, 0.22)
  f.box(edge, 0, 0.535, -2.119, 0.533, 0.138, 0.019)
  f.labels.flat('plaque', [0, 0.535, -2.131], 0.515, 0.124, Math.PI)
  f.grid(gold, 8, 2, (u, v) => [(u - 0.5) * (0.714 + 0.136 * v), 0.288 + 0.15 * v, -1.893 - 0.176 * v], 0.16)
  for (let k = -3; k <= 3; k++) {
    const x = k * 0.096
    f.rod(black, [x, 0.356, -1.97], [x, 0.356, -1.983], 0.03, 8, 0.025)
  }
}
function tail(f: Shell) {
  f.bezel(green, 0, 0.794, 1.704, 1.692, 0.651, 0.151, 0.047, paint, 3)
  f.bezel(0x192a23, 0, 0.804, rear - 0.009, 1.299, 0.589, 0.017, 0.024, 0.044, 2)
  f.bezel(green, 0, 0.806, rear + 0.002, 1.279, 0.565, 0.016, 0.024, paint, 2)
  opening(
    f,
    (u, v, d) => [(u - 0.5) * (1.642 - 0.169 * v), mix(belt, roof, v), rear - 0.076 * v + d],
    0.052,
    0.083
  )
  f.labels.wrap(
    'notice',
    (u, v) => [(u - 0.5) * 1.292, 1.59 + v * 0.148, rear - (0.076 * (0.475 + 0.148 * v)) / (roof - belt) + 0.007],
    10,
    2
  )
  f.box(0x1e1f1d, 0, 0.432, rear + 0.018, 1.768, 0.139, 0.166, 0.11)
  f.box(0x363834, 0, 0.508, rear + 0.012, 1.781, 0.024, 0.178, 0.14)
  for (const s of [-1, 1]) {
    const x = s * 0.743
    f.bezel(0x191916, x, 0.809, rear - 0.017, 0.155, 0.405, 0.047, 0.021, 0.081, 2)
    for (const [j, color] of [0xbf1b11, 0xf6ebc6, 0xb52110, amber].entries()) {
      const h = 0.68 + 0.089 * j
      f.bezel(color, x, h, rear + 0.023, 0.131, 0.079, 0.023, 0.012, j === 1 || j === 3 ? 2.36 : taillight, 1)
      if (f.detailed)
        for (const d of [-1, 1]) f.box(0x623327, x, h + 0.014 * d, rear + 0.047, 0.122, 0.003, 0.001, 0.04)
    }
    f.box(edge, s * 0.547, 0.437, rear + 0.101, 0.066, 0.176, 0.052, 0.025)
  }
  f.rod(iron, [0, 0.318, 1.685], [0, 0.318, 2.035], 0.045, 9, 0.31)
  f.rod(iron, [0, 0.318, 2.035], [0, 0.409, 2.035], 0.035, 9, 0.27)
  f.ball(chrome, 0, 0.408, 2.035, 0.037, 0.047, 0.037, 8, trim)
  const cx = -0.374
  f.bezel(0x292a28, cx, 0.807, rear + 0.017, 0.523, 0.149, 0.018, 0.009, 0.057, 1)
  f.labels.flat('plaque', [cx, 0.806, rear + 0.039], 0.505, 0.123)
  f.box(edge, cx, 0.907, rear + 0.034, 0.187, 0.041, 0.045, 0.112)
  f.labels.flat('transfer', [cx, 0.639, rear + 0.023], 0.333, 0.084)
  f.labels.flat('corner', [-0.524, 1.012, rear + 0.023], 0.122, 0.122)
  // Offset swing-away carrier, spare wheel, and forestry stencil on its cap.
  const spare = new Coach(f.detailed)
  tyre(spare, 1, 0, true)
  const z = 1.973
  f.include(spare, (x, y, d) => [0.296 - d, 0.985 + y, z + x])
  f.rod(iron, [0.296, 0.985, rear], [0.296, 0.985, z], 0.086, 10, 0.261)
  f.rod(green, [0.296, 0.985, z + 0.147], [0.296, 0.985, z + 0.16], 0.102, 18, 0.27)
  f.labels.flat('seal', [0.296, 0.985, z + 0.161], 0.196, 0.196)
  for (const y of [0.688, 0.978]) f.box(iron, 0.622, y, rear + 0.03, 0.119, 0.039, 0.037, 0.27)
}

function passengers(f: Shell) {
  const { seatX: x, seatY: y, seatZ: z } = size
  f.box(0x292621, 0, 0.493, -0.123, 1.612, 0.078, 1.56)
  f.box(0x25231e, 0, 0.612, 1.214, 1.405, 0.207, 1.033)
  f.box(0x463c2b, 0, 0.784, 1.251, 1.462, 0.182, 0.912)
  f.box(0x403829, 0, 1.067, 1.134, 1.441, 0.531, 0.177)
  f.box(0x222522, 0, 0.933, -0.718, 1.574, 0.306, 0.271, parked(0.023))
  f.box(0x453e31, 0, 1.101, -0.721, 1.557, 0.076, 0.279, parked(0.03))
  f.box(edge, -x, 1.157, -0.672, 0.427, 0.194, 0.182, parked(0.058))
  for (const s of [-1, 1]) {
    f.box(0x2a2923, x * s, 0.59, z, 0.386, 0.216, 0.397)
    f.bezel(0x534934, x * s, 0.691, z - 0.266, 0.514, 0.126, 0.467, 0.056, 0.031, 2)
    f.bezel(0x493f2c, x * s, 0.995, z + 0.138, 0.513, 0.619, 0.125, 0.047, 0.039, 2)
    f.bezel(0x3e392d, x * s, 1.382, z + 0.166, 0.26, 0.159, 0.131, 0.041, 0.031, 2)
    if (f.detailed) {
      for (const j of [-1, 1])
        f.rod(chrome, [x * s + 0.075 * j, 1.23, z + 0.206], [x * s + 0.075 * j, 1.356, z + 0.206], 0.009, 7, trim)
      for (let j = -2; j <= 2; j++)
        f.box(j % 2 ? 0x66573c : 0x5d5037, x * s + 0.067 * j, 1.037, z + 0.137, 0.061, 0.46, 0.022, 0.035)
    }
  }
  if (f.detailed) {
    for (const i of [0, 1]) {
      const a = i ? 0.08 : -0.035,
        h = i ? 0.79 : 0.917
      f.rod(iron, [a, 0.536, -0.322], [a, h, -0.226], 0.013, 7, trim)
      f.loft(
        black,
        a,
        [
          [0.542, 0.061, 0.093, -0.316],
          [0.583, 0.049, 0.079, -0.292],
          [0.624, 0.029, 0.031, -0.283],
        ],
        7
      )
      f.ball(0x231e18, a, h, -0.226, 0.031, 0.042, 0.032, 8, 0.117)
    }
    return
  }
  const skin = 0xbc8253,
    coat = 0x46523c
  const a = -x
  f.loft(
    coat,
    a,
    [
      [y + 0.477, 0.152, 0.159, z],
      [y + 0.971, 0.21, 0.162, z],
      [y + 1.013, 0.129, 0.114, z - 0.019],
    ],
    9
  )
  f.rod(skin, [a, y + 0.952, z - 0.027], [a, y + 1.112, z - 0.057], 0.06, 7)
  f.ball(skin, a, y + 1.173, z - 0.054, 0.102, 0.136, 0.112, 10)
  f.ball(0x493523, a, y + 1.216, z - 0.011, 0.11, 0.11, 0.11, 9)
  f.ball(0x25382e, a, y + 1.275, z - 0.065, 0.113, 0.067, 0.129, 10)
  f.ball(0x233326, a, y + 1.256, z - 0.152, 0.104, 0.013, 0.086, 8)
  f.box(gold, a, y + 1.287, z - 0.185, 0.046, 0.023, 0.012)
  f.loft(
    0x593824,
    a,
    [
      [y + 1.06, 0.049, 0.043, z - 0.103],
      [y + 1.086, 0.072, 0.062, z - 0.093],
      [y + 1.119, 0.078, 0.073, z - 0.08],
    ],
    9
  )
  f.rod(skin, [a, y + 1.172, z - 0.154], [a, y + 1.143, z - 0.176], 0.0145, 6, 0.02, 0.018)
  f.box(0x482d1d, a, y + 1.126, z - 0.16, 0.075, 0.014, 0.012)
  for (const s of [-1, 1]) {
    f.ball(0xa56643, a + s * 0.095, y + 1.166, z - 0.049, 0.018, 0.028, 0.021, 5)
    f.box(0x352823, a + s * 0.043, y + 1.191, z - 0.149, 0.045, 0.009, 0.014)
    f.box(0x241e18, a + s * 0.041, y + 1.177, z - 0.156, 0.022, 0.01, 0.01)
    f.panel(0x334331, [
      [a + s * 0.143, y + 0.989, z - 0.144],
      [a + s * 0.071, y + 1.034, z - 0.143],
      [a + s * 0.053, y + 0.907, z - 0.194],
    ])
    f.box(gold, a + s * 0.164, y + 0.971, z - 0.119, 0.074, 0.011, 0.072)
    f.rod(coat, [a + s * 0.167, y + 0.926, z - 0.025], [a + s * 0.21, y + 0.793, z - 0.143], 0.074, 7)
    f.rod(
      coat,
      [a + s * 0.21, y + 0.793, z - 0.143],
      [a + s * 0.151, y + 0.969, z - 0.399],
      0.062,
      7,
      0.035,
      0.038
    )
    f.ball(skin, a + s * 0.151, y + 0.969, z - 0.399, 0.038, 0.045, 0.043, 7)
  }
  const wheel: P[] = []
  for (let k = 0; k <= 14; k++)
    wheel.push([
      a + 0.163 * Math.cos((k * tau) / 14),
      y + 0.899 + 0.149 * Math.sin((k * tau) / 14),
      z - 0.365 - 0.069 * Math.sin((k * tau) / 14),
    ])
  tube(f, black, wheel, 0.015, 0.05, 5)
}

export function assemble(detail: boolean) {
  const f = new Shell(detail)
  runningBoard(f)
  bonnet(f)
  tail(f)
  for (const s of [-1, 1]) {
    shoulder(f, s, nose, hinge)
    shoulder(f, s, 0.998, rear)
    door(f, s, false)
    opening(
      f,
      (u, v, d) => [s * (upper(mix(belt, roof, v)) + d), mix(belt, roof, v), mix(0.991, rear - 0.078 * v, u)],
      0.081,
      0.084
    )
    f.grid(green, 1, 1, (u, v) => [
      s * upper(mix(belt, roof, v)),
      mix(belt, roof, v),
      mix(post - 0.003, post + 0.014, u),
    ])
    f.box(black, s * 0.782, 0.895, post + 0.003, 0.078, 0.423, 0.031)
    f.rod(iron, [s * 0.796, belt + 0.002, post], [s * 0.728, roof, post], 0.022, 6, 0.067)
    f.labels.flat('script', [s * (wide + 0.005), 0.69, 1.681], 0.282, 0.132, Math.PI * 0.5 * s)
    if (!detail) for (const z of [axle.front, axle.rear]) tyre(f, s, z, false)
  }
  opening(
    f,
    (u, v, d) => {
      const y = mix(wind.low, wind.high, v)
      return [mix(0.82, 0.733, v) * (2 * u - 1), y, forestGlass(y) - d]
    },
    0.036,
    0.068
  )
  f.box(green, 0, 1.123, -0.828, 1.65, 0.042, 0.081, paint)
  exteriorBlades(
    f,
    15,
    (u, v) => {
      const y = mix(wind.low, wind.high, v)
      return [mix(0.82, 0.733, v) * (2 * u - 1), y, forestGlass(y)]
    },
    { left: -0.637, right: 0.028, reach: 0.612, arc: 1.393 }
  )
  // Shallow pressed roof with a pinched corner, bright external rain gutter.
  const center = (wind.end + rear - 0.076) * 0.5
  f.loft(
    green,
    0,
    [
      [roof - 0.009, 0.738, 1.174, center],
      [1.778, 0.787, 1.214, center],
      [1.803, 0.766, 1.189, center],
      [1.846, 0.709, 1.161, center],
      [1.859, 0.634, 1.03, center],
    ],
    detail ? 44 : 24,
    0.115,
    paint
  )
  f.loft(
    cream,
    0,
    [
      [1.775, 0.795, 1.219, center],
      [1.789, 0.792, 1.216, center],
    ],
    detail ? 36 : 20,
    0.116,
    0.265
  )
  passengers(f)
  timberRack(f)
  const doors = [-1, 1].map((s) => {
    const d = detail ? new Shell(true) : f
    door(d, s, true)
    return { s, part: d }
  })
  return { shell: f.bake(), doors: detail ? doors.map(({ s, part }) => ({ s, shell: part.bake() })) : [] }
}
