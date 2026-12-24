// Run with node --experimental-transform-types --test scripts/vehicles/check.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Vector3, PerspectiveCamera } from 'three'
import { makeCar, makeStreetCars } from '../../src/models/vehicles.ts'
import { Physics } from '../../src/physics.ts'
import { Traffic } from '../../src/streets/traffic.ts'
import { displace } from '../../src/models/vehicles/damage.ts'
import { cabinEye, rearGlass } from '../../src/models/vehicles/cockpit.ts'
import { sweep } from '../../src/models/vehicles/rain.ts'
import { engineReading } from '../../src/audio/engines.ts'
import { doorSpace, roadSlot, vehicles } from '../../src/fleet.ts'

const zero = { front: 0, left: 0, rear: 0, right: 0 }
const hit = (car, damage, door = 0) => car.animate(1, 0, 0, false, { ...zero, ...damage }, false, door)
const sheet = (car, name = car.root.name) => car.root.getObjectByName(name + ' / steel')

test('Every ambient mesh matches its physics body before and after the traffic pool wraps', () => {
  const slots = new Traffic(new Physics()).cars
  const cars = makeStreetCars(slots)
  assert.equal(cars.length, slots.length)
  for (const [i, { actor }] of slots.entries()) {
    const model = cars[i],
      expected = makeCar('traffic', roadSlot(actor.style))
    const same = sheet(model).geometry === sheet(expected).geometry
    assert.ok(same, 'Slot ' + i + ' ' + vehicles[actor.style].name)
    model.root.updateMatrixWorld(true)
    const b = new Box3().setFromObject(sheet(model), true)
    const offset = Math.max(Math.abs(actor.d / 2 + b.min.z), Math.abs(actor.d / 2 - b.max.z))
    assert.ok(offset < 0.04, vehicles[actor.style].name + ' bumper offset ' + offset)
  }
})

for (const kind of ['dacia', 'traffic', 'van', 'tram']) {
  test(kind + ' dents the struck half, isolates its buffers and restores the original geometry', () => {
    const car = makeCar(kind),
      peer = makeCar(kind),
      body = sheet(car),
      rest = body.geometry
    assert.equal(sheet(peer).geometry, rest)
    const source = rest.getAttribute('position').array
    const untouched = source.slice()
    for (const [zone, axis, side] of [
      ['front', 2, -1],
      ['rear', 2, 1],
      ['left', 0, -1],
      ['right', 0, 1],
    ]) {
      hit(car, { [zone]: 1 })
      const damaged = body.geometry
      assert.notEqual(damaged, rest)
      const positions = damaged.getAttribute('position')
      let depth = 0
      for (let i = axis; i < source.length; i += 3) {
        const travel = side * (source[i] - positions.array[i])
        if (side * source[i] < 0) assert.equal(Math.abs(travel), 0)
        else depth = Math.max(depth, travel)
      }
      assert.ok(depth > 0.1, zone)
      assert.ok(damaged.getAttribute('strike').array.some((n) => n > 0.78))
      const version = positions.version
      hit(car, { [zone]: 1 })
      assert.equal(positions.version, version, 'stationary damage must not rewrite GPU buffers')
      hit(car)
      assert.equal(body.geometry, rest)
      assert.deepEqual(sheet(peer).geometry.getAttribute('position').array, untouched)
    }
    const final = { front: 0.55, rear: 0.74, left: 0.23, right: 0.91 }
    hit(car, { front: 1, rear: 1, left: 1, right: 1 })
    hit(car, { ...final, front: 1 })
    hit(car, final)
    hit(peer, final)
    car.root.traverse((m) => {
      if (!m.isMesh || !m.name.includes(' / ')) return
      const other = peer.root.getObjectByName(m.name)
      for (const [key, attr] of Object.entries(m.geometry.attributes)) {
        assert.ok(attr.array.every(Number.isFinite), m.name + ' / ' + key)
        assert.deepEqual(
          attr.array,
          other.geometry.getAttribute(key).array,
          'contact order must not accumulate distortion'
        )
      }
    })
  })
}

