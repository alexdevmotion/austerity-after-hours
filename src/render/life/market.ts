import { blank } from '../../city/atlas.ts'
import { Batch, surface } from '../../city/batch.ts'
import {
  type Craft,
  type Update,
  scarlet,
  charcoal,
  cream,
  pine,
  turn,
  enamel,
  lit,
  steel,
  halfPi,
  neon,
  stool,
  cabinet,
  tiles,
  sash,
  slab,
  lathe,
  tube,
  ellipsoid,
} from './craft.ts'

import { returnWindow } from './bottles.ts'
import { card, type Ticket } from './printwork.ts'
import type { printStocks } from './printing.ts'

const peach = 0xc4a788,
  concrete = 0xa9a89a,
  frame = 0x486063,
  brown = 0x85543c

/** Rows of enclosed loggias, one-off extensions and the laundry poles on
 * the top floor give the grocery its outside scale from across the street. */
export function apartment(g: Craft, centre: number, z: number, width: number, first: number, floors: number) {
  const count = Math.floor(width / 3.2),
    w = width / count
  const depth = 14
  const top = first + floors * 2.88
  g.surface = surface.aggregate
  slab(g, centre, (top + first) / 2, z - depth * 0.5, width, top - first, depth, peach)
  for (const s of [-1, 1]) {
    const back = s === 1
    g.station(centre, z - (back ? depth : 0), back ? turn : 0)
    for (let i = 0; i < count; i++) {
      const x = w * (i + 0.5 - count * 0.5)
      const balcony = i % 5 < 2
      g.surface = surface.panel
      if (i % 5 === 0) g.box(x - w * 0.5, (top + first) * 0.5, 0.1, 0.18, top - first, 0.19, concrete)
      if (!balcony) g.box(x, (top + first) * 0.5, 0.036, w * 0.923, top - first, 0.06, i % 4 ? 0xbb9e83 : 0x967970)
      if (i % 5 === 2) g.box(x + w * 0.41, (top + first) * 0.5, 0.2, 0.08, top - first, 0.13, brown)
      for (let j = 0; j < floors; j++) {
        const y = first + j * 2.88
        if (!balcony) {
          if (back) {
            g.windows.add(g, x, y + 1.49, 0.08, w * 0.59, 1.55, g.random() < 0.14)
          } else sash(g, x, y + 1.52, 0.092, w * 0.59, 1.48, g.random() < 0.3)
          continue
        }
        g.surface = surface.concrete
        g.box(x, y + 0.13, 0.59, w, 0.2, 1.53, 0xbfb29e, true)
        g.box(x, y + 0.66, 1.23, w - 0.03, 0.93, 0.12, (i + j) % 3 ? 0x8c8275 : 0x8c6452, true)
        g.box(x, y + 1.14, 1.23, w, 0.06, 0.153, 0x382f2a)
        if (back) {
          g.windows.add(g, x, y + 1.67, 0.08, w * 0.72, 1.9, (i + 2 * j) % 4 === 3)
          continue
        }
        const occupied = g.random() < 0.35
        sash(g, x, y + 1.48, 0.06, 2.4, 1.92, occupied)
        if (g.random() < 0.44) {
          g.windows.add(g, x, y + 1.94, 1.251, w - 0.1, 1.67, occupied, true)
          for (let k = -2; k <= 2; k++) g.box(x + k * w * 0.23, y + 1.925, 1.27, 0.065, 1.67, 0.09, 0xdacfb5)
          g.box(x, y + 2.274, 1.29, w, 0.046, 0.048, 0xe3dbc6)
        } else if (g.random() < 0.62) {
          g.box(x, y + 1.21, 1.25, 1.46, 0.21, 0.23, 0xa9573a, true)
          for (let k = -2; k <= 2; k++) {
            const t = x + k * 0.235
            g.box(t, y + 1.38 + g.random() * 0.07, 1.25, 0.24, 0.21, 0.19, 0x48674b)
            if (k % 2 === 0) g.box(t + 0.03, y + 1.5, 1.31, 0.1, 0.076, 0.085, 0xc34a49)
          }
        } else {
          g.strut([x - w * 0.44, y + 2.21, 1.33], [x + w * 0.44, y + 2.14, 1.33], 0.009, 0x33231e)
          for (let i = -1; i <= 1; i++) {
            g.surface = surface.fabric
            g.panel(x + i * 0.79, y + 1.76, 1.34, 0.66, 0.85, undefined, [0xf9eed6, 0xc4bd96, 0x5987a1][i + 1])
          }
        }
      }
    }
  }
  g.reset()
  g.box(centre, top + 0.085, z - depth / 2 + 0.24, width + 0.78, 0.26, depth + 1.74, concrete, true)
  for (let i = -2; i <= 2; i++) {
    const x = centre + i * width * 0.177,
      zz = z - 3 - g.random() * 8,
      h = 1.79 + g.random() * 3.4
    g.box(x, top + 0.75, zz, 1.45, 1.43, 1.63, 0x787263)
    g.box(x, top + 1.5, zz, 1.75, 0.13, 1.9, 0x4b4842, true)
    g.box(x, top + h * 0.5, zz, 0.052, h, 0.05, charcoal)
    g.box(x, top + h - 0.19, zz, 1.97, 0.049, 0.044, charcoal)
    for (let j = -2; j <= 2; j++) g.box(x + j * 0.4, top + h - 0.19, zz, 0.027, 0.037, 0.97 - j * 0.13, charcoal)
  }
  for (const side of [-1, 1]) {
    g.station(centre + (width * 0.5 + 0.01) * side, z - depth / 2, side * halfPi)
    for (let k = -1; k <= 1; k++)
      for (let j = 0; j < floors; j++) {
        const x = k * 3.1
        g.windows.add(g, x, first + j * 2.88 + 1.54, 0.063, 1.63, 1.51, g.random() < 0.24)
        g.box(x, first + j * 2.88 + 1.54, 0.1, 0.065, 1.52, 0.057, cream)
      }
  }
  g.reset()
}

