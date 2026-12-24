import * as T from 'three'
import { sheet, sprites, type Sprite } from './atlas.ts'
import { leavesOutline } from './leaves-outline.ts'
import { kinds, traits, variants, type Species } from './species.ts'

/** Repeatable numbers from 0 to 1. */
export const sequence = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
type Random = () => number
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const up = V(0, 1, 0)
const lerp = T.MathUtils.lerp,
  clamp = T.MathUtils.clamp

type Card = {
  foot: T.Vector3
  /** Direction the twig grows, and the direction its upper side faces. */
  along: T.Vector3
  face: T.Vector3
  length: number
  width: number
  sprite: Sprite
  cell: number
  rows: number
  /** Sag at the tip as a share of the length, and the roof angle of the two halves. */
  droop?: number
  fold?: number
  /** Middle of the leaf mass this card belongs to: shades it as a volume. */
  heart: T.Vector3
  round: number
  shade: (p: T.Vector3) => number
  mood: number
  sway: number
  mirror?: boolean
}

/** Bark tubes and leaf cards in one indexed geometry. Attributes: `trait`
 * is leaf or bark, light reaching this depth of the crown, a colour mood per
 * card and how freely it moves; `grain` is the card's growing direction. */
class Growth {
  private position: number[] = []
  private normal: number[] = []
  private grain: number[] = []
  private uv: number[] = []
  private trait: number[] = []
  private index: number[] = []

