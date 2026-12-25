import * as T from 'three'
import { Mason, type Sheet, type V } from '../../legends/dracula/mason.ts'
import { roomAt, type RoomId, type Zone } from '../../../litoral/epava/plan.ts'
import { skyAt } from './light.ts'

export type { V }
export type Flat = readonly [number, number]
const { hypot, max, min, abs, ceil, sin, cos, PI, round } = Math
/** Small bright things share one material, and carry how they shine. */
const shines: Record<string, number> = { plain: 0, enamel: 0.33, brass: 0.66, glass: 1 }
/** Rails and wires tell the shader their radius through the length of the
 * normal, so it can keep them a pixel wide from afar. */
export const thin = { most: 0.06, length: 0.55, scale: 0.25 } as const
export const rgb = (hex: number): V => {
  // Vertex colours are linear, and the palette is written in sRGB.
  const c = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return [c(((hex >> 16) & 255) / 255), c(((hex >> 8) & 255) / 255), c((hex & 255) / 255)]
}
/** Repeatable 0 to 1 from any three numbers. */
export function chance(a: number, b = 0, c = 0) {
  const s = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
  return s - Math.floor(s)
}

/** Steel and joinery of one part of the ship. On top of the mason's sheets
 * every vertex keeps how much paint is left, the daylight that reaches it,
 * whether it is riveted plating and how much the water plays on it. */
export class Yard extends Mason {
  private readonly skins = new Map<Sheet, number[]>()
  private shine = 0
  /** Paint left: 1 is as delivered, 0 is bare rust. */
  cover = 0.5
  /** 1 on shell plating with laps, rivets and frames showing through. */
  laps = 0
  /** Set while drawing a wall that two rooms share. */
  room?: RoomId
  /** Fixed daylight, for things that hang between rooms. */
  sky?: number
  play = 0
  /** Radius of the thin bar being drawn. */
  private bar = 0

