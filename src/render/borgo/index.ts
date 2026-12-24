import * as T from 'three'
import {
  borgoElevation,
  lakeDepth,
  nearestRoad,
  onBridge,
  stream,
  yardDistance,
  yards,
} from '../../borgo/terrain.ts'
import { planting, trunks } from '../../borgo/planting.ts'
import { cliffs } from '../../borgo/rocks.ts'
import { canopy } from '../../borgo/wood.ts'
import type { Simulation } from '../../simulation.ts'
import type { Box } from '../../world.ts'
import { enamel } from '../carpati/land/enamel.ts'
import { plantForest, undergrowth, type Cover } from '../flora/index.ts'
import { boulders, rockSolids } from './boulders.ts'
import { viaduct, straitBridge } from './bridges.ts'
import { carts } from './cart.ts'
import { flock } from './flock.ts'
import { chevrons, lineside, telephone, yard } from './furniture.ts'
import { crag } from './cliff.ts'
import { hills } from './ground.ts'
import { inn } from './inn.ts'
import { palette } from './paint.ts'
import { belvedere, boards, forecourt, jetty, logs, stana, troita } from './props.ts'
import { roadWorks } from './road.ts'
import { waters } from './water.ts'

const cover: Cover = { grass: 0, fern: 0, leaves: 0, turn: 0.5 }
/** What grows underfoot, or nothing on roads, water, yards and stone. */
function floor(x: number, z: number): Cover | undefined {
  const p = nearestRoad(x, z)
  if (p.edge < 0.9 || onBridge(p)) return
  if (
    yardDistance(x, z, yards.inn) < 1 ||
    yardDistance(x, z, yards.gate) < 1 ||
    yardDistance(x, z, yards.castle) < 6
  )
    return
  if (stream.nearest(x, z).distance < 4 || lakeDepth(x, z) > -1.5) return
  const wood = canopy(x, z)
  const verge = Math.max(0, 1 - Math.max(0, p.edge - 3) / 6)
  cover.grass = Math.min(1, 0.95 - 0.85 * wood + 0.7 * verge)
  cover.fern = 0.38 * wood * (1 - wood * 0.4) + 0.12 * verge
  cover.leaves = 0.2 + 0.75 * wood
  cover.turn = 0.42 + 0.3 * Math.sin(x * 0.043) * Math.cos(z * 0.037)
  return cover
}

/** Terrain, road, forest and water of Pasul Bârgăului. The castle itself
 * belongs to the Dracula view. */
export function buildBorgo(scene: T.Scene, quality: number) {
  const solids: Box[] = []
  const overhangs: T.Box3[] = []
  const root = new T.Group()
  root.name = 'Pasul Bârgăului'
  scene.add(root)
  // Physics needs every wall, post and trunk from the first frame. Only the
  // drawing waits for the player to come this way.
  const site = yard(solids, overhangs)
  const labels = enamel(root)
  inn(site, labels)
  straitBridge(site, labels)
  viaduct(site)
  lineside(site)
  chevrons(site)
  telephone(site)
  boards(site, labels)
  troita(site)
  stana(site)
  logs(site)
  belvedere(site)
  jetty(site)
  forecourt(site)
  rockSolids(solids)
  solids.push(...cliffs(), ...trunks())
  let refresh: ((g: Simulation, camera: T.PerspectiveCamera, detail: number) => void) | undefined

  // The corner takes a good second to build. The drive out along either
  // avenue spreads it over the last few hundred metres.
  function* construction() {
    const paint = palette(scene)
    yield
    const land = yield* hills(root, paint)
    yield* roadWorks(root, paint)
    waters(root, paint)
    yield
    boulders(root, paint)
    crag(root, paint)
    yield
    labels.emit()
    const built: { mesh: T.Mesh; reach: number }[] = []
    for (const { batch, name, reach, shadow } of site.pieces) {
      if (!batch.count) continue
      const mesh = batch.emit(root, paint.trim, name)
      if (!shadow) mesh.castShadow = false
      built.push({ mesh, reach })
      yield
    }
    const wood = yield* plantForest(root, [...planting()], 'Codrii Bârgăului')
    const herbs = undergrowth(root, borgoElevation, floor)
    const sheep = flock(root),
      traffic = carts(root)
    refresh = (g, camera, detail) => {
      land(camera, detail)
      sheep(g.time, camera.position)
      traffic(g, camera.position)
      for (const { mesh, reach } of built) {
        const ball = mesh.geometry.boundingSphere!
        mesh.visible = camera.position.distanceTo(ball.center) - ball.radius < reach * (0.7 + 0.15 * detail)
      }
      wood.update(camera, detail)
      herbs.update(camera, detail)
    }
  }
  const work = construction()
  const within = (p: T.Vector3, margin: number) =>
    p.x > 330 - margin && p.z < margin - 330 && p.x - p.z > 1180 - margin
  return {
    solids,
    overhangs,
    /** Returns true on the frame that finishes the region. */
    update(g: Simulation, camera: T.PerspectiveCamera, detail = quality): boolean {
      const p = camera.position
      root.visible = within(p, 0)
      const built = refresh
      if (!built && within(p, 130))
        do work.next()
        while (root.visible && !refresh)
      if (!root.visible) return !built && !!refresh
      refresh!(g, camera, detail)
      return !built
    },
  }
}