export function milk(g: Batch, x: number, y: number, z: number, color = 0xeae3c6) {
  g.surface = enamel
  lathe(
    g,
    x,
    y,
    z,
    [
      [0.048, 0.002],
      [0.051, 0.025],
      [0.05, 0.186],
      [0.03, 0.235],
      [0.028, 0.268],
    ],
    color,
    8
  )
  tube(g, x, y + 0.265, z, 0.034, 0.019, 0xadc2c0, 8)
  g.panel(x - 0.022, y + 0.119, z + 0.045, 0.009, 0.118, undefined, 0xffffff)
}

function shelves(g: Craft, x: number, z: number, w: number, what: 'jar' | 'can' | 'bottle') {
  g.surface = enamel
  g.mass(x, z, w, 2.63, 0.43, 0x826957, 'wood')
  for (let i = -1; i <= 1; i++) g.box(x + i * (w * 0.5 - 0.031), 1.31, z + 0.19, 0.055, 2.62, 0.24, cream)
  for (let row = 0; row < 5; row++) {
    const y = 0.53 + row * 0.43
    g.box(x, y, z + 0.171, w, 0.049, 0.427, 0xf5e2c3, true)
    g.box(x, y, z + 0.389, w, 0.048, 0.016, pine)
    if (row === 4 || row === 0) g.box(x + 0.6, y, z + 0.415, 0.25, 0.079, 0.023, cream)
    for (let i = 0; i < Math.floor(w / 0.255); i++) {
      const xx = x - 0.5 * w + 0.176 + 0.249 * i,
        zz = z + 0.285
      if ((what === 'bottle' && (row >= 2 || i < 7)) || g.random() < 0.23 || (row === 4 && i > 4)) continue
      if (what === 'bottle') {
        milk(g, xx, y + 0.025, zz, 0x71928c)
        continue
      }
      const jar = what === 'jar',
        size = jar ? 0.085 : 0.096
      const color = jar ? 0xd29932 : 0x67855d
      tube(g, xx, y + 0.025, zz, size, jar ? 0.147 : 0.162, color, 7)
      tube(g, xx, y + 0.16, zz, jar ? 0.076 : 0.098, 0.029, jar ? 0xa03225 : 0x99a59d, 7)
      g.panel(xx, y + 0.095, zz + size, 0.101, 0.078, undefined, jar ? cream : 0xc2cb89)
      g.panel(xx, y + 0.097, zz + size + 0.004, 0.079, 0.026, undefined, jar ? scarlet : 0x2d5535)
    }
  }
  g.sign(what === 'jar' ? 5 : what === 'can' ? 6 : 4, x, 2.68, z + 0.34, w - 0.25, 0.43)
}