test('Door panels, glass and markings swing out together and leave the other side closed', () => {
  const car = makeCar('dacia')
  const bounds = (name) => new Box3().setFromObject(car.root.getObjectByName(name), true)
  for (const s of [-1, 1]) {
    const open = s < 0 ? 'driver door' : 'passenger door'
    const shut = s < 0 ? 'passenger door' : 'driver door'
    const reach = (label) => {
      const box = bounds(label)
      return s < 0 ? -box.min.x : box.max.x
    }
    hit(car, {}, s)
    car.root.updateMatrixWorld(true)
    const far = reach(open + ' / steel')
    assert.ok(far > 1.63 && far < 1.78, 'door must remain within the reserved swing')
    assert.ok(reach(open + ' / glazing') > 1.49)
    assert.ok(reach(open + ' / transfers') > 1.35)
    assert.ok(
      Math.max(Math.abs(bounds(shut + ' / steel').min.x), Math.abs(bounds(shut + ' / steel').max.x)) < 1.01
    )
    hit(car, {}, s * 0.5)
    car.root.updateMatrixWorld(true)
    assert.ok(reach(open + ' / steel') > 1.2 && reach(open + ' / steel') < far)
    hit(car)
    car.root.updateMatrixWorld(true)
    assert.ok(reach(open + ' / steel') < 1.01)
  }
})

// Compare geometry in the headrest opening and paint samples on the bonnet. The street model carries a driver, the detailed one seats Ilie.
function profile(model, size) {
  const panel = sheet(model)
  const { position, color, finish } = panel.geometry.attributes
  let driver = false,
    paint
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    if (
      Math.abs(x + size.seatX) < 0.12 &&
      y > 1.125 + size.seatY &&
      y < 1.285 + size.seatY &&
      Math.abs(z - size.seatZ) < 0.083
    )
      driver = true
    if (z < -1.17 && Math.abs(finish.getX(i) - 0.284) < 0.00001) paint = color.array.slice(i * 3, i * 3 + 3)
  }
  assert.ok(paint)
  return { driver, paint, roof: new Box3().setFromObject(panel, true).max.y }
}

