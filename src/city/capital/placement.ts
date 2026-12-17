import type { Box, Point } from '../../world.ts'

export type Clearance = (p: Point, radius: number) => boolean

const cell = (x: number) => Math.floor(x / 32)
const key = (x: number, z: number) => x * 256 + z

/** Scenery is appended in construction order. Index only the additions
 * since the previous query, so a newly placed lamppost is already an
 * obstacle to the next tree. The index dies with the construction pass. */
export function placement(solids: Box[]): Clearance {
  const tiles = new Map<number, Box[]>()
  let count = 0
  return (p, r) => {
    for (; count < solids.length; count++) {
      const b = solids[count]
      if ((b.lift ?? 0) > 3) continue
      const c = Math.abs(Math.cos(b.yaw ?? 0)),
        s = Math.abs(Math.sin(b.yaw ?? 0))
      const halfX = (b.w * c + b.d * s) / 2,
        halfZ = (b.d * c + b.w * s) / 2
      for (let x = cell(b.x - halfX); x <= cell(b.x + halfX); x++)
        for (let z = cell(b.z - halfZ); z <= cell(b.z + halfZ); z++) {
          const k = key(x, z),
            list = tiles.get(k)
          if (list) list.push(b)
          else tiles.set(k, [b])
        }
    }
    // A rotated square can extend one half-diagonal outside its cell.
    const d = r * Math.SQRT2
    for (let x = cell(p.x - d); x <= cell(p.x + d); x++)
      for (let z = cell(p.z - d); z <= cell(p.z + d); z++) {
        const list = tiles.get(key(x, z))
        if (!list) continue
        for (const b of list) {
          const dx = p.x - b.x,
            dz = p.z - b.z
          if (!b.yaw) {
            if (Math.abs(dx) < r + b.w / 2 && Math.abs(dz) < r + b.d / 2) return false
          } else {
            const c = Math.cos(b.yaw),
              s = Math.sin(b.yaw)
            if (Math.abs(dx * c - dz * s) < r + b.w / 2 && Math.abs(dx * s + dz * c) < r + b.d / 2) return false
          }
        }
      }
    return true
  }
}