export function scale(g: Craft, x: number, y: number, z: number) {
  g.surface = enamel
  g.box(x, y + 0.084, z, 0.65, 0.16, 0.422, 0x4a897e)
  g.box(x, y + 0.215, z, 0.59, 0.041, 0.39, 0xb7bdad, true)
  g.box(x, y + 0.38, z - 0.194, 0.12, 0.622, 0.074, pine)
  g.box(x, y + 0.62, z - 0.19, 0.52, 0.33, 0.173, pine, true)
  g.panel(x, y + 0.625, z - 0.094, 0.461, 0.24, undefined, cream)
  g.strut([x, y + 0.52, z - 0.087], [x + 0.077, y + 0.68, z - 0.087], 0.008, scarlet)
  for (let i = -5; i <= 5; i++)
    g.box(x + i * 0.0375, y + 0.693 - i * i * 0.0014, z - 0.085, 0.009, 0.036, 0.009, charcoal)
}
export function till(g: Craft, x: number, y: number, z: number) {
  g.surface = enamel
  g.box(x, y + 0.09, z, 0.69, 0.18, 0.56, 0x37484e)
  g.box(x, y + 0.24, z - 0.072, 0.66, 0.28, 0.39, 0xc1bd96)
  g.box(x, y + 0.427, z - 0.167, 0.61, 0.151, 0.22, 0x949e89)
  g.panel(x, y + 0.427, z - 0.054, 0.503, 0.098, undefined, 0x10201e)
  for (let i = -3; i < 4; i++) g.panel(x + 0.058 * i, y + 0.434, z - 0.05, 0.024, 0.046, undefined, 0xa2ebcc)
  for (let i = -3; i <= 3; i++)
    g.box(x + 0.082 * i, y + 0.169, z + 0.18, 0.042, 0.08, 0.063, i === 3 ? scarlet : charcoal)
}
export function crate(g: Craft, x: number, y: number, z: number, w = 0.86) {
  const ochre = 0xc79050
  g.box(x, y + 0.057, z, w, 0.083, 0.62, brown)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      g.box(x, y + 0.062 + j * 0.105, z + s * 0.317, w, 0.078, 0.024, ochre)
      g.box(x + s * (w * 0.5 - 0.011), y + 0.062 + j * 0.105, z, 0.024, 0.078, 0.64, ochre)
    }
    for (const i of [-1, 1]) g.box(x + i * (w * 0.5 - 0.04), y + 0.16, z + s * 0.3, 0.054, 0.327, 0.055, brown)
  }
}

function counter(g: Craft, stock: Batch) {
  g.surface = enamel
  cabinet(g, -9.6, -17.16, 16.9, 1.012, 0.97, 0x267171)
  // Brushed metal edging and a row of price tickets.
  g.box(-9.6, 0.931, -16.651, 16.93, 0.074, 0.054, cream)
  const names: Ticket[] = [
    'MAZĂRE • 9 LEI',
    'PÎINE • 4 LEI',
    'PÎINE • 4 LEI',
    'ULEI • 17 LEI',
    'LAPTE • 5 LEI',
    'LAPTE • 5 LEI',
    'LAPTE • 5 LEI',
  ]
  for (let i = 0; i < 7; i++) {
    const u = -17.2 + i * 2.3
    g.box(u, 0.886, -16.616, 0.382, 0.181, 0.019, cream)
    g.signs.ticket(g, names[i], u, 0.886, -16.601, 0.38, 0.175)
  }
  g.dots.quad([-18, 0.035, -15.5], [-1, 0.035, -15.5], [-1, 0.035, -18.4], [-18, 0.035, -18.4], 0x211c1c)
  scale(g, -7.95, 1.027, -17.12)
  till(g, -5.22, 1.037, -17.072)
  stock.surface = enamel
  for (let i = 0; i < 10; i++) milk(stock, -3.93 + (i % 5) * 0.176, 1.028, -16.93 - Math.floor(i / 5) * 0.198)
  for (let i = 0; i < 5; i++) {
    lathe(
      stock,
      -10.07 + i * 0.184,
      1.034,
      -17.093,
      [
        [0.064, 0],
        [0.071, 0.023],
        [0.071, 0.286],
        [0.03, 0.333],
        [0.026, 0.394],
      ],
      0x907333,
      10
    )
    tube(stock, -10.07 + i * 0.184, 1.42, -17.093, 0.031, 0.023, 0xbfb689, 10)
    stock.panel(-10.07 + i * 0.184, 1.2, -17.021, 0.111, 0.135, undefined, 0xe7dca3)
    stock.panel(-10.07 + i * 0.184, 1.21, -17.016, 0.093, 0.041, undefined, 0x793329)
  }
  for (let i = 0; i < 4; i++) {
    const x = -13.6 + i * 0.88
    crate(g, x, 1.04, -17.17)
    for (let k = 0; k < 4; k++)
      ellipsoid(stock, x - 0.295 + k * 0.194, 1.33 + g.random() * 0.084, -17.16, 0.19, 0.19, 0.53, 0xc98b47)
  }
  for (const [i, what] of (['can', 'jar', 'jar', 'bottle'] as const).entries())
    shelves(g, -16.66 + i * 4.68, -20.71, 4.27, what)
  g.sign(8, -6.53, 2.71, -17.09, 2.59, 0.396)
  for (const s of [-1, 1]) g.strut([-6.5 + s, 2.83, -17.085], [-6.5 + s, 4.64, -17.085], 0.012, charcoal)
}

