import { sites } from './world'
import type { Scene } from 'three'
import { makeCar, makePerson } from './models.ts'
import { angle as deltaAngle, clamp, type Point } from './world.ts'
import {
  advanceRoad,
  dist2,
  grid,
  lightPhase,
  pursuitTarget,
  startRoad,
  collisionOffset,
  trafficSpeed,
  type Driver,
  type Pose,
} from './streets/roads.ts'

type Player = Pose & { speed: number; driving: boolean; car?: Pose }
type StreetCar = Driver & {
  model: ReturnType<typeof makeCar>
  speed: number
  cruise: number
  contact: number
}
type Walker = Pose & {
  model: ReturnType<typeof makePerson>
  block: Point
  corner: number
  step: number
  inset: number
  speed: number
  wait: number
  crossing: boolean
  panic: number
  phase: number
}
type Patrol = Pose & {
  speed: number
  contact: number
  active: boolean
} & ({ van: true; model: ReturnType<typeof makeCar> } | { van: false; model: ReturnType<typeof makePerson> })

const pose = () => ({ x: 0, z: 0, yaw: 0 })
const squareX = [-1, 1, 1, -1],
  squareZ = [-1, -1, 1, 1]
const far = 158
const carCount = 22,
  walkerCount = 34
const stagedCars = [
  // The opening boulevard has moving traffic even before the first signal changes.
  [0, -22, 0, 2],
  [0, -53, 2, 5.6],
  [0, 58, 0, 2],
  [0, 84, 0, 5.6],
  [0, -80, 2, 2],
  [-33, 0, 1, 2],
  [52, 0, 3, 5.6],
]

/** Keep a fixed pool around the player. All recycling happens outside the inner
 * play area. A reset also rewinds the generator so a new game has the same street. */
