import { Coach, tube, mix } from '../../models/vehicles/fabrication.ts'
import type { P } from '../../models/forms.ts'
import {
  trainCabDoors,
  trainBenches,
  trainBogie,
  trainWheelbase,
  trainDoorWidth,
  trainRail,
} from './train-layout.ts'
import {
  port,
  housing,
  surround,
  brushed,
  silver,
  scarlet,
  nickel,
  lead,
  seal,
  cream,
  enamel,
  indicator,
  headlamp,
  tail,
  type Face,
} from './train-brush.ts'

const bodySide = 1.476
const lining = 1.43
const doorOuter = 1.54
const doorInner = 1.499
const lintel = 1.963
const stripeBottom = 0.538,
  stripeTop = 0.844
const halfDoor = trainDoorWidth / 2

function side(
  f: Coach,
  s: number,
  z: number,
  y: number,
  d: number,
  h: number,
  c: number,
  inside: number,
  x = bodySide,
  inner = lining
) {
  f.box(c, s * (x + inner) * 0.5, y, z, x - inner, h, d, 0.31)
  f.panel(
    inside,
    [
      [s * (inner - 0.001), y - h * 0.5, z - d * 0.5],
      [s * (inner - 0.001), y + h * 0.5, z - d * 0.5],
      [s * (inner - 0.001), y + h * 0.5, z + d * 0.5],
      [s * (inner - 0.001), y - h * 0.5, z + d * 0.5],
    ],
    0.16,
    [0.86, 1, 1, 0.86]
  )
}

function apron(f: Coach, s: number, lo: number, hi: number, x = bodySide, inner = lining) {
  const d = hi - lo,
    z = (hi + lo) / 2
  side(f, s, z, stripeBottom * 0.5, d, stripeBottom, silver, enamel, x, inner)
  side(f, s, z, (stripeBottom + stripeTop) * 0.5, d, stripeTop - stripeBottom, scarlet, cream, x, inner)
  f.box(0x921c15, s * (x + 0.0008), stripeBottom + 0.009, z, 0.002, 0.013, d, 0.22)
  f.box(0xe56c4c, s * (x + 0.0008), stripeTop - 0.009, z, 0.002, 0.011, d, 0.22)
}

function sidePanel(f: Coach, g: Coach, s: number, z0: number, z1: number, windows: number) {
  const d = z1 - z0,
    z = (z0 + z1) * 0.5
  apron(f, s, z0, z1)
  if (!windows) {
    side(f, s, z, (lintel + stripeTop) / 2, d, lintel - stripeTop, silver, cream)
    return
  }
  const sill = 0.866,
    top = 1.899,
    y = (sill + top) / 2
  side(f, s, z, (sill + stripeTop) / 2, d, sill - stripeTop, silver, cream)
  side(f, s, z, (lintel + top) / 2, d, lintel - top, silver, cream)
  const width = windows === 2 ? 1.189 : 1.168
  const gap = 0.028
  const margin = (d - windows * width - (windows - 1) * gap) * 0.5
  for (const a of [-1, 1]) side(f, s, z + a * (d - margin) * 0.5, y, margin, top - sill, silver, cream)
  if (windows > 1) side(f, s, z, y, gap, top - sill, silver, cream)
  for (const a of windows === 2 ? [-1, 1] : [0]) {
    const center = z + a * (width + gap) * 0.5
    port(f, g, s, center, y, width, top - sill, bodySide, lining, 0.112, cream)
    f.box(seal, s * 1.451, 1.622, center, 0.04, 0.031, width - 0.074, 0.1)
    if (!f.detailed) continue
    f.box(brushed, s * 1.452, 1.627, center, 0.049, 0.015, width - 0.076, 0.56)
    f.box(nickel, s * 1.422, 1.637, center, 0.018, 0.009, width - 0.075, 0.7)
    for (const j of [-1, 1]) {
      const u = center + j * 0.338
      f.box(lead, s * 1.424, 1.845, u, 0.039, 0.037, 0.086, 0.2)
      f.box(brushed, s * 1.394, 1.82, u, 0.03, 0.063, 0.029, 0.51)
      f.box(nickel, s * 1.374, 1.809, u - 0.021, 0.021, 0.022, 0.054, 0.64)
    }
  }
  f.box(brushed, s * 1.407, sill + 0.011, z, 0.049, 0.026, d - 0.046, 0.54)
  f.box(0x615044, s * 1.402, sill - 0.022, z, 0.053, 0.041, d - 0.046, 0.26)
}