function fruitStand(g: Craft, stock: Batch) {
  g.surface = enamel
  g.mass(10.576, -14.554, 17.832, 4.88, 1.51, pine)
  g.box(10.98, 2.29, -13.75, 16.14, 2.84, 0.12, charcoal)
  for (let i = 0; i < 8; i++) {
    const x = 4.32 + i * 1.94
    g.panel(x, 2.27, -13.68, 1.89, 2.54, undefined, 0x5d7b78)
    g.box(x, 2.91, -13.568, 1.9, 0.079, 0.141, 0xc5c37f)
    g.box(x - 0.945, 2.17, -13.584, 0.056, 2.7, 0.123, cream)
  }
  g.poster('fruit', 6.5, 2.088, -13.487, 1.43)
  g.poster('soda', 15.89, 2.088, -13.487, 1.43)
  g.sign(1, 11.02, 4.06, -13.21, 13.4, 1.22)
  cabinet(g, 10.43, -11.32, 13.77, 0.91, 0.945, 0x36554c)
  scale(g, 8.52, 0.943, -11.29)
  for (let i = -6; i <= 6; i++) {
    const x = 10.4 + i * 0.989
    if (i === -2 || i === -1) continue
    crate(g, x, 0.936, -11.27, 0.963)
    if (i > 2 || i < -4) continue
    for (let k = 0; k < 15; k++) {
      const xx = x - 0.365 + (k % 5) * 0.181 + g.random() * 0.04
      const z = -11.491 + Math.floor(k / 5) * 0.179
      const y = 1.199 + g.random() * 0.1
      const basket = i < 0 ? g : stock
      basket.surface = enamel
      ellipsoid(basket, xx, y, z, 0.183, 0.16, 0.179, i < 0 ? 0x9cad52 : k % 4 === 0 ? 0xf59820 : 0xef6c16, 7, 5)
      basket.box(xx, y + 0.082, z, 0.026, 0.015, 0.025, 0x476037)
    }
    if (i >= 0) g.signs.ticket(g, '7 LEI / BUC.', x, 1.168, -10.918, 0.31, 0.136)
  }
  for (const x of [3.65, 17.1]) {
    g.mass(x, -8.7, 0.113, 3.55, 0.113, 0x405e4e, 'metal')
    g.strut([x, 2.45, -8.7], [x, 3.45, -10.3], 0.038, pine)
  }
  // Old striped canvas canopy. Each loose hem can move in the wind.
  for (let i = 0; i < 25; i++) {
    const x = 3.33 + i * 0.57,
      color = i % 2 ? 0xa3332e : 0xf7dfab
    g.surface = enamel
    g.quad([x, 3.33, -8.24], [x + 0.57, 3.33, -8.24], [x + 0.57, 3.62, -13.53], [x, 3.62, -13.53], color)
    g.surface = surface.fabric
    g.quad([x, 3.01, -8.24], [x + 0.57, 3.01, -8.24], [x + 0.57, 3.33, -8.24], [x, 3.33, -8.24], color)
  }
  g.overhang(10.4, 3.35, -10.87, 14.23, 0.56, 5.28)
  neon(g, 9.5, 3.33, -11.53, 4.86)
  g.pool(9.5, -10.35, 8.8, 5.32, 0xc48e4c)
  g.surface = enamel
  for (let j = 0; j < 4; j++) {
    const x = 18.56 + (j % 2) * 0.97,
      z = -10.89 + Math.floor(j / 2) * 0.82
    const n = 1 + ((j * 5) % 3)
    for (let k = 0; k < n; k++) crate(g, x, k * 0.32, z)
    g.solid(x, z, 0.88, 0.67, 0.324 * n, 'wood')
    g.pool(x, z, 1.56, 1.25)
  }
}

