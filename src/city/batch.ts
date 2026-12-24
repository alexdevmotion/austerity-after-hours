import * as T from 'three'
import { boundingSphere, vertexNormals } from '../render/mesh-math.ts'
import { blank, type Tile } from './atlas.ts'
import type { Box, PropKind, Scenery } from '../world.ts'

type Motion = 'move' | 'hide' | 'wire'
export type PropSpan = { id: string; start: number; count: number; motion: Motion; supports?: string[] }
// No per-vertex id, extra draw call or copy of the intact city. The renderer
// only backs up positions for spans which have actually been struck.
export const propSpans = new WeakMap<T.Mesh, PropSpan[]>()
export let propVersion = 0

/** Attach geometry emitted independently of a street batch (e.g. the projector). */
export function tagProp(node: T.Object3D, id: string, motion: Motion = 'move') {
  node.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return
    propSpans.set(mesh, [{ id, start: 0, count: mesh.geometry.getAttribute('position').count, motion }])
    propVersion++
  })
}

export const surface = {
  render: 0,
  brick: 1,
  metal: 2,
  light: 3,
  ash: 4,
  canvas: 5,
  fabric: 6,
  beacon: 8,
  wood: 9,
  boarding: 10,
  vertical: 11,
  frost: 12,
  shingle: 13,
  conifer: 14,
  wallpaper: 16,
  textile: 17,
  cable: 18,
  // Painted like the rest of the street by day, lit from dusk.
  shopfront: 19,
  neon: 20,
  floodlit: 21,
  // The upper floors of the inner city, on the tiles of `facade`.
  front: 22,
  // Photographed walls. Untagged paint is still told apart by its colour.
  panel: 23,
  stucco: 24,
  marble: 25,
  terrazzo: 26,
  glazed: 27,
  enamel: 28,
  concrete: 29,
  aggregate: 30,
} as const

// A box shows the blank tile from edge to edge, any other plain face only its
// centre. The shader wears the edges of the former.
const edged: Tile = [...blank]

export type Vec = [number, number, number]
const samePoint = (a: Vec, b: Vec) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2]
export type Tint = number | T.Color
const colors = new Map<number, T.Color>()

export function pigment(tint: Tint) {
  if (typeof tint !== 'number') return tint
  let value = colors.get(tint)
  if (!value) {
    value = new T.Color(tint)
    colors.set(tint, value)
  }
  return value
}

// Coordinates below are local to a façade. Z points out, X runs along its shopfront.
// Each spatial batch shares one atlas and emits one indexed draw.
export class Batch {
  private spans: PropSpan[] = []
  private current?: {
    prop: Scenery
    start: number
    decals: { batch: Batch; start: number }[]
    motion: Motion
    supports?: string[]
  }
  /** On a batch of contact shadows: takes the light pools, which are added to the ground. */
  spill?: Batch
  constructor(
    private contacts?: Batch,
    private obstacles?: Box[],
    private overhangs?: T.Box3[]
  ) {}

  /** Group draws and any number of fixtures, even in different frames.
   * Explicit ids allow a separate neon, wire or detail batch to move with it. */
  beginProp(
    kind: PropKind,
    id = 'street:' + this.obstacles?.length,
    motion: Motion = 'move',
    supports?: string[]
  ) {
    if (this.current) throw new Error('Already drawing ' + this.current.prop.id)
    const decals = [this.contacts, this.contacts?.spill].flatMap((batch) =>
      batch ? [{ batch, start: batch.count }] : []
    )
    this.current = { prop: { id, kind }, start: this.count, decals, motion, supports }
    return id
  }
  suspend(lamps: number[]) {
    const [first, ...others] = lamps.map((i) => 'lamp:' + i)
    this.beginProp('pole', first, 'wire', others)
  }
  endProp() {
    if (!this.current) throw new Error('Missing prop start')
    const {
      prop: { id },
      start,
      decals,
      motion,
      supports,
    } = this.current
    if (this.count > start) this.spans.push({ id, start, count: this.count - start, motion, supports })
    for (const { batch, start } of decals)
      if (batch.count > start)
        batch.spans.push({ id, start, count: batch.count - start, motion: 'hide', supports })
    this.current = undefined
  }

