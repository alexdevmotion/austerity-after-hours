import type { Actor, Physics } from '../physics.ts'

const clear = { pullOver: false, speed: Infinity }
const merge = { pullOver: true, speed: Infinity }

/** Check the whole sweep, including a walker who will step into the gap
 * before the car has straightened in its new lane. */
function yieldToWalkers(space: Physics, a: Actor, shift: number) {
  const c = Math.cos(a.yaw),
    s = Math.sin(a.yaw)
  const reach = Math.max(34, a.speed * 2.15 + a.d * 0.5)
  let free = true,
    speed = Infinity
  space.each(a.x - reach, a.z - reach, a.x + reach, a.z + reach, (b) => {
    if (!b.person || b.floor !== a.floor) return true
    const dx = b.x - a.x,
      dz = b.z - a.z
    const ahead = -dx * s - dz * c
    if (ahead < -a.d * 0.5 || ahead > reach) return true
    const side = dx * c - dz * s
    const future = side + (b.velocity.x * c - b.velocity.y * s) * 2.35
    const margin = (a.w + b.w) * 0.5 + 0.4
    const min = Math.min(side, future) - margin,
      max = Math.max(side, future) + margin
    if (min <= Math.max(0, shift) && max >= Math.min(0, shift)) free = false
    if (ahead >= 0 && min <= 0 && max >= 0)
      speed = Math.min(speed, Math.sqrt(11 * Math.max(0, ahead - a.d * 0.5 - 2.35)))
    return true
  })
  return free ? merge : { pullOver: false, speed }
}

/** Project both centre lines onto their crossing. Only brake while the
 * intersection is still ahead and the patrol is approaching it. Each street
 * controller checks its own lane, kerb and pedestrians before moving over. */
export function rightOfWay(a: Actor, patrol?: Actor, space?: Physics, shift = 0) {
  if (!patrol || a === patrol || !a.hp || a.stunned) return clear
  const dx = a.x - patrol.x,
    dz = a.z - patrol.z
  if (dx * dx + dz * dz > 60 * 60) return clear
  const speed = patrol.longitudinal
  const x = -Math.sin(patrol.yaw),
    z = -Math.cos(patrol.yaw)
  const ahead = dx * x + dz * z,
    side = dz * x - dx * z
  const heading = Math.cos(a.yaw - patrol.yaw)
  if (heading > 0.88) {
    if (ahead < 0 || Math.abs(side) >= (a.w + patrol.w) * 0.49) return clear
    // Keep braking for a walker even if the patrol slows behind us.
    const lane = space ? yieldToWalkers(space, a, shift) : merge
    if (!lane.pullOver) return lane
    // Allow time to clear the lane. A last-second swerve cuts off a
    // patrol that has already started overtaking.
    const gap = ahead - (a.d + patrol.d) * 0.5
    const closing = speed - a.longitudinal
    return speed >= 4 && gap > Math.max(4, closing * 1.18) && gap < 18 + speed * 1.48 && closing > -0.6
      ? merge
      : clear
  }
  if (speed < 4 || Math.abs(heading) > 0.52) return clear
  const across = Math.sin(patrol.yaw - a.yaw)
  const encounter = -side / across
  const along = ahead + heading * encounter
  const stop = encounter - a.d * 0.5 - patrol.w * 0.5 - 2.8
  if (stop < -0.5 || stop > 34 || along < -patrol.d * 0.5 || along > speed * 3.2 + 8) return clear
  if (a.speed ** 2 > 21 * (stop + 0.65)) return clear
  if (along / speed > (encounter + a.d * 0.5) / Math.max(2.4, a.longitudinal) + 0.95) return clear
  return { pullOver: false, speed: Math.sqrt(Math.max(0, 11 * stop)) }
}
