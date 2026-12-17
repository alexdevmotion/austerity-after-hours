import type * as T from 'three'
import { Batch, surface, type Vec } from '../../city/batch.ts'
import { branch, vergeMaterial } from '../../city/capital/botany.ts'
import { type Craft, type Update, lathe } from './craft.ts'
import { snow, bark } from './timber.ts'

const tau = Math.PI * 2

// A sloping bank gathers against a fence or a tree. The outer ring dips
// below the terrain so the footprint breaks up without a transparent decal.
function drift(g: Craft, x: number, z: number, w: number, d: number, h: number) {
  g.surface = surface.frost
  const centre: Vec = [x - 0.08 * w, h, z + 0.05 * d]
  const middle: Vec[] = [],
    outside: Vec[] = []
  for (let i = 0; i < 11; i++) {
    const a = (tau * (i + 0.33 * g.random())) / 11
    const u = w * Math.cos(a),
      v = d * Math.sin(a)
    middle.push([x + 0.49 * u, (0.61 + 0.28 * g.random()) * h, z + 0.49 * v])
    const scale = 0.87 + 0.29 * g.random()
    outside.push([x + u * scale, -0.026, z + v * scale])
  }
  for (let i = 0; i < 11; i++) {
    const j = (i + 1) % 11
    g.quad(middle[i], middle[j], centre, centre, snow)
    g.quad(outside[i], outside[j], middle[j], middle[i], 0xd4e1ea)
  }
  g.surface = surface.wood
}
function frond(b: Batch, root: Vec, end: Vec, a: number, w: number, fir: boolean, ice = false, shade = 1) {
  const u = Math.sin(a) * w,
    v = Math.cos(a) * w
  const edge = (p: Vec, m: number): Vec => [p[0] + u * m, p[1], p[2] + v * m]
  b.surface = ice ? surface.conifer : surface.fabric
  b.quad(
    edge(end, -1),
    edge(end, 1),
    edge(root, 0.72),
    edge(root, -0.72),
    fir ? 0xb7dbe0 : 0xc9afa1,
    branch(fir ? 2 : 0),
    shade
  )
}
function spruce(g: Craft, b: Batch, x: number, z: number, h: number) {
  const r = h * 0.0153
  g.surface = surface.wood
  b.beginProp('tree', g.beginProp('tree'))
  g.solid(x, z, r * 2, r * 2, h * 0.67, 'tree')
  lathe(
    g,
    x,
    0.002,
    z,
    [
      [r * 1.74, 0],
      [r, 0.77],
      [r * 0.623, h * 0.48],
      [r * 0.19, h * 0.977],
    ],
    bark,
    7
  )
  const n = Math.floor(h * 5.36)
  const angle = g.random() * tau
  for (let k = 0; k < n; k++) {
    const t = k / n,
      a = angle + k * 2.39
    const l = h * (0.26 + 0.087 * g.random()) * (1 - t) + 0.24
    const y = h * (0.24 + 0.765 * t)
    const p: Vec = [x, y, z]
    const q: Vec = [x + Math.cos(a) * l, y - 0.346 * l + 0.27 * g.random(), z + Math.sin(a) * l]
    const mid: Vec = [x + 0.69 * (q[0] - x), q[1] + 0.28, z + 0.69 * (q[2] - z)]
    const tip: Vec = [q[0], q[1] + 0.26 + 0.167 * g.random(), q[2]]
    g.strut(p, mid, 0.011 * l, bark)
    frond(b, p, q, -a, l * 0.62, true, false, 0.63 + 0.45 * t)
    frond(b, p, tip, -a + 0.1, l * 0.51, true, g.random() > 0.22, 1)
    frond(b, mid, [q[0], q[1] - 0.71, q[2]], -a + 1.23, l * 0.486, true, false, 0.81)
  }
  g.pool(x, z, h * 0.75, h * 0.8)
  b.endProp()
  g.endProp()
  drift(g, x, z, 1.56, 1.45, 0.324)
}

