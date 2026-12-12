import * as T from 'three'
import type { Simulation } from '../simulation.ts'
import { clamp } from '../world.ts'

type Piece = {
  p: T.Vector3
  v: T.Vector3
  scale: T.Vector3
  color: T.Color
  age: number
  spin: number
  yaw: number
  pitch: number
  landed: boolean
}

/** Loose boards are visual only once the crate or barricade has broken.
 * They shed energy on the street and at solid walls, then lie flat. */
export function fragments(scene: T.Scene) {
  const limit = 144,
    bits: Piece[] = []
  const boards = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), limit)
  boards.name = 'Street wreckage'
  boards.frustumCulled = false
  boards.castShadow = boards.receiveShadow = true
  boards.count = 0
  scene.add(boards)
  const dummy = new T.Object3D(),
    probe = new T.Vector3(),
    normal = new T.Vector3()
  let previous: Simulation | undefined
  return (g: Simulation, dt: number) => {
    if (g !== previous) {
      bits.length = 0
      previous = g
    }
    for (const ev of g.events) {
      if (ev.type !== 'debris') continue
      const wood = ev.kind === 'crate'
      const n = wood ? 18 : 12
      const travel = Math.hypot(ev.vx, ev.vz)
      const momentum = Math.min(0.57, 10 / Math.max(1, travel))
      for (let i = 0; i < n; i++) {
        const s = i % 2 ? 1 : -1,
          a = Math.random() * Math.PI * 2
        const power = 1.5 + Math.random() * 3.4
        const scale = wood
          ? new T.Vector3(0.29 + Math.random() * 0.54, 0.043, 0.08 + Math.random() * 0.05)
          : new T.Vector3(i < 4 ? 0.97 : 0.48, 0.054, i < 4 ? 0.207 : 0.094)
        const col = wood ? [0x734424, 0xaa7744, 0xc6905e] : [0xbc3c20, 0xd8d1b3, 0x414844]
        const color = new T.Color(col[i % col.length])
        const p = new T.Vector3(s * scale.x * 0.33, 0.1 + Math.random() * 0.76, s * 0.15).applyAxisAngle(
          up,
          ev.yaw
        )
        p.x += ev.at.x
        p.z += ev.at.z
        const v = new T.Vector3(
          ev.vx * momentum + Math.sin(a) * power,
          1.8 + Math.random() * 4.68,
          ev.vz * momentum + Math.cos(a) * power
        )
        if (bits.length >= limit) bits.shift()
        bits.push({
          p,
          v,
          scale,
          color,
          age: 0,
          spin: Math.random() * 12 - 6,
          yaw: ev.yaw,
          pitch: Math.random(),
          landed: false,
        })
      }
    }
    boards.count = 0
    for (let i = bits.length - 1; i >= 0; i--) {
      const q = bits[i],
        { p, v, scale } = q
      q.age += dt
      if (q.age > 24) {
        bits.splice(i, 1)
        continue
      }
      if (!q.landed && dt) {
        v.y -= 13.8 * dt
        probe.copy(p).addScaledVector(v, dt)
        const wall = g.space.trace(p, probe, 0, (a) => a.kind !== 'wall', 0.06)
        if (wall.actor) {
          normal.set(wall.actor.x - p.x, 0, wall.actor.z - p.z).normalize()
          v.reflect(normal).multiplyScalar(0.48)
          probe.copy(p).addScaledVector(v, dt)
        }
        p.copy(probe)
        q.yaw += q.spin * 0.46 * dt
        q.pitch += q.spin * dt
        if (p.y < 0.021 + scale.y * 0.5) {
          p.y = 0.021 + scale.y * 0.5
          v.y = Math.abs(v.y) * 0.29
          v.x *= 0.53
          v.z *= 0.53
          q.spin *= 0.48
          if (v.y < 0.61) {
            q.landed = true
            q.pitch = 0
          }
        }
      }
      dummy.position.copy(p)
      dummy.rotation.set(0, q.yaw, q.pitch, 'YXZ')
      dummy.scale.copy(scale).multiplyScalar(clamp(24 - q.age, 0, 1))
      dummy.updateMatrix()
      boards.setMatrixAt(boards.count, dummy.matrix)
      boards.setColorAt(boards.count++, q.color)
    }
    if (boards.count) {
      boards.instanceMatrix.needsUpdate = true
      boards.instanceColor!.needsUpdate = true
    }
  }
}
const up = new T.Vector3(0, 1, 0)
