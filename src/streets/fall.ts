import type { Actor, Physics } from '../physics.ts'
import { angle, clamp, distance, local, type Point } from '../world.ts'

/** One horizontal rigid body, plus the same vertical support tests as a jump.
 * A person rolling off a bonnet can land on a roof, pavement or low prop. */
export type Fall = {
  age: number
  vertical: number
  spin: number
  roll: number
  side: number
  landed: boolean
  rolling?: Point
  pinned?: number
}

export function knockOver(p: Actor, vehicle: Actor, hit: Point, speed: number) {
  if (speed < 5.4 || p.fall || p.dead) return
  // Use the closing speed along the contact normal. A glancing scrape
  // at speed is still a stumble, a direct hit at ~51 km/h takes 100 HP.
  if (p.kind !== 'hero') p.injure(Math.round(speed * speed * 0.5))
  const dx = hit.x - vehicle.x,
    dz = hit.z - vehicle.z
  const vx = vehicle.velocity.x,
    vz = vehicle.velocity.y
  const v = Math.max(0.1, Math.hypot(vx, vz))
  // Deflect away from the contact. On a centred strike, use the initial
  // direction of motion to resolve which shoulder goes over first.
  const cross = (dz * vx - dx * vz) / v
  const side = Math.abs(cross) > 0.07 ? Math.sign(cross) : Math.sin(p.yaw - vehicle.yaw) > 0.05 ? -1 : 1
  const deflect = clamp(speed * 0.185 + Math.abs(cross) * 1.6, 1.3, 5.3)
  const pitch = clamp((speed - 4) * 0.36, 1.78, 8.35)
  p.fall = { age: 0, vertical: pitch, spin: side * clamp(speed * 0.33, 1.4, 6.8), roll: 0, side, landed: false }
  p.fallen = Math.max(p.fallen, clamp(0.65 + speed * 0.116, 1.31, 4.2))
  p.stunned = 0.53
  p.punch = 0
  p.yaw = Math.atan2(vx, vz)
  p.shove(-vz * side, vx * side, deflect)
}

export function updateFall(p: Actor, space: Physics, dt: number) {
  const fall = p.fall!
  fall.age += dt
  p.yaw = angle(p.yaw + fall.spin * dt)
  fall.spin *= Math.exp(-dt * (fall.landed ? 11 : 3.3))
  const previous = p.lift
  const support = space.support(p, previous)
  fall.vertical -= 19 * dt
  p.lift += dt * fall.vertical
  if (fall.vertical <= 0 && p.lift <= support) {
    p.lift = support
    if (!fall.landed) {
      p.reaction = Math.min(1, -fall.vertical * 0.23)
      fall.landed = true
    }
    fall.vertical = 0
  }
  fall.roll = fall.side * Math.sin(Math.min(1, fall.age / 0.64) * Math.PI) * 0.52
  if (p.dead) {
    // Let the arc and shoulder roll finish, without the get-up manoeuvre
    // that moves a survivor sideways out from under a stationary chassis.
    if (fall.landed && fall.age >= 0.64) p.fall = undefined
    return
  }
  // Don't pull someone upright through the floor of a stopped car. When
  // pinned, roll toward the nearest side, retaining contacts with walls.
  const car = p.down > 0.75 ? space.above(p) : null
  if (car) {
    p.fallen = Math.max(p.fallen, 0.35)
    fall.pinned = (fall.pinned ?? 0) + dt
    if (car.speed < 2.8 || p.lift > 0 || fall.pinned > 0.6) {
      if (!fall.rolling || distance(fall.rolling, p) < 0.15 || !space.fitsPerson(fall.rolling, p.floor, p)) {
        const c = Math.cos(car.yaw),
          s = Math.sin(car.yaw)
        const x = (p.x - car.x) * c - (p.z - car.z) * s
        const z = (p.x - car.x) * s + (p.z - car.z) * c
        const w = car.w / 2 + 0.63,
          d = car.d / 2 + 0.63
        const exits = [local(car, w, z), local(car, -w, z), local(car, x, d), local(car, x, -d)]
        exits.sort((a, b) => distance(a, p) - distance(b, p))
        fall.rolling =
          exits.find(
            (o) =>
              space.fitsPerson(o, p.floor, p) &&
              !space.trace(
                { x: p.x, z: p.z, y: 0.34 },
                { ...o, y: 0.34 },
                p.floor,
                (a) => a === p || a === car,
                0.32
              ).actor
          ) ?? exits[0]
      }
      if (fall.pinned > 1.6) {
        // Multiple stopped cars can cover all four immediate exits. Roll
        // out through their combined footprint, never through a wall.
        const safe = clearSide(p, space)
        if (safe) {
          fall.rolling = safe
          if (fall.pinned > 2.48) {
            p.place(safe)
            p.lift = 0
            p.fallen = 0.14
            fall.rolling = undefined
            return
          }
        }
      }
      const step = (fall.pinned > 1.3 ? 3.95 : 2.3) / Math.max(0.1, distance(p, fall.rolling))
      p.seek((fall.rolling.x - p.x) * step, (fall.rolling.z - p.z) * step, 48, dt)
    }
  } else if (support > 0 && fall.landed) {
    // On static cover the fall can finish on a raised surface. Locomotion
    // takes over at this height before the next step off the edge.
    if (!p.fallen && p.down === 0) p.fall = undefined
  } else {
    fall.rolling = undefined
    fall.pinned = 0
  }
  if (fall.landed && !p.lift && !p.fallen && p.down === 0) p.fall = undefined
}

function clearSide(p: Actor, space: Physics) {
  for (let i = 1; i <= 13; i++)
    for (let j = 0; j < 20; j++) {
      const theta = (j * Math.PI) / 10
      const point = { x: p.x + 0.42 * i * Math.cos(theta), z: p.z + 0.42 * i * Math.sin(theta) }
      if (
        space.fitsPerson(point, p.floor, p) &&
        !space.trace({ x: p.x, z: p.z, y: 0.3 }, { ...point, y: 0.3 }, p.floor, (o) => o === p || o.motor, 0.32)
          .actor
      )
        return point
    }
}
