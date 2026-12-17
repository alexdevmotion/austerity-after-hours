import { surface, type Batch } from '../../city/batch.ts'
import {
  type Craft,
  turn,
  halfPi,
  cream,
  gold,
  pine,
  charcoal,
  scarlet,
  steel,
  lit,
  enamel,
  lathe,
  tube,
  neon,
  slab,
  stool,
  cabinet,
} from './craft.ts'
import { plant } from './machinery.ts'

const verdigris = 0x456866,
  limestone = 0xc6b18b,
  iron = 0x363b3e,
  upper = 0x837f73
const brass = 0xcb8933,
  brick = 0xb36144,
  red = 0x8c3132,
  drift = 0xa4977e

function lattice(g: Batch, x: number, z: number, y: number, width: number, h: number, n: number, tint: number) {
  g.surface = steel
  for (const k of [0, h]) {
    g.box(x, y + k, z, width, 0.148, 0.154, tint, true)
    g.box(x, y + k + 0.08, z, width, 0.039, 0.31, tint, true)
  }
  for (let i = 0; i < n; i++) {
    const l = x - width / 2 + (width * i) / n,
      r = l + width / n
    g.strut([l, y, z], [(l + r) / 2, y + h, z], 0.05, tint)
    g.strut([r, y, z], [(l + r) / 2, y + h, z], 0.05, tint)
    g.box(l, y + h * 0.5, z, 0.082, h, 0.115, tint, true)
  }
}

function windowBank(g: Craft, x: number, y: number, z: number, w: number, h: number, n: number, rows: number) {
  g.surface = enamel
  g.box(x, y, z, w + 0.18, h + 0.25, 0.13, iron, true)
  const dx = w / n,
    dy = h / rows
  for (let i = 0; i < n; i++) {
    const l = x + (i + 0.5 - n * 0.5) * dx
    if (i % 4 === 0) g.box(l - 0.5 * dx, y, z + 0.124, 0.085, h + 0.16, 0.17, iron)
    for (let j = 0; j < rows; j++) {
      const spark = g.random() < 0.056
      g.surface = spark ? lit : enamel
      const color = g.random() > 0.17 ? 0x8aa3a3 : 0x726857
      g.panel(
        l,
        y + (j + 0.5 - rows * 0.5) * dy,
        z + 0.071,
        dx - 0.055,
        dy - 0.059,
        undefined,
        spark ? 0xffba70 : color
      )
    }
  }
  g.surface = steel
  g.box(x, y - h * 0.5 - 0.062, z + 0.043, w + 0.32, 0.105, 0.42, iron, true)
}

function apron(g: Craft) {
  // A scored concrete floor with the faded yellow pedestrian aisles still visible.
  g.surface = surface.render
  g.box(0, 0.01, -19.42, 50.2, 0.031, 32.14, 0x554f46)
  for (let i = -6; i <= 6; i++)
    for (let j = 0; j < 8; j++) {
      const x = i * 3.86,
        z = -5.4 - 4.008 * j
      g.quad(
        [x - 1.913, 0.027, z + 1.986],
        [x + 1.913, 0.027, z + 1.986],
        [x + 1.913, 0.027, z - 1.986],
        [x - 1.913, 0.027, z - 1.986],
        g.random() > 0.4 ? 0x999082 : 0x808179,
        undefined,
        0.8 + g.random() * 0.2
      )
    }
  const line = (x: number, z: number, w: number, d: number, tint: number) => g.box(x, 0.035, z, w, 0.009, d, tint)
  g.surface = enamel
  for (const s of [-1, 1]) {
    for (const k of [1.32, 14.61]) line(k * s, -20.4, 0.108, 23.18, 0xe2af4d)
    for (const z of [-11.42, -18.96]) line(8.012 * s, z, 13.3, 0.091, 0xd3a453)
    for (let i = 0; i < 9; i++) line(s * 9.15, -7.39 + i * 0.421, 3.98, 0.211, 0xe7d9bb)
    for (let j = 0; j < 5; j++) line(19.81 * s, -7.62 - j * 4.74, 7.86, 0.074, 0xdab356)
    line(16.27 * s, -18.74, 0.116, 23.99, iron)
    line(20.31 * s, -29.65, 7.45, 0.107, brass)
  }
  line(0, -26.91, 31.43, 0.107, brass)
  for (let i = 0; i < 32; i++) {
    const x = g.random() * 38 - 19,
      z = -9 - g.random() * 20
    const radius = 0.37 + g.random() * 1.23
    g.dots.quad(
      [x - radius, 0.049, z + 0.7 * radius],
      [x + radius, 0.049, z + 0.7 * radius],
      [x + radius, 0.049, z - 0.7 * radius],
      [x - radius, 0.049, z - 0.7 * radius],
      0x281e17
    )
  }
}

