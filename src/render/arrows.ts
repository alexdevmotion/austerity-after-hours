import * as T from 'three'
import type { Arrow } from '../combat/hunting.ts'
import { arrowGeometry } from '../models/hunting.ts'
import type { Simulation } from '../simulation.ts'
import { groundY } from './carpati/grade.ts'

const capacity = 24
const length = 0.76

/** Arrows in the air and standing in whatever they hit, in one draw. */
export function arrows(scene: T.Scene) {
  const mesh = new T.InstancedMesh(
    arrowGeometry(),
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.7 }),
    capacity
  )
  mesh.name = 'Arrows'
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.castShadow = true
  scene.add(mesh)
  const dummy = new T.Object3D(),
    ahead = new T.Vector3()
  const facing = new WeakMap<Arrow, T.Vector3>()
  return (g: Simulation) => {
    const list = g.action.bow.arrows
    mesh.count = Math.min(capacity, list.length)
    mesh.visible = mesh.count > 0
    if (!mesh.visible) return
    for (let i = 0; i < mesh.count; i++) {
      const a = list[i]
      const { x, z } = a.at
      const level = a.floor ? 5.1 : groundY(a.at)
      let dir = facing.get(a)
      if (!dir) facing.set(a, (dir = new T.Vector3()))
      if (a.stuck === undefined || !dir.lengthSq()) {
        const { velocity: v } = a
        const slope = a.floor ? 0 : (groundY({ x: x + v.x * 0.02, z: z + v.z * 0.02 }) - level) / 0.02
        dir.set(v.x, v.y + slope, v.z).normalize()
      }
      ahead.copy(dir)
      if (a.host && a.offset) ahead.applyAxisAngle(dummy.up, a.host.yaw - a.offset.yaw)
      // The point is buried a hand's breadth in a hit, then hums to rest.
      const depth = a.stuck === undefined ? 0 : 0.14
      const age = a.stuck === undefined ? 1 : a.time - a.stuck
      ahead.y += 0.05 * Math.sin(age * 95) * Math.exp(-7 * age)
      dummy.position.set(x, level + a.at.y, z).addScaledVector(ahead, depth - length)
      dummy.lookAt(x + ahead.x * 9, level + a.at.y + ahead.y * 9, z + ahead.z * 9)
      dummy.rotateY(Math.PI)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}
