import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from 'three'
import { Batch, propSpans } from '../src/city/batch.ts'
import { buildCounter } from '../src/city/queue-building.ts'
import { counters, queueSolids } from '../src/city/queue-life.ts'
import { makeProjector } from '../src/models/projector.ts'
import { houseWalls } from '../src/obstacles.ts'
import { windows } from '../src/paperwork.ts'
import { Physics } from '../src/physics.ts'
import { booth, jobs, officeWalls, offices, projector, rendezvous, tapes } from '../src/plan/districts.ts'
import { fallingScenery } from '../src/render/scenery.ts'
import { workstation } from '../src/render/workspace.ts'
import { Simulation } from '../src/simulation.ts'
import { afi, kiosks, local, sites } from '../src/world.ts'

const fixtures = [...houseWalls, ...officeWalls, ...queueSolids, projector]

test('A break takes the matching queue stock, belt or ticket machine with it, leaving the kiosk intact', () => {
  const bounds = new Map()
  const shadows = new Set()
  const point = new Vector3()
  const paint = new MeshBasicMaterial()
  for (const stall of counters) {
    const root = new Group()
    root.rotation.y = stall.yaw
    root.position.set(stall.x, 0, stall.z)
    const shade = new Batch()
    const update = buildCounter(root, new Batch(shade), paint, stall.office)
    update(0, 0, true, 1)
    const shadow = shade.emit(root, paint, 'Contact')
    root.updateMatrixWorld(true)
    for (const mesh of root.children) {
      const spans = propSpans.get(mesh) ?? []
      const p = mesh.geometry.attributes.position
      if (mesh.name === 'Bon de ordine') {
        assert.equal(spans[0].id, 'queue:ticket')
        assert.equal(spans[0].motion, 'hide')
      }
      if (mesh.name === 'Marfă') assert.equal(new Set(spans.map((s) => s.id)).size, 3)
      for (const span of spans) {
        if (mesh === shadow) {
          assert.equal(span.motion, 'hide')
          shadows.add(span.id)
        }
        if (span.motion !== 'move') continue
        const box = bounds.get(span.id) ?? new Box3()
        bounds.set(span.id, box)
        for (let i = span.start; i < span.start + span.count; i++)
          box.expandByPoint(point.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld))
      }
    }
  }
  // The enclosed shells stay put but their projecting counters shear off.
  assert.equal(queueSolids.filter((b) => !b.prop).length, 2)
  const fittings = queueSolids.filter((b) => b.prop)
  assert.equal(fittings.length, 9)
  assert.deepEqual(new Set(bounds.keys()), new Set(fittings.map((b) => b.prop.id)))
  for (const { x, z, w, d, height, prop } of fittings) {
    const b = bounds.get(prop.id)
    const centre = b.getCenter(point)
    assert.ok(Math.hypot(centre.x - x, centre.z - z) < 0.05, prop.id)
    const size = b.getSize(point)
    // The stanchions have a circular foot wider than the belt.
    const margin = prop.kind === 'rail' ? 0.33 : 0.08
    assert.ok(Math.abs(size.x - w) < margin && Math.abs(size.z - d) < margin, prop.id)
    if (prop.kind === 'bench') assert.ok(b.min.y > 0.45 && b.min.y < 1, prop.id)
    else assert.ok(b.min.y < 0.03, prop.id)
    assert.ok(Math.abs(b.max.y - height) < 0.09, prop.id)
    assert(shadows.has(prop.id), prop.id)
  }
})

test('Mission props have distinct repair IDs and the entire cinema trolley shares one collider', () => {
  const fittings = [...houseWalls, ...officeWalls, projector].filter((b) => b.prop)
  const ids = new Map(fittings.map((b) => [b.prop.id, b]))
  assert.equal(ids.size, fittings.length)
  const check = (id, p) => {
    const box = ids.get(id)
    assert(box && box.x === p.x && box.z === p.z, id)
  }
  for (const z of [21.2, 30.8]) check('afi:canopy:' + z, afi(14.47, z))
  check('reception', afi(28, 26))
  kiosks.forEach((p, i) => check('relay:' + i, p))
  check('tvr', sites.tower)
  for (const [id, p] of Object.entries(offices)) check('job:' + id, p)
  check('projector', projector)
  const scene = new Scene()
  makeProjector(scene, projector.x, projector.z)
  const [cart] = scene.children
  for (const part of cart.children) {
    const [range] = propSpans.get(part)
    assert.equal(range.id, projector.prop.id)
    assert.equal(range.motion, 'move')
    assert.equal(range.start, 0)
    assert.equal(range.count, part.geometry.attributes.position.count)
  }
})

