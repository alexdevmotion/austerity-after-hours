// Measures the metal under every badge of the baked bodies and writes
// src/models/vehicles/emblems/seats.ts. Run it again after a bake:
//   node --experimental-transform-types --no-warnings scripts/vehicles/seats.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import * as T from 'three'

const vehicles = new URL('../../src/models/vehicles/', import.meta.url)
const load = (path) => import(new URL(path, vehicles))
const { Packet } = await load('bodies/unpack.ts')
const { cardOf } = await load('bodies/roster.ts')
const { mounted } = await load('emblems/wear.ts')
const { styles } = await load('emblems/roster.ts')
const { bend, pose } = await load('emblems/stand.ts')
const { drawEmblem } = await load('emblems/index.ts')
await Packet.ready

const reach = 0.06

/** The triangles of a piece near a badge, in the badge's own frame. */
function under(piece, inverse, box) {
  const at = new Float32Array(piece.position.length),
    v = new T.Vector3()
  for (let i = 0; i < at.length; i += 3) v.fromArray(piece.position, i).applyMatrix4(inverse).toArray(at, i)
  const found = []
  for (let t = 0; t < piece.index.length; t += 3) {
    const [a, b, c] = [piece.index[t] * 3, piece.index[t + 1] * 3, piece.index[t + 2] * 3]
    const out = (k, low, high) =>
      Math.min(at[a + k], at[b + k], at[c + k]) > high || Math.max(at[a + k], at[b + k], at[c + k]) < low
    if (out(0, box.min.x, box.max.x) || out(1, box.min.y, box.max.y) || out(2, -0.1, reach)) continue
    found.push([at[a], at[a + 1], at[a + 2], at[b], at[b + 1], at[b + 2], at[c], at[c + 1], at[c + 2]])
  }
  return found
}
/** Height of the outermost metal below a point of the badge. */
function height(triangles, x, y) {
  let best
  for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of triangles) {
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if (Math.abs(d) < 1e-14) continue
    const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d,
      w = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d
    if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue
    const z = u * az + w * bz + (1 - u - w) * cz
    if (z < reach && (best === undefined || z > best)) best = z
  }
  return best
}
/** Up to `most` points of the badge's foot. */
export function foot(geometry, most) {
  const p = geometry.getAttribute('position'),
    points = []
  for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0.0012) points.push([p.getX(i), p.getY(i)])
  const step = Math.max(1, points.length / most)
  return Array.from({ length: Math.min(most, points.length) }, (_, i) => points[Math.floor(i * step)])
}
/** Loose letters follow a curve. Small castings and plates are stiff, and a
 * plate betrays itself by one large facet. */
function loose(geometry) {
  const p = geometry.getAttribute('position'),
    order = geometry.index,
    { min, max } = geometry.boundingBox
  if (max.x - min.x < 0.1) return false
  const span = (t, get) => {
    const v = [0, 1, 2].map((k) => get.call(p, order ? order.getX(t + k) : t + k))
    return Math.max(...v) - Math.min(...v)
  }
  for (let t = 0; t < (order ?? p).count; t += 3)
    if (span(t, p.getX) > (max.x - min.x) * 0.4 && span(t, p.getY) > (max.y - min.y) * 0.4) return false
  return true
}
/** A stiff plate also has to clear a panel that bulges below its middle, and
 * rests on grille bars too thin to pass below its corners. */
function middle({ min, max }) {
  const share = max.x - min.x > 2.5 * (max.y - min.y) ? 0.43 : 0.25,
    [w, h] = [max.x - min.x, max.y - min.y]
  return Array.from({ length: 119 }, (_, i) => [
    (min.x + max.x) / 2 + ((i % 7) / 3 - 1) * share * w,
    (min.y + max.y) / 2 + (Math.floor(i / 7) / 8 - 1) * share * h,
  ])
}
function solve(rows, values, weights) {
  const n = rows[0].length
  const m = Array.from({ length: n }, (_, i) => [
    ...Array.from({ length: n }, (_, j) => rows.reduce((s, r) => s + r[i] * r[j], 0) + (i === j ? weights[i] : 0)),
    rows.reduce((s, r, k) => s + r[i] * values[k], 0),
  ])
  for (let i = 0; i < n; i++) {
    const pivot = m.slice(i).reduce((best, r, k) => (Math.abs(r[i]) > Math.abs(m[best][i]) ? i + k : best), i)
    ;[m[i], m[pivot]] = [m[pivot], m[i]]
    for (let j = 0; j < n; j++)
      if (j !== i) for (let k = n, f = m[j][i] / m[i][i]; k >= i; k--) m[j][k] -= f * m[i][k]
  }
  return m.map((r, i) => r[n] / r[i])
}
const round = (v) => +v.toFixed(5)

/** The surface z = f(x, y) a badge must follow. A grille offers only its
 * bars, so whatever lies well below the outermost metal does not count. */