  private put(p: T.Vector3, n: T.Vector3, g: T.Vector3, u: number, v: number, t: number[]) {
    this.position.push(p.x, p.y, p.z)
    this.normal.push(n.x, n.y, n.z)
    this.grain.push(g.x, g.y, g.z)
    this.uv.push(u, v)
    this.trait.push(...t)
    return this.position.length / 3 - 1
  }
  tube(path: T.Vector3[], radii: number[], sides: number, shade: (p: T.Vector3) => number, sway = 0, repeat = 1) {
    let v = 0
    let before: number[] = []
    const a = V(),
      b = V(),
      t = V(),
      n = V(),
      p = V()
    for (let i = 0; i < path.length; i++) {
      t.copy(path[Math.min(i + 1, path.length - 1)])
        .sub(path[Math.max(i - 1, 0)])
        .normalize()
      if (!i) a.set(Math.abs(t.y) > 0.9 ? 1 : 0, Math.abs(t.y) > 0.9 ? 0 : 1, 0)
      a.addScaledVector(t, -a.dot(t)).normalize()
      b.crossVectors(t, a)
      if (i) v += path[i].distanceTo(path[i - 1])
      const ring: number[] = []
      for (let k = 0; k <= sides; k++) {
        const q = (k / sides) * Math.PI * 2
        n.copy(a).multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q))
        p.copy(path[i]).addScaledVector(n, radii[i])
        ring.push(
          this.put(p, n, t, (k / sides) * repeat, v / 1.4, [0, shade(p), 0, sway * (i / (path.length - 1))])
        )
        if (i && k) {
          const [c, d, e, f] = [before[k - 1], before[k], ring[k - 1], ring[k]]
          this.index.push(c, d, f, c, f, e)
        }
      }
      before = ring
    }
  }
  card(c: Card) {
    const [cx, cy, cw, ch] = sprites[c.sprite][c.cell]
    const rim = leavesOutline[c.sprite][c.cell]
    let low = 0,
      high = 8
    while (low < 7 && rim[low][0] >= rim[low][1]) low++
    while (high > low + 1 && rim[high - 1][0] >= rim[high - 1][1]) high--
    const side = V().crossVectors(c.along, c.face).normalize(),
      face = V().crossVectors(side, c.along).normalize()
    const p = V(),
      n = V(),
      g = V()
    const columns = c.fold ? 3 : 2
    let last: number[] = []
    for (let i = 0; i <= c.rows; i++) {
      const at = lerp(low, high, i / c.rows)
      const from = Math.max(low, Math.floor(at - (high - low) / c.rows + 1e-6)),
        to = Math.min(high, Math.ceil(at + (high - low) / c.rows - 1e-6))
      let left = 1,
        right = 0
      for (let k = from; k < to; k++) {
        left = Math.min(left, rim[k][0])
        right = Math.max(right, rim[k][1])
      }
      const v = at / 8
      const row: number[] = []
      for (let k = 0; k < columns; k++) {
        const u = columns === 3 ? [left, 0.5, right][k] : [left, right][k]
        const across = (c.mirror ? 0.5 - u : u - 0.5) * c.width
        p.copy(c.foot)
          .addScaledVector(c.along, v * c.length)
          .addScaledVector(side, across * Math.cos(c.fold ?? 0))
          .addScaledVector(face, -Math.abs(across) * Math.sin(c.fold ?? 0))
        p.y -= (c.droop ?? 0) * c.length * v * v
        n.copy(p)
          .sub(c.heart)
          .normalize()
          .multiplyScalar(c.round)
          .addScaledVector(face, 1 - c.round)
        if (c.fold) n.addScaledVector(side, Math.sign(across) * Math.sin(c.fold) * 0.6)
        n.normalize()
        g.copy(c.along)
        g.y -= 2 * (c.droop ?? 0) * v
        g.normalize()
        row.push(
          this.put(p, n, g, (cx + u * cw) / sheet.columns, 1 - (cy + (1 - v) * ch) / sheet.rows, [
            1,
            c.shade(p),
            c.mood,
            c.sway * (0.35 + 0.65 * v),
          ])
        )
      }
      if (i)
        for (let k = 1; k < columns; k++)
          this.index.push(last[k - 1], last[k], row[k], last[k - 1], row[k], row[k - 1])
      last = row
    }
  }
  build(name: string) {
    const geo = new T.BufferGeometry()
    geo.name = name
    const bytes = (data: number[]) => Int8Array.from(data, (v) => Math.round(clamp(v, -1, 1) * 127))
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(this.position), 3))
    // Four components keep every attribute aligned to four bytes.
    const pad = (data: number[]) => {
      const out: number[] = []
      for (let i = 0; i < data.length; i += 3) out.push(data[i], data[i + 1], data[i + 2], 0)
      return out
    }
    geo.setAttribute('normal', new T.BufferAttribute(bytes(pad(this.normal)), 4, true))
    geo.setAttribute('grain', new T.BufferAttribute(bytes(pad(this.grain)), 4, true))
    geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.uv), 2))
    geo.setAttribute(
      'trait',
      new T.BufferAttribute(
        Uint8Array.from(this.trait, (v) => Math.round(clamp(v, 0, 1) * 255)),
        4,
        true
      )
    )
    const wide = this.position.length / 3 > 65535
    geo.setIndex(new T.BufferAttribute(wide ? new Uint32Array(this.index) : new Uint16Array(this.index), 1))
    return geo
  }
}

