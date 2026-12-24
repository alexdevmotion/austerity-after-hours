import * as T from 'three'
import { paintAtlas, random, screenMap, penumbra, facade, blank } from './city/atlas'
import { occupation, type Fire } from './city/occupation'
import { printAtlas } from './city/posters'
import { gusts, makeWeatheredMaterial, street } from './city/surfaces'
import { wallDetail } from './city/walls'
import { flatPower } from './city/capital/rooms'
import { Batch, pigment } from './city/batch'
import { campus, glazing } from './city/cotroceni'
import { block } from './city/blocks'
import { mast, palace, plaza } from './city/landmarks'
import { createTransit } from './city/transit.ts'
import { metroEntrances } from './city/metro/entrances.ts'
import { pecoStation } from './city/peco/index.ts'
import { createOutskirts } from './city/outskirts'
import { riverScene, waterfront } from './city/river'
import { trafficLights, tree, trolley, verge } from './city/street'
import type { Box } from './world'
import type { Broken } from './scenery'

// The fog conceals all window detail at the far end of a boulevard. Keep
// silhouettes there with one roof and four textured quads per building.
function silhouette(scene: T.Scene, material: T.Material, boxes: Box[]) {
  const g = new Batch()
  for (const { x, z, w, d, height } of boxes) {
    if (!height || height < 8 || Math.min(w, d) < 12) continue
    for (let i = 0; i < 4; i++) {
      const wide = i % 2 ? d : w
      const tile = facade((Math.abs(Math.floor(x + z)) + i) % 10)
      g.frame(x, z, (i * Math.PI) / 2)
      g.panel(0, height / 2, (i % 2 ? w : d) / 2, wide, height, tile, 0x897e70)
    }
    const a = w / 2,
      b = d / 2
    g.frame(x, z)
    g.quad([-a, height, b], [a, height, b], [a, height, -b], [-a, height, -b], 0x383938, blank)
  }
  if (!g.count) return null
  const mesh = g.emit(scene, material, 'Distant street')
  mesh.visible = false
  return mesh
}

/** Share of the flats with a lamp on. One bulb of 40 W per room, and early nights. */
export function lampsOn(hour: number) {
  const bump = (at: number, wide: number) => Math.exp(-(((((hour - at + 36) % 24) - 12) / wide) ** 2))
  return Math.min(0.46, 0.035 + 0.4 * bump(19, 2.6) + 0.26 * bump(6, 1.1) + 0.1 * bump(16, 1.4))
}

const atlasSizes = [2048, 3072, 4096]

