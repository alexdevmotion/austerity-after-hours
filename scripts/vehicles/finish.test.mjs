import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, ShaderLib, Texture, Vector3 } from 'three'
import { bodyOf, civilians, vanStyle } from '../../src/fleet.ts'
import { Physics } from '../../src/physics.ts'
import { makeCar, makeCruiser, makePatrolVan } from '../../src/models/vehicles.ts'
import { StreetProfile, updateVehicleLight, vehicleLight } from '../../src/models/vehicles/surroundings.ts'
import { waterBeads } from '../../src/models/vehicles/beading.ts'
import { windscreen } from '../../src/models/vehicles/blades.ts'
import { profile } from '../../src/models/vehicles/profiles.ts'
import { sweep } from '../../src/models/vehicles/rain.ts'
import { wiperThreshold } from '../../src/life/weather.ts'

const near = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b)
const sample = (profile, row, column) => {
  const offset = (512 * row + column) * 4
  return Array.from(profile.data.slice(offset, offset + 4))
}
const origin = { x: 0, z: 0 }
const modelFor = (style) => (style === vanStyle ? makePatrolVan() : makeCar('dacia', style))
const steel = (car) => car.body.getObjectByName(car.root.name + ' / steel')

function uniforms(material) {
  const { vertexShader, fragmentShader } = ShaderLib.lambert
  const shader = { uniforms: {}, vertexShader, fragmentShader }
  material.onBeforeCompile(shader)
  return shader.uniforms
}

test('A nearby facade, taller roof and real street tree occupy the same reflection ray independently', () => {
  const space = new Physics([
    { x: 0, z: -11, w: 12, d: 4, height: 6 },
    { x: 0, z: -38, w: 26, d: 12, height: 44, kind: 'glass' },
    { x: 0, z: 13, w: 24, d: 4, height: 12 },
    { x: 0, z: -3, w: 10, d: 2, height: 54, floor: 1 },
  ])
  const tree = space.wall({ x: 0, z: -5, w: 0.3, d: 0.3, height: 5.3, prop: { id: 'canopy', kind: 'tree' } })
  const profile = new StreetProfile()
  profile.update(space, origin, 0)
  assert.equal(profile.data.byteLength, 24 * 1024)
  assert.equal(sample(profile, 0, 256)[2], 9)
  assert.equal(sample(profile, 0, 256)[3], 6)
  assert.equal(sample(profile, 1, 256)[3], -44)
  const foreground = sample(profile, 2, 256)
  near(foreground[2], 5.3)
  assert.equal(foreground[3], 1)
  for (const seam of [0, 511]) assert.equal(sample(profile, 0, seam)[2], 11)
  const version = profile.texture.version
  profile.update(space, origin, 0.3)
  assert.equal(profile.texture.version, version)
  tree.active = false
  profile.update(space, origin, 0.9)
  assert.equal(sample(profile, 2, 256)[3], 0)
  assert.equal(profile.texture.version, version + 1)
  profile.update(new Physics(), origin, 0)
  assert.equal(profile.data.some(Boolean), false)
})

test('Angled buildings keep their planes in world coordinates as the probe travels', () => {
  const space = new Physics([{ x: 268, z: -302, w: 7, d: 2, yaw: Math.PI / 4, height: 17 }])
  const profile = new StreetProfile()
  const step = (x, t) => {
    profile.update(space, { x, z: -302 }, t)
    const plane = sample(profile, 0, 384)
    near(Math.hypot(plane[0], plane[1]), 1)
    near(Math.abs(plane[0]), Math.SQRT1_2)
    assert.equal(plane[3], 17)
    return plane
  }
  const a = step(253, 0)
  const b = step(255, 0.08)
  assert.deepEqual(a, b)
  near((a[2] + a[1] * 302) / a[0], 268 - Math.SQRT2, 0.0001)
})

test('Paint and glass share the cloud map, street profile and one wrapping water tile', () => {
  const car = makeCar('dacia', 20)
  const paint = uniforms(steel(car).material)
  const glass = uniforms(car.body.getObjectByName('dacia / glazing').material)
  const cloud = new Texture()
  const sun = { solarDir: { value: new Vector3(0, 0.6, -0.8) }, midday: { value: 0.2 } }
  updateVehicleLight(new Physics(), origin, cloud, 73.1, 0.7, 0.24, 0, 20, 1, sun)
  assert.equal(paint.cloudFront.value, cloud)
  assert.equal(paint.cloudFront, glass.cloudFront)
  assert.equal(paint.streetProfile, glass.streetProfile)
  assert.equal(paint.beads.value, waterBeads())
  assert.equal(paint.beads.value, glass.beads.value)
  assert.equal(paint.beads.value.image.data.byteLength, 256 * 256 * 4)
  assert.deepEqual(glass.weather.value.toArray(), [73.1, 0.7, 0.24, 0])
  assert.deepEqual(glass.daylight.value.toArray(), [0, 0.6, -0.8, 0.2])
  assert.deepEqual(glass.screenAxis.value.toArray(), windscreen(20).axis.toArray())
})

