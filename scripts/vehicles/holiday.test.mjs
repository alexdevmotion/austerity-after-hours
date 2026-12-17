import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { Dacia1310, garageOrder, vanStyle, vehicleFor, vehicles } from '../../src/fleet.ts'
import { holidayPlate, registration } from '../../src/plates.ts'
import { makeCar, makePatrolVan } from '../../src/models/vehicles.ts'
import { cabinEye } from '../../src/models/vehicles/cockpit.ts'
import { clean } from '../../src/models/vehicles/damage.ts'
import { headlight } from '../../src/models/vehicles/fabrication.ts'
import { Markings } from '../../src/models/vehicles/markings.ts'

const cars = () => [makeCar('dacia', Dacia1310), makeCar('traffic', Dacia1310 - 1)]
const parts = (car, name) => car.root.getObjectByName(car.root.name + ' / ' + name).geometry.attributes

test('The TX keeps all four optics and the roof load when its street model takes over', () => {
  for (const car of cars()) {
    const { position, finish } = parts(car, 'steel')
    const lamps = [-0.624, -0.425, 0.425, 0.624].map((x) => ({ x, bounds: new Box3() }))
    const ball = new Box3(),
      roll = new Box3(),
      suitcase = new Box3()
    const p = new Vector3()
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i)
      if (finish.getX(i) === headlight) {
        const lamp = lamps.find((a) => Math.abs(p.x - a.x) < 0.08)
        assert.ok(lamp && p.z < -2.12)
        lamp.bounds.expandByPoint(p)
      }
      if (p.y < 1.525) continue
      const object = p.z > 0.21 ? roll : p.x < 0.125 ? suitcase : ball
      object.expandByPoint(p)
    }
    for (const { bounds } of lamps) {
      const size = bounds.getSize(new Vector3())
      assert.ok(Math.abs(size.x - 0.148) < 0.002 && Math.abs(size.y - 0.148) < 0.002)
    }
    assert.ok(roll.min.x < -0.5 && roll.max.x > 0.5 && roll.max.y > 1.76)
    assert.ok(suitcase.min.x < -0.48 && suitcase.max.y > 1.71)
    assert.ok(Math.abs(ball.max.y - vehicles[Dacia1310].height) < 0.01)
  }
})

test('Garage slot 30 and both outward-facing registration plates identify the holiday Dacia', () => {
  assert.equal(garageOrder[29], Dacia1310)
  assert.equal(registration(Dacia1310), '1-B-8588')
  const plate = new Markings()
  plate.flat(holidayPlate, [0, 0, 0], 0.49, 0.12)
  const cell = plate.build().attributes.uv
  const u0 = cell.getX(0),
    v0 = cell.getY(0),
    u1 = cell.getX(cell.count - 1),
    v1 = cell.getY(cell.count - 1)
  for (const car of cars()) {
    const { position, uv } = parts(car, 'transfers')
    const corners = new Set()
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      if ((u !== u0 && u !== u1) || (v !== v0 && v !== v1)) continue
      const x = position.getX(i),
        z = position.getZ(i)
      assert.ok(Math.abs(z) > 2.09)
      assert.equal(Math.sign(u - (u1 + u0) / 2), Math.sign(x * z))
      corners.add([Math.sign(z), u, v].join())
    }
    assert.equal(corners.size, 8)
  }
})

test('The lifebuoy follows body roll and stays clear of the lane at three aspect ratios', () => {
  const car = makeCar('dacia', Dacia1310)
  const eye = cabinEye(Dacia1310)
  const projections = [4 / 3, 16 / 9, 21 / 9].map((aspect) => {
    const camera = new PerspectiveCamera(eye.fov, aspect, 0.029, 550)
    camera.position.copy(eye)
    camera.rotation.x = -eye.pitch
    camera.updateMatrixWorld()
    return new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  })
  car.cockpit(true, 0, 0, 0, 0)
  const ring = car.root.getObjectByName('Lifebuoy')
  assert.ok(ring && !car.root.getObjectByName('CEC'))
  const start = ring.rotation.z
  for (let i = 1; i <= 45; i++) {
    car.animate(i / 60, 16, 0.72, false, clean, true)
    car.cockpit(true, 16, 0.72, i / 60, 0.76)
    for (const view of projections) {
      const box = new Box3().setFromObject(ring).applyMatrix4(view)
      assert.ok(box.min.x > 0.25 && box.max.x < 0.96 && box.min.y > 0 && box.max.y < 0.66)
    }
  }
  assert.notEqual(ring.rotation.z, start)
  car.cockpit(false, 0, 0, 0.8, 0)
  assert.ok(!car.root.getObjectByName('Cabin').visible)
})

test('Switching outfits changes only the seated driver, including in the ARO, trucks and Ministry van', () => {
  for (const style of [Dacia1310, 0, 15, 9, 10, vanStyle]) {
    const car = style === vanStyle ? makePatrolVan() : makeCar('dacia', style)
    const seat = vehicleFor({ style })
    const sit = (summer) => car.cockpit(true, 10, 0.2, 1, 0.4, undefined, summer)
    sit(false)
    const name = style === 9 || style === 10 ? 'Cab trim and switchgear' : 'Dashboard'
    const trim = car.body.getObjectByName(name)
    const geometry = trim.geometry,
      { position, color, normal } = geometry.attributes
    const base = [position, color, normal].map((attr) => attr.array.slice())
    sit(true)
    assert.ok(geometry === trim.geometry && position.version === 1 && color.version === 1)
    for (let i = 0; i < position.count; i++) {
      const offset = 3 * i
      if (color.getX(i) === base[1][offset]) continue
      assert.ok(position.getY(i) < seat.seatY + 0.715, name + ' clothing above the knee')
      assert.ok(Math.abs(position.getX(i) + seat.seatX) < 0.24, name + ' sits outside the driver seat')
    }
    assert.ok(color.array.some((value, i) => value > base[1][i] + 0.3))
    assert.ok(normal.array.every(Number.isFinite))
    sit(true)
    assert.equal(position.version, 1, 'no repeat uploads on successive frames')
    car.cockpit(false, 0, 0, 2, 0)
    sit(false)
    for (const [j, attr] of [position, color, normal].entries())
      assert.ok(
        attr.array.every((v, i) => v === base[j][i]),
        'work clothes restored on ' + style
      )
  }
})
