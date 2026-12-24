import { borgoElevation, borgoBedrock, borgoLine, bridge, strait } from '../../borgo/terrain.ts'
import { surface, type Vec } from '../../city/batch.ts'
import type { Enamel } from '../carpati/land/enamel.ts'
import { bar, onLine, paint, type Yard } from './furniture.ts'

/** The viaduct over Colibița brook: three arches of coursed stone, built
 * for carts in 1902 and still the soundest thing on the road. */
export function viaduct(site: Yard) {
  const g = site.batch('Viaductul', 460)
  const { s, half } = bridge
  const wall = 5.25,
    inner = 4.78
  const deck = borgoLine.at(s).y
  const reach = 4.35,
    crown = deck - 1.35,
    spring = crown - reach
  const centres = [-10.7, 0, 10.7]
  const arch = (d: number) => centres.find((c) => Math.abs(d - c) < reach)
  const soffit = (d: number, c: number) => spring + Math.sqrt(Math.max(0, reach ** 2 - (d - c) ** 2))
  const point = (d: number, r: number, y: number): Vec => {
    const p = borgoLine.at(s + d, r)
    return [p.x, y, p.z]
  }
  // Break the faces exactly at every springing, then evenly between.
  // The outermost pieces are wing walls, buried in the embankment.
  const cuts = [-half - 6, -half]
  for (const c of centres) for (let i = 0; i <= 10; i++) cuts.push(c - reach * Math.cos((i * Math.PI) / 10))
  cuts.push(half, half + 6)
  g.surface = surface.brick
  cuts.slice(1).forEach((b, i) => {
    const a = cuts[i],
      c = arch((a + b) / 2)
    for (const side of [-1, 1]) {
      const foot = (d: number) => {
        if (c !== undefined) return soffit(d, c)
        const q = borgoLine.at(s + d, side * wall)
        return Math.min(borgoBedrock(q.x, q.z), deck - 1) - 1.6
      }
      const low = Math.min(foot(a), foot(b))
      const [u, v] = c === undefined ? [low, low] : [foot(a), foot(b)]
      const top = (d: number) => borgoLine.at(s + d).y + (Math.abs(a + b) > 2 * half ? -0.16 : 0.1)
      g.quad(
        point(a, side * wall, u),
        point(b, side * wall, v),
        point(b, side * wall, top(b)),
        point(a, side * wall, top(a)),
        paint.lime,
        undefined,
        side > 0 ? 0.92 : 0.8
      )
    }
    if (c === undefined) return
    const ya = soffit(a, c),
      yb = soffit(b, c)
    g.quad(
      point(a, -wall, ya),
      point(b, -wall, yb),
      point(b, wall, yb),
      point(a, wall, ya),
      paint.lime,
      undefined,
      0.42
    )
  })
  // Piers, battered at the foot, and the cutwaters that split the brook.
  for (const c of centres)
    for (const e of [-1, 1]) {
      const d = c + e * reach
      const p = borgoLine.at(s + d)
      const base = Math.min(borgoBedrock(p.x, p.z), spring) - 3
      g.quad(
        point(d, -wall, base),
        point(d, wall, base),
        point(d, wall, spring),
        point(d, -wall, spring),
        paint.lime,
        undefined,
        0.5
      )
    }
  for (const d of [-5.35, 5.35])
    for (const side of [-1, 1]) {
      const q = borgoLine.at(s + d, side * (wall + 1))
      const base = Math.min(borgoBedrock(q.x, q.z), spring) - 2
      const nose = (y: number) => point(d, side * (wall + 1.2), y)
      const top = spring - 1.6
      for (const e of [-1, 1]) {
        g.surface = surface.brick
        g.quad(
          point(d + e, side * wall, base),
          nose(base),
          nose(top),
          point(d + e, side * wall, top),
          paint.lime,
          undefined,
          e > 0 ? 0.94 : 0.72
        )
        g.surface = surface.render
        g.quad(
          point(d + e, side * wall, top),
          nose(top),
          point(d, side * wall, top + 1.3),
          point(d, side * wall, top + 1.3),
          0xb7b1a1
        )
      }
      site.solids.push({ x: q.x, z: q.z, w: 2.6, d: 2.1, yaw: q.yaw, height: 9, kind: 'concrete' })
    }
  // Dressed stone: voussoirs, a string course and the coping.
  g.surface = surface.render
  for (const c of centres)
    for (const side of [-1, 1])
      for (let i = 0; i < 17; i++) {
        const t0 = (Math.PI * i) / 17,
          t1 = (Math.PI * (i + 0.92)) / 17
        const at = (t: number, out: number) =>
          point(c - Math.cos(t) * (reach + out), side * (wall + 0.06), spring + Math.sin(t) * (reach + out))
        g.quad(at(t0, 0), at(t1, 0), at(t1, 0.55), at(t0, 0.55), i % 2 ? 0xaaa392 : 0x9a9484)
      }
  const n = 17
  for (let i = 0; i < n; i++) {
    const a = s - half + (2 * half * i) / n,
      b = a + (2 * half) / n
    for (const side of [-1, 1]) {
      const r = side * ((wall + inner) / 2)
      g.surface = surface.brick
      bar(g, borgoLine, a, b, r, 0.46, wall - inner, 0.94, paint.lime)
      g.surface = surface.render
      bar(g, borgoLine, a, b, r, 0.98, wall - inner + 0.14, 0.14, 0xb7b1a1)
      bar(g, borgoLine, a, b, side * (wall + 0.06), -0.12, 0.22, 0.2, 0xb7b1a1)
    }
  }
  for (const side of [-1, 1])
    for (const [a, b] of [
      [-half, 0],
      [0, half],
    ]) {
      const u = borgoLine.at(s + a, side * 5),
        v = borgoLine.at(s + b, side * 5)
      site.solids.push({
        x: (u.x + v.x) / 2,
        z: (u.z + v.z) / 2,
        w: 0.5,
        d: Math.hypot(u.x - v.x, u.z - v.z) + 0.1,
        yaw: Math.atan2(u.x - v.x, u.z - v.z),
        height: 1.05,
        kind: 'concrete',
      })
    }
}

