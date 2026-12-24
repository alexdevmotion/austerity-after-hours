import * as T from 'three'
import { rocks } from '../../borgo/rocks.ts'
import type { Box } from '../../world.ts'
import { shard } from '../carpati/land/scree.ts'
import type { Palette } from './paint.ts'

const list = rocks()
export function rockSolids(solids: Box[]) {
  for (const r of list)
    if (r.size > 0.75)
      solids.push({
        x: r.x,
        z: r.z,
        w: r.size * 1.5,
        d: r.size * 1.3,
        yaw: r.yaw,
        height: r.size * 1.1,
        kind: 'concrete',
      })
}
export function boulders(root: T.Group, palette: Palette) {
  const mesh = new T.InstancedMesh(shard(true), palette.boulder, list.length)
  const o = new T.Object3D()
  list.forEach((r, i) => {
    o.position.set(r.x, r.y, r.z)
    o.rotation.set(0.13 * Math.sin(i), r.yaw, 0.11 * Math.cos(i * 1.7))
    o.scale.set(r.size, r.size * r.flat, r.size)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  })
  mesh.name = 'Bolovani'
  mesh.castShadow = mesh.receiveShadow = true
  mesh.computeBoundingSphere()
  root.add(mesh)
}
