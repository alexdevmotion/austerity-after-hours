import { deckAt, floors, heightOf, inboard, level, solids, type Box, type Floor } from './plan.ts'

const near: Box[] = [],
  plates: Floor[] = []
const { min, max } = Math
/** Ribs and pipes stand this far in from the plating. */
const lining = 0.32

/** How far a lens of radius `r` can draw back from a point in the ship's
 * frame along a unit direction before it meets steel, a deck, the shell or
 * the water. A lens that starts inside the hull stays inside. */
export function boom(
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  reach: number,
  r = 0.15
) {
  const x0 = min(x, x + dx * reach) - r,
    x1 = max(x, x + dx * reach) + r,
    y0 = min(y, y + dy * reach) - r,
    y1 = max(y, y + dy * reach) + r,
    z0 = min(z, z + dz * reach) - r,
    z1 = max(z, z + dz * reach) + r
  near.length = plates.length = 0
  for (const b of solids)
    if (!b.open && b.x0 < x1 && b.x1 > x0 && b.y0 < y1 && b.y1 > y0 && b.z0 < z1 && b.z1 > z0) near.push(b)
  for (const f of floors) if (f.x0 < x1 && f.x1 > x0 && f.z0 < z1 && f.z1 > z0) plates.push(f)
  const side = y > deckAt(x) ? 0 : inboard(x, y, z) > 0 ? 1 : -1
  const step = 0.06
  for (let d = step; d <= reach; d += step)
    if (meets(x + dx * d, y + dy * d, z + dz * d, r, side)) return max(0, d - step * 1.5)
  return reach
}
function meets(x: number, y: number, z: number, r: number, side: number) {
  if (y < level.water + r + 0.08) return true
  for (const b of near)
    if (x > b.x0 - r && x < b.x1 + r && y > b.y0 - r && y < b.y1 + r && z > b.z0 - r && z < b.z1 + r) return true
  for (const f of plates) {
    if (x < f.x0 - r || x > f.x1 + r || z < f.z0 - r || z > f.z1 + r) continue
    const top = heightOf(f, x, z)
    if (y < top + r && y > top - f.t - r && (!f.sheer || inboard(x, top - 0.4, z) > -r)) return true
  }
  if (y > deckAt(x) + r) return false
  const depth = inboard(x, y, z)
  return side > 0 ? depth < r + lining : depth > -r
}
