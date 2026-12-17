import * as T from 'three'
import { penumbra } from '../../../city/atlas.ts'
import { Batch } from '../../../city/batch.ts'
import type { Box, Pose } from '../../../world.ts'
import { bake, lanterns } from './lamps.ts'

export type Draw = (g: Batch, fine: Batch, room: Batch) => void
export type Lot = (
  name: string,
  origin: Pose,
  floor: number,
  draw: Draw,
  detailRange?: number,
  farRange?: number,
  insideRange?: number
) => void

/** Keep world X/Z in the mesh so its fixtures and decals share an origin.
 * A single Y translation leaves collision and camera heights ground-relative. */
export function blocks(parent: T.Group, material: T.MeshLambertMaterial) {
  const solids: Box[] = [],
    overhangs: T.Box3[] = []
  const contacts = new Map<number, { shade: Batch; glow: Batch }>()
  const meshes: { mesh: T.Mesh; bounds: T.Box3; range: number }[] = []
  const shadow = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    opacity: 0.73,
    map: typeof document === 'undefined' ? null : penumbra(),
  })
  const light = new T.MeshBasicMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    vertexColors: true,
    map: shadow.map,
    depthWrite: false,
    opacity: 0,
  })

  function emit(g: Batch, y: number, name: string, range: number, cast: boolean, mat: T.Material = material) {
    if (!g.count) return
    const mesh = g.emit(parent, mat, name)
    mesh.position.y = y
    mesh.castShadow = cast
    const bounds = new T.Box3()
      .setFromBufferAttribute(mesh.geometry.getAttribute('position') as T.BufferAttribute)
      .translate(mesh.position)
    meshes.push({ mesh, bounds, range })
    return mesh.geometry
  }

  const lot: Lot = (name, p, y, draw, detail = 70, far = 390, interior = 43) => {
    if (!contacts.has(y)) contacts.set(y, { shade: new Batch(), glow: new Batch() })
    const { shade, glow } = contacts.get(y)!
    const main = new Batch(shade, solids, overhangs).frame(p.x, p.z, p.yaw)
    const fine = new Batch(shade).frame(p.x, p.z, p.yaw)
    const room = new Batch(shade).frame(p.x, p.z, p.yaw)
    draw(main, fine, room)
    const lamps = lanterns([main, fine, room], glow)
    for (const geo of [
      emit(main, y, name, far, true),
      emit(fine, y, name + ' / detalii', detail, false),
      emit(room, y, name + ' / interior', interior, false),
    ])
      if (geo) bake(geo, lamps)
  }

  function finish() {
    for (const [y, { shade, glow }] of contacts) {
      emit(shade, y + 0.026, 'Carpați / contact', 126, false, shadow)
      emit(glow, y + 0.052, 'Carpați / felinare', 176, false, light)
    }
    contacts.clear()
  }

  function cull(p: T.Vector3, quality: number, night: number) {
    light.opacity = 0.306 * night
    light.visible = night > 0.012
    const scale = quality > 0 ? 1 : 0.79
    for (const { mesh, bounds, range } of meshes) {
      const x = Math.max(0, bounds.min.x - p.x, p.x - bounds.max.x)
      const y = Math.max(0, bounds.min.y - p.y, p.y - bounds.max.y)
      const z = Math.max(0, bounds.min.z - p.z, p.z - bounds.max.z)
      mesh.visible = x * x + y * y + z * z < (range * scale) ** 2
    }
  }
  return { lot, solids, overhangs, cull, finish }
}
