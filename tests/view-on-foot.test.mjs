import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Simulation } from '../src/simulation.ts'
import { PedestrianCamera, atEyeLevel } from '../src/render/on-foot.ts'
import { Footwork } from '../src/models/footwork.ts'
import { angle, distance } from '../src/world.ts'

const flat = { x: 0, z: 0, yaw: 0 }
const dt = 1 / 60
function walk(world = [], ceilings = []) {
  const g = new Simulation(
    world,
    () => {},
    () => {},
    false
  )
  const h = g.hero
  h.place(flat)
  g.firstPerson = true
  g.viewYaw = 0
  g.pitch = 0.1
  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.065, 550)
  const eyes = new PedestrianCamera(ceilings)
  const motion = new Footwork()
  function update() {
    motion.update(g.time, h.speed, h.yaw, g.action.fighting, 1)
    eyes.update(camera, g, motion)
    assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
    assert.ok(camera.matrixWorldInverse.elements.every(Number.isFinite))
    assert.ok(distance(camera.position, h) < 0.093)
    assert.equal(g.action.camera.x, camera.position.x)
  }
  function step(n, ...codes) {
    const held = new Set(codes)
    for (let i = 0; i < n; i++) {
      g.step(held, dt)
      update()
    }
  }
  step(1)
  return { g, h, camera, step, motion, update }
}

test('Walking pace is useful indoors, Shift can still sprint, and strafing does not turn the eye camera', () => {
  const { g, h, camera, step } = walk()
  g.strolling = true
  step(120, 'KeyD')
  assert.ok(h.x > 2.91 && h.x < 3.12)
  assert.ok(Math.abs(h.z) < 0.001 && Math.abs(h.yaw) < 0.01)
  assert.ok(Math.abs(camera.rotation.y) < 0.001)
  assert.ok(camera.fov <= 70.01)
  step(90, 'ShiftLeft', 'KeyW')
  assert.ok(h.speed > 7.38)
  assert.ok(camera.fov > 73.9 && camera.fov <= 74)
  step(90, 'KeyW')
  assert.ok(Math.abs(h.speed - 1.53) < 0.01)
  g.strolling = false
  step(90, 'KeyW')
  assert.ok(Math.abs(h.speed - 4.1) < 0.01)
  step(100, 'ArrowUp')
  assert.ok(g.pitch < -1.26)
  g.firstPerson = false
  step(1)
  assert.ok(g.pitch >= -0.89)
})
test('Approaching a wall, holding sprint and releasing the keys leave a stationary view behind the wall', () => {
  const { camera, h, step, motion } = walk([{ x: 0, z: -3, w: 5, d: 0.32 }])
  step(135, 'KeyW', 'ShiftLeft')
  assert.ok(h.speed < 0.002 && motion.move < 0.001)
  assert.ok(camera.position.z > -2.72)
  const before = camera.position.clone()
  step(60, 'KeyW')
  assert.ok(camera.position.distanceTo(before) < 0.005)
  step(30)
  assert.ok(camera.position.distanceTo(before) < 0.005)
})

test('Upstairs, under awnings and through a jump, eye height follows the body and keeps a floor-local sightline', () => {
  const awning = new T.Box3(new T.Vector3(-3, 2.025, -3), new T.Vector3(3, 3.2, 3))
  const { camera, g, h, step, update } = walk([], [awning])
  g.action.jump()
  let max = 0
  for (let i = 0; i < 60; i++) {
    step(1)
    max = Math.max(max, camera.position.y)
    assert.ok(camera.position.y < 2)
  }
  assert.ok(max > 1.92)
  h.floor = 1
  g.state.upstairs = true
  update()
  assert.ok(camera.position.y > 6.61)
  assert.equal(camera.position.y, 5.1 + g.action.camera.y)
  g.action.equip(3)
  step(30)
  assert.ok(camera.fov <= 55.1)
})

test('Looking down from first person follows a turnaround without banking across a yaw wrap or replaying it on pause', () => {
  const { g, camera, step, update } = walk()
  g.viewYaw = Math.PI - 0.001
  step(50)
  g.viewYaw = -Math.PI + 0.001
  step(1)
  assert.ok(Math.abs(camera.rotation.z) < 0.001)
  const before = camera.position.clone()
  update()
  assert.equal(camera.position.distanceTo(before), 0)
  assert.ok(Math.abs(angle(camera.rotation.y - g.viewYaw)) < 0.001)
})

test('Cinematic sequences and panels temporarily borrow the view and return to it after closing', () => {
  const { g } = walk()
  assert.ok(atEyeLevel(g))
  g.life.show('bag')
  assert.ok(!atEyeLevel(g))
  g.life.close()
  assert.ok(atEyeLevel(g))
  g.state.driving = true
  assert.ok(!atEyeLevel(g))
  g.state.driving = false
  g.life.audience = 0
  assert.ok(!atEyeLevel(g))
  g.life.audience = undefined
  g.hero.down = 0.94
  assert.ok(!atEyeLevel(g))
  g.hero.down = 0
  assert.ok(atEyeLevel(g))
})

import { Footfalls } from '../src/audio/footfalls.ts'
import { footContact, footPhase } from '../src/models/footwork.ts'

test('Each boot makes one sound at its contact phase, even at a low frame rate or when the pose is held', () => {
  for (const speed of [1.53, 4.1, 7.4]) {
    const gait = new Footwork()
    const listener = new Footfalls()
    const heard = []
    for (let i = 0; i < 80; i++) {
      const time = i / 8
      gait.update(time, speed, 0, false, 1)
      const phase = footPhase(gait)
      const step = listener.sample(true, phase, 0)
      if (step) {
        const offset = ((gait.cycle + (step === 1 ? 0 : 0.5)) % 1) - footContact(gait.run)
        assert.ok(offset >= -1e-8 && offset < 0.29)
        assert.notEqual(step, heard.at(-1))
        heard.push(step)
      }
      assert.equal(listener.sample(true, phase, 0), 0)
    }
    const expected = (Math.min(speed / gait.stride, 2.28) * 2 * 79) / 8
    assert.ok(Math.abs(heard.length - expected) < 1, [speed, heard.length, expected].join(' '))
    // A clip change, photo hold or jump cannot replay the last plant.
    assert.equal(listener.sample(false, 0.49, 0), 0)
    assert.equal(listener.sample(true, 0.51, 0), 0)
    assert.equal(listener.sample(true, 0.495, 0), 0)
  }
})
