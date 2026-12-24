import * as T from 'three'
import { vertexNormals, boundingSphere } from '../../../render/mesh-math.ts'
import { coats, type CoatName } from '../coats.ts'
import { parts } from '../parts.ts'
import { inset, offset, wind, type Loop, type V } from './outline.ts'

/** What a badge can be made of, with an optional colour of its own. */
export type Skin = { coat: CoatName; color: number }
export const chrome: Skin = { coat: 'chrome', color: 0xd3d7d8 }
export const silver: Skin = { coat: 'aluminium', color: 0xc9cccd }
export const gilt: Skin = { coat: 'chrome', color: 0xd9b25c }
export const enamel = (color: number): Skin => ({ coat: 'enamel', color })
export const plastic = (color: number): Skin => ({ coat: 'black', color })
export const jet = enamel(0x0c0d0f)

/** Stamped, cast and enamelled layers in millimetres, +z out of the panel. Each
 * method shares vertices only where the surface is meant to look smooth. */
export class Relief {
  private xyz: number[] = []
  private rgb: number[] = []
  private coat: number[] = []
  private idx: number[] = []
  /** Near badges have rounded edges and full curves; street traffic does not. */
  constructor(readonly fine = true) {}
  /** Chords per quarter or per path curve. */
  get n() {
    return this.fine ? 7 : 3
  }
  get triangles() {
    return this.idx.length / 3
  }
  private ink = new T.Color()
  private shift: [number, number, number] = [0, 0, 0]
  /** Draw a piece away from the origin, or turned about its own centre. */
  at(x: number, y: number, draw: () => void) {
    this.turn(x, y, 0, draw)
  }
  turn(x: number, y: number, angle: number, draw: () => void) {
    const before = this.shift
    this.shift = [x, y, angle]
    draw()
    this.shift = before
  }
  vertex(p: V, z: number, skin: Skin) {
    return this.point(p[0], p[1], z, skin)
  }
  facet(a: number, b: number, c: number) {
    this.idx.push(a, b, c)
  }
  private point(x: number, y: number, z: number, skin: Skin, shade = 1) {
    this.ink.setHex(skin.color)
    const [dx, dy, a] = this.shift
    this.xyz.push(dx + x * Math.cos(a) - y * Math.sin(a), dy + x * Math.sin(a) + y * Math.cos(a), z)
    this.rgb.push(this.ink.r * shade, this.ink.g * shade, this.ink.b * shade)
    this.coat.push(coats[skin.coat].finish)
    return this.coat.length - 1
  }
  private ring(p: Loop, z: number, skin: Skin, shade = 1) {
    const start = this.coat.length
    for (const [x, y] of p) this.point(x, y, z, skin, shade)
    return start
  }
  private band(a: number, b: number, n: number, closed = true) {
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n
      this.idx.push(a + i, a + j, b + j, a + i, b + j, b + i)
    }
  }

  /** A flat face at height z. */
  face(p: Loop, z: number, skin: Skin, holes: Loop[] = [], shade = 1) {
    const outer = wind(p),
      inner = holes.map((h) => wind(h, false))
    const start = this.ring(outer, z, skin, shade)
    for (const h of inner) this.ring(h, z, skin, shade)
    const v2 = (q: Loop) => q.map(([x, y]) => new T.Vector2(x, y))
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(v2(outer), inner.map(v2)))
      this.idx.push(start + a, start + b, start + c)
    return this
  }

  /** A slab from z0 to z1 with softened edges. */
  slab(p: Loop, z0: number, z1: number, skin: Skin, edge = 0.35, holes: Loop[] = []) {
    const walls = [wind(p), ...holes.map((h) => wind(h, false))]
    if (!this.fine) edge = Math.min(edge, 0.3)
    for (const wall of walls) {
      const top = offset(wall, edge)
      const a = this.ring(wall, z0, skin, 0.62)
      if (this.fine) {
        const b = this.ring(wall, z1 - edge, skin)
        this.band(a, b, wall.length)
        this.band(b, this.ring(top, z1, skin), wall.length)
      } else this.band(a, this.ring(top, z1, skin), wall.length)
    }
    return this.face(
      inset(walls[0], edge),
      z1,
      skin,
      walls.slice(1).map((h) => offset(h, edge))
    )
  }

  /** A convex cap: enamel under its own surface tension, or a cast boss. The
   * rim lies at z0 and the crown at z1. Star-shaped outlines only. */
  dome(p: Loop, z0: number, z1: number, skin: Skin, rings = this.fine ? 3 : 1, at?: V) {
    const loop = wind(p),
      n = loop.length
    const [cx, cy] = at ?? [loop.reduce((s, q) => s + q[0], 0) / n, loop.reduce((s, q) => s + q[1], 0) / n]
    let last = this.ring(loop, z0, skin)
    for (let i = 1; i < rings; i++) {
      const t = i / rings,
        k = 1 - t
      const next = this.ring(
        loop.map(([x, y]): V => [cx + (x - cx) * k, cy + (y - cy) * k]),
        z0 + (z1 - z0) * (1 - k * k),
        skin
      )
      this.band(last, next, n)
      last = next
    }
    const top = this.point(cx, cy, z1, skin)
    for (let i = 0; i < n; i++) this.idx.push(last + i, last + ((i + 1) % n), top)
    return this
  }

  /** Pillow relief: the outline at z0 swells over `shoulder` millimetres to a
   * slightly raised face at z1. Reads as modelled metal rather than a cut-out. */
  swell(p: Loop, z0: number, z1: number, skin: Skin, shoulder: number) {
    const loop = wind(p)
    const base = this.ring(loop, z0, skin, 0.5)
    const mid = this.fine ? this.ring(inset(loop, shoulder * 0.35), z0 + (z1 - z0) * 0.72, skin, 0.92) : base
    if (this.fine) this.band(base, mid, loop.length)
    const crown = inset(loop, shoulder),
      top = this.ring(crown, z1, skin)
    this.band(mid, top, loop.length)
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(
      crown.map(([x, y]) => new T.Vector2(x, y)),
      []
    ))
      this.idx.push(top + a, top + b, top + c)
    return this
  }

  /** A raised line: ridge, feather, script. The cross section has `sides` facets
   * (1 a flat ribbon, 2 a roof, 3 a flat top, 4 half round). Widths may taper along the line. */
  line(
    p: Loop,
    width: number | ((t: number) => number),
    z0: number,
    height: number,
    skin: Skin,
    { sides = 2, closed = false, crisp = false }: { sides?: number; closed?: boolean; crisp?: boolean } = {}
  ) {
    const n = p.length
    const normal = (i: number): [number, number, number] => {
      const a = p[closed ? (i + n - 1) % n : Math.max(0, i - 1)],
        b = p[i],
        c = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]
      const u = Math.hypot(b[0] - a[0], b[1] - a[1]),
        v = Math.hypot(c[0] - b[0], c[1] - b[1])
      const ux = u ? (b[0] - a[0]) / u : (c[0] - b[0]) / v,
        uy = u ? (b[1] - a[1]) / u : (c[1] - b[1]) / v
      const vx = v ? (c[0] - b[0]) / v : ux,
        vy = v ? (c[1] - b[1]) / v : uy
      const x = -uy - vy,
        y = ux + vx,
        l = Math.max(0.5, (x * x + y * y) / 2)
      return [x / l, y / l, 1]
    }
    const profile = Array.from({ length: sides + 1 }, (_, k): V => {
      if (sides === 1) return [k ? -1 : 1, 1]
      if (sides === 3)
        return [
          [1, 0],
          [0.62, 1],
          [-0.62, 1],
          [-1, 0],
        ][k] as unknown as V
      const a = (Math.PI * k) / sides
      return [Math.cos(a), Math.sin(a)]
    })
    const at = (i: number, k: number) => {
      const [nx, ny] = normal(i),
        w = (typeof width === 'number' ? width : width(n > 1 ? i / (n - 1) : 0)) / 2
      const [s, h] = profile[k]
      return this.point(p[i][0] - nx * w * s, p[i][1] - ny * w * s, z0 + height * h, skin, h ? 1 : 0.6)
    }
    const span = closed ? n : n - 1
    if (crisp || sides === 3)
      for (let k = 0; k < sides; k++) {
        const start = this.coat.length
        for (let i = 0; i < n; i++) (at(i, k), at(i, k + 1))
        for (let i = 0; i < span; i++) {
          const a = start + 2 * i,
            b = start + 2 * ((i + 1) % n)
          this.idx.push(a, b, b + 1, a, b + 1, a + 1)
        }
      }
    else {
      const start = this.coat.length
      for (let i = 0; i < n; i++) for (let k = 0; k <= sides; k++) at(i, k)
      for (let i = 0; i < span; i++)
        for (let k = 0; k < sides; k++) {
          const a = start + i * (sides + 1) + k,
            b = start + ((i + 1) % n) * (sides + 1) + k
          this.idx.push(a, b, b + 1, a, b + 1, a + 1)
        }
    }
    if (!closed && sides > 1)
      for (const i of [0, n - 1]) {
        const start = this.coat.length
        for (let k = 0; k <= sides; k++) at(i, k)
        for (let k = 2; k <= sides; k++)
          if (i) this.idx.push(start, start + k - 1, start + k)
          else this.idx.push(start, start + k, start + k - 1)
      }
    return this
  }

  /** Metres, centred as drawn, with the attributes of a body mesh. */
  build(scale = 1) {
    const g = new T.BufferGeometry()
    const xyz = new Float32Array(this.xyz.length)
    for (let i = 0; i < xyz.length; i++) xyz[i] = this.xyz[i] * 0.001 * scale
    g.setAttribute('position', new T.BufferAttribute(xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    g.setAttribute('finish', new T.Float32BufferAttribute(this.coat, 1))
    g.setAttribute('part', new T.BufferAttribute(new Float32Array(this.coat.length).fill(parts.badge), 1))
    g.setIndex(this.idx)
    vertexNormals(g)
    boundingSphere(g)
    return g
  }
}