const around = (a: number, y = 0) => V(Math.cos(a), y, Math.sin(a))
const jitter = (r: Random, k: number) => V((r() - 0.5) * k, (r() - 0.5) * k, (r() - 0.5) * k)
function crown(g: Growth, species: Species, variant: number, near: boolean) {
  const t = traits[species]
  const r = sequence(kinds.indexOf(species) * 101 + variant * 17 + 5),
    leaf = sequence(variant * 31 + (near ? 7 : 8))
  const H = t.tall,
    slim = species === 'birch'
  const wander = [r() * 6, r() * 6, 0.012 + 0.012 * r()]
  const trunk = (k: number) =>
    V(
      H * wander[2] * Math.sin(k * 3.3 + wander[0]) * k,
      H * 0.96 * k,
      H * wander[2] * Math.sin(k * 2.7 + wander[1]) * k
    )
  const profile = (k: number) => {
    // Beech domes, birch cones, oak spreads.
    const a = species === 'oak' ? 0.42 : slim ? 0.3 : 0.37
    return Math.pow(Math.sin(Math.PI * Math.pow(clamp(k, 0.015, 0.985), a * 1.9)), 0.7)
  }
  const middle = H * lerp(t.foot, 1, 0.5),
    half = H * (1 - t.foot) * 0.52
  // How much sky a point sees: little near the stem and under the crown.
  const shade = (p: T.Vector3) => {
    const h = clamp((p.y / H - t.foot) / (1 - t.foot), 0, 1)
    const rim = clamp(Math.hypot((p.y - middle) / half, Math.hypot(p.x, p.z) / t.reach), 0, 1)
    return clamp(0.12 + 0.62 * rim * rim * rim + 0.34 * h, 0.13, 1)
  }

  const rings = near ? 11 : 5
  const path = Array.from({ length: rings + 1 }, (_, i) => trunk(Math.pow(i / rings, 1.25)))
  path[0].y = -0.7
  const radii = path.map((_, i) => {
    const k = Math.pow(i / rings, 1.25)
    // Root flare, then an even taper.
    return t.girth * (Math.pow(1 - k, 0.8) * 0.96 + 0.04 + (i === 0 ? 0.55 : i === 1 && near ? 0.12 : 0))
  })
  const below = (p: T.Vector3) => clamp(0.5 + 0.5 * (1 - p.y / (H * (t.foot + 0.12))), 0.42, 0.9)
  g.tube(path, radii, near ? 9 : 5, below, 0, Math.max(1, Math.round((t.girth * 6.28) / 1.4)))

  // A twig end: a loose handful of sprays, or one large spray from afar.
  const spray = t.reach * (slim ? 0.5 : 0.315)
  const twig = (at: T.Vector3, out: T.Vector3, full: number) => {
    const axis = trunk(clamp((at.y - 1.6) / (H * 0.96), 0, 1))
    const hull = at
      .clone()
      .sub(V(axis.x, lerp(middle, at.y, 0.45), axis.z))
      .normalize()
    const heart = at.clone().addScaledVector(hull, -spray * 1.1)
    const count = near ? Math.max(2, Math.round(full * 4)) : 3
    for (let i = 0; i < count; i++) {
      const along = out
        .clone()
        .multiplyScalar(0.75)
        .add(jitter(leaf, near ? 1.7 : 0.9))
        .addScaledVector(hull, 0.35)
      along.y += slim ? -0.25 : 0.12
      along.normalize()
      // Sprays lie flat towards the light, the outer ones hang and face out.
      const face = up
        .clone()
        .multiplyScalar(0.25 + 0.75 * leaf())
        .addScaledVector(hull, 0.35 + 0.9 * leaf())
        .add(jitter(leaf, 0.9))
        .normalize()
      if (Math.abs(face.dot(along)) > 0.9) face.add(jitter(leaf, 2)).normalize()
      const size = spray * (near ? 0.78 + 0.5 * leaf() : 1.02 + 0.4 * leaf())
      g.card({
        foot: at
          .clone()
          .addScaledVector(along, -size * (near ? 0.36 : 0.42))
          .add(jitter(leaf, spray * (near ? 0.75 : 0.72))),
        along,
        face,
        length: size,
        width: size,
        sprite: t.sprite,
        cell: leaf() < 0.5 ? 0 : 1,
        rows: near && i % 2 ? 2 : 1,
        heart,
        round: 0.68,
        shade: (p) => shade(p) * lerp(0.72, 1.1, clamp(0.5 + (p.y - at.y) / (spray * 1.6), 0, 1)),
        mood: leaf(),
        sway: 1,
        mirror: leaf() < 0.5,
        droop: 0.08,
      })
    }
  }

  const limbs = slim ? 26 : 24
  const turn = r() * 6.28
  for (let i = 0; i < limbs; i++) {
    const k = (i + 0.5 * r()) / limbs
    const h = lerp(t.foot, 0.95, Math.pow(k, 0.92))
    const a = turn + i * 2.399963 + (r() - 0.5) * 0.8
    const reach = Math.max(0.5, t.reach * profile(lerp(0.1, 1, k)) * (0.68 + 0.46 * r()))
    const from = trunk(h)
    const rise = slim ? lerp(0.55, 1.3, k) : lerp(0.18, 1.25, Math.pow(k, 1.3)) * (0.8 + 0.5 * r())
    const end = from.clone().add(around(a).multiplyScalar(reach))
    end.y = Math.min(end.y + reach * rise * 0.75, H * (0.97 - 0.04 * r()))
    const bow = from.clone().lerp(end, 0.5)
    bow.y += reach * (slim ? 0.14 : 0.08)
    bow.add(jitter(r, reach * 0.1))
    const limb = (s: number) =>
      from
        .clone()
        .multiplyScalar((1 - s) * (1 - s))
        .addScaledVector(bow, 2 * s * (1 - s))
        .addScaledVector(end, s * s)
    const thick = t.girth * lerp(0.36, 0.13, k)
    if (near || i % 2 === 0)
      g.tube(
        near ? [from, limb(0.35), limb(0.7), end] : [from, limb(0.5), end],
        near ? [thick, thick * 0.72, thick * 0.42, thick * 0.12] : [thick, thick * 0.6, thick * 0.15],
        near ? 5 : 3,
        (p) => clamp(0.6 - 0.1 * (p.y / H), 0.4, 0.7),
        0.25
      )
    const forks = Math.max(2, Math.round((reach / t.reach) * 5.4))
    for (let j = 0; j < forks; j++) {
      const s = lerp(0.3, 0.92, (j + 0.5 * r()) / forks)
      const swing = a + (j % 2 ? 1 : -1) * (0.6 + 0.65 * r())
      const at = limb(s)
      const long = reach * (0.24 + 0.26 * r()) * lerp(1.15, 0.7, s)
      const tip = at.clone().add(around(swing, 0.15 + (r() - 0.42) * 0.9).multiplyScalar(long))
      if (near) g.tube([at, tip], [thick * 0.32, thick * 0.08], 3, () => 0.5, 0.45)
      const out = tip.clone().sub(at).normalize()
      twig(tip, out, 1.05)
      if (long > spray * 0.8) twig(at.clone().lerp(tip, 0.42), out, 0.7)
    }
    twig(end, end.clone().sub(bow).normalize(), 1.3)
  }
  for (const s of [0.9, 0.95, 1]) twig(trunk(s), V(r() - 0.5, 1, r() - 0.5).normalize(), 1.2)
}

