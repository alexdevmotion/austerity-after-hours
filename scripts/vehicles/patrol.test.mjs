import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3 } from 'three'
import { engineReading } from '../../src/audio/engines.ts'
import { doorSpace, vanStyle, vehicleFor } from '../../src/fleet.ts'
import { makeCruiser, makePatrolVan, makeCar } from '../../src/models/vehicles.ts'
import { cabinEye, rearGlass } from '../../src/models/vehicles/cockpit.ts'
import { clean } from '../../src/models/vehicles/damage.ts'
import { dialAngle, dialScale, tachScale } from '../../src/models/vehicles/instruments.ts'
import { fitment } from '../../src/render/fitment.ts'

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, a + ' vs ' + b)
const bounds = (mesh) => new Box3().setFromObject(mesh, true)
const models = [
  { style: 8, create: () => makeCruiser(true), parked: () => makeCruiser() },
  { style: vanStyle, create: makePatrolVan, parked: () => makeCar('van') },
]
test('Each service vehicle has a live cab, two independent doors and a body separate from civilian traffic', () => {
  for (const { style, create, parked } of models) {
    const car = create(),
      npc = parked(),
      room = doorSpace({ style }),
      v = vehicleFor({ style })
    assert.ok(!npc.helm && car.helm)
    assert.ok(car.body.getObjectByName('driver door / steel') && !npc.body.getObjectByName('driver door / steel'))
    if (style === 8) {
      const civilian = makeCar('dacia', 8)
      for (const layer of ['steel', 'transfers']) {
        assert.ok(
          car.body.getObjectByName('driver door / ' + layer).geometry !==
            civilian.body.getObjectByName('driver door / ' + layer)?.geometry
        )
      }
    }
    const before = car.body.getObjectByName('driver door / steel').geometry
    const peer = create()
    assert.ok(peer.body.getObjectByName('driver door / steel').geometry === before)
    car.animate(0, 0, 0, false, { ...clean, left: 0.76 })
    assert.ok(car.body.getObjectByName('driver door / steel').geometry !== before)
    car.animate(1, 0, 0, false)
    assert.ok(car.body.getObjectByName('driver door / steel').geometry === before)
    for (const side of [-1, 1]) {
      const name = (side < 0 ? 'driver' : 'passenger') + ' door / '
      const fixed = car.body.getObjectByName((side < 0 ? 'passenger' : 'driver') + ' door / steel')
      car.root.updateMatrixWorld(true)
      const atRest = bounds(fixed)
      for (let i = 0; i <= 16; i++) {
        car.animate(1 + i / 60, 0, 0, false, clean, true, (side * i) / 16)
        car.root.updateMatrixWorld(true)
        for (const label of ['steel', 'glazing', ...(style === 8 ? ['transfers'] : [])]) {
          const object = car.body.getObjectByName(name + label)
          assert.ok(object)
          const b = bounds(object)
          const reach = side < 0 ? -b.min.x : b.max.x
          assert.ok(reach <= room.x + room.w / 2, v.name + ' door exceeds swing width')
          assert.ok(
            b.min.z >= room.z - room.d / 2 && b.max.z <= room.z + room.d / 2,
            v.name + ' ' + label + ' door extends outside protected space ' + b.min.z + '..' + b.max.z
          )
          if (i === 16) assert.ok(reach > v.w / 2 + 0.45, v.name + ' ' + label + ' does not travel with hinge')
        }
        near(bounds(fixed).max.x, atRest.max.x)
      }
      car.animate(2, 0, 0, false)
    }
  }
})

test('The Ministry van has an empty articulated cab, intact axles and usable gauges, wipers and mirrors', () => {
  const car = makePatrolVan(),
    npc = makeCar('van')
  const style = vanStyle,
    spec = vehicleFor({ style })
  const get = (name) => car.body.getObjectByName(name)
  near(fitment[style].rear - fitment[style].front, spec.wheelbase)
  near(cabinEye(style).y, spec.seatY + 1.185)
  assert.ok(rearGlass(style).z < cabinEye(style).z)
  for (const model of [npc, car]) {
    const p = model.body.getObjectByName('van / steel').geometry.attributes.position
    let seated = false
    for (let i = 0; i < p.count; i++) {
      if (
        Math.abs(p.getX(i) + spec.seatX) < 0.12 &&
        Math.abs(p.getZ(i) - spec.seatZ) < 0.13 &&
        p.getY(i) > 1.71 &&
        p.getY(i) < 1.972
      )
        seated = true
    }
    assert.equal(seated, model === npc)
  }
  const glazing = get('driver door / glazing'),
    outer = glazing.material
  assert.ok(!get('Cabin'))
  car.cockpit(true, 0, 0, 0, 0)
  assert.ok(get('Cabin').visible && get('Dashboard') && get('Wing mirrors') && glazing.material !== outer)
  near(get('Speedometer').rotation.z, dialAngle(0))
  const blades = get('Cabin').getObjectsByProperty('name', 'Wiper')
  assert.equal(blades.length, 2)
  car.cockpit(true, 9, 0.64, 0.52, 0.8)
  near(get('Speedometer').rotation.z, dialAngle((9 * 3.6) / dialScale({ style })))
  near(get('Tachometer').rotation.z, dialAngle(engineReading(style, 9, 0.8).rpm / tachScale({ style })))
  assert.ok(blades.every((m) => m.rotation.z > 1.3))
  car.animate(1, 9, 0.64, true, clean, true)
  assert.ok(car.helm.rotation.z < -0.5)
  let triangles = 0
  car.root.traverse((m) => {
    if (!m.isMesh) return
    const g = m.geometry
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), m.name)
    if (g.index) {
      triangles += g.index.count / 3
      assert.ok(g.index.array.every((k) => k < g.attributes.position.count))
    }
  })
  assert.ok(triangles < 37000, 'Cabin exceeds triangle budget')
  car.cockpit(false, 0, 0, 0, 0)
  assert.ok(!get('Cabin').visible && glazing.material === outer)
})
