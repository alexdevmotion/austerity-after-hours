import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3, PerspectiveCamera } from 'three'
import { engineReading } from '../../src/audio/engines.ts'
import { doorSpace, vehicles } from '../../src/fleet.ts'
import { makeCar } from '../../src/models/vehicles.ts'
import { cabinEye } from '../../src/models/vehicles/cockpit.ts'
import { clean } from '../../src/models/vehicles/damage.ts'
import { dialAngle, dialScale, tachScale } from '../../src/models/vehicles/instruments.ts'
import { profile } from '../../src/models/vehicles/profiles.ts'
import { fitment } from '../../src/render/fitment.ts'

const styles = [16, 17, 18, 19, 20, 21]
const close = (actual, expected, epsilon = 1e-5) =>
  assert.ok(Math.abs(actual - expected) < epsilon, actual + ' vs ' + expected)
const part = (car, layer) => car.body.getObjectByName(car.root.name + ' / ' + layer)

function budget(root) {
  let triangles = 0,
    draws = 0
  root.traverse((m) => {
    if (!m.isMesh) return
    for (const attr of Object.values(m.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite), m.name)
    draws++
    triangles += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3
  })
  return { triangles, draws }
}

test('All six competition and protocol cars have matching street, showroom and collision geometry', () => {
  const rims = new Set(),
    plates = new Set(),
    paints = new Set()
  for (const style of styles) {
    const v = vehicles[style],
      p = profile(style)
    const car = makeCar('dacia', style),
      street = makeCar('traffic', style - 1)
    const front = car.root.getObjectByName('Left front wheel')
    const rear = car.root.getObjectByName('Left rear wheel')
    rims.add(front.geometry)
    paints.add(p.color)
    close(rear.position.z - front.position.z, v.wheelbase)
    close(fitment[style].tread, -front.position.x)
    close(fitment[style].front, front.position.z)
    close(fitment[style].rear, rear.position.z)
    close(fitment[style].bulb, p.lamp(1, false)[0])
    if (v.tune.boost) assert.ok(rear.scale.x > front.scale.x)
    const uv = (model) => Array.from(part(model, 'transfers').geometry.attributes.uv.array.slice(-90))
    assert.deepEqual(uv(car), uv(street))
    plates.add(uv(car).join())
    assert.equal(street.helm, null)
    assert.equal(car.body.getObjectByName('Cabin'), undefined)
    for (const model of [car, street]) {
      const { triangles, draws } = budget(model.root)
      assert.ok(
        draws <= (model === street ? 4 : 15) && triangles < (model === street ? 16500 : 56000),
        v.name + ' ' + triangles + ' triangles in ' + draws + ' draws'
      )
      const box = new Box3().setFromObject(part(model, 'steel'), true)
      close(box.min.z, -v.d / 2, 0.04)
      close(box.max.z, v.d / 2, 0.04)
      close(box.max.y, v.height, 0.104)
      const steel = part(model, 'steel'),
        base = steel.geometry,
        tint = part(model, 'glazing').geometry
      const peer = makeCar(model.root.name, model === street ? style - 1 : style)
      for (const zone of ['front', 'rear', 'left', 'right']) {
        model.animate(1, 0, 0, false, { ...clean, [zone]: 1 })
        assert.notEqual(steel.geometry, base)
        assert.equal(part(peer, 'steel').geometry, base)
        const strike = steel.geometry.attributes.strike.array
        assert.ok(
          strike.some((x) => x > 0.71),
          v.name + ' ' + zone
        )
        assert.notEqual(part(model, 'glazing').geometry, tint)
        model.animate(1, 0, 0, false)
        assert.equal(steel.geometry, base)
        assert.equal(part(model, 'glazing').geometry, tint)
      }
    }
  }
  for (const collection of [rims, plates, paints]) assert.equal(collection.size, styles.length)
})

test('Each sports door carries its own mirror, window and livery inside the reserved swing', () => {
  for (const style of styles) {
    const car = makeCar('dacia', style),
      space = doorSpace({ style }),
      v = vehicles[style]
    for (const s of [-1, 1]) {
      const prefix = (s < 0 ? 'driver' : 'passenger') + ' door / '
      const shell = car.body.getObjectByName(prefix + 'steel'),
        hinge = shell.parent.parent
      const glass = car.body.getObjectByName(prefix + 'glazing')
      assert.equal(glass.parent, shell.parent)
      const paint = car.body.getObjectByName(prefix + 'transfers')
      if (style !== 19) assert.equal(paint.parent, shell.parent)
      const bounds = new Box3()
      for (let j = 0; j <= 16; j++) {
        car.animate(1, 0, 0, false, clean, true, (s * j) / 16)
        car.root.updateMatrixWorld(true)
        bounds.expandByObject(hinge, true)
      }
      close(hinge.rotation.y, s * 1.152)
      const reach = s < 0 ? -bounds.min.x : bounds.max.x
      assert.ok(reach > v.w / 2 + 0.69 && reach <= space.x + space.w / 2, v.name + ' width')
      assert.ok(bounds.min.z >= space.z - space.d / 2 && bounds.max.z <= space.z + space.d / 2, v.name + ' depth')
    }
  }
})

test('Driver view keeps the physical scales, audio gearbox, steering and mirrors on all six cars', () => {
  for (const style of styles) {
    const car = makeCar('dacia', style),
      p = profile(style),
      v = vehicles[style]
    const simple = car.helm.geometry
    assert.ok(dialScale(p) > v.top * 3.6)
    car.cockpit(true, v.top, 0, 0, 1)
    const cabin = car.body.getObjectByName('Cabin')
    assert.ok(cabin.visible && cabin.getObjectByName('Wing mirrors'))
    const { triangles, draws } = budget(cabin)
    assert.ok(
      draws <= 10 && triangles < 12000,
      v.name + ' cockpit ' + triangles + ' triangles in ' + draws + ' draws'
    )
    assert.notEqual(car.helm.geometry, simple)
    const speed = cabin.getObjectByName('Speedometer'),
      rpm = cabin.getObjectByName('Tachometer')
    close(speed.rotation.z, dialAngle((3.6 * v.top) / dialScale(p)))
    let gear = 0
    for (let i = 0; i < 5; i++) gear = engineReading(style, v.top, 1, gear).gear
    close(rpm.rotation.z, dialAngle(engineReading(style, v.top, 1, gear).rpm / tachScale(p)))
    const eye = cabinEye(style)
    const camera = new PerspectiveCamera(eye.fov, 16 / 9, 0.029, 550)
    camera.position.copy(eye)
    camera.rotation.x = -eye.pitch
    camera.updateMatrixWorld()
    for (const needle of [speed, rpm]) {
      const point = needle.getWorldPosition(new Vector3()).project(camera)
      assert.ok(Math.abs(point.x) < 0.27 && point.y > -0.6 && point.y < -0.15)
    }
    car.animate(1, 23, 0.85, true)
    car.cockpit(true, 23, 0.85, 0.52, 1)
    assert.ok(car.helm.rotation.z < 0)
    assert.ok(cabin.getObjectByName('Wiper').rotation.z > 1.3)
    car.cockpit(false, 0, 0, 1, 0)
    assert.equal(car.helm.geometry, simple)
    assert.equal(cabin.visible, false)
  }
})