function conifer(g: Growth, species: Species, variant: number, near: boolean) {
  const t = traits[species]
  const r = sequence(kinds.indexOf(species) * 91 + variant * 13 + 3)
  const H = t.tall,
    drop = species === 'spruce'
  const lean = [(r() - 0.5) * 0.012, (r() - 0.5) * 0.012]
  const trunk = (k: number) => V(H * lean[0] * k * k, H * k, H * lean[1] * k * k)
  const rings = near ? 7 : 3
  const path = Array.from({ length: rings + 1 }, (_, i) => trunk(i / rings))
  path[0].y = -0.7
  g.tube(
    path,
    path.map((_, i) => t.girth * (Math.pow(1 - i / rings, 0.9) * 0.98 + 0.02 + (i ? 0 : 0.4))),
    near ? 8 : 4,
    (p) => clamp(0.6 - (0.3 * p.y) / H, 0.3, 0.6),
    0,
    1
  )
  const whorls = near ? 31 : 15
  let spin = r() * 6.28
  for (let i = 0; i < whorls; i++) {
    const k = (i + 0.3 * r()) / whorls
    const h = lerp(t.foot, 0.985, Math.pow(k, 0.93))
    const taper = Math.pow(1 - h, drop ? 0.74 : 0.62)
    const reach = t.reach * Math.min(1, 1.16 * taper + 0.05) * lerp(0.72, 1, clamp(h * 6, 0, 1))
    const n = Math.max(3, Math.round((near ? 7.6 : 5) * lerp(1, 0.68, k)))
    spin += 0.9 + r()
    for (let j = 0; j < n; j++) {
      const a = spin + ((j + 0.55 * (r() - 0.5)) / n) * 6.283
      const length = reach * (0.76 + 0.42 * r()) + 0.12
      const pitch = drop ? lerp(-0.5, 0.72, Math.pow(k, 1.6)) : lerp(-0.2, 0.62, k)
      const along = around(a, pitch + (r() - 0.5) * 0.16).normalize()
      const foot = trunk(h + ((r() - 0.5) * 0.5) / whorls)
      const face = up.clone().addScaledVector(around(a), drop ? 0.25 : 0.1)
      const width = Math.min(length * (drop ? 0.74 : 0.82), near ? 2.2 : 3)
      const heart = V(foot.x, foot.y - reach * 0.55, foot.z)
      g.card({
        foot,
        along,
        face,
        length: length * 1.04,
        width: width * (near ? 1 : 1.25),
        sprite: t.sprite,
        cell: r() < 0.5 ? 0 : 1,
        rows: near ? 3 : 1,
        droop: drop ? 0.2 * (1 - k) : 0.07,
        fold: drop ? 0.62 : 0.4,
        heart,
        round: 0.62,
        // Under the next whorl it is dark; the tips stand in the light.
        shade: (p) => {
          const far = Math.hypot(p.x - foot.x, p.z - foot.z) / Math.max(0.4, reach)
          return clamp(0.17 + 0.62 * Math.pow(far, 1.2) + 0.26 * k, 0.14, 1)
        },
        mood: r(),
        sway: 0.6,
        mirror: r() < 0.5,
      })
      // Hanging shoots close the gaps between whorls when seen from the side.
      if (near ? r() < 0.8 : r() < 0.6) {
        const at = foot.clone().addScaledVector(along, length * (0.42 + 0.35 * r()))
        at.y += 0.06
        const hang = around(a + (r() - 0.5) * 1.6, -1.15 - 0.6 * r()).normalize()
        const size = Math.min(1.9, 0.42 * reach + 0.45) * (near ? 1 : 1.3)
        g.card({
          foot: at,
          along: hang,
          face: around(a + (r() - 0.5) * 1.1, 0.25),
          length: size * 1.35,
          width: size,
          sprite: t.sprite,
          cell: r() < 0.5 ? 0 : 1,
          rows: 1,
          heart,
          round: 0.7,
          shade: (p) =>
            clamp(
              0.2 + (0.5 * Math.hypot(p.x - foot.x, p.z - foot.z)) / Math.max(0.4, reach) + 0.22 * k,
              0.16,
              0.9
            ),
          mood: r(),
          sway: 0.8,
        })
      }
    }
  }
  // The leader.
  for (let j = 0; j < 2; j++)
    g.card({
      foot: trunk(0.93),
      along: up,
      face: around(j * 1.57),
      length: H * 0.075,
      width: H * 0.03,
      sprite: t.sprite,
      cell: j,
      rows: 1,
      heart: trunk(0.9),
      round: 0.8,
      shade: () => 0.95,
      mood: 0.6,
      sway: 0.6,
    })
}