/** The outside-mounted leaves pass over the body. The inner faces of moving
 * panels clear the fixed rubber gaskets even when the doors are fully open. */
function leaf(f: Coach, g: Coach, s: number, a: number, door: number) {
  const center = door + a * halfDoor * 0.5
  const d = halfDoor - 0.006
  apron(f, s, center - d * 0.5, center + d * 0.5, doorOuter, doorInner)
  const w = 0.535,
    lo = 0.857,
    hi = 1.878
  side(f, s, center, (stripeTop + lo) * 0.5, d, lo - stripeTop, silver, cream, doorOuter, doorInner)
  side(f, s, center, (hi + lintel) * 0.5, d, lintel - hi, silver, cream, doorOuter, doorInner)
  for (const j of [-1, 1])
    side(
      f,
      s,
      center + j * (w + d) * 0.25,
      (lo + hi) * 0.5,
      (d - w) * 0.5,
      hi - lo,
      silver,
      cream,
      doorOuter,
      doorInner
    )
  port(f, g, s, center, (lo + hi) * 0.5, w, hi - lo, doorOuter, doorInner, 0.092, cream)
  f.box(seal, s * 1.519, 0.977, door + a * 0.012, 0.059, 1.953, 0.024, 0.1)
  if (!f.detailed) return
  f.box(nickel, s * 1.519, 0.975, door + a * 0.034, 0.056, 1.95, 0.016, 0.54)
  f.box(brushed, s * 1.52, 0.977, door + a * 0.687, 0.055, 1.949, 0.017, 0.41)
  f.box(0xb2b1a3, s * 1.497, 0.088, center, 0.009, 0.166, d - 0.048, 0.4)
  f.box(brushed, s * 1.545, 0.055, center, 0.009, 0.098, d - 0.052, 0.46)
  for (const j of [-1, 1]) f.box(lead, s * 1.549, 0.061, center + j * 0.266, 0.002, 0.013, 0.013, 0.22)
  const handle = door + a * 0.092
  f.box(0x811910, s * 1.542, 0.7, handle, 0.005, 0.17, 0.047, 0.31)
  f.box(nickel, s * 1.546, 0.704, handle, 0.005, 0.136, 0.029, 0.55)
  f.box(lead, s * 1.549, 0.704, handle, 0.002, 0.116, 0.018, 0.11)
  f.box(brushed, s * 1.496, 0.68, handle, 0.006, 0.136, 0.033, 0.52)
  f.box(seal, s * 1.492, 0.68, handle, 0.003, 0.106, 0.017, 0.13)
  // Narrow warning bands on the glass, in register with each moving panel.
  for (const x of [1.507, 1.533]) {
    f.box(0xdac6a0, s * x, 1.101, center, 0.001, 0.038, 0.431, 0.11)
    for (let i = 0; i < 5; i++) {
      const u = center + (i - 2) * 0.08
      f.panel(
        0xb12f22,
        [
          [s * (x + 0.001), 1.083, u - 0.025],
          [s * (x + 0.001), 1.118, u - 0.004],
          [s * (x + 0.001), 1.118, u + 0.025],
          [s * (x + 0.001), 1.083, u + 0.004],
        ],
        0.12
      )
    }
  }
}

