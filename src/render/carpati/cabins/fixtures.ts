import type { Tile } from '../../../city/atlas.ts'
import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { lathe, slab } from '../../../city/litoral/shape.ts'
import { art } from './art.ts'
import { halo } from './lamps.ts'

export const bone = 0xe9dbb9,
  dark = 0x29251f,
  oak = 0x895130,
  iron = 0x333e41,
  red = 0x9e3024
export const blue = 0x1e5266,
  zinc = 0x748489,
  slate = 0x5b625e

export function sign(g: Batch, x: number, y: number, z: number, w: number, h: number, tile: Tile, edge = iron) {
  g.surface = surface.canvas
  g.box(x, y, z, w + 0.074, h + 0.074, 0.098, edge, true)
  g.panel(x, y, z + 0.055, w, h, tile)
}

export function print(g: Batch, x: number, y: number, z: number, w: number, d: number, tile: Tile) {
  const l = x - w * 0.5,
    r = x + w * 0.5,
    f = z + d * 0.5,
    k = z - d * 0.5
  g.surface = surface.canvas
  g.quad([l, y, f], [r, y, f], [r, y, k], [l, y, k], 0xffffff, tile)
}

export function window(
  g: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  frame: number,
  warm = true,
  count = 2
) {
  if (warm) halo(g, x, y, z + 0.415, 1.97 + w * 0.35, 0.276, y < 2.66 ? 1.413 + w * 0.62 : 0)
  g.surface = surface.wood
  g.box(x, y, z, w + 0.131, h + 0.125, 0.1, dark)
  g.surface = surface.canvas
  g.panel(x, y, z + 0.056, w, h, art.glass(warm))
  for (const s of [-1, 1]) {
    g.box(x + w * s * 0.5, y, z + 0.081, 0.069, h + 0.08, 0.097, frame)
    g.box(x, y + h * s * 0.5, z + 0.091, w + 0.11, 0.063, 0.123, frame)
  }
  g.box(x, y - h * 0.51 - 0.069, z + 0.133, w + 0.274, 0.084, 0.269, frame, true)
  g.box(x, y + h * 0.217, z + 0.077, w, 0.045, 0.054, frame)
  for (let i = 1; i < count; i++) g.box(x + w * (i / count - 0.5), y, z + 0.077, 0.052, h, 0.067, frame)
}

export function masonry(
  g: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  scale = 1,
  tint = 0xefe9d4
) {
  g.surface = surface.render
  const across = Math.ceil(w / (5 * scale)),
    up = Math.ceil(h / (2.5 * scale))
  for (let i = 0; i < across; i++)
    for (let j = 0; j < up; j++)
      g.panel(
        x + w * ((i + 0.5) / across - 0.5),
        y + h * ((j + 0.5) / up - 0.5),
        z,
        w / across,
        h / up,
        art.rock,
        tint
      )
}

export function lamp(g: Batch, x: number, y: number, z: number, drop = 0.47, size = 1) {
  g.surface = surface.canvas
  g.box(x, y - drop / 2, z, 0.028, drop, 0.028, dark)
  g.box(x, y - 0.039, z, 0.148, 0.085, 0.148, iron, true)
  const h = y - drop
  halo(g, x, h - 0.219 * size, z, 4.496 * size, 0.622, h > 4.5 ? 4.7 : 3.328 * size)
  lathe(
    g,
    x,
    z,
    [
      [h - 0.21 * size, 0.308 * size],
      [h - 0.171 * size, 0.294 * size],
      [h - 0.09 * size, 0.112 * size],
      [h, 0.089 * size],
      [h, 0],
    ],
    0x28504c,
    10
  )
  g.surface = surface.light
  lathe(
    g,
    x,
    z,
    [
      [h - 0.302 * size, 0],
      [h - 0.266 * size, 0.074 * size],
      [h - 0.174 * size, 0.093 * size],
      [h - 0.134 * size, 0.068 * size],
    ],
    0xffca74,
    8
  )
  g.surface = surface.canvas
}

/** A visitor at z stands just over a half metre clear of the counter lip.
 * Leave the clerk's sight line and the hand-over space between them open. */
export function desk(g: Batch, x: number, z: number, width: number, color = oak) {
  g.surface = surface.vertical
  g.box(x, 0.512, z, width, 0.96, 0.727, color)
  g.surface = surface.wood
  g.box(x, 0.126, z, width + 0.044, 0.138, 0.76, dark)
  g.box(x, 0.933, z, width + 0.06, 0.117, 0.776, 0x70472e)
  g.box(x, 1.018, z, width + 0.166, 0.1, 0.881, 0xb07745, true)
  for (const s of [-1, 1]) g.box(x + s * (width * 0.5 - 0.076), 0.547, z + 0.371, 0.091, 0.743, 0.051, 0x68422b)
  g.pool(x, z, width + 1.4, 1.864)
  g.solid(x, z, width + 0.084, 0.818, 1.069, 'wood')
}