export function createStreets(scene: Scene) {
  let seed = 0x794c9121
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const cars: StreetCar[] = Array.from({ length: carCount }, (_, i) => ({
    ...pose(),
    junction: { x: 0, z: 0 },
    dir: 0,
    lane: 2,
    turn: 0,
    distance: 0,
    avoid: 0,
    model: makeCar('traffic', i + 10),
    speed: 0,
    cruise: 0,
    contact: 0,
  }))
  const walkers: Walker[] = Array.from({ length: walkerCount }, (_, i) => ({
    ...pose(),
    model: makePerson('citizen', i + 10),
    block: { x: 0, z: 0 },
    corner: 0,
    step: 1,
    inset: 10,
    speed: 0,
    wait: 0,
    crossing: false,
    panic: 0,
    phase: 0,
  }))
  const trams = [0, 1].map((i) => ({ ...pose(), model: makeCar('tram', i), contact: 0, speed: 0 }))
  const patrols: Patrol[] = Array.from({ length: 7 }, (_, i) => ({
    ...pose(),
    speed: 0,
    contact: 0,
    active: false,
    ...(i < 4
      ? { van: false as const, model: makePerson('inspector', i) }
      : { van: true as const, model: makeCar('van', i) }),
  }))
  const pursuers: Point[] = []
  const all = [...cars, ...walkers, ...trams, ...patrols]
  for (const agent of all) scene.add(agent.model.root)

  function reset() {
    seed = 0x794c9121
    pursuers.length = 0
    for (const a of all) {
      a.model.root.visible = false
      a.x = a.z = 10000
      if ('contact' in a) a.contact = 0
    }
    for (const a of patrols) a.active = false
  }
  reset()

  function spawnCar(c: StreetCar, player: Player, index: number, initial: boolean) {
    const fixed = initial && dist2(player, { x: -290, z: 234 }) < 25 && stagedCars[index]
    for (let k = 0; k < 48; k++) {
      if (fixed && !k) {
        startRoad(c, fixed[0] - 300, fixed[1] + 200, fixed[2], fixed[3], random)
      } else {
        const angle = random() * Math.PI * 2,
          radius = initial ? 18 + random() * 117 : 116 + random() * 30
        const x = player.x + Math.cos(angle) * radius,
          z = player.z + Math.sin(angle) * radius
        startRoad(c, x, z, Math.floor(random() * 4), random() > 0.52 ? 2 : 5.6, random)
      }
      const d = dist2(c, player)
      if (d < (initial ? 13 : 87) ** 2 || d > 152 ** 2 || (player.car && dist2(c, player.car) < 70)) continue
      if (cars.some((other) => other !== c && dist2(c, other) < 65)) continue
      c.cruise = 9 + random() * 6
      c.speed = c.cruise * 0.84
      c.contact = 0
      return true
    }
    c.x = 10000
    return false
  }

  function spawnWalker(p: Walker, player: Player, i: number, initial: boolean) {
    p.inset = 9.9 + random() * 1.24
    p.step = random() > 0.5 ? 1 : -1
    p.phase = random() * 10
    p.speed = 1.04 + random() * 0.78
    p.wait = 0
    p.panic = 0
    p.crossing = false
    for (let k = 0; k < 40; k++) {
      const angle = random() * Math.PI * 2,
        radius = initial ? 6 + random() * 82 : 83 + random() * 32
      let x = player.x + Math.cos(angle) * radius,
        z = player.z + Math.sin(angle) * radius
      if (initial && i < 7 && !k) {
        x = grid(player.x) + (i % 2 ? -10 : 10)
        z = player.z - 7 - i * 6.1
      }
      const cx = (p.block.x = clamp(Math.floor(x / 100) * 100 + 50, -350, 350))
      const cz = (p.block.z = clamp(Math.floor(z / 100) * 100 + 50, -350, 350))
      const r = 50 - p.inset
      const side = Math.abs(x - cx) > Math.abs(z - cz)
      p.x = cx + (side ? Math.sign(x - cx) * r : clamp(x - cx, -r, r))
      p.z = cz + (side ? clamp(z - cz, -r, r) : Math.sign(z - cz) * r)
      p.corner = side ? (x > cx ? 2 : 0) : z > cz ? 3 : 1
      if (p.step < 0) p.corner = (p.corner + 3) % 4
      const d = dist2(p, player)
      if (d < (initial ? 4 : 66) ** 2 || d > 106 ** 2 || walkers.some((q) => q !== p && dist2(p, q) < 4)) continue
      p.yaw = Math.atan2(p.x - cx - squareX[p.corner] * r, p.z - cz - squareZ[p.corner] * r)
      return true
    }
    p.x = 10000
    return false
  }

  function walk(p: Walker, player: Player, dt: number, time: number, party: boolean) {
    const r = 50 - p.inset
    const toX = p.block.x + squareX[p.corner] * r - p.x
    const toZ = p.block.z + squareZ[p.corner] * r - p.z
    const distance = Math.hypot(toX, toZ)
    if (distance < 0.1) {
      const dx = squareX[p.corner],
        dz = squareZ[p.corner]
      const x = p.block.x + dx * 50,
        z = p.block.z + dz * 50
      const phase = lightPhase(time, x, z)
      const acrossX = phase >= 10 && phase < 12 && Math.abs(x) < 400
      const acrossZ = phase < 2 && Math.abs(z) < 400 && z !== 100
      if (!p.crossing && (acrossX || acrossZ) && random() < 0.8) {
        if (acrossX) p.block.x += dx * 100
        else p.block.z += dz * 100
        p.corner ^= acrossX ? 1 : 3
        p.step *= -1
        p.crossing = true
      } else {
        p.crossing = false
        p.corner = (p.corner + p.step + 4) % 4
        p.wait = random() < 0.32 ? 1 + random() * 3 : 0
      }
      return
    }
    const near = dist2(p, player)
    if (player.driving && Math.abs(player.speed) > 3 && near < 58) p.panic = 1.7
    p.panic = Math.max(0, p.panic - dt)
    p.wait = Math.max(0, p.wait - dt)
    const dancing =
      party && !p.crossing && Math.abs(p.x - sites.brief.x) < 23 && Math.abs(p.z - sites.brief.z) < 18
    const watching = !player.driving && near < 3.2 && !p.crossing
    const speed = dancing ? 0 : p.panic ? 4.65 : p.crossing ? 3.14 : watching || p.wait ? 0 : p.speed
    const yaw = watching ? Math.atan2(p.x - player.x, p.z - player.z) : Math.atan2(-toX, -toZ)
    p.yaw += deltaAngle(yaw - p.yaw) * Math.min(1, dt * 10)
    const step = Math.min(1, (dt * speed) / distance)
    p.x += toX * step
    p.z += toZ * step
    if (near < 100 ** 2) p.model.animate(time + p.phase, speed, dancing, false)
  }

  function drive(c: StreetCar, player: Player, time: number, dt: number) {
    let desired = trafficSpeed(c, time, c.cruise)
    const fx = -Math.sin(c.yaw),
      fz = -Math.cos(c.yaw)
    let avoidance = 0,
      safeSpeed = Infinity
    const giveWay = (other: Point, length: number, speed: number, parked: boolean) => {
      const dx = other.x - c.x,
        dz = other.z - c.z
      const ahead = dx * fx + dz * fz,
        side = dz * fx - dx * fz
      if (ahead > 22 || ahead < -5) return
      if (parked && c.distance < -16 && Math.abs(side + c.avoid) < 2.2) {
        avoidance = c.lane === 2 ? 3.6 : -3.6
      }
      if (ahead <= 0 || Math.abs(side) > 1.9) return
      const gap = ahead - (2.9 + length / 2)
      desired = Math.min(desired, Math.max(0, speed + gap * 0.82))
      safeSpeed = Math.min(safeSpeed, Math.max(0, speed + Math.max(0, gap) / Math.max(dt, 0.001)))
    }
    for (const other of cars) {
      if (other === c || dist2(c, other) > 500) continue
      if (
        c.distance <= -12 &&
        other.distance > -11 &&
        other.distance < 10 &&
        c.dir % 2 !== other.dir % 2 &&
        dist2(c.junction, other.junction) < 1
      ) {
        desired = Math.min(desired, Math.max(0, -c.distance - 13))
      }
      const dot = Math.cos(other.yaw - c.yaw)
      if (dot > 0.4) giveWay(other, 4.4, other.speed * dot, false)
      else if (
        c.turn < 0 &&
        c.distance < -3 &&
        other.turn === 0 &&
        dot < -0.8 &&
        other.distance > -21 &&
        other.distance < 6
      ) {
        desired = Math.min(desired, Math.max(0, -c.distance - 5))
      }
    }
    const body = player.driving ? player : player.car
    if (body && dist2(c, body) < 540) {
      const speed = player.driving ? player.speed * Math.cos(body.yaw - c.yaw) : 0
      giveWay(body, 4.3, Math.max(0, speed), !player.driving || Math.abs(player.speed) < 0.5)
    }
    if (!player.driving && dist2(c, player) < 440) giveWay(player, 0.7, 0, false)
    for (const t of trams) {
      if (dist2(c, t) > 600) continue
      if (c.dir % 2 === 0 && Math.abs(c.z - 100) > 6 && Math.abs(t.x - c.x) < 13) {
        desired = Math.min(desired, Math.max(0, Math.abs(c.z - 100) - 7))
      }
    }
    const braking = desired < c.speed - 0.4
    c.speed = Math.min(safeSpeed, c.speed + clamp(desired - c.speed, -10 * dt, 3 * dt))
    c.avoid += clamp(avoidance - c.avoid, -dt * 3.8, dt * 3.8)
    advanceRoad(c, dt * c.speed, random)
    c.model.animate(time, c.speed, c.distance > -10 ? c.turn : 0, braking || c.speed < 0.5)
  }

  function deploy(a: Patrol, index: number, player: Player) {
    const x = grid(player.x),
      z = grid(player.z)
    const north = Math.abs(x - player.x) < Math.abs(z - player.z)
    const behind = Math.sign(north ? Math.cos(player.yaw) : Math.sin(player.yaw)) || 1
    const direction = index === 6 ? -behind : behind
    const side = index % 2 ? -1 : 1
    const lane = a.van ? side * 2.6 : side * 10
    const range = a.van ? 32 + (index - 4) * 16 : 19 + index * 6
    const at = north ? player.z : player.x
    // When the chase starts against a map edge, bring reinforcements in
    // on the cross street instead of spawning a line of vans head-on.
    if (Math.abs(at + direction * range) > 400) {
      const along = north ? player.x : player.z
      const offset = Math.abs(along + side * range) > 400 ? -side * range : side * range
      a.x = north ? player.x + offset : x + lane
      a.z = north ? z + lane : player.z + offset
    } else {
      a.x = north ? x + lane : player.x + direction * range
      a.z = north ? player.z + direction * range : z + lane
    }
    a.x = clamp(a.x, -407, 407)
    a.z = clamp(a.z, -407, 407)
    a.yaw = Math.atan2(a.x - player.x, a.z - player.z)
    a.speed = a.van ? 9 : 2
    a.active = true
    a.contact = 0
  }

  function chase(a: Patrol, player: Player, stars: number, dt: number, time: number) {
    const margin = a.van ? 6.25 : 11.6
    const target = { x: player.x, z: player.z }
    const tx = grid(target.x),
      tz = grid(target.z)
    // Wait outside if the player takes refuge in a courtyard or indoors.
    if (Math.abs(tx - target.x) < Math.abs(tz - target.z)) target.x = clamp(target.x, tx - margin, tx + margin)
    else target.z = clamp(target.z, tz - margin, tz + margin)
    const route = pursuitTarget(a, target, margin)
    const gap = Math.hypot(route.x - a.x, route.z - a.z)
    const d = Math.sqrt(dist2(player, a))
    let heading = Math.atan2(a.x - route.x, a.z - route.z)
    let top = a.van ? 11.5 + stars * 1.65 : 3.2 + stars * 0.3
    if (route === target) {
      const stop = a.van ? 4.25 : player.driving ? 2.6 : 1.1
      top = Math.min(top, Math.max(0, gap - stop) * 2.5)
    }
    for (const other of patrols) {
      if (!other.active || a === other || a.van !== other.van) continue
      const space = a.van ? 6 : 1.25
      if (dist2(a, other) < space ** 2 && dist2(player, other) < d * d) {
        const angle = deltaAngle(Math.atan2(a.x - other.x, a.z - other.z) - heading)
        if (Math.abs(angle) < Math.PI / 2) {
          heading -= Math.sign(angle || 1) * 0.7
          top = Math.min(top, other.speed * 0.7)
        }
      }
    }
    const steering = deltaAngle(heading - a.yaw)
    const turn = (a.van ? 2.8 : 9) * dt
    if (gap > 0.15) a.yaw += clamp(steering, -turn, turn)
    if (a.van && Math.abs(steering) > 0.6) top = Math.min(top, 5)
    a.speed += clamp(top - a.speed, -dt * 14, dt * 7.5)
    const x = a.x - Math.sin(a.yaw) * a.speed * dt,
      z = a.z - Math.cos(a.yaw) * a.speed * dt
    const gx = grid(x),
      gz = grid(z)
    const vertical = Math.abs(gx - x) < Math.abs(gz - z)
    a.x = vertical ? clamp(x, gx - margin, gx + margin) : clamp(x, -405, 405)
    a.z = vertical ? clamp(z, -405, 405) : clamp(z, gz - margin, gz + margin)
    if (a.van) a.model.animate(time, a.speed, clamp(-steering, -1, 1), top < a.speed)
    else a.model.animate(time, a.speed, false, false)
    const reach = a.van ? 8 : player.driving ? 4 : 3.7
    if (a.van && !player.driving) return 0
    return (
      clamp((reach - d) / (a.van ? 3.5 : 2.5), 0, 1) *
      clamp(1 - Math.abs(player.speed) / (player.driving ? 9 : 5), 0, 1)
    )
  }

  // Kinematic trams use the same timetable out of view, including platform dwell.
  function tram(t: (typeof trams)[number], seconds: number) {
    const cycle = seconds % 192,
      dir = cycle < 96 ? 1 : -1
    const u = cycle % 24,
      section = Math.floor(cycle / 24) % 4
    const travel = u < 2 ? (u * u) / 4 : u < 18 ? u - 1 : u < 20 ? 18 - (20 - u) ** 2 / 4 : 18
    t.x = dir * (section * 198 + travel * 11 - 396)
    t.speed = 11 * clamp(Math.min(u, 20 - u) / 2, 0, 1)
    t.z = 100 + dir * 2 * clamp((396 - Math.abs(t.x)) / 22, 0, 1)
    t.yaw = (-dir * Math.PI) / 2
  }

  function update(dt: number, time: number, player: Player, stars: number, party: boolean) {
    let impact = 0,
      pressure = 0
    const push = { x: 0, z: 0 }
    const collide = (a: Pose & { contact: number; speed: number }, width: number, length: number) => {
      const separation = player.driving && collisionOffset(player, a, width, length)
      if (separation) {
        push.x += separation.x
        push.z += separation.z
        const closing = Math.abs(player.speed - a.speed * Math.cos(a.yaw - player.yaw))
        if (a.contact <= 0 && Math.abs(player.speed) > 1.2) {
          impact = Math.max(impact, clamp((closing + 0.25 * Math.abs(player.speed)) / 28, 0.1, 1))
        }
        a.contact = 0.5
      } else a.contact = Math.max(0, a.contact - dt)
    }

    for (let i = 0; i < trams.length; i++) {
      const t = trams[i]
      tram(t, time + 41 + i * 96)
      t.model.root.visible = dist2(t, player) < 225 ** 2
      if (t.model.root.visible) {
        t.model.animate(time, t.speed, 0, t.speed < 9)
        collide(t, 2.56, 13.56)
      }
    }
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i]
      if (dist2(c, player) > far ** 2) c.model.root.visible = spawnCar(c, player, i, !c.model.root.visible)
      if (!c.model.root.visible) continue
      drive(c, player, time, dt)
      collide(c, 1.8, 4.4)
    }
    for (let i = 0; i < walkers.length; i++) {
      const p = walkers[i]
      if (dist2(p, player) > 116 ** 2) p.model.root.visible = spawnWalker(p, player, i, !p.model.root.visible)
      if (p.model.root.visible) walk(p, player, dt, time, party)
    }

    pursuers.length = 0
    for (let i = 0; i < patrols.length; i++) {
      const a = patrols[i]
      const wanted = a.van ? i - 4 < stars - 2 : stars > 1 && i < stars
      if (!wanted) {
        a.active = a.model.root.visible = false
        continue
      }
      if (!a.active || dist2(a, player) > (a.van ? 165 : 92) ** 2) deploy(a, i, player)
      a.model.root.visible = true
      pressure = Math.max(pressure, chase(a, player, stars, dt, time))
      if (a.van) {
        // Leave the driver room to steer around a roadblock instead of stacking vans.
        for (const other of patrols) {
          if (other === a || !other.active || !other.van) continue
          const gap = collisionOffset(a, other, 2.4, 5.6)
          if (gap) {
            a.x += gap.x * 0.5
            a.z += gap.z * 0.5
          }
        }
        collide(a, 2, 4.96)
      }
      pursuers.push({ x: a.x, z: a.z })
    }
    for (const a of all) {
      if (!a.model.root.visible) continue
      a.model.root.position.set(a.x, 0, a.z)
      a.model.root.rotation.y = a.yaw
    }
    return { impact, pressure, push }
  }
  return { update, pursuers, reset }
}
