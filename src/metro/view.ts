import type * as T from 'three'
import { metroStation } from '../city/metro/index.ts'
import { makeMetroTrain } from '../city/metro/train.ts'
import { relative, track } from './line.ts'
import { makePerson } from '../models.ts'
import { property } from './property.ts'
import type { Metro } from './journey.ts'

/** Geometry is allocated on the first descent. The city and underground
 * share a renderer, camera and the same lighting and lens finishing pass. */
export function undergroundView() {
  const station = metroStation(makePerson)
  const props = property(station.scene)
  const models = ([1, -1] as const).map((direction) => {
    const train = makeMetroTrain(direction, makePerson)
    train.root.position.x = direction * track
    train.root.rotation.y = direction === 1 ? 0 : Math.PI
    station.scene.add(train.root)
    return train
  })
  function show(m: Metro, cam: T.PerspectiveCamera) {
    const g = m.g,
      eye = m.head
    cam.position.set(eye.x, eye.y, eye.z)
    cam.rotation.set(-g.pitch, g.viewYaw, eye.roll, 'YXZ')
    cam.fov = cam.aspect < 1 ? 79 : 68
    cam.near = 0.038
    cam.focus = 0
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    station.update(m.visual, m.time, m.travel, cam.position, g.life.hour)
    m.trains.forEach((train, i) => {
      const model = models[i]
      model.root.position.z = -relative(train.offset + m.travel)
      station.stock(i, model.root.position.z, train.doors)
      model.root.visible = Math.abs(model.root.position.z - cam.position.z) < 138
      if (model.root.visible) model.update(m.time, train.doors, train.speed, m.tunnel, cam.position, m.travel)
    })
    props(m)
    return station.scene
  }
  return { show }
}