test('A Dacia can break through the actual mission fixtures and both canopy poles. The AFI facade stops it.', () => {
  const space = new Physics(fixtures)
  const car = space.actor('dacia')
  const approaches = [
    ...Object.values(offices).map((o) => ['job:' + o.id, o]),
    ...kiosks.map((k, i) => ['relay:' + i, { ...k, yaw: 0 }]),
    ['tvr', { ...sites.tower, yaw: 0 }],
    ['projector', projector],
    ...[21.2, 30.8].map((z) => ['afi:canopy:' + z, { ...afi(14.47, z), yaw: -Math.PI / 2 }]),
  ]
  for (const box of queueSolids) {
    if (!box.prop) continue
    const { id } = box.prop
    // Archive boxes stand against the south wall. Other fixtures face the street.
    const side = id.startsWith('queue:produce:') ? 1 : 0
    approaches.push([id, { ...box, yaw: id === 'queue:files' ? 0 : counters[side].yaw }])
  }
  for (const [id, p] of approaches) {
    space.scenery.reset()
    car.reset({ ...local(p, 0, 6), yaw: p.yaw })
    const toe = id.endsWith(':counter') ? local(p, 0, 0.4) : p
    assert(!space.fitsPerson(toe, 0, car), id)
    car.body.setLinearVelocity({ x: -Math.sin(p.yaw) * 17, y: -Math.cos(p.yaw) * 17 })
    let breaks = 0
    for (let i = 0; i < 60; i++) for (const hit of space.step(1 / 60)) if (hit.broken?.id === id) breaks++
    assert.equal(breaks, 1, id)
    assert(space.fitsPerson(toe, 0, car), id)
    if (id.startsWith('afi:canopy:')) {
      assert(car.x < p.x)
      const ahead = space.trace({ ...p, y: 1 }, { ...p, x: p.x + 2, y: 1 }, 0, (a) => a === car)
      assert.equal(ahead.actor?.material, 'glass')
    }
  }
})

test('Each AFI fixture frees its own footprint on the right floor without displacing its neighbours', () => {
  const space = new Physics(houseWalls)
  const furniture = houseWalls.filter((b) => b.prop?.id.startsWith('afi:'))
  assert.equal(furniture.length, 15)
  for (const box of furniture) {
    const { prop, floor, w, d } = box
    const [base] = space.scenery.joints.get(prop.id).bases
    assert(!space.fitsPerson(box, floor), prop.id)
    const part = space.scenery.strike(base, 0, 0, 1, 16)
    assert.equal(part.floor, floor * 5.1, prop.id)
    assert(space.fits(box, w, d, 0, false, floor), prop.id)
    space.scenery.reset()
  }
})

function session() {
  const g = new Simulation(
    fixtures,
    () => {},
    () => {},
    false
  )
  const { scenery } = g.space
  g.load(null)
  function move({ x, z, yaw = 0 }) {
    const actor = g.state.driving ? g.car : g.hero
    actor.place({ x, z, yaw })
    Object.assign(g.player, { x, z, yaw })
  }
  function knockOver(id) {
    const base = scenery.joints.get(id).bases[0]
    g.strikeProp(base, base, 0, 1, 16)
    assert(scenery.broken.has(id) && !base.active, id)
    return base
  }
  return { g, scenery, move, knockOver }
}

test('E still starts every job, ticket, screening and broadcast after the equipment is knocked over', () => {
  const { g, move, knockOver } = session()
  function use(id) {
    const base = knockOver(id)
    g.interact()
    assert(base.active, id)
  }
  for (const id of jobs) {
    g.load(null)
    const at = rendezvous(id)
    g.state.driving = at.driving
    g.hero.active = !at.driving
    move(at.driving ? at.car : at.hero)
    use('job:' + id)
    assert.equal(g.plan.ride?.id ?? g.plan.panel?.kind, id)
  }
  g.load(null)
  move(windows[0])
  use('queue:ticket')
  assert.equal(g.state.file, 1)
  for (const [i, p] of kiosks.entries()) {
    move({ x: p.x, z: p.z + 1.4 })
    use('relay:' + i)
    assert(g.state.hacked.includes(i))
  }
  g.plan.archive.discover(tapes[0].id)
  g.plan.cinema.pin(1)
  move({ ...booth, yaw: projector.yaw })
  use('projector')
  assert.equal(g.plan.cinema.active?.n, 1)
  g.load(null)
  g.state.stage = 'tower'
  g.syncStory()
  move({ x: sites.tower.x, z: sites.tower.z + 1.4 })
  use('tvr')
  assert.equal(g.tuning, 0)
})

test('Mara can hand off the fallen meter. A relay under the player waits for an empty site before returning.', () => {
  const { g, scenery, move, knockOver } = session()
  knockOver('meter')
  g.syncStory()
  assert(g.cast[0].active)
  move(afi(12.4, 26))
  g.interact()
  assert.equal(g.life.panel, 'bill')
  g.life.key('KeyE')
  assert.equal(g.state.stage, 'meter')
  move(afi(12.5, 17))
  g.interact()
  assert.equal(g.state.stage, 'load')
  assert(!g.meter.active && !scenery.broken.has('meter'))
  const relay = knockOver('relay:0')
  move(kiosks[0])
  g.interact()
  assert.deepEqual(g.state.hacked, [0])
  assert(!relay.active)
  move(booth)
  const keys = new Set()
  for (let i = 0; i < 65; i++) g.step(keys, 1 / 60)
  assert(relay.active)
  assert(!g.meter.active)
})

