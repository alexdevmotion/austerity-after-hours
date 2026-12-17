import * as T from 'three'
import type { Box } from '../../world.ts'
import { penumbra } from '../atlas.ts'
import { gardens } from './garden.ts'
import { coastalGulls } from './gulls.ts'
import { Batch } from '../batch.ts'
import { chessGarden, cafe, sailing } from './lake.ts'
import { coastalPaint } from './paint.ts'
import { evangelia } from './evangelia.ts'
import { obelisk, welcome } from './signals.ts'
import { reception, studio } from './reception.ts'
import { beach } from './beach.ts'
import { forum } from './forum.ts'
import { ring } from './ring.ts'
import { summerTheatre } from './theatre.ts'
import { lodging } from './lodging.ts'
import { camping } from './camp.ts'
import { shops } from './shops.ts'
import { lanes } from './lane.ts'
export { beachTowels } from './beach.ts'
export { chessSet } from './chess.ts'

export type Place = (
  name: string,
  draw: (g: Batch, detail: Batch) => void,
  range?: number,
  horizon?: number
) => void

export function buildLitoral(scene: T.Scene, city: T.MeshLambertMaterial, solids: Box[], overhangs: T.Box3[]) {
  const { material, summer } = coastalPaint(city)
  const flock = coastalGulls(scene)
  const resort = new T.Group()
  resort.name = 'Litoral / Costinești'
  scene.add(resort)
  const walls: Box[] = []
  const shade = new Batch()
  // An avenue may be 160 m long but only 10 m wide. A sphere around
  // its whole length keeps tableware visible from blocks away. Test the
  // nearest point of each lot instead, before Three's frustum culling.
  const meshes: { mesh: T.Mesh; box: T.Box3; limit: number }[] = []
  const place: Place = (name, draw, range = 66, horizon = 296) => {
    const main = new Batch(shade, walls, overhangs),
      fine = new Batch()
    draw(main, fine)
    function emit(g: Batch, name: string, reach: number) {
      if (!g.count) return
      const mesh = g.emit(resort, material, 'Costinești / ' + name)
      const box = new T.Box3().setFromBufferAttribute(mesh.geometry.getAttribute('position') as T.BufferAttribute)
      if (g === fine) mesh.castShadow = false
      meshes.push({ mesh, box, limit: reach ** 2 })
    }
    emit(main, name, horizon)
    emit(fine, name + ' / detalii', range)
  }
  place('Șah', chessGarden, 54)
  place('Iole pe lac', sailing, 57)
  place('Terasa', cafe, 49)
  place('Semnal de Tabără', obelisk, 90, 361)
  place('Biroul de Turism pentru Tineret', reception, 45, 241)
  place('Radio Vacanța', studio, 48, 244)
  beach(place)
  forum(place)
  lodging(place)
  camping(place)
  shops(place)
  lanes(place)
  place('Teatrul de vară', summerTheatre, 56)
  place('Discoteca Ring', ring, 59)
  place('Epava E. Evangelia', evangelia, 150, 422)
  place('Intrare / Nord', (g) => welcome(g, 967, 626, 2.717), 45, 228)
  place('Intrare / Vest', (g) => welcome(g, 647, 1001, -1.978), 45, 228)
  gardens(place, walls)
  solids.push(...walls)
  const shadows = shade.emit(
    resort,
    new T.MeshBasicMaterial({
      map: typeof document === 'undefined' ? null : penumbra(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
    'Costinești / contact'
  )
  return (camera: T.PerspectiveCamera, time: number, dusk: number) => {
    flock(camera, time, dusk)
    const p = camera.position
    resort.visible = p.x >= 307 && p.z >= 275 && p.x + p.z > 925
    if (!resort.visible) return
    shadows.visible = p.x > 483 && p.z > 450 && p.x + p.z > 1160
    material.color.copy(city.color)
    summer.value.set(time, dusk)
    for (const { mesh, box, limit } of meshes) {
      const x = Math.max(0, box.min.x - p.x, p.x - box.max.x)
      const z = Math.max(0, box.min.z - p.z, p.z - box.max.z)
      const y = Math.max(0, box.min.y - p.y, p.y - box.max.y)
      mesh.visible = x * x + y * y + z * z < limit
    }
  }
}
