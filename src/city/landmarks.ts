import { Batch, pigment, surface, type Vec } from './batch.ts'
import { blank, broadcaster, facade, flag, grass, metro } from './atlas.ts'
import { portico, serviceEntrance } from './palace.ts'
import type { Box } from '../world'

export function palace(g: Batch) {
  // The Palace's staggered wings, raised central loggia and receding terraces.
  g.frame(0, -460)
  g.solid(0, -5, 182, 80, 47)
  function terrace(
    x: number,
    y: number,
    front: number,
    width: number,
    height: number,
    depth: number,
    columns: number
  ) {
    g.box(x, y + height / 2, front - depth / 2, width, height, depth, 0xdbc0a0)
    const n = Math.round(width / 22)
    for (let j = 0; j < n; j++) {
      const tile = facade(3)
      tile[3] = (1024 / 6) * Math.max(1, Math.round(height / 5))
      g.panel(
        x - width / 2 + (width / n) * (j + 0.5),
        y + height / 2,
        front + 0.05,
        width / n,
        height,
        tile,
        0xffd5bf
      )
    }
    const step = (width - 1.8) / (columns - 1)
    for (let j = 0; j < columns; j++) {
      const px = x - width / 2 + 0.9 + j * step
      g.box(px, y + height / 2, front + 0.48, 1.12, height, 1.15, 0xe6c29d)
      for (const py of [y + height - 0.7, y + 0.5]) g.box(px, py, front + 0.5, 1.64, 0.83, 1.54, 0xf3d4a9)
    }
    g.box(x, y + height + 0.33, front - depth / 2, width + 1.4, 0.76, depth + 3.6, 0xf5cba1, true)
    g.box(x, y + height + 0.91, front - depth / 2, width + 0.5, 0.47, depth + 2.8, 0xe2af8d)
    if (x !== 0) return
    // At ground level the colonnade is part of the building footprint.
    // Its open bays remain accessible from the forecourt.
    if (!y)
      for (let j = 0; j < columns; j++) g.solid(x - width / 2 + 0.9 + j * step, front + 0.51, 1.61, 1.53, height)
    for (const sign of [-1, 1]) {
      g.frame((sign * width) / 2, -460 + front - depth / 2, (sign * Math.PI) / 2)
      const bays = Math.round(depth / 20)
      const wall = sign > 0 ? 0xb9ac9f : 0xe0c2a8
      const tile = facade(3)
      tile[3] = (1024 / 6) * Math.round(height / 5)
      for (let j = 0; j < bays; j++) {
        const u = ((j + 0.5) * depth) / bays - depth / 2
        g.panel(u, y + height / 2, 0.055, depth / bays, height, tile, wall)
      }
      for (let i = 0; i <= bays * 3; i++) {
        const u = (depth - 1.6) * (i / (bays * 3) - 0.5)
        const pier = i % 3 === 0,
          w = pier ? 1.52 : 0.73
        g.box(u, y + height / 2, 0.18, w, height, 0.47, wall)
        g.box(u, y + height - 0.46, 0.24, w + 0.29, 0.37, 0.71, 0xe9c9a9)
        g.box(u, y + 0.45, 0.24, w + 0.22, 0.93, 0.59, 0xb69983)
        if (!y) g.solid(u, 0.24, w + 0.23, 0.62, height)
      }
      g.box(0, y + height - 0.21, 0.25, depth, 0.43, 0.84, 0x927c70)
      g.box(0, y + height - 0.12, 0.33, depth, 0.14, 0.95, 0xe6c9a8)
      g.box(0, y + 0.42, 0.16, depth, 0.83, 0.47, 0x8c766a)
      if (!y) {
        g.box(0, 1.04, 0.21, depth, 0.23, 0.58, 0xdfc095)
        g.solid(0, 0.19, depth, 0.42, 1.17)
        serviceEntrance(g, -sign * 30)
      }
    }
    g.frame(0, -460)
  }
  terrace(0, 0, 35, 182, 9.5, 80, 31)
  terrace(0, 10.5, 30, 176, 14, 80, 35)
  terrace(0, 25.5, 26, 168, 11, 76, 33)
  terrace(0, 37.5, 21, 135, 9, 70, 27)
  for (const sign of [-1, 1]) {
    terrace(sign * 69, 10.5, 32, 30, 26, 28, 8)
    terrace(sign * 34, 37.5, 25, 16, 14, 25, 5)
    g.panel(sign * 49, 18, 32, 3.4, 9.5, flag)
  }
  portico(g)
  terrace(0, 47.5, 13, 61, 13, 46, 13)
  terrace(0, 61.5, 11, 57, 8, 42, 12)
  g.box(0, 71, -10, 52, 1, 38, 0x7d5661)
  g.box(0, 76, 5, 0.2, 11, 0.2, 0x462e46)
  for (let j = 0; j < 3; j++) g.panel(1.3 + j * 2.6, 79.5, 5, 2.61, 4.5, blank, [0x273b98, 0xffd152, 0xe52436][j])
}

