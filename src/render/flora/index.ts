import * as T from 'three'
import { carpet } from './cover.ts'
import { forest, type Plant } from './forest.ts'
import { reaches, type Cover, type Gaze } from './placement.ts'
import { air, smoothEdges } from './shade.ts'

export type { Species } from '../../models/flora/species.ts'
export type { Plant } from './forest.ts'
export type { Cover } from './placement.ts'
export interface Flora {
  /** Every frame the region is visible. */
  update(camera: T.PerspectiveCamera, detail: number): void
}

const ahead = new T.Vector3()
const gaze: Gaze = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: -1, half: 1 }
/** The wind follows the clock of the wet streets, so it stops in a pause. */
function clockOf(root: T.Object3D) {
  let top = root
  while (top.parent) top = top.parent
  const ground = top.getObjectByName('Wet asphalt & pavement') as
    T.Mesh<T.BufferGeometry, T.ShaderMaterial> | undefined
  return {
    time: ground?.material.uniforms.time as { value: number } | undefined,
    fog: (top as T.Scene).fog as T.Fog | null,
  }
}
/** Reads the camera into the values that every plant shader shares. */
function follow(root: T.Object3D) {
  let world: ReturnType<typeof clockOf> | undefined
  return (camera: T.PerspectiveCamera, detail: number) => {
    world ??= clockOf(root)
    const reach = reaches[detail]
    if (world.time) air.clock.value = world.time.value % 6283
    air.near.value = reach.near
    air.middle.value = reach.middle
    air.blend.value = reach.blend
    air.fine.value = detail ? 1 : 0
    air.eye.value.copy(camera.position)
    camera.getWorldDirection(ahead)
    const tan = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom
    gaze.half = Math.atan(tan * Math.hypot(1, camera.aspect))
    gaze.x = camera.position.x
    gaze.y = camera.position.y
    gaze.z = camera.position.z
    gaze.dx = ahead.x
    gaze.dy = ahead.y
    gaze.dz = ahead.z
    air.gaze.value.set(ahead.x, ahead.y, ahead.z, gaze.half)
    smoothEdges(detail === 2)
    return { reach, range: Math.min(camera.far, world.fog ? world.fog.far * 1.04 : camera.far) }
  }
}
/** The sward bends away from these feet. */
export const tread = (x: number, z: number) => void air.walker.value.set(x, z)

/** Plants instanced trees and shrubs a few cells at a time. The last step
 * returns the update. Collision with the trunks stays with the region. */
export function* plantForest(root: T.Object3D, plants: Plant[], name: string): Generator<void, Flora> {
  const draw = yield* forest(root, plants, name)
  const look = follow(root)
  return {
    update(camera, detail) {
      const { reach, range } = look(camera, detail)
      draw(gaze, reach, range)
    },
  }
}

/** Grass, ferns and fallen leaves around the camera. Nothing is stored for
 * the rest of the region: `ground` is altitude and `cover` is sampled again
 * as the player moves. Return undefined on roads, water and stone. */
export function undergrowth(
  root: T.Object3D,
  ground: (x: number, z: number) => number,
  cover: (x: number, z: number) => Cover | undefined
): Flora {
  const draw = carpet(root, ground, cover)
  const look = follow(root)
  return {
    update(camera, detail) {
      draw(gaze, look(camera, detail).reach)
    },
  }
}
