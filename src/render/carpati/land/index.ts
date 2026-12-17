import { verge } from './meadow.ts'
import * as T from 'three'
import type { Simulation } from '../../../simulation.ts'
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
  const root = new T.Group()
  root.name = 'Transfăgărășan'
  scene.add(root)
  const details: Detail[] = []
  let meadow: ReturnType<typeof verge> | undefined
  let stones: ReturnType<typeof moraine> | undefined
  let spray: ReturnType<typeof cascade> | undefined
  let trees: ReturnType<typeof woodland> | undefined
  let land: ReturnType<typeof mountains> | undefined
  function update(_g: Simulation, camera: T.PerspectiveCamera, mode = quality) {
    const p = camera.position
    root.visible = p.x < -265 && p.z < -265 && Math.min(p.x, p.z) < -521
    if (!root.visible) return
    if (!land) {
      const paint = palette(scene)
      land = mountains(root, paint)
      roadWorks(root, paint, edges, details)
      const labels = enamel(root)
      bridges(root, paint, details, labels)
      capraTunnel(root, paint, details, labels)
      electricity(root, paint, labels)
      wayfinding(root, paint, details, labels)
      labels.emit()
      trees = woodland(root, paint)
      spray = cascade(root, paint)
      stones = moraine(root, paint)
      meadow = verge(root, paint)
    }
    land(camera, mode)
    trees?.(camera, mode)
    spray?.(camera)
    stones?.(camera, mode)
    meadow?.(camera, _g.player, mode)
    for (const d of details) {
      const sphere = d.mesh.geometry.boundingSphere!
      d.mesh.visible = p.distanceToSquared(sphere.center) < (sphere.radius + d.distance) ** 2
    }
  }
  return { solids, overhangs, update }
}