  protected override put(
    s: Sheet,
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    u: number,
    v: number
  ) {
    const i = super.put(s, x, y, z, nx, ny, nz, u, v)
    let skin = this.skins.get(s)
    if (!skin) this.skins.set(s, (skin = []))
    const j = i * 3
    const sky = this.sky ?? skyAt(s.p[j], s.p[j + 1], s.p[j + 2], s.n[j], s.n[j + 1], s.n[j + 2], this.room)
    skin.push(this.cover, sky, this.laps, this.play, this.shine, this.bar)
    return i
  }
  private finish(mat: string) {
    const shine = shines[mat]
    this.shine = shine ?? 0
    return shine === undefined ? mat : 'plain'
  }
  /** Quads that the shape of the hull pinched into triangles still need
   * three corners that span them. */
  override face(mat: string, pts: readonly V[], uv?: readonly Flat[]) {
    const name = this.finish(mat)
    if (pts.length === 4 && length(pts[1], pts[2]) < 1e-4) {
      const turn = <E>(l: readonly E[]) => [l[3], l[0], l[1]]
      return super.face(name, turn(pts), uv && turn(uv))
    }
    if (pts.length === 4 && length(pts[0], pts[1]) < 1e-4) return super.face(name, pts.slice(1), uv?.slice(1))
    super.face(name, pts, uv)
  }
  override sheetOf(mat: string, nu: number, nv: number, at: (u: number, v: number) => { p: V; n: V; t: Flat }) {
    super.sheetOf(this.finish(mat), nu, nv, at)
  }
  paint(hex: number, cover: number, draw: () => void) {
    const { hue, cover: old } = this
    this.hue = rgb(hex)
    this.cover = cover
    draw()
    this.hue = hue
    this.cover = old
  }
  /** A round bar or pipe between two points. */
  pipe(mat: string, a: V, b: V, r: number, sides = 6) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const len = d.length()
    if (len < 1e-4) return
    d.divideScalar(len)
    const up = abs(d.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)
    const p = new T.Vector3().crossVectors(d, up).normalize(),
      q = new T.Vector3().crossVectors(p, d)
    this.bar = r < thin.most ? r : 0
    this.sheetOf(mat, sides, 1, (u, v) => {
      const t = u * PI * 2,
        c = cos(t),
        s = sin(t)
      const n: V = [p.x * c + q.x * s, p.y * c + q.y * s, p.z * c + q.z * s]
      const e = v ? b : a
      return { p: [e[0] + n[0] * r, e[1] + n[1] * r, e[2] + n[2] * r], n, t: [u * PI * 2 * r, v * len] }
    })
    this.bar = 0
  }
  /** A pipe through several points. */
  run(mat: string, pts: readonly V[], r: number, sides = 6) {
    for (let i = 1; i < pts.length; i++) this.pipe(mat, pts[i - 1], pts[i], r, sides)
  }
  /** A hanging wire between two points. */
  wire(mat: string, a: V, b: V, r: number, sag = 0.4, n = 6) {
    const at = (t: number): V => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ]
    for (let i = 0; i < n; i++) this.pipe(mat, at(i / n), at((i + 1) / n), r, 4)
  }
  /** Turned work lying along any axis. */
  lathe(mat: string, at: V, axis: V, profile: readonly Flat[], sides = 12, smooth = false) {
    const d = new T.Vector3(...axis).normalize()
    const m = new T.Matrix4()
      .makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d))
      .setPosition(...at)
    this.within(m, () => this.turn(mat, 0, 0, 0, profile, sides, smooth))
  }
  /** A ring of round section lying in the plane across `axis`. */
  hoop(mat: string, at: V, axis: V, r: number, thick: number, sides = 20, tube = 6) {
    const d = new T.Vector3(...axis).normalize()
    const m = new T.Matrix4()
      .makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d))
      .setPosition(...at)
    this.within(m, () =>
      this.sheetOf(mat, sides, tube, (u, v) => {
        const a = -u * PI * 2,
          b = v * PI * 2
        const n: V = [cos(a) * cos(b), sin(b), sin(a) * cos(b)]
        return {
          p: [cos(a) * r + n[0] * thick, n[1] * thick, sin(a) * r + n[2] * thick],
          n,
          t: [u * PI * 2 * r, v * PI * 2 * thick],
        }
      })
    )
  }
  /** Both faces of a thin rectangle. */
  card(mat: string, a: V, b: V, c: V, d: V, uv: readonly Flat[] = square) {
    this.face(mat, [a, b, c, d], uv)
    this.face(mat, [d, c, b, a], [uv[3], uv[2], uv[1], uv[0]])
  }
  get empty() {
    return !this.sheets.size
  }
  count() {
    return this.triangles
  }
  /** One buffer per material, packed: 28 bytes a vertex. */
  bake() {
    const out = new Map<string, T.BufferGeometry>()
    for (const [name, s] of this.sheets) {
      if (!s.i.length) continue
      const skin = this.skins.get(s)!
      const n = s.p.length / 3
      const colour = new Uint8Array(n * 4),
        coat = new Uint8Array(n * 4),
        normal = new Int8Array(n * 4)
      const byte = (v: number) => max(0, min(255, round(v * 255)))
      for (let i = 0; i < n; i++) {
        const bar = skin[i * 6 + 5]
        const long = bar ? thin.length + bar / thin.scale : 1
        for (let j = 0; j < 3; j++) {
          colour[i * 4 + j] = byte(Math.sqrt(s.c[i * 3 + j]))
          normal[i * 4 + j] = round(s.n[i * 3 + j] * 127 * long)
        }
        if (hypot(s.n[i * 3], s.n[i * 3 + 1], s.n[i * 3 + 2]) < 0.5) normal[i * 4 + 1] = 127
        colour[i * 4 + 3] = byte(skin[i * 6 + 4])
        for (let j = 0; j < 4; j++) coat[i * 4 + j] = byte(skin[i * 6 + j])
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(s.p, 3))
      g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
      g.setAttribute('uv', new T.Float32BufferAttribute(s.t, 2))
      g.setAttribute('tone', new T.BufferAttribute(colour, 4, true))
      g.setAttribute('skin', new T.BufferAttribute(coat, 4, true))
      g.setIndex(s.i)
      g.computeBoundingSphere()
      g.computeBoundingBox()
      out.set(name, g)
    }
    this.sheets.clear()
    this.skins.clear()
    return out
  }
}
export const square: readonly Flat[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]

/** The whole ship, one yard per zone. Flat work is cut into cells and each
 * cell goes to the room it faces, so a deck is ceiling, floor and weather
 * deck without anybody listing which. */
export class Ship {
  readonly zones = new Map<Zone, Yard>()
  part(zone: Zone) {
    let y = this.zones.get(zone)
    if (!y) this.zones.set(zone, (y = new Yard()))
    return y
  }
  /** Yard and room seen by a surface at this point with this normal. */
  facing(x: number, y: number, z: number, nx: number, ny: number, nz: number) {
    const room = roomAt(x + nx * 0.35, y + ny * 0.35, z + nz * 0.35)
    return { yard: this.part(room?.zone ?? 'deck'), room }
  }
}
/** Sorted cut lines from `a` to `b`, no further apart than `cell`. */
export function cuts(a: number, b: number, cell: number, marks: readonly number[] = []) {
  const at = [a, b, ...marks.filter((m) => m > a + 0.01 && m < b - 0.01)].sort((p, q) => p - q)
  const out = [at[0]]
  for (let i = 1; i < at.length; i++) {
    const gap = at[i] - at[i - 1]
    if (gap < 0.008) continue
    const n = max(1, ceil(gap / cell - 0.05))
    for (let k = 1; k <= n; k++) out.push(at[i - 1] + (gap * k) / n)
  }
  return out
}
export const length = (a: V, b: V) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