function threshold(f: Coach, s: number, z: number) {
  for (const a of [-1, 1]) {
    f.box(lead, s * 1.443, 0.98, z + a * 0.712, 0.099, 1.96, 0.041, 0.14)
    f.box(nickel, s * 1.41, 0.981, z + a * 0.729, 0.047, 1.962, 0.034, 0.6)
    f.box(0xf0dda9, s * 1.411, 0.986, z + a * 0.753, 0.031, 1.953, 0.012, 0.22)
  }
  f.box(lead, s * 1.459, 1.968, z, 0.113, 0.042, 1.501, 0.17)
  f.box(brushed, s * 1.471, -0.021, z, 0.157, 0.046, 1.494, 0.51)
  if (!f.detailed) return
  for (let i = 0; i < 5; i++) f.box(lead, s * (1.404 + 0.03 * i), 0.003, z, 0.008, 0.003, 1.45, 0.08)
  f.box(0xe1b455, s * 1.393, 0.003, z, 0.018, 0.003, 1.42, 0.19)
  f.box(0x515352, s * 1.478, -0.152, z, 0.126, 0.041, 1.413, 0.31)
  for (const a of [-1, 1]) {
    f.box(nickel, s * 1.498, -0.102, z + a * 0.64, 0.049, 0.139, 0.043, 0.47)
    f.box(nickel, s * 1.508, 1.986, z + a * 0.674, 0.051, 0.056, 0.098, 0.52)
  }
  f.box(silver, s * 1.503, 2.008, z, 0.083, 0.086, 1.538, 0.39)
  f.box(brushed, s * 1.512, 1.973, z, 0.063, 0.013, 1.517, 0.53)
  for (const a of [-1, 0, 1]) {
    const p = s * (a ? 1.245 : 1.537)
    const u = z + a * 0.662
    f.box(lead, p, 2.003, u, 0.013, 0.056, a ? 0.061 : 0.118, 0.24)
    f.box(0xfa3f12, p + (a ? -1 : 1) * s * 0.009, 2.003, u, 0.008, 0.036, a ? 0.037 : 0.089, indicator)
  }
}

function canopy(f: Coach) {
  const lo = -8.746,
    hi = 9.27,
    z = (hi + lo) * 0.5,
    d = hi - lo
  f.grid(
    0xbcbeb6,
    24,
    1,
    (u, v) => [1.484 * (u * 2 - 1), 2.299 - 0.169 * Math.pow(Math.abs(2 * u - 1), 3.1), mix(lo, hi, v)],
    0.28,
    (u) => 0.68 + 0.21 * Math.cos((u - 0.5) * Math.PI)
  )
  f.box(0x858780, 0, 2.188, z, 2.321, 0.062, d, 0.14)
  for (const s of [-1, 1]) {
    f.box(silver, s * 1.452, 2.046, z, 0.09, 0.166, d, 0.26)
    f.box(0x585552, s * 1.494, 2.102, z, 0.005, 0.077, d - 0.13, 0.12)
    if (!f.detailed) continue
    for (let j = 0; j < 5; j++) f.box(0xb3b4ab, s * 1.501, 2.063 + 0.017 * j, z, 0.013, 0.007, d - 0.083, 0.44)
    for (let j = 0; j < 18; j++) f.box(nickel, s * 1.509, 2.096, lo + 0.541 + j * 1.006, 0.012, 0.093, 0.027, 0.41)
    f.box(0x8e948f, s * 1.494, 2.147, z, 0.035, 0.021, d, 0.56)
    f.box(0x989d99, s * 1.056, 2.243, z, 0.045, 0.032, d - 0.06, 0.32)
    f.box(lead, s * 0.956, 2.254, z, 0.021, 0.019, d - 0.231, 0.26)
  }
}

function collector(f: Coach) {
  // The train draws from a third rail. The depot pantograph rides folded.
  const z = 4.26
  f.box(lead, 0, 2.317, z, 1.415, 0.028, 1.82, 0.29)
  for (const s of [-1, 1]) {
    f.box(0x6a7579, s * 0.514, 2.357, z, 0.042, 0.053, 2.417, 0.42)
    f.rod(0x874329, [s * 0.494, 2.352, z + 1.184], [s * 0.066, 2.369, z - 0.671], 0.029, 6, 0.34)
    f.rod(0x874329, [s * 0.057, 2.369, z - 0.671], [s * 0.623, 2.39, z + 0.532], 0.027, 6, 0.33)
    for (const a of [-1, 1])
      f.rod(0x8d6649, [s * 0.51, 2.263, z + a * 0.73], [s * 0.51, 2.368, z + a * 0.73], 0.084, 8, 0.27)
  }
  f.box(0x3e423f, 0, 2.409, z + 0.537, 1.82, 0.032, 0.144, 0.51)
}

