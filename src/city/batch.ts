import * as T from 'three'
import { blank, type Tile } from './atlas'

export type Vec = [number, number, number]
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
  constructor(private contacts?: Batch) {}

  // Ground contact shadows and the spill of shop lights share one soft decal.
  pool(x: number, z: number, w: number, d: number, tint: Tint = 0x1b1022) {
    if (!this.contacts) return
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      t = z + d / 2
    this.contacts.quad(
      this.point(l, 0.015, t),
      this.point(r, 0.015, t),
      this.point(r, 0.015, b),
      this.point(l, 0.015, b),
      tint,
      [0, 0, 4096, 4096]
    )
  }

  private positions: number[] = []
  private uv: number[] = []
  private color: number[] = []
  private faces: number[] = []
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

  quad(a: Vec, b: Vec, c: Vec, d: Vec, tint: Tint, tile: Tile = blank, shade = 1) {
    const n = this.count
    const [x, y, w, h] = tile
    const u0 = (x + 2.5) / 4096,
      u1 = (x + w - 2.5) / 4096
    const v0 = 1 - (y + h - 2.5) / 4096,
      v1 = 1 - (y + 2.5) / 4096
    const color = pigment(tint)
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v1)
    for (const [px, py, pz] of [a, b, c, d]) {
      this.positions.push(this.x + this.c * px + this.s * pz, py, this.z - this.s * px + this.c * pz)
      this.color.push(color.r * shade, color.g * shade, color.b * shade)
    }
    this.faces.push(n, n + 1, n + 2, n, n + 2, n + 3)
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
    this.quad([l, b, f], [r, b, f], [r, t, f], [l, t, f], tint, blank, 0.8)
    this.quad([r, b, k], [l, b, k], [l, t, k], [r, t, k], tint, blank, 0.53)
    this.quad([l, b, k], [l, b, f], [l, t, f], [l, t, k], tint, blank, 0.73)
    this.quad([r, b, f], [r, b, k], [r, t, k], [r, t, f], tint, blank, 0.48)
    this.quad([l, t, f], [r, t, f], [r, t, k], [l, t, k], tint)
    if (underside) this.quad([l, b, k], [r, b, k], [r, b, f], [l, b, f], tint, blank, 0.26)
  }

  // Crossed ribbons keep cables and lattice bracing visible against the sky.
  strut(a: Vec, b: Vec, radius: number, color: Tint) {
    const [x, y, z] = a,
      [u, v, w] = b
    this.quad([x - radius, y, z], [u - radius, v, w], [u + radius, v, w], [x + radius, y, z], color)
    if (Math.abs(v - y) > Math.abs(u - x)) {
      this.quad([x, y, z - radius], [u, v, w - radius], [u, v, w + radius], [x, y, z + radius], color)
    } else {
      this.quad([x, y - radius, z], [u, v - radius, w], [u, v + radius, w], [x, y + radius, z], color)
    }
  }

  emit(scene: T.Scene, material: T.Material, name: string) {
    const geo = new T.BufferGeometry()
    geo.setIndex(this.faces)
    geo.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.color, 3))
    geo.computeBoundingSphere()
    const mesh = new T.Mesh(geo, material)
    mesh.name = name
    scene.add(mesh)
    return mesh
  }
}
