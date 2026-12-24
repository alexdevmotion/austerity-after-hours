import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { grainPixels, grainSize, puddle, roadSound } from '../src/render/pavement.ts'
import { roadSpray } from '../src/render/spray.ts'
import { tireMarks } from '../src/render/marks.ts'
import { riverZ } from '../src/city/riverPath.ts'
import { fitment } from '../src/render/fitment.ts'
import { vanStyle, vehicles } from '../src/fleet.ts'

const corner = () => ({ slip: 0, slideX: 0, slideZ: 0, grounded: true, wet: 0, surface: 'asphalt' })
/** Four wheels that roll, or a rear axle on the handbrake. */
function skid(g, locked) {
  for (const p of g.motor.chassis.wheels.slice(2)) Object.assign(p, { slip: +locked * 3, slideX: -locked * 9 })
}
function drive() {
  const motor = { load: 0, chassis: { heave: 0, pitch: 0, roll: 0, wheels: [0, 1, 2, 3].map(corner) } }
  const car = { style: 7, x: -298, z: 219, yaw: 0, speed: 20, active: true, velocity: { x: 0, y: -20 } }
  return { car, motor, state: { driving: true, car, style: car.style }, player: car, time: 0 }
}

test('Contacts match the reflective stretch on the AFI run and pan toward the wet side', () => {
  const { car } = drive()
  assert.equal(grainPixels.length, grainSize * grainSize * 4)
  assert.equal(roadSound(car, 7, true).water, 1)
  car.z = 229
  assert.equal(roadSound(car, 7, true).water, 0)
  car.z = 184
  assert.ok(roadSound(car, 7, true).pan > 0.2)
  assert.equal(roadSound(car, 7, false).water, puddle(car.x, car.z))
  assert.equal(fitment.length, vehicles.length)
  assert.equal(fitment[vanStyle].tread, 0.982)
  for (const [style, tire] of fitment.entries()) {
    assert.ok(tire.rear > 0 && tire.front < 0 && tire.tread > 0)
    for (let i = 0; i < 80; i++) {
      const { water, pan } = roadSound({ x: i * 0.025 - 1, z: i - 40, yaw: i * 0.41 }, style, true)
      assert.ok(water >= 0 && water <= 1 && Math.abs(pan) <= 0.65)
    }
  }
})

test('Released droplets stay in world space through a turn, freeze when paused and clear on a new run', () => {
  const scene = new T.Scene()
  const step = roadSpray(scene, new T.Texture())
  const mesh = scene.getObjectByName('Tyre spray'),
    geo = mesh.geometry
  const g = drive()
  step(g)
  const { contact, launch } = geo.attributes
  const wet = geo.instanceCount
  assert.equal(wet, 20)
  assert.ok(launch.getW(0) > 0 && launch.getW(1) < 0)
  assert.ok(Math.abs(contact.getX(0) - (g.car.x - fitment[7].tread)) < 0.07)
  const history = contact.array.slice(0, 4 * wet)
  g.car.x += 3
  g.car.yaw = Math.PI / 2
  g.time = 0.08
  step(g)
  assert.deepEqual(contact.array.slice(0, 4 * wet), history)
  const released = geo.instanceCount
  assert.ok(released > wet)
  step(g)
  assert.equal(geo.instanceCount, released)
  g.car.speed = 0
  g.time = 1.1
  step(g)
  assert.equal(mesh.visible, false)
  const next = drive()
  next.car.z = 229
  step(next)
  assert.ok(geo.instanceCount > 0 && geo.instanceCount < wet)
  next.car.z = 219
  for (let i = 1; i < 360; i++) {
    next.time = i / 60
    step(next)
  }
  assert.equal(geo.instanceCount, contact.count)
  assert.ok(contact.array.every(Number.isFinite))
  assert.ok(launch.array.every(Number.isFinite))
})

