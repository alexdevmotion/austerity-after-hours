import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector4 } from 'three'
import { Simulation } from '../src/simulation.ts'
import { headlamps, reach } from '../src/render/headlamps.ts'
import { fitment } from '../src/render/fitment.ts'
import { vehicles } from '../src/fleet.ts'

function garage(blocks = []) {
  const g = new Simulation(
    blocks,
    () => {},
    () => {}
  )
  g.driveFromGarage(0, 'Night')
  const view = new PerspectiveCamera()
  view.position.set(0.1, 2.4, 6)
  view.updateMatrixWorld()
  g.car.place({ x: 0, z: 0, yaw: 0 })
  g.traffic.roadVehicles.forEach((a) => (a.active = false))
  const lights = headlamps()
  return { g, view, lights, ...lights.uniforms }
}

test('Pairs of beams sit on the vehicle sockets, lose power with front damage and fade out by day', () => {
  const { g, view, lights, headCount, headAxis, headPosition } = garage()
  assert.equal(fitment.length, vehicles.length + 1)
  for (const mount of fitment) {
    assert.ok(mount.bulb > 0.25 && mount.bulb < 1.6)
    assert.ok(mount.nose > 1.3 && mount.nose < 6)
    assert.ok(mount.lampY > 0.33 && mount.lampY < 1.5)
  }
  lights.update(g, view, 2, 1, 1)
  assert.equal(headCount.value, 1)
  assert.equal(headAxis.value[0].y, -1)
  assert.equal(headAxis.value[0].z, fitment[0].bulb)
  assert.equal(headPosition.value[0].y, fitment[0].lampY - view.position.y)
  assert.equal(headPosition.value[0].z, -fitment[0].nose - view.position.z)
  const full = headPosition.value[0].w
  assert.ok(full > 0.99)
  lights.update(g, view, 2, 0, 0)
  assert.ok(headPosition.value[0].w < full * 0.15)
  g.car.damage.front = 1
  lights.update(g, view, 2, 1, 1)
  assert.ok(headPosition.value[0].w < full * 0.21)
})
test('The nearside of a roadside wall cuts the two matching light samples without extinguishing the other side', () => {
  const { g } = garage([{ x: -2.95, z: -9, yaw: 0, w: 5.8, d: 0.8, height: 2 }])
  const limits = new Vector4()
  reach(g, g.car, limits)
  for (const v of [limits.x, limits.y]) assert.ok(v > 5 && v < 8, v)
  assert.equal(limits.z, 25)
  assert.equal(limits.w, 25)
  g.car.place({ x: 0, z: 0, yaw: Math.PI })
  reach(g, g.car, limits)
  assert.deepEqual(limits.toArray(), [25, 25, 25, 25])
})
test('The lighting budget prioritises the player and discards inactive and out-of-range emitters', () => {
  const { g, view, lights, headCount, headAxis } = garage()
  const queue = g.traffic.roadVehicles.slice(0, 7)
  queue.forEach((car, i) => car.reset({ x: 6 + i * 3, z: -13, yaw: Math.PI }))
  lights.update(g, view, 2, 1, 1)
  assert.equal(headCount.value, 4)
  assert.ok(headAxis.value[0].w < 0)
  lights.update(g, view, 1, 1, 1)
  assert.equal(headCount.value, 2)
  g.state.driving = false
  for (const car of queue) car.active = false
  g.time += 0.7
  lights.update(g, view, 2, 1, 1)
  assert.equal(headCount.value, 0)
  queue[0].reset({ x: 70, z: 0, yaw: 1.55 })
  lights.update(g, view, 2, 1, 1)
  assert.equal(headCount.value, 0)
})