function trusses(g: Craft) {
  for (let i = 0; i < 5; i++) {
    const z = -8.22 - 6.21 * i
    for (const s of [-1, 1]) {
      const x = s * 23.65
      g.surface = surface.render
      g.mass(x, z, 1.21, 0.97, 1.27, upper)
      g.mass(x, z, 0.582, 12.33, 0.68, 0x89887a)
      g.surface = enamel
      for (let j = 0; j < 6; j++) g.box(x, 1.16 + j * 0.209, z, 0.59, 0.19, 0.697, j % 2 ? charcoal : brass)
      g.surface = steel
      g.strut([x, 7.29, z], [x - s * 2.83, 10.45, z], 0.142, verdigris)
      g.box(x - s * 1.1, 8.85, z, 2.4, 0.29, 0.88, iron, true)
      if (!i) g.pool(x, z, 2.65, 2.54)
    }
    lattice(g, 0, z, 10.84, 48, 1.38, 16, verdigris)
    for (let j = -2; j <= 2; j++) {
      const x = j * 8.46
      g.strut([x, 10.86, z], [x, 8.79, z], 0.028, iron)
      g.surface = enamel
      lathe(
        g,
        x,
        8.56,
        z,
        [
          [0.497, 0],
          [0.45, 0.13],
          [0.138, 0.29],
          [0.123, 0.43],
        ],
        j % 2 ? pine : iron,
        12
      )
      g.surface = lit
      g.box(x, 8.54, z, 0.582, 0.068, 0.59, j % 2 ? 0xa9d6d4 : 0xffe6b3, true)
    }
  }
  for (const s of [-1, 1]) {
    g.surface = steel
    g.box(s * 22.38, 9.12, -20.13, 0.53, 0.44, 25.89, iron, true)
    g.box(s * 22.38, 9.365, -20.13, 0.16, 0.09, 25.87, cream, true)
    for (let i = 0; i < 3; i++) {
      const y = 5.1 + 0.55 * i,
        x = s * (24.01 - i * 0.086)
      g.box(x, y, -20.35, 0.258, 0.261, 25.82, [0x35636c, red, brass][i], true)
      for (let j = 0; j < 14; j++) g.box(x, y, -8.12 - j * 1.83, 0.351, 0.353, 0.128, iron, true)
    }
  }
  g.surface = steel
  for (const x of [-18.9, -12.6, -6.3, 0, 6.3, 12.6, 18.9]) g.box(x, 12.11, -19.96, 0.29, 0.31, 25.94, iron, true)
  // Two unequal slopes and a continuous band of clerestory glass.
  for (let i = 0; i < 4; i++) {
    const z = -7.28 - i * 6.5,
      k = z - 6.5
    g.surface = steel
    g.quad([-25.31, 12.33, z], [25.31, 12.33, z], [25.31, 14.91, k], [-25.31, 14.91, k], 0x595c5e)
    for (let j = -8; j <= 8; j++) g.strut([j * 3, 12.37, z], [j * 3, 14.96, k], 0.038, iron)
    g.overhang(0, 13.52, z - 3.23, 50.66, 2.51, 6.5)
    for (const s of [-1, 1]) {
      const x = s * 25.28
      g.surface = surface.brick
      g.quad([x, 12.14, z], [x, 12.14, k], [x, 14.91, k], [x, 12.33, z], brick)
    }
    if (i < 3) {
      g.surface = enamel
      g.box(0, 13.609, k, 50.5, 2.593, 0.18, 0x687683, true)
      for (let j = -12; j <= 12; j++) g.box(j * 2.02, 13.642, k, 0.07, 2.68, 0.243, iron)
      g.box(0, 13.66, k, 50.75, 0.081, 0.269, iron)
    }
  }
  for (const s of [-1, 1]) {
    g.station(24.68 * s, -20.38, -s * halfPi)
    windowBank(g, 0, 8.04, 0.018, 23.79, 4.62, 28, 5)
    g.station(25.33 * s, -20.38, s * halfPi)
    windowBank(g, 0, 8.04, 0.017, 23.79, 4.62, 28, 5)
  }
  g.reset()
}

