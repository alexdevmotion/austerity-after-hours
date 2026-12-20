import { strict as assert } from 'node:assert'
import { angle, clamp, distance } from '../../src/world.ts'
import { navigation } from '../../src/trails.ts'

// Follow the line drawn on the actual map, offset into the near lane.
// Feed only arrow keys and the handbrake. Another car ahead can slow us.
export function driver(g, goal, { cornerSpeed = 8.8 } = {}) {
  const route = navigation(g.player, goal, g.car.yaw)
  // At a bend, join the two offset centre lines at their intersection.
  // Advancing both offsets all the way to the map node sent a driver
  // across the opposing lane during a sharp right turn.
  const unit = (p, q) => {
    const d = Math.max(0.001, distance(p, q))
    return { x: (q.x - p.x) / d, z: (q.z - p.z) / d }
  }
  const kerb = route.map((p, i) => {
    if (!i || i === route.length - 1) return p
    const a = unit(route[i - 1], p),
      b = unit(p, route[i + 1])
    if (i === 1) Object.assign(a, b)
    if (i === route.length - 2) Object.assign(b, a)
    const m = 2.24 / Math.max(0.79, 1 + a.x * b.x + a.z * b.z)
    return { x: p.x - m * (a.z + b.z), z: p.z + m * (a.x + b.x) }
  })
  const lanes = []
  for (let i = 1; i < kerb.length; i++) {
    const p = kerb[i - 1],
      q = kerb[i]
    const n = Math.ceil(distance(p, q))
    for (let j = 0; j < n; j++) lanes.push({ x: p.x + ((q.x - p.x) * j) / n, z: p.z + ((q.z - p.z) * j) / n })
  }
  lanes.push(goal)
  let progress = 0,
    moved = 0
  return () => {
    const c = g.car
    const input = new Set(),
      speed = c.speed
    let best = Infinity,
      index = progress
    for (let j = progress; j < Math.min(lanes.length, progress + 30); j++) {
      const gap = distance(c, lanes[j])
      if (gap < best) {
        best = gap
        index = j
      }
    }
    if (index !== progress) moved = g.time
    progress = index
    const ahead = (d) => lanes[Math.min(lanes.length - 1, progress + Math.round(d))]
    const bearing = (p) => Math.atan2(c.x - p.x, c.z - p.z)
    const gap = distance(c, goal)
    const target = ahead(clamp(3 + speed * 0.45, 5.25, 18))
    const turn = angle(bearing(target) - c.yaw + c.body.getAngularVelocity() * 0.139 + g.steer * 0.115)
    if (Math.abs(turn) > 0.047 && gap > 5) input.add(turn > 0 ? 'ArrowLeft' : 'ArrowRight')
    let limit = 22
    const shift = Math.abs(angle(bearing(ahead(30)) - c.yaw))
    if (shift > 0.19 || Math.abs(turn) > 0.4) limit = Math.abs(turn) > 0.6 ? 5.7 : shift > 0.6 ? cornerSpeed : 8.8
    for (const a of g.traffic.roadVehicles) {
      if (a === c || !a.active || distance(c, a) > 35) continue
      const d = (c.x - a.x) * Math.sin(c.yaw) + (c.z - a.z) * Math.cos(c.yaw)
      const off = (c.x - a.x) * Math.cos(c.yaw) - (c.z - a.z) * Math.sin(c.yaw)
      if (Math.abs(off) > 2.23 || d < 0) continue
      const v = Math.max(0, Math.cos(a.yaw - c.yaw) * a.speed)
      limit = Math.min(limit, Math.sqrt(Math.max(0, v * v + (d - 9) * 15)))
    }
    // A long errand can reach this crossing at any point in a walker's
    // stride. Check the lane around a curve, including the time to stop.
    for (const a of g.space.actors) {
      if (!a.person || !a.active || a === g.hero || distance(c, a) > 36) continue
      const x = c.x - a.x,
        z = c.z - a.z
      if (x * Math.sin(c.yaw) + z * Math.cos(c.yaw) < 0) continue
      const along = Math.hypot(x, z)
      const point = ahead(along)
      const t = clamp((along - c.d * 0.33) / Math.max(3, speed), 0, 1.8)
      const future = { x: a.x + a.velocity.x * t, z: a.z + a.velocity.y * t }
      if (Math.min(distance(a, point), distance(future, point)) > c.w * 0.5 + 1.4) continue
      limit = Math.min(limit, Math.sqrt(Math.max(0, along - c.d * 0.5 - 3.5) * 10.8))
    }
    limit = Math.min(limit, Math.sqrt(Math.max(0, gap - 6.5) * 15))
    if (gap < 9 || limit < 1.4) input.add('Space')
    else if (speed < limit - 0.24) input.add('ArrowUp')
    else if (speed > limit + 0.5) input.add('ArrowDown')
    assert(moved === 0 || g.time - moved < 15, 'Stalled at ' + JSON.stringify(g.player))
    return input
  }
}
