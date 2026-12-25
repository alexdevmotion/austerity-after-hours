import { lots } from '../outer-capital.ts'
import { local, type Point, type Pose } from '../world.ts'

const flat = (x: number, depth: number, turn = 0): Pose => ({
  ...local(lots.alimentara, x, -depth),
  yaw: lots.alimentara.yaw + turn,
})
/** The only definition of the New Year's table at No. 16. `tableAt` is its
 * centre, `tableSpot` the clear floor where Ilie stands to put a dish down. */
export const tableAt = flat(4.95, 17.1)
export const tableSpot = flat(4.95, 18.95, Math.PI)
/** Goods are carried past the administrator's door at the foot of the stairs. */
export const hallway = flat(20.6, 17.6)
/** The stairs of Scara B and No. 16 itself, but not the shop next door. */
export function upstairs({ x, z }: Point) {
  const { alimentara: lot } = lots
  const c = Math.cos(lot.yaw),
    s = Math.sin(lot.yaw)
  const along = (x - lot.x) * c - (z - lot.z) * s,
    depth = -(x - lot.x) * s - (z - lot.z) * c
  return along > 1 && along < 24 && depth > 13 && depth < 29
}
