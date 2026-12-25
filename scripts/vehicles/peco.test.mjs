import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group, PerspectiveCamera, Scene, ShaderLib } from 'three'
import { bodyOf, roadSlot, vehicles, vanStyle } from '../../src/fleet.ts'
import { carAt, parity } from '../../src/life/sunday.ts'
import { makeCar, makeCruiser, makePatrolVan, makePrizeCar, makeQueueCar } from '../../src/models/vehicles.ts'
import { Markings } from '../../src/models/vehicles/markings.ts'
import { profile } from '../../src/models/vehicles/profiles.ts'
import { peco, pecoLane, pecoStyles } from '../../src/peco-site.ts'
import { registration, waitingPlates } from '../../src/plates.ts'
import { pecoCars } from '../../src/render/life/peco-cars.ts'

const near = (a, b, epsilon = 1e-5) => assert.ok(Math.abs(a - b) < epsilon, a + ' vs ' + b)
const labels = (root) => root.getObjectByName('traffic / transfers')
const steel = (root) => root.getObjectByName('traffic / steel')
const name = (i) => 'PECO / ' + vehicles[pecoStyles[i]].name
const queue = (t) => pecoStyles.map((_, i) => carAt(i, t))
const uniform = (object) => {
  const shader = { ...ShaderLib.lambert, uniforms: {} }
  object.material.onBeforeCompile(shader)
  return shader.uniforms
}
function plates(mesh, expected) {
  const sheet = new Markings()
  sheet.flat(expected, [0, 0, 0], 0.52, 0.118)
  const cell = sheet.build().attributes.uv
  const { uv, position } = mesh.geometry.attributes
  const ends = new Set()
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    if (
      u < cell.getX(0) - 0.00001 ||
      u > cell.getX(cell.count - 1) + 0.00001 ||
      v < cell.getY(0) - 0.00001 ||
      v > cell.getY(cell.count - 1) + 0.00001
    )
      continue
    ends.add(Math.sign(position.getZ(i)))
  }
  assert.ok(ends.has(1) && ends.has(-1), 'Both plates read ' + expected)
}

test('PECO reads the painted registration, including the three variants of style 8', () => {
  const values = vehicles.map((_, i) => registration(i))
  assert.equal(new Set(values).size, vehicles.length)
  assert.ok(values.every((plate) => /\d/.test(plate)))
  assert.equal(registration(-1), '')
  assert.equal(registration(0), 'B 130 APA')
  assert.equal(parity(registration(0)), 0)
  assert.equal(registration(6), 'B 01 INA')
  assert.equal(parity(registration(6)), 1)
  assert.equal(registration(8, false), 'B 64 NBR')
  assert.equal(registration(8, 'prize'), '1-B-2436')
  assert.equal(registration(8, 'cruiser'), '4-B-4712')
  assert.equal(registration(vanStyle), registration(0, 'van'))
  assert.equal(registration(15), 'IF 44 LEM')
  assert.deepEqual(values.slice(9, 11), ['B 82 CTB', 'B 71 PAN'])
  for (const [model, style, special] of [
    [makeCar('dacia', 8), 8],
    [makeCar('dacia', 6), 6],
    [makeCruiser(true), 8, 'cruiser'],
    [makePrizeCar(), 8, 'prize'],
    [makePatrolVan(), vanStyle, 'van'],
  ])
    plates(model.root.getObjectByName(model.root.name + ' / transfers'), registration(style, special))
})

test('Queue shells share untouched street vertices, tyres and glass, removing just the driver and block seats', () => {
  for (const style of pecoStyles) {
    const road = makeCar('traffic', roadSlot(style)),
      shell = steel(road.root).geometry
    const saved = shell.index.array.slice()
    const car = makeQueueCar(style),
      compact = steel(car.root).geometry
    const { start, count } = shell.userData.commuter
    assert.ok(count > 0 && start % 3 === 0 && count % 3 === 0)
    assert.equal(compact.index.count + count, saved.length)
    for (const key of ['position', 'normal', 'color', 'finish'])
      assert.ok(compact.attributes[key] === shell.attributes[key])
    const idx = compact.index.array
    assert.ok(idx.every((n, i) => n === saved[i < start ? i : i + count]))
    assert.ok(shell.index.array.every((n, i) => n === saved[i]))
    assert.ok(shell.attributes.finish.array.some((n) => n < -1.5))
    assert.ok(car.body.getObjectByName('Seats') && car.helm)
    assert.ok(!road.body.getObjectByName('Seats') && !road.helm)
    assert.ok(
      car.body.getObjectByName('traffic / glazing').geometry ===
        road.body.getObjectByName('traffic / glazing').geometry
    )
    assert.ok(compact.index.count / 3 < 14000)
  }
})

