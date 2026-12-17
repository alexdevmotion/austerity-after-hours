import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MeshLambertMaterial, PerspectiveCamera, Scene, Triangle } from 'three'
import { Batch } from '../src/city/batch.ts'
import { pecoStation } from '../src/city/peco/index.ts'
import { peco, pecoLane, pecoStyles } from '../src/peco-site.ts'
import { carAt } from '../src/life/sunday.ts'
import { footpath } from '../src/life/footpath.ts'
import { vehicles } from '../src/fleet.ts'
import { Physics } from '../src/physics.ts'
import { distance } from '../src/world.ts'
import { roadEdge, serviceRoad } from '../src/outer.ts'

function site() {
  const scene = new Scene(),
    overhangs = []
  const station = pecoStation(scene, new MeshLambertMaterial(), new Batch(), overhangs)
  return { scene, overhangs, ...station }
}

test('The PECO slip runs continuously from Centura into the near northbound lane', () => {
  assert.deepEqual(peco.start, pecoLane(-18))
  assert.deepEqual(peco.pump, pecoLane(0))
  assert.deepEqual(peco.exit, pecoLane(12))
  let p = pecoLane(-42)
  assert.ok(roadEdge(p.x, p.z) < -6)
  for (let i = -419; i <= 1320; i++) {
    const next = pecoLane(i / 10)
    assert.ok(Math.abs(distance(p, next) - 0.1) < 0.00001)
    assert.ok(next.yaw <= p.yaw && p.yaw - next.yaw < 0.018)
    if (i <= 220) assert.equal(next.yaw, Math.PI / 2)
    if (i >= 310) {
      assert.equal(next.yaw, 0)
      assert.equal(next.x, -serviceRoad + 2.36)
      assert.ok(roadEdge(next.x, next.z) < -2)
    }
    p = next
  }
})

test('All vehicles clear the pumps and parking bay with both PECO staff at work', () => {
  const { solids, overhangs } = site(),
    space = new Physics(solids)
  const staff = [peco.cashier, peco.attendant].map((p) => {
    const a = space.actor('friend')
    assert.ok(space.canSpawn(a, p))
    a.reset(p)
    return a
  })
  for (let i = 0; i < 60; i++) space.step(1 / 60)
  assert.ok(distance(staff[0], peco.cashier) < 0.001)
  assert.ok(distance(staff[1], peco.attendant) < 0.001)
  assert.ok(space.fitsPerson(peco.window, 0))
  const canopy = overhangs.find(
    (b) => b.min.x < peco.pump.x && b.max.x > peco.pump.x && b.min.z < peco.pump.z && b.max.z > peco.pump.z
  )
  assert.ok(canopy.min.y > Math.max(...vehicles.map((v) => v.height)))
  for (const [style, v] of vehicles.entries()) {
    const car = space.actor('car', peco.start, 0, style)
    assert.ok(space.canSpawn(car, peco.parking), v.name)
    for (let i = -120; i <= 195; i++) assert.ok(space.canSpawn(car, pecoLane(i / 5)), v.name + ' at ' + i / 5)
    car.active = false
  }
  const cars = [...pecoStyles, 0].map((style, i) => space.actor('car', pecoLane(-6 * i), 0, style))
  const approaches = [peco.parking, { x: -674, z: 361.9 }, { x: -644, z: 360 }, { x: -693, z: 360 }]
  for (const p of approaches)
    assert.ok(footpath(space, p, peco.window), 'No window access from ' + JSON.stringify(p))
  for (let frame = 0; frame <= 1100; frame++) {
    for (const [i, car] of cars.entries()) {
      const pose = pecoLane(carAt(i, frame / 60))
      assert.ok(space.canSpawn(car, pose), 'Blocked car ' + i + ' at frame ' + frame)
      car.place(pose)
    }
  }
})

test('The pump rolls through bani and centilitres, with no idle uploads', () => {
  const { scene, litres } = site()
  const uv = scene.getObjectByName('PECO / firmă luminoasă').geometry.getAttribute('uv')
  const baseline = uv.array.slice()
  // Find the ten moving quads independently of the order of the other signs.
  litres(9.876)
  const shifts = []
  for (let i = 0; i < uv.count; i += 4) if (uv.array[i * 2 + 1] !== baseline[i * 2 + 1]) shifts.push(i)
  // 88.884 lei and 9.876 L, excluding the three leading zeros.
  assert.equal(shifts.length, 7)
  const offset = shifts[0] - 4
  const cells = () => {
    const row = []
    for (let i = offset; i < offset + 40; i += 4)
      row.push(((baseline[i * 2 + 1] / 65535 - uv.getY(i)) * 1024) / 27)
    return row
  }
  for (const amount of [0, 0.5, 6.99, 7, 9.97, 10, 0]) {
    litres(amount)
    const price = String(Math.round(amount * 900)).padStart(5, '0')
    const litresShown = String(Math.round(amount * 100)).padStart(5, '0')
    assert.equal(cells().map(Math.round).join(''), price + litresShown)
    const version = uv.version
    litres(amount)
    assert.equal(uv.version, version)
  }
  litres(6.909)
  const [, , units, tenths, hundredths] = cells().slice(5)
  assert.ok(Math.abs(units - 6) < 0.002 && Math.abs(tenths - 9) < 0.002 && Math.abs(hundredths - 0.9) < 0.002)
  litres(0)
  assert.deepEqual(uv.array, baseline)
})

test('The station uses bounded, non-degenerate geometry with cheap distant and hidden states', () => {
  const { scene, update } = site()
  const camera = new PerspectiveCamera()
  const visible = () => scene.children.filter((m) => m.visible)
  camera.position.set(peco.pump.x, 1.66, peco.pump.z)
  update(camera, true, 0.8)
  const t = new Triangle()
  let triangles = 0
  for (const mesh of visible()) {
    const vertices = mesh.geometry.getAttribute('position'),
      index = mesh.geometry.index.array
    assert.ok(vertices.array.every(Number.isFinite), mesh.name)
    for (let i = 0; i < index.length; i += 3) {
      t.a.fromBufferAttribute(vertices, index[i])
      t.b.fromBufferAttribute(vertices, index[i + 1])
      t.c.fromBufferAttribute(vertices, index[i + 2])
      assert.ok(t.getArea() > 1e-10, mesh.name + ' triangle ' + i / 3)
    }
    triangles += index.length / 3
  }
  assert.ok(visible().length <= 5 && triangles < 15500)
  update(camera, false, 0)
  assert.equal(visible().length, 0)
  camera.position.x += 210
  update(camera, true, 0.8)
  assert.equal(visible().length, 2)
  camera.position.set(0, 1.6, 0)
  update(camera, true, 0.8)
  assert.equal(visible().length, 0)
})
