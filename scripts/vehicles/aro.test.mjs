// node --experimental-transform-types --test scripts/vehicles/aro.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3 } from 'three'
import { engineReading } from '../../src/audio/engines.ts'
import { doorSpace, vehicles } from '../../src/fleet.ts'
import { makeCar } from '../../src/models/vehicles.ts'
import { clean } from '../../src/models/vehicles/damage.ts'
import { dialAngle } from '../../src/models/vehicles/instruments.ts'
import { fitment } from '../../src/render/fitment.ts'

const style = 15,
  spec = vehicles[style]
const traffic = () => makeCar('traffic', style - 1),
  drive = () => makeCar('dacia', style)
const part = (car, layer = 'steel') => car.root.getObjectByName(car.root.name + ' / ' + layer)
const bounds = (mesh) => new Box3().setFromObject(mesh, true)
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, a + ' vs ' + b)
function budget(car) {
  let meshes = 0,
    triangles = 0
  car.root.traverse((m) => {
    if (!m.isMesh) return
    const g = m.geometry
    meshes++
    triangles += g.index.count / 3
    assert.ok(g.index.array.every((k) => k < g.attributes.position.count))
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), m.name)
  })
  return { meshes, triangles }
}

test('ARO takeover keeps the rack, spare, livery, lamp positions and axles, clearing the driver seat', () => {
  assert.equal(spec.name, 'ARO 244')
  const npc = traffic(),
    car = drive(),
    road = budget(npc),
    hero = budget(car)
  assert.ok(road.meshes <= 4 && road.triangles < 17000)
  assert.ok(hero.meshes <= 15 && hero.triangles < 31000)
  for (const vehicle of [npc, car]) {
    const body = part(vehicle),
      box = bounds(body)
    near(box.max.y, spec.height, 0.02)
    near(box.min.z, -spec.d / 2, 0.006)
    near(box.max.z, spec.d / 2, 0.006)
    const p = body.geometry.attributes.position
    let seated = 0
    for (let i = 0; i < p.count; i++) {
      const height = p.getY(i) - spec.seatY
      if (
        Math.abs(p.getX(i) + spec.seatX) < 0.12 &&
        height > 1.125 &&
        height < 1.285 &&
        Math.abs(p.getZ(i) - spec.seatZ) < 0.083
      )
        seated++
    }
    assert.equal(seated > 0, vehicle === npc)
  }
  const transfers = part(car, 'transfers')
  assert.equal(transfers.material, part(npc, 'transfers').material)
  const uv = transfers.geometry.attributes.uv.array
  assert.deepEqual(uv, part(npc, 'transfers').geometry.attributes.uv.array.slice(0, uv.length))
  // Distorted markings use the same deformation field on both sides of the
  // handoff, even though the doors become independent at boarding time.
  const collision = { front: 0.7, rear: 0.2, left: 0.6, right: 0 }
  for (const model of [npc, car]) model.animate(0, 0, 0, false, collision)
  const bent = transfers.geometry.attributes.position.array
  assert.deepEqual(bent, part(npc, 'transfers').geometry.attributes.position.array.slice(0, bent.length))
  const left = car.body.getObjectByName('driver door / transfers').geometry.attributes.position.array
  assert.deepEqual(
    left,
    part(npc, 'transfers').geometry.attributes.position.array.slice(bent.length, bent.length + left.length)
  )
  car.animate(0, 0, 0, false)
  const { front, rear, tread, bulb, nose } = fitment[style]
  const hubs = car.root.children.filter((m) => m.isMesh && m.name.endsWith(' wheel'))
  assert.equal(hubs.length, 4)
  near(rear - front, spec.wheelbase)
  for (const wheel of hubs) {
    const pos = wheel.position
    near(Math.abs(pos.x), tread)
    near(pos.z, pos.z < 0 ? front : rear)
    near(bounds(wheel).min.y, 0, 0.006)
  }
  const headlamps = car.body.children.filter((o) => o.isSprite && o.position.z < 0)
  assert.equal(headlamps.length, 2)
  for (const lamp of headlamps) {
    near(Math.abs(lamp.position.x), bulb)
    near(lamp.position.z, -nose)
  }
  car.animate(1, 8, 0.7, true)
  assert.ok(car.helm.rotation.z < -0.4)
  for (const wheel of hubs) {
    assert.ok(wheel.rotation.x < -1)
    if (wheel.position.z < 0) assert.ok(wheel.rotation.y < -0.1)
    else near(wheel.rotation.y, 0)
  }
  car.animate(1.1, -8, 0, false)
  for (const wheel of hubs) near(wheel.rotation.x, 0)
})

test('ARO cab, mirrors, glazing and door transfers stay in the reserved sweep on both sides', () => {
  const car = drive(),
    r = doorSpace({ style })
  for (const s of [-1, 1]) {
    const open = s < 0 ? 'driver' : 'passenger',
      shut = s < 0 ? 'passenger' : 'driver'
    for (let step = 0; step <= 16; step++) {
      car.animate(step / 60, 0, 0, false, clean, false, (s * step) / 16)
      car.root.updateMatrixWorld(true)
      for (const layer of ['steel', 'glazing', 'transfers']) {
        const box = bounds(car.body.getObjectByName(open + ' door / ' + layer))
        const opposite = bounds(car.body.getObjectByName(shut + ' door / ' + layer))
        const reach = s < 0 ? -box.min.x : box.max.x
        assert.ok(reach <= r.x + r.w / 2)
        assert.ok(box.min.z >= r.z - r.d / 2 && box.max.z <= r.z + r.d / 2)
        assert.ok(Math.max(Math.abs(opposite.max.x), Math.abs(opposite.min.x)) < spec.w / 2 + 0.134)
        if (step === 16) assert.ok(reach > (layer === 'steel' ? 1.68 : 1.55))
      }
    }
  }
})

