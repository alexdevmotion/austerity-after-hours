import * as T from 'three'
import { boundingSphere, vertexNormals } from '../../render/mesh-math.ts'
import { Forms, type P } from '../forms.ts'

export const black = 0x141618,
  rubber = 0x202126,
  chrome = 0x99a3a2,
  iron = 0x404547,
  glass = 0x233640,
  yellow = 0xe9af37,
  violet = 0x604867,
  ivory = 0xeee0bf,
  red = 0xc01810,
  amber = 0xe87316
export const paint = 0.28,
  trim = 0.56,
  windowFinish = 0.81,
  taillight = 2,
  headlight = 3
/** Negative values distinguish parked proxies from articulated cabin fittings. */
export const parked = (finish: number) => -0.5 - 0.25 * finish
export const tau = Math.PI * 2
export { clamp, mix, smooth } from './profiles.ts'
export type Surface = (u: number, v: number) => P

/** Shared vertices keep highlights continuous along stamped panels. Brackets, hardware
 * and small fittings use the same material and are baked into the same draw. */
export class Coach extends Forms {
  constructor(readonly detailed = true) {
    super()
  }
  private positions: number[] = []
  private colors: number[] = []
  private coats: number[] = []
  private indices: number[] = []
  private commuter?: { start: number; count: number }
  grid(c: number, nu: number, nv: number, fn: Surface, finish = paint, shade?: (u: number, v: number) => number) {
    const color = new T.Color(c)
    const stride = nu + 1
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          brightness = shade?.(u, v) ?? 1
        const k = this.coats.length
        this.positions.push(...fn(u, v))
        this.coats.push(finish)
        this.colors.push(color.r * brightness, color.g * brightness, color.b * brightness)
        if (i && j) this.indices.push(k - stride - 1, k - stride, k, k, k - 1, k - stride - 1)
      }
  }
  /** Fit an existing interior into a different cabin, keeping it in the body draw. */
  include(
    source: Coach | T.BufferGeometry,
    pose: (x: number, y: number, z: number) => P = (x, y, z) => [x, y, z],
    proxy?: 'dashboard' | 'commuter'
  ) {
    const mesh = source instanceof Coach ? source.finalize() : source
    const { position, color, finish } = mesh.attributes
    const base = this.coats.length
    for (let i = 0; i < position.count; i++) {
      this.positions.push(...pose(position.getX(i), position.getY(i), position.getZ(i)))
      this.coats.push(proxy === 'dashboard' ? parked(finish.getX(i)) : finish.getX(i))
      this.colors.push(color.getX(i), color.getY(i), color.getZ(i))
    }
    const idx = mesh.index!.array
    if (proxy === 'commuter') this.commuter = { start: this.indices.length, count: idx.length }
    for (let i = 0; i < idx.length; i++) this.indices.push(base + idx[i])
  }

  /** Elastic rounded shoulders on lamps, bumpers and body caps. */
  bezel(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    depth: number,
    r: number,
    finish = trim,
    n = 4
  ) {
    if (!this.detailed) n = Math.min(1, n)
    r = Math.min(w * 0.49, h * 0.49, r)
    const taper = Math.min(Math.abs(depth) * 0.37, r * 0.76)
    const segments = 4 * (n + 1)
    this.grid(
      c,
      segments,
      4,
      (u, v) => {
        const step = Math.round(u * segments) % segments
        const quadrant = Math.floor(step / (n + 1))
        const a = (quadrant + (step % (n + 1)) / n) * Math.PI * 0.5
        const scale = [0, 1, 1, 1, 0][v * 4]
        const radius = v === 0.75 ? r - taper : r
        const sx = quadrant === 0 || quadrant === 3 ? 1 : -1,
          sy = quadrant < 2 ? 1 : -1
        return [
          x + scale * (sx * (w * 0.5 - r) + radius * Math.cos(a)),
          y + scale * (sy * (h * 0.5 - r) + radius * Math.sin(a)),
          z + (v === 0 || v === 0.25 ? 0 : v === 0.5 ? depth - Math.sign(depth) * taper : depth),
        ]
      },
      finish,
      (_u, v) => (v === 0.25 ? 0.53 : 1)
    )
  }

  finalize() {
    const source = this.geometry()
    let g = source
    if (this.coats.length) {
      g = new T.BufferGeometry()
      const attrs = [
        ['position', this.positions, 3],
        ['color', this.colors, 3],
        ['finish', this.coats, 1],
      ] as const
      const offset = source.getAttribute('position').count
      for (const [name, extra, size] of attrs) {
        const src = source.getAttribute(name).array
        const data = new Float32Array(src.length + extra.length)
        data.set(src)
        data.set(extra, src.length)
        g.setAttribute(name, new T.BufferAttribute(data, size))
      }
      const elements = Array.from(source.index!.array)
      for (const i of this.indices) elements.push(i + offset)
      g.setIndex(elements)
      vertexNormals(g)
    }
    if (this.commuter)
      g.userData.commuter = { start: source.index!.count + this.commuter.start, count: this.commuter.count }
    const p = g.getAttribute('position')
    g.setAttribute('strike', new T.BufferAttribute(new Float32Array(p.count), 1))
    boundingSphere(g)
    return g
  }
}

/** A close roadside driver replaces the baked occupant and block seats. Only
 * the shorter triangle list is private. All vertex data stays with traffic. */
export function vacantShell(source: T.BufferGeometry) {
  const { start, count } = source.userData.commuter
  const original = source.index!.array
  const indices = original.slice(0, original.length - count)
  indices.set(original.subarray(start + count), start)
  const shell = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(source.attributes)) shell.setAttribute(name, attribute)
  shell.setIndex(new T.BufferAttribute(indices, 1))
  shell.boundingSphere = source.boundingSphere
  return shell
}

/** Linear sweep along an arbitrary polyline, with a circular cross section. */
export function tube(f: Coach, c: number, points: P[], radius: number, finish = trim, sides = 6) {
  const ring: Array<[T.Vector3, T.Vector3]> = []
  let up = new T.Vector3(0, 1, 0)
  for (let i = 0; i < points.length; i++) {
    const tangent = new T.Vector3()
      .fromArray(points[Math.min(i + 1, points.length - 1)])
      .sub(new T.Vector3().fromArray(points[Math.max(0, i - 1)]))
      .normalize()
    if (Math.abs(up.dot(tangent)) > 0.97) up.set(1, 0, 0)
    const right = new T.Vector3().crossVectors(up, tangent).normalize()
    up = new T.Vector3().crossVectors(tangent, right).normalize()
    ring.push([right, up])
  }
  f.grid(
    c,
    sides,
    points.length - 1,
    (u, v) => {
      const i = Math.round(v * (points.length - 1)),
        [r, t] = ring[i]
      const x = Math.cos(u * tau) * radius,
        y = Math.sin(u * tau) * radius
      const p = points[i]
      return [p[0] + r.x * x + t.x * y, p[1] + r.y * x + t.y * y, p[2] + r.z * x + t.z * y]
    },
    finish
  )
}
