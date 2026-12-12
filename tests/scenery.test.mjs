import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Batch, propSpans } from '../src/city/batch.ts'
import { tree } from '../src/city/street.ts'
import { random } from '../src/city/atlas.ts'
import { Physics } from '../src/physics.ts'
import { Powertrain } from '../src/motor.ts'
import { fallingScenery } from '../src/render/scenery.ts'
import { Simulation } from '../src/simulation.ts'

const dt = 1 / 60
const camera = new T.PerspectiveCamera()
const trunk = { x: 0, z: 0, w: 0.34, d: 0.34, height: 5.1, kind: 'tree', prop: { id: 'test', kind: 'tree' } }
const carStart = { x: 0, z: 7, yaw: 0 }
function impact(p, speed, style = 0) {
  const car = p.actor('dacia', carStart, 0, style)
  car.body.setLinearVelocity({ x: 0, y: -speed })
  const hits = []
  for (let i = 0; i < 80; i++) hits.push(...p.step(dt))
  return { car, hits }
}

test('Walking and a parking nudge stop, a heavy truck snaps the same trunk at the same speed', () => {
  const p = new Physics([trunk]),
    walker = p.actor('walker', { x: 0, z: 1.9, yaw: 0 })
  for (let i = 0; i < 230; i++) {
    walker.walk(0, 4.7, dt)
    p.step(dt)
  }
  assert.ok(walker.z > 0.45 && !p.scenery.broken.size)
  walker.active = false
  const soft = impact(p, 4.8, 7)
  assert.ok(soft.car.z > 1.5 && p.scenery.broken.size === 0)
  soft.car.active = false
  const heavy = impact(p, 4.8, 9)
  assert.equal(heavy.hits.filter((e) => e.broken).length, 1)
  assert.ok(heavy.car.longitudinal > 0 && heavy.car.longitudinal < 4.8)
  assert.ok(p.fitsPerson(trunk, 0, heavy.car))
})

test('Only sustained pressure gives way, including at a seam between two contact shapes', () => {
  const p = new Physics([
    { ...trunk, x: -0.15 },
    { ...trunk, x: 0.15 },
  ])
  const car = p.actor('dacia', { ...carStart, z: 2.41 })
  const motor = new Powertrain()
  const push = new Set(['ArrowUp'])
  for (let i = 0; i < 480; i++) {
    motor.step(car, new Set(), dt, true)
    p.step(dt)
  }
  assert.equal(p.scenery.broken.size, 0)
  let releases = 0
  for (let i = 0; i < 265; i++) {
    motor.step(car, push, dt, false)
    releases += p.step(dt).filter((e) => e.broken).length
    if (i === 20) assert.equal(releases, 0)
  }
  assert.equal(releases, 1)
  assert.ok(car.z < -1.5)
  const bases = p.scenery.joints.get('test').bases
  assert.ok(bases.every((b) => !b.active))
  p.scenery.reset()
  assert.ok(bases.every((b) => b.active))
})

