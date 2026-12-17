import { type Batch, type Vec } from '../batch.ts'

export const turn = Math.PI * 2

// A lathe profile is a sequence of [height, radius]. A radius of zero
// closes the end with a triangle fan. Points and offsets are batch local.
export function lathe(g: Batch, x: number, z: number, points: [number, number][], color: number, sides = 10) {
  function at(i: number, [y, r]: [number, number]): Vec {
    const a = (i * turn) / sides
    return [x + Math.sin(a) * r, y, z + Math.cos(a) * r]
  }
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1],
      b = points[k]
    const light = a[1] < b[1] ? 0.74 : 1
    for (let i = 0; i < sides; i++) g.quad(at(i, a), at(i + 1, a), at(i + 1, b), at(i, b), color, undefined, light)
  }
}

export function sphere(g: Batch, x: number, y: number, z: number, r: number, color: number, sides = 8) {
  lathe(
    g,
    x,
    z,
    [
      [y - r, 0],
      [y - r * 0.71, r * 0.71],
      [y, r],
      [y + r * 0.71, r * 0.71],
      [y + r, 0],
    ],
    color,
    sides
  )
}

export function slab(g: Batch, x: number, y: number, z: number, w: number, d: number, tint: number) {
  g.quad(
    [x - w * 0.5, y, z + d * 0.5],
    [x + w * 0.5, y, z + d * 0.5],
    [x + w * 0.5, y, z - d * 0.5],
    [x - w * 0.5, y, z - d * 0.5],
    tint
  )
}
