import { Batch, surface, type Vec } from './batch.ts'
import { turned } from './estuary.ts'

const copper = 0xbf7a3d,
  steel = 0x9aa2a3,
  ivory = 0xf5ddb3,
  black = 0x23252f
const coral = 0xea4c42,
  azure = 0x378ba4,
  gold = 0xfed675
const tau = 2 * Math.PI

function balloons(g: Batch, s: number) {
  const palette = [coral, azure, gold, 0xd584bb, 0x76ba82]
  const x = s * 2.69
  for (let i = 0; i < 5; i++) {
    const a = 2.39 * i,
      r = i === 4 ? 0.22 : 0.49
    const u = x + s * (0.72 + Math.cos(a) * r),
      v = 2.23 + Math.sin(a) * r
    const y = 3.18 + 0.34 * i
    const ink = palette[i]
    g.strut([x, 1.43, 1.94], [u, y - 0.34, v], 0.009, ivory)
    g.box(u, y - 0.37, v, 0.074, 0.077, 0.067, ink)
    turned(
      g,
      u,
      v,
      [
        [y - 0.349, 0.047],
        [y - 0.204, 0.193],
        [y - 0.034, 0.261],
        [y + 0.133, 0.273],
        [y + 0.285, 0.181],
        [y + 0.341, 0.083],
        [y + 0.354, 0],
      ],
      ink,
      8
    )
    g.strut([u + 0.09, y + 0.11, v + 0.228], [u + 0.157, y + 0.046, v + 0.22], 0.019, ivory)
  }
}

function doughnuts(g: Batch) {
  for (const s of [-1, 1]) {
    const x = s * 1.019
    g.box(x, 1.131, 1.773, 1.87, 0.073, 0.79, copper)
    for (const k of [-1, 1]) g.box(x, 1.194, 1.771 + k * 0.374, 1.86, 0.089, 0.057, steel)
    for (let i = 0; i < 5; i++) {
      const u = x + 0.33 * (i - 2),
        t = 1.77 + (i % 2 ? 0.127 : -0.131)
      const point = (j: number, k: number): Vec => {
        const a = (tau * j) / 8,
          q = (k * tau) / 4
        const r = 0.117 + 0.064 * Math.cos(q)
        return [u + Math.sin(a) * r, 1.234 + 0.067 * Math.sin(q), t + Math.cos(a) * r]
      }
      for (let j = 0; j < 8; j++)
        for (let k = 0; k < 4; k++) {
          const color = k < 2 ? (i % 2 ? 0xf9daa0 : 0xc57934) : 0x964823
          g.quad(point(j, k), point(j + 1, k), point(j + 1, k + 1), point(j, k + 1), color)
        }
    }
  }
  g.box(-1.83, 1.15, 0.88, 1.81, 0.16, 0.63, black)
  g.box(-1.83, 1.27, 0.88, 1.84, 0.12, 0.66, steel)
  for (const h of [1.32, 1.44, 1.56, 1.68]) g.box(2.22, h, 1.07, 0.62, 0.094, 0.66, ivory)
}

function dispenser(g: Batch) {
  for (const s of [-1, 1]) {
    const x = s * 1.48
    const juice = s < 0 ? 0xe88724 : 0xa92435
    g.box(x, 1.175, 1.56, 0.86, 0.161, 0.81, steel, true)
    turned(
      g,
      x,
      1.51,
      [
        [1.24, 0.31],
        [1.39, 0.31],
        [1.46, 0.354],
        [1.57, 0.352, juice],
        [1.99, 0.352, juice],
        [2.05, 0.331, ivory],
        [2.114, 0.367],
        [2.15, 0.173],
        [2.164, 0],
      ],
      steel,
      12
    )
    g.box(x, 1.51, 1.901, 0.091, 0.171, 0.196, black)
    g.box(x, 1.446, 1.996, 0.104, 0.169, 0.103, steel)
    g.strut([x, 1.55, 1.941], [x, 1.73, 2.1], 0.033, coral)
    g.strut([x - 0.142, 1.592, 1.828], [x - 0.142, 1.975, 1.828], 0.016, ivory)
    for (const v of [0.115, 0.43])
      turned(
        g,
        v * s,
        1.92,
        [
          [1.09, 0.089],
          [1.399, 0.121],
          [1.441, 0.123, azure],
          [1.48, 0.126],
        ],
        ivory,
        7
      )
  }
  for (const y of [1.21, 1.26, 1.32, 1.39]) {
    g.box(0, y, 0.718, 1.04, 0.037, 0.39, steel)
  }
}

