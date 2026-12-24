import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import {
  Box3,
  Fog,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  Scene,
  Triangle,
  Vector3,
} from 'three'
import {
  decodeSurvey,
  perimeterLimit,
  shoreDepth,
  terrainFields,
  terrainSize,
  trackDistance,
} from '../src/fringe.ts'
import { marsh } from '../src/render/marsh.ts'
import { Batch, propSpans } from '../src/city/batch.ts'
import { createOutskirts } from '../src/city/outskirts.ts'
import { riverZ } from '../src/city/riverPath.ts'
import { Physics } from '../src/physics.ts'
import {
  bridgeOffset,
  beltway,
  circus,
  serviceRoad,
  orbitalRoad,
  orbitalLength,
  junctions,
  sectorPoint,
  fightPlaza,
  portGallery,
  heistSpot,
} from '../src/outer.ts'
import { boardingPlaces, busArrival, transitStops } from '../src/transit-stops.ts'
import {
  capitalRoad,
  capitalProgress,
  capitalLoops,
  landmarks,
  bonusSights,
  lots,
  unireaFloor,
} from '../src/outer-capital.ts'
import { local } from '../src/world.ts'
import { drySite } from '../src/water.ts'
import { navigation } from '../src/trails.ts'
import { circusShot } from '../src/city/trapeze.ts'
import { trainDeck, contactLevel } from '../src/city/railway.ts'
import { challenges, nightStart } from '../src/night/venues.ts'

test('Eight boulevards reach the outer shore and all other approaches retain the uneven inner waterline', () => {
  const limits = []
  for (const sign of [-1, 1]) {
    for (const swap of [true, false]) {
      const depth = (u, r) => (swap ? shoreDepth(u, r * sign) : shoreDepth(r * sign, u))
      for (let u = -perimeterLimit; u <= perimeterLimit; u++) {
        if (Math.abs(u) <= 411) assert.ok(depth(u, 411) < 0)
        assert.ok(depth(u, perimeterLimit) > 25)
        if (Math.abs(u) > 400 || u % 100 !== 0) continue
        let r = 411
        while (r < perimeterLimit && depth(u, r) < 0) r++
        if (Math.abs(u) === bridgeOffset) assert.ok(r >= 1225 && r <= 1254)
        else assert.ok(r >= 430 && r <= 489)
        limits.push(r)
      }
    }
    const x = sign * 412.5,
      z = riverZ(x)
    assert.equal(shoreDepth(x, z), 0)
    assert.ok(shoreDepth(x - sign, z) < 0)
    assert.ok(shoreDepth(x + sign, z) > 0)
    assert.ok(shoreDepth(x + sign, z + 19) < 0)
  }
  assert.equal(limits.length, 36)
  const old = limits.filter((r) => r < 490)
  assert.equal(old.length, 28)
  assert.ok(Math.max(...old) - Math.min(...old) > 30)
})

test('Packed terrain agrees with the live survey byte for byte and rejects incomplete sheets', async () => {
  const file = await readFile(new URL('../src/city/survey.bin', import.meta.url))
  const decoded = await decodeSurvey(new Response(file))
  assert.ok(Buffer.from(terrainFields()).equals(decoded), 'Survey out of date. Run npm run terrain.')
  await assert.rejects(decodeSurvey(new Response(null, { status: 404 })), /Missing terrain/)
  await assert.rejects(decodeSurvey(new Response(gzipSync('short'))), /dimensions/)
})

test('Filtered ground field stays within 36 cm of physical water along both estuaries and the full shore', () => {
  const map = terrainFields()
  const n = terrainSize
  assert.equal(map.length, n * n * 2)
  let inspected = 0
  for (let z = 1 - n / 2; z < n / 2; z++)
    for (let x = 1 - n / 2; x < n / 2; x++) {
      if (Math.max(Math.abs(x), Math.abs(z)) < 411) continue
      const depth = shoreDepth(x, z)
      if (Math.abs(depth) > 3) continue
      // At whole metres the fragment samples halfway between the four texel centres.
      const k = 2 * (x + n / 2 + n * (z + n / 2))
      const sample = (map[k] + map[k - 2] + map[k - 2 * n] + map[k - 2 * n - 2]) * 0.25
      assert.ok(Math.abs((sample * 64) / 255 - 32 - depth) < 0.36)
      inspected++
    }
  assert.ok(inspected > 17000)
})

