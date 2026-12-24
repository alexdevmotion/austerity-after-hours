import * as T from 'three'
import { passAt, passLength, passRoad, terraces, type Knot } from '../../../carpati/terrain.ts'
import { smooth } from '../../../carpati/terrain/shore.ts'
import { Batch, type Vec } from '../../../city/batch.ts'
import type { Palette } from './paint.ts'
import type { Edge } from './safety.ts'

export function beside(k: Knot, r = 0, h = 0): Vec {
  return [k.x + r * Math.cos(k.yaw), k.y + h, k.z - r * Math.sin(k.yaw)]
}
export function linePoint(s: number, right: number, h = 0): Vec {
  return beside(passAt(s), right, h)
}
export function beam(g: Batch, a: Knot, b: Knot, r: number, h: number, w: number, d: number, tint: number) {
  const low = h - 0.5 * d,
    high = h + 0.5 * d,
    l = r - w * 0.5,
    t = r + w * 0.5
  const a0 = beside(a, l, low),
    a1 = beside(a, l, high),
    a2 = beside(a, t, high),
    a3 = beside(a, t, low)
  const b0 = beside(b, l, low),
    b1 = beside(b, l, high),
    b2 = beside(b, t, high),
    b3 = beside(b, t, low)
  g.quad(a0, b0, b1, a1, tint, undefined, 0.79)
  g.quad(a1, a2, b2, b1, tint)
  g.quad(a2, b2, b3, a3, tint, undefined, 0.69)
}

