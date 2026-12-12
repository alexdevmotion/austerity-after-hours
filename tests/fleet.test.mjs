import { test } from 'node:test'
import assert from 'node:assert/strict'
import { vehicles, registration } from '../src/fleet.ts'
import { doorPoint, Transfer, Powertrain } from '../src/motor.ts'
import { Physics } from '../src/physics.ts'
import { Simulation } from '../src/simulation.ts'
import { distance, local } from '../src/world.ts'
import { bestEscape, recordEscape, storage } from '../src/storage.ts'

test('Garage escapes keep a separate best by starting vehicle at the displayed precision', () => {
  assert.equal(recordEscape(7, NaN), false)
  assert.equal(recordEscape(7, -1), false)
  assert.equal(recordEscape(7, 0), false)
  assert.equal(recordEscape(7, 25.832), true)
  assert.equal(bestEscape(7), 25.83)
  assert.equal(recordEscape(7, 25.828), false)
  assert.equal(recordEscape(7, 25.434), true)
  assert.equal(recordEscape(7, 26.01), false)
  assert.equal(recordEscape(15, 21.5333333), true)
  assert.equal(bestEscape(15), 21.53)
  assert.equal(bestEscape(7), 25.43)
  assert.equal(bestEscape(0), 0)
  assert.equal(storage.getItem('after-hours:story:v1'), null)
})

const key = new Set(['ArrowUp'])
function drive(style) {
  const space = new Physics([])
  const pilot = new Powertrain()
  const actor = space.actor(style ? 'car' : 'dacia', undefined, 0, style)
  const step = (codes, n) => {
    const keys = new Set(codes)
    for (let i = 0; i < n; i++) {
      pilot.step(actor, keys, 1 / 60, false)
      space.step(1 / 60)
    }
  }
  return { actor, pilot, step }
}

test('All fifteen street registrations are independently physical and the Builders car remains unique', () => {
  assert.equal(vehicles.length, 16)
  assert.deepEqual(
    Array.from({ length: 15 }, (_, i) => registration(i)),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
  )
  assert.equal(registration(15), 1)
  assert.deepEqual(
    vehicles
      .slice(1)
      .map((v) => v.name)
      .sort(),
    [
      'Dacia 1300',
      'Dacia Break',
      'Dacia Liberta',
      'Dacia Nova',
      'Dacia Papuc',
      'Daewoo Cielo',
      'Daewoo Tico',
      'Oltcit Club',
      'DAC 26.280',
      'ROMAN 8.135 F',
      'Dacia 500 Lăstun',
      'Trabant 601',
      'Dacia Logan',
      'GAZ-24 Volga',
      'ARO 244',
    ].sort()
  )
  for (const [style, spec] of vehicles.entries()) {
    const { actor, step } = drive(style)
    assert.equal(actor.style, style)
    assert.equal(actor.w, spec.w)
    assert.equal(actor.d, spec.d)
    assert.equal(actor.height, spec.height)
    assert.ok(Math.abs(actor.body.getMass() - spec.mass) < 1e-6)
    actor.place({ x: 2, z: 352, yaw: 0 })
    step(key, 900)
    assert.ok(Math.abs(actor.longitudinal - spec.top) < 0.18, spec.name + ' speed ' + actor.longitudinal)
    step(['ArrowDown'], 225)
    assert.ok(actor.longitudinal < 0, spec.name + ' reverse')
  }
})

test('Different power, wheelbase and brake response can be felt from identical inputs', () => {
  const results = vehicles.map((_, style) => {
    const { actor, step } = drive(style)
    step(key, 75)
    const launch = actor.speed
    actor.body.setLinearVelocity({ x: 0, y: -16 })
    step(['ArrowLeft', 'ArrowUp'], 19)
    const rotation = actor.yaw
    actor.place({ x: 0, z: 30, yaw: 0 })
    actor.body.setLinearVelocity({ x: 0, y: -16 })
    step(['ArrowDown'], 34)
    return { launch, rotation, braking: actor.speed }
  })
  const [, , , nova, cielo, , papuc, tico, , dac, roman] = results
  assert.ok(
    cielo.launch > nova.launch &&
      nova.launch > papuc.launch &&
      papuc.launch > roman.launch &&
      roman.launch > dac.launch
  )
  assert.ok(tico.rotation > papuc.rotation && papuc.rotation > dac.rotation && dac.rotation > roman.rotation)
  assert.ok(
    cielo.braking < tico.braking &&
      tico.braking < papuc.braking &&
      papuc.braking < roman.braking &&
      roman.braking < dac.braking
  )
})

test('Physical boarding and dismounts meet both sills and the driver seat in every vehicle, including tall cabs', () => {
  for (const [style, v] of vehicles.entries()) {
    const pose = { x: 4, z: -7, yaw: 0.71, style }
    for (const side of [-1, 1]) {
      const enter = new Transfer(true, side, []),
        exit = new Transfer(false, side, [])
      let previous = doorPoint(pose, side)
      for (let j = 0; j <= 60; j++) {
        enter.elapsed = j / 60
        exit.elapsed = 1 - j / 60
        const at = enter.pose(pose)
        assert.ok(distance(at, previous) < 0.149, v.name + ' trajectory')
        assert.ok(distance(at, exit.pose(pose)) < 1e-5)
        if (j === 0) assert.ok(distance(at, doorPoint(pose, side)) < 1e-6)
        if (j === 25) {
          assert.ok(Math.abs(enter.opening - side) < 1e-6)
          if (v.heavy) assert.ok(at.y > 0.4 && at.y < 0.59, v.name + ' intermediate step')
        }
        if (j === 60) {
          assert.ok(distance(at, local(pose, -v.seatX, v.seatZ)) < 1e-6)
          assert.ok(Math.abs(at.y - v.seatY) < 1e-6)
          assert.equal(Math.abs(enter.opening), 0)
        }
        previous = at
      }
    }
  }
})