const scene = new Scene()
scene.fog = new Fog(0xd8ae8a, 18, 224)
const fixtures = []
const sunlit = new MeshLambertMaterial()
const contacts = new Batch()
const update = createOutskirts(scene, sunlit, new MeshBasicMaterial(), contacts, fixtures)

test('In the gardens only houses are fixed. Every wild trunk and shadow can detach, clear of the tracks and Palace', () => {
  const stems = fixtures.filter((f) => f.kind === 'tree')
  assert.ok(stems.length > 220)
  assert.ok(fixtures.length > stems.length)
  const ids = new Set(stems.map((t) => t.prop.id))
  assert.equal(ids.size, stems.length)
  const shadows = contacts.emit(new Scene(), new MeshBasicMaterial(), 'Shadows')
  const leaves = scene.children.flatMap((m) => propSpans.get(m) ?? [])
  const props = new Set(fixtures.filter((f) => f.prop).map((s) => s.prop.id))
  assert.deepEqual(new Set(leaves.map((s) => s.id)), props)
  const shadowIds = new Set(propSpans.get(shadows).map((s) => s.id))
  for (const id of ids) assert.ok(shadowIds.has(id))
  for (const f of fixtures) {
    assert.ok(Math.max(Math.abs(f.x), Math.abs(f.z)) > 411)
    const garden = Math.max(Math.abs(f.x), Math.abs(f.z)) < 490
    if (garden) assert.ok(f.z > -408 || Math.abs(f.x) >= 99)
    if (!garden && f.kind !== 'tree') continue
    if (garden && f.kind === 'metal') {
      // The new bridges begin on the old island. Keep their guardrails on the deck.
      assert.ok(Math.abs(Math.abs(Math.min(Math.abs(f.x), Math.abs(f.z))) - bridgeOffset) <= 10.75)
      continue
    }
    const radius = Math.hypot(f.w, f.d) / 2
    assert.ok(shoreDepth(f.x, f.z) < -radius)
    assert.ok(trackDistance(f.x, f.z) > radius + 3.4)
    if (f.kind === 'tree') assert.equal(f.prop.kind, 'tree')
    else assert.ok(f.kind === 'concrete' && f.w > 5 && f.d > 3 && !f.prop)
  }
})

test('Offshore architecture is beyond the recovery contour and garden meshes have no collapsed faces', () => {
  const face = new Triangle()
  scene.traverse((m) => {
    if (!m.geometry) return
    const geometry = m.geometry,
      p = geometry.getAttribute('position')
    assert.ok(p.array.every(Number.isFinite))
    if (m.name.startsWith('Dincolo de dig')) {
      for (let i = 0; i < p.count; i++)
        if (p.getY(i) < 4) assert.ok(Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))) > perimeterLimit)
    }
    if (!geometry.index) return
    const ids = geometry.index.array
    for (let i = 0; i < ids.length; i += 3) {
      face.a.fromBufferAttribute(p, ids[i])
      face.b.fromBufferAttribute(p, ids[i + 1])
      face.c.fromBufferAttribute(p, ids[i + 2])
      assert.ok(face.getArea() > 1e-8, m.name)
    }
  })
})

