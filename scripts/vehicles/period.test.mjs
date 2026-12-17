import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Vector3, PerspectiveCamera } from 'three'
import {
  doorSpace,
  vehicles,
  Dacia1100,
  Estafette,
  Aro10,
  Maluch,
  Tourist,
  Moskvich,
  Skoda,
  Dacia1310,
} from '../../src/fleet.ts'
import { makeCar, makeCruiser } from '../../src/models/vehicles.ts'
import { cabinEye, rearGlass } from '../../src/models/vehicles/cockpit.ts'
import { profile } from '../../src/models/vehicles/profiles.ts'
import { dialAngle, dialScale } from '../../src/models/vehicles/instruments.ts'
import { clean } from '../../src/models/vehicles/damage.ts'

const styles = [11, 12, 13, 14, Dacia1100, Estafette, Aro10, Maluch, Tourist, Moskvich, Skoda, Dacia1310]
const mesh = (car, part) => car.body.getObjectByName(car.root.name + ' / ' + part)
const strike = (car, zone) => car.animate(1, 0, 0, false, zone ? { ...clean, [zone]: 1 } : clean)
const near = (actual, expected, epsilon = 0.001) =>
  assert.ok(Math.abs(actual - expected) < epsilon, actual + ' vs ' + expected)

function plate(model) {
  const uv = mesh(model, 'transfers').geometry.attributes.uv
  return Array.from(uv.array.slice(-90))
}

test('Street and driver variants agree on each period vehicle and keep distinct plates and rim sets', () => {
  const plates = new Set(),
    rims = new Set()
  for (const style of styles) {
    const player = makeCar('dacia', style),
      npc = makeCar('traffic', style - 1),
      spec = vehicles[style]
    const front = player.root.getObjectByName('Left front wheel')
    const rear = player.root.getObjectByName('Left rear wheel')
    rims.add(front.geometry)
    near(rear.position.z - front.position.z, spec.wheelbase)
    near(front.position.y, profile(style).radius, 0.003)
    assert.deepEqual(plate(npc), plate(player))
    plates.add(plate(player).join())
    assert.equal(npc.helm, null)
    assert.equal(player.body.getObjectByName('Cabin'), undefined)
    for (const model of [npc, player]) {
      const box = new Box3()
      model.body.traverse((part) => {
        if (!part.isMesh) return
        for (const a of Object.values(part.geometry.attributes))
          assert.ok(a.array.every(Number.isFinite), spec.name + ' ' + part.name)
        if (part.name.endsWith(' / steel')) box.expandByObject(part, true)
      })
      near(box.min.z, -spec.d / 2, 0.055)
      near(box.max.z, spec.d / 2, 0.055)
      near(box.max.y, spec.height, 0.112)
      const steel = mesh(model, 'steel'),
        rest = steel.geometry
      for (const zone of ['front', 'rear', 'left', 'right']) {
        const axis = zone === 'front' || zone === 'rear' ? 2 : 0
        const sign = zone === 'front' || zone === 'left' ? -1 : 1
        strike(model, zone)
        assert.notEqual(steel.geometry, rest)
        const pos = steel.geometry.attributes.position.array
        const orig = rest.attributes.position.array
        let travel = 0
        for (let i = axis; i < orig.length; i += 3) {
          if (orig[i] * sign < 0) assert.equal(pos[i], orig[i])
          else travel = Math.max(travel, sign * (orig[i] - pos[i]))
        }
        assert.ok(travel > 0.12, spec.name + ' ' + zone)
        if (zone === 'front')
          assert.ok(
            mesh(model, 'glazing').geometry.attributes.strike.array.some((n) => n > 0.32),
            spec.name + ' windscreen'
          )
        strike(model)
        assert.equal(steel.geometry, rest)
      }
    }
  }
  assert.equal(plates.size, styles.length)
  assert.equal(rims.size, styles.length)
})

