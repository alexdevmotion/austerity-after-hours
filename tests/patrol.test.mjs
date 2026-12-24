import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { vanStyle, vehicleFor } from '../src/fleet.ts'
import { doorClear, doorPoint, hailSpeed } from '../src/motor.ts'
import { distance, local } from '../src/world.ts'

function game() {
  const feats = [],
    saves = []
  const g = new Simulation(
    [],
    () => {},
    (s) => saves.push(JSON.stringify(s))
  )
  g.onFeat = (feat) => feats.push(feat)
  g.load(null)
  const step = (frames = 1, ...keys) => {
    const input = new Set(keys)
    for (let n = 0; n < frames; n++) g.step(input, 1 / 60)
  }
  function finish(limit = 300) {
    for (let n = 0; n < limit && g.transfer; n++) step()
    assert.ok(!g.transfer, 'Transfer did not finish in ' + limit + ' ticks')
  }
  return { g, feats, saves, step, finish }
}

test('At AFI one press takes the marked patrol car, with no opening mission lock or achievement on cancellation', () => {
  const { g, step, finish, feats } = game()
  const t = g.traffic,
    watch = t.watch
  assert.ok(watch.active && !watch.reserved && watch === g.availableCar)
  assert.equal(g.prompt(), 'F|Take Miliția cruiser')
  g.vehicle()
  const officer = t.takeover.person
  assert.equal(officer.kind, 'inspector')
  step(14)
  g.vehicle()
  assert.ok(!g.transfer && !t.takeover && t.stationed && !watch.reserved && !officer.active)
  assert.equal(g.state.stars, 0)
  assert.deepEqual(feats, [])
  g.vehicle()
  assert.ok(t.takeover.person === officer && !g.transfer.detour)
  step(68)
  assert.ok(!g.hero.active && !officer.active && g.car === g.dacia)
  assert.equal(g.state.stars, 3)
  finish(118)
  assert.ok(g.state.driving && watch.reserved && g.car === watch && !t.stationed)
  assert.ok(officer.active && !officer.panic && officer.stunned > 0)
  assert.ok(g.grace >= 2.75 && !g.pressure && g.pursuers.length)
  assert.ok(!t.dispatch.units.includes(g.car))
  assert.equal(g.state.stage, 'brief')
  assert.equal(g.carName, 'Miliția cruiser')
  assert.deepEqual(feats, ['patrol'])
  step(110, 'KeyW')
  assert.ok(g.speed > 4 && t.dispatch.units.includes(officer))
})

test('A following Ministry van brakes before the occupied cruiser door during normal reaction time', () => {
  for (const delay of [0, 6, 12, 18, 24, 30, 36]) {
    const { g, step, finish } = game()
    g.driveFromGarage(0, 'Pursuit')
    step(60)
    g.vehicle()
    step(70)
    step(64, 'KeyS')
    assert.equal(g.prompt(), 'F|Take Miliția cruiser')
    const car = g.availableCar
    const sill = doorPoint(car, -1)
    const van = g.pursuers.filter((a) => a.kind === 'van').sort((a, b) => distance(a, sill) - distance(b, sill))[0]
    const speed = van.speed
    assert.ok(speed > 6 && distance(van, sill) < 11)
    step(delay, 'KeyS')
    assert.ok(car === g.availableCar && van.speed > 0.5 && (!delay || van.speed < speed))
    assert.ok(doorClear(g.space, g.hero, car, -1, { pair: true }))
    g.vehicle()
    assert.ok(g.transfer?.target === car && g.transfer.side === -1)
    for (let i = 0; i < 45 && g.transfer?.approaching; i++) {
      assert.ok(doorClear(g.space, g.hero, car, -1, { pair: true }), 'van blocked the door at delay ' + delay)
      step()
    }
    step()
    assert.ok(!g.hero.active && g.transfer?.opening && van.speed < 0.5)
    assert.equal(van.hp, 100, 'rear impact in patrol queue at delay ' + delay)
    finish()
    assert.ok(g.car === car && g.state.driving && g.state.stars === 5 && g.hero.hp === 100)
  }
})

test('Both sill approaches are protected without braking a clear lane or a departing van', () => {
  const { g } = game()
  const { dispatch, patrols, watch } = g.traffic
  const van = patrols.find((a) => a.kind === 'van')
  dispatch.units.push(watch, van)
  for (const yaw of [0, 0.83]) {
    watch.reset({ x: -260, z: 200, yaw })
    g.hero.place(doorPoint(watch, -1))
    for (const side of [-1, 1]) {
      const speed = (lane, direction) => {
        van.reset({ ...local(watch, side * lane, 7), yaw: direction })
        van.body.setLinearVelocity({ x: -8 * Math.sin(direction), y: -8 * Math.cos(direction) })
        return dispatch.doorApproach(van, g.hero, 8, false)
      }
      // The van misses the body but would cross the last part of the swing.
      assert.ok(speed(3.15, yaw) < 6)
      assert.equal(speed(4, yaw), 8)
      assert.equal(speed(3.15, yaw + Math.PI), 8)
    }
  }
})