test('The four far banks read from the avenues, share one lightweight material and never obstruct the map', () => {
  const banks = scene.children.filter((m) => m.name.startsWith('Dincolo de dig / cartier'))
  assert.ok(banks.length && banks.length <= 16)
  const material = banks[0].material
  assert.ok(banks.every((m) => m.material === material && !m.castShadow))
  // Hazed by the same air as the street in front of them.
  assert.match(material.fragmentShader, /uniform Air \{[^]*airlight\(normalize\(block-cameraPosition\)\)/)
  for (const { geometry } of banks) {
    const p = geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      assert.ok(Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))) > perimeterLimit)
    }
  }
  const camera = new PerspectiveCamera()
  for (let side = 0; side < 4; side++) {
    for (const d of [984, 1192]) {
      const p = sectorPoint(side, 0, d)
      camera.position.set(p.x, 1.7, p.z)
      update(0, camera, 0.83, 19.5)
      const rows = banks.filter((m) => m.visible)
      assert.ok(rows.length && rows.length <= 4)
      assert.ok(rows.every((m) => m.name.includes('cartier ' + side + ' /')))
      assert.ok(rows.reduce((n, m) => n + m.geometry.index.count / 3, 0) < 8000)
      assert.equal(material.uniforms.night.value, 0.83)
    }
  }
  update(0, camera, 0.93, 21, 6)
  assert.ok(banks.every((m) => !m.visible))
  camera.position.set(0, 2, 0)
  update(0, camera)
  assert.ok(banks.every((m) => !m.visible))
  assert.equal(material.uniforms.night.value, 0)
})

test('Move between city, power plant and rail bridge with local grass and a stable paused scene', () => {
  const camera = new PerspectiveCamera()
  const reed = scene.getObjectByName('Stufăriș')
  const local = scene.getObjectByName('Accelerat')
  const steam = scene.getObjectByName('Abur de la CET')
  update(0, camera)
  assert.equal(
    scene.children.some((m) => m.visible),
    false
  )
  camera.position.set(-429, 3, 121)
  update(3, camera, 0.52)
  assert.ok(steam.visible && reed.visible && !local.visible)
  assert.ok(reed.geometry.instanceCount > 100)
  // The GPU pool now holds one neighbourhood, so check the actual
  // root distances instead of comparing to a world-sized allocation.
  const roots = reed.geometry.attributes.root
  assert.ok(reed.geometry.instanceCount <= roots.count)
  for (let i = 0; i < reed.geometry.instanceCount; i++)
    assert.ok(Math.hypot(roots.getX(i) + 429, roots.getY(i) - 121) < 118)
  const version = reed.geometry.attributes.root.version
  const p = local.position.clone()
  update(3, camera, 0.52)
  assert.equal(reed.geometry.attributes.root.version, version)
  assert.ok(local.position.equals(p))
  camera.position.set(439, 2, 12)
  update(4, camera, 0.8)
  assert.ok(!steam.visible && local.visible && reed.visible)
  assert.notEqual(local.position.z, p.z)
  assert.equal(reed.material.uniforms.dusk.value, 0.8)
  camera.position.set(0, 0, 0)
  update(5, camera)
  assert.equal(reed.geometry.instanceCount, 0)
  assert.equal(
    scene.children.some((m) => m.visible),
    false
  )
})

test('Both eastern bridge structures pass beneath the railway and stay clear of both trains', () => {
  const rail = new Box3(new Vector3(519.76, 5.71, -300), new Vector3(530.24, 13.6, 300))
  const face = new Triangle()
  for (const u of [-bridgeOffset, bridgeOffset]) {
    const bridge = scene.getObjectByName('Pod / 3 / ' + u)
    const p = bridge.geometry.attributes.position
    const ids = bridge.geometry.index.array
    for (let i = 0; i < ids.length; i += 3) {
      face.a.fromBufferAttribute(p, ids[i])
      face.b.fromBufferAttribute(p, ids[i + 1])
      face.c.fromBufferAttribute(p, ids[i + 2])
      assert.equal(rail.intersectsTriangle(face), false, bridge.name + ' at face ' + i / 3)
    }
  }
})