function door(g: Craft, x: number, exit = false) {
  const z = -11.8
  g.surface = enamel
  g.box(x, 2.96, z, 2.87, 0.128, 0.28, frame, true)
  g.overhang(x, 3.54, z, 2.97, 1.22, 0.28)
  for (const s of [-1, 1]) {
    const xx = x + s * 1.4
    g.mass(xx, z, 0.133, 3.02, 0.224, frame, 'metal')
    g.box(xx, 0.315, z + 0.518, 0.073, 0.63, 1.022, frame, true)
    g.box(xx, 2.73, z + 0.518, 0.073, 0.1, 1.022, frame)
    g.box(xx, 1.25, z + 0.518, 0.083, 0.061, 1.022, frame)
    g.box(xx, 1.38, z + 1.01, 0.079, 2.74, 0.073, frame, true)
    g.streetGlass.quad(
      [xx, 0.621, z + 0.035],
      [xx, 0.621, z + 0.996],
      [xx, 2.703, z + 0.996],
      [xx, 2.703, z + 0.035],
      0x8bcbd9
    )
    g.box(xx, 0.621, z + 0.518, 0.08, 0.063, 1.022, cream)
    g.box(xx, 1.2, z + 1.01, 0.16, 0.41, 0.059, 0xd5b268)
    g.box(xx, 1.14, z + 1.04, 0.037, 0.37, 0.056, charcoal)
    g.solid(xx, z + 0.59, 0.084, 1.07, 2.82, 'glass')
  }
  g.sign(exit ? 3 : 2, x, 3.16, z + 0.13, 2.54, 0.455)
  g.panel(x, 3.47, z, 2.77, 0.9, undefined, 0x4c6769)
}

function storefront(g: Craft, stock: Batch) {
  g.surface = surface.render
  g.mass(-10.24, -22.1, 23.5, 4.96, 2.22, 0x9aa283)
  g.surface = surface.glazed
  for (const x of [-21.9, 1.34]) g.mass(x, -16.66, 0.47, 4.82, 10.47, concrete)
  g.box(-10.26, 1.09, -20.974, 22.94, 2.06, 0.08, 0x719483)
  tiles(g, -10.24, -16.39, 23.1, 9.53, 31, 14, 0xa7a58d, 0x856759)
  slab(g, -10.29, 4.63, -16.66, 23.68, 0.37, 11.69, 0xbeb394)
  // Distemper that was white for the opening, turned by the tubes and the flat above.
  g.surface = surface.render
  g.quad([-22, 4.43, -22.4], [1.5, 4.43, -22.4], [1.5, 4.43, -10.9], [-22, 4.43, -10.9], 0xcfc8b2, blank, 0.72)
  g.surface = enamel
  for (const [x, w] of [
    [-16.94, 9.75],
    [-8.6, 1.26],
    [-1.88, 6.33],
  ]) {
    g.surface = surface.terrazzo
    g.mass(x, -11.8, w, 0.671, 0.356, 0x807970)
    g.surface = enamel
    g.solid(x, -11.8, w, 0.124, 4.29, 'glass')
    g.box(x, 0.65, -11.71, w + 0.09, 0.124, 0.472, 0xdfd7b6, true)
    g.box(x, 3.844, -11.8, w, 0.95, 0.19, 0x6a7668)
    const n = Math.ceil(w / 2.39)
    for (let k = 0; k < n; k++) {
      if (x === -16.94 && k < 2) continue
      const xx = x + ((k + 0.5) / n - 0.5) * w
      g.streetGlass.panel(xx, 2.02, -11.78, w / n - 0.07, 2.57, undefined, 0x94cbd9)
      g.box(xx + (w / n) * 0.5, 2.032, -11.8, 0.079, 2.71, 0.19, frame)
      g.box(xx, 2.893, -11.8, w / n, 0.078, 0.19, frame)
    }
  }
  returnWindow(g)
  door(g, -6.5)
  door(g, -10.7, true)
  g.sign(0, -10.28, 4.359, -10.65, 22.69, 1.48, 0x711e22)
  g.sign(7, -8.6, 1.53, -11.627, 1.129, 0.242)
  g.poster('milk', -3.98, 1.81, -11.808, 1.355)
  g.poster('milk', -16.99, 1.81, -11.808, 1.355)
  g.poster('fruit', -14.88, 1.81, -11.808, 1.355)
  g.poster('bucuresti', -0.48, 1.71, -11.808, 1.26)
  g.poster('soda', -1.99, 1.71, -11.808, 1.26)
  for (const x of [-16, -10.7, -6.5, -2.36]) {
    neon(g, x, 4.287, -13.58, 2.86, 0xd3f6e5)
    neon(g, x, 4.287, -18.58, 2.86, 0xffe6c6)
    g.pool(x, -11.32, 5.8, 6.41, 0xa5bc99)
  }
  neon(g, -8.61, 3.553, -10.63, 6.21)
  counter(g, stock)
}

