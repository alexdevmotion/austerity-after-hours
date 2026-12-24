import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { houseWalls, lamps } from '../src/obstacles.ts'
import { PoleField, lean } from '../src/poles.ts'
import { Physics } from '../src/physics.ts'
import { streetLights } from '../src/render/poles.ts'
import { Simulation } from '../src/simulation.ts'
import { deepest } from '../src/dynamics/crash.ts'

const pole = houseWalls.find((b) => b.lamp !== undefined && b.x === -7.94 && b.z > 15 && b.z < 17)
const dt = 1 / 60
const coast = new Set()
function run(populate = false) {
  const g = new Simulation(
    [pole],
    () => {},
    () => {},
    populate
  )
  g.load(null)
  return g
}

function approach(g, speed = 16) {
  const p = { x: pole.x, z: pole.z + 5, yaw: 0 }
  g.state.stage = 'free'
  g.state.driving = true
  g.hero.active = false
  Object.assign(g.state.car, p)
  g.car.place(p)
  g.car.body.setLinearVelocity({ x: 0, y: -speed })
  for (let i = 0; i < 24 && !g.poles.fallen.size; i++) g.step(coast, dt)
  return g.poles.fallen.get(pole.lamp)
}

test('Walking, nudging a lamp and hitting unmarked metal all retain the solid barrier', () => {
  for (const [kind, speed, tagged] of [
    ['hero', 7.4, true],
    ['dacia', 4, true],
    ['car', 21, false],
  ]) {
    const space = new Physics()
    const base = space.wall({ ...pole, lamp: tagged ? pole.lamp : undefined })
    const a = space.actor(kind, { x: pole.x, z: pole.z + (kind === 'hero' ? 1 : 3.5), yaw: 0 })
    const field = new PoleField()
    a.body.setLinearVelocity({ x: 0, y: -speed })
    let contacts = 0
    for (let i = 0; i < 57; i++) {
      if (a.person) a.walk(0, 7.4, dt)
      for (const hit of space.step(dt)) {
        contacts++
        assert.equal(field.hit(hit, i * dt), false)
      }
      assert.ok(a.z > pole.z + a.d / 2 - (a.motor ? deepest('front', a.w, a.d) : 0))
    }
    assert.ok(contacts > 0)
    assert.ok(base.active)
    assert.equal(field.fallen.size, 0)
  }
})

test('A direct player collision shears the mount once, dents the front and preserves forward motion', () => {
  const g = run()
  const fall = approach(g)
  assert.ok(fall && !fall.base.active)
  assert.ok(fall.dz < -0.99)
  assert.ok(g.car.longitudinal > 8 && g.car.longitudinal < 15)
  assert.ok(g.state.integrity > 0 && g.state.integrity < 100 && g.car.damage.front > 0)
  assert.equal(g.state.stars, 1)
  for (let i = 0; i < 50; i++) g.step(coast, dt)
  assert.ok(g.car.z < pole.z - 3)
  assert.ok(g.space.fitsPerson(pole, 0))
  assert.equal(g.poles.fallen.size, 1)
  g.load(null)
  assert.equal(g.poles.fallen.size, 0)
  assert.ok(fall.base.active)
  assert.equal(g.space.fitsPerson(pole, 0), false)
})

test('An uncontrolled traffic car can fell a lamp without blaming the player', () => {
  const g = run(true)
  const p = { x: pole.x + 3, z: pole.z - 8, yaw: 0 }
  g.hero.place(p)
  Object.assign(g.state.hero, p)
  const car = g.traffic.cars[1].actor
  car.reset({ x: pole.x, z: pole.z + 3.4, yaw: 0 })
  car.stunned = 0.8
  car.body.setLinearVelocity({ x: 0, y: -16 })
  for (let i = 0; i < 24; i++) g.step(coast, dt)
  assert.equal(g.poles.fallen.size, 1)
  assert.equal(g.state.stars, 0)
  assert.equal(g.state.integrity, 100)
  assert.ok(car.z < pole.z && car.longitudinal > 5)
})