function apple(g: Craft, b: Batch, x: number, z: number, h: number) {
  const r = 0.027 * h
  const angle = g.random() * tau
  g.surface = surface.wood
  b.beginProp('tree', g.beginProp('tree'))
  g.solid(x, z, r * 2, r * 2, h * 0.491, 'tree')
  lathe(
    g,
    x,
    0.002,
    z,
    [
      [r * 1.38, 0],
      [r * 0.98, 0.71],
      [r * 0.89, 1.12],
    ],
    0xbcb7a3,
    6
  )
  lathe(
    g,
    x,
    1.119,
    z,
    [
      [r * 0.89, 0],
      [r * 0.67, h * 0.48 - 1.11],
    ],
    bark,
    6
  )
  for (let i = 0; i < 7; i++) {
    const a = angle + i * 2.399
    const h0 = h * (0.29 + (0.17 * i) / 7),
      dy = h * (0.23 + g.random() * 0.15),
      s = h * (0.147 + g.random() * 0.148)
    const p: Vec = [x, h0, z],
      q: Vec = [x + Math.cos(a) * s, h0 + dy, z + Math.sin(a) * s]
    const m: Vec = [x + (q[0] - x) * 0.58, h0 + dy * 0.39, z + (q[2] - z) * 0.68]
    g.strut(p, m, 0.075, bark)
    g.strut(m, q, 0.048, 0x443329)
    g.strut([p[0], p[1] + 0.077, p[2]], [m[0], m[1] + 0.075, m[2]], 0.036, 0xe2e1de)
    const end: Vec = [q[0] + s * Math.cos(a + 0.28), q[1] + 0.35 * h, q[2] + s * Math.sin(a + 0.28)]
    const off: Vec = [m[0] + s * Math.cos(a - 0.414), q[1] + 0.21 * h, m[2] + s * Math.sin(a - 0.414)]
    frond(b, q, end, -a, 1.52, false)
    frond(b, m, off, -a + 1.36, 1.23, false)
  }
  g.pool(x, z, 3.8, 3.56)
  b.endProp()
  g.endProp()
  drift(g, x, z, 1.191, 1.141, 0.186)
}

export function orchard(g: Craft): Update {
  const b = new Batch()
  for (const [x, z, h] of [
    [-16.95, -38.7, 12.6],
    [-14, -41, 9.3],
    [14.93, -39.81, 10.86],
    [17.71, -44.3, 14.58],
    [-17.2, -28.5, 9.8],
    [-41.7, -23, 14.1],
    [-45.7, -19.1, 10.61],
    [-42.2, -10.65, 8.3],
    [33.7, -9.41, 13.2],
    [36, -11.43, 10.18],
    [39.22, -42.9, 11.31],
    [41.4, -45.1, 8.66],
    [22.1, -58.63, 11.74],
    [19.78, -61.1, 9.02],
    [48.52, -61.29, 11.611],
    [45.53, -58.3, 8.431],
    [28.8, -84, 13.4],
    [32.32, -87, 9.22],
    [41.23, -84, 13.84],
    [24.57, -82.08, 7.88],
    [-32.91, -62.51, 9.46],
    [-37.41, -63.28, 12.73],
    [-43.17, -74.18, 13.64],
  ])
    spruce(g, b, x, z, h)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      const x = -29 + 7.82 * i + g.random() * 1.14,
        z = -54 - 9.16 * j + g.random() * 1.41
      if (g.random() > 0.12) apple(g, b, x, z, 5.23 + 1.58 * g.random())
    }
  for (const [x, z, h] of [
    [-19, -10.21, 6.42],
    [24.4, -9.92, 5.51],
    [-21.08, -48.3, 6.74],
    [11.03, -25.97, 6.02],
    [30.74, -35.92, 6.77],
    [-42.42, -45.31, 6.15],
    [-47.62, -57.81, 5.41],
  ])
    apple(g, b, x, z, h)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const x = (s < 0 ? 9 : 4) * s + s * (i * 2.58 + g.random())
      drift(
        g,
        x,
        -6.711 - g.random() * 0.211,
        1.672 + g.random(),
        0.86 + g.random() * 0.81,
        0.162 + g.random() * 0.32
      )
    }
    for (let i = 0; i < 7; i++) {
      const x = s * (2.5 + i * 1.221),
        z = -31.7 + g.random() * 0.4
      drift(g, x, z, 1.421, 0.52 + g.random() * 0.5, 0.135 + g.random() * 0.161)
    }
  }
  for (const [x, z] of [
    [-16.5, -19.7],
    [-7.58, -21.24],
    [13.46, -14.5],
    [20.31, -14.4],
    [17.32, -31.97],
    [-22.28, -29.97],
    [-33.28, -22.46],
    [32.52, -54.78],
  ]) {
    drift(g, x, z, 1.827, 1.933, 0.433)
  }
  const base = g.city.material as T.MeshLambertMaterial
  const mat = vergeMaterial(base)
  b.emit(g.local, mat, 'Livada de meri și brazii')
  g.reset()
  return () => mat.color.copy(base.color)
}
