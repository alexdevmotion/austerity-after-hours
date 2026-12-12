import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial, Scene } from 'three'
import { random } from '../src/city/atlas.ts'
import { Batch, propSpans } from '../src/city/batch.ts'
import { campus, mallMarquee } from '../src/city/cotroceni.ts'
import { occupation } from '../src/city/occupation.ts'
import { riverScene, waterfront } from '../src/city/river.ts'
import { halfChannel, riverZ } from '../src/city/riverPath.ts'
import { lampAnchor, trafficLights, tree, trolley, verge } from '../src/city/street.ts'
import { lamps } from '../src/obstacles.ts'
import { Physics } from '../src/physics.ts'
import { waterDepth } from '../src/water.ts'
import { local } from '../src/world.ts'

const material = new MeshBasicMaterial()
function draw(g, scene = new Scene()) {
  return propSpans.get(g.emit(scene, material, 'Scenery')) ?? []
}

function coast(boxes, x, z, yaw) {
  const space = new Physics(boxes)
  const car = space.actor('dacia', { x, z, yaw })
  car.body.setLinearVelocity({ x: -Math.sin(yaw) * 24, y: -Math.cos(yaw) * 24 })
  const hits = [],
    events = []
  for (let i = 0; i < 53; i++) {
    for (const hit of space.step(1 / 60)) if (hit.broken) hits.push(hit.broken.kind)
    events.push(...space.water.events)
  }
  return { car, events, hits }
}

test('Street trees and wild trees both detach with their canopy and contact shadows, leaving the grate', () => {
  for (const wild of [false, true]) {
    const contacts = new Batch(),
      boxes = [],
      g = new Batch(contacts, boxes)
    tree(g, random(1989), 12, 5, wild)
    const [trunk] = boxes
    assert.equal(trunk.prop.kind, 'tree')
    const [body] = draw(g)
    const [shade] = draw(contacts)
    assert.equal(body.id, trunk.prop.id)
    assert.equal(body.start, wild ? 0 : 4)
    assert.equal(body.start + body.count, g.count)
    assert.equal(shade.id, body.id)
    assert.equal(shade.motion, 'hide')
    assert.equal(shade.count, contacts.count)
  }
})

test('All signal lenses and overhead lines have physical supports on their own streets', () => {
  const boxes = [],
    g = new Batch(undefined, boxes),
    lenses = new Batch()
  const signals = trafficLights(g, lenses)
  const bulbs = draw(lenses)
  assert.equal(signals.length, 9 * 9 * 4)
  assert.equal(new Set(boxes.map((b) => b.prop.id)).size, signals.length)
  for (const [i, signal] of signals.entries()) {
    assert.equal(boxes[i].prop.kind, 'signal')
    assert.equal(bulbs[i].id, boxes[i].prop.id)
    assert.equal(bulbs[i].motion, 'hide')
    assert.equal(bulbs[i].start, signal.offset)
    assert.equal(bulbs[i].count, 12)
  }
  const run = coast(boxes, 8.42, 15, 0)
  assert.deepEqual(run.hits, ['signal'])
  assert.ok(run.car.z < 5)

  const wires = new Batch()
  trolley(wires)
  const anchors = new Set()
  for (const span of draw(wires)) {
    assert.equal(span.motion, 'wire')
    assert.ok(span.supports.length)
    for (const id of [span.id, ...span.supports]) anchors.add(id)
  }
  for (const [i, [x, z, dx]] of lamps.entries()) {
    assert.equal(lampAnchor(x, z), i)
    // All north-south runs and the two rows along the tram corridor.
    assert.equal(anchors.has('lamp:' + i), !!dx || Math.abs(z - 100) < 8)
  }
})