export function market(g: Craft, materials: ReturnType<typeof printStocks>): Update {
  const supplies = new Batch(),
    oranges = new Batch()
  apartment(g, 0, -13.74, 46.94, 4.89, 7)
  storefront(g, supplies)
  fruitStand(g, oranges)
  g.reset()
  g.mass(-10.924, -25.15, 25.092, 4.9, 6.31, 0xb2a589)
  // The receiving yard is separate from the public aisles.
  g.mass(-22.8, -19.05, 1.43, 4.99, 13.4, concrete)
  g.surface = enamel
  for (let i = -2; i <= 2; i++) {
    const x = 2.18 + 0.1 * i
    g.box(x, 1.79, -13.49, 0.097, 3.58, 0.22, 0x418074)
  }
  g.mass(2.4, -12.19, 0.3, 4.68, 2.73, concrete)
  // Portable stools held a family's place before the delivery truck came.
  stool(g, 1.52, -5.93)
  stool(g, -1.03, -5.65)
  stool(g, -17, -8.78, true)
  stool(g, -18.14, -8.74)
  g.pool(1.05, -6.18, 2.75, 1.97)
  g.pool(-15.9, -8.3, 3.3, 2.51)
  for (const x of [-22.89, 22.91]) {
    g.surface = steel
    g.mass(x, -8.93, 0.44, 5.5, 0.44, 0x55534b, 'metal')
    g.box(x, 5.174, -8.24, 0.17, 0.13, 1.51, 0x393e3c, true)
    g.surface = lit
    g.box(x, 5.12, -7.582, 0.342, 0.082, 0.6, cream, true)
    for (let i = 0; i < 5; i++) g.strut([x, 5.34, -8.94], [x + 0.24, 5.81, -13.64 - i], 0.014, charcoal)
  }
  g.reset()
  // The card, the clerk and the visible delivery share one supply cycle.
  const ration = supplies.emit(g.local, g.city.material, 'Rația de dimineață')
  const fruit = oranges.emit(g.local, g.city.material, 'Au adus portocale')
  const signs = (x: number, y: number, z: number, word: Ticket) => {
    const sheet = new Batch()
    sheet.panel(x, y, z, 1.34, 0.372, card(word))
    return sheet.emit(g.local, materials.news, 'Raion / ' + word)
  }
  const gone = signs(-6.48, 1.246, -16.764, 'S-A TERMINAT')
  const empty = signs(10.49, 1.34, -10.91, 'EPUIZAT')
  return (sim) => {
    ration.visible = !(gone.visible = sim.pocket.book.ration)
    fruit.visible = !(empty.visible = sim.pocket.book.fruit)
  }
}