test('Passenger cars keep their body, paint, glazing and plates when made drivable', () => {
  const original = makeCar('dacia')
  const plates = new Set()
  for (let i = 0; i < 8; i++) {
    const npc = makeCar('traffic', i),
      car = makeCar('dacia', i + 1),
      peer = makeCar('dacia', i + 1)
    const size = vehicles[i + 1]
    const source = profile(npc, size),
      detail = profile(car, size)
    assert.ok(source.driver && !detail.driver, size.name + ' needs exactly one removable driver')
    assert.deepEqual(detail.paint, source.paint)
    assert.ok(Math.abs(detail.roof - source.roof) < 0.01, size.name + ' roof ' + detail.roof + ' ' + source.roof)
    const transfer = car.root.getObjectByName('dacia / transfers').geometry
    assert.deepEqual(
      transfer.attributes.uv.array.slice(-90),
      npc.root.getObjectByName('traffic / transfers').geometry.attributes.uv.array.slice(-90)
    )
    plates.add(Array.from(transfer.attributes.uv.array.slice(-90)).join(','))
    assert.equal(
      car.root.getObjectByName('dacia / glazing').material,
      npc.root.getObjectByName('traffic / glazing').material
    )
    assert.equal(sheet(car).geometry, sheet(peer).geometry)
    assert.notEqual(sheet(car).geometry, sheet(original).geometry)
    for (const name of ['Steering wheel', 'Left front wheel', 'Right rear wheel']) {
      assert.equal(car.root.getObjectByName(name).geometry, peer.root.getObjectByName(name).geometry)
      assert.notEqual(car.root.getObjectByName(name), peer.root.getObjectByName(name))
    }
    const flares = []
    car.root.traverse((m) => {
      if (m.isSprite) flares.push(m)
    })
    assert.equal(flares.length, 4)
    for (const side of [-1, 1]) {
      const door = side === -1 ? 'driver door' : 'passenger door'
      car.animate(1, 0, 0, false, zero, false, side)
      car.root.updateMatrixWorld(true)
      for (const finish of ['steel', 'glazing']) {
        const box = new Box3().setFromObject(car.root.getObjectByName(door + ' / ' + finish), true)
        const extent = side === -1 ? -box.min.x : box.max.x
        const reach = size.w * 0.5 + size.doorWidth * Math.sin(1.152)
        assert.ok(extent > reach - 0.199 && extent < reach + 0.071, size.name + ' ' + finish + ' ' + extent)
      }
    }
    const axle = car.root.getObjectByName('Left front wheel')
    const rear = car.root.getObjectByName('Left rear wheel')
    assert.ok(Math.abs(rear.position.z - axle.position.z - size.wheelbase) < 0.005)
    const steering = car.root.getObjectByName('Steering wheel')
    assert.ok(Math.abs(steering.position.x + size.seatX) < 0.012)
    assert.ok(Math.abs(steering.position.y - size.seatY - 0.899) < 0.012)
    assert.ok(Math.abs(steering.position.z - size.seatZ + 0.365) < 0.012)
    const door = sheet(car, 'driver door'),
      pristine = door.geometry
    car.animate(1.1, 13, 0.85, true, { front: 0.84, rear: 0.68, left: 0.97, right: 0.44 }, true)
    assert.notEqual(door.geometry, pristine)
    assert.equal(sheet(peer, 'driver door').geometry, pristine)
    assert.ok(door.geometry.attributes.strike.array.some((n) => n > 0.8))
    assert.ok(car.root.getObjectByName('Steering wheel').rotation.z < -0.5)
    assert.ok(car.root.getObjectByName('Left front wheel').rotation.x < -1)
    assert.ok(car.root.getObjectByName('Left front wheel').rotation.y < -0.1)
    assert.ok(car.root.getObjectByName('Left front wheel').rotation.z > 0.06)
    car.animate(1.2, 0, 0, false)
    assert.equal(sheet(car).geometry, sheet(peer).geometry)
    assert.equal(door.geometry, pristine)
  }
  assert.equal(plates.size, 8)
})

test('Switching drivers preserves the shape of dented side panels and glazing', () => {
  const d = { front: 0.73, rear: 0.45, left: 0.92, right: 0.62 }
  for (const x of [-0.81, 0.81])
    for (const y of [0.35, 0.63, 0.89, 1.08])
      for (const z of [-0.73, -0.22, 0.08]) {
        const before = new Vector3(),
          after = new Vector3()
        const scar = displace(before, x, y, z, d, 'traffic')
        assert.equal(displace(after, x, y, z, d, 'dacia'), scar)
        assert.deepEqual(after, before)
      }
})

test('Every passenger door and mirror stays within the reserved swing during entry', () => {
  for (let style = 0; style <= 8; style++) {
    const car = makeCar('dacia', style)
    const v = vehicles[style]
    const space = doorSpace({ style })
    for (const direction of [-1, 1]) {
      const door = direction < 0 ? 'driver door' : 'passenger door'
      const extent = new Box3()
      for (let step = 0; step <= 16; step++) {
        car.animate(1, 0, 0, false, zero, true, (step * direction) / 16)
        car.root.updateMatrixWorld(true)
        for (const shell of ['steel', 'glazing', 'transfers']) {
          const part = car.root.getObjectByName(door + ' / ' + shell)
          if (part) extent.expandByObject(part, true)
        }
      }
      const reach = direction < 0 ? -extent.min.x : extent.max.x
      assert.ok(reach <= space.x + space.w / 2, v.name + ' door overreaches sideways')
      assert.ok(extent.min.z >= space.z - space.d / 2, v.name + ' mirror overreaches in front')
      assert.ok(extent.max.z <= space.z + space.d / 2, v.name + ' door overreaches to the rear')
    }
  }
})