export function ledger(g: Batch, x: number, z: number, y = 1.069) {
  g.surface = surface.canvas
  g.box(x, y + 0.017, z, 0.513, 0.034, 0.318, 0x334638)
  g.box(x, y + 0.049, z, 0.492, 0.048, 0.3, 0xbba983)
  print(g, x, y + 0.075, z, 0.495, 0.303, art.paper)
  g.box(x, y + 0.078, z, 0.009, 0.006, 0.303, 0x7b674d)
  g.strut([x + 0.081, y + 0.086, z + 0.105], [x + 0.169, y + 0.088, z - 0.033], 0.009, 0x354560)
  g.box(x - 0.399, y + 0.029, z + 0.025, 0.112, 0.054, 0.096, 0x413731)
  lathe(
    g,
    x - 0.399,
    z + 0.025,
    [
      [y + 0.054, 0.029],
      [y + 0.11, 0.018],
      [y + 0.143, 0.034],
      [y + 0.16, 0.029],
      [y + 0.16, 0],
    ],
    0x80562e,
    7
  )
}

export function telephone(g: Batch, x: number, z: number, y = 1.069, color = iron) {
  g.surface = surface.canvas
  g.box(x, y + 0.046, z, 0.309, 0.082, 0.23, dark)
  g.box(x, y + 0.085, z - 0.043, 0.292, 0.11, 0.134, color)
  g.box(x, y + 0.166, z - 0.062, 0.344, 0.046, 0.069, color, true)
  for (const s of [-1, 1]) g.box(x + s * 0.146, y + 0.146, z - 0.062, 0.081, 0.093, 0.092, color, true)
  print(g, x, y + 0.088, z + 0.066, 0.102, 0.085, art.dial)
  for (let j = 0; j < 9; j++)
    g.strut(
      [x + 0.144 + j * 0.013, y + 0.032, z + (j % 2) * 0.018],
      [x + 0.157 + j * 0.013, y + 0.032, z + ((j + 1) % 2) * 0.018],
      0.006,
      dark
    )
}

export function guardRail(
  g: Batch,
  x: number,
  z: number,
  w: number,
  y = 0,
  height = 1.045,
  color = iron,
  solid = true
) {
  g.surface = surface.canvas
  const n = Math.max(1, Math.ceil(w / 1.76))
  for (let i = 0; i <= n; i++) g.box(x + w * (i / n - 0.5), y + height * 0.5, z, 0.072, height, 0.072, color)
  for (const k of [0.43, 0.98]) g.box(x, y + k * height, z, w + 0.093, 0.059, 0.067, color, true)
  if (solid) g.solid(x, z, w + 0.075, 0.084, height, 'iron', y)
}

export function striped(g: Batch, x: number, z: number, h = 1.082, w = 0.144) {
  g.surface = surface.canvas
  for (let i = 0; i < 6; i++) g.box(x, (h * (i + 0.5)) / 6, z, w, h / 6, w, i % 2 ? red : bone)
  g.box(x, 0.082, z, w + 0.134, 0.155, w + 0.134, slate)
  g.pool(x, z, w + 1.004, w + 0.89)
  g.solid(x, z, w + 0.102, w + 0.102, h, 'iron')
}

export function wallBoard(g: Batch, x: number, y: number, z: number, w: number, h: number, tile: Tile) {
  g.surface = surface.wood
  g.box(x, y, z, w + 0.19, h + 0.183, 0.12, 0x704834, true)
  g.surface = surface.canvas
  g.panel(x, y, z + 0.067, w, h, tile)
  g.box(x, y + h / 2 + 0.116, z + 0.017, w + 0.343, 0.077, 0.294, 0x503428, true)
}

export function paving(g: Batch, x: number, z: number, w: number, d: number, tint: number) {
  g.surface = surface.render
  slab(g, x, 0.024, z, w, d, tint)
}

// A narrow face with defined top, bottom and side faces. Unlike a single
// sheet it keeps a dark underside and a proper drip edge at shallow angles.
export function sheet(
  g: Batch,
  a: Vec,
  b: Vec,
  c: Vec,
  d: Vec,
  drop: number,
  tint: number,
  edge: number,
  tile?: Tile
) {
  const under = ([x, y, z]: Vec): Vec => [x, y - drop, z]
  const points = [a, b, c, d]
  g.quad(a, b, c, d, tint, tile)
  g.quad(under(a), under(d), under(c), under(b), edge, undefined, 0.47)
  for (let i = 0; i < 4; i++) {
    const p = points[i],
      q = points[(i + 1) % 4]
    g.quad(under(p), under(q), q, p, edge, undefined, i === 0 ? 1 : 0.76)
  }
}
