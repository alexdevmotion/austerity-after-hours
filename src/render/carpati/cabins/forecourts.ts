import * as T from 'three'
import { terraces } from '../../../carpati/terrain.ts'
import { firs } from '../land/spruce.ts'
import { inside, type TerraceName } from '../../../carpati/places.ts'
import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { lathe, slab } from '../../../city/litoral/shape.ts'
import { art } from './art.ts'
import { dark, iron, oak, red, sign, slate, zinc } from './fixtures.ts'
import { planter } from './architecture.ts'
import type { Lot } from './lots.ts'
import { halo } from './lamps.ts'

const stripe = 0xe7dcbf
function parking(g: Batch, f: Batch) {
  g.surface = f.surface = surface.canvas
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = s * (3.2 + i * 3.6)
      const length = 4.66 - 0.157 * Math.sin(i * 1.72)
      slab(g, x, 0.024, -7.2, 0.085, length, stripe)
      slab(f, x, 0.024, -9.661, 0.308, 0.085, stripe)
      slab(f, x, 0.024, -4.76, 0.308, 0.085, stripe)
      if (i < 6) {
        slab(g, x + 1.79 * s, 0.024, -9.66, 3.239, 0.068, stripe)
        g.pool(x + 1.611 * s, -6.497, 0.99 + (i % 2), 1.389, 0x514139)
      }
    }
    for (let j = 0; j < 7; j++) {
      const z = -(1.26 + j * 1.343)
      slab(f, 1.606 * s, 0.025, z, 0.088, 0.78, stripe)
    }
  }
  for (const x of [-1.182, -0.628, -0.079, 0.453, 1.012]) slab(g, x, 0.024, -2.681, 0.278, 2.035, 0xddd4bd)
}

export function bench(g: Batch, f: Batch, x: number, z: number, w = 2.78, back = true) {
  g.surface = surface.render
  for (const s of [-1, 1]) {
    g.box(x + s * w * 0.356, 0.231, z, 0.261, 0.441, 0.642, slate)
    if (back) g.strut([x + s * w * 0.356, 0.22, z - 0.232], [x + s * w * 0.356, 0.916, z - 0.391], 0.053, iron)
  }
  g.surface = surface.wood
  for (const k of [-1, 0, 1]) g.box(x, 0.467, z + k * 0.196, w, 0.08, 0.173, oak, true)
  if (back)
    for (const k of [0, 1]) g.box(x, 0.696 + 0.186 * k, z - 0.327 - 0.044 * k, w, 0.159, 0.079, 0x946039, true)
  for (const s of [-1, 1])
    for (const k of [-1, 0, 1]) f.box(x + s * w * 0.356, 0.51, z + k * 0.196, 0.028, 0.011, 0.028, iron)
  g.solid(x, z - 0.049, w, 0.673, back ? 0.807 : 0.496, 'wood')
  g.pool(x, z, w + 1.23, 1.448)
}

export function picnic(g: Batch, f: Batch, x: number, z: number) {
  g.surface = surface.wood
  for (const s of [-1, 1]) {
    for (const k of [-1, 1])
      g.strut([x + s * 0.833, 0.052, z + k * 0.768], [x + s * 0.833, 0.834, z - k * 0.275], 0.081, dark)
    g.box(x + s * 0.833, 0.386, z, 0.153, 0.127, 2.034, oak, true)
    g.box(x, 0.475, z + s * 0.881, 2.472, 0.099, 0.317, 0xa2703f, true)
  }
  for (const i of [-2, -1, 0, 1, 2]) g.box(x, 0.834, z + i * 0.198, 2.674, 0.107, 0.177, 0xab7242, true)
  g.solid(x, z, 2.646, 1.997, 0.895, 'wood')
  g.pool(x, z, 3.921, 3.16)
  f.surface = surface.canvas
  f.box(x - 0.863, 0.937, z, 0.274, 0.087, 0.169, 0x496469)
  f.box(x - 0.863, 0.985, z, 0.281, 0.03, 0.175, red)
}

export function lampPost(g: Batch, f: Batch, x: number, z: number, h = 6.72) {
  halo(g, x, h - 0.244, z + 1.682, 7.672, 1.24, 6.21)
  g.surface = surface.render
  g.box(x, 0.368, z, 0.497, 0.752, 0.497, slate)
  g.box(x, h * 0.464, z, 0.229, 0.911 * h, 0.239, 0x928e7d)
  g.surface = surface.canvas
  g.strut([x, h * 0.902, z], [x, h, z + 0.884], 0.066, iron)
  g.strut([x, h, z + 0.884], [x, h, z + 1.759], 0.064, iron)
  g.box(x, h - 0.087, z + 1.696, 0.509, 0.171, 0.859, zinc, true)
  g.surface = surface.light
  g.box(x, h - 0.203, z + 1.682, 0.439, 0.088, 0.781, 0xe9c384, true)
  f.surface = surface.metal
  f.box(x, 0.876, z + 0.126, 0.176, 0.269, 0.094, iron)
  f.box(x, h * 0.67, z, 0.261, 0.079, 0.257, dark)
  g.solid(x, z, 0.422, 0.422, h, 'concrete')
  g.pool(x, z, 1.793, 1.391)
}

export function boardPost(g: Batch, x: number, z: number, tile: typeof art.road, w = 4.697, h = 0.875) {
  g.surface = surface.metal
  for (const s of [-1, 1]) {
    g.box(x + s * w * 0.379, 1.449, z, 0.083, 2.888, 0.084, iron)
    g.box(x + s * w * 0.379, 0.149, z, 0.258, 0.319, 0.276, slate)
  }
  sign(g, x, 2.592, z + 0.079, w, h, tile)
  g.pool(x, z, w + 1.11, 1.15)
  g.solid(x, z, w * 0.848, 0.231, 2.957, 'iron')
}

