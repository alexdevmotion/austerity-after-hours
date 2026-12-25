import { specFor } from '../dynamics/specs.ts'
import type { Actor, Physics } from '../physics.ts'
import type { Pose } from '../world.ts'

/** Full braking of a driver in city traffic, the softest on any road, m/s². */
const braking = 11.8

/** Whether a moving car would reach a police car placed here before its driver
 * can stop. The player's car has only its tyres to stop it. `rolling` is the
 * speed at which the unit itself sets off. */
export function runDown(space: Physics, a: Actor, pose: Pose, rolling = 0) {
  return space.actors.some((b) => {
    if (b === a || !b.active || !b.motor || b.floor !== a.floor) return false
    const { x: vx, y: vz } = b.body.getLinearVelocity()
    const speed = Math.hypot(vx, vz)
    if (speed < 0.5) return false
    const fx = vx / speed,
      fz = vz / speed
    const dx = pose.x - b.x,
      dz = pose.z - b.z
    const cos = -Math.sin(pose.yaw) * fx - Math.cos(pose.yaw) * fz
    const sin = Math.sqrt(Math.max(0, 1 - cos * cos))
    const width = (Math.abs(cos) * a.w + sin * a.d) * 0.5,
      length = (Math.abs(cos) * a.d + sin * a.w) * 0.5
    const ahead = dx * fx + dz * fz
    if (ahead < 0 || Math.abs(dx * fz - dz * fx) > width + b.w * 0.5 + 0.2) return false
    const pace = rolling * Math.max(0, cos)
    const grip = b.reserved ? specFor(b.style).tread.grip * 9.81 : braking
    return speed > pace && ahead - length - b.d * 0.5 < 1.5 + (speed * speed - pace * pace) / (2 * grip)
  })
}