function bogies(f: Coach) {
  const axleY = trainRail + 0.45
  for (const sign of [-1, 1]) {
    const z = sign * trainBogie
    f.box(0x252a2d, 0, -0.372, z, 1.87, 0.329, 2.44, 0.13)
    for (const j of [-1, 1]) {
      const u = z + j * trainWheelbase * 0.5
      f.rod(0x5b5751, [-1.137, axleY, u], [1.137, axleY, u], 0.113, 10, 0.33)
      for (const s of [-1, 1]) {
        const hub = (color: number, from: number, to: number, r: number, n = 16, sh = 0.25) =>
          f.rod(color, [s * from, axleY, u], [s * to, axleY, u], r, n, sh)
        hub(0x413d39, 0.643, 0.793, 0.442, 24)
        hub(brushed, 0.672, 0.767, 0.45, 24, 0.56)
        hub(0x292d2e, 0.788, 0.816, 0.359, 20)
        hub(0x5a5550, 0.811, 0.873, 0.226)
        f.box(0x373a38, s * 1.011, axleY + 0.102, u, 0.262, 0.312, 0.433, 0.14)
        hub(0x272729, 1.086, 1.161, 0.153, 12)
        hub(0x666762, 1.158, 1.185, 0.099, 8, 0.35)
        for (const a of [-1, 1]) {
          const k = u + a * 0.216
          f.rod(0x171a1b, [s * 1.006, axleY + 0.037, k], [s * 1.006, -0.331, k], 0.081, 7, 0.13)
          for (let t = 0; t < 4; t++)
            f.rod(0x505150, [s * 1.006, -0.4 - 0.061 * t, k], [s * 1.006, -0.421 - 0.061 * t, k], 0.094, 7, 0.26)
        }
      }
    }
    for (const s of [-1, 1]) {
      f.box(0x3a3b3a, s * 1.008, -0.496, z, 0.198, 0.186, 2.931, 0.23)
      f.box(0x444440, s * 1.068, -0.771, z, 0.156, 0.118, 1.604, 0.15)
      f.box(0x242729, s * 1.061, -0.784, z, 0.167, 0.063, 1.513, 0.23)
      f.rod(0x55504b, [s * 1.013, -0.701, z - 0.57], [s * 1.013, -0.701, z + 0.57], 0.116, 10, 0.22)
      f.rod(0x2a2a27, [s * 1.207, -0.71, z - 0.496], [s * 1.207, -0.71, z + 0.496], 0.018, 6, 0.26)
      f.box(lead, s * 1.241, -0.771, z, 0.103, 0.119, 0.342, 0.21)
    }
    f.box(0x272a29, 0, -0.294, sign * 8.675, 1.989, 0.254, 0.947, 0.17)
  }
  f.box(0x353c3b, 0, -0.584, -0.05, 2.182, 0.801, 7.845, 0.14)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = 1.106 * (i - 3)
      f.box(i % 2 ? 0x474947 : 0x505452, s * 1.113, -0.577, z, 0.112, 0.665, 1.072, 0.22)
      if (i % 3 === 0)
        for (let j = 0; j < 7; j++) f.box(0x272a29, s * 1.172, -0.383 - 0.052 * j, z, 0.011, 0.019, 0.88, 0.15)
      f.box(0x202323, s * 1.173, -0.328, z + 0.417, 0.017, 0.069, 0.061, 0.16)
    }
    f.box(0x2a2e2f, s * 1.101, -0.971, 0, 0.149, 0.061, 7.917, 0.17)
  }
}

