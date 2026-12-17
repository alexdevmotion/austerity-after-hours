import * as T from 'three'
import { hash } from '../../../carpati/terrain/field.ts'
import type { Vec } from '../../../city/batch.ts'

class Facets {
  private xyz: number[] = []
  private color: number[] = []
  triangle(a: Vec, b: Vec, c: Vec, tint: number, light: number) {
    const col = new T.Color(tint)
    for (const p of [a, b, c]) {
      this.xyz.push(...p)
      this.color.push(col.r * light, col.g * light, col.b * light)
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

export function shard(near: boolean) {
  // An asymmetric wedge with a split crest. The underside runs into the
  // slope, and the long axis is aligned with the contours of the local bed.
  const rock = new Facets()
  const edge: Vec[] = [
    [-0.95, -0.37, 0.03],
    [-0.76, 0.11, -0.65],
    [-0.35, 0.27, -0.88],
    [0.69, 0.13, -0.78],
    [1, 0.09, -0.21],
    [0.72, -0.07, 0.59],
    [-0.37, -0.16, 0.83],
  ]
  const a: Vec = [-0.52, 0.81, -0.19],
    b: Vec = [0.14, 0.91, 0.048],
    c: Vec = [0.68, 0.46, 0.076]
  const peaks = [a, a, b, b, c, c, a]
  for (let j = 0; j < edge.length; j++) {
    const u = edge[j],
      v = edge[(j + 1) % edge.length],
      l = peaks[j],
      r = peaks[(j + 1) % edge.length]
    const tint = [0xa09887, 0x948f82, 0x9a998f, 0x9c9b95, 0x817d76, 0x817e79, 0xada697][j]
    rock.triangle(u, l, v, tint, 1.12)
    if (l !== r) rock.triangle(v, l, r, tint, 0.89)
    if (near) {
      const k: Vec = [u[0] * 0.78 - 0.05, -0.96, u[2] * 0.94],
        n: Vec = [v[0] * 0.78 - 0.05, -0.96, v[2] * 0.94]
      rock.triangle(u, v, n, tint, 0.89)
      rock.triangle(u, n, k, tint, 0.79)
    } else rock.triangle(u, v, [0, -1.34, 0], tint, 0.73)
  }
  rock.triangle(a, c, b, 0xc0baaa, 1)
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
