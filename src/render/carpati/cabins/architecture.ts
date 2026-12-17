import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { art } from './art.ts'
import { bone, dark, iron, oak, red, sheet, slate } from './fixtures.ts'

/** Pitched boards, with a folded seam or a course of hand-made tiles.
 * The ridge runs along Z, and each pitch has its own drip and soffit. */
export function gable(
  g: Batch,
  f: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  depth: number,
  rise: number,
  color: number,
  trim = dark,
  tile = false
) {
  const edge = w * 0.5,
    front = z + depth / 2,
    back = z - depth / 2
  g.surface = tile ? surface.canvas : surface.render
  for (const s of [-1, 1]) {
    const e = x + s * edge
    const a: Vec = [e, y, front],
      b: Vec = [e, y, back],
      c: Vec = [x, y + rise, back],
      d: Vec = [x, y + rise, front]
    if (tile) {
      const n = Math.max(1, Math.round(depth / 3.3)),
        v = Math.max(1, Math.round(Math.hypot(edge, rise) / 2.58))
      const point = (i: number, j: number): Vec => [
        e + ((x - e) * j) / v,
        y + (rise * j) / v,
        front - (depth * i) / n,
      ]
      for (let i = 0; i < n; i++)
        for (let j = 0; j < v; j++) {
          const a = point(i, j),
            b = point(i + 1, j),
            c = point(i + 1, j + 1),
            d = point(i, j + 1)
          if (s === 1) g.quad(a, b, c, d, color, art.roof)
          else g.quad(b, a, d, c, color, art.roof)
        }
      g.quad(
        [e, y - 0.104, front],
        [x, y + rise - 0.104, front],
        [x, y + rise - 0.104, back],
        [e, y - 0.104, back],
        trim,
        undefined,
        0.62
      )
    } else {
      if (s === 1) sheet(g, a, b, c, d, 0.148, color, trim)
      else sheet(g, b, a, d, c, 0.148, color, trim)
      const n = Math.max(1, Math.round(depth / 0.711))
      f.surface = surface.canvas
      for (let i = 0; i <= n; i++) {
        const t = front - (depth * i) / n
        f.strut([e, y + 0.018, t], [x, y + rise + 0.018, t], 0.026, 0x596062)
      }
    }
    g.surface = surface.wood
    g.box(e, y - 0.067, z, 0.115, 0.201, depth + 0.15, trim, true)
    for (const t of [front, back]) {
      g.strut([e, y, t], [x, y + rise, t], 0.095, trim)
      f.strut([e, y - 0.143, t], [x, y + rise - 0.143, t], 0.054, 0x98603c)
    }
    g.surface = surface.canvas
    g.box(e + s * 0.084, y - 0.094, z, 0.105, 0.094, depth + 0.081, slate, true)
  }
  g.box(x, y + rise + 0.051, z, 0.214, 0.146, depth + 0.312, tile ? 0x985031 : slate, true)
}

export function triangle(g: Batch, x: number, y: number, z: number, w: number, rise: number, tint: number) {
  const apex: Vec = [x, y + rise, z]
  g.surface = surface.vertical
  g.quad([x - w * 0.5, y, z], [x + w * 0.5, y, z], apex, apex, tint)
}

export function chimney(g: Batch, f: Batch, x: number, z: number, y: number, w = 0.687, tint = red) {
  g.surface = surface.render
  g.box(x, y - 2.283, z, w, 4.566, w * 0.814, tint)
  g.box(x, y + 0.038, z, w + 0.117, 0.124, w * 0.814 + 0.119, 0x79685b, true)
  g.surface = surface.metal
  g.box(x, y + 0.172, z, w * 0.782, 0.171, w * 0.643, iron)
  g.box(x, y + 0.339, z, w + 0.27, 0.11, w * 0.814 + 0.169, slate, true)
  for (const j of [-1, 1]) f.box(x + j * w * 0.29, y + 0.214, z, 0.05, 0.334, 0.082, dark)
}