function gantry(g: Craft) {
  const x = 12.78,
    z = -22.14
  g.surface = steel
  lattice(g, 0, z, 8.03, 45.21, 1.17, 19, brass)
  for (const edge of [z - 0.82, z + 0.82]) {
    g.box(0, 8.72, edge, 45.97, 1.01, 0.176, 0xd69734, true)
    g.box(0, 8.29, edge, 46.13, 0.11, 0.44, iron, true)
    g.box(0, 9.18, edge, 46.13, 0.11, 0.51, red, true)
    for (let j = -8; j <= 8; j++) g.box(j * 2.69, 8.61, edge, 0.15, 1.06, 0.22, iron, true)
  }
  g.sign(25, x, 8.71, z + 0.959, 3.87, 0.57)
  // Trolley, suspended driver's cab, pulley block and a loop of chain.
  g.box(x, 8.15, z, 3.9, 0.61, 2.44, iron, true)
  g.box(x + 1.5, 7.14, z, 1.54, 2.43, 1.73, brass, true)
  for (let i = -1; i <= 1; i++) g.panel(x + 1.5 + i * 0.447, 7.03, z + 0.877, 0.406, 1.273, undefined, 0x324d54)
  for (let i = -1; i <= 1; i += 2) {
    g.box(x - 0.554 + i * 0.58, 6.37, z, 0.037, 3.35, 0.037, charcoal)
    g.box(x - 0.554 + i * 0.455, 4.76, z, 0.474, 0.63, 0.443, brass, true)
  }
  g.box(x - 0.56, 4.82, z, 1.31, 0.153, 0.53, iron, true)
  for (let k = 0; k < 8; k++) {
    const a = turn * 0.25 + (turn * k) / 5.5,
      b = a + turn / 5.5
    g.strut(
      [x - 0.51 + 0.32 * Math.cos(a), 4.09 + 0.36 * Math.sin(a), z],
      [x - 0.51 + 0.32 * Math.cos(b), 4.09 + 0.36 * Math.sin(b), z],
      0.052,
      iron
    )
  }
  g.overhang(x, 6.07, z, 3.39, 4.19, 1.98)
}