test('The river has independent bridge and quay rails and no submerged walls', () => {
  const boxes = [],
    g = new Batch(undefined, boxes)
  for (let x = -350; x <= 350; x += 100) waterfront(g, boxes, x)
  const spans = draw(g)
  const props = new Set(boxes.filter((b) => b.prop).map((b) => b.prop.id))
  for (const span of spans) {
    for (const id of [span.id, ...(span.supports ?? [])]) assert.ok(props.has(id), id)
  }
  const fixed = boxes.filter((b) => !b.prop)
  assert.equal(fixed.length, 8)
  assert.ok(fixed.every((b) => b.w === 6.8 && b.d === 3.6 && Math.abs(b.z - riverZ(b.x)) > halfChannel))
  const rails = boxes.filter((b) => b.prop?.kind === 'rail')
  const banks = rails.filter((b) => b.w > b.d)
  assert.equal(new Set(rails.map((b) => b.prop.id)).size, 9 * 2 * 8 + 8 * 2 * 12)
  assert.equal(banks.length, 8 * 2 * 12)
  for (const rail of banks) {
    for (const side of [-1, 1]) {
      const end = local({ yaw: 0, ...rail }, (side * rail.w) / 2, 0)
      assert.ok(Math.abs(Math.abs(end.z - riverZ(end.x)) - halfChannel) < 1e-6)
    }
  }
  for (let x = -400; x <= 400; x += 100)
    for (const offset of [-12.5, 12.5]) assert.equal(rails.filter((b) => b.x === x + offset).length, 8)
  const { car, events, hits } = coast(boxes, 3, 345, -Math.PI / 2)
  assert.deepEqual(hits, ['rail'])
  assert.ok(waterDepth(car.x, car.z) > 1)
  assert.equal(events[0].type, 'enter')
})

test('Each promenade lantern controls only its own strip of water on the same bank, including reset', () => {
  const scene = new Scene(),
    boxes = [],
    broken = new Set()
  for (let x = -350; x <= 350; x += 100) waterfront(new Batch(undefined, boxes), boxes, x)
  const update = riverScene(scene)
  const { bankLights, position } = scene.getObjectByName('Dâmbovița').geometry.attributes
  const fixtures = boxes.filter((b) => b.prop?.id.startsWith('quay:'))
  assert.equal(fixtures.length, 64)
  for (const lamp of fixtures) {
    broken.add(lamp.prop.id)
    update(0, false, broken)
    const side = lamp.z < riverZ(lamp.x) ? 0 : 1
    let dark = 0
    for (const [i, value] of bankLights.array.entries()) {
      if (value) continue
      assert.equal(i % 2, side)
      assert.ok(Math.abs(position.getX(Math.floor(i / 2)) - lamp.x) <= 12.5)
      dark++
    }
    assert.equal(dark, 12)
    const version = bankLights.version
    update(1, false, broken)
    assert.equal(bankLights.version, version)
    broken.clear()
  }
  update(2, false, broken)
  assert.ok(bankLights.array.every((n) => n === 1))
})

test('AFI, shelters, vehicles and relay yards have no detached fixtures, unowned fires or stationary furniture', () => {
  const scene = new Scene(),
    boxes = [],
    fires = [],
    contacts = new Batch()
  const main = new Batch(contacts, boxes),
    clutter = new Batch(contacts, boxes)
  campus(scene, main, boxes, true, material)
  campus(scene, main, boxes, false, material)
  assert.ok(boxes.every((b) => b.prop || b.height >= 12 || Math.min(b.w, b.d) > 25))
  const run = coast(boxes, -271, 244, Math.PI)
  assert.deepEqual(run.hits, ['planter', 'tree'])
  assert.ok(run.car.z > 252 && run.car.z + run.car.d / 2 < 256.05, 'Pass the trunk and stop at the office wall')
  const buildings = boxes.length
  for (const [x, z] of [
    [-250, 150],
    [-250, 250],
    [150, -150],
    [-250, -50],
    [-150, -150],
  ])
    occupation(clutter, boxes, fires, x, z)
  verge(main, random(119), 250, 50)
  assert.ok(boxes.slice(buildings).every((b) => b.prop))
  const props = new Map(boxes.filter((b) => b.prop).map((b) => [b.prop.id, b.prop.kind]))
  assert.ok(fires.length >= 6)
  for (const f of fires) assert.ok(['barrel', 'wreck'].includes(props.get(f.prop)))
  const signs = propSpans.get(scene.getObjectByName('AFI Cotroceni'))
  assert.ok(signs.some((s) => s.id === mallMarquee))
  const structure = draw(main),
    debris = draw(clutter)
  assert.ok(structure.some((s) => s.id === mallMarquee))
  assert.ok(debris.some((s) => s.id === mallMarquee && s.motion === 'move'))
  const groups = new Set([...structure, ...debris].filter((s) => s.motion === 'move').map((s) => s.id))
  assert.deepEqual(groups, new Set(props.keys()))
  for (const shadow of draw(contacts)) {
    assert.equal(shadow.motion, 'hide')
    assert.ok(groups.has(shadow.id))
  }
})
