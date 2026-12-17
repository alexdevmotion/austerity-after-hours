import { test } from 'node:test'
import assert from 'node:assert/strict'
import { garageName, garageOrder, vehicles, registration } from '../src/fleet.ts'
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
const classics = [
  'Dacia 1100',
  'Dacia D6 Estafette',
  'ARO 10.4',
  'Polski Fiat 126p',
  'Wartburg 353 Tourist',
  'Moskvich 412',
  'Škoda 120 L',
  'Dacia 1310 TX',
  'Dacia 1310 A.C.R.',
]
test('Garage and Protocol keep the numbered lineup independent of the save registration', () => {
  assert.deepEqual(garageOrder.slice(0, 16), [0, 8, 1, 5, 3, 6, 2, 7, 4, 9, 10, 11, 12, 13, 14, 15])
  assert.equal(new Set(garageOrder.map(garageName)).size, vehicles.length)
  assert.deepEqual(garageOrder.slice(16).map(garageName), [
    'Dacia 1410 Sport',
    'Lada 2105 VFTS',
    'Renault 5 Turbo',
    'Mercedes-Benz 500 E',
    'BMW M3 E30',
    'Porsche 911 Turbo (930)',
    ...classics,
  ])
})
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

test('All thirty fleet registrations are independently physical and the Builders car remains unique', () => {
  assert.equal(vehicles.length, 31)
  assert.deepEqual(
    Array.from({ length: 30 }, (_, i) => registration(i)),
    Array.from({ length: 30 }, (_, i) => i + 1)
  )
  assert.equal(registration(30), 1)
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
      'Dacia 1410 Sport',
      'Lada 2105 VFTS',
      'Renault 5 Turbo',
      'Mercedes-Benz 500 E',
      'BMW M3 E30',
      'Porsche 911 Turbo (930)',
      ...classics,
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
    // Let each vehicle reach its limiter without reaching the far city wall.
    step(key, spec.tune ? 510 : 900)
    assert.ok(Math.abs(actor.longitudinal - spec.top) < 0.18, spec.name + ' speed ' + actor.longitudinal)
    step(['ArrowDown'], 225)
    assert.ok(actor.longitudinal < 0, spec.name + ' reverse')
  }
})

test('Workshop cars pull ahead of the Cielo, have distinct launches and stop against a held throttle', () => {
  const runs = [4, 16, 17, 18, 19, 20, 21].map((id) => {
    const { actor, step } = drive(id)
    step(key, 60)
    const first = actor.speed
    step(key, 60)
    const second = actor.speed
    if (id > 4) {
      step(['ArrowUp', 'Space'], 190)
      assert.equal(actor.speed, 0, vehicles[id].name)
    }
    return { first, second }
  })
  const [taxi, sport, vfts, turbo, protocol, m3, porsche] = runs
  for (const run of runs.slice(1)) assert.ok(run.second > taxi.second * 1.15)
  assert.ok(vfts.first > sport.first && m3.first > protocol.first)
  assert.ok(m3.first > porsche.first)
  assert.ok(turbo.second - turbo.first > turbo.first)
  assert.ok(porsche.second > m3.second)
  assert.deepEqual(
    [m3, porsche].map((r) => [r.first, r.second].map((speed) => Math.round(speed * 3.6))),
    [
      [72, 133],
      [65, 138],
    ]
  )
  assert.equal(new Set(runs.map((r) => Math.round(r.second * 3.6))).size, runs.length)
})

test('The classics and A.C.R. competition car differ at launch, in a turn and under a full stop from 50 km/h', () => {
  const runs = classics.map((name) => {
    const style = vehicles.findIndex((car) => car.name === name)
    const { actor, step } = drive(style)
    step(key, 120)
    const launch = Math.round(actor.speed * 3.6)
    actor.place({ x: 0, z: 50, yaw: 0 })
    actor.body.setLinearVelocity({ x: 0, y: -16 })
    step(['ArrowLeft', 'ArrowUp'], 19)
    const turn = actor.yaw
    actor.place({ x: 0, z: 50, yaw: 0 })
    actor.body.setLinearVelocity({ x: 0, y: -50 / 3.6 })
    for (let i = 0; actor.longitudinal > 0.1 && i < 120; i++) step(['ArrowDown'], 1)
    assert.ok(actor.longitudinal <= 0.1, name + ' brakes')
    return { launch, turn, stop: 50 - actor.z }
  })
  const [first, post, aro, maluch, wagon, moskvich, skoda, tx, acr] = runs
  assert.deepEqual(
    runs.map((r) => r.launch),
    [61, 46, 56, 54, 59, 70, 71, 68, 89]
  )
  assert.ok(maluch.turn > aro.turn && aro.turn > first.turn && first.turn > wagon.turn && wagon.turn > tx.turn)
  assert.ok(
    post.stop > wagon.stop && wagon.stop > moskvich.stop && moskvich.stop > tx.stop && tx.stop > skoda.stop
  )
  assert.ok(runs.slice(0, -1).every((r) => r.stop > 4 && r.stop < 6))
  assert.ok(acr.stop > 3 && acr.stop < 4 && acr.turn > tx.turn, JSON.stringify(acr))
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

test('Empty cars use the closer door and route around a blocked sill on either side of the fleet', () => {
  for (const [style, v] of vehicles.entries()) {
    for (const side of [-1, 1]) {
      const space = new Physics()
      const pose = { x: 14, z: 3, yaw: 0.63 * side }
      const car = space.actor('dacia', pose, 0, style)
      const hero = space.actor('hero', { ...local(car, side * (v.w / 2 + 1.25), v.doorZ), yaw: 0 })
      const block = (sign) => space.wall({ ...local(car, sign * (v.w / 2 + 0.24), v.doorZ), w: 0.22, d: 0.22 })
      assert.equal(Transfer.plan(space, hero, car, true)?.side, side, v.name)
      block(side)
      const route = Transfer.plan(space, hero, car, true)
      assert.equal(route?.side, -side, v.name)
      assert.ok(route.detour)
      for (let i = 0; i < 260 && route.approaching; i++) {
        route.approach(hero, 1 / 60)
        space.step(1 / 60)
      }
      assert.ok(distance(hero, doorPoint(car, -side)) < 0.16, v.name)
      block(-side)
      assert.equal(Transfer.plan(space, hero, car, true), undefined)
    }
  }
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