test('A tree falls along a facade. Only its vertices, packed normals and contact shadows change, then all restore.', () => {
  const scene = new T.Scene(),
    boxes = [],
    shades = new Batch(),
    g = new Batch(shades, boxes)
  tree(g, random(908), 0, 0, true)
  tree(g, random(14), 0, 19, true)
  const mesh = g.emit(scene, new T.MeshLambertMaterial(), 'street')
  const shadow = shades.emit(scene, new T.MeshBasicMaterial(), 'shadows')
  const a = mesh.geometry.attributes
  const before = a.position.array.slice(),
    normals = a.normal.array.slice(),
    under = shadow.geometry.attributes.position
  const ink = under.array.slice()
  const [first, other] = propSpans.get(mesh),
    [pool] = propSpans.get(shadow)
  const p = new Physics([...boxes, { x: 0, z: -3.8, w: 45, d: 1, height: 23, kind: 'glass' }])
  const draw = fallingScenery(scene)
  draw(p.scenery, 0, camera)
  const { car, hits } = impact(p, 22)
  const f = p.scenery.broken.get(first.id)
  assert.ok(Math.abs(f.dx) > 0.92 && Math.abs(f.dz) < 0.38)
  assert.ok(hits.some((e) => !e.broken && [e.a.material, e.b.material].includes('glass')))
  assert.ok(car.z > -1.2 && car.speed < 4)
  draw(p.scenery, f.at + 0.32, camera)
  assert.notDeepEqual(a.position.array, before)
  assert.notDeepEqual(a.normal.array, normals)
  assert.deepEqual(a.position.array.slice(other.start * 3), before.slice(other.start * 3))
  assert.deepEqual(a.normal.array.slice(other.start * 3), normals.slice(other.start * 3))
  assert.ok(under.array.slice(3 * pool.start, 3 * (pool.start + pool.count)).every((x) => x === 0))
  assert.deepEqual(under.array.slice(3 * (pool.start + pool.count)), ink.slice(3 * (pool.start + pool.count)))
  draw(p.scenery, f.at + 3, camera)
  const range = new T.Box3()
  for (let j = first.start; j < first.start + first.count; j++)
    range.expandByPoint(new T.Vector3().fromBufferAttribute(a.position, j))
  assert.ok(range.min.z > -3.3 && range.max.y < 2.6 && range.min.y >= 0)
  assert.equal(scene.getObjectByName('Torn roots and fixings').count, 9)
  const revision = a.position.version
  draw(p.scenery, f.at + 4, camera)
  assert.equal(a.position.version, revision)
  p.scenery.reset()
  draw(p.scenery, f.at + 4, camera)
  assert.deepEqual(a.position.array, before)
  assert.deepEqual(a.normal.array, normals)
  assert.deepEqual(under.array, ink)
  assert.equal(scene.getObjectByName('Torn roots and fixings').count, 0)
})

test('A cable hangs from two actual lamps, and cannot reappear while either support is missing', () => {
  const scene = new T.Scene(),
    wire = new Batch()
  wire.suspend([0, 1])
  wire.strut([0, 6.12, 0], [24, 6.12, 0], 0.053, 0x231411)
  wire.endProp()
  const mesh = wire.emit(scene, new T.MeshBasicMaterial(), 'tram')
  const a = mesh.geometry.attributes.position,
    original = a.array.slice()
  const draw = fallingScenery(scene)
  const space = new Physics()
  const lamps = [0, 1].map((lamp) => space.wall({ x: lamp * 24, z: 0, w: 0.2, d: 0.2, height: 6.5, lamp }))
  const field = space.scenery
  field.strike(lamps[0], 0, 0, 1, 5)
  draw(field, 0.18, camera)
  assert.ok(a.getY(0) < a.getY(1))
  draw(field, 2, camera)
  for (let i = 0; i < a.count; i++) assert.ok(a.getY(i) < 0.1)
  field.strike(lamps[1], 2, 0, 1, 5)
  field.restore('lamp:0')
  draw(field, 4, camera)
  for (let i = 0; i < a.count; i++) assert.ok(a.getY(i) < 0.1)
  draw(new Physics().scenery, 0, camera)
  assert.deepEqual(a.array, original)
})

test('A broken tree costs bodywork once and leaves the path clear until a new world is loaded', () => {
  const g = new Simulation(
    [trunk],
    () => {},
    () => {},
    false
  )
  g.load(null)
  g.state.stage = 'free'
  g.hero.active = false
  g.state.driving = true
  g.car.reset(carStart)
  g.car.body.setLinearVelocity({ x: 0, y: -19 })
  const roll = () => {
    for (let i = 0; i < 75; i++) g.step(new Set(), dt)
  }
  roll()
  const remaining = g.car.hp
  assert.ok(g.car.z < -4 && remaining > 40 && remaining < 100 && g.car.damage.front > 0)
  assert.equal(g.events.filter((e) => e.type === 'impact' && e.broken === 'tree').length, 1)
  g.car.place(carStart)
  g.car.body.setLinearVelocity({ x: 0, y: -19 })
  roll()
  assert.ok(g.car.z < -7)
  assert.equal(g.car.hp, remaining)
  assert.ok(g.space.fitsPerson(trunk, 0))
  g.load(null)
  assert.equal(g.space.fitsPerson(trunk, 0), false)
})
