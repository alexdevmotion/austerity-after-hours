import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Physics } from '../src/physics.ts'
import { CameraArm } from '../src/render/camera-arm.ts'
import { afi, local } from '../src/world.ts'

const dt = 1 / 60

function forecourt(yaw = 0, style = 15) {
  const space = new Physics()
  const arm = new CameraArm()
  const car = space.actor('dacia', { x: 0, z: 0, yaw }, 0, style)
  const view = {
    x: 0,
    y: 2.02,
    z: 0,
    floor: 0,
    back: 6.24,
    shoulder: 0,
    yaw,
    pitch: 0.155,
    vehicle: car,
    follow: true,
  }
  const frame = () => arm.resolve(space, view, dt)
  return { arm, space, car, view, frame }
}

test('A tailgating van leaves a clear view of the ARO in either direction and on diagonals', () => {
  for (const yaw of [0, Math.PI, 1.074, -0.793]) {
    const { frame, view, space, car } = forecourt(yaw)
    const van = space.actor('van', { ...local(view, 0, 4.8), yaw })
    const high = frame()
    assert.ok(high.pitch > view.pitch + 0.11)
    assert.equal(high.clearance, 1)
    assert.equal(space.trace(view, high, 0, (a) => a === car, 0.17).actor, null)
    assert.ok(Math.abs(Math.hypot(high.x, high.z, high.y - view.y) - view.back) < 1e-5)
    van.active = false
    const easing = frame()
    assert.ok(easing.pitch < high.pitch && easing.pitch > view.pitch)
    for (let i = 0; i < 120; i++) frame()
    assert.equal(frame().pitch, view.pitch)
  }
})

test('A wall behind a van still stops the raised camera. Orbit does not inherit the automatic tilt', () => {
  const { arm, frame, view, space } = forecourt()
  view.back = 9
  space.actor('van', { x: 0, z: 4.8, yaw: 0 })
  space.wall({ x: 0, z: 7.94, w: 12, d: 0.4, height: 15 })
  const high = frame()
  assert.ok(high.pitch > view.pitch && high.z > 7 && high.z < 7.6)
  view.follow = false
  const orbit = frame()
  assert.equal(orbit.pitch, view.pitch)
  assert.ok(orbit.z < 2.2)
  arm.reset()
  view.pitch = -0.25
  view.follow = true
  assert.equal(frame().pitch, -0.25)
})

test('A closing car can hide the Tico before it reaches the camera pivot', () => {
  const { frame, view, space } = forecourt(0, 7)
  const patrol = space.actor('car', { x: 0, z: 4.1, yaw: 0 })
  const first = frame()
  assert.ok(first.pitch > view.pitch && first.pitch < view.pitch + 0.05)
  for (let i = 0; i < 30; i++) frame()
  const eye = frame()
  assert.equal(eye.clearance, 1)
  assert.ok(eye.pitch > first.pitch)
  const centre = { x: 0, y: view.vehicle.height * 0.56, z: 0 }
  assert.equal(space.trace(centre, eye, 0, (a) => a !== patrol, 0.12).actor, null)
  view.follow = false
  assert.equal(frame().pitch, view.pitch)
})

test('When boxed in at a facade, the view rises along the near side and eases back when the car leaves', () => {
  const { frame, view, space } = forecourt(0, 7)
  const wall = space.wall({ x: 0, z: 2, w: 20, d: 0.2, height: 22 })
  const initial = frame()
  assert.ok(initial.clearance < 0.35 && initial.pitch - view.pitch < 0.05)
  let eye = initial
  for (let i = 0; i < 90; i++) {
    eye = frame()
    assert.ok(eye.z < 1.74 && eye.pitch <= 1.251)
  }
  assert.ok(eye.clearance > 0.65 && eye.y > 5)
  wall.active = false
  const leaving = frame()
  assert.ok(leaving.clearance > eye.clearance && leaving.clearance < 1 && leaving.pitch < eye.pitch)
})

test('The AFI canopy stops a high shot without blocking a view below it or a first-floor orbit', () => {
  const { frame, view } = forecourt(Math.PI / 2)
  Object.assign(view, afi(10.2, 26), { follow: false, vehicle: null, y: 1.51 })
  assert.equal(frame().clearance, 1)
  view.pitch = 0.55
  assert.ok(frame().clearance < 0.8)
  view.floor = 1
  for (let i = 0; i < 60; i++) frame()
  assert.ok(frame().clearance > 0.99)
  assert.ok(frame().y <= 4.44)
})
