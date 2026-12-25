import { strict as assert } from 'node:assert'
import { angle, clamp, distance } from '../../src/world.ts'
import { navigation } from '../../src/trails.ts'

// Where to go for whoever will be in this lane by the time the car gets there:
// straight on, to the right or to the left, and how fast if every line is
// taken. `off` is how far right of its lane the car is now. Patrols are left
// to the caller.
const lines = [0, 3.5, -3.5]
export function sidestep(g, off) {
  const { car, speed } = g
  const free = lines.map(() => Infinity)
  for (const b of g.traffic.roadVehicles) {
    if (!b.active || b === car || g.traffic.patrols.includes(b)) continue
    const ahead = (car.x - b.x) * Math.sin(car.yaw) + (car.z - b.z) * Math.cos(car.yaw)
    if (ahead < 3 || ahead > 14 + speed * 3.2) continue
    const t = ahead / Math.max(8, speed)
    const x = b.x + b.velocity.x * t - car.x,
      z = b.z + b.velocity.y * t - car.z
    const across = off + x * Math.cos(car.yaw) - z * Math.sin(car.yaw)
    const turn = b.yaw - car.yaw
    const room = 0.5 * (car.w + b.w * Math.abs(Math.cos(turn)) + b.d * Math.abs(Math.sin(turn))) + 0.4
    lines.forEach((line, i) => {
      if (Math.abs(across - line) < room) free[i] = Math.min(free[i], ahead)
    })
  }
  const best = free.indexOf(Math.max(...free))
  return { shift: lines[best], limit: Math.sqrt(10 * Math.max(0, free[best] - 9)) }
}

// Which line past the others lets the car go fastest, and how fast: between the
// two directions, where it is told to be, or any lane or gap between lanes to
// either side. `off` is how far right of its line the car is now. Patrols are
// left to the caller.
const files = [0, 2, 4, 6, -2, -4]
export function overtake(g, off) {
  const { car, speed } = g
  const free = files.map(() => 40)
  // Measure along the street, not along a car that is changing lanes.
  const yaw = (Math.round((car.yaw / Math.PI) * 2) * Math.PI) / 2
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  const inWay = []
  let care = Infinity
  for (const b of g.traffic.roadVehicles) {
    if (!b.active || b === car || g.traffic.patrols.includes(b)) continue
    const dx = b.x - car.x,
      dz = b.z - car.z
    const ahead = -dx * s - dz * c
    const along = -b.velocity.x * s - b.velocity.y * c
    // Passing takes four seconds. Look far enough for whoever comes the other way.
    if (ahead < 1 || ahead > 14 + speed * 3.2 + Math.max(0, -along) * 5) continue
    const t = ahead / Math.max(8, speed - Math.min(0, along))
    const here = off + dx * c - dz * s
    const across = here + t * (b.velocity.x * c - b.velocity.y * s)
    // A car in the middle of a turn may end up in any lane it can reach.
    const now = Math.abs(b.body.getAngularVelocity()) > 0.2 ? here : across
    const turn = b.yaw - yaw
    const room = 0.5 * (car.w + b.w * Math.abs(Math.cos(turn)) + b.d * Math.abs(Math.sin(turn)))
    // Follow a slower car, and be stopped before meeting one head on.
    const meet = along < -3 ? ahead * (speed / (speed - along)) - 30 : ahead
    const pace = Math.sqrt(Math.max(0, along) ** 2 + 10 * Math.max(0, meet - 9))
    // Going round a queue, expect somebody behind it.
    if (Math.abs(across) < room + 0.3 && b.speed < 3)
      care = Math.min(care, Math.sqrt(16 ** 2 + 10 * Math.max(0, ahead - 9)))
    if (Math.abs(across - off) < room + 0.12) inWay.push([ahead / Math.max(0.1, speed - along), pace])
    files.forEach((line, i) => {
      const gap = Math.min(Math.abs(across - line), Math.abs(now - line)) - room
      if (gap < 0.12) free[i] = Math.min(free[i], pace)
      else if (gap < 0.5) free[i] = Math.min(free[i], Math.max(pace, along + 16))
    })
  }
  // Every metre across has to be worth it.
  const worth = free.map((pace, i) => pace - 0.7 * Math.abs(files[i]) - 0.7 * Math.abs(files[i] - off))
  const best = worth.indexOf(Math.max(...worth))
  // Until the car has moved over it is still behind whoever it is passing.
  const move = 0.8 + Math.abs(files[best] - off) / 3
  const now = Math.min(...inWay.map(([t, pace]) => (t < move ? pace : Infinity)))
  return { shift: files[best], limit: Math.min(care, free[best], now) }
}

// Pushed against a kerb or another car: back out for a second on the opposite
// lock, then try again. Feed it every decision, ten a second.
export function backOut(g) {
  let still = 0,
    back = 0,
    lock = 'ArrowLeft'
  return (keys) => {
    if (back) {
      back--
      return new Set(['ArrowDown', lock])
    }
    still = keys.has('ArrowUp') && g.car.speed < 1 ? still + 1 : 0
    if (still < 9) return keys
    still = 0
    back = 11
    lock = keys.has('ArrowLeft') ? 'ArrowRight' : 'ArrowLeft'
    return keys
  }
}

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
    // Look as far ahead as the brakes need, or the car sails past the bend.
    const shift = Math.abs(angle(bearing(ahead(Math.max(30, speed * speed * 0.12))) - c.yaw))
    if (shift > 0.19 || Math.abs(turn) > 0.4) limit = Math.abs(turn) > 0.6 ? 5.7 : shift > 0.6 ? cornerSpeed : 8.8
    for (const a of g.traffic.roadVehicles) {
      if (a === c || !a.active || distance(c, a) > 35) continue
      const d = (c.x - a.x) * Math.sin(c.yaw) + (c.z - a.z) * Math.cos(c.yaw)
      const off = (c.x - a.x) * Math.cos(c.yaw) - (c.z - a.z) * Math.sin(c.yaw)
      if (Math.abs(off) > 2.23 || d < 0) continue
      const v = Math.max(0, Math.cos(a.yaw - c.yaw) * a.speed)
      limit = Math.min(limit, Math.sqrt(Math.max(0, v * v + (d - 9) * 11)))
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
