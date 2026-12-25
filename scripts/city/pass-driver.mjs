import { curveRadius, passLane } from '../../src/carpati/motoring/course.ts'
import { nearestPass } from '../../src/carpati/terrain.ts'
import { angle, clamp, distance } from '../../src/world.ts'

// Twice the braking a driver can plan with on real tyres, and the sideways
// pull they hold in a bend, in m/s².
const stop = 11,
  hold = 6

function pace(s, dir, ceiling) {
  let limit = ceiling ** 2
  for (let d = 0; d * stop < limit; d += 5)
    limit = Math.min(limit, hold * Math.max(10, curveRadius(s + dir * d) - 2.4) + stop * Math.max(0, d - 4))
  return Math.sqrt(limit)
}

// A driver sees a short tangent ahead and the slower car in the same lane.
// Decisions last six frames. Only keyboard input changes the car's motion.
export function steering(g, dir, ceiling, easy) {
  const a = g.car
  const p = nearestPass(a.x, a.z),
    speed = a.speed
  const keys = new Set()
  let max = easy ? Math.min(ceiling, pace(p.s, dir, ceiling * 1.42) * 0.755) : pace(p.s, dir, ceiling)
  for (const { actor: b } of g.traffic.cars) {
    if (!b.active || b === a || distance(b, a) > 100) continue
    const other = nearestPass(b.x, b.z)
    const gap = dir * (other.s - p.s) - (b.d + a.d) * 0.5
    if (gap <= 0 || Math.abs(other.right * dir - 2.4) > 2.05) continue
    const follow = Math.max(0, b.longitudinal * Math.cos(a.yaw - b.yaw))
    max = Math.min(max, Math.sqrt(Math.max(0, follow ** 2 + stop * (gap - 8))))
  }
  const b = passLane(p.s + dir * clamp(speed * (easy ? 0.61 : 0.51) + 3.1, 6, 16), dir)
  const yaw = Math.atan2(a.x - b.x, a.z - b.z)
  const turn = angle(yaw - a.yaw + a.body.getAngularVelocity() * (easy ? 0.177 : 0.139) + g.steer * 0.115)
  if (Math.abs(turn) > 0.035) keys.add(turn > 0 ? 'ArrowLeft' : 'ArrowRight')
  if (Math.abs(turn) > 0.55) max = Math.min(max, 11)
  if (speed < max - 0.18) keys.add('ArrowUp')
  else if (speed > max + 0.6 && speed > 0.9) keys.add('ArrowDown')
  return keys
}