test('Compact dashboards sit behind the windscreen and clear the bonnet', () => {
  for (const style of [2, 7, 11, 12, 21, 22, 25]) {
    const p = profile(style)
    const { position, finish } = steel(modelFor(style)).geometry.attributes
    let front = Infinity
    for (let i = 0; i < position.count; i++) {
      // Isolate the parked cabin fittings without the mirrors and wipers.
      if (finish.getX(i) < -0.95 || finish.getX(i) > -0.49) continue
      if (Math.abs(position.getX(i)) > 0.7 || position.getY(i) > p.belt(p.frontGlass) + 0.13) continue
      front = Math.min(front, position.getZ(i))
    }
    assert.ok(front > p.frontGlass + 0.06 && front < p.header, p.size.name + ' dashboard at ' + front)
  }
})

test('Alloy spoke filtering follows angular speed and leaves parked wheels and bodywork sharp', () => {
  const amounts = []
  for (const style of [16, 17, 18, 19, 20, 21]) {
    const car = modelFor(style)
    const rim = car.root.getObjectByName('Left front wheel')
    assert.ok(rim.geometry.attributes.finish.array.some((coat) => coat > 7.5))
    assert.ok(!steel(car).geometry.attributes.finish.array.some((coat) => coat > 7.5))
    const rotor = uniforms(rim.material).rotor.value
    car.animate(0, 0, 0, false)
    assert.equal(rotor.w, 0)
    car.animate(0.1, 8, 0, false)
    const cruising = rotor.w
    assert.ok(cruising > 0 && cruising < 0.5)
    amounts.push(cruising)
    car.animate(0.2, -8, 0, false)
    near(cruising, rotor.w)
    car.animate(0.3, 42, 0, false)
    assert.ok(rotor.w > 0.8 && rotor.w <= 1)
    car.animate(0.4, 0, 0, true)
    assert.equal(rotor.w, 0)
  }
  assert.ok(amounts[4] > amounts[5], 'basket spokes pass more frequently than the five broad 930 petals')
})

test('The exterior and cockpit sweep the same arc across every registration and park in dry weather', () => {
  const space = new Physics()
  const cloud = new Texture()
  const wet = (style, amount) => updateVehicleLight(space, origin, cloud, 0.52, 0, 0, 0, style, amount)
  try {
    assert.equal(sweep(0.52, wiperThreshold - 0.001), 0)
    near(sweep(0.52, wiperThreshold), 1)
    for (const style of [...civilians, vanStyle]) {
      const car = modelFor(style)
      const frame = windscreen(style)
      assert.ok(frame && frame.axis.z > 0.42 && frame.axis.z < frame.bow.z - 0.034, 'reach of style ' + style)
      const finish = steel(car).geometry.attributes.finish.array
      const single = [2, 11].includes(bodyOf(style))
      assert.ok(finish.includes(-1))
      assert.equal(finish.includes(-1.25), !single)
      const u = uniforms(steel(car).material)
      wet(style, 0.66)
      car.animate(0.52, 8, 0.2, false, undefined, true)
      car.cockpit(true, 8, 0.2, 0.52, 0.4)
      const blade = car.body.getObjectByName('Wiper') ?? car.body.getObjectByName('Driver wiper')
      assert.ok(blade, 'cabin blade of style ' + style)
      near(Math.atan2(u.bladeRotation.value.w, u.bladeRotation.value.z), blade.rotation.z)
      const drops = car.body.getObjectByName('Windscreen droplets')
      assert.ok(drops.visible)
      wet(style, 0)
      car.animate(2.92, 8, 0.2, false, undefined, true)
      car.cockpit(true, 8, 0.2, 2.92, 0.4)
      assert.equal(drops.visible, false)
      near(u.bladeRotation.value.w, 0)
      near(blade.rotation.z, 0)
      assert.equal(vehicleLight.screenAxis.value.z, 0)
    }
  } finally {
    wet(-1, 1)
  }
})