function floorManager(g: Craft) {
  g.surface = enamel
  cabinet(g, 0, -4.76, 3.47, 1.056, 0.78, verdigris)
  g.mass(0, -6.87, 5.48, 3.8, 0.29, ivoryGreen)
  for (const s of [-1, 1]) {
    g.mass(s * 2.58, -5.56, 0.166, 3.49, 2.51, iron, 'metal')
    g.sign(14, s * 3.81, 1.99, -7.113, 2.57, 0.441)
    g.poster('quality', s * 3.81, 1.276, -7.112, 0.851)
  }
  slab(g, 0, 3.67, -5.4, 5.86, 0.27, 3.67, iron)
  g.sign(13, 0, 3.38, -3.532, 4.41, 0.76)
  neon(g, 0, 3.44, -4.67, 2.84)
  g.box(-1.6, 1.99, -6.653, 1.47, 1.48, 0.11, 0x45473c)
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      g.box(-1.6 + i * 0.251, 1.976 + j * 0.269, -6.586, 0.204, 0.221, 0.039, g.random() < 0.2 ? gold : cream)
      g.box(-1.6 + i * 0.251, 2.036 + j * 0.269, -6.549, 0.16, 0.028, 0.023, red)
    }
  g.box(1.05, 1.51, -4.81, 0.49, 0.972, 0.52, iron, true)
  g.box(1.05, 1.928, -4.53, 0.39, 0.066, 0.079, cream)
  g.box(1.05, 1.477, -4.53, 0.27, 0.15, 0.082, gold)
  for (let i = 0; i < 5; i++) {
    g.box(-0.71 + i * 0.034, 1.095 + i * 0.016, -4.73, 0.41, 0.016, 0.32, cream)
    g.box(-0.71 + i * 0.034, 1.103 + i * 0.016, -4.73, 0.35, 0.006, 0.02, red)
  }
}
const ivoryGreen = 0x8ca595

function shell(g: Craft) {
  g.surface = surface.brick
  g.mass(0, -34.86, 50.7, 15.2, 3.54, brick)
  for (const s of [-1, 1]) {
    g.mass(25.02 * s, -20.3, 0.57, 12.41, 26, brick)
    g.mass(19.51 * s, -7.63, 11.48, 12.41, 0.63, brick)
  }
  g.mass(0, -7.63, 10.36, 12.41, 0.63, brick)
  g.surface = surface.render
  for (const s of [-1, 1]) {
    const x = 9.45 * s
    slab(g, x, 9.23, -7.63, 8.58, 6.37, 0.68, upper)
    const p = s * 13.9
    for (const xx of [p, s * 5.13]) {
      g.mass(xx, -7.57, 0.52, 12.41, 0.83, limestone)
      for (let j = 0; j < 7; j++)
        g.box(xx, 0.26 + j * 0.273, -7.09, 0.513, 0.241, 0.15, j % 2 ? charcoal : brass, true)
    }
    for (let k = 0; k < 8; k++) {
      const px = s * (15.24 + k * 1.16)
      g.surface = steel
      g.box(px, 3.03, -7.21, 1.14, 5.77, 0.15, verdigris)
      g.box(px + 0.52, 3.09, -7.11, 0.07, 5.74, 0.14, iron)
      g.panel(px, 4.52, -7.119, 0.946, 1.1, undefined, 0x263936)
    }
    g.box(s * 19.56, 2.1, -7.019, 9.08, 0.113, 0.11, limestone, true)
    g.box(s * 19.56, 3.56, -7.019, 9.08, 0.113, 0.11, limestone, true)
    for (const k of [-1, 1])
      g.strut([s * 15.09, 2.07 + k * 1.09, -6.84], [s * 24.01, 2.07 - k * 1.09, -6.84], 0.074, iron)
    g.sign(12, 19.5 * s, 5.58, -6.94, 4.23, 0.661)
    g.sign(s === -1 ? 10 : 11, x, 5.89, -7.016, 7.53, 1.03)
    g.surface = enamel
    neon(g, x, 5.28, -7.412, 6.22, s === -1 ? 0xb7e6ea : 0xffdf96)
    g.pool(x, -7.42, 12, 9.77, s === -1 ? 0x537477 : 0x9d6735)
    for (const i of [-1, 1]) {
      g.station(x, -7.63, i === -1 ? 0 : turn)
      windowBank(g, 0, 8.35, 0.372, 7.96, 2.88, 12, 4)
      g.station(s * 19.44, -7.63, i === -1 ? 0 : turn)
      windowBank(g, 0, 8.35, 0.372, 9.32, 2.88, 11, 4)
    }
    g.reset()
    // Sliding door runners along the openings.
    g.box(x, 6.69, -6.76, 9.07, 0.15, 0.25, iron, true)
  }
  g.surface = surface.render
  g.box(0, 12.297, -7.417, 51.25, 0.463, 1.35, upper, true)
  g.sign(9, 0, 11.32, -6.83, 33.15, 1.934, red)
  g.sign(15, 0, 7.12, -6.93, 8.95, 1.143)
  for (const x of [-14, -7, 0, 7, 14]) {
    g.box(x, 12.46, -6.42, 0.09, 0.13, 1.21, iron, true)
    g.surface = lit
    g.box(x, 12.29, -5.84, 1.59, 0.18, 0.38, cream, true)
    g.surface = steel
  }
  // Rolls of copper, locomotives and machinery on the back of the hall.
  g.box(0, 6.85, -32.84, 24.31, 9.09, 0.27, drift)
  g.box(0, 6.85, -32.666, 23.77, 8.53, 0.1, iron)
  g.signs.mural(g, 0, 6.85, -32.575, 23.32)
  for (const x of [-10.2, -5.12, 0, 5.12, 10.2]) neon(g, x, 11.157, -32.11, 4.39)
  for (const s of [-1, 1]) {
    windowBank(g, 18.09 * s, 8.27, -32.96, 9.32, 4.47, 12, 5)
    for (let i = 0; i < 4; i++)
      g.poster(i % 2 ? 'quality' : 'bucuresti', (2.69 + i * 2.35) * s, 1.42, -32.99, 1.19)
  }
}