test('F waits for a side shove to settle, then exits through the clear cruiser door', () => {
  const { g, step, finish } = game()
  // Cancel the first approach, then take the cruiser on the second.
  g.vehicle()
  step(4)
  g.vehicle()
  g.vehicle()
  step(260)
  assert.ok(g.state.driving)
  // Another car rolls into the passenger door as the player wants to get out.
  for (const a of g.traffic.roadVehicles) if (a !== g.car && distance(a, g.car) < 9) a.active = false
  const other = g.space.actor('car', { ...local(g.car, 2.95, 1.5), yaw: g.car.yaw + Math.PI / 2 }, 0, 1)
  other.body.setLinearVelocity({ x: -3.6 * Math.cos(g.car.yaw), y: 3.6 * Math.sin(g.car.yaw) })
  for (let i = 0; i < 20 && g.car.speed < 0.38; i++) step()
  assert.ok(g.car.speed > 0.38)
  g.vehicle()
  step(1)
  // Braked tyres pivot for a moment, then grip.
  for (let i = 0; i < 72 && Math.abs(g.car.body.getAngularVelocity()) <= 0.1; i++) step()
  assert.ok(g.transfer?.braking && !g.transfer.entering && !g.hero.active)
  assert.ok(Math.abs(g.car.body.getAngularVelocity()) > 0.1)
  assert.ok(doorClear(g.space, g.hero, g.car, -1) && !doorClear(g.space, g.hero, g.car, 1))
  for (let i = 0; i < 100 && g.transfer?.braking; i++) {
    const settled = g.car.speed <= 0.16 && Math.abs(g.car.body.getAngularVelocity()) <= 0.1
    step()
    if (!settled) assert.ok(g.transfer?.braking && !g.hero.active)
  }
  assert.ok(g.transfer && !g.transfer.braking && g.transfer.side === -1)
  finish(75)
  assert.ok(!g.state.driving && g.hero.active)
  assert.ok(distance(g.hero, doorPoint(g.car, -1)) < 0.1)
})

test('After a counter at AFI, F reaches the cruiser around the checkpoint even when the scene is rotated', () => {
  // Recorded just after a guard and two punches. Rotate the whole encounter
  // on a clear street too, so a path tied to the world axes cannot pass.
  for (const origin of [
    { x: -294.41, z: 231.79, yaw: 0 },
    { x: -260, z: 200, yaw: 0.75 },
  ]) {
    const { g, finish, feats } = game()
    const car = g.traffic.watch
    car.reset({ ...origin, yaw: origin.yaw + Math.PI - 0.145 })
    g.hero.place({ ...local(origin, 4.02, 3.84), yaw: origin.yaw + 2.74 })
    g.space.wall({
      ...local(origin, 2.85, 2.92),
      w: 2.38,
      d: 0.66,
      height: 0.92,
      yaw: origin.yaw + Math.PI / 2 + 0.08,
    })
    assert.ok([-1, 1].every((side) => doorClear(g.space, g.hero, car, side, { pair: true })))
    assert.equal(g.prompt(), 'F|Take Miliția cruiser')
    g.vehicle()
    assert.ok(g.transfer?.target === car, g.toast)
    assert.equal(g.transfer.path.length, 2)
    const [bend, door] = g.transfer.path
    const c = Math.cos(car.yaw),
      s = Math.sin(car.yaw)
    assert.ok(Math.abs((bend.x - g.hero.x) * c - (bend.z - g.hero.z) * s) < 1e-6)
    assert.ok(Math.abs((door.x - bend.x) * s + (door.z - bend.z) * c) < 1e-6)
    finish()
    assert.ok(g.state.driving && g.car === car && g.policeCar)
    assert.deepEqual(feats, ['patrol'])
  }
})

