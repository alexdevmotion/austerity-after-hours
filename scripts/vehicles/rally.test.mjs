import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { Dacia1310, DaciaRally, garageOrder, vanStyle, vehicles } from '../../src/fleet.ts'
import { registration } from '../../src/plates.ts'
import { engineFor, engineReading } from '../../src/audio/engines.ts'
import { makeCar } from '../../src/models/vehicles.ts'
import { profile } from '../../src/models/vehicles/profiles.ts'
import { Markings } from '../../src/models/vehicles/markings.ts'
import { dialScale, instruments, tachScale } from '../../src/models/vehicles/instruments.ts'
import { clean } from '../../src/models/vehicles/damage.ts'
import { headlight } from '../../src/models/vehicles/fabrication.ts'
import { Traffic } from '../../src/streets/traffic.ts'
import { Physics } from '../../src/physics.ts'

const near = (a, b, epsilon = 1e-5) => assert.ok(Math.abs(a - b) < epsilon, a + ' and ' + b)
const member = (car, id) => car.root.getObjectByName(id)
const weights = (car) => member(car, car.root.name + ' / steel').geometry.attributes

test('The A.C.R. dashboard actually paints every odometer digit, handwriting and timing graduations', () => {
  // Running C under Node usually skips canvas printing. Record each visible text
  // strike so a missing index in the shared odometer table fails here too.
  const text = []
  const ink = new Proxy(
    {
      fillText(label) {
        assert.ok(typeof label === 'string' && label, 'unprinted dashboard label')
        text.push(label)
      },
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
    },
    { get: (target, key) => target[key] ?? (() => {}) }
  )
  const owner = globalThis.document
  try {
    globalThis.document = { createElement: () => ({ getContext: () => ink }) }
    const sheet = instruments(profile(DaciaRally)).finish().material.map.image
    assert.deepEqual([sheet.width, sheet.height], [1024, 512])
    const label = text.indexOf('km/h')
    assert.ok(label > 0)
    assert.equal(text.slice(label + 1, label + 7).join(''), '002389')
    for (const word of ['A.C.R.', 'TRANSFĂGĂRĂȘAN', '5,01', 'Bîlea Lac', 'Tunel', 'Baraj', 'Sosire'])
      assert.ok(text.includes(word), word)
  } finally {
    if (owner === undefined) delete globalThis.document
    else globalThis.document = owner
  }
})

test('The entry survives outside the rally with unique permanent plates and no roof luggage', () => {
  assert.equal(garageOrder[29], Dacia1310)
  assert.equal(garageOrder[30], DaciaRally)
  assert.equal(new Traffic(new Physics()).cars[29].actor.style, DaciaRally)
  assert.equal(vehicles[DaciaRally].name, 'Dacia 1310 A.C.R.')
  assert.notEqual(DaciaRally, vanStyle)
  assert.equal(registration(DaciaRally), '1-AG-2323')
  assert.equal(registration(DaciaRally, false, true), registration(DaciaRally))
  assert.equal(registration(Dacia1310), '1-B-8588')
  for (const car of [makeCar('dacia', DaciaRally), makeCar('traffic', DaciaRally - 1)]) {
    const { position, finish } = weights(car)
    const lamps = Array.from([-0.624, -0.425, -0.175, 0.175, 0.425, 0.624], (x) => ({ x, box: new Box3() }))
    const v = new Vector3()
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
      assert.ok(v.y < 1.46, 'Rally roof carries no luggage')
      if (finish.getX(i) !== headlight) continue
      const lens = lamps.find((l) => Math.abs(v.x - l.x) < 0.102)
      assert.ok(lens && v.z < -2.12)
      lens.box.expandByPoint(v)
    }
    for (const { box, x } of lamps) {
      const size = box.getSize(v)
      const auxiliary = Math.abs(x) < 0.2
      near(size.x, auxiliary ? 0.196 : 0.148, 0.002)
      near(size.y, auxiliary ? 0.196 : 0.148, 0.002)
      if (auxiliary) assert.ok(box.max.z < -2.21)
    }
  }
})

test('Race numbers are discs, read from outside and attached to the correct opening door', () => {
  const car = makeCar('dacia', DaciaRally)
  const expected = new Markings()
  expected.print('23', (u, v) => [u, v, 0], 14, 14)
  const uv = expected.build().attributes.uv
  for (const side of [-1, 1]) {
    const id = side < 0 ? 'driver door' : 'passenger door'
    const panel = member(car, id + ' / steel'),
      number = member(car, id + ' / transfers')
    assert.equal(number.parent, panel.parent)
    assert.deepEqual(number.geometry.attributes.uv.array, uv.array)
    const pos = number.geometry.attributes.position
    const centre = 112
    near(pos.getZ(centre), -0.407)
    assert.ok((pos.getZ(centre + 1) - pos.getZ(centre)) * side < 0)
    const point = new Vector3().fromBufferAttribute(pos, centre)
    car.animate(0, 0, 0, false, clean, false, 0)
    const closed = number.localToWorld(point.clone())
    car.animate(0.01, 0, 0, false, clean, false, side)
    const open = number.localToWorld(point.clone())
    assert.ok((open.x - closed.x) * side > 0.32)
  }
})

test('The dashboard follows stage seconds and penalties independently of engine speed, the camera and world time', () => {
  const car = makeCar('dacia', DaciaRally)
  const clock = (t, active = true) => car.cockpit(active, 17, 0.47, 765, 1, undefined, false, t)
  clock(0)
  const seconds = member(car, 'Stopwatch seconds'),
    minutes = member(car, 'Stopwatch minutes')
  assert.ok(seconds && minutes && !member(car, 'Lifebuoy'))
  const atlas = member(car, 'Dial faces and fascia printing').material.map
  const uploads = atlas.version
  const verify = (t) => {
    clock(t)
    near(seconds.rotation.z, (-2 * Math.PI * (t % 60)) / 60)
    near(minutes.rotation.z, (-2 * Math.PI * (t % 1800)) / 1800)
    assert.ok(atlas.version === uploads)
  }
  verify(53.387)
  clock(54, false)
  assert.ok(!member(car, 'Cabin').visible)
  verify(61.55)
  verify(66.55)
  verify(0)
  const tx = makeCar('dacia', Dacia1310)
  tx.cockpit(true, 0, 0, 0, 0, undefined, false, 65)
  assert.ok(member(tx, 'Lifebuoy') && !member(tx, 'Stopwatch seconds'))
})

test('Club ratios stay within the calibrated dials and reach fifth under load', () => {
  const engine = engineFor(DaciaRally)
  assert.equal(engine.gears.length, 5)
  assert.ok(vehicles[Dacia1310].top < vehicles[DaciaRally].top)
  const cfg = profile(DaciaRally)
  assert.ok(dialScale(cfg) > vehicles[DaciaRally].top * 3.6)
  let gear = 0
  for (let mps = 0; mps <= vehicles[DaciaRally].top; mps += 0.1) {
    const sample = engineReading(DaciaRally, mps, 1, gear)
    assert.ok(sample.rpm < tachScale(cfg) && sample.rpm > 400)
    assert.ok(sample.gear === gear || sample.gear === gear + 1)
    gear = sample.gear
  }
  assert.equal(gear, 4)
})
