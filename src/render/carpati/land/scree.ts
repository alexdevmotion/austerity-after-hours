import * as T from 'three'
import { hash } from '../../../carpati/terrain/field.ts'
import { smooth } from '../../../carpati/terrain/shore.ts'
import type { Vec } from '../../../city/batch.ts'

class Facets {
  private xyz: number[] = []
  private color: number[] = []
  triangle(a: Vec, b: Vec, c: Vec, tint: number, light: number | ((p: Vec) => number)) {
    const col = new T.Color(tint)
    for (const p of [a, b, c]) {
      const k = typeof light === 'number' ? light : light(p)
      this.xyz.push(...p)
      this.color.push(col.r * k, col.g * k, col.b * k)
    }
  }
  mesh() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.color, 3))
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return geo
  }
}

const sides = 9
const tints = [0xa09887, 0x948f82, 0x9a998f, 0x9c9b95, 0x857f76, 0x817e79, 0xa89f90]
// Large flat breaks: the direction each one faces and its distance from the middle.
const faults: [Vec, number][] = [
  [[0.36, 0.9, 0.24], 0.62],
  [[-0.61, 0.76, -0.23], 0.71],
  [[0.94, 0.27, -0.2], 0.79],
  [[-0.5, 0.21, 0.84], 0.66],
  [[-0.41, 0.33, -0.85], 0.69],
  [[0.52, 0.12, 0.85], 0.74],
]
const midpoint = (a: Vec, b: Vec): Vec => {
  // Both triangles along an edge chip it in the same place.
  const k = Math.round(311 * (a[0] + b[0]) + 577 * (a[1] + b[1]) + 919 * (a[2] + b[2]))
  const chip = 1 + 0.052 * hash(k, 41)
  return [((a[0] + b[0]) / 2) * chip, (a[1] + b[1]) / 2 + 0.034 * hash(k, 7), ((a[2] + b[2]) / 2) * chip]
}

/** A block about two units across that stands waist-deep in the ground.
 * Its sides darken towards the soil, and its foot goes straight down, so it
 * never floats where the slope falls away under its lower side. */
export function shard(near: boolean) {
  const rock = new Facets()
  const light = ([, y]: Vec) => 0.6 + 0.54 * smooth(-0.4, 0.52, y)
  const face = (a: Vec, b: Vec, c: Vec, tint: number) => {
    if (!near) return rock.triangle(a, b, c, tint, light)
    const u = midpoint(a, b),
      v = midpoint(b, c),
      w = midpoint(c, a)
    for (const [p, q, r] of [
      [a, u, w],
      [u, b, v],
      [w, v, c],
      [u, v, w],
    ])
      rock.triangle(p, q, r, tint, light)
  }
  const ring = (y: number, reach: number, seed: number) =>
    Array.from({ length: sides }, (_, i): Vec => {
      const turn = ((i + 0.31 * hash(i, seed)) / sides) * Math.PI * 2,
        r = reach * (1 + 0.15 * hash(seed, i + 9))
      const p: Vec = [Math.sin(turn) * r, y + 0.11 * hash(i, seed + 5), Math.cos(turn) * r * 0.87]
      for (const [n, far] of faults) {
        const over = p[0] * n[0] + p[1] * n[1] + p[2] * n[2] - far
        if (over > 0) for (const j of [0, 1, 2]) p[j] -= n[j] * over
      }
      return p
    })
  const levels = [ring(-0.34, 1.02, 3), ring(0.27, 0.97, 17), ring(0.7, 0.66, 29)]
  const sole = ring(-2.1, 0.94, 3)
  const root: Vec = [0, -2.4, 0],
    crest: Vec = [0.05, 0.83, -0.04]
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    const tint = tints[(i * 3) % tints.length]
    face(root, sole[j], sole[i], tint)
    for (const [low, high] of [
      [sole, levels[0]],
      [levels[0], levels[1]],
      [levels[1], levels[2]],
    ]) {
      face(low[i], low[j], high[i], tint)
      face(low[j], high[j], high[i], tint)
    }
    face(levels[2][i], levels[2][j], crest, 0xb4ae9f)
  }
  return rock.mesh()
}

export function clump() {
  const g = new Facets()
  for (let i = 0; i < 14; i++) {
    const x = 0.74 * hash(635, i),
      z = 0.769 * hash(14, i),
      h = 0.41 + 0.28 * hash(i, 765)
    const k = (i * Math.PI) / 6,
      w = 0.059 + 0.035 * hash(446, i)
    const a = Math.sin(k) * w,
      b = Math.cos(k) * w
    const l: Vec = [x - a, -0.225, z - b],
      r: Vec = [x + a, -0.225, z + b]
    const u: Vec = [x + 0.14 + hash(603, i) * 0.196, h, z + hash(44, i) * 0.23]
    g.triangle(l, r, u, i % 4 === 0 ? 0xc0ae67 : 0x878943, 0.93 + 0.33 * hash(i, 372))
    if (i % 4 === 1) {
      const f = 0.059
      const [a, y, b] = u
      const c = i % 3 === 0 ? 0xffcd49 : i % 3 === 1 ? 0xefe9cd : 0xa399ce
      g.triangle([a - f, y + f, b], [a + f, y, b], [a, y, b + f * 1.6], c, 1.4)
      g.triangle([a, y - f * 0.4, b - f], [a + f * 0.79, y + f, b], [a - f * 0.24, y + f, b], c, 1.39)
    }
  }
  return g.mesh()
}