export function mast(g: Batch, solids: Box[]) {
  const x = -174,
    z = -165
  g.frame(x, z)
  solids.push({ x, z, w: 17, d: 17 })
  g.box(0, 1.3, 0, 17, 2.6, 17, 0x777262)
  g.box(0, 2.72, 0, 17.4, 0.28, 17.4, 0x59423a, true)
  for (let side = 0; side < 4; side++) {
    g.frame(x, z, (side * Math.PI) / 2)
    g.surface = surface.metal
    g.box(0, 1.58, 8.52, 4.78, 1.19, 0.084, 0x35312d)
    g.surface = surface.canvas
    g.panel(0, 1.58, 8.575, 4.67, 1.08, broadcaster)
    g.surface = surface.metal
    g.box(0, 0.15, 8.51, 16.98, 0.3, 0.045, 0x34362f)
    g.box(0, 2.61, 8.71, 17.41, 0.14, 0.071, 0x9c5437)
    for (const sign of [-1, 1]) {
      g.box(sign * 7.98, 1.32, 8.5, 0.47, 2.64, 0.2, 0x57534a)
      g.box(sign * 5.79, 1.34, 8.514, 2.56, 1.61, 0.062, 0x27241f)
      for (let i = 0; i < 10; i++) g.box(sign * 5.79, 0.64 + i * 0.155, 8.55, 2.46, 0.096, 0.089, 0x575950)
      g.box(sign * 2.83, 1.33, 8.534, 0.081, 2.46, 0.081, 0x765844)
      for (const h of [0.4, 1.61, 2.24]) g.box(sign * 2.83, h, 8.552, 0.16, 0.04, 0.143, 0x4c4940)
      g.box(sign * 1.61, 2.42, 8.69, 0.75, 0.115, 0.23, 0x3c3935, true)
      g.surface = surface.light
      g.box(sign * 1.61, 2.386, 8.81, 0.61, 0.08, 0.063, sign === 1 ? 0xffac55 : 0xd9dbc7)
      g.surface = surface.metal
    }
    g.surface = surface.render
    g.pool(0, 8.61, 25, 4)
  }
  g.frame(x, z)
  g.surface = surface.floodlit
  for (let k = 0; k < 14; k++) {
    const radius = (n: number) => 6.7 * (1 - n / 14) ** 2 + 0.53
    const a = radius(k),
      b = radius(k + 1)
    const col = k % 4 < 2 ? 0xb23245 : 0xe7d2c2
    const base = k * 5 + 2.8
    for (let side = 0; side < 4; side++) {
      g.frame(x, z, (side * Math.PI) / 2)
      g.strut([-a, base, a], [-b, base + 5, b], 0.22, col)
      g.strut([-a, base, a], [b, base + 5, b], 0.098, col)
      g.strut([a, base, a], [-b, base + 5, b], 0.098, col)
      g.strut([-a, base, a], [a, base, a], 0.11, col)
    }
  }
  g.frame(x, z)
  g.surface = surface.render
  for (const h of [32, 52, 62]) {
    g.box(0, h, 0, 8, 0.83, 8, 0x402c43, true)
    g.box(0, h + 0.55, 0, 8, 0.18, 8, 0xff5523, true)
    g.surface = surface.beacon
    for (const a of [-3.75, 3.75])
      for (const b of [-3.75, 3.75]) g.box(a, h + 1.05, b, 0.8, 0.8, 0.8, 0xff442a, true)
    g.surface = surface.render
  }
  g.box(0, 79, 0, 0.45, 14, 0.45, 0x57293a)
  g.surface = surface.beacon
  g.box(0, 86, 0, 1, 1.5, 1, 0xff442a)
  g.surface = surface.render
}

