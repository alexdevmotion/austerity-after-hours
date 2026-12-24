import { coast } from '../litoral.ts'
import { lots } from '../outer-capital.ts'
import type { Point } from '../world.ts'
import { floor, hall, inside, mat, mats } from '../legends/nadia/places.ts'

function lip(distance: number, height: number) {
  const t = Math.max(0, Math.min(1, 0.5 + distance * 4))
  return height * t * t * (3 - 2 * t)
}

/** The painted parquet, tourism office tiles and workshop apron all sit
 * above street level. Ease up their lips over one shoe length. */
export function boardRise(p: Point) {
  if (inside(p, -0.2)) {
    const edge = hall.w / 2 - Math.abs(p.x - hall.x)
    const soft = Math.min(p.x - mats.x0, mats.x1 - p.x, p.z - mats.z0, mats.z1 - p.z)
    return lip(edge, floor) + lip(soft, mat)
  }
  if (p.x > 990 && p.z > 750) {
    const dance = Math.min(8.71 - Math.abs(p.x - coast.dance.x), 8.27 - Math.abs(p.z - coast.dance.z))
    if (dance > -0.13) return lip(dance, 0.044)
    const holiday = Math.min(8.799 - Math.abs(p.x - coast.desk.x), 4.916 - Math.abs(p.z - coast.desk.z + 1.112))
    return lip(holiday, 0.043)
  }
  if (p.x < -650 && p.z > 260 && p.z < 322) {
    const gate = lots.factory
    return lip(Math.min(25.1 - Math.abs(p.z - gate.z), 16.07 - Math.abs(p.x - gate.x + 19.42)), 0.021)
  }
  return 0
}