test('Each hinge, sliding door, exterior mirror and service decal stays inside the reserved space', () => {
  for (const style of styles) {
    const car = makeCar('dacia', style),
      space = doorSpace({ style }),
      v = vehicles[style]
    for (const sign of [-1, 1]) {
      const name = (sign < 0 ? 'driver' : 'passenger') + ' door / '
      const steel = car.body.getObjectByName(name + 'steel')
      const hinge = steel.parent.parent
      near(hinge.position.x, sign * (v.w / 2 - 0.048))
      near(hinge.position.z, profile(style).doorStart)
      assert.ok(car.body.getObjectByName(name + 'glazing'))
      if (style === 13 || style === Estafette)
        assert.ok(car.body.getObjectByName(name + 'transfers').parent === steel.parent)
      const start = hinge.position.clone()
      const box = new Box3()
      for (let i = 0; i <= 20; i++) {
        car.animate(1, 0, 0, false, clean, true, (sign * i) / 20)
        car.root.updateMatrixWorld(true)
        box.expandByObject(hinge, true)
      }
      if (style === Estafette && sign < 0) {
        near(hinge.rotation.y, 0)
        near(hinge.position.x, start.x - 0.145)
        near(hinge.position.z, start.z + 1.018)
        car.animate(1, 0, 0, false, clean, true, 0)
        near(hinge.position.distanceTo(start), 0)
      } else near(hinge.rotation.y, sign * 1.152)
      assert.ok((sign < 0 ? -box.min.x : box.max.x) <= space.x + space.w / 2, v.name + ' width')
      assert.ok(box.min.z >= space.z - space.d / 2 && box.max.z <= space.z + space.d / 2, v.name + ' depth')
    }
  }
})

test('The period cabins have a working gauge cluster, door mirrors and a single or dual wipe', () => {
  for (const style of styles) {
    const model = makeCar('dacia', style),
      windscreen = mesh(model, 'glazing'),
      tint = windscreen.material
    const light = model.helm.geometry
    model.cockpit(true, 0, 0, 0, 0)
    const group = model.body.getObjectByName('Cabin')
    assert.ok(group.visible)
    const blades = []
    group.traverse((part) => {
      if (part.name === 'Wiper') blades.push(part)
    })
    assert.equal(blades.length, style === 11 ? 1 : 2)
    assert.ok(group.getObjectByName('Wing mirrors'))
    assert.notEqual(windscreen.material, tint)
    const rev = group.getObjectByName('Tachometer'),
      speed = group.getObjectByName('Speedometer')
    const idle = rev.rotation.z
    near(speed.rotation.z, dialAngle(0))
    model.cockpit(true, 15, 0.3, 0.52, 0.9)
    assert.ok(rev.rotation.z < idle)
    near(speed.rotation.z, dialAngle(54 / dialScale(profile(style))))
    assert.ok(blades.every((wiper) => wiper.rotation.z > (style === 11 ? 2.8 : 1.4)))
    const eye = cabinEye(style)
    const camera = new PerspectiveCamera(eye.fov, 16 / 9, 0.029, 550)
    camera.position.copy(eye)
    camera.rotation.x = -eye.pitch
    camera.updateMatrixWorld()
    for (const hand of [rev, speed]) {
      const pos = hand.getWorldPosition(new Vector3()).project(camera)
      assert.ok(Math.abs(pos.x) < 0.27 && pos.y > -0.6 && pos.y < -0.15)
    }
    const mirror = new Vector3().copy(rearGlass(style)).project(camera)
    assert.ok(mirror.x > 0.18 && mirror.x < 0.86 && Math.abs(mirror.y) < 0.82)
    model.cockpit(true, -15, 0, 1.04, 0.5)
    assert.ok(blades.every((w) => Math.abs(w.rotation.z) < 1e-8))
    model.cockpit(false, 0, 0, 1.2, 0)
    assert.equal(model.helm.geometry, light)
    assert.equal(windscreen.material, tint)
    assert.ok(!group.visible)
  }
})

test('A Miliția patrol has an independent beacon, registration and reversible damage, isolated from civilian cars', () => {
  const left = makeCruiser(),
    right = makeCruiser(),
    civilian = makeCar('traffic', 7)
  const steel = mesh(left, 'steel'),
    rest = steel.geometry
  assert.ok(!left.helm)
  assert.notDeepEqual(plate(left), plate(civilian))
  assert.notEqual(rest, mesh(civilian, 'steel').geometry)
  assert.equal(rest, mesh(right, 'steel').geometry)
  assert.equal(civilian.root.getObjectByName('Rotating blue beacon'), undefined)
  const lamp = left.body.getObjectByName('Rotating blue beacon')
  const halo = left.body.getObjectByName('Blue beacon halo')
  left.animate(0, 0, 0, false)
  const peak = halo.material.opacity
  left.animate(0.31, 10, 0.5, false)
  assert.ok(peak > halo.material.opacity * 3)
  const stopped = lamp.rotation.y
  assert.ok(stopped > 1)
  left.beacon(false)
  left.animate(0.68, 14, 0.62, true, { ...clean, front: 0.95 })
  assert.equal(lamp.rotation.y, stopped)
  assert.ok(!halo.visible && right.body.getObjectByName('Blue beacon halo').visible)
  assert.notEqual(steel.geometry, rest)
  assert.equal(mesh(right, 'steel').geometry, rest)
  left.beacon(true)
  strike(left)
  assert.ok(halo.visible && lamp.rotation.y !== stopped)
  assert.equal(steel.geometry, rest)
})