export type Detail = { mesh: T.Mesh; distance: number }
function roll(root: T.Group, palette: Palette, a: number, b: number) {
  const rows = [passAt(a), ...passRoad.filter((p) => p.s > a + 0.0001 && p.s < b - 0.0001), passAt(b)]
  const xyz: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (let i = 0; i < rows.length; i++) {
    const p = rows[i],
      reach = Math.min(p.s, passLength - p.s)
    const causeway = 1 - smooth(213, 234, reach),
      flat = 8.92 + 2.08 * causeway
    const road = 0.031 + causeway * 0.018
    // The approach sits on opaque water at y=0. End the slab at the
    // waterline so the city mirror cannot see a submerged row of piers.
    const lip = road - 0.061 + causeway * 0.047,
      base = -1.7 + causeway * 1.684
    const cross = [
      [-flat, base],
      [-flat, lip],
      [-5.8, road],
      [0, road],
      [5.8, road],
      [flat, lip],
      [flat, base],
    ]
    for (let j = 0; j < cross.length; j++) {
      const [w, h] = cross[j]
      const k = xyz.length / 3,
        m = cross.length
      xyz.push(...beside(p, w, h))
      uv.push(w, p.s)
      if (i && j) index.push(k - m - 1, k - m, k, k - m - 1, k, k - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  const o = new T.Mesh(geo, palette.road)
  o.name = 'DN 7C / ' + Math.round(a) + ' m'
  o.receiveShadow = true
  root.add(o)
}
function guard(g: Batch, fine: Batch, { a, b, r, type }: Edge) {
  const s = Math.sign(r),
    deck = type === 'deck' || type === 'dam'
  const n = deck ? Math.ceil((b - a) / 4) : 2
  for (let j = 0; j < n; j++) {
    const u = a + ((b - a) * j) / n,
      v = a + ((b - a) * (j + 1)) / n
    const p = passAt(u),
      q = passAt(v)
    if (type === 'rail') {
      beam(g, p, q, r, 0.69, 0.14, 0.273, 0x84919a)
      beam(fine, p, q, r - 0.07 * s, 0.682, 0.052, 0.045, 0x5c6366)
      beam(fine, p, q, r - 0.07 * s, 0.802, 0.041, 0.045, 0xb8c3c0)
      const [x, y, z] = beside(p, r + 0.044 * s)
      g.box(x, y + 0.418, z, 0.124, 0.895, 0.131, 0x655e54)
      fine.box(x, y + 0.87, z, 0.147, 0.079, 0.161, s > 0 ? 0xc0452f : 0xd9d3be)
    } else if (type === 'concrete') {
      const e = Math.floor((u + 0.3) * 0.295) % 2
      beam(g, p, q, r, 0.367, 0.481, 0.836, e ? 0x989893 : 0xaca89e)
      beam(g, p, q, r, 0.832, 0.51, 0.096, 0xcdc6b6)
      const strip = passAt(u + 0.84)
      beam(fine, p, strip, r - s * 0.235, 0.467, 0.039, 0.427, e ? 0x282f30 : 0xf0ecda)
      beam(fine, p, strip, r, 0.826, 0.511, 0.112, e ? 0x333739 : 0xe6e1d0)
      const [x, y, z] = beside(p, r)
      fine.box(x, y + 0.97, z, 0.16, 0.29, 0.12, 0x363c3d)
      fine.box(x, y + 1.04, z, 0.17, 0.1, 0.132, s > 0 ? 0xdd4c2b : 0xf6e6bb)
    } else {
      beam(g, p, q, r, type === 'deck' ? 0.19 : 0.133, 0.57, 0.337, 0x9d9990)
      beam(g, p, q, r, 1.147, 0.106, 0.091, type === 'dam' ? 0x394d59 : 0xb95d47)
      beam(g, p, q, r, 0.746, 0.055, 0.054, type === 'dam' ? 0x546a76 : 0x94a2a3)
      const [x, y, z] = beside(p, r)
      g.box(x, y + 0.691, z, 0.119, 0.943, 0.12, 0x586365)
      for (let k = 1; k <= 8; k++) {
        const s0 = u + (k * (v - u)) / 9,
          m = passAt(s0)
        const t = beside(m, r)
        fine.box(t[0], t[1] + 0.697, t[2], 0.032, 0.864, 0.033, 0x79878c)
      }
    }
  }
}
function forecourts(root: T.Group, paint: Palette) {
  for (const [name, t] of Object.entries(terraces)) {
    const g = new Batch()
    g.frame(t.x, t.z, t.yaw)
    const w = t.w * 0.5 + 1.6,
      h = t.y + 0.01
    g.quad([-w, h, 5.97], [w, h, 5.97], [w, h, -t.d - 1.55], [-w, h, -t.d - 1.55], 0x93908a)
    for (let x = -w; x < w; x += 5) {
      const u = Math.min(x + 5, w)
      g.box((x + u) * 0.5, h + 0.002, -t.d - 1.37, u - x, 0.098, 0.28, 0xbbb2a4)
    }
    const slab = g.emit(root, paint.paving, 'DN 7C / parcare / ' + name)
    slab.castShadow = false
    // Metres across the parking bays and in from the road. Only the apron
    // needs this frame. Mark the remaining vertices as unpainted kerbs.
    const metres = new Float32Array(slab.geometry.getAttribute('position').count * 2)
    metres.fill(-200)
    metres.set([-w, -5.97, w, -5.97, w, t.d + 1.55, -w, t.d + 1.55])
    slab.geometry.setAttribute('uv', new T.BufferAttribute(metres, 2))
  }
}
/** Lays the road in strips of 245 metres. */
export function* roadWorks(root: T.Group, palette: Palette, edges: Edge[], details: Detail[]) {
  forecourts(root, palette)
  yield
  for (let a = 6.5; a < passLength - 6.5; a += 245) {
    const b = Math.min(a + 245, passLength - 6.5)
    roll(root, palette, a, b)
    const main = new Batch(),
      fine = new Batch()
    for (const e of edges) if (e.a >= a && e.a < b) guard(main, fine, e)
    if (main.count) {
      const group = main.emit(root, palette.stone, 'DN 7C / parapeți')
      details.push({ mesh: group, distance: 840 })
    }
    if (fine.count) {
      const o = fine.emit(root, palette.stone, 'DN 7C / catadioptri')
      o.castShadow = false
      details.push({ mesh: o, distance: 145 })
    }
    yield
  }
}