/** The concrete bridge from the capital: red pickets between cast posts, and
 * the black and white kerbs every county paints before an official visit. */
export function straitBridge(site: Yard, labels: Enamel) {
  const g = site.batch('Podul Bârgăului', 520),
    fine = site.batch('Podul Bârgăului / balustradă', 170, false)
  const from = strait.start - 400,
    to = strait.end - 400,
    r = strait.half
  const n = Math.round((to - from) / 4)
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / n,
      b = from + ((to - from) * (i + 1)) / n
    for (const side of [-1, 1]) {
      bar(g, borgoLine, a, b, side * (r - 0.12), 0.1, 0.9, 0.34, paint.concrete)
      for (let k = 0; k < 2; k++)
        bar(
          fine,
          borgoLine,
          a + k * 2,
          a + k * 2 + 2,
          side * (r - 0.6),
          0.115,
          0.1,
          0.33,
          k ? paint.black : paint.white
        )
      const rail = side * (r + 0.12)
      bar(g, borgoLine, a, b, rail, 1.12, 0.12, 0.09, paint.red)
      bar(fine, borgoLine, a, b, rail, 0.4, 0.07, 0.06, paint.red)
      const [x, y, z] = onLine(borgoLine, a, rail, 0)
      g.box(x, y + 0.6, z, 0.3, 1.3, 0.34, 0xa5a297)
      for (let k = 1; k < 16; k++) {
        const low = onLine(borgoLine, a + ((b - a) * k) / 16, rail, 0.4)
        fine.strut(low, [low[0], low[1] + 0.7, low[2]], 0.021, paint.red)
      }
      // Box girder and deck edge.
      bar(g, borgoLine, a, b, side * (r - 0.4), -0.34, 1.8, 0.56, 0x7f7d75)
      bar(g, borgoLine, a, b, side * 2.6, -0.95, 0.7, 1.1, 0x6f6e68)
    }
    const A = onLine(borgoLine, a, -r, -0.6),
      B = onLine(borgoLine, b, -r, -0.6),
      C = onLine(borgoLine, b, r, -0.6),
      D = onLine(borgoLine, a, r, -0.6)
    g.quad(A, B, C, D, 0x54534e, undefined, 0.5)
  }
  for (let s = from + 14; s < to - 4; s += 19) {
    const p = borgoLine.at(s)
    g.frame(p.x, p.z, p.yaw)
    const top = p.y - 1.1
    if (top > 0.2)
      for (const u of [-2.6, 2.6]) {
        g.box(u, top / 2 - 1.5, 0, 0.95, top + 3, 1.15, 0x7b7a72)
        g.box(u, 0.12, 0, 1.5, 0.5, 1.9, 0x5a5c55)
      }
    g.box(0, Math.max(0.1, top - 0.1), 0, 7.6, 0.5, 1.3, 0x807e76, true)
  }
  g.frame()
  for (const side of [-1, 1])
    site.solids.push({
      x: 984 + side * (r + 0.12),
      z: -(strait.start + strait.end) / 2,
      w: 0.24,
      d: to - from + 1,
      height: 1.2,
      kind: 'metal',
    })
  const y = borgoElevation(984, -strait.end - 6)
  labels.add(990.6, y + 2.3, -strait.end - 7, 0, 2.7, 0.62, 'JUD. BISTRIȚA-NĂSĂUD', '#f4efe0', '#21508c')
  g.surface = surface.metal
  for (const u of [-1.1, 1.1]) g.box(990.6 + u, y + 1.25, -strait.end - 7.06, 0.08, 2.5, 0.08, paint.steel)
}