test('A queue is lazy and culled, and each arriving car keeps its plate, driver and brake state', () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera()
  const actors = []
  function cast(role, seed) {
    const root = new Group(),
      head = new Group()
    head.name = 'Head'
    root.add(head)
    const driver = {
      root,
      seed,
      animate(...args) {
        this.pose = args[5]
      },
    }
    actors.push(driver)
    return driver
  }
  const update = pecoCars(scene, cast)
  update(0, camera, queue(0))
  assert.equal(scene.children.length, 0)
  assert.equal(actors.length, 0)
  camera.position.set(peco.pump.x, 2, peco.pump.z - 54)
  update(0.01, camera, queue(0.01))
  assert.equal(scene.children.length, 3)
  assert.equal(actors.length, 0)
  for (const [i, style] of pecoStyles.entries()) {
    const car = scene.getObjectByName(name(i))
    plates(labels(car), waitingPlates[i])
    plates(labels(makeCar('traffic', roadSlot(style)).root), registration(style))
    assert.ok(car.children.length <= 2 && !car.getObjectByName('Șofer'))
  }
  camera.position.set(peco.pump.x + 6, 1.66, peco.pump.z + 4.1)
  for (let i = 1; i <= 3; i++) {
    update(i / 30, camera, queue(i / 30))
    assert.equal(actors.length, i)
    if (i === 1) assert.ok(actors[0].root === scene.getObjectByName(name(1)).getObjectByName('Șofer'))
  }
  for (const [i, style] of pecoStyles.entries()) {
    const root = scene.getObjectByName(name(i)),
      driver = root.getObjectByName('Șofer')
    const actor = actors.find((a) => a.root === driver)
    assert.ok(actor)
    assert.deepEqual(actor.pose, { seat: 1, vehicle: style })
    near(driver.position.x, -vehicles[style].seatX)
    near(driver.position.y, vehicles[style].seatY)
    plates(labels(root), waitingPlates[i])
    assert.equal(root.getObjectByName('Abur').visible, i > 0)
    assert.equal(uniform(steel(root)).stopLight.value, i > 0 ? 1 : 0)
  }
  const second = scene.getObjectByName(name(1)),
    light = uniform(steel(second))
  const idle = second.children[0].position.y
  let decelerating = false
  for (let frame = 4; frame <= 168; frame++) {
    const t = frame / 30
    update(t, camera, queue(t))
    if (frame === 5) assert.notEqual(idle, second.children[0].position.y)
    if (frame === 102) assert.equal(light.stopLight.value, 0)
    if (frame === 133) decelerating = !!light.stopLight.value
  }
  assert.ok(decelerating)
  near(light.axle.value.x, -6 / profile(bodyOf(pecoStyles[1])).radius)
  assert.equal(light.stopLight.value, 0)
  update(5.62, camera, [Infinity, 0, -6])
  assert.equal(scene.children.length, 2)
  assert.ok(scene.getObjectByName(name(1)) === second)
  near(second.position.x, peco.pump.x)
  update(5.65, camera, [])
  assert.equal(scene.children.length, 0)
  camera.position.set(0, 0, 0)
  update(6, camera, [0, -6, -12])
  assert.equal(scene.children.length, 0)
  assert.equal(actors.length, 3)
})

test('Batched wheels roll out of the forecourt, steer right through the tangent and straighten on the service road', () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera(),
    update = pecoCars(scene)
  let axle
  for (let frame = 0; frame <= 244; frame++) {
    const t = frame / 30,
      m = carAt(0, t),
      p = pecoLane(m)
    camera.position.set(p.x, 1.45, p.z + 6)
    update(t, camera, [m])
    const car = scene.getObjectByName(name(0))
    near(car.position.x, p.x)
    near(car.position.z, p.z)
    near(car.rotation.y, p.yaw)
    axle ??= uniform(steel(car)).axle.value
    near(axle.x, -m / profile(bodyOf(pecoStyles[0])).radius)
    if (m > 24 && m < 29) assert.ok(axle.y < -0.3 && axle.y > -0.44)
    if (m > 35) near(axle.y, 0)
  }
})

test('Skipping a bay settles the suspension and preserves tyre phase through both detail transitions', () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera(),
    update = pecoCars(scene, () => ({ root: new Group(), animate() {} }))
  const watch = (t, age, z) => {
    camera.position.set(peco.pump.x, 1.65, peco.pump.z + z)
    update(t, camera, queue(age))
    for (const [i, style] of pecoStyles.entries()) {
      const car = scene.getObjectByName(name(i))
      const { axle, ignition, stopLight } = uniform(steel(car))
      near(axle.value.x, -(carAt(i, age) + i * 6) / profile(bodyOf(style)).radius)
      if (i === 1 && age >= 5) {
        near(ignition.value, 0.13)
        near(stopLight.value, 0)
        near(car.children[0].rotation.x, 0)
        assert.equal(!!car.getObjectByName('Șofer'), z < 22)
      }
    }
  }
  for (let frame = 0; frame < 4; frame++) watch(frame / 30, frame / 30, 8)
  watch(0.13, 5, 8)
  watch(0.16, 5.03, 32)
  watch(0.19, 5.06, 8)
  watch(0.19, 5.06, 8)
})
