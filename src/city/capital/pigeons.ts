import * as T from 'three'
import type { Actor } from '../../physics.ts'
import type { Simulation } from '../../simulation.ts'
import { sectorPoint } from '../../outer-capital.ts'
import { angle, clamp, type Point } from '../../world.ts'
import { pigeonRig } from './pigeon-rig.ts'

// These are the open aisles between the planters. Keep the whole flock
// (including its wings and both landings) in their clear central 10 m.
const grounds = [
  sectorPoint(0, 0, 1012), // Casa Scînteii
  sectorPoint(0, -300, 1015), // Pavilionul EREN
  sectorPoint(1, 0, 1016), // Piața Palatului
  sectorPoint(1, -296, 1015), // Ateneul Român
  sectorPoint(2, 0, 1013), // Magazinul Unirea
  sectorPoint(2, 302, 1001), // pavement by Timpuri Noi
  sectorPoint(3, 82, 1010), // Teatrul Național
]
const feeding = [
  [-0.78, -0.34],
  [0.11, 0.63],
  [-1.69, 0.42],
  [0.82, -0.22],
  [1.68, 0.54],
  [0.19, -0.98],
  [-1.22, -1.2],
  [1.54, -0.84],
]
const tau = Math.PI * 2
const home = { x: 0, z: 0 }
const ease = (t: number, a: number, b: number) => {
  const u = clamp((t - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}
const tap = (t: number) => ease(t, -0.146, -0.014) * (1 - ease(t, 0.014, 0.19))

// Test the segment travelled while the first wingbeats lift the flock.
// The birds need extra time to get sideways out of a tall truck's path.
function crosses(actor: Actor, x: number, z: number, gap: number, time: number) {
  const dx = actor.x - x,
    dz = actor.z - z
  if (Math.abs(dx) > 74 || Math.abs(dz) > 74) return false
  const v = actor.velocity
  const ahead = clamp(-(dx * v.x + dz * v.y) / Math.max(0.001, v.x * v.x + v.y * v.y), 0, time)
  return (dx + ahead * v.x) ** 2 + (dz + ahead * v.y) ** 2 < gap * gap
}

function disturbance(g: Simulation, origin: Point, at: Point, waiting = false) {
  const x = origin.x + at.x,
    z = origin.z + at.z
  if (!g.state.driving && crosses(g.hero, x, z, waiting ? 5.3 : 2.67, 0.49)) return g.hero
  for (const actor of g.space.actors) {
    if (!actor.motor || !actor.active) continue
    const time = 0.68 + 0.39 * Math.max(0, actor.height - 1.6)
    // A parked lorry can cover the first patch, but cannot occupy both.
    const gap = Math.min(5.93, 2.93 + actor.d * 0.5)
    if (crosses(actor, x, z, gap, time)) return actor
  }
}

function journey(t: number, start: Point, end: Point, side: number) {
  const x = end.x - start.x,
    z = end.z - start.z
  const length = Math.hypot(x, z)
  return { time: t, start, end, x, z, side, duration: 0.85 + length * 0.155 }
}

// A short flight to the other side of the square. A second approach
// can flush them off that patch too. The voluntary trip home is quiet.
function escape(t: number, origin: Point, from: Point, near: Actor, i: number) {
  const dx = origin.x + from.x - near.x,
    dz = origin.z + from.z - near.z
  const v = near.velocity
  const crossing = dx * v.y - dz * v.x
  // Choose the near side of a moving vehicle, even on a glancing pass.
  // A pedestrian leaves room to wheel around in a much wider arc.
  const alternate = Math.sin(t * 0.89 + i) > 0 ? 1 : -1
  const side = Math.abs(crossing) > 0.01 ? Math.sign(crossing) : alternate
  const heading = v.x * v.x + v.y * v.y > 0.09 ? Math.atan2(v.x, v.y) : Math.atan2(dx, dz)
  const a =
    from === home ? heading + side * (near.motor ? 1.31 : 0.97) : Math.atan2(-from.x, -from.z) + side * 0.55
  return journey(t, from, { x: 6.62 * Math.sin(a), z: 6.62 * Math.cos(a) }, near.motor ? -0.22 * side : side)
}

type Rig = ReturnType<typeof pigeonRig>
type Trip = ReturnType<typeof journey>
const scale = new T.Vector3(),
  shadow = new T.Matrix4()

function animate(
  rig: Rig,
  i: number,
  site: number,
  time: number,
  at: Point,
  flight: Trip | undefined,
  visibility: number
) {
  const { root, head, body, tail, sides } = rig.birds[i]
  const seed = i * 7.327 + site * 3.47,
    clock = time + seed
  const cycle = 4.88 + 0.55 * Math.sin(seed)
  const bout = Math.floor(clock / cycle),
    now = clock - bout * cycle
  const stroll = ease(now, 1.35, 2.94)
  const strides = stroll * 6
  const step = strides % 1
  const pace = ease(now, 1.35, 1.58) * (1 - ease(now, 2.76, 2.94))
  const sense = i % 2 ? 1 : -1
  const turn = seed + sense * 2.43 * (bout + stroll)
  const direction = turn - sense * Math.PI * 0.5
  const u = feeding[i][0] + 0.226 * Math.sin(turn),
    v = feeding[i][1] + 0.226 * Math.cos(turn)
  const theta = site * 2.29
  let x = at.x,
    z = at.z,
    y = 0,
    yaw = direction + theta,
    open = 0,
    lift = 0,
    crouch = 0,
    bank = 0,
    pitch = 0
  let stroke = 0,
    lag = 0,
    spacing = 1
  if (flight) {
    const t = time - flight.time - 0.087 - 0.024 * i
    const duration = flight.duration + 0.049 * Math.cos(seed)
    const f = clamp(t / duration, 0, 1)
    // Steer on the tangent of an arc. Spread the group in the middle
    // of the turn, then brake and flare over the new patch of pavement.
    // The later birds catch up after liftoff. Preserve their order across
    // the arc so a delayed bird never cuts through a neighbour's path.
    const align = ease(f, 0, 0.22) * (1 - ease(f, 0.78, 1))
    const together = clamp((time - flight.time - 0.17) / flight.duration, 0, 1)
    const p = ease(f + align * (together - f), 0, 1)
    spacing += 0.28 * Math.sin(Math.PI * p)
    const width = flight.side * (2.36 + 0.087 * Math.cos(i * 1.53))
    const offset = Math.sin(Math.PI * p) * width
    const slope = width * Math.PI * Math.cos(Math.PI * p)
    const inv = 1 / Math.hypot(flight.x, flight.z)
    x = flight.start.x + p * flight.x - flight.z * inv * offset
    z = flight.start.z + p * flight.z + flight.x * inv * offset
    const path = Math.atan2(-flight.x + flight.z * inv * slope, -flight.z - flight.x * inv * slope)
    const facing = ease(t, -0.06, 0.185) * (1 - ease(t, duration - 0.11, duration + 0.23))
    yaw += angle(path - yaw) * facing
    const arc = Math.sin(Math.PI * f)
    const beat = t * tau * (6.61 + 0.366 * Math.cos(seed)) + 0.37 * i
    open = ease(t, -0.069, 0.093) * (1 - ease(t, duration - 0.076, duration + 0.184))
    lift = ease(t, 0, 0.151) * (1 - ease(t, duration - 0.16, duration))
    crouch = tap((t + 0.02) * 2.1) + tap((t - duration - 0.022) * 1.98)
    y = (2.72 + 0.41 * Math.sin(seed)) * arc + 0.032 * Math.sin(beat) * lift
    const high = ease(y, 0.05, 0.41)
    const drive = 1 - 0.63 * ease(f, 0.3, 0.43) * (1 - ease(f, 0.61, 0.7))
    stroke = 0.66 * (1 - high) + high * (0.32 + 0.99 * Math.cos(beat) * drive)
    lag = 0.43 * high * Math.sin(beat - 0.4) * drive
    bank = flight.side * 0.49 * arc
    pitch = (0.34 - 0.36 * arc + 0.23 * f * f) * open * (0.7 + 0.3 * lift)
  }
  x += spacing * (u * Math.cos(theta) + v * Math.sin(theta))
  z += spacing * (v * Math.cos(theta) - u * Math.sin(theta))
  const grounded = 1 - open
  const peck =
    (tap(now - 0.405) + tap(now - 0.83) * (i % 3 ? 1 : 0) + tap(now - 3.49) + tap(now - 3.96) * (i % 2)) * grounded
  const walk = pace * grounded
  const size = visibility * (1.027 + 0.083 * Math.sin(i * 1.97))
  root.scale.setScalar(size)
  root.position.set(x, y + 0.008, z)
  root.rotation.y = yaw
  body.position.y =
    0.117 + 0.0036 * Math.sin(strides * tau) * walk - 0.014 * crouch + 0.0017 * Math.sin(clock * 2.4) * grounded
  body.rotation.set(
    pitch - 0.58 * peck - 0.078 * walk,
    0,
    bank + 0.039 * walk * Math.sin(strides * Math.PI),
    'ZXY'
  )
  // During a step the head holds position, then thrusts forward just
  // before the foot changes. The bill meets the pavement at full reach.
  const bob = 0.083 * (step - ease(step, 0.6, 1) - 0.286) * walk
  head.position.set(0, 0.1 - 0.074 * peck - 0.016 * open, -0.077 - 0.042 * peck + bob - 0.023 * open)
  head.rotation.set(
    -0.49 * peck - 0.71 * pitch,
    0.41 * Math.tanh(4 * Math.sin(clock * 1.83)) * (1 - peck) * grounded,
    -bank * 0.68
  )
  tail.scale.x = 0.94 + 0.75 * open
  tail.rotation.x = 0.12 * peck - 0.12 * pitch - 0.03 * stroke
  for (const { s, wing, hand, cover, foot } of sides) {
    wing.position.x = s * (0.049 + 0.005 * open)
    wing.rotation.set(0, -s * (1.74 * grounded + 0.051 * lift), s * (1.64 * grounded + stroke * open), 'ZYX')
    wing.scale.set(0.72 + 0.28 * open, 1, 0.49 + 0.51 * open)
    hand.rotation.set(lag * 0.37, -s * (0.064 * grounded + lift * (0.128 + lag * 0.18)), -s * lag, 'ZYX')
    hand.scale.z = 0.53 + 0.47 * open
    cover.rotation.y = s * 0.53 * grounded
    cover.scale.z = 0.48 + 0.52 * open
    const phase = (strides * 0.5 + (s > 0 ? 0.5 : 0)) % 1
    const swing = phase > 0.5 ? Math.sin((phase - 0.5) * tau) : 0
    const footfall = phase < 0.5 ? phase * 2 - 0.5 : 0.5 - ease(phase, 0.5, 1)
    foot.position.set(
      0.018 * s,
      0.011 + 0.023 * swing * walk + 0.068 * lift,
      0.008 + 0.0915 * walk * footfall + 0.069 * lift
    )
    foot.rotation.x = -0.89 * lift - 0.15 * walk * swing
  }
  const shade = size * (1 - ease(y, 0.025, 1.42))
  shadow
    .makeRotationY(yaw)
    .scale(scale.set(0.146 * shade, 1, 0.226 * shade))
    .setPosition(x, 0.017, z)
  rig.shadows.setMatrixAt(i, shadow)
}

export function cityPigeons(scene: T.Scene) {
  let rig: Rig | undefined
  let current = -1,
    at = home,
    trip: Trip | undefined
  let last = 0,
    clearSince = 0
  const forward = new T.Vector3()
  return (g: Simulation, camera: T.PerspectiveCamera) => {
    const { x, z } = camera.position
    let site = -1,
      dist2 = Infinity
    for (let i = 0; i < grounds.length; i++) {
      const p = grounds[i],
        d = (x - p.x) ** 2 + (z - p.z) ** 2
      if (d < 62 * 62) {
        site = i
        dist2 = d
        break
      }
    }
    const t = g.time
    if (site < 0 || g.state.upstairs || g.life.indoors) {
      if (rig?.root.parent) rig.root.removeFromParent()
      return
    }
    const origin = grounds[site]
    if (site !== current || t < last) {
      current = site
      at = home
      trip = undefined
      clearSince = t
    }
    last = t
    if (trip && t > trip.time + trip.duration + 0.574) {
      at = trip.end
      trip = undefined
      clearSince = t
    }
    if (!trip) {
      const near = disturbance(g, origin, at)
      if (near) {
        trip = escape(t, origin, at, near, site)
        g.sound('wings', { x: origin.x + at.x, z: origin.z + at.z })
      } else if (at !== home) {
        if (disturbance(g, origin, home, true)) clearSince = t
        else if (t > clearSince + 2.74) trip = journey(t, at, home, site % 2 ? 1 : -1)
      }
    }
    camera.getWorldDirection(forward)
    if ((origin.x - x) * forward.x + (origin.z - z) * forward.z < -11) {
      if (rig?.root.parent) rig.root.removeFromParent()
      return
    }
    // One skin for the entire flock, one instanced contact shadow. Leave
    // the bones out of the scene traversal when no square is within view.
    rig ??= pigeonRig(feeding.length)
    if (!rig.root.parent) scene.add(rig.root)
    rig.root.position.set(origin.x, 0, origin.z)
    const visibility = 1 - ease(dist2, 47 * 47, 62 * 62)
    for (let i = 0; i < feeding.length; i++) animate(rig, i, site, t, at, trip, visibility)
    rig.shadows.instanceMatrix.needsUpdate = true
  }
}
