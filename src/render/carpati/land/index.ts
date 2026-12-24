import { verge } from './meadow.ts'
import * as T from 'three'
import type { Simulation } from '../../../simulation.ts'
import { hazards } from '../../../carpati/planting.ts'
import { lineProtection } from './safety.ts'
import { enamel } from './enamel.ts'
import { bridges } from './bridges.ts'
import { capraTunnel } from './tube.ts'
import { woodland } from './woodland.ts'
import { cascade } from './cascade.ts'
import { wayfinding } from './wayfinding.ts'
import { electricity } from './monument.ts'
import { moraine } from './moraine.ts'
import { palette } from './paint.ts'
import { mountains } from './ground.ts'
import { roadWorks, type Detail } from './road.ts'

export function buildRange(scene: T.Scene, quality: number) {
  const { edges, solids, overhangs } = lineProtection()
  solids.push(...hazards())
  const root = new T.Group()
  root.name = 'Transfăgărășan'
  scene.add(root)
  const details: Detail[] = []
  let refresh: ((g: Simulation, camera: T.PerspectiveCamera, mode: number) => void) | undefined
  // All of this takes over half a second, so the drive up spreads it across
  // the last stretch before the first slope comes into view.
  function* construction() {
    const paint = palette(scene)
    yield
    const land = yield* mountains(root, paint)
    yield* roadWorks(root, paint, edges, details)
    const labels = enamel(root)
    bridges(root, paint, details, labels)
    yield
    capraTunnel(root, paint, details, labels)
    yield
    electricity(root, paint, labels)
    wayfinding(root, paint, details, labels)
    labels.emit()
    yield
    const trees = yield* woodland(root, paint)
    yield
    const spray = cascade(root, paint)
    yield
    const stones = moraine(root, paint)
    yield
    const meadow = verge(root, paint)
    refresh = (g, camera, mode) => {
      land(camera, mode)
      trees(camera, mode)
      spray(camera)
      stones(camera, mode)
      meadow(camera, g.player, mode)
    }
  }
  const work = construction()
  const within = (p: T.Vector3, margin: number) =>
    p.x < margin - 265 && p.z < margin - 265 && Math.min(p.x, p.z) < margin - 521
  /** Returns true on the frame that finishes the mountains, while they can still be compiled out of sight. */
  function update(g: Simulation, camera: T.PerspectiveCamera, mode = quality) {
    const p = camera.position
    root.visible = within(p, 0)
    const built = refresh
    if (!built && within(p, 130))
      do work.next()
      while (root.visible && !refresh)
    if (!root.visible) return !built && !!refresh
    refresh!(g, camera, mode)
    for (const d of details) {
      const sphere = d.mesh.geometry.boundingSphere!
      d.mesh.visible = p.distanceToSquared(sphere.center) < (sphere.radius + d.distance) ** 2
    }
    return !built
  }
  return { solids, overhangs, update }
}