export function createCity(scene: T.Scene, quality: number) {
  const solids: Box[] = []
  const overhangs: T.Box3[] = []
  const fires: Fire[] = []
  wallDetail(quality)
  street.value.x = quality ? 1 : 0
  const clutter = makeWeatheredMaterial(printAtlas())
  const districts: { x: number; z: number; main: T.Mesh; distant: T.Mesh | null; debris: T.Mesh }[] = []
  const heading = new T.Vector3()
  const material = makeWeatheredMaterial(paintAtlas(atlasSizes[quality]))
  const horizon = new T.MeshBasicMaterial({ map: material.map, vertexColors: true, side: T.DoubleSide })
  function setQuality(level: number) {
    if (level === quality) return
    quality = level
    wallDetail(level)
    street.value.x = level ? 1 : 0
    material.map?.dispose()
    material.map = horizon.map = paintAtlas(atlasSizes[level])
  }
  const windows = glazing()
  const contacts = new Batch()
  const spill = (contacts.spill = new Batch())
  const screens = new Batch()
  const river = riverScene(scene)
  const rng = random(19891222)
  for (let x = -350; x <= 350; x += 100)
    for (let z = -350; z <= 350; z += 100) {
      const first = solids.length
      const g = new Batch(contacts, solids, overhangs)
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
      const distant =
        z === 350 || (x === -250 && (z === 150 || z === 250)) || (x === -150 && z === -150)
          ? null
          : silhouette(scene, horizon, solids.slice(first))
      const debris = new Batch(contacts, solids)
      occupation(debris, solids, fires, x, z)
      districts.push({
        x,
        z,
        distant,
        debris: debris.emit(scene, clutter, 'Occupation ' + x + ' / ' + z),
        main: g.emit(scene, material, 'Block ' + x + ' / ' + z),
      })
    }
  const outer = createOutskirts(scene, material, horizon, contacts, solids, overhangs)
  const transit = createTransit(scene, material, contacts, solids)
  const entrances = metroEntrances(scene, material, solids, overhangs)
  const fuel = pecoStation(scene, material, contacts, overhangs)
  const decal = { vertexColors: true, transparent: true, map: penumbra(), depthWrite: false }
  const shadows = contacts.emit(scene, new T.MeshBasicMaterial(decal), 'Contact shadows')
  const glow = new T.MeshBasicMaterial({ ...decal, blending: T.AdditiveBlending, fog: false })
  const strength = { value: 0 }
  glow.onBeforeCompile = (shader) => {
    shader.uniforms.strength = strength
    shader.fragmentShader =
      'uniform float strength;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      // Added light fades out with distance. Fog would turn it into a haze.
      outgoingLight*=strength*exp(-.012/gl_FragCoord.w);
      #include <opaque_fragment>`
      )
  }
  const puddlesOfLight = spill.emit(scene, glow, 'Shop light')
  const skyline = new Batch(undefined, solids)
  palace(skyline)
  skyline.emit(scene, horizon, 'Skyline')
  const landmarks = new Batch(undefined, solids)
  trolley(landmarks)
  const lamps = new Batch()
  const signals = trafficLights(landmarks, lamps)
  solids.push(...fuel.solids)
  landmarks.emit(scene, material, 'Transport')
  const solidColor = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const lights = lamps.emit(scene, solidColor, 'Semafoare').geometry.getAttribute('color')
  const screen = screenMap()
  screens.emit(scene, new T.MeshBasicMaterial({ map: screen.map }), 'Televiziunea de Stat')
  const colors = [0xff3518, 0xffb521, 0x34ffb3].map(pigment)
  const off = pigment(0x331e32)
  const day = new T.Color(0xffffff),
    evening = new T.Color(0x9cabdf)
  let state = 0
  const fireOrigins = fires.map(({ x, z }) => ({ x, z }))
  function update(
    time: number,
    liberated: boolean,
    broadcast: boolean,
    dusk = 0,
    camera?: T.Camera,
    printed = false,
    screened = false,
    broken?: ReadonlyMap<string, Broken>,
    hour?: number,
    showSeconds?: number
  ) {
    material.color.copy(day).lerp(evening, dusk)
    windows.color.copy(material.color)
    clutter.color.copy(material.color)
    horizon.color.copy(material.color)
    const outside = showSeconds === undefined
    shadows.visible = puddlesOfLight.visible = outside
    strength.value = 0.35 + 0.35 * dusk
    if (camera) {
      entrances(camera, outside)
      fuel.update(camera, outside, dusk)
      camera.getWorldDirection(heading)
      const far = scene.fog instanceof T.Fog ? scene.fog.far : 260
      for (const { x, z, main, distant, debris } of districts) {
        const dx = x - camera.position.x,
          dz = z - camera.position.z
        const rangeSq = dx * dx + dz * dz
        const depth = dx * heading.x + dz * heading.z
        // Use view depth for the skyline so a wide-aspect view keeps side streets.
        const detailed = !distant || depth < far + 18
        main.visible = outside && detailed
        if (distant) distant.visible = outside && !detailed
        debris.visible = outside && rangeSq < 208 * 208
      }
    }
    gusts.value = time
    if (hour !== undefined) {
      street.value.y = lampsOn(hour)
      street.value.z = flatPower(hour)
      street.value.w = hour >= 19 && hour < 22 ? 1 : 0
    }
    outer(time, camera, dusk, hour, showSeconds)
    river(time, liberated, broken)
    for (let i = 0; i < fires.length; i++) {
      const fire = fires[i],
        origin = fireOrigins[i]
      const f = fire.prop && broken?.get(fire.prop)
      fire.x = origin.x
      fire.z = origin.z
      if (!f) continue
      const elapsed = Math.max(0, time - f.at + 1 / 60)
      const along = f.slide * (1 - (1 - Math.min(1, elapsed / f.duration)) ** 3) * (f.kind === 'wreck' ? 0.85 : 1)
      const u = Math.min(1, elapsed / 0.2)
      const side = f.side * u * (2 - u)
      fire.x += along * f.dx + side * f.dz
      fire.z += along * f.dz - side * f.dx
    }
    const mode = broadcast ? 1 : screened && time % 16 > 7 ? 4 : liberated ? 2 : printed ? 3 : 0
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
  return { solids, overhangs, fires, material, transit, update, setQuality, peco: fuel.litres }
}