function fit({ points, heights, bends }, curved) {
  const hits = points.map(([x, y], i) => ({ x, y, z: heights[i] })).filter((h) => h.z !== undefined)
  if (hits.length < 3) return
  const levels = hits.map((h) => h.z).sort((a, b) => b - a),
    top = levels[curved && bends ? Math.floor(hits.length * 0.06) : 0]
  // Across bars and ledges a badge lies flat on the outermost of them.
  const flat = [round(levels.find((z) => z < top + 0.015))]
  const metal = hits.filter((h) => Math.abs(h.z - top) < 0.013)
  const wide = (list) => Math.max(...list.map((h) => h.x)) - Math.min(...list.map((h) => h.x))
  if (!curved || metal.length < 12 || metal.length < points.length * 0.6 || wide(metal) < wide(hits) * 0.8)
    return flat
  const size = wide(hits) / 2
  const row = ({ x, y }) =>
    [1, x / size, y / size, (x / size) ** 2, (x * y) / size ** 2, (y / size) ** 2].slice(0, bends ? 6 : 3)
  const c = solve(
    metal.map(row),
    metal.map((h) => h.z),
    [0, 1e-3, 1e-2, 1e-2, 0.1, 0.1]
  )
  const seat = c.map((v, i) => round(v / size ** [0, 1, 1, 2, 2, 2][i]))
  const deep = Math.max(...metal.map((h) => h.z - bend(seat, h.x, h.y)))
  if (deep > (bends ? 0.0015 : 0.004)) return flat
  if (!bends) seat[0] = round(seat[0] + Math.max(0, deep - 0.0003))
  return seat
}

/** Largest distances, in metres, of the badge's foot above and below the metal. */
export function gaps(points, heights, seat) {
  const off = points.flatMap(([x, y], i) => (heights[i] === undefined ? [] : [bend(seat, x, y) - heights[i]]))
  return { over: Math.max(...off), under: -Math.min(...off), air: 1 - off.length / points.length }
}

export function* measure() {
  const opened = new Map()
  const open = (file, names) => {
    if (!opened.has(file)) {
      const packet = new Packet(readFileSync(file))
      opened.set(file, names.map((n) => packet.piece(n)).filter(Boolean))
    }
    return opened.get(file)
  }
  for (const style of styles) {
    const card = cardOf(style)
    if (!card) continue
    const near = new URL(`bodies/${card.master}.glb`, vehicles),
      street = new URL(`bodies/${card.master}.street.glb`, vehicles)
    if (!existsSync(near) || !existsSync(street)) continue
    for (const badge of mounted(style, card)) {
      const inverse = pose(badge.socket, ...(badge.shift ?? [])).invert()
      const look = (fine, pieces, most) => {
        const geometry = drawEmblem(badge.name, fine),
          points = foot(geometry, most)
        geometry.computeBoundingBox()
        const bends = loose(geometry)
        if (!bends) points.push(...middle(geometry.boundingBox))
        const metal = pieces.flatMap((p) => under(p, inverse, geometry.boundingBox))
        return { points, heights: points.map(([x, y]) => height(metal, x, y)), bends }
      }
      yield {
        ...badge,
        style,
        master: card.master,
        near: look(true, open(near.pathname, ['body', 'body_down']), 90),
        street: look(false, open(street.pathname, ['street', 'street_down']), 40),
      }
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const seats = {}
  for (const b of measure()) {
    const near = fit(b.near, true),
      street = fit(b.street, false)
    const mm = (v) => (v * 1000).toFixed(1).padStart(6)
    const g = near && gaps(b.near.points, b.near.heights, near)
    console.log(
      String(b.style).padStart(2),
      b.master.padEnd(13),
      b.key.padEnd(15),
      b.name.padEnd(16),
      g
        ? `moved ${mm(near[0])}  over ${mm(g.over)}  under ${mm(g.under)}  air ${Math.round(g.air * 100)}%`
        : 'NO METAL',
      { 1: 'level', 3: 'plane', 6: 'bent' }[near?.length] ?? ''
    )
    if (near) (seats[b.style] ??= {})[b.key] = [near, street?.[0] ?? near[0]]
  }
  const rows = Object.entries(seats).map(
    ([style, set]) =>
      `  ${style}: {\n${Object.entries(set)
        .map(([key, [near, street]]) => `    ${key}: { near: [${near.join(', ')}], street: ${street} },`)
        .join('\n')}\n  },`
  )
  writeFileSync(
    new URL('emblems/seats.ts', vehicles),
    `// Written by scripts/vehicles/seats.mjs. Run it again after a bake.
/** How the metal under a badge lies: height, two slopes, three curves. */
export type Seat = { near: number[]; street: number }

export const seats: Record<number, Record<string, Seat>> = {
${rows.join('\n')}
}
`
  )
}
