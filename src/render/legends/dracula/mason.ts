import * as T from 'three'

export type V = readonly [number, number, number]
type Flat = readonly [number, number]
/** Colour of the stone at a point: damp, soot, moss. Written into `out`. */
export type Tint = (x: number, y: number, z: number, ny: number, out: number[]) => void
export type Arch = 'pointed' | 'round' | 'flat'
/** An opening in a wall, in metres along it and up from the wall's origin. */
export type Hole = {
  s0: number
  s1: number
  y0: number
  y1: number
  arch?: Arch
  /** Height of the curved part. */
  rise?: number
  /** Thickness of wall shown in the opening. */
  depth?: number
  reveal?: string
  /** Glass or a dark backing at the far side of the reveal. */
  pane?: string
}
export type Sheet = { p: number[]; n: number[]; t: number[]; c: number[]; i: number[] }
type Skip = Partial<Record<'top' | 'bottom' | 'front' | 'back' | 'left' | 'right', true>>

const { PI, sin, cos, hypot, max, min, abs, ceil, floor } = Math
const cell = (i: number, j: number, k: number) => {
  let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
/** Value noise on a 3D lattice, 0 to 1. */
export function grainAt(x: number, y: number, z: number) {
  const i = floor(x),
    j = floor(y),
    k = floor(z)
  let u = x - i,
    v = y - j,
    w = z - k
  u *= u * (3 - 2 * u)
  v *= v * (3 - 2 * v)
  w *= w * (3 - 2 * w)
  const a = cell(i, j, k) * (1 - u) + cell(i + 1, j, k) * u,
    b = cell(i, j + 1, k) * (1 - u) + cell(i + 1, j + 1, k) * u,
    c = cell(i, j, k + 1) * (1 - u) + cell(i + 1, j, k + 1) * u,
    d = cell(i, j + 1, k + 1) * (1 - u) + cell(i + 1, j + 1, k + 1) * u
  return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w
}

/** Points of an arch from its left spring over the crown to the right one. */
export function archway(s0: number, s1: number, y: number, rise: number, kind: Arch, n = 7): Flat[] {
  const w = s1 - s0,
    mid = (s0 + s1) / 2
  if (kind === 'flat' || rise <= 0)
    return [
      [s0, y + rise],
      [s1, y + rise],
    ]
  const out: Flat[] = []
  if (kind === 'round') {
    for (let i = 0; i <= n * 2; i++) {
      const a = (PI * i) / (n * 2)
      out.push([mid - (w / 2) * cos(a), y + rise * sin(a)])
    }
    return out
  }
  const top = sin(PI / 3)
  for (let i = 0; i <= n; i++) {
    const a = ((PI / 3) * i) / n
    out.push([s1 - w * cos(a), y + (rise * sin(a)) / top])
  }
  for (let i = n - 1; i >= 0; i--) {
    const a = ((PI / 3) * i) / n
    out.push([s0 + w * cos(a), y + (rise * sin(a)) / top])
  }
  return out
}

/** Collects geometry per material, with texture coordinates in metres and
 * weathering in the vertex colours. Front faces are counter-clockwise. */
export class Mason {
  readonly sheets = new Map<string, Sheet>()
  private m = new T.Matrix4()
  private readonly v = new T.Vector3()
  private readonly w = new T.Vector3()
  private readonly rgb = [1, 1, 1]
  /** Multiplies the colour of whatever is added next. */
  hue: V = [1, 1, 1]
  constructor(private readonly tint?: Tint) {}

  /** Draw in a frame moved to a point and turned about the vertical. */
  at(x: number, y: number, z: number, yaw: number, draw: () => void) {
    const keep = this.m
    this.m = keep.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z))
    draw()
    this.m = keep
  }
  within(matrix: T.Matrix4, draw: () => void) {
    const keep = this.m
    this.m = keep.clone().multiply(matrix)
    draw()
    this.m = keep
  }
  dyed(hue: V, draw: () => void) {
    const keep = this.hue
    this.hue = [keep[0] * hue[0], keep[1] * hue[1], keep[2] * hue[2]]
    draw()
    this.hue = keep
  }
  /** Take over another's sheets of up to `few` triangles, where this one
   * has the same material, and save a draw call for each. */
  absorb(from: Mason, few: number) {
    for (const [name, s] of from.sheets) {
      const own = this.sheets.get(name)
      if (!own || s.i.length > few * 3) continue
      const base = own.p.length / 3
      for (const i of s.i) own.i.push(base + i)
      for (const k of ['p', 'n', 't', 'c'] as const) for (const v of s[k]) own[k].push(v)
      from.sheets.delete(name)
    }
  }
  private sheet(name: string) {
    let s = this.sheets.get(name)
    if (!s) this.sheets.set(name, (s = { p: [], n: [], t: [], c: [], i: [] }))
    return s
  }
  protected put(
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
    const p = this.v.set(x, y, z).applyMatrix4(this.m)
    const n = this.w.set(nx, ny, nz).transformDirection(this.m)
    const { rgb, hue } = this
    rgb[0] = rgb[1] = rgb[2] = 1
    this.tint?.(p.x, p.y, p.z, n.y, rgb)
    s.p.push(p.x, p.y, p.z)
    s.n.push(n.x, n.y, n.z)
    s.t.push(u, v)
    s.c.push(rgb[0] * hue[0], rgb[1] * hue[1], rgb[2] * hue[2])
    return s.p.length / 3 - 1
  }
  /** A flat convex polygon. Without `uv` the texture is laid in metres. */
  face(mat: string, pts: readonly V[], uv?: readonly Flat[]) {
    const s = this.sheet(mat)
    const [a, b, c] = pts
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    const l = hypot(nx, ny, nz) || 1
    nx /= l
    ny /= l
    nz /= l
    const h = hypot(nx, nz)
    const first = s.p.length / 3
    pts.forEach((p, i) => {
      const [u, v] =
        uv?.[i] ??
        (h < 0.5 ? [p[0], -p[2]] : [(p[0] * nz - p[2] * nx) / h, abs(ny) < 0.1 ? p[1] : p[1] / max(0.2, h)])
      this.put(s, p[0], p[1], p[2], nx, ny, nz, u, v)
    })
    for (let i = 2; i < pts.length; i++) s.i.push(first, first + i - 1, first + i)
  }
  /** A curved sheet. `at` gives position, normal and texture per corner. */
  sheetOf(mat: string, nu: number, nv: number, at: (u: number, v: number) => { p: V; n: V; t: Flat }) {
    const s = this.sheet(mat)
    const first = s.p.length / 3
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const { p, n, t } = at(i / nu, j / nv)
        this.put(s, p[0], p[1], p[2], n[0], n[1], n[2], t[0], t[1])
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = first + j * (nu + 1) + i,
          b = a + nu + 1
        s.i.push(a, a + 1, b + 1, a, b + 1, b)
      }
  }
  /** A quad split fine enough for the vertex colours to do their work. */
  patch(mat: string, a: V, b: V, c: V, d: V, cell = 1.8, uv?: (p: V) => Flat) {
    const nu = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / cell)),
      nv = max(1, ceil(hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / cell))
    const mix = (p: V, q: V, t: number): V => [
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t,
      p[2] + (q[2] - p[2]) * t,
    ]
    const n = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      .cross(new T.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2]))
      .normalize()
    const h = hypot(n.x, n.z)
    this.sheetOf(mat, nu, nv, (u, v) => {
      const p = mix(mix(a, b, u), mix(d, c, u), v)
      const t: Flat = uv
        ? uv(p)
        : h < 0.5
          ? [p[0], -p[2]]
          : [(p[0] * n.z - p[2] * n.x) / h, abs(n.y) < 0.1 ? p[1] : p[1] / max(0.2, h)]
      return { p, n: [n.x, n.y, n.z], t }
    })
  }
  /** A wall seen from the side that has `a` on its left and `b` on its
   * right, from `y0` to `y1`, with openings measured from `a`. */
  wall(mat: string, a: Flat, b: Flat, y0: number, y1: number, holes: readonly Hole[] = [], cell = 1.8) {
    const len = hypot(b[0] - a[0], b[1] - a[1])
    const dx = (b[0] - a[0]) / len,
      dz = (b[1] - a[1]) / len
    const nx = -dz,
      nz = dx
    const base = a[0] * dx + a[1] * dz
    const point = (s: number, y: number, out = 0): V => [a[0] + dx * s + nx * out, y, a[1] + dz * s + nz * out]
    const cuts = (from: number, to: number, marks: number[]) => {
      const c = [from, to, ...marks.filter((m) => m > from + 1e-4 && m < to - 1e-4)].sort((p, q) => p - q)
      const out: number[] = []
      c.forEach((p, i) => {
        if (i && p - c[i - 1] < 1e-4) return
        if (i) {
          const n = ceil((p - c[i - 1]) / cell)
          for (let k = 1; k < n; k++) out.push(c[i - 1] + ((p - c[i - 1]) * k) / n)
        }
        out.push(p)
      })
      return out
    }
    const across = cuts(
        0,
        len,
        holes.flatMap((h) => [h.s0, h.s1])
      ),
      up = cuts(
        y0,
        y1,
        holes.flatMap((h) => [h.y0, h.y1, h.y1 - (h.rise ?? 0)])
      )
    const s = this.sheet(mat)
    const index = new Map<number, number>()
    const corner = (i: number, j: number) => {
      const key = i * 4096 + j
      let n = index.get(key)
      if (n === undefined) {
        const p = point(across[i], up[j])
        index.set(key, (n = this.put(s, p[0], p[1], p[2], nx, 0, nz, base + across[i], up[j])))
      }
      return n
    }
    for (let i = 0; i + 1 < across.length; i++)
      for (let j = 0; j + 1 < up.length; j++) {
        const u = (across[i] + across[i + 1]) / 2,
          v = (up[j] + up[j + 1]) / 2
        if (holes.some((h) => u > h.s0 && u < h.s1 && v > h.y0 && v < h.y1)) continue
        s.i.push(corner(i, j), corner(i + 1, j), corner(i + 1, j + 1))
        s.i.push(corner(i, j), corner(i + 1, j + 1), corner(i, j + 1))
      }
    for (const h of holes) {
      const rise = h.rise ?? 0,
        spring = h.y1 - rise,
        depth = h.depth ?? 0.5
      const top = archway(h.s0, h.s1, spring, rise, h.arch ?? 'flat')
      if (rise) {
        // The corners between the curve and the square opening above it.
        const half = floor(top.length / 2)
        for (const [from, to, cx] of [
          [0, half, h.s0],
          [half, top.length - 1, h.s1],
        ])
          for (let i = from; i < to; i++) {
            const c: V = point(cx, h.y1),
              p = point(...top[i]),
              q = point(...top[i + 1])
            const tri = [c, p, q]
            this.face(
              mat,
              tri,
              tri.map((k) => [k[0] * dx + k[2] * dz, k[1]])
            )
          }
      }
      const reveal = h.reveal ?? mat
      const rim: Flat[] = [[h.s0, h.y0], ...top, [h.s1, h.y0]]
      if (depth > 0)
        for (let i = 0; i <= rim.length - 1; i++) {
          const p = rim[i],
            q = rim[(i + 1) % rim.length]
          if (hypot(p[0] - q[0], p[1] - q[1]) < 1e-4) continue
          this.face(reveal, [point(...p), point(...p, -depth), point(...q, -depth), point(...q)])
        }
      if (h.pane) {
        const pts = [...rim].reverse()
        this.face(
          h.pane,
          pts.map((p) => point(p[0], p[1], -depth + 0.02)),
          pts.map((p) => [p[0] - (h.s0 + h.s1) / 2, p[1] - h.y0])
        )
      }
    }
  }
  /** A block standing on `y`, centred on x and z. `bevel` catches light. */
  box(mat: string, x: number, y: number, z: number, w: number, h: number, d: number, bevel = 0, skip: Skip = {}) {
    const b = min(bevel, w / 2.2, h / 2.2, d / 2.2)
    const X = w / 2,
      Z = d / 2
    const f = (...pts: V[]) =>
      this.face(
        mat,
        pts.map((p): V => [x + p[0], y + p[1], z + p[2]])
      )
    if (!skip.front) f([-X + b, b, Z], [X - b, b, Z], [X - b, h - b, Z], [-X + b, h - b, Z])
    if (!skip.back) f([X - b, b, -Z], [-X + b, b, -Z], [-X + b, h - b, -Z], [X - b, h - b, -Z])
    if (!skip.right) f([X, b, Z - b], [X, b, -Z + b], [X, h - b, -Z + b], [X, h - b, Z - b])
    if (!skip.left) f([-X, b, -Z + b], [-X, b, Z - b], [-X, h - b, Z - b], [-X, h - b, -Z + b])
    if (!skip.top) f([-X + b, h, Z - b], [X - b, h, Z - b], [X - b, h, -Z + b], [-X + b, h, -Z + b])
    if (!skip.bottom) f([-X + b, 0, -Z + b], [X - b, 0, -Z + b], [X - b, 0, Z - b], [-X + b, 0, Z - b])
    if (!b) return
    // Upright edges and the rim. The foot stays square on the floor.
    f([X - b, b, Z], [X, b, Z - b], [X, h - b, Z - b], [X - b, h - b, Z])
    f([-X, b, Z - b], [-X + b, b, Z], [-X + b, h - b, Z], [-X, h - b, Z - b])
    f([X, b, -Z + b], [X - b, b, -Z], [X - b, h - b, -Z], [X, h - b, -Z + b])
    f([-X + b, b, -Z], [-X, b, -Z + b], [-X, h - b, -Z + b], [-X + b, h - b, -Z])
    for (const s of [0, 1]) {
      if (s ? skip.bottom : skip.top) continue
      const o = s ? 0 : h,
        i = s ? b : h - b
      const ring: [V, V, V, V][] = [
        [
          [-X + b, i, Z],
          [X - b, i, Z],
          [X - b, o, Z - b],
          [-X + b, o, Z - b],
        ],
        [
          [X - b, i, -Z],
          [-X + b, i, -Z],
          [-X + b, o, -Z + b],
          [X - b, o, -Z + b],
        ],
        [
          [X, i, Z - b],
          [X, i, -Z + b],
          [X - b, o, -Z + b],
          [X - b, o, Z - b],
        ],
        [
          [-X, i, -Z + b],
          [-X, i, Z - b],
          [-X + b, o, Z - b],
          [-X + b, o, -Z + b],
        ],
      ]
      for (const q of ring) f(...(s ? ([...q].reverse() as V[]) : q))
    }
  }
  /** A squared timber or bar between two points. */
  beam(mat: string, a: V, b: V, w: number, h = w, bevel = 0) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b)
    const dir = to.clone().sub(from),
      len = dir.length()
    dir.normalize()
    const up = abs(dir.y) > 0.98 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)
    const side = new T.Vector3().crossVectors(up, dir).normalize()
    up.crossVectors(dir, side)
    // Length runs along x, where the grain of the boards is.
    const m = new T.Matrix4().makeBasis(dir, up, new T.Vector3().crossVectors(dir, up))
    m.setPosition(from.add(to).multiplyScalar(0.5))
    this.within(m, () => this.box(mat, 0, -h / 2, 0, len, h, w, bevel))
  }
  /** Turned work: a profile of [radius, height] pairs, bottom to top.
   * Towers, columns, candles, barrels. `smooth` rounds it upwards too. */
  turn(
    mat: string,
    x: number,
    y: number,
    z: number,
    profile: readonly Flat[],
    sides = 12,
    smooth = false,
    arc: Flat = [0, PI * 2]
  ) {
    const lean = profile.map(([r, h], i) => {
      const a = profile[max(0, i - 1)],
        b = profile[min(profile.length - 1, i + 1)]
      void r
      void h
      const l = hypot(b[1] - a[1], b[0] - a[0]) || 1
      return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] as const
    })
    let up = 0
    for (let k = 0; k + 1 < profile.length; k++) {
      const [r0, h0] = profile[k],
        [r1, h1] = profile[k + 1]
      const l = hypot(h1 - h0, r1 - r0)
      if (l < 1e-5) continue
      const n0 = smooth ? lean[k] : ([(h1 - h0) / l, -(r1 - r0) / l] as const),
        n1 = smooth ? lean[k + 1] : n0
      const flat = abs(h1 - h0) < 1e-4
      const span = max(r0, r1)
      const start = up
      this.sheetOf(mat, sides, 1, (u, v) => {
        // Seen from outside, angles run the other way round.
        const a = arc[1] - (arc[1] - arc[0]) * u
        const r = r0 + (r1 - r0) * v
        const c = cos(a),
          s = sin(a)
        const nr = n0[0] + (n1[0] - n0[0]) * v,
          ny = n0[1] + (n1[1] - n0[1]) * v
        return {
          p: [x + c * r, y + h0 + (h1 - h0) * v, z + s * r],
          n: [c * nr, ny, s * nr],
          t: flat ? [c * r, s * r] : [(arc[1] - a) * span, start + l * v],
        }
      })
      up += flat ? 0 : l
    }
  }
  /** A disc facing +Z, or up, with a rim of the given thickness. */
  turnFace(mat: string, x: number, y: number, z: number, r: number, thick: number, up = false, sides = 24) {
    const ring: Flat[] = []
    for (let i = 0; i < sides; i++) ring.push([cos((PI * 2 * i) / sides) * r, sin((PI * 2 * i) / sides) * r])
    const at = ([u, v]: Flat, back = 0): V => (up ? [x + u, y - back, z - v] : [x + u, y + v, z - back])
    this.face(
      mat,
      ring.map((p) => at(p)),
      ring.map(([u, v]) => [u / r / 2 + 0.5, v / r / 2 + 0.5])
    )
    if (thick)
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % sides]
        this.face(mat, [at(q), at(p), at(p, thick), at(q, thick)])
      })
  }
  /** A tower wall with enough rings for the weather to show. */
  shaft(mat: string, x: number, y: number, z: number, r0: number, r1: number, h: number, sides = 20, ring = 2) {
    const n = max(1, ceil(h / ring))
    const profile: Flat[] = []
    for (let i = 0; i <= n; i++) profile.push([r0 + ((r1 - r0) * i) / n, (h * i) / n])
    this.turn(mat, x, y, z, profile, sides)
  }
  /** Slates laid in courses between an eave and a ridge. The photograph
   * has a ridge along its top edge, so each course starts a new tile. */
  slope(a: V, b: V, c: V, d: V, mat = 'slates') {
    const len = (p: V, q: V) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
    const mix = (p: V, q: V, t: number): V => [
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t,
      p[2] + (q[2] - p[2]) * t,
    ]
    const rise = (len(a, d) + len(b, c)) / 2
    const rows = max(1, Math.round(rise / 1.86))
    const wide = len(a, b)
    for (let i = 0; i < rows; i++) {
      const l0 = mix(a, d, i / rows),
        r0 = mix(b, c, i / rows),
        l1 = mix(a, d, (i + 1) / rows),
        r1 = mix(b, c, (i + 1) / rows)
      const shift = i * 0.62
      const u = (p: V) => {
        // Measured along the eave, so courses stay parallel on a hip.
        const t =
          ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]) + (p[2] - a[2]) * (b[2] - a[2])) / wide
        return t + shift
      }
      const n = max(1, ceil(len(l0, r0) / 3.2))
      for (let k = 0; k < n; k++) {
        const p0 = mix(l0, r0, k / n),
          p1 = mix(l0, r0, (k + 1) / n),
          q1 = mix(l1, r1, (k + 1) / n),
          q0 = mix(l1, r1, k / n)
        const pts = len(q0, q1) < 0.02 ? [p0, p1, q1] : [p0, p1, q1, q0]
        this.face(
          mat,
          pts,
          pts.map((p, j) => [u(p), j < 2 ? 0.02 : 1.86])
        )
      }
    }
  }
  /** A steep cone of slates, kicked out at the eaves. */
  cone(x: number, y: number, z: number, r: number, h: number, sides = 16, kick = 0.35, mat = 'slates') {
    const profile: Flat[] = [[r + kick, -kick * 0.9]]
    const body = hypot(h, r)
    const rows = max(2, Math.round(body / 1.86))
    for (let i = 0; i <= rows; i++) profile.push([r * (1 - i / rows) + 0.03, (h * i) / rows])
    for (let k = 0; k + 1 < profile.length; k++) {
      const [r0, h0] = profile[k],
        [r1, h1] = profile[k + 1]
      const l = hypot(h1 - h0, r1 - r0)
      const nr = (h1 - h0) / l,
        ny = (r0 - r1) / l
      const reach = min(0.93, l / 2) * 2
      this.sheetOf(mat, sides, 1, (u, v) => {
        const a = PI * 2 * (1 - u)
        const q = r0 + (r1 - r0) * v
        return {
          p: [x + cos(a) * q, y + h0 + (h1 - h0) * v, z + sin(a) * q],
          n: [cos(a) * nr, ny, sin(a) * nr],
          t: [u * PI * 2 * ((r0 + r1) / 2) + k * 0.7, 0.02 + reach * v],
        }
      })
    }
  }
  /** Merlons along the top of a wall, with a coping on each. */
  crenels(mat: string, a: Flat, b: Flat, y: number, thick = 0.5, high = 0.95, wide = 1.05, gap = 0.75) {
    const len = hypot(b[0] - a[0], b[1] - a[1])
    const n = max(1, floor((len + gap) / (wide + gap)))
    const step = len / n
    const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
    for (let i = 0; i < n; i++) {
      const t = (step * (i + 0.5)) / len
      this.at(a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t, yaw, () => {
        this.box(mat, 0, 0, 0, step - gap, high, thick, 0.05, { bottom: true })
        this.box(mat, 0, high, 0, step - gap + 0.12, 0.14, thick + 0.14, 0.04)
      })
    }
  }
  get triangles() {
    let n = 0
    for (const s of this.sheets.values()) n += s.i.length / 3
    return n
  }
  /** One buffer per material. `tile` gives the metres one repeat covers. */
  build(tile: (mat: string) => number = () => 1) {
    const out = new Map<string, T.BufferGeometry>()
    for (const [name, s] of this.sheets) {
      if (!s.i.length) continue
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(s.p, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(s.n, 3))
      const metres = tile(name)
      g.setAttribute(
        'uv',
        new T.Float32BufferAttribute(
          s.t.map((t) => t / metres),
          2
        )
      )
      const c = new Uint8Array((s.c.length / 3) * 4)
      for (let i = 0, k = 0; i < s.c.length; i += 3, k += 4) {
        // Room for highlights above 1: the materials double it back.
        for (let j = 0; j < 3; j++) c[k + j] = max(0, min(255, Math.round(s.c[i + j] * 127.5)))
        c[k + 3] = 255
      }
      g.setAttribute('color', new T.BufferAttribute(c, 4, true))
      g.setIndex(s.i)
      g.computeBoundingSphere()
      g.computeBoundingBox()
      out.set(name, g)
    }
    return out
  }
}