test('Garage runs stay out of story saves across exits, repairs, recovery and circuit saves', () => {
  for (const [i, v] of vehicles.entries()) {
    const writes = []
    const g = new Simulation(
      [],
      () => {},
      (s) => writes.push(s)
    )
    g.driveFromGarage(i)
    assert.equal(g.testDrive, true)
    assert.equal(g.target, null)
    assert.equal(g.state.style, i)
    assert.equal(g.car.style, i)
    assert.equal(g.car.reserved, i !== 0)
    assert.equal(g.state.driving, true)
    assert.equal(g.hero.active, false)
    const frames = (n, buttons = []) => {
      const keys = new Set(buttons)
      for (let k = 0; k < n; k++) g.step(keys, 1 / 60)
    }
    const start = { ...g.player }
    g.vehicle()
    assert.ok(g.transfer && !g.transfer.entering)
    frames(v.heavy ? 103 : 75)
    assert.ok(!g.state.driving && g.hero.active && g.availableCar === g.car, v.name + ' exit')
    assert.ok(distance(g.hero, doorPoint(g.car, -1)) < 0.4)
    g.vehicle()
    frames(v.heavy ? 105 : 79)
    assert.ok(g.state.driving && !g.transfer, v.name + ' re-entry')
    frames(47, key)
    assert.ok(distance(start, g.player) > 1.21)
    g.damageVehicle(g.car, local(g.car, 0, -v.d / 2), 0.36)
    assert.ok(g.car.damage.front > 0 && g.state.integrity < 100, v.name + ' damage')
    g.repairCar()
    g.recover(true)
    g.save(g.state)
    assert.equal(writes.length, 0, v.name + ' wrote a campaign save')
  }
})

test('Entry takes the long route around a truck, can be cancelled, and aborts on a real jam', () => {
  for (const style of [9, 10]) {
    const g = new Simulation(
      [],
      () => {},
      () => {}
    )
    g.driveFromGarage(style)
    g.traffic.update = () => 0
    const frames = (n) => {
      for (let i = 0; i < n; i++) g.step(new Set(), 1 / 60)
    }
    const left = local(g.car, -4.24, 0)
    g.hero.place(left)
    g.hero.active = true
    g.state.driving = false
    g.space.wall({ ...doorPoint(g.car, -1), kind: 'metal', w: 0.93, d: 0.93 })
    frames(1)
    g.vehicle()
    assert.equal(g.transfer.side, 1)
    assert.equal(g.prompt(), 'F|Cancel entry')
    g.vehicle()
    assert.ok(!g.transfer && g.hero.active)
    g.vehicle()
    const obstruction = g.space.wall({ ...g.transfer.path[0], w: 1.55, d: 1.55, kind: 'metal' })
    frames(290)
    assert.ok(!g.transfer && g.hero.active)
    obstruction.active = false
    g.hero.place(left)
    frames(1)
    g.vehicle()
    assert.equal(g.transfer.side, 1)
    frames(190)
    assert.ok(g.transfer?.approaching)
    frames(220)
    assert.ok(g.state.driving && !g.transfer && !g.hero.active)
  }
})
test('Night and pursuit starts share the selected chassis and cannot write a story save', () => {
  const writes = []
  const night = new Simulation(
    [],
    () => {},
    (s) => writes.push(s)
  )
  night.driveFromGarage(9, 'Night')
  assert.equal(night.driveMode, 'Night')
  assert.equal(night.state.stars, 0)
  assert.equal(night.state.style, 9)
  assert.equal(night.chaseResult, null)
  for (const [style, escape] of [
    [7, false],
    [10, true],
  ]) {
    const g = new Simulation(
      [],
      () => {},
      (s) => writes.push(s)
    )
    g.driveFromGarage(style, 'Pursuit')
    assert.equal(g.state.style, style)
    assert.equal(g.state.stars, 5)
    for (let i = 0; i < 420; i++) g.step(new Set(), 1 / 60)
    assert.ok(g.onGrid)
    assert.equal(g.state.stars, 5)
    assert.equal(g.pursuitTime, 0)
    assert.equal(g.state.integrity, 100)
    const convoy = g.traffic.patrols.filter((a) => a.active && a.motor && a.z > g.car.z)
    assert.equal(convoy.filter((a) => a.kind === 'van').length, 3)
    assert.equal(convoy.filter((a) => a.kind === 'car' && a.style === 8).length, 2)
    g.step(key, 1 / 60)
    assert.ok(!g.onGrid)
    assert.ok(g.air.active)
    g.grace = 0
    // Isolate both endings from variation in traffic and the driver.
    for (let i = 0; i < 320 && !g.chaseResult; i++) {
      g.time += 0.1
      g.respond(0.1, escape ? 0 : 1, escape ? [] : [g.player])
    }
    assert.equal(g.chaseResult?.escaped, escape)
    assert.equal(g.state.stars, 0)
    assert.ok(g.chaseResult.seconds > 6)
    const result = g.chaseResult
    g.heat(1)
    g.heat(0)
    g.save(g.state)
    assert.equal(g.chaseResult, result)
  }
  assert.equal(writes.length, 0)
})