function records(g: Batch) {
  const sleeves = [0xd86245, 0x7d8848, 0x469199, 0xc0ad63, 0x69364c]
  for (let i = -3; i <= 3; i++) {
    const x = 0.688 * i
    const ink = sleeves[(i + 3) % 5]
    g.box(x, 1.832, 0.31, 0.663, 0.659, 0.037, ink)
    for (const [r, z, c] of [
      [0.28, 0.34, black],
      [0.098, 0.361, ivory],
      [0.039, 0.379, coral],
    ]) {
      const pt = (j: number): Vec => [x + Math.cos((tau * j) / 14) * r, 1.831 + Math.sin((tau * j) / 14) * r, z]
      const middle: Vec = [x, 1.831, z]
      for (let j = 0; j < 14; j++) g.quad(pt(j), pt(j + 1), middle, middle, c)
    }
    if (i === 0) continue
    for (let j = 0; j < 4; j++)
      g.box(x, 1.39 + j * 0.015, 1.82 - 0.14 * j, 0.551, 0.568, 0.063, sleeves[(i + j + 3) % 5])
  }
  g.box(0, 1.225, 1.686, 0.62, 0.24, 0.63, copper)
  turned(
    g,
    0,
    1.686,
    [
      [1.339, 0.272],
      [1.378, 0.272],
      [1.381, 0.094],
      [1.382, 0.02, coral],
    ],
    black,
    12
  )
  g.strut([0.25, 1.426, 1.414], [0.151, 1.412, 1.685], 0.028, steel)
}

function wicket(g: Batch) {
  for (const s of [-1, 1]) {
    const x = s * 1.17
    g.box(x, 1.699, 1.46, 2.19, 1.19, 0.15, 0x3e494e)
    for (let i = -4; i <= 4; i++) g.box(x + i * 0.192, 1.82, 1.569, 0.041, 0.901, 0.039, copper)
    g.box(x, 1.4, 1.569, 1.97, 0.062, 0.047, ivory)
    g.box(x, 1.254, 1.61, 0.71, 0.24, 0.094, black)
    for (const k of [-1, 1]) g.box(x + k * 0.314, 1.231, 1.663, 0.076, 0.287, 0.047, copper)
    for (let j = 0; j < 4; j++) {
      g.box(x + 0.45, 1.139 + j * 0.064, 1.95, 0.37, 0.056, 0.214, j % 2 ? 0xf59575 : 0xeee4b0)
      g.box(x + 0.51, 1.142 + j * 0.064, 2.061, 0.014, 0.049, 0.015, black)
    }
  }
}

export function fairCounter(g: Batch, plate: number, x: number, z: number) {
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    g.box(2.62 * s, 1.88, 0.61, 0.124, 1.79, 1.48, black)
    g.box(2.6 * s, 2.55, 1.09, 0.12, 0.21, 1.81, copper)
    g.box(2.56 * s, 1.85, 1.28, 0.073, 1.69, 0.122, ivory)
  }
  g.box(0, 1.124, 0.691, 5.2, 0.09, 0.92, copper)
  g.box(0, 2.31, 0.148, 5.18, 0.073, 0.53, copper)
  if (plate === 15 || plate === 21) {
    for (let j = -5; j <= 5; j++) {
      const u = j * 0.437
      const h = j % 2 ? 1.73 : 1.591
      g.box(u, (h + 1.17) * 0.5, 0.396, 0.331, h - 1.17, 0.302, j % 3 ? 0x9b5231 : 0x355d56)
      g.box(u, h + 0.015, 0.395, 0.36, 0.065, 0.336, steel)
      g.box(u, 1.395, 0.552, 0.28, 0.181, 0.019, ivory)
      g.box(u, 1.394, 0.564, 0.237, 0.046, 0.008, j % 2 ? coral : azure)
    }
    for (const s of [-1, 1]) {
      g.box(1.11 * s, 1.99, 0.013, 1.37, 0.453, 0.056, ivory)
      g.box(1.11 * s, 1.99, 0.052, 1.14, 0.073, 0.041, s < 0 ? azure : coral)
    }
  }
  if (plate === 12) wicket(g)
  else if (plate === 15) doughnuts(g)
  else if (plate === 21) dispenser(g)
  else records(g)
  if (plate === 12 || plate === 15) balloons(g, Math.sin(x + z) > 0 ? 1 : -1)
  g.pool(0.08, 1.69, 7.23, 5.73, 0x795028)
}