// Broken colonnade around the old metro square and a victory obelisk.
export function plaza(g: Batch, solids: Box[], x: number, z: number, victory: boolean) {
  g.frame(x, z)
  // Inlaid concentric rings correspond to the circular walks on the map.
  for (const radius of [10.5, 12, 16, 17]) {
    const ring = (t: number, r: number): Vec => [Math.cos(t) * r, 0.011, Math.sin(t) * r]
    for (let i = 0; i < 96; i++) {
      const a = (i * Math.PI) / 48,
        b = a + 0.064
      g.quad(
        ring(a, radius),
        ring(b, radius),
        ring(b, radius + 0.29),
        ring(a, radius + 0.29),
        i % 4 === 3 ? 0x553b54 : 0xba9d95
      )
    }
  }
  // Buildings shade the square at Universitate all day.
  const turf = pigment(0xdcc8b6)
    .clone()
    .multiplyScalar(victory ? 1 : 1.25)
  for (let side = 0; side < 4; side++) {
    g.frame(x, z, (side * Math.PI) / 2)
    g.pool(0, 6, 18, 8)
    for (const edge of [-1, 1]) {
      const q = 3.6 * edge
      g.quad([q, 0.01, 18], [q + 0.33, 0.01, 18], [q + 0.33, 0.01, 36], [q, 0.01, 36], 0x9d7d76)
    }
    for (let k = 0; k < 3; k++) {
      const v = 6 + k * 10
      g.quad([24, 0.01, v], [36, 0.01, v], [36, 0.01, v + 10], [24, 0.01, v + 10], turf, grass)
      if (v < 24) {
        const end = Math.min(24, v + 10)
        g.quad([v, 0.01, 24], [end, 0.01, 24], [end, 0.01, 36], [v, 0.01, 36], turf, grass)
      }
    }
    // A low stone kerb round the L of grass. Too low to stop a car, so it has no solid.
    for (const [u, v, w, d] of [
      [21, 36, 30, 0.24],
      [36, 21, 0.24, 30],
      [15, 24, 18, 0.24],
      [24, 15, 0.24, 18],
      [6, 30, 0.24, 12],
      [30, 6, 12, 0.24],
    ])
      g.box(u, 0.07, v, w, 0.14, d, 0x9d8f84)
  }
  g.frame(x, z)
  g.beginProp('monument')
  g.solid(0, 0, 12, 12, 1.72)
  for (let i = 0; i < 4; i++) g.box(0, 0.21 + i * 0.43, 0, 12 - i, 0.43, 12 - i, 0xb4a1a1)
  if (victory) {
    g.solid(0, 0, 6, 6, 23.75)
    for (let i = 0; i < 4; i++) {
      g.frame(x, z, (i * Math.PI) / 2)
      g.quad([-3, 1.6, 3], [3, 1.6, 3], [0.8, 23, 0.8], [-0.8, 23, 0.8], i % 2 ? 0xd2a790 : 0xffdbc3)
      g.panel(0, 5, 2.98, 2.8, 4, flag)
    }
    g.box(0, 23, 0, 2.1, 1.5, 2.1, 0xffc073)
    for (let k = 0; k < 4; k++)
      g.box(0, 2.04 + k * 0.22, 0, 7.35 - k * 0.28, 0.2, 7.35 - k * 0.28, k % 2 ? 0xe9a062 : 0x37334c)
  } else {
    g.solid(0, 0, 3, 3, 7.5)
    for (let i = 0; i < 12; i++) {
      g.frame(x, z, (i * Math.PI) / 6)
      const r = 5,
        h = 2 + Math.sin(i * 3) * 0.85
      g.box(0, 1.75 + h / 2, r, 0.57, h, 0.55, i % 2 ? 0xd2a790 : 0xffdbc3)
      g.box(0, 1.8, r - 1.8, 0.13, 2, 0.13, 0x6b5a4c)
    }
    g.box(0, 4, 0, 1, 5, 1, 0x8f7a6c)
    g.box(0, 6, 0, 3, 3, 3, 0x12223b, true)
    for (let i = 0; i < 4; i++) g.frame(x, z, (i * Math.PI) / 2).panel(0, 6, 1.51, 2.9, 2.9, metro)
  }
  g.endProp()
  for (const side of [-1, 1]) {
    const sz = z + 24 * side
    g.frame(x, sz)
    let last = ''
    for (let k = -4; k <= 4; k++) {
      const id = g.beginProp('monument')
      g.solid(k * 5, 0, 1.47, 1.47, 5.74)
      g.box(k * 5, 2.7, 0, 1.1, 5.4, 1.1, 0xc3a499)
      g.box(k * 5, 0.39, 0, 1.47, 0.78, 1.47, 0xba867f)
      g.box(k * 5, 4.65, 0, 1.33, 0.37, 1.33, 0xe8c29a, true)
      g.pool(k * 5, 0, 4.4, 4.1)
      if (k % 3 === 0) g.panel(k * 5, 3.42, -side * 0.72, -side * 1.95, 2.87, flag)
      if (Math.abs(k) === 4) g.box(k * 5 + Math.sign(k) * 0.5, 5.5, 0, 1, 0.62, 1.58, 0xdcb98a, true)
      g.endProp()
      if (last) {
        g.beginProp('monument', last, 'wire', [id])
        g.box(k * 5 - 2.5, 5.5, 0, 5, 0.62, 1.58, 0xdcb98a, true)
        g.endProp()
      }
      last = id
    }
  }
}
