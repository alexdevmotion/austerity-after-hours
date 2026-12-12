// node --experimental-transform-types --test scripts/vehicles/trucks.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, PerspectiveCamera, Vector3 } from 'three'
import { engineReading } from '../../src/audio/engines.ts'
import { doorSpace, vehicles } from '../../src/fleet.ts'
import { makeCar } from '../../src/models/vehicles.ts'
import { clean } from '../../src/models/vehicles/damage.ts'
import { truckEye, truckMirror } from '../../src/models/vehicles/truck-cockpit.ts'
import { dialAngle } from '../../src/models/vehicles/truck-instruments.ts'

const body = (car, layer = 'steel') => car.root.getObjectByName(car.root.name + ' / ' + layer)
const bounds = (mesh) => new Box3().setFromObject(mesh, true)
function checkGeometry(car) {
  let draws = 0,
    triangles = 0
  car.root.traverse((m) => {
    if (!m.isMesh) return
    draws++
    const g = m.geometry
    triangles += g.index.count / 3
    assert.ok(g.index.array.every((k) => k < g.attributes.position.count))
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), m.name)
  })
  return { draws, triangles }
}

for (const style of [9, 10]) {
  const spec = vehicles[style],
    name = spec.name
  const road = () => makeCar('traffic', style - 1),
    detailed = () => makeCar('dacia', style)
  test(name + ' retains its load, driver opening and wheelbase on takeover', () => {
    const npc = road(),
      car = detailed()
    assert.equal(npc.root.name, name)
    assert.equal(car.root.name, name)
    const budget = checkGeometry(npc)
    assert.equal(budget.draws, 4)
    assert.ok(budget.triangles < 17000)
    assert.ok(checkGeometry(car).triangles < 32000)
    for (const [model, driver] of [
      [npc, true],
      [car, false],
    ]) {
      const ext = bounds(body(model))
      assert.ok(Math.abs(ext.max.y - spec.height) < 0.025)
      assert.ok(Math.abs(ext.min.z + spec.d * 0.5) < 0.013 && Math.abs(ext.max.z - spec.d * 0.5) < 0.04)
      const attr = body(model).geometry.attributes.position
      let inside = 0
      for (let i = 0; i < attr.count; i++) {
        if (
          Math.abs(attr.getX(i) + spec.seatX) < 0.144 &&
          Math.abs(attr.getZ(i) - spec.seatZ + 0.067) < 0.145 &&
          Math.abs(attr.getY(i) - spec.seatY - 1.157) < 0.095
        )
          inside++
      }
      assert.equal(inside > 0, driver, 'the NPC must vacate the driver position')
    }
    const rims = car.root.children.filter((x) => x.isMesh && x.name.endsWith(' wheel'))
    assert.equal(rims.length, style === 9 ? 6 : 4)
    for (const s of [-1, 1]) {
      const axles = rims.filter((m) => Math.sign(m.position.x) === s)
      const front = axles.find((m) => m.position.z < 0)
      const rear = axles.filter((m) => m.position.z > 0)
      const center = rear.reduce((z, m) => z + m.position.z, 0) / rear.length
      assert.ok(Math.abs(center - front.position.z - spec.wheelbase) < 1e-5)
    }
    car.animate(1, 8, 0.7, true)
    for (const m of rims) {
      assert.ok(m.rotation.x < -0.8, 'forward propulsion')
      if (m.position.z < 0) assert.ok(m.rotation.y < -0.1, 'only front wheels steer')
      else assert.equal(m.rotation.y, 0)
    }
    assert.ok(car.root.getObjectByName('Steering wheel').rotation.z < -0.4)
    car.animate(1.1, -8, 0, false)
    for (const m of rims) assert.ok(Math.abs(m.rotation.x) < 1e-5, 'reverse propulsion')
  })

  test(name + ' keeps door shell, seals, mirror and labels inside the reserved swing', () => {
    const car = detailed(),
      r = doorSpace({ style })
    for (const s of [-1, 1]) {
      const opening = s < 0 ? 'driver door' : 'passenger door'
      const closed = s < 0 ? 'passenger door' : 'driver door'
      for (const phase of [0, 0.25, 0.5, 0.75, 1]) {
        car.animate(phase, 0, 0, false, clean, false, s * phase)
        car.root.updateMatrixWorld(true)
        for (const layer of ['steel', 'glazing', 'transfers']) {
          const open = bounds(car.root.getObjectByName(opening + ' / ' + layer))
          const shut = bounds(car.root.getObjectByName(closed + ' / ' + layer))
          const reach = s < 0 ? -open.min.x : open.max.x
          assert.ok(reach < r.x + r.w * 0.5)
          assert.ok(open.min.z >= r.z - r.d * 0.5 && open.max.z <= r.z + r.d * 0.5)
          assert.ok(Math.max(Math.abs(shut.min.x), Math.abs(shut.max.x)) < spec.w * 0.5 + 0.2)
          if (phase === 1) assert.ok(reach > spec.w * 0.5 + 0.68)
        }
      }
    }
  })

  test(name + ' builds only the active driver cockpit and restores the exterior after a hit', () => {
    const npc = road(),
      car = detailed()
    npc.cockpit(true, 0, 0, 0.4, 0)
    car.cockpit(false, 0, 0, 0.4, 0)
    assert.equal(npc.helm, null)
    assert.equal(npc.root.getObjectByName('Cabin'), undefined)
    assert.equal(car.root.getObjectByName('Cabin'), undefined)
    const outer = checkGeometry(car),
      wheel = car.helm.geometry
    const panes = [
      body(car, 'glazing'),
      ...['driver', 'passenger'].map((s) => car.root.getObjectByName(s + ' door / glazing')),
    ]
    const tint = panes[0].material
    car.cockpit(true, 0, 0, 0, 0)
    const cabin = car.body.getObjectByName('Cabin'),
      inner = checkGeometry(car)
    assert.ok(cabin.visible && car.helm.getObjectByName('Horn badge').visible)
    assert.ok(inner.draws - outer.draws <= 10 && inner.triangles - outer.triangles < 12000)
    assert.notEqual(wheel, car.helm.geometry)
    assert.ok(panes.every((p) => p.material !== tint && p.material.transparent))
    const material = panes[0].material
    car.animate(1, 9, 0.6, false, { ...clean, front: 0.87, left: 0.46 }, true)
    assert.equal(panes[0].material, material)
    assert.ok(panes[0].geometry.attributes.strike.array.some((n) => n > 0.8))
    car.cockpit(false, 9, 0.6, 1, 1)
    assert.equal(car.helm.geometry, wheel)
    assert.equal(cabin.visible, false)
    assert.equal(car.helm.getObjectByName('Horn badge').visible, false)
    assert.ok(panes.every((p) => p.material === tint))
    car.cockpit(true, 9, 0.6, 1, 1)
    assert.equal(cabin, car.body.getObjectByName('Cabin'))
    assert.equal(panes[0].material, material)
  })

  test(name + ' keeps both meters and the mirror in view and drives the needles and rain film', () => {
    const car = detailed()
    car.cockpit(true, 0, 0, 0, 0)
    const get = (name) => car.body.getObjectByName(name)
    const speed = get('Speedometer'),
      rpm = get('Tachometer'),
      drops = get('Windscreen droplets')
    const eye = truckEye(style),
      camera = new PerspectiveCamera(eye.fov, 16 / 9, 0.029, 550)
    camera.position.copy(eye)
    camera.rotation.x = -eye.pitch
    camera.updateMatrixWorld()
    const mirror = new Vector3().copy(truckMirror(style)).project(camera)
    assert.ok(mirror.x > -0.92 && mirror.x < -0.5 && Math.abs(mirror.y) < 0.6 && mirror.z < 1)
    for (const dial of [speed, rpm]) {
      const pos = dial.getWorldPosition(new Vector3()).project(camera)
      assert.ok(Math.abs(pos.x) < 0.22 && pos.y > -0.75 && pos.y < -0.31 && pos.z < 1)
    }
    assert.equal(speed.rotation.z, -dialAngle(0))
    assert.equal(rpm.rotation.z, -dialAngle(engineReading(style, 0, 0).rpm / 2000))
    for (const [t, v, arc] of [
      [0.26, 1, -0.684],
      [0.52, 3, -1.368],
      [0.78, 1, -0.684],
      [1.04, -3, 0],
      [2.12, -1, 0],
      [2.92, 0, -1.368],
    ]) {
      car.cockpit(true, v, 0, t, 0.7)
      assert.equal(speed.rotation.z, -dialAngle((Math.abs(v) * 3.6) / 120))
      assert.equal(rpm.rotation.z, -dialAngle(engineReading(style, v, 0.7).rpm / 2000))
      assert.equal(drops.material.uniforms.clock.value, t % 2.4)
      for (const blade of ['Driver wiper', 'Passenger wiper'])
        assert.ok(Math.abs(get(blade).rotation.z - arc) < 1e-8)
    }
    const phase = drops.geometry.attributes.timing
    let wiped = 0
    for (let i = 0; i < phase.count; i++) if (phase.getX(i) >= 0) wiped++
    assert.ok(wiped > phase.count * 0.23 && wiped < phase.count, 'blades clear their swept area only')
  })

  test(name + ' damages its cab, glazing and cargo independently and restores shared geometry', () => {
    for (const spawn of [road, detailed]) {
      const car = spawn(),
        peer = spawn(),
        rest = body(peer).geometry
      assert.equal(body(car).geometry, rest)
      const p = rest.getAttribute('position'),
        finish = rest.getAttribute('finish')
      const untouched = p.array.slice()
      for (const zone of ['front', 'rear', 'left', 'right']) {
        const d = { ...clean, [zone]: 1 }
        car.animate(1, 0, 0, false, d)
        const bent = body(car).geometry
        assert.notEqual(bent, rest)
        const q = bent.getAttribute('position')
        const side = zone === 'front' || zone === 'left' ? -1 : 1,
          axis = zone === 'front' || zone === 'rear' ? 2 : 0
        let travel = 0
        for (let i = 0; i < p.count; i++) {
          const a = p.array[i * 3 + axis],
            b = q.array[i * 3 + axis]
          if (finish.getX(i) < -1.5 || side * a < 0) assert.equal(a, b, 'undamaged vertices')
          else travel = Math.max(travel, side * (a - b))
        }
        assert.ok(travel > 0.1, zone)
        if (zone === 'front')
          assert.ok(body(car, 'glazing').geometry.attributes.strike.array.some((n) => n > 0.85))
        const v = q.version
        car.animate(2, 0, 0, false, d)
        assert.equal(q.version, v)
        assert.deepEqual(rest.attributes.position.array, untouched)
      }
      checkGeometry(car)
      car.animate(3, 0, 0, false)
      assert.equal(body(car).geometry, rest)
      assert.equal(body(car, 'transfers').geometry, body(peer, 'transfers').geometry)
    }
  })
}
