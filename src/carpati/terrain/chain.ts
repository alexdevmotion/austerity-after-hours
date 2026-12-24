import { passRoad, type Knot } from './line.ts'

export type Nearest = Knot & { right: number; distance: number }

/** Lookups along a surveyed line: by station, and by the closest point. */
export type Chain = {
  readonly length: number
  at(s: number, right?: number): Knot
  nearest(x: number, z: number): Nearest
}

export function chain(road: readonly Knot[]): Chain {
  const length = road[road.length - 1].s
  const segments = road.slice(1).map((b, i) => {
    const a = road[i],
      s = b.s - a.s
    return {
      a,
      dx: (b.x - a.x) / s,
      dz: (b.z - a.z) / s,
      dy: (b.y - a.y) / s,
      angle: Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) / s,
      s,
    }
  })

  function at(s: number, right = 0): Knot {
    s = Math.min(length, Math.max(0, s))
    let a = 0,
      b = segments.length
    while (a + 1 < b) {
      const c = (a + b) >> 1
      if (segments[c].a.s > s) b = c
      else a = c
    }
    const q = segments[a],
      d = s - q.a.s,
      yaw = q.a.yaw + q.angle * d
    return {
      s,
      yaw,
      x: q.a.x + q.dx * d + right * Math.cos(yaw),
      z: q.a.z + q.dz * d - right * Math.sin(yaw),
      y: q.a.y + q.dy * d,
    }
  }

  // For a square of radius r, a segment further than nearest + 2r at the
  // centre cannot be closest anywhere inside. Cache compact candidate lists
  // lazily so distant parts of the range cost nothing during city play.
  const cells = new Map<number, typeof segments>(),
    size = 32
  function candidates(x: number, z: number) {
    const i = Math.floor(x / size),
      j = Math.floor(z / size),
      key = i + j * 4096
    const cached = cells.get(key)
    if (cached) return cached
    const cx = (i + 0.5) * size,
      cz = (j + 0.5) * size
    let nearest = Infinity
    for (const a of road) {
      const d = (a.x - cx) ** 2 + (a.z - cz) ** 2
      if (d < nearest) nearest = d
    }
    const cutoff = (Math.sqrt(nearest) + size * Math.SQRT2 + 4.01) ** 2
    const picks = segments.filter((q) => (q.a.x - cx) ** 2 + (q.a.z - cz) ** 2 <= cutoff)
    cells.set(key, picks)
    return picks
  }
  function nearest(x: number, z: number): Nearest {
    let best = Infinity,
      seg = segments[0],
      along = 0
    for (const q of candidates(x, z)) {
      const dx = x - q.a.x,
        dz = z - q.a.z
      const t = Math.max(0, Math.min(q.s, dx * q.dx + dz * q.dz))
      const d = (dx - q.dx * t) ** 2 + (dz - q.dz * t) ** 2
      if (d < best) {
        best = d
        seg = q
        along = t
      }
    }
    const a = seg.a,
      yaw = a.yaw + along * seg.angle,
      cx = a.x + seg.dx * along,
      cz = a.z + seg.dz * along
    return {
      x: cx,
      z: cz,
      y: a.y + seg.dy * along,
      s: a.s + along,
      yaw,
      right: (x - cx) * Math.cos(yaw) - (z - cz) * Math.sin(yaw),
      distance: Math.sqrt(best),
    }
  }
  return { length, at, nearest }
}

const pass = chain(passRoad)
export const passAt = pass.at
export const nearestPass = pass.nearest