test('Police checkpoints preserve the service identity and both sets of dents. Empty re-entry is not another theft', () => {
  for (const type of ['cruiser', 'van']) {
    const { g, step, finish, feats, saves } = game()
    const { traffic: t } = g
    g.damageVehicle(g.dacia, local(g.dacia, 0, 2.1), 0.32)
    const car = type === 'cruiser' ? t.watch : t.stationVan({ x: -260, z: 200, yaw: 0.18 })
    if (type === 'van') g.hero.place(doorPoint(car, -1))
    g.damageVehicle(car, local(car, -car.w / 2, 0), 0.41)
    g.vehicle()
    finish()
    assert.ok(g.car === car && g.policeCar && g.state.driving)
    assert.equal(g.state.patrol, type)
    assert.equal(g.state.style, type === 'van' ? vanStyle : 8)
    const name = g.carName
    g.save(g.state)
    const copy = game().g
    copy.load(saves.at(-1))
    assert.ok(copy.state.driving && copy.policeCar && copy.car.reserved)
    assert.equal(copy.traffic.patrolType(copy.car), type)
    assert.equal(copy.carName, name)
    assert.equal(copy.car.damage.left, 0.41)
    assert.equal(copy.dacia.damage.rear, 0.32)
    assert.ok(!copy.traffic.cars.some(({ actor }) => actor === copy.car))
    copy.heat(5)
    for (let i = 0; i < 60; i++) copy.step(new Set(), 1 / 60)
    assert.ok(!copy.traffic.dispatch.units.includes(copy.car) && copy.car.active)
    g.vehicle()
    finish()
    assert.ok(!g.state.driving && g.hero.active && g.car === g.availableCar)
    assert.equal(g.prompt(), 'F|Drive ' + name)
    g.vehicle()
    assert.ok(g.transfer?.entering && !t.takeover)
    finish()
    assert.ok(g.state.driving && g.car === car)
    assert.deepEqual(feats, ['patrol'])
    step(3)
  }
})

test('An ordinary Dacia 1300 and a marked 1300 cannot exchange identities when restoring a checkpoint', () => {
  const { g, finish, feats } = game()
  const car = g.traffic.cars[7].actor
  car.reset({ x: -260, z: 200, yaw: 0 })
  g.hero.place(doorPoint(car, -1))
  g.vehicle()
  finish()
  assert.deepEqual(feats, ['takeover'])
  assert.ok(g.car === car && !g.policeCar)
  const state = { ...g.state }
  delete state.patrol
  g.load(JSON.stringify(state))
  assert.ok(g.car === car && !g.policeCar && g.carName === 'Dacia 1300')
  for (const patrol of [null, 'bad', 'cruiser', true]) {
    g.load(JSON.stringify({ ...state, style: vanStyle, patrol }))
    assert.ok(g.car === g.dacia && !g.policeCar && !g.state.original)
  }
})

test('Previous service slots 22, 29 and 30 migrate only with a van tag', () => {
  const { g, finish, saves } = game()
  const van = g.traffic.stationVan({ x: -260, z: 200, yaw: 0 })
  g.hero.place(doorPoint(van, -1))
  g.vehicle()
  finish()
  g.save(g.state)
  const former = { ...JSON.parse(saves.at(-1)), style: 22 }
  assert.equal(former.patrol, 'van')
  g.load(JSON.stringify(former))
  assert.ok(g.policeCar && g.state.style === vanStyle && g.state.driving)
  assert.equal(g.carName, 'Ministry van')
  delete former.patrol
  g.load(JSON.stringify(former))
  assert.ok(!g.policeCar && g.state.style === 22 && g.state.driving)
  assert.equal(g.carName, 'Dacia 1100')
  former.style = 29
  g.load(JSON.stringify({ ...former, patrol: 'van' }))
  assert.ok(g.policeCar && g.state.style === vanStyle && g.state.driving)
  assert.equal(g.carName, 'Ministry van')
  g.load(JSON.stringify(former))
  assert.ok(!g.policeCar && g.state.style === 29 && g.state.driving)
  assert.match(g.carName, /1310/)
  former.style = 30
  g.load(JSON.stringify({ ...former, patrol: 'van' }))
  assert.ok(g.policeCar && g.state.style === vanStyle && g.state.driving)
  assert.equal(g.carName, 'Ministry van')
  g.load(JSON.stringify(former))
  assert.ok(!g.policeCar && g.state.style === 30 && g.state.driving)
  assert.match(g.carName, /1310 A\.C\.R\./)
})