  // Attach collision geometry in the same frame and units as the visible prop.
  solid(x: number, z: number, w: number, d: number, height: number, kind = 'concrete', lift = 0) {
    if (!this.obstacles) return
    const [px, , pz] = this.point(x, 0, z)
    const b: Box = { x: px, z: pz, w, d, height, kind }
    if (lift) b.lift = lift
    if (this.current) b.prop = this.current.prop
    if (Math.abs(this.c) < 1e-6) [b.w, b.d] = [d, w]
    else if (Math.abs(this.s) > 1e-6) b.yaw = Math.atan2(this.s, this.c)
    this.obstacles.push(b)
  }

  // An overhang clips a camera sweep but leaves the pavement below it open.
  overhang(x: number, y: number, z: number, w: number, h: number, d: number) {
    if (!this.overhangs) return
    const c = Math.abs(this.c),
      s = Math.abs(this.s)
    const center = new T.Vector3(...this.point(x, y, z))
    const size = new T.Vector3(w * c + d * s, h, w * s + d * c)
    this.overhangs.push(new T.Box3().setFromCenterAndSize(center, size))
  }

  // Ground contact shadows and the spill of shop lights share one soft decal.
  pool(x: number, z: number, w: number, d: number, tint: Tint = 0x1b1022) {
    if (!this.contacts) return
    const { r: red, g: green, b: blue } = pigment(tint)
    const decal = (Math.max(red, green, blue) > 0.05 && this.contacts.spill) || this.contacts
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      t = z + d / 2
    decal.quad(
      this.point(l, this.altitude + 0.015, t),
      this.point(r, this.altitude + 0.015, t),
      this.point(r, this.altitude + 0.015, b),
      this.point(l, this.altitude + 0.015, b),
      tint,
      [0, 0, 4096, 4096]
    )
  }

  private positions: number[] = []
  private uv: number[] = []
  private color: number[] = []
  private finish: number[] = []
  surface: number = surface.render
  private faces: number[] = []
  // World height affects drawing only. Solids and camera boxes are relative to the ground.
  altitude = 0
  private x = 0
  private z = 0
  private c = 1
  private s = 0

  frame(x = 0, z = 0, yaw = 0) {
    this.x = x
    this.z = z
    this.c = Math.cos(yaw)
    this.s = Math.sin(yaw)
    return this
  }

  point(x: number, y: number, z: number): Vec {
    return [this.x + this.c * x + this.s * z, y, this.z - this.s * x + this.c * z]
  }

  get count() {
    return this.positions.length / 3
  }

