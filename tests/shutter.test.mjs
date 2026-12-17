import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { drivingShutter } from '../src/render/shutter.ts'
import { Physics } from '../src/physics.ts'
import { forward, local } from '../src/world.ts'

test('Lens motion matches two independently projected points during a short driving exposure', () => {
  const shot = drivingShutter()
  const camera = new PerspectiveCamera(65, 1.825, 0.031, 420)
  const car = new Physics().actor('dacia')
  for (const yaw of [0, Math.PI / 2, 1.28, -2.5]) {
    const pose = { x: 590, z: -821, yaw }
    car.reset(pose)
    const v = forward(yaw, 30)
    car.body.setLinearVelocity({ x: v.x, y: v.z })
    const wheel = local(pose, 0.7, -1.47)
    for (const look of [0, Math.PI, 0.4, -0.73]) {
      const cam = local(pose, 0, 7)
      camera.rotation.set(-0.18, yaw + look, -0.07, 'YXZ')
      camera.position.set(cam.x, 2.8, cam.z)
      camera.updateMatrixWorld()
      shot.update(car, camera, 2)
      const { carFromEye, displacement } = shot.uniforms
      const wheelInBody = new Vector3(wheel.x, 0.44, wheel.z)
        .applyMatrix4(camera.matrixWorldInverse)
        .applyMatrix4(carFromEye.value)
      assert.ok(wheelInBody.distanceTo(new Vector3(0.7, 0.44, -1.47)) < 1e-8)
      const now = new Vector3(3.14, -1.77, -9.6)
      const world = now.clone().applyMatrix4(camera.matrixWorld)
      const ndc = world.clone().project(camera)
      camera.position.addScaledVector(new Vector3(v.x, 0, v.z), -0.0064)
      camera.updateMatrixWorld()
      const prev = world.clone().project(camera)
      const vec = displacement.value
      for (const field of ['x', 'y']) {
        const sample = (vec[field] + 0.5 * ndc[field] * vec.z) / (-now.z - vec.z)
        assert.ok(Math.abs((prev[field] - ndc[field]) * 0.5 - sample) < 1e-7)
      }
    }
  }
})

test('Street motion cannot carry into stills, a parked car or the Performance preset', () => {
  const shot = drivingShutter()
  const camera = new PerspectiveCamera(70, 1.6, 0.05, 480)
  const car = new Physics().actor('dacia')
  car.reset({ x: 0, z: 30, yaw: 0 })
  for (const [speed, q, driving] of [
    [4, 2, true],
    [28, 0, true],
    [29, 2, false],
  ]) {
    car.body.setLinearVelocity({ x: 0, y: -30 })
    shot.update(car, camera, 1)
    assert.equal(shot.uniforms.displacement.value.w, 1)
    car.body.setLinearVelocity({ x: 0, y: -speed })
    shot.update(driving ? car : undefined, camera, q)
    assert.deepEqual(shot.uniforms.displacement.value.toArray(), [0, 0, 0, 0])
  }
})
