import { distance, type Point, type Pose } from '../world.ts'

/** Allow for the chase camera trailing the player, including the rear
 * view. Use the actual view yaw even while the player looks sideways. */
export function offCamera(camera: Pose, spawn: Point, motor: boolean) {
  const d = distance(camera, spawn)
  if (d > (motor ? 156 : 98)) return true
  const along = (camera.x - spawn.x) * Math.sin(camera.yaw) + (camera.z - spawn.z) * Math.cos(camera.yaw)
  const across = Math.abs(
    (spawn.x - camera.x) * Math.cos(camera.yaw) - (spawn.z - camera.z) * Math.sin(camera.yaw)
  )
  return (along + 11) * 2.26 + 3 < across
}