test('Rolling traffic brakes continuously before a door opens. A second press releases it cleanly', () => {
  for (const police of [false, true]) {
    const { g, step, finish, feats } = game()
    const car = police ? g.traffic.watch : g.traffic.cars[6].actor
    car.reset({ x: 2, z: 35, yaw: 0 })
    g.hero.place(doorPoint(car, -1))
    car.body.setLinearVelocity({ x: 0, y: -hailSpeed - 0.1 })
    assert.ok(g.availableCar !== car)
    car.body.setLinearVelocity({ x: 0, y: -12.5 })
    g.vehicle()
    assert.ok(g.transfer?.braking && g.traffic.takeover?.car === car)
    let before = car.speed
    step(1)
    assert.ok(car.speed < before && car.speed > before - 0.6 && !g.state.stars)
    g.vehicle()
    assert.ok(!car.reserved && !g.transfer && !g.traffic.takeover)
    g.vehicle()
    const initial = car.z
    let frames = 0
    while (g.transfer?.braking && frames++ < 60) {
      before = car.speed
      step()
      assert.ok(car.speed <= before + 0.01 && car.speed >= before - 0.6)
      assert.ok(!g.transfer?.opening && !g.state.stars && g.hero.active)
    }
    assert.ok(frames >= 25 && frames < 60 && initial - car.z > 3 && car.speed < 0.2)
    assert.ok(distance(g.transfer.path.at(-1), doorPoint(car, -1)) < 0.01)
    finish()
    assert.ok(g.car === car && g.state.driving)
    assert.deepEqual(feats, [police ? 'patrol' : 'takeover'])
    step(75, 'KeyW')
    assert.ok(g.speed > 2 && g.speed < 5.5)
    g.vehicle()
    assert.ok(g.transfer?.braking && !g.transfer.entering && !g.transfer.opening && g.state.driving)
    finish()
    assert.ok(g.hero.active && !g.state.driving && car.speed < 0.2)
  }
})

test('Motorcade stages an occupied van once, permits a direct passenger pull, and never saves over the campaign', () => {
  const { g, step, finish, feats, saves } = game()
  g.driveFromGarage(0, 'Sunset', 'heist')
  const { traffic: t } = g
  const van = t.stagedVan
  assert.ok(van && van === g.night.heist.van && van === g.availableCar)
  assert.ok(t.stationVan({ x: 2, z: 35, yaw: 0 }) === van && van.x < -625)
  assert.equal(g.prompt(), 'F|Take the Ministry van')
  g.vehicle()
  const pull = t.takeover,
    spec = vehicleFor(van)
  assert.ok(pull && pull.side === 1 && g.transfer.side === 1 && !g.transfer.detour)
  assert.equal(pull.person.kind, 'inspector')
  assert.ok(distance(pull.driver(), local(van, -spec.seatX, spec.seatZ)) < 0.001)
  let previous = pull.driver(),
    count = 0
  while (t.takeover && count++ < 205) {
    step()
    const p = pull.driver()
    assert.ok(distance(previous, p) < 0.077 && Math.abs(previous.y - p.y) < 0.075)
    if (t.takeover && pull.phase) assert.ok(distance(p, pull.hero(g.transfer)) > 0.67, 'Bodies overlap')
    previous = p
  }
  assert.ok(!t.stagedVan && pull.person.active && distance(pull.person, previous) < 0.05)
  assert.ok(g.car === van && !g.state.driving && van.reserved)
  finish(66)
  step(2)
  assert.ok(g.night.heist.seated && g.state.driving && g.car === van && g.policeCar)
  assert.equal(g.state.stars, 4)
  assert.deepEqual(feats, ['patrol'])
  assert.equal(van.style, vanStyle)
  g.save(g.state)
  assert.deepEqual(saves, [])
  step(65, 'KeyW')
  assert.ok(g.speed > 2)
  step(150, 'KeyW')
  assert.ok(g.speed > 8)
})

test('T then F gives the recalled Dacia normal door reach in front of the occupied AFI cruiser', () => {
  const { g, finish, step } = game()
  assert.equal(g.availableCar, g.traffic.watch)
  g.callCar()
  assert.equal(g.nearCar, false)
  assert.equal(g.prompt(), 'F|Drive the Dacia')
  assert.equal(g.availableCar, g.dacia)
  step(75)
  g.vehicle()
  assert.equal(g.transfer?.target, g.dacia)
  finish()
  assert(g.state.driving)
  assert(!g.state.stars && !g.state.patrol && !g.traffic.takeover)
})

test('Recovery preference expires and never reaches through an obstruction', () => {
  const { g, step } = game()
  g.callCar()
  assert.equal(g.availableCar, g.dacia)
  const wall = g.space.wall({
    x: (g.hero.x + g.car.x) / 2,
    z: (g.hero.z + g.car.z) / 2,
    w: 0.45,
    d: 0.45,
    height: 3,
  })
  assert.notEqual(g.availableCar, g.dacia)
  wall.active = false
  assert.equal(g.availableCar, g.dacia)
  step(181)
  assert.equal(g.availableCar, g.traffic.watch)
})