test('CFR trains keep their wheelsets on the rails and their raised collector on the contact wire', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(528, 2, -200)
  for (const [name, x, speed, count] of [
    ['Accelerat', 522.6, -23.8, 18],
    ['Marfar', 527.4, 13.4, 26],
  ]) {
    update(7, camera)
    const mesh = scene.getObjectByName(name)
    assert.ok(mesh.visible)
    assert.equal(mesh.position.x, x)
    assert.equal(mesh.position.y, trainDeck)
    const p = mesh.geometry.attributes.position
    const axles = new Set()
    let height = 0
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      height = Math.max(height, y)
      assert.ok(y >= -1e-4)
      if (y > 1e-4) continue
      assert.ok(Math.abs(Math.abs(p.getZ(i)) - 0.72) < 0.001)
      axles.add(p.getX(i))
    }
    assert.equal(axles.size, count)
    assert.ok(Math.abs(trainDeck + height - contactLevel) < 0.015)
    const start = mesh.position.z
    update(8, camera)
    assert.ok(Math.abs(mesh.position.z - start - speed) < 1e-5)
  }
  camera.position.set(0, 0, 0)
  update(9, camera)
})

const space = new Physics(fixtures)
test('The longest traffic fits all four lanes, both service lanes and twenty links, including the eight bridge decks', () => {
  const truck = (p) => {
    if (!space.fits(p, 2.6, 10, p.yaw, false, 0)) assert.fail('Road blocked at ' + JSON.stringify(p))
  }
  for (let m = 0; m < orbitalLength; m++) {
    for (const lane of [-5.7, -2.1, 2.1, 5.7, serviceRoad - beltway - 2.5, serviceRoad - beltway + 2.5])
      truck(orbitalRoad(m, lane))
  }
  for (let i = 0; i < 4; i++)
    for (const u of junctions) {
      for (let d = Math.abs(u) === bridgeOffset ? 409 : beltway; d <= serviceRoad; d++) {
        for (const lane of [-2.4, 2.4]) truck({ ...sectorPoint(i, u + lane, d), yaw: (i * Math.PI) / 2 })
      }
    }
})

test('All four venue entrances, the van bay, the ring and the sound stage are level and reachable', () => {
  for (const id of challenges) {
    const { hero, car } = nightStart(id)
    assert.ok(space.fitsPerson(hero, 0), id)
    assert.ok(space.fits(car, 2.6, 6.45, car.yaw, false, 0), id)
  }
  assert.ok(space.fits(fightPlaza, 32, 32, 0, false, 0))
  assert.ok(space.fits(portGallery, 34, 36, 0, false, 0))
  assert.ok(space.fits(heistSpot, 11.2, 12, 0, false, 0))
  for (let r = beltway; r <= portGallery.z; r++) {
    assert.ok(space.fitsPerson({ x: portGallery.x, z: r }, 0))
    assert.ok(space.fitsPerson({ x: r, z: fightPlaza.z }, 0))
  }
})

test('Attractions move with game time and cull on leaving their district', () => {
  const camera = new PerspectiveCamera()
  const ride = scene.getObjectByName('Roata Mare')
  const wheel = scene.getObjectByName('Roata Mare / spițe')
  const seats = scene.getObjectByName('Roata Mare / nacelă')
  const freighter = scene.getObjectByName('Portul Liber / cargou')
  const load = scene.getObjectByName('Portul Liber / sarcină')
  const mill = scene.getObjectByName('Laminor / volant')
  const airliner = scene.getObjectByName('Aeroport / cursa de seară')
  camera.position.set(660, 3, 111)
  update(15, camera, 0.52)
  assert.ok(ride.visible && !freighter.visible && !mill.visible && !airliner.visible)
  const version = seats.instanceMatrix.version,
    angle = wheel.rotation.z
  update(15, camera, 1)
  assert.equal(seats.instanceMatrix.version, version)
  update(16, camera, 1)
  assert.notEqual(wheel.rotation.z, angle)
  assert.ok(seats.instanceMatrix.version > version)
  camera.position.set(-126, 3, 664)
  update(17, camera, 0.52)
  assert.ok(!ride.visible && freighter.visible && load.visible)
  const height = load.position.y
  update(18, camera, 0.52)
  assert.notEqual(load.position.y, height)
  camera.position.set(-635, 3, -150)
  update(19, camera)
  assert.ok(mill.visible && !freighter.visible)
  camera.position.set(120, 3, -665)
  update(3, camera)
  assert.ok(airliner.visible && !mill.visible)
})

