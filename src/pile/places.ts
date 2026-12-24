import { lots } from '../outer-capital.ts'
import { local, type Pose } from '../world.ts'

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
