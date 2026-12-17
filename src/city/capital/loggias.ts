import type { Tile } from '../atlas.ts'
import { Batch, surface, type Vec } from '../batch.ts'
import { bone, bronzeTrim, ivory, slate } from './masonry.ts'
import { detail, lattice, linen, runoff, bronze, timetable, ashlar } from './skin.ts'
import { address } from './shopfronts.ts'
import { loggiaGlass } from './rooms.ts'

// A single pane from a double casement. Keep the windows on the original
// grid so the kitchen light and the blue flicker behind the curtains still work.
function pane(kind: number, right: boolean): Tile {
  const [x, y, w, h] = detail(kind)
  return [x + w * (right ? 0.52 : 0.056), y + h * 0.067, w * 0.423, h * 0.861]
}

const frames = [0x335b54, 0x854633, 0xb7af97, 0x39516b, 0x755345]
const glass = [0xb2c9ca, 0xd1cdc0, 0x8eaaab, 0xc0b197]
function enclosure(
  g: Batch,
  x: number,
  bottom: number,
  z: number,
  w: number,
  h: number,
  seed: number,
  near: boolean
) {
  const light = seed % 5 === 1 ? 6 : seed % 3 === 1 ? 5 : 4
  if (!near) {
    g.surface = loggiaGlass + (seed % 64)
    g.panel(x, bottom + h * 0.5, z - 0.054, w, h, detail(light), glass[seed % glass.length])
    g.surface = surface.canvas
    return
  }
  const n = seed % 3 === 0 ? 5 : 4,
    dx = w / n
  const paint = frames[seed % frames.length]
  const top = bottom + h,
    transom = top - (seed % 2 ? 0.37 : 0.56)
  const open = seed % 4 === 0 ? -1 : seed % 2 ? 1 : n - 1
  // A fixed strip of fanlights above a row of angle-iron sashes.
  g.panel(x, transom + (top - transom) / 2, z - 0.069, w, top - transom, pane(4, true), 0xd2d5be)
  for (let i = 0; i < n; i++) {
    const l = x - w / 2 + dx * i
    if (i === open) {
      // A pane stands half-open on its left hinge. The right edge,
      // sill and hinge are visible from either end of the arcade.
      const tip = l + dx * 0.713,
        front = z + dx * 0.69
      const a: Vec = [l, bottom, z],
        b: Vec = [tip, bottom, front]
      const c: Vec = [tip, transom, front],
        d: Vec = [l, transom, z]
      g.quad(a, b, c, d, 0xbad1d1, pane(4, false))
      g.strut(a, b, 0.034, paint)
      g.strut(b, c, 0.033, paint)
      g.strut(c, d, 0.034, paint)
    } else {
      g.surface = loggiaGlass + (seed % 64)
      g.panel(
        l + dx * 0.5,
        (bottom + transom) * 0.5,
        z - 0.054,
        dx,
        transom - bottom,
        pane(light, i < n * 0.5),
        glass[(seed + i) % glass.length]
      )
      g.surface = surface.canvas
    }
    g.panel(l, (bottom + top) * 0.5, z, 0.064, h, undefined, paint)
  }
  g.panel(x + w * 0.5, (bottom + top) * 0.5, z, 0.071, h, undefined, paint)
  g.panel(x, transom, z + 0.012, w + 0.069, 0.087, undefined, paint)
  g.panel(x, top - 0.036, z + 0.009, w + 0.069, 0.088, undefined, paint)
  // The handrail and flashing hide the other faces of this sill.
  g.panel(x, bottom, z + 0.085, w + 0.088, 0.098, undefined, paint)
  // Tin flashing turned down over the old parapet.
  g.panel(x, bottom - 0.112, z + 0.093, w, 0.158, runoff, 0x88928b)
}

function pantry(g: Batch, x: number, floor: number, z: number, seed: number) {
  const x0 = x + (seed % 2 ? 0.76 : -0.72),
    y = floor + 1.22
  g.box(x0, floor + 1, z - 0.51, 1.34, 2, 0.62, 0x774f32)
  for (const s of [-1, 1]) {
    g.panel(x0 + s * 0.32, y + 0.34, z - 0.188, 0.594, 0.74, runoff, 0xa4764b)
    g.panel(x0 + s * 0.085, y + 0.31, z - 0.157, 0.04, 0.16, undefined, 0xecc88e)
  }
  // Preserving jars in different glass on a high shelf, above the rail.
  for (let i = 0; i < 5; i++) {
    const u = x0 + (i - 2) * 0.214,
      h = i % 2 ? 0.261 : 0.315
    g.panel(u, y + 0.78 + h / 2, z - 0.29, 0.17, h, undefined, [0x9d4628, 0x6a6d37, 0x9a6d32][i % 3])
    g.panel(u, y + 0.774 + h, z - 0.283, 0.17, 0.046, undefined, ivory)
  }
}