export function tricolor(g: Batch, f: Batch, x: number, z: number, h: number) {
  g.surface = surface.metal
  g.box(x, h * 0.5, z, 0.093, h, 0.095, zinc)
  g.box(x, 0.249, z, 0.428, 0.52, 0.444, slate)
  g.solid(x, z, 0.31, 0.31, h, 'iron')
  g.pool(x, z, 1.159, 0.997)
  g.surface = surface.fabric
  const p = (u: number, v: number): Vec => [
    x + u * 3.303,
    h - 0.272 + v - 0.541 * u + 0.083 * Math.sin(u * 7.26),
    z + 0.328 * Math.sin(u * 8.15),
  ]
  const [u, v, w, d] = art.ensign
  for (let i = 0; i < 12; i++) {
    const a = i / 12,
      b = (i + 1) / 12
    // Cancel the usual atlas gutter between adjoining strips.
    g.quad(p(a, -1.886), p(b, -1.886), p(b, 0), p(a, 0), 0xffffff, [u + (w - 5) * a, v, (w - 5) / 12 + 5, d])
  }
  f.surface = surface.canvas
  lathe(
    f,
    x,
    z,
    [
      [h - 0.01, 0.079],
      [h + 0.119, 0.068],
      [h + 0.163, 0],
    ],
    0xb79a54,
    8
  )
}

type Saplings = Map<TerraceName, T.Matrix4[]>
function verge(lot: Lot, stands: Saplings, id: TerraceName, at: number, d: number, w: number, turn = 0) {
  const bases = stands.get(id) ?? []
  stands.set(id, bases)
  const t = terraces[id]
  const p = inside(t, at, d, turn)
  lot(
    'Carpați / lizieră',
    p,
    t.y,
    (g, f) => {
      const n = Math.max(2, Math.floor(w / 6.78))
      g.surface = surface.render
      g.box(0, 0.141, 0, w, 0.261, 5.249, 0x74704e)
      g.box(0, 0.187, 2.57, w, 0.354, 0.267, 0x938e7a)
      g.solid(0, 2.57, w, 0.25, 0.367, 'concrete')
      for (let i = 0; i < n; i++) {
        const x = w * ((i + 0.52) / n - 0.5)
        const z = -0.482 + 1.207 * Math.sin(i * 21.56),
          h = 7.833 + 5.556 * (0.5 + 0.5 * Math.cos(at + i * 34.113))
        const [u, , v] = g.point(x, 0, z)
        const matrix = new T.Matrix4().makeRotationY(i * 3.183 + at)
        matrix.scale(new T.Vector3(h * 0.417, h, h * 0.417)).setPosition(u, t.y + 0.226, v)
        bases.push(matrix)
        g.pool(x, z, h * 0.743, h * 0.719)
        g.solid(x, z, h * 0.039, h * 0.039, h * 0.647, 'wood')
        if (i % 2 === 0) planter(f, x + 1.272, 0.308, 2.41, 2.018)
      }
    },
    66,
    500
  )
}

/** The first 11.5 m of each bay are a turning apron. Paint and contact
 * marks share the traffic layout without adding kerbs beside the cars. */
export function forecourts(lot: Lot, parent: T.Group) {
  const stands: Saplings = new Map()
  for (const t of Object.values(terraces)) lot('Carpați / parcare', t, t.y, parking, 62, 165)
  verge(lot, stands, 'gate', 0, 53, 75)
  verge(lot, stands, 'gate', -39, 31, 34, Math.PI / 2)
  verge(lot, stands, 'gate', 39, 31, 34, -Math.PI / 2)
  verge(lot, stands, 'dam', -32, 29, 25, Math.PI / 2)
  verge(lot, stands, 'dam', 28, 40, 13)
  verge(lot, stands, 'falls', -21, 61, 72)
  verge(lot, stands, 'falls', -58, 33, 40, Math.PI / 2)
  verge(lot, stands, 'falls', 57, 31, 28, -Math.PI / 2)
  verge(lot, stands, 'village', -70, 59, 68, Math.PI / 2)
  verge(lot, stands, 'village', 70, 54, 76, -Math.PI / 2)
  verge(lot, stands, 'village', 0, 95, 121)
  // Reuse the surrounding woodland's bark and needles without creating
  // its atlas or a matrix buffer while the player is still in the city.
  const groups = new Map<TerraceName, T.InstancedMesh>()
  return (eye: T.Vector3) => {
    for (const [id, bases] of stands) {
      const t = terraces[id]
      const d = (t.x - eye.x) ** 2 + (t.z - eye.z) ** 2
      let trees = groups.get(id)
      if (!trees && d < 620 ** 2) {
        const { near, material } = firs()
        trees = new T.InstancedMesh(near, material, bases.length)
        trees.name = 'Carpați / molizi ' + id
        trees.receiveShadow = trees.castShadow = true
        for (let i = 0; i < bases.length; i++) trees.setMatrixAt(i, bases[i])
        trees.computeBoundingSphere()
        groups.set(id, trees)
        parent.add(trees)
      }
      if (trees) {
        trees.visible = d < 620 ** 2
        if (trees.visible) {
          const { near, far } = firs()
          trees.geometry = d < 177 ** 2 ? near : far
        }
      }
    }
  }
}
