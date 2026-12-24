import * as T from 'three'
import type { Limb, Solver } from '../summer/play.ts'
import { shoePitch } from '../summer/canvas.ts'

/** Two hands and two feet in metres in the frame of the root: right is +X,
 * ahead is −Z and the floor is 0. Index 0 is the left side. */
export type Reach = { x: number; y: number; z: number; weight: number; px: number; py: number; pz: number }
export const hand = (x: number, y: number, z: number, px = 0, py = -0.6, pz = 0.5): Reach => ({
  x,
  y,
  z,
  weight: 1,
  px,
  py,
  pz,
})
export function mix(out: Reach, to: Reach, k: number) {
  for (const key of ['x', 'y', 'z', 'weight', 'px', 'py', 'pz'] as const) out[key] += (to[key] - out[key]) * k
  return out
}
const euler = new T.Euler()
/** Wrist at a point, with the elbow bent towards the pole. */
export function arm(actor: T.Object3D, limb: Limb, solver: Solver, h: Reach) {
  const { scale, position } = actor
  solver.point.set((position.x - h.x) / scale.x, (h.y - position.y) / scale.y, (position.z - h.z) / scale.z)
  solver.pole.set(-h.px, h.py, -h.pz)
  solver.solve(limb.arm, h.weight, false)
}
/** Sole on the floor `y` metres up, toes turned out by `yaw`. */
export function sole(
  actor: T.Object3D,
  limb: Limb,
  solver: Solver,
  side: 0 | 1,
  x: number,
  y: number,
  z: number,
  yaw = 0,
  heel = 0
) {
  const { scale, position } = actor
  const s = side ? -1 : 1
  solver.point.set(
    (position.x - x) / scale.x,
    (y + 0.103 * scale.y - position.y) / scale.y,
    (position.z - z) / scale.z
  )
  solver.pole.set(s * 0.12, 0.1, 1)
  solver.foot.setFromEuler(euler.set(shoePitch + heel, s * yaw, Math.PI, 'YXZ'))
  solver.solve(limb.leg, 1, true)
}
