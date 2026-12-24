import { angle, clamp } from '../src/world.ts'

/** A competent driver for the tests. It reads the lane ahead over its own
 * braking distance, slows down before a bend and steers through it, with the
 * same four keys as a player.
 *
 * `lane(d)` gives the pose of the lane `d` metres further on, `hold` is the
 * sideways acceleration it asks of the tyres and `stop` the braking it plans
 * with, both in m/s². */
export function chauffeur({ lane, hold = 5.4, stop = 5, limit = Infinity }) {
  const step = 5
  return (car, keys) => {
    const speed = Math.max(0, car.longitudinal)
    let pace = limit
    for (let d = 0; d <= 12 + (speed * speed) / (2 * stop); d += step) {
      const a = lane(d - 3),
        b = lane(d + 3)
      const bend = Math.abs(angle(b.yaw - a.yaw)) / Math.max(1, Math.hypot(b.x - a.x, b.z - a.z))
      const corner = Math.sqrt(hold / Math.max(bend, 1e-4))
      pace = Math.min(pace, Math.sqrt(corner * corner + 2 * stop * Math.max(0, d - 3)))
    }
    const aim = lane(clamp(3 + speed * 0.5, 4.5, 18))
    const turn = angle(Math.atan2(car.x - aim.x, car.z - aim.z) - car.yaw + car.body.getAngularVelocity() * 0.08)
    keys.clear()
    if (Math.abs(turn) > 0.03) keys.add(turn > 0 ? 'ArrowLeft' : 'ArrowRight')
    if (speed < pace) keys.add('ArrowUp')
    else if (speed > pace + 0.9) keys.add('ArrowDown')
    return { pace, turn }
  }
}