function maneuver(style, hz) {
  const car = modelFor(style)
  const left = car.root.getObjectByName('Left front wheel')
  const right = car.root.getObjectByName('Right front wheel')
  const frontY = left.position.y
  let time = 0,
    speed = 0,
    dive = 0,
    squat = 0,
    roll = 0
  const tick = (accel, steer, yaw) => {
    time += 1 / hz
    speed += accel / hz
    car.root.rotation.y += yaw / hz
    car.animate(time, speed, steer, accel < 0, undefined, true)
    squat = Math.max(squat, car.body.rotation.x)
    dive = Math.min(dive, car.body.rotation.x)
    roll = Math.max(roll, car.body.rotation.z)
    assert.ok(Math.abs(car.body.position.y) < 0.018)
    assert.equal(left.position.y, frontY)
  }
  car.animate(0, 0, 0, false)
  for (let i = 0; i < 2 * hz; i++) tick(8, 0, 0)
  for (let i = 0; i < hz; i++) tick(0, 0.65, -0.78)
  assert.ok(right.rotation.y < left.rotation.y && left.rotation.y < 0, 'inside front tyre gets more lock')
  assert.ok(left.rotation.x < right.rotation.x, 'outside tyre covers a longer arc')
  const rotation = right.rotation.x
  car.animate(time, speed, 0.65, false, undefined, true)
  assert.equal(right.rotation.x, rotation, 'rendering another view cannot advance a wheel')
  for (let i = 0; i < hz; i++) tick(-16, 0, 0)
  // Real springs at 1.2 to 2 Hz: a soft car needs three seconds to lie dead still.
  for (let i = 0; i < 3 * hz; i++) tick(0, 0, 0)
  near(car.body.rotation.x, 0, 0.00001)
  near(car.body.rotation.z, 0, 0.00001)
  assert.ok(squat > 0.009 && dive < -0.014)
  return { dive, roll }
}

test('Load transfer distinguishes sports, saloon, utility and truck bodies and settles across frame rates', () => {
  const sport = maneuver(20, 60),
    saloon = maneuver(8, 60),
    utility = maneuver(15, 60)
  // A soft Renault chassis and a tall ARO lean alike, far deeper than an M3.
  assert.ok(sport.roll < saloon.roll * 0.4 && sport.roll < utility.roll * 0.4)
  // The Dacia also nods deepest. The ARO is tall, but on stiff leaves.
  assert.ok(sport.dive > utility.dive && utility.dive > saloon.dive)
  for (const style of [9, 22, vanStyle]) {
    const slow = maneuver(style, 30)
    const fast = maneuver(style, 120)
    near(slow.roll, fast.roll, 0.0005)
    near(slow.dive, fast.dive, 0.0005)
  }
})

test('Traffic wheels stay in their original batch and cancel pitch and roll at the contact patch', () => {
  for (const style of [7, 8, 14, 19, 21]) {
    const model = makeCar('traffic', style)
    const batch = steel(model)
    const u = uniforms(batch.material)
    assert.ok(batch.geometry.attributes.finish.array.some((coat) => coat < -1.5))
    model.animate(0, 16, 0, false)
    for (let i = 1; i <= 30; i++) {
      model.root.rotation.y -= 0.022
      model.animate(i / 60, 16 - i * 0.18, 0.83, true)
    }
    assert.ok(model.body.rotation.z > 0.015)
    const contact = new Matrix4().multiplyMatrices(model.body.matrix, u.unsprung.value)
    const identity = new Matrix4().elements
    contact.elements.forEach((v, i) => near(v, identity[i]))
  }
})

test('Police beacons can power down cleanly and the van light bar stays in the steel batch', () => {
  const marked = makeCruiser()
  const van = makePatrolVan()
  const lamp = uniforms(steel(van).material).warning.value
  assert.ok(steel(van).geometry.attributes.finish.array.includes(4))
  van.animate(0, 0, 0, false, undefined, true)
  assert.ok(lamp.x > 0.99 && lamp.y < 0.01)
  van.animate(1 / 4.12, 0, 0, false, undefined, true)
  assert.ok(lamp.y > 0.99 && lamp.x < 0.01)
  van.animate(0.35, 0, 0, false, undefined, false)
  near(lamp.x + lamp.y, 0)
  assert.equal(van.body.getObjectByName('Blue beacon flare').visible, false)
  marked.animate(0, 0, 0, false)
  assert.ok(marked.signal.y > 0.99)
  marked.beacon(false)
  near(marked.signal.y, 0)
})
