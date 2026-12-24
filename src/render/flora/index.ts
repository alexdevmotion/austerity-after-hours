import * as T from 'three'
import { firs } from '../carpati/land/spruce.ts'

export type Species =
  'beech' | 'birch' | 'maple' | 'oak' | 'spruce' | 'fir' | 'hazel' | 'dogwood' | 'bramble' | 'fern'
export interface Plant {
  species: Species
  /** Foot of the trunk. */
  x: number
  y: number
  z: number
  /** Full height in metres. */
  height: number
  yaw: number
  /** 0 is summer green, 1 is the deepest autumn colour of the species. */
  turn: number
}
export interface Flora {
  /** Every frame the region is visible. */
  update(camera: T.PerspectiveCamera, detail: number): void
}
/** Plants instanced trees and shrubs a few cells at a time. The last step
 * returns the update. Collision with the trunks stays with the region. */
export function* plantForest(root: T.Object3D, plants: Plant[], name: string): Generator<void, Flora> {
  const { material, far } = firs()
  const mesh = new T.InstancedMesh(far, material, plants.length)
  const o = new T.Object3D()
  plants.forEach((p, i) => {
    o.position.set(p.x, p.y, p.z)
    o.rotation.y = p.yaw
    o.scale.set(p.height * 0.42, p.height, p.height * 0.42)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  })
  mesh.name = name
  mesh.computeBoundingSphere()
  root.add(mesh)
  yield
  return { update() {} }
}

export interface Cover {
  /** Share of the ground hidden by each, 0 to 1. */
  grass: number
  fern: number
  leaves: number
  /** 0 is summer green, 1 is dry autumn grass. */
  turn: number
}
/** Grass, ferns and fallen leaves around the camera. Nothing is stored for
 * the rest of the region: `ground` is altitude and `cover` is sampled again
 * as the player moves. Return undefined on roads, water and stone. */
export function undergrowth(
  _root: T.Object3D,
  _ground: (x: number, z: number) => number,
  _cover: (x: number, z: number) => Cover | undefined
): Flora {
  return { update() {} }
}