test('All 32 capital loops leave both lanes and pavements unobstructed through bends and junctions', () => {
  for (const loop of capitalLoops.flat()) {
    assert.equal(loop.pieces.length, 4)
    for (let m = 0; m < loop.length; m += 0.773) {
      for (const sign of [-1, 1]) {
        const pose = capitalRoad(loop, m, sign * 2.5)
        const foot = capitalRoad(loop, m, sign * 8.3)
        if (!space.fits(pose, 2.6, 10, pose.yaw, false, 0) || !drySite(pose, 2.6, 10, pose.yaw, false))
          assert.fail('Vehicle lane blocked at ' + JSON.stringify(pose))
        if (!space.fitsPerson(foot, 0) || shoreDepth(foot.x, foot.z) > -1)
          assert.fail('Pavement blocked at ' + JSON.stringify(foot))
        if (Math.abs(capitalProgress(loop, pose) - m) > 1e-7) assert.fail('Incorrect station at ' + m)
      }
    }
  }
})

test('All landmark stops, nearby parking, the four civic plots and the Unirea shopping aisle fit', () => {
  for (const [site, p] of Object.entries({ ...landmarks, ...bonusSights, ...unireaFloor })) {
    assert.ok(space.fitsPerson(p, 0), site)
    assert.ok(shoreDepth(p.x, p.z) < -2, site)
    if (p.parking) assert.ok(space.fits(p.parking, 2.4, 6, p.parking.yaw, false, 0), site)
  }
  for (const [site, w, d] of [
    ['factory', 56, 40],
    ['village', 105, 92],
    ['promenade', 70, 34],
    ['alimentara', 55, 34],
  ]) {
    const p = lots[site]
    const center = local(p, 0, -d / 2)
    assert.ok(space.fits(center, w - 0.1, d - 0.1, p.yaw, false, 0), site)
  }
  const route = [
    landmarks.unirea,
    unireaFloor.entry,
    { x: 0, z: 1059 },
    { x: -9, z: 1059 },
    unireaFloor.clothes,
    { x: -15, z: 1063 },
    unireaFloor.fitting,
  ]
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1],
      b = route[i]
    for (let j = 0; j <= 140; j++) {
      const p = { x: a.x + ((b.x - a.x) * j) / 140, z: a.z + ((b.z - a.z) * j) / 140 }
      if (!space.fitsPerson(p, 0)) assert.fail('Unirea aisle blocked at ' + JSON.stringify(p))
    }
  }
})

test('All outlying fare stops have accessible doors and unobstructed, dry coach bays', () => {
  // A transition into a terminus temporarily replaces its waiting service.
  const laybys = fixtures.filter((s) => s.kind === 'bus')
  assert.equal(laybys.length, 2)
  const open = new Physics(fixtures.filter((s) => s.kind !== 'bus'))
  for (const [i, p] of transitStops.entries()) {
    if (p.key === 'afi') continue
    assert.ok(space.fitsPerson(boardingPlaces[i], 0), p.key)
    const door = local(busArrival(p, 1), 1.25, -4.58)
    assert.ok(Math.hypot(door.x - boardingPlaces[i].x, door.z - boardingPlaces[i].z) < 0.85, p.key)
    for (let step = 0; step <= 50; step++) {
      const bus = busArrival(p, step / 50)
      assert.ok(open.fits(bus, 2.77, 12.3, bus.yaw, false, 0), p.key)
      assert.ok(drySite(bus, 2.77, 12.3, bus.yaw, false), p.key)
    }
  }
})