function washing(g: Batch, x: number, floor: number, z: number, w: number, seed: number) {
  const y = floor + 2.31 + (seed % 7) * 0.026,
    l = x - w * 0.45,
    r = x + w * 0.45
  for (const u of [l, r]) g.strut([u, y, z - 1.36], [u, y, z + 0.035], 0.023, slate)
  g.strut([l, y, z], [x, y - 0.143, z], 0.013, slate)
  g.strut([x, y - 0.143, z], [r, y, z], 0.013, slate)
  // The shirt, pillowcase and checked tablecloth hang by the top edge.
  g.surface = surface.fabric
  for (const side of [-1, 1]) {
    const u = x + side * w * 0.274,
      p = y - 0.06
    if (side === (seed % 2 ? -1 : 1)) {
      const cloth = [0xa9bbc0, 0xe6ddc8, 0x855b51, 0x577490][(seed >> 2) % 4]
      g.panel(u, p - 0.43, z + 0.006, 0.675, 0.86, undefined, cloth)
      for (const s of [-1, 1]) {
        g.quad(
          [u + s * 0.31, p - 0.2, z],
          [u + s * 0.605, p - 0.422, z],
          [u + s * 0.721, p - 0.196, z],
          [u + s * 0.31, p, z],
          cloth
        )
      }
    } else g.panel(u, p - 0.344, z, 0.664, 0.688, undefined, seed % 5 > 2 ? 0xe7d2a4 : 0xf0eadd)
  }
  const drop = seed % 5 < 2 ? 0.78 : 1.04
  g.panel(
    x,
    y - 0.143 - drop * 0.5,
    z + 0.018,
    w * 0.255,
    drop,
    seed % 7 < 3 ? undefined : linen,
    seed % 5 < 2 ? 0xb7c9c3 : 0xf6e9d7
  )
  g.surface = surface.canvas
}

/** Split a continuous slab into households. A few have fitted their own
 * glazing. Others keep an open bay for washing, airing rugs or storage. */
export function households(
  g: Batch,
  u: number,
  floor: number,
  z: number,
  w: number,
  h: number,
  rng: () => number,
  top: boolean,
  near: boolean
) {
  const n = Math.max(2, Math.round(w / 4.7)),
    step = w / n
  g.surface = surface.canvas
  for (let j = 0; j < n; j++) {
    const left = u - w * 0.5 + j * step,
      x = left + step * 0.5
    // Keep the same household on each side of the detail transition.
    // Only the larger colour patches survive at distance.
    const id = Math.floor(rng() * 10000)
    if (near && j) {
      const y = floor + 1.14
      g.quad([left, y, z - 1.42], [left, y, z], [left, y + 1.01, z], [left, y + 1.62, z - 1.42], bone)
      g.panel(left, y - 0.13, z + 0.064, 0.082, 2.24, undefined, bronzeTrim)
    }
    if (!top && id % 9 < 3) {
      enclosure(g, x, floor + 1.12, z, step - 0.146, h - 1.16, id, near)
    } else if (near && id % 9 === 3) {
      washing(g, x, floor, z - 0.19, step, id)
    } else if (id % 9 === 4) {
      g.panel(x, floor + 0.676, z + 0.142, 1.56, 1.03, lattice, id % 2 ? 0xffbe94 : 0x9cc3c2)
      if (near) g.panel(x, floor + 0.188, z + 0.157, 1.57, 0.087, undefined, ivory)
    } else if (near && id % 9 === 5 && !top) pantry(g, x, floor, z, id)
  }
}

// The rear entrances stay shut. Fit each door, residents' noticeboard
// and bank of bells within the existing wall reveal.
export function stairDoors(g: Batch, w: number, z: number, cols: number, paint: number) {
  const n = w > 82 ? 3 : 2
  g.surface = surface.canvas
  g.panel(0, 4.23, z + 0.063, w, 0.225, runoff, paint)
  for (let i = 0; i < n; i++) {
    const col = Math.floor(((i + 0.5) * cols) / n)
    const x = ((col - (cols - 1) / 2) * w) / cols
    g.panel(x, 1.93, z + 0.143, 4.05, 3.8, ashlar, 0xbeb39b)
    g.panel(x, 1.36, z + 0.157, 2.38, 2.72, bronze)
    for (const s of [-1, 1]) {
      g.box(x + s * 1.22, 1.39, z + 0.206, 0.114, 2.78, 0.154, paint)
      g.box(x + s * 0.116, 1.22, z + 0.225, 0.05, 0.465, 0.105, 0xc0a469)
    }
    g.box(x, 2.792, z + 0.194, 2.64, 0.177, 0.23, paint, true)
    g.panel(x, 3.27, z + 0.158, 1.36, 0.51, address(i))
    g.panel(x - 1.606, 1.691, z + 0.166, 0.535, 0.76, timetable)
    g.panel(x + 1.524, 1.375, z + 0.167, 0.333, 0.648, undefined, slate)
    for (let j = 0; j < 6; j++) {
      g.panel(x + 1.474, 1.13 + j * 0.094, z + 0.18, 0.135, 0.052, undefined, ivory)
      g.panel(x + 1.6, 1.13 + j * 0.094, z + 0.18, 0.044, 0.048, undefined, 0xc4a36a)
    }
  }
}
