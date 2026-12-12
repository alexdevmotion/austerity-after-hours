export type Point = { x: number; z: number }
export type Box = Point & { w: number; d: number }
export const pos = (x: number, z: number): Point => ({ x, z })
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export const forward = (yaw: number, d: number) => pos(-Math.sin(yaw) * d, -Math.cos(yaw) * d)
export const offset = (a: Point, b: Point) => pos(a.x + b.x, a.z + b.z)
export const afi = (x: number, z: number) => pos(x - 300, z + 200)
export const start = afi(10.3, 34)
export const garage = afi(5.8, 24)
export const sites = {
  brief: afi(14, 26),
  server: afi(14, 17),
  alex: pos(-210, -50),
  nicu: pos(110, -135),
  tower: pos(-189, -165),
  gate: afi(15, 26),
  lift: afi(26, 26),
  desk: afi(26, 26),
  down: afi(19, 26),
}
export const kiosks = [pos(-310, 165), pos(32, 310), pos(289, 240), pos(310, -263), pos(-341, -310), pos(-85, 110)]
export const race = [
  pos(0, 200),
  pos(200, 200),
  pos(200, 0),
  pos(300, 0),
  pos(300, -300),
  pos(0, -300),
  pos(0, 200),
]
export function district({ x, z }: Point) {
  if (x < -180 && z > 90) return 'Cotroceni'
  return z < -225
    ? x < 0
      ? 'Gara de Nord'
      : 'Dorobanți'
    : z > 225
      ? x < 0
        ? 'Cotroceni'
        : 'Tineretului'
      : x < -150
        ? 'Piața Victoriei'
        : x > 150
          ? 'Obor'
          : z < -80
            ? 'Universitate'
            : z > 80
              ? 'Piața Unirii'
              : 'Lipscani'
}
export function overlaps(p: Point, r: number, b: Box) {
  return Math.max(Math.abs(p.x - b.x) - b.w / 2, 0) ** 2 + Math.max(Math.abs(p.z - b.z) - b.d / 2, 0) ** 2 < r * r
}
export function blocked(p: Point, r: number, solids: Box[]) {
  return Math.max(Math.abs(p.x), Math.abs(p.z)) + r > 411 || solids.some((b) => overlaps(p, r, b))
}
// Three circles approximate the full car footprint, including its bumpers when rotating.
export function carBlocked(p: Point, yaw: number, solids: Box[]) {
  const end = forward(yaw, 1.31)
  return (
    blocked(p, 0.94, solids) ||
    blocked(offset(p, end), 0.87, solids) ||
    blocked(pos(p.x - end.x, p.z - end.z), 0.87, solids)
  )
}
export function street(p: Point) {
  const x = Math.round(p.x / 100) * 100,
    z = Math.round(p.z / 100) * 100
  return Math.abs(x - p.x) < Math.abs(z - p.z) ? pos(x, p.z) : pos(p.x, z)
}
// Enumerate both ends of each street segment. Prefer a short route that starts
// in the direction of travel when there are two equally good Manhattan paths.
export function route(from: Point, to: Point, yaw: number) {
  const a = street(from),
    b = street(to)
  const ends = (p: Point) =>
    [Math.floor, Math.ceil].map((f) =>
      pos(clamp(f(p.x / 100) * 100, -400, 400), clamp(f(p.z / 100) * 100, -400, 400))
    )
  let best: Point[] = [],
    score = Infinity
  function consider(path: Point[]) {
    const points = path.filter((p, i) => !i || distance(p, path[i - 1]) > 0.01)
    let cost = 0
    for (let i = 1; i < points.length; i++) {
      const current = points[i],
        prev = points[i - 1],
        len = distance(prev, current)
      if (i === 1) cost += 12 * (1 - Math.cos(yaw - Math.atan2(prev.x - current.x, prev.z - current.z)))
      cost += len
    }
    if (cost < score) {
      score = cost
      best = points
    }
  }
  if (a.x === b.x || a.z === b.z) consider([a, b])
  for (const s of ends(a))
    for (const e of ends(b)) {
      consider([a, s, pos(s.x, e.z), e, b])
      consider([a, s, pos(e.x, s.z), e, b])
    }
  return [from, ...best, to]
}
export const pathLength = (path: Point[]) => path.slice(1).reduce((sum, p, i) => sum + distance(path[i], p), 0)
