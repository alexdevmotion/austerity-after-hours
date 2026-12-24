import type { Knot } from '../carpati/terrain/line.ts'

/** Survey points as east, north and altitude in metres. The line is their
 * cubic B-spline, so bends and grades have no kinks between them. */
export type Peg = readonly [east: number, north: number, y: number]
const step = 4

const spline = (a: number, b: number, c: number, d: number, t: number) =>
  ((1 - t) ** 3 * a + (3 * t ** 3 - 6 * t * t + 4) * b + (-3 * t ** 3 + 3 * t * t + 3 * t + 1) * c + t ** 3 * d) /
  6

/** Even stations along the pegs. Reflecting the last pegs makes the line
 * begin and end exactly on them, without curvature. */
export function survey(pegs: readonly Peg[], y = (h: number, _x: number, _z: number) => h): Knot[] {
  const n = pegs.length
  const mirror = (a: Peg, b: Peg): Peg => [2 * a[0] - b[0], 2 * a[1] - b[1], 2 * a[2] - b[2]]
  const p = [mirror(pegs[0], pegs[1]), ...pegs, mirror(pegs[n - 1], pegs[n - 2])]
  const fine: { x: number; z: number; y: number; s: number }[] = []
  let s = 0
  for (let i = 0; i < n - 1; i++)
    for (let k = i ? 1 : 0; k <= 64; k++) {
      const t = k / 64,
        at = (a: 0 | 1 | 2) => spline(p[i][a], p[i + 1][a], p[i + 2][a], p[i + 3][a], t)
      const q = { x: at(0), z: -at(1), y: at(2), s: 0 }
      const last = fine[fine.length - 1]
      if (last) s += Math.hypot(q.x - last.x, q.z - last.z)
      q.s = s
      fine.push(q)
    }
  const count = Math.ceil(s / step)
  const pick = (d: number) => {
    let k = 1
    while (k < fine.length - 1 && fine[k].s < d) k++
    const a = fine[k - 1],
      b = fine[k],
      t = (d - a.s) / (b.s - a.s)
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t }
  }
  const nodes = Array.from({ length: count + 1 }, (_, i) => pick((s * i) / count))
  // Both ends are junctions of the city grid. Land on them to the bit.
  for (const [node, [e, m, h]] of [
    [nodes[0], pegs[0]],
    [nodes[count], pegs[n - 1]],
  ] as const)
    Object.assign(node, { x: e, z: -m, y: h })
  let along = 0
  return nodes.map((a, i) => {
    const l = nodes[Math.max(0, i - 1)],
      r = nodes[Math.min(count, i + 1)]
    if (i) along += Math.hypot(a.x - l.x, a.z - l.z)
    return { x: a.x, z: a.z, yaw: Math.atan2(l.x - r.x, l.z - r.z), y: y(a.y, a.x, a.z), s: along }
  })
}
