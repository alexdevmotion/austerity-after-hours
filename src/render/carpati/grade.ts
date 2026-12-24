import type { Object3D } from 'three'
import { elevation } from '../../carpati/terrain.ts'
import type { Point, Pose } from '../../world.ts'

/** Both mountain corners. Everywhere else is level. */
const hilly = (p: Point, edge: number) => (p.x < -edge && p.z < -edge) || (p.x > 520 && p.z < -400)

/** Physics, shots and doorway clearances all use metres above the
 * local surface. Only translate to world altitude at the render boundary. */
export const groundY = ({ x, z }: Point) => elevation(x, z)

type Chassis = Pose & { w: number; d: number }
export function axlePlane(car: Chassis) {
  const { x, z, yaw } = car
  const forward = Math.sin(yaw),
    along = Math.cos(yaw)
  const half = Math.max(1, car.d * 0.303),
    track = car.w * 0.422
  const dx = half * forward,
    dz = half * along,
    rx = track * along,
    rz = -track * forward
  const fl = elevation(x - dx - rx, z - dz - rz),
    fr = elevation(x - dx + rx, z - dz + rz)
  const bl = elevation(x + dx - rx, z + dz - rz),
    br = elevation(x + dx + rx, z + dz + rz)
  const pitch = Math.atan(Math.max(-0.37, Math.min(0.37, (fl + fr - bl - br) / (4 * half))))
  const bank = Math.atan(Math.max(-0.32, Math.min(0.32, (fr + br - fl - bl) / (4 * track))))
  const center = groundY(car)
  return { pitch, bank, y: center + Math.max(-0.09, Math.min(0.11, (fl + fr + bl + br) * 0.25 - center)) }
}

/** Fit one plane through the four tyres. Bound the heave so that a tyre
 * hanging out over a dam or viaduct cannot pull the whole car through it. */
export function sitOnRoad(root: Object3D, car: Chassis, offset: number, roll = 0) {
  if (!hilly(car, 602)) {
    root.position.set(car.x, offset, car.z)
    root.rotation.set(0, car.yaw, roll, 'YXZ')
    return
  }
  const p = axlePlane(car)
  root.position.set(car.x, p.y + offset, car.z)
  root.rotation.set(p.pitch, car.yaw, p.bank + roll, 'YXZ')
}

export function followRoad(p: Point, yaw: number) {
  if (!hilly(p, 596)) return 0
  const dx = 5 * Math.sin(yaw),
    dz = 5 * Math.cos(yaw)
  const rise = elevation(p.x - dx, p.z - dz) - elevation(p.x + dx, p.z + dz)
  return Math.atan(Math.max(-0.19, Math.min(0.19, rise * 0.1)))
}

/** Keep the orbit clear of a hillside without pushing the target off screen.
 * The arm already handles local roofs, trees and railings. */
export function clearSlope(p: Point, y: number, eye: Point & { y: number; pitch: number }) {
  if (!hilly(p, 590)) return
  const dx = eye.x - p.x,
    dz = eye.z - p.z,
    span = Math.hypot(dx, dz)
  if (span < 0.06) return
  const base = y + eye.y + span * Math.tan(eye.pitch) * -1
  let rise = 0
  for (let f = 0.25; f <= 1; f += 0.25) {
    const ground = elevation(p.x + dx * f, p.z + dz * f) + 0.28
    rise = Math.max(rise, (ground - base) / f - (y + eye.y - base))
  }
  if (rise > 0) {
    eye.y += rise
    eye.pitch = Math.atan(Math.tan(eye.pitch) + rise / span)
  }
}
