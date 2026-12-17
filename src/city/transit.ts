import { groundY } from '../render/carpati/grade.ts'
import * as T from 'three'
import { clamp, local, type Box } from '../world.ts'
import { transitStops, busArrival, approachLength } from '../transit-stops.ts'
import { Batch } from './batch.ts'
import { penumbra } from './atlas.ts'
import { shelter } from './transit-shelter.ts'
import { coach, fleetMaterials, routePlate } from './transit-body.ts'

type Journey = { kind: string; at: number; duration: number; key?: string }

/** Only a fare transition takes over the camera. The two passenger
 * services at a terminus are static, with a matching physical footprint.
 * A new arrival at either bay temporarily replaces its waiting vehicle. */
export function createTransit(scene: T.Scene, mat: T.Material, contacts: Batch, solids: Box[]) {
  const cityStop = transitStops.find((s) => s.key === 'afi')!
  const home = new Batch(contacts, solids)
  shelter(home, cityStop)
  home.emit(scene, mat, 'I.T.B. / Cotroceni')
  const materials = fleetMaterials()
  const stationary = transitStops
    .filter((s) => s.stand)
    .map((s, i) => {
      const p = busArrival(s, 1)
      const { root, coachwork, move } = coach(scene, materials, i ? 0xe9a332 : 0xc8412c)
      root.position.set(p.x, 0, p.z)
      root.rotation.y = p.yaw
      root.visible = false
      move(1, 0)
      routePlate(coachwork, materials.paint, s)
      return { root, stop: s }
    })
  const live = coach(scene, materials, 0xc33625)
  live.root.visible = false
  const boards = new Map<string, T.Mesh>()
  let last: T.Mesh | undefined
  const shadow = new Batch()
  const shade = new Batch(shadow)
  shade.pool(0, 0, 4.53, 15.59)
  shade.pool(0, 0, 3.13, 13.19)
  shadow.emit(
    live.root,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      map: typeof document === 'undefined' ? null : penumbra(),
    }),
    'I.T.B. / umbră'
  )
  return function transit(camera: T.Camera, trip?: Journey) {
    const stop = trip?.kind === 'bus' ? transitStops.find((s) => s.key === trip.key) : undefined
    live.root.visible = !!stop
    if (stop && trip) {
      const k = clamp(trip.at / trip.duration, 0, 1)
      const ease = k * k * (3 - 2 * k)
      const p = busArrival(stop, k)
      const left = Math.max(0, 1 - k / 0.79)
      const distance = approachLength(stop) * (1 - left * left)
      const y = groundY(p)
      live.root.position.set(p.x, y, p.z)
      live.root.rotation.y = p.yaw
      live.coachwork.position.y = 0.019 * Math.sin(distance * 1.63) * left
      live.coachwork.rotation.x = -0.009 * left + 0.008 * Math.sin(k * 48) * left
      const opening = clamp((k - 0.79) / 0.162, 0, 1)
      live.move(opening * opening * (3 - 2 * opening), distance)
      if (!boards.has(stop.key)) boards.set(stop.key, routePlate(live.coachwork, materials.paint, stop))
      const board = boards.get(stop.key)!
      if (last !== board) {
        if (last) last.visible = false
        last = board
        board.visible = true
      }
      const scale = camera instanceof T.PerspectiveCamera ? clamp(1.36 / camera.aspect, 1, 1.8) : 1
      const at = local(p, 0, -1.47)
      const pos = local(p, (-5.65 - 1.42 * ease) * scale, (-9.8 + 5.23 * ease) * scale)
      camera.position.set(pos.x, y + 1.76 + 1.18 * ease, pos.z)
      camera.lookAt(at.x, y + 1.36 + 0.14 * ease, at.z)
      camera.updateMatrixWorld()
    }
    for (const { root, stop: s } of stationary) {
      const x = camera.position.x - root.position.x,
        z = camera.position.z - root.position.z
      root.visible = s !== stop && x * x + z * z < 155 * 155
    }
  }
}
