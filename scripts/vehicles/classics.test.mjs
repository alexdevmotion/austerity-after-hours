import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Color, Raycaster, Vector3 } from 'three'
import {
  vehicles,
  Dacia1100,
  Estafette,
  Aro10,
  Maluch,
  Tourist,
  Moskvich,
  Skoda,
  Dacia1310,
  vanStyle,
} from '../../src/fleet.ts'
import { makeCar } from '../../src/models/vehicles.ts'
import { profile } from '../../src/models/vehicles/profiles.ts'
import { cabinEye } from '../../src/models/vehicles/cockpit.ts'
import { headlight, taillight } from '../../src/models/vehicles/fabrication.ts'
import { fitment } from '../../src/render/fitment.ts'
import { engineFor, engineReading } from '../../src/audio/engines.ts'

const styles = [Dacia1100, Estafette, Aro10, Maluch, Tourist, Moskvich, Skoda, Dacia1310]

test('Classics carry one removable driver and matching paint, wheels and bulbs at both levels of detail', () => {
  const finishes = new Set()
  for (const style of styles) {
    const p = profile(style),
      spec = vehicles[style],
      expected = new Color(p.color)
    finishes.add(p.color)
    const [bulb, lampY, z] = p.lamp(1, false)
    assert.deepEqual(fitment[style], {
      tread: p.hub.x,
      front: p.hub.front,
      rear: p.hub.rear,
      bulb,
      lampY,
      nose: -z,
    })
    for (const street of [true, false]) {
      const car = street ? makeCar('traffic', style - 1) : makeCar('dacia', style)
      const steel = car.body.getObjectByName(car.root.name + ' / steel')
      const { position, color, finish } = steel.geometry.attributes
      let driver = 0,
        paint = 0
      const lamps = [-1, 1].flatMap((s) =>
        [false, true].map((rear) => ({
          point: p.lamp(s, rear),
          coat: rear ? taillight : headlight,
          gap: Infinity,
        }))
      )
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i)
        if (
          Math.abs(x + spec.seatX) < 0.12 &&
          y > spec.seatY + 1.125 &&
          y < spec.seatY + 1.285 &&
          Math.abs(z - spec.seatZ) < 0.083
        )
          driver++
        if (
          Math.abs(color.getX(i) - expected.r) +
            Math.abs(color.getY(i) - expected.g) +
            Math.abs(color.getZ(i) - expected.b) <
          0.0025
        )
          paint++
        for (const lamp of lamps) {
          if (finish.getX(i) !== lamp.coat) continue
          const [a, b, c] = lamp.point
          lamp.gap = Math.min(lamp.gap, Math.hypot(x - a, y - b, z - c))
        }
      }
      assert.equal(driver > 0, street, spec.name + ' seat')
      assert.ok(paint > 500, spec.name + ' paint')
      for (const lamp of lamps) assert.ok(lamp.gap < 0.064, spec.name + ' light ' + lamp.gap)
    }
  }
  assert.equal(finishes.size, styles.length)
})

test('Street cars share immutable buffers and fit within four meshes apiece', () => {
  let total = 0
  for (const style of styles) {
    const model = makeCar('traffic', style - 1),
      peer = makeCar('traffic', style - 1)
    let meshes = 0,
      triangles = 0
    model.root.traverse((part) => {
      if (!part.isMesh) return
      meshes++
      const g = part.geometry
      if (part.name)
        assert.ok(g === peer.root.getObjectByName(part.name).geometry, vehicles[style].name + ' ' + part.name)
      triangles += g.index.count / 3
      total += g.index.array.byteLength
      for (const a of Object.values(g.attributes)) total += a.array.byteLength
    })
    assert.ok(meshes <= 4 && triangles < 17000, vehicles[style].name + ' traffic detail')
  }
  assert.ok(total < 4 * 1024 * 1024, 'Street geometry bytes ' + total)
})

test('The trim leaves the complete speedometer visible from the driver’s seat', () => {
  const ray = new Raycaster()
  for (const style of styles) {
    const model = makeCar('dacia', style)
    model.cockpit(true, 8, 0, 0.3, 0.5)
    model.root.updateMatrixWorld(true)
    const cabin = model.body.getObjectByName('Cabin')
    const face = cabin.getObjectByName('Speedometer').getWorldPosition(new Vector3())
    const eye = new Vector3().copy(cabinEye(style))
    const dash = cabin.getObjectByName('Dashboard')
    for (let i = -6; i <= 6; i++) {
      const target = face.clone()
      target.y += i * 0.006
      const direction = target.sub(eye)
      ray.far = direction.length() - 0.001
      ray.set(eye, direction.normalize())
      assert.equal(ray.intersectObject(dash, false).length, 0, vehicles[style].name + ' clock at ' + i)
    }
  }
})

test('Each period powertrain retains its engine, four distinct ratios and audible gear changes', () => {
  const profiles = new Set(),
    ratios = new Set()
  for (const style of styles) {
    const engine = engineFor(style)
    profiles.add(engine)
    ratios.add(engine.gears.join(','))
    assert.equal(engine.gears.length, 4)
    assert.equal(engine.shifts.length, 3)
    for (const [gear, at] of engine.shifts.entries()) {
      const before = engineReading(style, at - 0.01, 0.85, gear)
      const after = engineReading(style, at + 0.01, 0.85, gear)
      assert.equal(after.gear, gear + 1)
      assert.ok(before.hz > after.hz && before.rpm > after.rpm)
    }
  }
  assert.equal(profiles.size, styles.length)
  assert.equal(ratios.size, styles.length)
  assert.ok(!profiles.has(engineFor(0)) && !profiles.has(engineFor(vanStyle)))
})
