import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MeshLambertMaterial, Scene, PerspectiveCamera, Triangle } from 'three'
import { Batch } from '../src/city/batch.ts'
import { createTransit } from '../src/city/transit.ts'
import { transitStops, busArrival } from '../src/transit-stops.ts'
import { stops } from '../src/life/places.ts'
import { distance } from '../src/world.ts'

test('A real pole and marked bay serve every I.T.B. destination. Braking finishes before the doors fold', () => {
  const keys = new Set(transitStops.map((s) => s.key))
  assert.deepEqual(keys, new Set([...stops.map((s) => s.key), 'afi']))
  for (const stop of transitStops) {
    const landing = stops.find((s) => s.key === stop.key)?.landing
    if (landing) assert.ok(distance(stop, landing) < 64, stop.name)
    const target = busArrival(stop, 1)
    let remaining = Infinity
    for (let j = 0; j <= 100; j++) {
      const at = busArrival(stop, j / 100)
      const next = distance(at, target)
      assert.ok(next <= remaining)
      if (j >= 79) assert.deepEqual(at, target)
      remaining = next
    }
  }
})

test('Fare travel tracks a single coach, including wheel and folding-door motion, and releases the camera', () => {
  const scene = new Scene()
  const solids = []
  const transit = createTransit(scene, new MeshLambertMaterial(), new Batch(), solids)
  const camera = new PerspectiveCamera(66, 16 / 9, 0.06, 1100)
  const buses = scene.children.filter((m) => m.name === 'I.T.B. / autobuz')
  const nearby = () => buses.filter((m) => m.visible && distance(camera.position, m.position) < 35)
  const idle = camera.position.clone()
  transit(camera)
  assert.equal(buses.filter((m) => m.visible).length, 0)
  assert.deepEqual(camera.position, idle)
  for (const stop of transitStops) {
    const move = (at) => transit(camera, { kind: 'bus', key: stop.key, at, duration: 3 })
    move(0)
    const coach = nearby()[0]
    assert.ok(coach)
    assert.equal(nearby().length, 1)
    const wheels = coach.getObjectByName('I.T.B. / osii').instanceMatrix
    const doors = coach.getObjectByName('I.T.B. / uși').instanceMatrix
    const rolling = Array.from(wheels.array),
      closed = Array.from(doors.array)
    move(1.46)
    assert.notDeepEqual(Array.from(wheels.array), rolling)
    assert.deepEqual(Array.from(doors.array), closed)
    move(2.98)
    assert.notDeepEqual(Array.from(doors.array), closed)
    assert.ok(distance(coach.position, busArrival(stop, 1)) < 0.001)
    let meshes = 0
    coach.traverseVisible((m) => {
      if (m.isMesh) meshes++
    })
    assert.equal(meshes, 6)
    const at = camera.position.clone()
    transit(camera, { kind: 'ignat', duration: 4, at: 1 })
    assert.deepEqual(camera.position, at)
    assert.equal(nearby().length, Number(!!stop.stand))
  }
  const face = new Triangle()
  scene.traverse((m) => {
    if (!m.geometry?.index) return
    const p = m.geometry.getAttribute('position'),
      ids = m.geometry.index.array
    assert.ok(p.array.every(Number.isFinite))
    for (let i = 0; i < ids.length; i += 3) {
      face.a.fromBufferAttribute(p, ids[i])
      face.b.fromBufferAttribute(p, ids[i + 1])
      face.c.fromBufferAttribute(p, ids[i + 2])
      assert.ok(face.getArea() > 1e-8, m.name)
    }
  })
})