test('ARO front glass and rear spare take distinct hits without mutating peer assets', () => {
  for (const create of [drive, traffic]) {
    const car = create(),
      peer = create(),
      body = part(car),
      glass = part(car, 'glazing')
    const rest = part(peer).geometry
    assert.equal(rest, body.geometry)
    const saved = rest.attributes.position.array.slice()
    car.animate(0, 0, 0, false, { ...clean, front: 1 })
    assert.notEqual(body.geometry, rest)
    assert.ok(bounds(body).min.z > -spec.d / 2 + 0.13)
    near(bounds(body).max.z, spec.d / 2, 0.006)
    const { position, strike } = glass.geometry.attributes
    let windshield = 0
    for (let i = 0; i < position.count; i++) {
      if (position.getZ(i) < -0.48 && Math.abs(position.getX(i)) < 0.32) {
        assert.ok(strike.getX(i) > 0.9)
        windshield++
      }
    }
    assert.ok(windshield > 0)
    car.animate(1, 0, 0, false, { ...clean, rear: 1 })
    near(bounds(body).min.z, -spec.d / 2, 0.006)
    assert.ok(bounds(body).max.z < spec.d / 2 - 0.085, 'spare stays on the crushed carrier')
    const dent = body.geometry.attributes.position,
      v = dent.version
    car.animate(2, 0, 0, false, { ...clean, rear: 1 })
    assert.equal(dent.version, v)
    assert.deepEqual(rest.attributes.position.array, saved)
    car.animate(3, 0, 0, false)
    for (const layer of ['steel', 'glazing', 'transfers'])
      assert.equal(part(car, layer).geometry, part(peer, layer).geometry)
  }
})

test('ARO A-pillars, live instruments, synchronized wipers and wing mirrors follow cockpit state', () => {
  const npc = traffic(),
    car = drive(),
    wheel = car.helm.geometry
  const get = (name) => car.body.getObjectByName(name)
  const windows = [part(car, 'glazing'), get('driver door / glazing'), get('passenger door / glazing')]
  const tint = windows[0].material
  npc.cockpit(true, 0, 0, 0.2, 0)
  car.cockpit(false, 0, 0, 0.2, 0)
  assert.equal(npc.body.getObjectByName('Cabin'), undefined)
  assert.equal(get('Cabin'), undefined)
  car.cockpit(true, 0, 0, 0, 0)
  const group = get('Cabin'),
    blades = group.getObjectsByProperty('name', 'Wiper')
  const budgetCabin = budget(car)
  assert.ok(budgetCabin.meshes <= 27 && budgetCabin.triangles < 39000)
  assert.ok(group.visible && get('Dashboard') && get('Foaie de parcurs') && get('ARO crest').visible)
  assert.notEqual(car.helm.geometry, wheel)
  assert.ok(windows.every((m) => m.material.transparent && m.material !== tint))
  assert.equal(blades.length, 2)
  const mirrors = get('Wing mirrors'),
    before = mirrors.geometry
  const drops = get('Windscreen droplets')
  const timing = drops.geometry.attributes.timing
  let swept = 0
  for (let k = 0; k < timing.count; k++) if (timing.getX(k) >= 0) swept++
  assert.ok(swept > timing.count * 0.35 && swept < timing.count)
  for (const [t, v, arc] of [
    [0.26, 1, 0.6965],
    [0.52, 3, 1.393],
    [0.78, 1, 0.6965],
    [1.04, -3, 0],
    [2.12, -1, 0],
    [2.92, 0, 1.393],
  ]) {
    car.cockpit(true, v, 0.6, t, 0.7)
    near(get('Speedometer').rotation.z, dialAngle((Math.abs(v) * 3.6) / 160))
    near(get('Tachometer').rotation.z, dialAngle(engineReading(style, v, 0.7).rpm / 7000))
    near(drops.material.uniforms.clock.value, t % 2.4)
    for (const blade of blades) near(blade.rotation.z, arc)
  }
  assert.ok(get('Brad de protocol').rotation.z > 0.001)
  car.animate(3, 2, 0.8, true, { ...clean, left: 1 })
  car.cockpit(true, 2, 0.8, 3, 0.5)
  assert.ok(mirrors.geometry.attributes.position.getX(0) > before.attributes.position.getX(0) + 0.03)
  assert.ok(windows[1].geometry.attributes.strike.array.some((n) => n > 0.8))
  assert.ok(windows[2].geometry.attributes.strike.array.every((n) => n === 0))
  car.cockpit(false, 0, 0, 3.2, 0)
  assert.ok(!group.visible && !get('ARO crest').visible && windows.every((m) => m.material === tint))
  assert.equal(car.helm.geometry, wheel)
  car.animate(4, 0, 0, false)
  car.cockpit(true, 0, 0, 4, 0.02)
  assert.equal(mirrors.geometry, before)
  assert.equal(get('Cabin'), group)
})