test('The lamp, halo, road pool and collision share one index through snap, settlement and reset', () => {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera()
  camera.position.set(pole.x, 2, pole.z + 9)
  const { updateLamps, lampMask } = streetLights(scene)
  const g = run()
  updateLamps(camera, g)
  const bulb = scene.getObjectByName('Lamp glass')
  const halo = scene.getObjectByName('Lamp halos')
  const initial = bulb.count
  assert.ok(initial > 0)
  assert.equal(lamps.length, lampMask.image.data.length)
  assert.ok(lampMask.image.data.every((v) => v === 255))
  const fall = approach(g)
  g.time = fall.at + 0.13
  updateLamps(camera, g)
  assert.equal(bulb.count, initial - 1)
  assert.equal(halo.count, initial - 1)
  assert.equal(lampMask.image.data[pole.lamp], 0)
  assert.equal(lampMask.image.data.filter((v) => v === 0).length, 1)
  const sparks = scene.getObjectByName('Lamp sparks')
  const mast = scene.getObjectByName('Fallen masts')
  assert.ok(sparks.visible && sparks.count > 10)
  const version = mast.instanceMatrix.version
  updateLamps(camera, g)
  assert.equal(mast.instanceMatrix.version, version)
  assert.equal(lean(0, fall.duration), 0)
  assert.ok(lean(fall.duration * 0.5, fall.duration) < Math.PI / 4)
  g.time = fall.at + fall.duration + 0.07
  updateLamps(camera, g)
  assert.ok(sparks.count > 0)
  g.time += 3
  updateLamps(camera, g)
  assert.ok(mast.visible && !sparks.visible)
  // The head is wider than the stem. Test real vertices, since transforming
  // its upright bounding box would give the narrow foot a fictitious width.
  const transform = new T.Matrix4()
  mast.getMatrixAt(0, transform)
  const bounds = new T.Box3().setFromBufferAttribute(
    mast.geometry.attributes.position.clone().applyMatrix4(transform)
  )
  assert.ok(bounds.max.y < 0.6 && bounds.min.y >= 0)
  assert.ok(bounds.min.x > pole.x + 0.7 || bounds.max.x < pole.x - 0.7)
  assert.ok(bounds.max.z - bounds.min.z > 6)
  const settled = mast.instanceMatrix.version
  g.time += 90
  updateLamps(camera, g)
  assert.equal(mast.instanceMatrix.version, settled)
  camera.position.x += 240
  updateLamps(camera, g)
  assert.equal(mast.visible, false)
  camera.position.x -= 240
  updateLamps(camera, g)
  assert.equal(mast.visible, true)
  updateLamps(camera, run())
  assert.ok(!mast.visible && !sparks.visible)
  assert.equal(lampMask.image.data[pole.lamp], 255)
  assert.equal(halo.count, initial)
  assert.equal(bulb.count, initial)
})

test('A heavy truck can break the same mount below the compact-car threshold, from either side', () => {
  for (const style of [7, 9])
    for (const sign of [-1, 1]) {
      const space = new Physics()
      const field = new PoleField()
      const car = space.actor(
        'car',
        { x: pole.x + sign * 5, z: pole.z + 0.31, yaw: (sign * Math.PI) / 2 },
        0,
        style
      )
      const base = space.wall(pole)
      car.body.setLinearVelocity({ x: -sign * 5.4, y: 0 })
      for (let i = 0; i < 48; i++)
        for (const hit of space.step(dt)) {
          if (field.hit(hit, i * dt)) assert.equal(field.hit(hit, i * dt), false)
        }
      assert.equal(base.active, style === 7)
      if (style === 9) {
        assert.ok(field.fallen.get(pole.lamp).dx * sign < -0.99)
        assert.ok(car.longitudinal > 0 && car.speed < 5.4)
      }
    }
})

test('The sheared mast clears the car instead of travelling through its body', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const { updateLamps } = streetLights(scene)
  const matrix = new T.Matrix4(),
    point = new T.Vector3()
  for (const speed of [11, 16, 24, 32]) {
    const g = run(),
      car = g.car
    const fall = approach(g, speed)
    while (g.time < fall.at + fall.duration) {
      updateLamps(camera, g)
      const mast = scene.getObjectByName('Fallen masts')
      mast.getMatrixAt(0, matrix)
      const vertices = mast.geometry.attributes.position
      for (let j = 0; j < vertices.count; j++) {
        point.fromBufferAttribute(vertices, j).applyMatrix4(matrix)
        if (point.y < 0.25 || point.y > car.height) continue
        assert.ok(
          Math.abs(point.x - car.x) > car.w / 2 - 0.05 || Math.abs(point.z - car.z) > car.d / 2 - 0.05,
          speed + ' m/s: mast entered the vehicle at ' + (g.time - fall.at)
        )
      }
      g.step(coast, dt)
    }
  }
})