test('Street and driving variants respect the collision length and retain their identity', () => {
  const finishes = new Set(),
    rims = new Set()
  for (let style = 1; style <= 8; style++) {
    const car = makeCar('dacia', style),
      npc = makeCar('traffic', style - 1),
      v = vehicles[style]
    const front = car.root.getObjectByName('Left front wheel')
    rims.add(front.geometry)
    finishes.add(Array.from(profile(car, v).paint).join(','))
    for (const model of [car, npc]) {
      const box = new Box3()
      model.root.traverse((m) => {
        if (m.name.endsWith(' / steel') || m.name.endsWith(' / transfers') || m.name.endsWith(' / glazing'))
          box.expandByObject(m, true)
      })
      assert.ok(Math.abs(box.min.z + v.d / 2) < 0.066, v.name + ' front')
      assert.ok(Math.abs(box.max.z - v.d / 2) < 0.066, v.name + ' rear')
      const rest = sheet(model).geometry
      hit(model, { front: 0.99, left: 0.76, right: 0.36, rear: 0.9 })
      assert.notEqual(sheet(model).geometry, rest)
      const g = sheet(model).geometry
      assert.ok(g.attributes.strike.array.some((n) => n > 0.78))
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      hit(model)
      assert.equal(sheet(model).geometry, rest)
    }
  }
  assert.equal(finishes.size, 8)
  assert.equal(rims.size, 6)
})

test('Cabins mount on demand, follow road and engine speeds and restore the exterior without a rebuild', () => {
  const scale = [160, 160, 160, 180, 220, 160, 180, 140, 160]
  for (let style = 0; style <= 8; style++) {
    const car = makeCar('dacia', style),
      other = makeCar('dacia', style),
      npc = makeCar('traffic', Math.max(0, style - 1))
    const { helm, body } = car,
      lightWheel = helm.geometry
    const lens = body.getObjectByName('dacia / glazing'),
      silver = lens.material
    const eye = cabinEye(style),
      mirror = rearGlass(style)
    assert.ok(
      eye.y > helm.position.y + 0.214 && eye.z > helm.position.z && Math.abs(eye.x - helm.position.x) < 0.051
    )
    assert.ok(mirror.z < eye.z && mirror.y > eye.y && mirror.w > 3 * mirror.h)
    car.cockpit(false, 11, 0, 1.3, 1)
    npc.cockpit(true, 11, 0, 1.3, 1)
    assert.equal(body.getObjectByName('Cabin'), undefined)
    assert.equal(npc.body.getObjectByName('Cabin'), undefined)
    car.cockpit(true, 0, 0, 0, 0)
    const group = body.getObjectByName('Cabin'),
      detailed = helm.geometry
    const speed = group.getObjectByName('Speedometer'),
      rpm = group.getObjectByName('Tachometer')
    const low = speed.rotation.z,
      idle = rpm.rotation.z
    const blades = group.getObjectsByProperty('name', 'Wiper')
    assert.equal(blades.length, style === 2 ? 1 : 2)
    assert.notEqual(lens.material, silver)
    assert.notEqual(detailed, lightWheel)
    assert.equal(other.helm.geometry, lightWheel)
    assert.equal(other.body.getObjectByName('dacia / glazing').material, silver)
    assert.ok(group.visible && blades.every((b) => b.rotation.z === 0))
    const drops = group.getObjectByName('Windscreen droplets')
    assert.ok(group.getObjectByName('Dashboard') && drops)
    const phase = drops.geometry.attributes.timing
    let wiped = 0
    for (let i = 0; i < phase.count; i++) if (phase.getX(i) >= 0) wiped++
    assert.ok(
      wiped > phase.count * 0.23 && wiped < phase.count,
      'the sweep clears the glass only where the rubber passes'
    )
    const camera = new PerspectiveCamera(eye.fov, 16 / 9, 0.029, 550)
    camera.position.copy(eye)
    camera.rotation.x = -eye.pitch
    camera.updateMatrixWorld()
    const mirrorSpot = new Vector3().copy(mirror).project(camera)
    assert.ok(mirrorSpot.x > 0.2 && mirrorSpot.x < 0.86 && Math.abs(mirrorSpot.y) < 0.82)
    for (const hand of [speed, rpm]) {
      const pos = hand.getWorldPosition(new Vector3()).project(camera)
      assert.ok(Math.abs(pos.x) < 0.22 && pos.y > -0.6 && pos.y < -0.15)
    }
    car.cockpit(true, 10, 0, 0.52, 0.9)
    const reading = engineReading(style, 10, 0.9)
    const ratio = 1.44 * Math.PI
    assert.ok(Math.abs((low - speed.rotation.z) / ratio - 36 / scale[style]) < 0.00001)
    assert.ok(Math.abs((low - rpm.rotation.z) / ratio - reading.rpm / 7000) < 0.00001)
    assert.ok(rpm.rotation.z < idle && blades.every((b) => b.rotation.z > 1.3))
    car.cockpit(true, -10, 0, 1.04, 0.5)
    assert.ok(blades.every((b) => Math.abs(b.rotation.z) < 1e-8))
    assert.ok(Math.abs((low - speed.rotation.z) / ratio - 36 / scale[style]) < 0.00001)
    car.cockpit(false, 0, 0, 1.91, 0)
    assert.equal(car.helm, helm)
    assert.equal(helm.geometry, lightWheel)
    assert.equal(lens.material, silver)
    assert.ok(!group.visible)
    car.cockpit(true, 0, 0, 2.1, 0)
    assert.equal(body.getObjectByName('Cabin'), group)
    assert.equal(helm.geometry, detailed)
    let triangles = (detailed.index.count - lightWheel.index.count) / 3,
      draws = 0
    group.traverse((mesh) => {
      if (!mesh.isMesh) return
      draws++
      triangles += mesh.geometry.index.count / 3
      for (const attr of Object.values(mesh.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite), mesh.name)
    })
    assert.ok(draws <= 10 && triangles < 12000, vehicles[style].name + ' cabin budget')
  }
})

