import * as T from 'three'
import { passAt, passLength, terraces, arch, tunnel, turnbacks } from '../../../carpati/terrain.ts'
import { viaducts } from '../../../carpati/terrain/field.ts'
import { monument } from './monument.ts'
import type { Box } from '../../../world.ts'

export type Edge = { a: number; b: number; r: number; type: 'deck' | 'rail' | 'concrete' | 'dam' }
const forecourts = Object.values(terraces)
export function lineProtection() {
  const edges: Edge[] = [],
    solids: Box[] = [],
    overhangs: T.Box3[] = []
  function run(a: number, b: number, r: number, type: Edge['type']) {
    const n = Math.ceil((b - a) / (type === 'deck' ? 24 : 10))
    for (let i = 0; i < n; i++) {
      const lo = a + ((b - a) * i) / n,
        hi = a + ((b - a) * (i + 1)) / n,
        p = passAt(lo, r),
        q = passAt(hi, r)
      const dx = p.x - q.x,
        dz = p.z - q.z
      edges.push({ a: lo, b: hi, r, type })
      solids.push({
        x: (p.x + q.x) / 2,
        z: (p.z + q.z) / 2,
        yaw: Math.atan2(dx, dz),
        w: type === 'rail' ? 0.27 : 0.41,
        d: Math.hypot(dx, dz) + 0.11,
        height: type === 'rail' ? 0.92 : 1.16,
        kind: type === 'rail' ? 'metal' : 'concrete',
      })
    }
  }
  for (const s of [-1, 1]) {
    run(15.8, 209, 10.48 * s, 'deck')
    run(passLength - 209, passLength - 15.8, 10.48 * s, 'deck')
    run(arch.start - 18, arch.end + 16, 8.48 * s, 'dam')
    for (const b of viaducts) run(b.start - 7, b.end + 7, 8.54 * s, 'concrete')
    // Guard the outside of curves and the exposed downhill side of each
    // hairpin. Leave both sides of the plazas and the trail exits open.
    for (let a = 218; a < passLength - 228; a += 9.5) {
      const m = a + 4.75
      if ((m > arch.start - 52 && m < arch.end + 37) || (m > tunnel.start - 33 && m < tunnel.end + 36)) continue
      if (forecourts.some((t) => Math.abs(t.s - m) < t.w * 0.5 + 41)) continue
      if (m > 4610 && m < 5172) continue
      if (viaducts.some((t) => m > t.start - 16 && m < t.end + 16)) continue
      const p = passAt(a),
        q = passAt(a + 9.5)
      const bend = Math.sin(q.yaw - p.yaw)
      const terrace = m > 5250 && m < 8600 && s * Math.sin(p.yaw) > 0.2
      const returnBend = turnbacks.some((t) => m > t.start - 35 && m < t.end + 35)
      const exposed = (Math.abs(bend) > 0.106 && s * bend > 0) || (returnBend && s * bend > 0)
      const ledge =
        (terrace && m % 290 > 21) ||
        (m > 2050 && m < 4280 && Math.abs(bend) > 0.021 && s * bend > 0 && m % 460 > 79)
      if (exposed || ledge) run(a, a + 9.5, 8.72 * s, returnBend || (m < 2200 && exposed) ? 'concrete' : 'rail')
    }
    const a = passAt(tunnel.start)
    solids.push({ x: a.x + 9.32 * s, z: a.z - 91, w: 2.08, d: 185, height: 7.8, kind: 'concrete' })
  }
  const p = passAt((tunnel.start + tunnel.end) * 0.5)
  function roof(x: number, w: number, y: number) {
    overhangs.push(new T.Box3(new T.Vector3(x - w / 2, y, p.z - 92), new T.Vector3(x + w / 2, 24, p.z + 92)))
  }
  roof(p.x, 11.4, 7.23)
  for (const s of [-1, 1]) roof(p.x + 7.13 * s, 2.88, 4.87)
  solids.push({ ...monument })
  return { edges, solids, overhangs }
}