function noseZ(x: number, y: number) {
  const u = Math.abs(x) / bodySide
  return -9.271 + 0.159 * y + 0.041 * u * u + 0.105 * (1 - Math.sqrt(Math.max(0, 1 - u ** 14)))
}
function cabWindow(f: Coach, g: Coach, s: number) {
  const z0 = -8.625,
    z1 = -7.946
  const face: Face = (u, v, d) => [
    s * (bodySide + d),
    1.386 + v,
    (z0 + z1) * 0.5 + u + (0.539 + v) * 0.311 * (0.5 - u / (z1 - z0)),
  ]
  const frame = surround(
    f,
    g,
    face,
    z1 - z0,
    1.078,
    0.102,
    [
      [0, 0, silver],
      [0.011, 0.005, brushed, 0.48],
      [0.036, 0.01, seal],
      [0.053, -0.024, lead],
    ],
    0x788e92
  )
  frame(0, 0, silver)
  frame(0, -0.046, cream)
  surround(f, null, face, z1 - z0, 1.078, 0.102, [
    [0, -0.046, cream],
    [0.027, -0.054, nickel, 0.57],
    [0.053, -0.024, seal],
  ])
  const rear = -7.256
  f.box(lead, s * 1.433, 1.009, -8.26, 0.004, 0.094, 0.486, 0.19)
  sidePanel(f, g, s, z1, rear, 0)
  apron(f, s, z0, z1)
  side(f, s, (z0 + z1) * 0.5, 0.8455, z1 - z0, 0.003, silver, cream)
  side(f, s, (z0 + z1) * 0.5, 1.944, z1 - z0, 0.037, silver, cream)
  f.panel(
    silver,
    [
      [s * bodySide, 0.846, z0],
      [s * bodySide, 1.926, z0],
      [s * bodySide, 1.926, z0 + 0.337],
    ],
    0.3
  )
  for (const z of [z0 - 0.051, z1 + 0.032]) {
    f.box(lead, s * 1.481, 0.975, z, 0.009, 1.944, 0.015, 0.11)
    f.box(brushed, s * 1.49, 0.977, z + 0.017, 0.011, 1.941, 0.014, 0.47)
  }
  f.box(lead, s * 1.484, 0.486, z1 - 0.07, 0.014, 0.069, 0.048, 0.22)
  tube(
    f,
    nickel,
    [
      [s * 1.49, 0.497, z1 - 0.077],
      [s * 1.524, 0.491, z1 - 0.074],
      [s * 1.524, 0.487, z1 - 0.212],
    ],
    0.011,
    0.51
  )
  const pillar = -8.73
  side(f, s, (z0 + pillar) / 2, 0.978, z0 - pillar, 1.967, silver, cream)
  f.box(lead, s * 1.48, 0.981, pillar + 0.025, 0.02, 1.959, 0.017, 0.18)
  f.grid(
    scarlet,
    3,
    9,
    (u, v) => {
      const y = mix(-0.214, 2.119, v)
      return [s * (bodySide + 0.005 * Math.sin(Math.PI * u)), y, mix(noseZ(s * bodySide, y), pillar, u)]
    },
    0.33
  )
}