test('A broken desk still allows hot water distribution from inside its footprint and leaves the lift usable', () => {
  const { g, scenery, move } = session()
  g.state.stage = 'lift'
  g.syncStory()
  move(sites.lift)
  g.interact()
  assert.equal(g.state.stage, 'desk')
  const [desk] = scenery.joints.get('reception').bases
  move(sites.desk)
  const keys = new Set()
  for (let i = 0; i < 3; i++) {
    g.action.attack(true)
    for (let j = 0; j < 32; j++) g.step(keys, 1 / 60)
  }
  assert(!desk.active && g.space.fitsPerson(desk, 1, g.hero))
  assert(!g.space.fitsPerson(desk, 0), 'the lift shaft below is still solid')
  move(desk)
  assert(g.space.occupied(desk))
  g.interact()
  assert.equal(g.life.panel, 'valves')
  g.life.key('Digit1')
  assert.equal(g.state.supply, 'city')
  assert.equal(g.state.stage, 'free')
  assert(!desk.active, 'no collision can reappear under the player')
  const checkpoint = JSON.stringify(g.state)
  move(sites.down)
  g.interact()
  assert(!g.state.upstairs)
  g.interact()
  assert(g.state.upstairs && desk.active)
  assert(!scenery.broken.has('reception'))
  g.load(checkpoint)
  assert(g.state.upstairs && desk.active && g.space.fitsPerson(g.hero, 1, g.hero))
})

test('Both desk screens, the emergency strips and the shadow go dark on impact and recover with power', (t) => {
  // Only the canvas lettering is stubbed. Build the actual office meshes and
  // run the same world-space vertex updates used by the game.
  const context = new Proxy({}, { get: () => () => {} })
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  t.after(() => {
    delete globalThis.document
  })
  const { scenery, knockOver } = session()
  const scene = new Scene(),
    campus = new Group(),
    office = new Group()
  campus.position.set(-300, 0, 200)
  office.position.y = 5.1
  scene.add(campus)
  campus.add(office)
  const shadow = new Batch(),
    room = new Batch(shadow)
  const power = workstation(campus, office, new Batch(), room)
  const paint = new MeshBasicMaterial()
  const body = room.emit(office, paint, 'Office')
  shadow.emit(office, paint, 'Shade')
  const draw = fallingScenery(scene)
  const camera = new PerspectiveCamera()
  power(0, false, true)
  const pieces = office.children.filter((m) => propSpans.get(m)?.some((s) => s.id === 'reception'))
  const screens = pieces.filter((m) => m.material.map)
  const strip = pieces.find((m) => m.isInstancedMesh)
  assert.equal(pieces.length, 7)
  const wheels = pieces.filter((m) => m.name.startsWith('Vana'))
  assert.deepEqual(
    wheels.map((w) => w.name),
    ['Vana · București', 'Vana · Scara B']
  )
  assert.deepEqual(
    screens.map((m) => m.visible),
    [true, false]
  )
  assert(strip.material.color.r > strip.material.color.g)
  const original = pieces.map((m) => m.geometry.attributes.position.array.slice())
  knockOver('reception')
  power(1, true, true)
  draw(scenery, 1, camera)
  for (const [i, mesh] of pieces.entries()) {
    const positions = mesh.geometry.attributes.position.array
    if (mesh !== body) assert(!positions.some(Boolean))
    else {
      const start = propSpans.get(mesh)[0].start * 3
      assert.deepEqual(positions.slice(0, start), original[i].slice(0, start), 'wall lettering stays put')
      assert.notDeepEqual(positions.slice(start), original[i].slice(start))
    }
  }
  scenery.restore('reception')
  draw(scenery, 2, camera)
  assert.deepEqual(
    screens.map((m) => m.visible),
    [false, true]
  )
  assert(strip.material.color.g > strip.material.color.r)
  // The chosen wheel turns first. The screens wait until there is water.
  power(3, false, true, 'block')
  power(3.4, false, true, 'block')
  assert(wheels[0].rotation.x === 0 && wheels[1].rotation.x > 0)
  assert.equal(screens[1].visible, false)
  power(4.4, true, true, 'block')
  assert(wheels[1].rotation.x > 0 && screens[1].visible)
  power(5, false, true)
  assert(wheels.every((w) => !w.rotation.x))
  power(5.1, true, true, 'city')
  power(5.5, true, true, 'city')
  assert(wheels[0].rotation.x > 0 && wheels[1].rotation.x === 0)
  pieces.forEach((m, i) => assert.deepEqual(m.geometry.attributes.position.array, original[i]))
})