export function planter(g: Batch, x: number, y: number, z: number, w: number) {
  g.surface = surface.wood
  g.box(x, y, z, w, 0.223, 0.326, 0x7d4326, true)
  g.box(x, y + 0.111, z, w + 0.088, 0.056, 0.355, 0xa86834, true)
  g.box(x, y + 0.136, z, w - 0.122, 0.026, 0.26, 0x392d1e)
  g.surface = surface.canvas
  const n = Math.max(1, Math.round(w / 0.813))
  for (let i = 0; i < n; i++) {
    const cx = x + w * ((i + 0.5) / n - 0.5)
    g.panel(cx, y + 0.265, z + 0.15, w / n + 0.111, 0.553, art.flowers)
    g.quad(
      [cx - 0.214, y + 0.023, z + 0.283],
      [cx + 0.214, y + 0.023, z - 0.282],
      [cx + 0.214, y + 0.578, z - 0.282],
      [cx - 0.214, y + 0.578, z + 0.282],
      0xf1eed0,
      art.flowers
    )
  }
}

export function anchor(g: Batch, x: number, z: number, h: number, w = 0.173, tint = oak) {
  g.surface = surface.wood
  g.box(x, h * 0.5, z, w, h, w, tint)
  g.surface = surface.render
  g.box(x, 0.188, z, w + 0.117, 0.386, w + 0.117, slate)
  g.pool(x, z, w + 1.191, w + 1.21)
  g.solid(x, z, w + 0.06, w + 0.06, h, 'wood')
}

export function porch(
  g: Batch,
  f: Batch,
  x: number,
  z: number,
  w: number,
  top: number,
  count: number,
  color = oak
) {
  g.surface = surface.wood
  g.box(x, top - 0.074, z, w + 0.203, 0.197, 0.229, color, true)
  for (let i = 0; i <= count; i++) {
    const k = x + w * (i / count - 0.5)
    anchor(g, k, z, top, 0.196, color)
    for (const s of [-1, 1]) {
      if ((!i && s < 0) || (i === count && s > 0)) continue
      g.strut([k, top - 0.942, z], [k + s * 0.803, top - 0.162, z], 0.086, color)
    }
    f.surface = surface.wood
    f.box(k, top - 0.976, z, 0.238, 0.116, 0.241, bone, true)
    f.box(k, top - 1.071, z, 0.221, 0.067, 0.228, red, true)
  }
}

export function shutters(g: Batch, x: number, y: number, z: number, w: number, h: number, tint = red) {
  g.surface = surface.vertical
  const d = w * 0.38
  for (const s of [-1, 1]) {
    const u = x + s * (w * 0.525 + d * 0.52 + 0.058)
    g.box(u, y, z, d, h + 0.132, 0.121, tint, true)
    for (const t of [-1, 1]) {
      g.box(u, y + t * h * 0.36, z + 0.086, d + 0.012, 0.082, 0.046, tint)
      g.box(u - s * d * 0.357, y + t * h * 0.36, z + 0.117, d * 0.343, 0.063, 0.029, dark)
    }
  }
}

export function firewood(g: Batch, x: number, z: number, w: number, h: number) {
  g.surface = surface.wood
  g.box(x, h / 2, z, w, h, 0.665, 0x4a2d21)
  g.surface = surface.canvas
  const n = Math.ceil(w / 2.1)
  for (let i = 0; i < n; i++) g.panel(x + w * ((i + 0.5) / n - 0.5), h / 2, z + 0.34, w / n, h, art.timber)
  for (const s of [-1, 1]) g.box(x + (s * w) / 2, h * 0.54, z, 0.098, h * 1.126, 0.815, oak)
  g.box(x, h + 0.092, z, w + 0.344, 0.141, 0.954, dark, true)
  g.solid(x, z, w, 0.762, h + 0.15, 'wood')
  g.pool(x, z, w + 0.988, 1.799)
}