test('Gravel and grass throw distinct dust and clods in the existing spray pool, with dry foot and tyre sound', () => {
  const scene = new T.Scene()
  const step = roadSpray(scene, new T.Texture())
  const [mesh] = scene.children
  for (const [x, z, soil, material] of [
    [430, -4.25, 0.34, 4],
    [423, 46, 1, 5],
  ]) {
    const g = drive()
    Object.assign(g.car, { x, z })
    const sound = roadSound(g.car, 7, true)
    assert.equal(sound.loose, soil)
    assert.equal(sound.water, 0)
    assert.equal(roadSound(g.car, 7, false).loose, soil)
    step(g)
    const {
      instanceCount,
      attributes: { launch, contact },
    } = mesh.geometry
    const ids = Array.from({ length: instanceCount }, (_, i) => Math.trunc(launch.getW(i)))
    assert.deepEqual(new Set(ids), new Set([material, -material]))
    assert.ok(launch.getX(0) < 0 && launch.getX(ids.indexOf(material, 1)) > 0)
    assert.ok(contact.getW(0) > 0 && contact.getW(0) < 1)
    g.car.immersion = 0.3
    g.time = 0.17
    step(g)
    assert.equal(mesh.geometry.instanceCount, instanceCount)
    g.time = 1.1
    step(g)
    assert.equal(mesh.visible, false)
  }
  assert.equal(scene.children.length, 1)
})

test('Tracks require a skid on asphalt, follow each rear tyre on grass and never bridge water or a tow', () => {
  const scene = new T.Scene(),
    update = tireMarks(scene)
  const [mesh] = scene.children
  const g = drive()
  function move(x, z) {
    Object.assign(g.car, { x, z })
    update(g)
    return mesh.count
  }
  move(-298, 219)
  assert.equal(move(-298, 218), 0)
  skid(g, true)
  move(-298, 217)
  assert.equal(move(-298, 216), 2)
  skid(g, false)
  move(423, 46)
  assert.equal(move(423, 45), 4)
  assert.notEqual(mesh.instanceColor.getX(0), mesh.instanceColor.getX(2))
  const m = new T.Matrix4()
  mesh.getMatrixAt(2, m)
  assert.ok(Math.abs(m.elements[12] - (423 - fitment[7].tread)) < 0.001)
  assert.equal(move(423, 45), 4)
  assert.equal(move(423, 20), 4)
  g.car.immersion = 0.1
  assert.equal(move(423, 19), 4)
  g.car.immersion = 0
  assert.equal(move(423, 18), 4)
  assert.equal(move(423, 17), 6)
  update(drive())
  assert.equal(mesh.count, 0)
})

test('A mixed shore samples both sides independently and an open channel emits no road particles', () => {
  const scene = new T.Scene()
  const spray = roadSpray(scene, new T.Texture()),
    tracks = tireMarks(scene)
  const [mist, marks] = scene.children
  const g = drive()
  Object.assign(g.car, { x: 460, z: 46 })
  assert.equal(roadSound(g.car, 7, true).loose, 0.5)
  spray(g)
  const {
    instanceCount,
    attributes: { contact },
  } = mist.geometry
  assert.ok(instanceCount > 0)
  for (let i = 0; i < instanceCount; i++) assert.ok(contact.getX(i) < g.car.x)
  const river = drive()
  skid(river, true)
  Object.assign(river.car, { x: -41, z: riverZ(-41) })
  assert.deepEqual(roadSound(river.car, 7, true), { water: 1, pan: 0, loose: 0 })
  tracks(river)
  river.car.z--
  tracks(river)
  spray(river)
  assert.equal(mist.geometry.instanceCount, 0)
  assert.equal(marks.count, 0)
})

test('A warm engine in the snow produces pale exhaust and displaced powder instead of soil', () => {
  const scene = new T.Scene(),
    spray = roadSpray(scene, new T.Texture()),
    g = drive()
  g.motor.load = 0.63
  Object.assign(g.car, { x: 300, z: 1085, d: 4.3, hp: 100 })
  spray(g)
  const geo = scene.children[0].geometry
  const types = Array.from({ length: geo.instanceCount }, (_, i) => geo.getAttribute('launch').getW(i))
  assert.ok(types[0] >= 3 && types[0] < 4)
  assert.ok(types.some((t) => t < -6) && types.some((t) => t > 6))
  assert.ok(types.slice(1).every((t) => Math.abs(t) >= 6 && Math.abs(t) < 7))
  const tracks = tireMarks(scene)
  tracks(g)
  g.car.z -= 0.46
  tracks(g)
  const mark = scene.getObjectByName('Tyre tracks')
  assert.equal(mark.count, 2)
  assert.ok(mark.instanceColor.getX(0) < mark.instanceColor.getZ(0))
})