test('Moving across turf cell boundaries shows every local root without uploading the full terrain', () => {
  const meshScene = new Scene(),
    camera = new PerspectiveCamera()
  const stems = []
  for (let x = -1264; x <= 1264; x += 32) for (let z = -1264; z <= 1264; z += 32) stems.push(x, z, 0.46, 0.6)
  const paint = marsh(meshScene, stems, [])
  const mesh = meshScene.getObjectByName('Stufăriș')
  const roots = mesh.geometry.attributes.root
  assert.ok(roots.count < stems.length / 16)
  for (const [x, z] of [
    [-1264, -1264],
    [-529, 1008],
    [-510, 1008],
    [493, 1099],
    [1167, -1125],
    [1264, 1264],
  ]) {
    camera.position.set(x, 1.9, z)
    paint(0, camera, 0)
    const actual = new Set()
    for (let i = 0; i < mesh.geometry.instanceCount; i++) actual.add(roots.getX(i) + ',' + roots.getY(i))
    const expected = new Set()
    for (let i = 0; i < stems.length; i += 4)
      if (Math.hypot(stems[i] - x, stems[i + 1] - z) < 118) expected.add(stems[i] + ',' + stems[i + 1])
    assert.deepEqual(actual, expected)
  }
})

test('Street clocks keep the same hour across districts, pauses and a skip to the evening', () => {
  const camera = new PerspectiveCamera()
  const hands = scene.getObjectByName('Ceas public / oră și minute')
  camera.position.set(17, 2, -1029)
  update(5, camera, 0.3, 17.25)
  assert.ok(hands.visible)
  const first = hands.instanceMatrix.array
  const version = hands.instanceMatrix.version
  // Local +y follows the hand. At quarter past, the front minute hand points east.
  assert.ok(first[20] > 0.62 && Math.abs(first[21]) < 0.001)
  update(5, camera, 0.3, 17.25)
  assert.equal(hands.instanceMatrix.version, version)
  update(5, camera, 1, 21.5)
  assert.ok(first[21] < -0.62 && Math.abs(first[20]) < 0.001)
  camera.position.set(-1020, 3, -18)
  update(5, camera, 1, 21.5)
  assert.ok(first[12] < -1020 && first[21] < -0.62)
  camera.position.set(0, 0, 0)
  update(5, camera, 1, 21.5)
  assert.equal(hands.visible, false)
})

test('GPS reaches Confecții through the real entrance and returns to the square without crossing glass', () => {
  for (const [from, to] of [
    [landmarks.unirea, unireaFloor.clothes],
    [unireaFloor.clothes, landmarks.unirea],
    [unireaFloor.fitting, landmarks.unirea],
    [unireaFloor.clothes, unireaFloor.fitting],
    [unireaFloor.fitting, unireaFloor.clothes],
    [unireaFloor.clerk, landmarks.unirea],
  ]) {
    const route = navigation(from, to, 0)
    assert.equal(route[0], from)
    assert.equal(route.at(-1), to)
    if (from === landmarks.unirea || to === landmarks.unirea) assert.ok(route.some((p) => p === unireaFloor.entry))
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1],
        b = route[i]
      for (let j = 0; j <= 96; j++) {
        const point = { x: a.x + ((b.x - a.x) * j) / 96, z: a.z + ((b.z - a.z) * j) / 96 }
        if (!space.fitsPerson(point, 0)) assert.fail('GPS crossed shop furniture at ' + JSON.stringify(point))
      }
    }
  }
})

test('Each suspended span is clear of tall vehicles and detaches with either of its real supports', () => {
  const supports = new Set(fixtures.filter((b) => b.prop?.kind === 'pole').map((b) => b.prop.id))
  let spans = 0
  scene.traverse((mesh) => {
    for (const span of propSpans.get(mesh) ?? []) {
      if (span.motion !== 'wire') continue
      spans++
      assert.ok(span.supports?.length)
      for (const post of [span.id, ...span.supports]) assert.ok(supports.has(post), mesh.name + ' / ' + post)
      const p = mesh.geometry.attributes.position
      for (let i = span.start; i < span.start + span.count; i++)
        if (p.getY(i) < 5.85) assert.fail('Insufficient clearance under ' + mesh.name)
    }
  })
  assert.ok(spans > 250)
})