function yard(g: Craft) {
  for (const s of [-1, 1]) {
    const x = 21.14 * s
    g.surface = surface.brick
    g.mass(x, -37.62, 4.35, 4.62, 2.14, 0x915040)
    // Paired tapering smokestacks with separate cap courses and a ladder.
    const height = s === 1 ? 32.8 : 41.07
    for (let i = 0; i < 13; i++) {
      const y = 4.61 + (i * height) / 13
      const r = 1.35 - 0.056 * i
      lathe(
        g,
        x,
        y,
        -37.48,
        [
          [r, 0],
          [r - 0.056, height / 13],
        ],
        i % 2 === 0 && i > 7 ? limestone : brick,
        16
      )
    }
    g.surface = steel
    for (let i = 0; i < 8; i++) tube(g, x, 4.61 + (height * i) / 8, -37.48, 1.41 - 0.091 * i, 0.111, iron, 14)
    tube(g, x, height + 4.49, -37.48, 0.779, 0.472, iron, 14)
    g.surface = lit
    for (const dx of [-0.62, 0.62]) g.box(x + dx, height + 4.97, -37.48, 0.14, 0.18, 0.14, 0xff5030, true)
    g.surface = steel
    g.box(25.83 * s, 3.1, -12.24, 0.864, 6.06, 5.14, verdigris)
    g.solid(25.83 * s, -12.24, 0.864, 5.14, 6, 'metal')
    for (let k = 0; k < 5; k++) {
      g.box(25.86 * s, 5.55, -12.75 + k * 1.04, 0.98, 1.87, 0.189, iron, true)
    }
  }
  // Service tanks and return pipework at the rear.
  for (let i = -1; i <= 1; i++) {
    const x = i * 7.61
    lathe(
      g,
      x,
      0,
      -37.79,
      [
        [1.91, 0.132],
        [1.91, 7.3],
        [1.72, 7.62],
        [0.74, 7.98],
      ],
      0x787777,
      12
    )
    g.solid(x, -37.79, 3.74, 3.74, 8, 'metal')
    tube(g, x, 4.053, -37.79, 1.94, 0.74, 0x7f2f28, 14)
    g.box(x, 8.52, -37.79, 0.815, 1.28, 0.815, iron, true)
    g.box(x, 9.07, -36.72, 0.736, 0.724, 2.93, iron, true)
  }
}