function cabFront(f: Coach, g: Coach) {
  const w = 2.812,
    h = 1.395
  const windshield: Face = (u, v, offset) => {
    const t = 0.5 + v / h
    const x = u * (1 - 0.17 * t)
    const y = 0.676 + h * t - 0.149 * Math.pow((2 * u) / w, 2) * t
    return [x, y, noseZ(x, y) - offset]
  }
  const corner = 0.143,
    arcs = f.detailed ? 7 : 4,
    span = f.detailed ? 24 : 12
  const frame = surround(
    f,
    null,
    windshield,
    w,
    h,
    corner,
    [
      [0, 0, scarlet],
      [0.009, 0.007, 0x6d2119, 0.29],
      [0.022, 0.013, lead, 0.25],
      [0.041, 0.014, seal],
      [0.048, 0.011, nickel, 0.61],
      [0.06, -0.008, seal, 0.18],
    ],
    0x507279,
    arcs,
    span - 1
  )
  frame(0, 0, scarlet)
  // The pane is crowned both ways. A triangle fan across this width would
  // crease the reflected light strips and cut across the arched header.
  const rows = arcs * 2 + span * 0.5
  g.grid(
    0x507279,
    span,
    rows,
    (u, v) => {
      const k = Math.round(v * rows) - arcs
      const arc = ((k < 0 ? k : Math.max(0, k - span * 0.5)) * Math.PI) / (arcs * 2)
      const y = (h * 0.5 - corner) * mix(-1, 1, Math.min(1, Math.max(0, (k * 2) / span)))
      const r = corner - 0.058
      return windshield((2 * u - 1) * (w * 0.5 - corner + r * Math.cos(arc)), y + r * Math.sin(arc), -0.008)
    },
    0.8
  )
  const front = (x: number, y: number): P => [x, y, noseZ(x, y)]
  const round = (u: number) => Math.sin((u - 0.5) * Math.PI) * bodySide
  f.grid(
    scarlet,
    span * 2,
    f.detailed ? 7 : 3,
    (u, v) => front(round(u), mix(-0.165, 0.676, v)),
    0.36,
    (_, v) => 0.59 + 0.42 * Math.pow(v, 0.35)
  )
  for (const s of [-1, 1]) {
    f.grid(
      scarlet,
      arcs,
      span * 0.5,
      (u, v) => {
        const [x, y] = windshield(s * w * 0.5, (v - 0.5) * h, 0)
        return front(mix(x, s * bodySide, Math.sin(0.5 * Math.PI * u)), y)
      },
      0.36
    )
    const x = 1.062 * s,
      y = 0.166,
      z = noseZ(x, y)
    housing(f, 0x74221b, x, y, z, 0.306, 0.197, -0.017, 0.026, 0.26)
    housing(f, lead, x, y, z - 0.016, 0.278, 0.175, -0.018, 0.024, 0.22)
    housing(f, nickel, x, y, z - 0.033, 0.24, 0.141, -0.013, 0.018, 0.67)
    housing(f, 0xffe6ac, x, y, z - 0.046, 0.211, 0.116, -0.008, 0.014, headlamp)
    for (let i = -4; i <= 4; i++) f.box(0xd4bf91, x + i * 0.022, y, z - 0.055, 0.003, 0.103, 0.002, 0.54)
    const a = 1.299 * s,
      b = noseZ(a, y)
    f.rod(nickel, [a, y, b], [a, y, b - 0.029], 0.096, 20, 0.59)
    f.rod(seal, [a, y, b - 0.028], [a, y, b - 0.044], 0.081, 20, 0.15)
    f.ball(0xeb281d, a, y, b - 0.041, 0.067, 0.067, 0.021, 16, tail)
    const arm = (x: number, y: number): P => [s * x, y, noseZ(x, y) - 0.039]
    f.rod(lead, arm(0.33, 0.637), arm(0.706, 0.941), 0.012, 7, 0.37)
    f.rod(nickel, arm(0.345, 0.633), arm(0.719, 0.937), 0.007, 6, 0.57)
    f.rod(seal, arm(0.393, 0.82), arm(1.032, 1.053), 0.015, 7, 0.14)
    f.rod(lead, arm(0.322, 0.639), [s * 0.322, 0.639, noseZ(0.322, 0.639) + 0.006], 0.032, 9, 0.29)
  }
  f.grid(
    scarlet,
    span * 2,
    4,
    (u, v) => {
      const x = round(u)
      const seat = Math.min(w * 0.415, Math.abs(x))
      const y = 2.071 - 0.149 * Math.pow(seat / (w * 0.415), 2)
      return front(x, mix(y, 2.242 - 0.118 * Math.pow(x / bodySide, 2), v))
    },
    0.36
  )
  f.grid(
    scarlet,
    span * 2,
    3,
    (u, v) => {
      const x = round(u),
        y = 2.242 - 0.118 * Math.pow(x / bodySide, 2)
      return [x, y + v * 0.057, mix(noseZ(x, y), -8.732, v)]
    },
    0.37
  )
  f.grid(0x403739, span * 2, 1, (u, v) => front(round(u), -0.214 + v * 0.049), 0.17)
  f.box(lead, 0, -0.312, -9.097, 0.443, 0.243, 0.401, 0.13)
  f.rod(0x665f55, [0, -0.435, -8.854], [0, -0.435, -9.403], 0.117, 10, 0.23)
  housing(f, 0x544e42, 0, -0.435, -9.371, 0.442, 0.34, -0.109, 0.057, 0.21)
  housing(f, lead, 0, -0.435, -9.477, 0.368, 0.273, -0.018, 0.044, 0.18)
  f.rod(seal, [0.056, -0.434, -9.484], [0.056, -0.434, -9.497], 0.104, 9, 0.08)
  for (const s of [-1, 1]) {
    tube(
      f,
      seal,
      [
        [s * 0.317, -0.238, -9.184],
        [s * 0.32, -0.472, -9.276],
        [s * 0.223, -0.537, -9.356],
      ],
      0.031,
      0.15
    )
    f.box(brushed, s * 0.156, -0.43, -9.488, 0.027, 0.156, 0.022, 0.27)
  }
}