test('Unirea fountains stay clear of street furniture and Sala has space for an open-air performance', () => {
  for (const x of [-28, 28]) {
    const around = fixtures.filter((b) => Math.hypot(b.x - x, b.z - 1019) < 6.31)
    assert.equal(around.length, 25)
    assert.ok(around.every((b) => b.kind === 'concrete' && !b.prop))
  }
  const stage = { x: -1038, z: -271.1 }
  assert.ok(space.fits(stage, 14, 6.4, 0, false, 0))
})

test('Shop guidance walks freely around shelves in every department and the fitting-room curtain', () => {
  let traversed = 0
  for (const x of [-29.1, -26, -21.84, -18, -15, -9, 4, 10, 14, 21.84, 27, 30]) {
    for (const z of [
      1.71, 4, 6.8, 12.4, 15.91, 17.1, 19.41, 20.72, 22.64, 24, 25.89, 27.13, 29.72, 32.13, 34.21, 36, 39,
    ]) {
      const p = { x, z: z + unireaFloor.entry.z }
      if (!space.fitsPerson(p, 0)) continue
      const path = navigation(p, unireaFloor.clothes, 0)
      assert.equal(path[0], p)
      assert.equal(path.at(-1), unireaFloor.clothes)
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i]
        const length = Math.hypot(b.x - a.x, b.z - a.z)
        assert.ok(length > 0)
        for (let d = 0; d < length; d += 0.26) {
          const q = { x: a.x + ((b.x - a.x) * d) / length, z: a.z + ((b.z - a.z) * d) / length }
          if (!space.fitsPerson(q, 0))
            assert.fail('Blocked at ' + JSON.stringify(q) + ' from ' + JSON.stringify(p))
        }
      }
      traversed++
    }
  }
  assert.ok(traversed > 153)
})

test('Directions lead through the open big top to the reserved seat, clear of the street and stanchions', () => {
  const front = circus.entry
  for (const [a, b] of [
    [{ x: 632, z: -104 }, circus.seat],
    [circus.seat, { x: 632, z: -104 }],
    [front, circus.seat],
    [circus.seat, front],
  ]) {
    const path = navigation(a, b, 0)
    assert.equal(path[0], a)
    assert.equal(path.at(-1), b)
    assert.ok(path.includes(front))
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        q = path[i]
      for (let j = 0; j <= 96; j++) {
        const point = { x: p.x + ((q.x - p.x) * j) / 96, z: p.z + ((q.z - p.z) * j) / 96 }
        if (!space.fitsPerson(point, 0))
          assert.fail('Obstruction on the way to the show at ' + JSON.stringify(point))
      }
    }
  }
  assert.ok(space.fitsPerson(front, 0))
  assert.ok(space.fitsPerson(circus.seat, 0))
  assert.ok(!space.fitsPerson({ x: 669.25 + 24.5, z: -78 }, 0))
  assert.ok(!space.fitsPerson({ x: 667 - 9.21, z: -78 }, 0))
})

