import * as T from 'three'
import { metroStops, platformSolids } from '../../metro-stops.ts'
import type { makePerson } from '../../models/people.ts'
import { passengers } from './commuters.ts'
import { runningLines } from './tunnels.ts'
import { stationHall } from './architecture.ts'
import { Batch } from '../batch.ts'
import { islandFurniture } from './fixtures.ts'
import { stationStone } from './stone.ts'

/** A trip moves the surroundings relative to the coach. On the island
 * travel is zero. The two trains and the player live directly in scene. */
export function metroStation(create?: typeof makePerson) {
  const scene = new T.Scene(),
    root = new T.Group()
  scene.name = 'Magistrala II'
  scene.background = new T.Color(0x0b121a)
  scene.fog = new T.Fog(0x0b121a, 24, 74)
  root.name = 'Metrou / stație'
  scene.add(root)
  const stones = stationStone()
  const rails = runningLines(root, stones.material)
  const furniture = new Batch()
  islandFurniture(furniture)
  const island = furniture.emit(root, stones.material, 'Metrou / mobilier')
  const halls: (T.Group | undefined)[] = []
  const crowd = create ? passengers(root, create) : undefined
  const soft = new T.HemisphereLight(0xffefd9, 0x8996a6, 1.97)
  const key = new T.DirectionalLight(0xfff0d7, 1.62)
  key.position.set(2.6, 8, 2.1)
  scene.add(soft, key)
  let current = -1
  function update(index: number, time: number, travel = 0, eye?: T.Vector3, hour = 16 + (17 + time) / 60) {
    if (!metroStops[index]) throw new RangeError('Metro stop ' + index)
    if (current !== index) {
      if (current >= 0) halls[current]!.visible = false
      const hall = (halls[index] ??= stationHall(index, stones.material))
      if (!hall.parent) root.add(hall)
      current = index
    }
    const subway = T.MathUtils.smoothstep(Math.abs(travel), 52, 87)
    soft.intensity = 1.97 - subway * 0.87
    key.intensity = 1.62 - subway * 1.1
    root.position.z = -travel
    const at = travel + (eye?.z ?? 0)
    if (eye) {
      island.visible = Math.abs(at) < 113
      halls[current]!.visible = Math.abs(at) < 134
    } else island.visible = halls[current]!.visible = true
    rails(at, !!eye)
    stones.update(index, time, travel, hour)
    crowd?.(index, time, travel, eye)
  }
  return { scene, solids: platformSolids, update, stock: stones.stock }
}