function endWall(f: Coach, g: Coach) {
  f.box(scarlet, 0, 0.474, 9.264, 2.95, 1.352, 0.071, 0.32)
  f.box(scarlet, 0, 2.014, 9.264, 2.953, 0.296, 0.071, 0.32)
  for (const s of [-1, 1]) {
    f.box(scarlet, s * 0.944, 1.507, 9.264, 1.064, 0.722, 0.071, 0.32)
    f.box(enamel, s * 0.938, 1.039, 9.19, 1.053, 2.078, 0.13, 0.19)
    f.box(brushed, s * 0.427, 1.03, 9.131, 0.031, 2.053, 0.055, 0.46)
    f.box(lead, s * 0.444, 1.021, 9.118, 0.009, 2.039, 0.021, 0.17)
    f.box(lead, s * 0.607, -0.311, 9.347, 0.145, 0.2, 0.29, 0.12)
    f.box(scarlet, s * 1.482, 1.053, 9.228, 0.038, 2.17, 0.138, 0.26)
  }
  f.box(cream, 0, 0.57, 9.18, 0.83, 1.142, 0.1, 0.19)
  f.box(cream, 0, 1.944, 9.18, 0.83, 0.184, 0.1, 0.19)
  const face: Face = (u, v, d) => [u, 1.5 + v, d]
  const shoulder = surround(f, g, face, 0.83, 0.73, 0.081, [
    [0, 9.13, cream],
    [0.031, 9.123, seal],
    [0.053, 9.221, seal],
  ])
  shoulder(0, 9.13, cream)
  surround(f, null, face, 0.83, 0.73, 0.081, [
    [0, 9.299, scarlet],
    [0.031, 9.305, seal],
    [0.053, 9.221, seal],
  ])
  f.box(lead, 0, 0.051, 9.118, 0.82, 0.089, 0.009, 0.21)
  f.box(nickel, 0.332, 0.993, 9.118, 0.041, 0.143, 0.018, 0.49)
  tube(
    f,
    nickel,
    [
      [0.339, 1.003, 9.11],
      [0.334, 1.003, 9.081],
      [0.205, 1.003, 9.081],
    ],
    0.014,
    0.64
  )
  f.box(0x343436, 0, -0.415, 9.346, 0.4, 0.241, 0.308, 0.21)
  f.box(0x4c4845, 0, -0.7, 9.355, 1.04, 0.081, 0.271, 0.13)
}

export function shell(detailed = true) {
  const f = new Coach(detailed),
    g = new Coach(detailed)
  f.box(0x373d40, 0, -0.117, 0.115, 2.942, 0.221, 18.251, 0.19)
  f.box(0x4e4b46, 0, -0.109, -8.978, 2.872, 0.201, 0.424, 0.17)
  for (const s of [-1, 1]) {
    f.box(0x57595a, s * 1.471, -0.112, 0.223, 0.027, 0.225, 18.138, 0.29)
    f.box(nickel, s * 1.483, -0.013, 0.217, 0.018, 0.026, 18.138, 0.42)
    sidePanel(f, g, s, -7.256, trainCabDoors[0] - halfDoor, 0)
    for (const [index, z] of trainCabDoors.entries()) {
      const next = trainCabDoors[index + 1]
      sidePanel(f, g, s, z + halfDoor, next ? next - halfDoor : 9.19, trainBenches[index].places === 5 ? 2 : 1)
      threshold(f, s, z)
      if (s === 1) for (const a of [-1, 1]) leaf(f, g, s, a, z)
    }
    cabWindow(f, g, s)
  }
  canopy(f)
  cabFront(f, g)
  endWall(f, g)
  return { wall: f.finalize(), glass: g.finalize() }
}

export function gear() {
  const gears = new Coach(),
    shoes = new Coach()
  bogies(gears)
  collector(shoes)
  return { bogies: gears.finalize(), collector: shoes.finalize() }
}

export function slidingDoors(a: number, detailed = true) {
  const f = new Coach(detailed),
    g = new Coach(detailed)
  for (const z of trainCabDoors) leaf(f, g, -1, a, z)
  return { wall: f.finalize(), glass: g.finalize() }
}