test('Glass and wing mirror damage survive driver-view changes and repairs', () => {
  for (const style of [0, 2, 4, 6, 7, 8]) {
    const car = makeCar('dacia', style),
      lens = car.body.getObjectByName('dacia / glazing')
    const steel = lens.geometry
    car.cockpit(true, 0, 0, 1.09, 0)
    const mirrors = car.body.getObjectByName('Wing mirrors')
    const clean = mirrors.geometry
    car.cockpit(false, 0, 0, 1.4, 0)
    hit(car, { front: 1, left: 1 })
    car.cockpit(true, 0, 0, 1.7, 0)
    assert.notEqual(mirrors.geometry, clean)
    assert.notEqual(lens.geometry, steel)
    assert.ok(lens.geometry.attributes.strike.array.some((n) => n > 0.69))
    const where = (g) => g.getAttribute('position')
    const a = where(clean),
      b = where(mirrors.geometry)
    assert.ok(Math.abs(a.getX(0) - b.getX(0)) > 0.001)
    assert.ok(Math.abs(a.getX(a.count - 1) - b.getX(b.count - 1)) < 0.001)
    hit(car)
    car.cockpit(true, 0, 0, 2.2, 0)
    assert.equal(mirrors.geometry, clean)
    assert.equal(lens.geometry, steel)
  }
  assert.ok(Math.abs(sweep(0.52) - 1) < 1e-10)
  assert.ok(Math.abs(sweep(0.26) - sweep(0.78)) < 1e-10)
  assert.ok(Math.abs(sweep(1.75)) < 1e-10)
  assert.ok(Math.abs(sweep(0.26) - sweep(2.66)) < 1e-10)
})