  /** Moves every vertex laid so far, in world metres. */
  reshape(move: (p: Vec) => Vec) {
    const { positions: a } = this
    for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1], a[i + 2]] = move([a[i], a[i + 1], a[i + 2]])
  }

  quad(a: Vec, b: Vec, c: Vec, d: Vec, tint: Tint, tile: Tile = blank, shade = 1) {
    const n = this.count
    const [x, y, w, h] = tile
    const inset = tile === blank ? 15.5 : 2.5
    const u0 = (x + inset) / 4096,
      u1 = (x + w - inset) / 4096
    const v0 = 1 - (y + h - inset) / 4096,
      v1 = 1 - (y + inset) / 4096
    const color = pigment(tint)
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v1)
    for (const [px, py, pz] of [a, b, c, d]) {
      this.positions.push(
        this.x + this.c * px + this.s * pz,
        this.altitude + py,
        this.z - this.s * px + this.c * pz
      )
    }
    // Keep a single colour per quad until the final vertex buffer.
    this.color.push(color.r * shade, color.g * shade, color.b * shade)
    const loose =
      this.surface === surface.fabric || this.surface === surface.conifer ? this.surface + 1 : this.surface
    this.finish.push(loose, loose, this.surface, this.surface)
    // Triangular panels can end in two equivalent points from separate calls.
    // Keep four attributes for material animation, skip the collapsed face.
    if (!samePoint(a, c)) {
      if (!samePoint(a, b) && !samePoint(b, c)) this.faces.push(n, n + 1, n + 2)
      if (!samePoint(c, d) && !samePoint(d, a)) this.faces.push(n, n + 2, n + 3)
    }
  }

  panel(x: number, y: number, z: number, w: number, h: number, tile = blank, tint: Tint = 0xffffff) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2
    this.quad([l, b, z], [r, b, z], [r, t, z], [l, t, z], tint, tile)
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, tint: Tint, underside = false) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2,
      f = z + d / 2,
      k = z - d / 2
    this.quad([l, b, f], [r, b, f], [r, t, f], [l, t, f], tint, edged, 0.8)
    this.quad([r, b, k], [l, b, k], [l, t, k], [r, t, k], tint, edged, 0.53)
    this.quad([l, b, k], [l, b, f], [l, t, f], [l, t, k], tint, edged, 0.73)
    this.quad([r, b, f], [r, b, k], [r, t, k], [r, t, f], tint, edged, 0.48)
    this.quad([l, t, f], [r, t, f], [r, t, k], [l, t, k], tint, edged)
    if (underside) this.quad([l, b, k], [r, b, k], [r, b, f], [l, b, f], tint, edged, 0.26)
  }

  // Crossed ribbons keep cables and lattice bracing visible against the sky.
  strut(a: Vec, b: Vec, radius: number, color: Tint) {
    const [x, y, z] = a,
      [u, v, w] = b
    // Omit the longest axis. Offsetting a horizontal cable along its own
    // length produces zero-area triangles and invalid normals in the bloom pass.
    const dx = Math.abs(u - x),
      dy = Math.abs(v - y),
      dz = Math.abs(w - z)
    if (!(dx || dy || dz)) return
    const skipX = dx >= dy && dx >= dz
    const skipY = !skipX && dy >= dz
    if (!skipX) this.quad([x - radius, y, z], [u - radius, v, w], [u + radius, v, w], [x + radius, y, z], color)
    if (skipX || skipY)
      this.quad([x, y, z - radius], [u, v, w - radius], [u, v, w + radius], [x, y, z + radius], color)
    if (!skipY) this.quad([x, y - radius, z], [u, v - radius, w], [u, v + radius, w], [x, y + radius, z], color)
  }

  emit(scene: T.Object3D, material: T.Material, name: string) {
    if (this.current) throw new Error('Unclosed prop ' + this.current.prop.id)
    const geo = new T.BufferGeometry()
    geo.setIndex(this.faces)
    geo.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    // Atlas UVs need sub-texel precision even at 4K. Colours can exceed 1 on illuminated panels.
    const uv = new Uint16Array(this.uv.length)
    for (let i = 0; i < uv.length; i++) uv[i] = Math.round(this.uv[i] * 65535)
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
    const tint = new T.Float16BufferAttribute(this.color.length * 4, 3)
    for (let i = 0; i < this.color.length; i += 3) {
      const r = T.DataUtils.toHalfFloat(this.color[i])
      const g = T.DataUtils.toHalfFloat(this.color[i + 1])
      const b = T.DataUtils.toHalfFloat(this.color[i + 2])
      for (let j = 4 * i; j < 4 * i + 12; j += 3) {
        tint.array[j] = r
        tint.array[j + 1] = g
        tint.array[j + 2] = b
      }
    }
    geo.setAttribute('color', tint)
    const lit = material instanceof T.MeshLambertMaterial || material instanceof T.MeshStandardMaterial
    if (lit) {
      geo.setAttribute('finish', new T.Uint8BufferAttribute(this.finish, 1))
      vertexNormals(geo)
      const source = geo.getAttribute('normal').array
      const normals = new Int16Array(source.length)
      for (let i = 0; i < source.length; i++) normals[i] = Math.round(source[i] * 32767)
      geo.setAttribute('normal', new T.BufferAttribute(normals, 3, true))
    }
    boundingSphere(geo)
    const mesh = new T.Mesh(geo, material)
    if (this.spans.length) {
      propSpans.set(mesh, this.spans)
      propVersion++
    }
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = lit
    scene.add(mesh)
    return mesh
  }
}