function plantStores(g: Craft) {
  const x = 18.94
  // Stores and the battered row of blue steel lockers beyond the press.
  for (let i = 0; i < 5; i++) {
    const dx = x + (i - 2) * 0.852
    g.surface = steel
    g.mass(dx, -28.56, 0.84, 2.336, 0.749, i % 2 ? 0x286072 : verdigris, 'metal')
    for (let k = 0; k <= 3; k++) g.panel(dx, 2.105 - 0.079 * k, -28.174, 0.59, 0.041, undefined, charcoal)
    g.box(dx - 0.253, 1.06, -28.135, 0.069, 0.29, 0.098, 0xbbb19a)
    g.box(dx, 1.57, -28.151, 0.191, 0.11, 0.07, cream)
  }
  for (const i of [-1, 1]) {
    const z = -10.89
    g.surface = steel
    for (let k = 0; k < 4; k++) {
      const xx = i * (16.95 + k * 1.015)
      tube(g, xx, 0.044, z, 0.422, 1.21, k % 3 ? 0x914033 : 0x285765, 12)
      for (const y of [0.24, 0.931]) tube(g, xx, y, z, 0.454, 0.047, iron, 12)
      g.panel(xx, 0.595, z + 0.423, 0.42, 0.297, undefined, cream)
      g.panel(xx, 0.583, z + 0.441, 0.316, 0.147, undefined, scarlet)
    }
    g.solid(18.47 * i, z, 4.08, 0.94, 1.31, 'metal')
  }
  for (const i of [-1, 1]) {
    const u = i * 8.15
    g.surface = steel
    for (const s of [-1, 1]) {
      g.mass(u + s * 3.79, -30.73, 0.178, 4.88, 1.32, iron, 'metal')
    }
    for (let j = 0; j < 3; j++) {
      const y = 0.42 + j * 1.233
      g.box(u, y, -30.71, 7.47, 0.112, 1.34, iron, true)
      g.box(u, y, -30.02, 7.73, 0.152, 0.108, brass, true)
      for (let k = -3; k <= 3; k++) {
        const xx = u + k * 1.032
        if (g.random() < 0.24) continue
        g.surface = enamel
        const rise = 0.44 + g.random() * 0.55
        g.box(xx, y + rise * 0.5 + 0.075, -30.7, 0.968, rise, 1.13, g.random() < 0.6 ? 0xa4764f : 0x996c49)
        g.panel(xx, y + 0.45, -30.128, 0.391, 0.162, undefined, cream)
        g.panel(xx, y + 0.461, -30.12, 0.24, 0.073, undefined, charcoal)
      }
    }
    g.sign(25, u, 4.263, -30.16, 4.56, 0.59)
    g.solid(u, -30.706, 7.43, 1.33, 3.9, 'metal')
  }
  g.reset()
  for (let j = 0; j < 2; j++) {
    const dx = 18.56 + j * 3.2
    g.surface = steel
    g.mass(dx, -21.65, 2.5, 2.84, 2.904, j ? 0x7d7c6c : verdigris, 'metal')
    for (let i = 0; i < 5; i++) {
      const dy = 0.62 + i * 0.32
      g.box(dx, dy, -20.17, 1.88, 0.18, 0.126, iron)
    }
    g.box(dx, 2.59, -20.152, 2.08, 0.237, 0.12, gold)
    tube(g, dx, 2.81, -21.8, 0.63, 8.1, iron, 11)
    for (let k = 0; k < 4; k++) tube(g, dx, 2.81 + k * 2.07, -21.8, 0.716, 0.171, brass, 11)
  }
  cabinet(g, 20.13, -15.09, 4.21, 0.916, 1.31, 0x7a3f34)
  for (const x of [18.5, 19.87, 21.36]) stool(g, x, -13.7)
}

export function foundry(g: Craft) {
  apron(g)
  shell(g)
  floorManager(g)
  trusses(g)
  gantry(g)
  yard(g)
  plantStores(g)
  return plant(g)
}