test('The aerial duet stays in shot, pauses exactly and bows before the audience camera releases', () => {
  const cam = new PerspectiveCamera()
  const rig = scene.getObjectByName('Circ / trapeze')
  const cast = scene.getObjectByName('Circ / acrobați')
  const outside = scene.getObjectByName('Luna Park / circ')
  const inside = scene.getObjectByName('Circ / pista și tribune')
  rig.updateMatrixWorld()
  const joint = new Vector3()
  let high = 0
  for (const ratio of [16 / 9, 4 / 3, 0.62])
    for (let tick = 0; tick <= 24 * circus.duration; tick++) {
      const t = tick / 24
      const { camera, target, fov } = circusShot(t, ratio)
      cam.position.copy(camera)
      cam.lookAt(target.x, target.y, target.z)
      cam.aspect = ratio
      cam.fov = fov
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      update(91, cam, 0.85, 19.5, t)
      assert.ok(rig.visible)
      assert.equal(outside.visible, false)
      assert.equal(inside.visible, true)
      for (const mesh of rig.children) {
        const poses = mesh.instanceMatrix.array.subarray(0, mesh.count * 16)
        assert.ok(poses.every(Number.isFinite), 'Invalid rig transform at ' + t)
      }
      const a = cast.instanceMatrix.array
      assert.ok(cast.count >= 50 && cast.count <= a.length / 16)
      const n = cast.count / 2,
        seen = [true, true]
      for (let k = 0; k < cast.count; k++) {
        joint.fromArray(a, k * 16 + 12).applyMatrix4(rig.matrixWorld)
        if (!Number.isFinite(joint.x + joint.y + joint.z)) assert.fail('Invalid pose at ' + t)
        high = Math.max(high, joint.y)
        if (t < 0.5 || t > 22) assert.ok(joint.y < 2.32)
        joint.project(cam)
        if (Math.abs(joint.x) > 0.995 || Math.abs(joint.y) > 0.995) seen[Math.floor(k / n)] = false
      }
      assert.ok(seen[0] || seen[1], 'Framing error at ' + t + ' s on ' + ratio)
      if (t < 1 || t > 21) assert.deepEqual(seen, [true, true])
    }
  assert.ok(high > 9.2)
  const version = cast.instanceMatrix.version
  update(103, cam, 0.48, 17, circus.duration)
  assert.equal(cast.instanceMatrix.version, version)
  update(104, cam)
  assert.ok(inside.visible && outside.visible)
  cam.position.set(0, 0, 0)
  update(108, cam)
  assert.equal(rig.visible, false)
})

test('The carousel crank alternates both sets of carved horses while its turntable spins', () => {
  const camera = new PerspectiveCamera()
  const group = scene.getObjectByName('Carusel / călușei')
  camera.position.set(602, 3, 111)
  update(0, camera)
  assert.ok(group.visible)
  assert.equal(group.children.length, 2)
  assert.ok(group.children.every((row) => row.count === 6))
  const [a, b] = group.children
  assert.ok(a.position.y > 0 && a.position.y === -b.position.y)
  update(1, camera)
  assert.ok(a.position.y < 0 && a.position.y === -b.position.y)
  assert.ok(group.rotation.y > 0.4)
})

test('The bridge skyline keeps a single tower model in view, then releases it beyond the horizon', () => {
  const camera = new PerspectiveCamera()
  for (const [name, x, z, axis] of [
    ['Casa Scînteii / redacții', 0, -1128, 0],
    ['Hotel Intercontinental / camere și recepție', 1112, -104, 1],
  ]) {
    const near = scene.getObjectByName(name)
    const far = scene.getObjectByName(name + ' / contur')
    for (let distance = 0; distance <= 565; distance += 5) {
      camera.position.set(x - (axis ? distance : 0), 2, z + (axis ? 0 : distance))
      update(0, camera)
      assert.ok(!(near.visible && far.visible))
      if (distance <= 440) assert.ok(near.visible || far.visible, 'Skyline gap at ' + distance + ' m for ' + name)
      if (distance < 80) assert.ok(near.visible)
      if (distance > 280 && distance < 440) assert.ok(far.visible)
      if (distance >= 555) assert.equal(near.visible || far.visible, false)
    }
    assert.ok(far.geometry.index.count < near.geometry.index.count)
  }
  camera.position.set(0, 2, 0)
  update(0, camera)
})

test('There is room to walk in front of the press plinth and through the hotel portico', () => {
  for (let d = 997; d <= 1093; d += 0.5)
    for (const x of [-2, 0, 2]) {
      assert.ok(space.fitsPerson({ x, z: -d }, 0), 'Press square ' + x + ' / ' + d)
    }
  for (let d = 1048; d <= 1087; d += 0.5)
    for (const z of [-108, -104, -100]) {
      assert.ok(space.fitsPerson({ x: d, z }, 0), 'Hotel entrance ' + d + ' / ' + z)
    }
})
