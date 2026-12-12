import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { grainPixels, grainSize, puddle, roadSound } from '../src/render/pavement.ts'
import { roadSpray } from '../src/render/spray.ts'
import { fitment } from '../src/render/fitment.ts'
import { vehicles } from '../src/fleet.ts'

function drive() {
  const car = { style: 7, x: -298, z: 219, yaw: 0, speed: 20, active: true, velocity: { x: 0, y: -20 } }
  return { car, state: { driving: true }, player: car, time: 0 }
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
