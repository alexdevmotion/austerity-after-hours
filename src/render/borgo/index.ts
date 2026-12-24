import * as T from 'three'
import { borgoDepth, borgoElevation } from '../../borgo/terrain.ts'
import type { Simulation } from '../../simulation.ts'
import type { Box } from '../../world.ts'

/** Terrain, road, forest and water of Pasul Bârgăului. The castle itself
 * belongs to the Dracula view. */
export function buildBorgo(scene: T.Scene, _quality: number) {
  const solids: Box[] = []
  const overhangs: T.Box3[] = []
  const land = new T.PlaneGeometry(760, 760, 190, 190).rotateX(-Math.PI / 2).translate(890, 0, -890)
  const at = land.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i),
      z = at.getZ(i)
    at.setY(i, borgoDepth(x, z) < 0 ? borgoElevation(x, z) + 0.01 : -3)
  }
  land.computeVertexNormals()
  const mesh = new T.Mesh(land, new T.MeshLambertMaterial({ color: 0x596044 }))
  mesh.name = 'Borgo / teren'
  mesh.receiveShadow = true
  scene.add(mesh)
  return {
    solids,
    overhangs,
    update(_g: Simulation, camera: T.PerspectiveCamera, _detail: number): boolean | void {
      mesh.visible = camera.position.x > 380 && camera.position.z < -380
    },
  }
}
