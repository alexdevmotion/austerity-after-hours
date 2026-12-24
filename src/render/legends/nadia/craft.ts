import * as T from 'three'

export type Vec = [number, number, number]
/** What a surface is made of. The hall's shader reads the number. */
export const stuff = {
  paint: 0,
  concrete: 1,
  wood: 2,
  chrome: 3,
  vinyl: 4,
  lacquer: 5,
  cloth: 6,
  glow: 7,
  suede: 8,
  /** Drawn from the sheet of prints, by its own UV. */
  print: 9,
} as const
const turn = Math.PI * 2
const tint = new T.Color()
const a = new T.Vector3(),
  b = new T.Vector3(),
  n = new T.Vector3()

/** Collects joinery, steel and cloth into one draw. World metres, real
 * normals and a hand-laid occlusion value in every corner. */
export class Craft {
  private xyz: number[] = []
  private nor: number[] = []
  private rgb: number[] = []
  private uv: number[] = []
  private faces: number[] = []
  kind: number = stuff.paint
  /** 0 is dull, 1 a mirror. */
  polish = 0.1
  /** Moves and turns everything that follows. */
  private x = 0
  private y = 0
  private z = 0
  private c = 1
  private s = 0

  at(x = 0, y = 0, z = 0, yaw = 0) {
    this.x = x
    this.y = y
    this.z = z
    this.c = Math.cos(yaw)
    this.s = Math.sin(yaw)
    return this
  }
  of(kind: number, polish = 0.1) {
    this.kind = kind
    this.polish = polish
    return this
  }
  get triangles() {
    return this.faces.length / 3
  }
  private push(p: Vec, q: Vec, color: number, shade: number, u = 0, v = 0) {
    const { c, s } = this
    this.xyz.push(this.x + c * p[0] + s * p[2], this.y + p[1], this.z - s * p[0] + c * p[2])
    this.nor.push(c * q[0] + s * q[2], q[1], -s * q[0] + c * q[2])
    tint.setHex(color, T.LinearSRGBColorSpace)
    this.rgb.push(tint.r, tint.g, tint.b, shade)
    this.uv.push(this.kind, this.polish, u, v)
    return this.xyz.length / 3 - 1
  }
  /** Counter-clockwise from outside. `shade` is occlusion at each corner. */
  quad(
    p: Vec,
    q: Vec,
    r: Vec,
    t: Vec,
    color: number,
    shade: number | number[] = 1,
    uv?: [number, number, number, number]
  ) {
    a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2])
    b.set(t[0] - p[0], t[1] - p[1], t[2] - p[2])
    n.crossVectors(a, b)
    if (n.lengthSq() < 1e-14) {
      b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2])
      n.crossVectors(a, b)
      if (n.lengthSq() < 1e-14) n.set(0, 1, 0)
    }
    n.normalize()
    const m: Vec = [n.x, n.y, n.z]
    const o = (i: number) => (typeof shade === 'number' ? shade : shade[i])
    const [u0, v0, u1, v1] = uv ?? [0, 0, 1, 1]
    const i = this.push(p, m, color, o(0), u0, v0)
    this.push(q, m, color, o(1), u1, v0)
    this.push(r, m, color, o(2), u1, v1)
    this.push(t, m, color, o(3), u0, v1)
    this.faces.push(i, i + 1, i + 2)
    if (r !== t) this.faces.push(i, i + 2, i + 3)
  }
  /** A box with softened upper edges. `skip` leaves out hidden faces: any of l r b t f k. */
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    skip = '',
    bevel = 0,
    shade = 1
  ) {
    const has = (c: string) => !skip.includes(c)
    const e = Math.min(bevel, w / 2.2, h / 2.2, d / 2.2)
    const [l, r, o, t, k, f] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2]
    const s = has('t') ? t - e : t
    const low = shade * 0.82
    const wall = (p: Vec, q: Vec, u: Vec, v: Vec) => this.quad(p, q, u, v, color, [low, low, shade, shade])
    if (has('f')) wall([l + e, o, f], [r - e, o, f], [r - e, s, f], [l + e, s, f])
    if (has('k')) wall([r - e, o, k], [l + e, o, k], [l + e, s, k], [r - e, s, k])
    if (has('l')) wall([l, o, k + e], [l, o, f - e], [l, s, f - e], [l, s, k + e])
    if (has('r')) wall([r, o, f - e], [r, o, k + e], [r, s, k + e], [r, s, f - e])
    if (has('t'))
      this.quad([l + e, t, f - e], [r - e, t, f - e], [r - e, t, k + e], [l + e, t, k + e], color, shade)
    if (has('b')) this.quad([l, o, k], [r, o, k], [r, o, f], [l, o, f], color, low * 0.8)
    if (!e) return
    if (has('f') && has('l')) wall([l, o, f - e], [l + e, o, f], [l + e, s, f], [l, s, f - e])
    if (has('f') && has('r')) wall([r - e, o, f], [r, o, f - e], [r, s, f - e], [r - e, s, f])
    if (has('k') && has('r')) wall([r, o, k + e], [r - e, o, k], [r - e, s, k], [r, s, k + e])
    if (has('k') && has('l')) wall([l + e, o, k], [l, o, k + e], [l, s, k + e], [l + e, s, k])
    if (!has('t')) return
    const strip = (p: Vec, q: Vec, u: Vec, v: Vec) => this.quad(p, q, u, v, color, shade)
    if (has('f')) strip([l + e, s, f], [r - e, s, f], [r - e, t, f - e], [l + e, t, f - e])
    if (has('k')) strip([r - e, s, k], [l + e, s, k], [l + e, t, k + e], [r - e, t, k + e])
    if (has('l')) strip([l, s, k + e], [l, s, f - e], [l + e, t, f - e], [l + e, t, k + e])
    if (has('r')) strip([r, s, f - e], [r, s, k + e], [r - e, t, k + e], [r - e, t, f - e])
    const corner = (p: Vec, q: Vec, u: Vec) => this.quad(p, q, u, u, color, shade)
    corner([l, s, f - e], [l + e, s, f], [l + e, t, f - e])
    corner([r - e, s, f], [r, s, f - e], [r - e, t, f - e])
    corner([r, s, k + e], [r - e, s, k], [r - e, t, k + e])
    corner([l + e, s, k], [l, s, k + e], [l + e, t, k + e])
  }
  /** A smooth surface through a grid of points. */
  sheet(
    columns: number,
    rows: number,
    point: (u: number, v: number) => Vec,
    color: number | ((u: number, v: number) => number),
    shade: number | ((u: number, v: number) => number) = 1,
    mapped?: [number, number, number, number]
  ) {
    const first = this.xyz.length / 3
    const grid: Vec[] = []
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) grid.push(point(i / columns, j / rows))
    const get = (i: number, j: number) => grid[j * (columns + 1) + i]
    const wrap = (p: Vec, q: Vec) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-5
    const closed = Array.from({ length: rows + 1 }, (_, j) => wrap(get(0, j), get(columns, j))).every(Boolean)
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= columns; i++) {
        const l = get(i ? i - 1 : closed ? columns - 1 : 0, j),
          r = get(i < columns ? i + 1 : closed ? 1 : columns, j)
        const o = get(i, Math.max(0, j - 1)),
          t = get(i, Math.min(rows, j + 1))
        a.set(r[0] - l[0], r[1] - l[1], r[2] - l[2])
        b.set(t[0] - o[0], t[1] - o[1], t[2] - o[2])
        n.crossVectors(a, b)
        if (n.lengthSq() < 1e-14) n.set(0, j ? 1 : -1, 0)
        n.normalize()
        const u = i / columns,
          v = j / rows
        const m = mapped ?? [0, 0, 1, 1]
        this.push(
          get(i, j),
          [n.x, n.y, n.z],
          typeof color === 'number' ? color : color(u, v),
          typeof shade === 'number' ? shade : shade(u, v),
          m[0] + (m[2] - m[0]) * u,
          m[1] + (m[3] - m[1]) * v
        )
        if (i && j) {
          const k = first + j * (columns + 1) + i
          this.faces.push(k - columns - 2, k - columns - 1, k, k - columns - 2, k, k - 1)
        }
      }
    }
  }
  /** Turned on a lathe: pairs of height and radius from the bottom up. */
  lathe(
    x: number,
    z: number,
    profile: readonly (readonly [number, number])[],
    color: number,
    sides = 14,
    shade = 1
  ) {
    this.sheet(
      sides,
      profile.length - 1,
      (u, v) => {
        const [y, r] = profile[Math.round(v * (profile.length - 1))]
        const t = u * turn
        return [x + Math.sin(t) * r, y, z + Math.cos(t) * r]
      },
      color,
      shade
    )
  }
  /** A round bar or rope through any number of points. */
  tube(path: readonly Vec[], radius: number | ((t: number) => number), color: number, sides = 8, shade = 1) {
    const up = new T.Vector3(),
      side = new T.Vector3(),
      along = new T.Vector3()
    const last = path.length - 1
    const rings = path.map((p, i) => {
      const q = path[Math.max(0, i - 1)],
        r = path[Math.min(last, i + 1)]
      along.set(r[0] - q[0], r[1] - q[1], r[2] - q[2]).normalize()
      if (Math.abs(along.y) > 0.92) side.set(1, 0, 0)
      else side.set(0, 1, 0)
      up.copy(side).addScaledVector(along, -side.dot(along)).normalize()
      side.crossVectors(along, up)
      return { p, up: up.clone(), side: side.clone() }
    })
    this.sheet(
      sides,
      last,
      (u, v) => {
        const i = Math.round(v * last)
        const { p, up, side } = rings[i]
        const r = typeof radius === 'number' ? radius : radius(v)
        const t = -u * turn,
          x = Math.cos(t) * r,
          y = Math.sin(t) * r
        return [p[0] + side.x * x + up.x * y, p[1] + side.y * x + up.y * y, p[2] + side.z * x + up.z * y]
      },
      color,
      shade
    )
  }
  /** Straight bar with closed ends. */
  bar(p: Vec, q: Vec, radius: number, color: number, sides = 8, shade = 1) {
    this.tube([p, p, q, q], (t) => (t < 0.2 || t > 0.8 ? 0 : radius), color, sides, shade)
  }
  /** An outline in x and z, given a height. The outline may bulge, but not double back. */
  slab(
    outline: readonly (readonly [number, number])[],
    y0: number,
    y1: number,
    color: number,
    smooth = true,
    top = true,
    tilt = (_x: number, _z: number) => 0
  ) {
    const ring = [...outline, outline[0]]
    if (smooth)
      this.sheet(
        outline.length,
        1,
        (u, v) => {
          const [x, z] = ring[Math.round(u * outline.length)]
          return [x, (v ? y1 : y0) + tilt(x, z), z]
        },
        color,
        (_, v) => 0.8 + 0.2 * v
      )
    else
      for (let i = 1; i < ring.length; i++) {
        const [x0, z0] = ring[i - 1],
          [x1, z1] = ring[i]
        this.quad(
          [x0, y0 + tilt(x0, z0), z0],
          [x1, y0 + tilt(x1, z1), z1],
          [x1, y1 + tilt(x1, z1), z1],
          [x0, y1 + tilt(x0, z0), z0],
          color,
          [0.8, 0.8, 1, 1]
        )
      }
    let cx = 0,
      cz = 0
    for (const [x, z] of outline) {
      cx += x / outline.length
      cz += z / outline.length
    }
    for (let i = 1; i < ring.length; i++) {
      const [x0, z0] = ring[i - 1],
        [x1, z1] = ring[i]
      if (top)
        this.quad(
          [cx, y1 + tilt(cx, cz), cz],
          [x0, y1 + tilt(x0, z0), z0],
          [x1, y1 + tilt(x1, z1), z1],
          [cx, y1 + tilt(cx, cz), cz],
          color
        )
      this.quad(
        [cx, y0 + tilt(cx, cz), cz],
        [x1, y0 + tilt(x1, z1), z1],
        [x0, y0 + tilt(x0, z0), z0],
        [cx, y0 + tilt(cx, cz), cz],
        color,
        0.5
      )
    }
  }
  ball(x: number, y: number, z: number, r: number, color: number, sides = 14, squash = 1) {
    this.lathe(
      x,
      z,
      Array.from({ length: 9 }, (_, i) => {
        const t = (i / 8) * Math.PI
        return [y - Math.cos(t) * r * squash, Math.sin(t) * r] as const
      }),
      color,
      sides
    )
  }
  build(name: string) {
    const g = new T.BufferGeometry()
    g.setIndex(this.faces)
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute(
      'normal',
      new T.BufferAttribute(
        Int16Array.from(this.nor, (v) => Math.round(v * 32767)),
        3,
        true
      )
    )
    g.setAttribute(
      'tint',
      new T.BufferAttribute(
        Uint8Array.from(this.rgb, (v) => Math.round(Math.min(1, Math.max(0, v)) * 255)),
        4,
        true
      )
    )
    g.setAttribute('stuff', new T.Float32BufferAttribute(this.uv, 4))
    g.computeBoundingSphere()
    g.name = name
    return g
  }
}