function shrub(g: Growth, species: Species, variant: number, near: boolean) {
  const t = traits[species]
  const r = sequence(kinds.indexOf(species) * 73 + variant * 29 + 11),
    leaf = sequence(variant * 37 + (near ? 3 : 4))
  const H = t.tall
  const stems = species === 'hazel' ? 12 : 14
  const shade = (p: T.Vector3) =>
    clamp(0.16 + 0.44 * (p.y / H) + 0.42 * Math.pow(Math.hypot(p.x, p.z) / t.reach, 1.5), 0.15, 1)
  const spin = r() * 6.28
  const spray = t.reach * (near ? 0.4 : 0.74)
  for (let i = 0; i < stems; i++) {
    const a = spin + i * 2.399963 + (r() - 0.5) * 0.6
    const wide = Math.sqrt((i + 0.3) / stems)
    const reach = t.reach * 0.92 * wide * (0.62 + 0.55 * r()),
      tall = H * lerp(0.97, 0.36, wide * wide) * (0.72 + 0.34 * r())
    const foot = around(a).multiplyScalar(0.1 + 0.16 * r())
    const at = (k: number) =>
      V(
        foot.x + Math.cos(a) * reach * Math.pow(k, 1.35),
        tall * Math.pow(k, 0.92) - 0.1,
        foot.z + Math.sin(a) * reach * Math.pow(k, 1.35)
      )
    const n = near ? 4 : 2
    const path = Array.from({ length: n + 1 }, (_, k) => at(k / n))
    path[0].y = -0.3
    if (near || i % 2)
      g.tube(
        path,
        path.map((_, k) => t.girth * lerp(1, 0.22, k / n)),
        near ? 5 : 3,
        (p) => clamp(0.35 + 0.4 * (p.y / H), 0.3, 0.75),
        0.4
      )
    const nodes = near ? Math.round(lerp(8, 5, wide)) : 3
    for (let m = 0; m < nodes; m++) {
      const k = lerp(species === 'hazel' ? 0.24 : 0.16, 1, (m + 0.6 * r()) / (nodes - 0.4))
      const p = at(Math.min(1, k))
      const out = V(Math.cos(a), 0, Math.sin(a))
      for (let c = 0; c < (near ? 3 : 1); c++) {
        const along = out
          .clone()
          .multiplyScalar(0.35 + 0.5 * leaf())
          .add(jitter(leaf, 1.6))
        along.y += 0.45
        along.normalize()
        const face = out.clone().multiplyScalar(0.5).add(jitter(leaf, 1.3)).addScaledVector(up, 0.75).normalize()
        const size = spray * (0.75 + 0.5 * leaf())
        const from = p.clone().addScaledVector(along, -size * 0.22)
        from.y = Math.max(from.y, 0.02)
        g.card({
          foot: from,
          along,
          face,
          length: size,
          width: size,
          sprite: t.sprite,
          cell: leaf() < 0.5 ? 0 : 1,
          rows: near && c ? 2 : 1,
          droop: 0.12,
          heart: V(p.x * 0.4, p.y - spray * 0.9, p.z * 0.4),
          round: 0.6,
          shade,
          mood: leaf(),
          sway: 1,
          mirror: leaf() < 0.5,
        })
      }
    }
  }
}

