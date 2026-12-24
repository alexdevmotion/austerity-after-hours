import * as T from 'three'
import type { Simulation } from '../simulation.ts'
import { shed } from '../models/vehicles/damage.ts'
import { clamp, distance, type Point } from '../world.ts'
import { groundY } from './carpati/grade.ts'

type Part = {
  mesh: T.Mesh
  /** Half extents of the box that stands in for the part. */
  half: T.Vector3
  /** Inverse inertia about each axis of that box, for a unit mass. */
  ease: T.Vector3
  velocity: T.Vector3
  spin: T.Vector3
  age: number
  calm: number
}
const life = 45,
  limit = 10
const corner = new T.Vector3(),
  arm = new T.Vector3(),
  slip = new T.Vector3(),
  push = new T.Vector3(),
  turn = new T.Vector3(),
  probe = new T.Vector3(),
  size = new T.Vector3(),
  step = new T.Quaternion(),
  back = new T.Quaternion()

/** Angular answer of the box to a torque, in world space. */
function answer(p: Part, torque: T.Vector3) {
  back.copy(p.mesh.quaternion).invert()
  return torque.applyQuaternion(back).multiply(p.ease).applyQuaternion(p.mesh.quaternion)
}
/** Impulse along a unit direction that changes the speed there by `change`. */
function strike(p: Part, along: T.Vector3, change: number) {
  const inverse = 1 + answer(p, turn.crossVectors(arm, along)).cross(arm).dot(along)
  push.copy(along).multiplyScalar(change / inverse)
  p.velocity.add(push)
  p.spin.add(answer(p, turn.crossVectors(arm, push)))
  return change / inverse
}
const up = new T.Vector3(0, 1, 0)

/** Bumpers, grilles and mirrors that a crash tears off land on their corners,
 * slide to rest and lie in the road until the player has long driven on. */
export function tornParts(scene: T.Scene) {
  const parts: Part[] = []
  const blows: { x: number; z: number; time: number }[] = []
  let run: Simulation['space'] | undefined,
    last = -1
  const drop = (i: number) => {
    const [p] = parts.splice(i, 1)
    scene.remove(p.mesh)
    p.mesh.geometry.dispose()
  }

  function accept(g: Simulation) {
    while (shed.length) {
      const { geometry, material, matrix } = shed.shift()!
      const mesh = new T.Mesh(geometry, material)
      matrix.decompose(mesh.position, mesh.quaternion, mesh.scale)
      // Loading a game or changing a model also takes parts off, silently.
      const near = (p: Point, reach: number) => Math.hypot(p.x - mesh.position.x, p.z - mesh.position.z) < reach
      if (g.state.upstairs || !blows.some((b) => g.time - b.time < 1.2 && near(b, 6))) {
        geometry.dispose()
        continue
      }
      geometry.computeBoundingBox()
      const half = geometry.boundingBox!.getSize(size).multiplyScalar(0.5).clone()
      half.set(Math.max(0.03, half.x), Math.max(0.03, half.y), Math.max(0.03, half.z))
      const { x, y, z } = half
      const ease = new T.Vector3(3 / (y * y + z * z), 3 / (x * x + z * z), 3 / (x * x + y * y))
      let car = g.car
      for (const actor of g.traffic?.roadVehicles ?? [])
        if (actor.active && distance(actor, mesh.position) < distance(car, mesh.position)) car = actor
      // It leaves with the speed the car has kept, off the end it hung on.
      const out = slip.set(mesh.position.x - car.x, 0, mesh.position.z - car.z).normalize()
      const s = parts.length % 2 ? 1 : -1
      const velocity = new T.Vector3(
        car.velocity.x * 0.8 + out.x * 1.3,
        1.5 + 0.05 * car.speed,
        car.velocity.y * 0.8 + out.z * 1.3
      )
      const spin = new T.Vector3(out.z * -2.4, s * 1.9, out.x * 2.4 + s * 0.8)
      mesh.name = 'Torn part'
      mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh)
      if (parts.length >= limit) drop(0)
      parts.push({ mesh, half, ease, velocity, spin, age: 0, calm: 0 })
    }
  }

  function move(g: Simulation, p: Part, dt: number) {
    const { mesh, velocity, spin, half } = p,
      at = mesh.position
    velocity.y -= 9.81 * dt
    probe.copy(at).addScaledVector(velocity, dt)
    const wall = g.space.trace(at, probe, 0, (a) => a.kind !== 'wall', 0.08)
    if (wall.actor) {
      velocity.x *= -0.32
      velocity.z *= -0.32
      spin.y += 1.4
    } else at.copy(probe)
    const w = spin.length()
    if (w > 1e-4) {
      mesh.quaternion.premultiply(step.setFromAxisAngle(turn.copy(spin).divideScalar(w), w * dt)).normalize()
      spin.multiplyScalar(1 - 0.35 * dt)
    }
    let depth = 0
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? half.x : -half.x, i & 2 ? half.y : -half.y, i & 4 ? half.z : -half.z)
      arm.copy(corner).applyQuaternion(mesh.quaternion)
      const low = groundY({ x: at.x + arm.x, z: at.z + arm.z }) + 0.012 - (at.y + arm.y)
      if (low < 0) continue
      depth = Math.max(depth, low)
      slip.crossVectors(spin, arm).add(velocity)
      if (slip.y >= 0) continue
      const bounce = slip.y < -1.2 ? 0.28 : 0
      const load = strike(p, up, -slip.y * (1 + bounce))
      slip.crossVectors(spin, arm).add(velocity)
      slip.y = 0
      const v = slip.length()
      if (v < 1e-3) continue
      // Steel on asphalt.
      const grip = Math.min(v, (0.45 * load) / 0.6)
      strike(p, slip.divideScalar(-v), grip)
    }
    at.y += depth * 0.7
    p.calm = velocity.lengthSq() + spin.lengthSq() * 0.05 < 0.05 && depth > 0 ? p.calm + dt : 0
  }

  return (g: Simulation) => {
    if (g.space !== run || g.time < last) {
      while (parts.length) drop(0)
      blows.length = 0
      run = g.space
    }
    const dt = clamp(g.time - last, 0, 0.14)
    last = g.time
    for (const ev of g.events)
      if (ev.type === 'crash') blows.push({ x: ev.x, z: ev.z, time: g.time })
      else if (ev.type === 'impact' && !ev.broken && ev.speed > 6)
        blows.push({ x: ev.at.x, z: ev.at.z, time: g.time })
    if (blows.length > 6) blows.splice(0, blows.length - 6)
    if (shed.length) accept(g)
    const slices = Math.ceil(dt * 90)
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]
      p.age += dt
      const away = distance(g.player, p.mesh.position)
      if (p.age > life + 4 || (p.age > 12 && away > 70)) {
        drop(i)
        continue
      }
      if (p.calm < 0.5) for (let k = 0; k < slices; k++) move(g, p, dt / slices)
      // The street sweepers come unseen: it sinks into the wet road.
      if (p.age > life) p.mesh.position.y -= dt * 0.06
    }
  }
}
