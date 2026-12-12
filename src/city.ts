import * as T from 'three'
import { paintAtlas, random, screenMap, penumbra } from './city/atlas'
import { Batch, pigment } from './city/batch'
import { campus, glazing } from './city/cotroceni'
import { block } from './city/blocks'
import { mast, outskirts, palace, plaza } from './city/landmarks'
import { riverScene, waterfront } from './city/river'
import { trafficLights, tree, trolley, verge } from './city/street'
import type { Box } from './world'

export function createCity(scene: T.Scene) {
  const solids: Box[] = []
  const material = new T.MeshBasicMaterial({
    map: paintAtlas(),
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.39,
    alphaToCoverage: true,
  })
  const windows = glazing()
  const contacts = new Batch()
  const screens = new Batch()
  const river = riverScene(scene)
  const rng = random(19891222)
  for (let x = -350; x <= 350; x += 100)
    for (let z = -350; z <= 350; z += 100) {
      const g = new Batch(contacts)
      if ((x === -250 && z === -50) || (x === 150 && z === -150)) {
        plaza(g, solids, x, z, x < 0)
        for (const u of [-1, 1])
          for (const v of [-1, 1]) {
            for (let i = 0; i < 4; i++) tree(g, rng, x + u * (26 + rng() * 7), z + v * (10 + i * 7))
          }
      } else if (x === -250 && (z === 150 || z === 250)) {
        campus(scene, g, solids, z === 150, windows)
      } else if (z === 350) {
        // Preserve the procedural sequence of the existing city across this replacement.
        const prior = new Batch()
        block(prior, new Batch(), [], rng, x, z)
        verge(prior, rng, x, z)
        waterfront(g, solids, x)
      } else block(g, screens, solids, rng, x, z)
      if (x === -150 && z === -150) mast(g, solids)
      if (z !== 350) verge(g, rng, x, z)
      g.emit(scene, material, 'Block ' + x + ' / ' + z)
    }
  contacts.emit(
    scene,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      map: penumbra(),
      depthWrite: false,
    }),
    'Contact shadows'
  )
  const landmarks = new Batch()
  palace(landmarks)
  outskirts(landmarks)
  trolley(landmarks)
  const lamps = new Batch()
  const signals = trafficLights(landmarks, lamps)
  landmarks.emit(scene, material, 'Skyline & transport')
  const solidColor = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const lights = lamps.emit(scene, solidColor, 'Semafoare').geometry.getAttribute('color')
  const screen = screenMap()
  screens.emit(scene, new T.MeshBasicMaterial({ map: screen.map }), 'Televiziunea de Stat')
  const colors = [0xff3518, 0xffb521, 0x34ffb3].map(pigment)
  const off = pigment(0x331e32)
  const day = new T.Color(0xffffff),
    evening = new T.Color(0xa6a6e2)
  let state = 0
  function update(time: number, liberated: boolean, broadcast: boolean, dusk = 0) {
    material.color.copy(day).lerp(evening, dusk)
    windows.color.copy(material.color)
    river(time)
    const mode = liberated ? 2 : broadcast ? 1 : 0
    if (state !== mode) {
      state = mode
      screen.redraw(state)
    }
    let dirty = false
    for (const group of signals) {
      const phase = (time + 100 + group.phase) % 20
      const active = phase < 9 ? 2 : phase < 10 ? 1 : 0
      if (active === group.active) continue
      group.active = active
      dirty = true
      for (let j = 0; j < 12; j++) {
        const c = j >> 2 === active ? colors[active] : off
        lights.setXYZ(group.offset + j, c.r, c.g, c.b)
      }
    }
    if (dirty) lights.needsUpdate = true
  }
  update(0, false, false)
  return { solids, update }
}