function mound(g: Growth, species: Species, variant: number, near: boolean) {
  const t = traits[species]
  const r = sequence(variant * 53 + 19)
  const canes = near ? 13 : 7
  const spin = r() * 6.28
  for (let i = 0; i < canes; i++) {
    const a = spin + i * 2.399963
    const reach = t.reach * (0.55 + 0.5 * r()),
      tall = t.tall * (0.55 + 0.4 * r())
    const foot = around(a + 1).multiplyScalar(0.3 * r())
    // Canes arch over and root again at the tip.
    const at = (k: number) =>
      V(
        foot.x + Math.cos(a) * reach * k,
        tall * Math.sin(Math.PI * Math.min(1, 0.06 + 0.9 * k)) * (1 - 0.18 * k) + 0.02,
        foot.z + Math.sin(a) * reach * k
      )
    const n = near ? 5 : 3
    if (near)
      g.tube(
        Array.from({ length: n + 1 }, (_, k) => at(k / n)),
        Array.from({ length: n + 1 }, (_, k) => t.girth * lerp(1, 0.4, k / n)),
        3,
        () => 0.5,
        0.4
      )
    const leaves = near ? 8 : 4
    for (let j = 0; j < leaves; j++) {
      const k = 0.1 + (0.88 * (j + 0.6 * r())) / leaves
      const p = at(k)
      const d = V(p.x, 0.5 + 0.7 * r(), p.z).normalize()
      const along = around(a + (j % 2 ? 1 : -1) * (0.4 + 0.9 * r()), 0.25 + 0.7 * (r() - 0.3)).normalize()
      const size = (near ? 0.5 : 0.78) * (0.8 + 0.4 * r())
      p.addScaledVector(along, -size * 0.3)
      g.card({
        foot: p,
        along,
        face: d.add(jitter(r, 0.6)).normalize(),
        length: size,
        width: size,
        sprite: t.sprite,
        cell: r() < 0.5 ? 0 : 1,
        rows: near ? 2 : 1,
        droop: 0.15,
        heart: V(0, -0.4, 0),
        round: 0.55,
        shade: (q) => clamp(0.22 + 0.8 * (q.y / t.tall) + 0.12 * r(), 0.2, 1),
        mood: r(),
        sway: 0.6,
        mirror: r() < 0.5,
      })
    }
  }
}

