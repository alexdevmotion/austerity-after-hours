import * as T from 'three'
import { borgoBedrock, nearestRoad, onBridge, yardDistance, yards } from '../../borgo/terrain.ts'
import { boundingSphere, vertexNormals } from '../mesh-math.ts'
import { coverAt } from './cover.ts'
import type { Palette } from './paint.ts'

const size = 96,
  count = 8,
  west = 518,
  north = -1286
/** Metres between vertices, from the horizon to the ground underfoot. */
const steps = [8, 4, 2] as const

const flats = [yards.castle, yards.gate, yards.inn]

function patch(x0: number, z0: number, step: number) {
  const n = size / step + 1
  const total = n * n + 4 * n
  const xyz = new Float32Array(total * 3),
    cover = new Float32Array(total * 4),
    faces: number[] = []
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = i + j * n,
        x = x0 + i * step,
        z = z0 + j * step
      let y = borgoBedrock(x, z)
      const p = nearestRoad(x, z)
      // The pavement is its own mesh. A coarse triangle must not cut through.
      const half = p.drive ? 5.4 : 8.4
      if (p.distance < half + step * 0.8 && !onBridge(p))
        y = Math.min(y, p.y - 0.07 - (step > 2 ? step * 0.09 : 0) - 0.3 * Math.max(0, 1 - p.distance / half))
      for (const f of flats) if (step > 2 && yardDistance(x, z, f) < step) y = Math.min(y, f.y - 0.12)
      xyz[3 * k] = x
      xyz[3 * k + 1] = y
      xyz[3 * k + 2] = z
      coverAt(x, z, cover, 4 * k)
      if (i && j) {
        const a = k - n - 1,
          b = k - n,
          c = k - 1
        if (Math.abs(xyz[3 * a + 1] - y) < Math.abs(xyz[3 * b + 1] - xyz[3 * c + 1])) faces.push(a, c, k, a, k, b)
        else faces.push(a, c, b, c, k, b)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(xyz, 3))
  g.setAttribute('cover', new T.BufferAttribute(cover, 4))
  g.setIndex(faces)
  vertexNormals(g)
  // Skirts close the joints between tiles of unequal detail.
  const normal = g.getAttribute('normal').array as Float32Array
  for (let e = 0; e < 4; e++) {
    const first = [0, n - 1, n * n - 1, n * n - n][e],
      stride = [1, n, -1, -n][e]
    for (let i = 0; i < n; i++) {
      const k = first + i * stride,
        b = n * n + e * n + i
      xyz.set([xyz[3 * k], xyz[3 * k + 1] - step * 0.9, xyz[3 * k + 2]], 3 * b)
      normal.set(normal.subarray(3 * k, 3 * k + 3), 3 * b)
      cover.set(cover.subarray(4 * k, 4 * k + 4), 4 * b)
      if (i) faces.push(k - stride, k, b, k - stride, b, b - 1)
    }
  }
  g.setIndex(faces)
  boundingSphere(g)
  return g
}

/** Lays the ground a row at a time. Everything beyond the middle distance is
 * one mesh; a tile leaves its index while a finer copy stands in for it. The
 * last step returns the update that refines the tiles, one a frame. */
export function* hills(root: T.Group, palette: Palette) {
  type Tile = { mesh: T.Mesh; x: number; z: number; level: number; faces: Uint32Array; fine: T.BufferGeometry[] }
  const tiles: Tile[] = [],
    coarse: T.BufferGeometry[] = []
  let vertices = 0,
    corners = 0
  for (let j = 0; j < count; j++) {
    for (let i = 0; i < count; i++) {
      const x = west + i * size,
        z = north + j * size
      // Two tiles lie entirely in the reservoir beyond the lake.
      if (x + size - z < 1330) continue
      const base = patch(x, z, steps[0])
      const mesh = new T.Mesh(undefined, palette.land)
      mesh.name = 'Bârgău / deal ' + i + '·' + j
      mesh.receiveShadow = true
      mesh.visible = false
      root.add(mesh)
      const faces = Uint32Array.from(base.index!.array, (k) => k + vertices)
      coarse.push(base)
      vertices += base.getAttribute('position').count
      corners += faces.length
      tiles.push({ mesh, x, z, level: 0, faces, fine: [] })
    }
    yield
  }
  const far = new T.BufferGeometry()
  for (const name of ['position', 'normal', 'cover']) {
    const { itemSize } = coarse[0].getAttribute(name)
    const all = new Float32Array(vertices * itemSize)
    let at = 0
    for (const g of coarse) {
      const { array } = g.getAttribute(name)
      all.set(array, at)
      at += array.length
    }
    far.setAttribute(name, new T.BufferAttribute(all, itemSize))
  }
  const index = new T.BufferAttribute(new Uint32Array(corners), 1)
  far.setIndex(index)
  boundingSphere(far)
  const horizon = new T.Mesh(far, palette.land)
  horizon.name = 'Bârgău / dealuri'
  horizon.receiveShadow = true
  root.add(horizon)
  function gather() {
    let at = 0
    for (const { level, faces } of tiles) {
      if (level) continue
      index.array.set(faces, at)
      at += faces.length
    }
    far.setDrawRange(0, at)
    index.needsUpdate = true
  }
  gather()
  return function update(camera: T.PerspectiveCamera, detail: number) {
    const { x, z } = camera.position
    const near = detail === 0 ? 52 : 84,
      middle = detail === 0 ? 170 : 290
    let budget = 1,
      moved = false
    for (const t of tiles) {
      const u = Math.max(0, Math.abs(x - t.x - size / 2) - size / 2),
        v = Math.max(0, Math.abs(z - t.z - size / 2) - size / 2)
      const d = Math.hypot(u, v)
      const wanted = d < near ? 2 : d < middle ? 1 : 0
      if (wanted === t.level) continue
      if (wanted && !t.fine[wanted]) {
        // Underfoot there is no waiting for the next frame.
        if (budget <= 0 && d > 8) continue
        t.fine[wanted] = patch(t.x, t.z, steps[wanted])
        budget--
      }
      moved ||= !wanted !== !t.level
      t.level = wanted
      t.mesh.visible = wanted > 0
      if (wanted) {
        t.mesh.geometry = t.fine[wanted]
        continue
      }
      for (const g of t.fine) g?.dispose()
      t.fine.length = 0
    }
    if (moved) gather()
  }
}