function fronds(g: Growth, species: Species, variant: number, near: boolean) {
  const t = traits[species]
  const r = sequence(variant * 41 + 23)
  const n = near ? 12 : 9
  const spin = r() * 6.28
  for (let i = 0; i < n; i++) {
    const a = spin + i * 2.399963
    const wide = Math.sqrt((i + 0.6) / n)
    const length = (0.72 + 0.4 * r()) * 1.12
    const along = around(a, lerp(2.4, 0.62, wide) + 0.3 * r()).normalize()
    g.card({
      foot: around(a).multiplyScalar(0.05).setY(-0.03),
      along,
      face: V().crossVectors(V().crossVectors(along, up), along).normalize().add(jitter(r, 0.35)),
      length,
      width: length * (near ? 0.3 : 0.36),
      sprite: t.sprite,
      cell: r() < 0.5 ? 0 : 1,
      rows: near ? 5 : 3,
      droop: lerp(0.2, 0.52, wide),
      fold: 0.25,
      heart: V(0, -0.25, 0),
      round: 0.35,
      shade: (p) => clamp(0.24 + 0.55 * (p.y / t.tall) + 0.4 * (Math.hypot(p.x, p.z) / t.reach), 0.2, 1),
      mood: r(),
      sway: 1,
    })
  }
}

const habits = { crown, conifer, shrub, mound, fronds }
/** The modelled plant with its foot at the origin. `near` is the full
 * model, otherwise the lighter one with the same limbs and leaf masses. */
export function grow(species: Species, variant: number, near: boolean) {
  const g = new Growth()
  habits[traits[species].habit](g, species, variant % variants, near)
  const geo = g.build(`${species} ${variant} ${near ? 'near' : 'middle'}`)
  geo.computeBoundingBox()
  geo.computeBoundingSphere()
  return geo
}

/** Mountain pine that creeps over the stones: limbs run out along the
 * ground and turn up at the ends. Two units across, one high. */
export function creeper() {
  const g = new Growth()
  const r = sequence(611)
  for (let i = 0; i < 11; i++) {
    const a = i * 2.399963 + 0.4 * r()
    const wide = Math.sqrt((i + 0.4) / 11)
    const at = (k: number) => V(Math.cos(a) * wide * 0.8 * k, 0.06 + 0.5 * k * k, Math.sin(a) * wide * 0.8 * k)
    for (let j = 0; j < 4; j++) {
      const k = 0.4 + 0.2 * j
      const foot = at(k)
      const lean = lerp(1.5, 0.75, wide) + 0.5 * (r() - 0.5)
      const swing = a + (j % 2 ? 1 : -1) * (0.2 + 0.8 * r())
      const along = around(swing, lean).normalize()
      const length = (0.52 + 0.26 * r()) * lerp(1.12, 0.8, wide)
      g.card({
        foot: foot.addScaledVector(along, -0.08),
        along,
        face: around(swing + 1.2 * (r() - 0.5), 0.7).normalize(),
        length,
        width: length * 0.62,
        sprite: 'spruce',
        cell: r() < 0.5 ? 0 : 1,
        rows: 1,
        heart: V(foot.x * 0.4, -0.3, foot.z * 0.4),
        round: 0.62,
        shade: (p) => clamp(0.2 + 0.7 * p.y + 0.2 * Math.hypot(p.x, p.z), 0.18, 1),
        mood: r(),
        sway: 0.5,
        mirror: r() < 0.5,
      })
    }
  }
  return g.build('mountain pine')
}
