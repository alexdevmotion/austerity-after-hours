import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { Physics } from '../src/physics.ts'
import { rightOfWay } from '../src/streets/priority.ts'
import { Traffic } from '../src/streets/traffic.ts'
import { startRoad } from '../src/streets/roads.ts'
import { capitalLoops, capitalRoad } from '../src/outer-capital.ts'
import { orbitalRoad } from '../src/outer.ts'
import { distance, local, forward } from '../src/world.ts'

const dt = 1 / 60
function vehicle(a, p, speed) {
  a.reset(p)
  const v = forward(p.yaw, speed)
  a.body.setLinearVelocity({ x: v.x, y: v.z })
}

test('Both stolen patrol vehicles have a siren. The siren stops on exit and stays off after reload.', () => {
  for (const kind of ['cruiser', 'van']) {
    const g = new Simulation(
      [],
      () => {},
      () => {}
    )
    if (kind === 'van') g.driveFromGarage(0, 'Sunset', 'heist')
    else g.load(null)
    const keys = new Set()
    const finish = () => {
      for (let i = 0; i < 320 && g.transfer; ++i) g.step(keys, dt)
    }
    g.toggleSiren()
    assert.equal(g.siren, false)
    g.vehicle()
    finish()
    assert.equal(g.state.patrol, kind)
    g.toggleSiren()
    assert.equal(g.siren, kind)
    g.toggleSiren()
    assert.equal(g.siren, false)
    g.toggleSiren()
    const saved = JSON.stringify(g.state)
    if (kind === 'cruiser') {
      g.vehicle()
      finish()
      assert.equal(g.state.driving, false)
      assert.equal(g.siren, false)
      g.vehicle()
      finish()
      assert.equal(g.state.driving, true)
      assert.equal(g.siren, false)
    }
    g.load(saved)
    assert.equal(g.siren, false)
  }
  const ordinary = new Simulation(
    [],
    () => {},
    () => {}
  )
  ordinary.driveFromGarage(8)
  ordinary.toggleSiren()
  assert.equal(ordinary.siren, false)
})

test('A driver merges into a clear lane and waits if a second car blocks it', () => {
  for (const blocked of [true, false]) {
    const space = new Physics(),
      t = new Traffic(space)
    const c = t.cars[0],
      patrol = t.watch
    startRoad(c.path, 0, 50, 0, 2, () => 0.77)
    c.cruise = 10
    vehicle(c.actor, c.path, 10)
    if (blocked) vehicle(space.actor('car'), { x: 5.6, z: 50, yaw: 0 }, 10)
    vehicle(patrol, { x: 2, z: 81, yaw: 0 }, 18)
    t.drive(c, dt, 1)
    assert.equal(c.path.lane, 2)
    for (let i = 0; i < 130; i++) {
      t.drive(c, dt, 1 + i * dt, patrol)
      space.step(dt)
    }
    if (blocked) {
      assert.equal(c.path.lane, 2)
      assert.ok(Math.abs(c.actor.x - 2) < 0.2)
    } else {
      assert.equal(c.path.lane, 5.6)
      assert.ok(c.actor.x > 4.9 && c.actor.x < 6.4)
    }
  }
})

test('Priority is rotation invariant and holds cross traffic without pulling an oncoming car across the player', () => {
  const space = new Physics()
  const officer = space.actor('car'),
    driver = space.actor('car')
  for (const yaw of [0, 1.12, -2.3, Math.PI / 2]) {
    const p = { x: 22, z: 70, yaw }
    vehicle(officer, p, 16)
    const put = (x, z, turn = 0, speed = 11) => vehicle(driver, { ...local(p, x, z), yaw: yaw + turn }, speed)
    put(0, -29)
    assert.ok(rightOfWay(driver, officer).pullOver)
    put(-3.8, -29)
    assert.ok(!rightOfWay(driver, officer).pullOver)
    put(0, -29, Math.PI)
    assert.deepEqual(rightOfWay(driver, officer), { pullOver: false, speed: Infinity })
    put(0, 12)
    assert.ok(!rightOfWay(driver, officer).pullOver)
    for (const direction of [1, -1]) {
      put(12 * direction, -17, (direction * Math.PI) / 2)
      const decision = rightOfWay(driver, officer)
      assert.ok(!decision.pullOver && decision.speed > 5 && decision.speed < 10)
      put(12 * direction, -17, (-direction * Math.PI) / 2)
      assert.equal(rightOfWay(driver, officer).speed, Infinity)
      put(12 * direction, 8, (direction * Math.PI) / 2)
      assert.equal(rightOfWay(driver, officer).speed, Infinity)
    }
    vehicle(officer, p, 0)
    put(0, -20)
    assert.ok(!rightOfWay(driver, officer).pullOver)
  }
})

test('A cruiser clears the AFI crossing, beltway traffic and a slow pass on a capital avenue', () => {
  const idle = new Set(),
    power = new Set(['ArrowUp'])
  // Eastbound through the crossing at AFI. After this wait one car turns and
  // another crosses in front of a cruiser that runs without the siren.
  const afi = { x: -362, z: 202, yaw: -Math.PI / 2 }
  for (const [name, launch, wait, frames, speed] of [
    ['AFI', afi, 1072, 480, 16],
    ['beltway', orbitalRoad(72, 5.68), 0, 500, 24],
    ['avenue', capitalRoad(capitalLoops[0][6], 24, 2.5), 0, 400, 16],
  ]) {
    const drive = (sound) => {
      const g = new Simulation(
        [],
        () => {},
        () => {}
      )
      g.load(null)
      g.vehicle()
      for (let i = 0; i < 320 && g.transfer; i++) g.step(idle, dt)
      // Resume the stolen car on a straight with fresh traffic.
      g.load(JSON.stringify({ ...g.state, stars: 0, car: launch }))
      for (let i = 0; i < wait; i++) g.step(idle, dt)
      if (sound) g.toggleSiren()
      // Join the open road at its pace.
      const v = forward(g.car.yaw, speed * 0.8)
      g.car.body.setLinearVelocity({ x: v.x, y: v.z })
      const start = { x: g.car.x, z: g.car.z }
      // A cruiser on the player's tail may ram the car, and does. Nothing else may touch it.
      const strike = g.impact.bind(g)
      let dents = 0
      g.impact = (hit) => {
        const hp = g.car.hp
        strike(hit)
        if (!g.traffic.patrols.includes(hit.a === g.car ? hit.b : hit.a)) dents += hp - g.car.hp
      }
      for (let i = 0; i < frames; i++) g.step(g.car.speed < speed ? power : idle, dt)
      assert.equal(g.siren, sound && 'cruiser', name)
      if (sound) assert.equal(dents, 0, name)
      else if (wait) assert.ok(dents > 5, name + ' / nobody was in the way')
      return distance(start, g.car)
    }
    // The same drive without the siren loses its way in the traffic.
    assert.ok(drive(true) > drive(false) + 6, name)
  }
})

test('A driver brakes visibly on green for the cruiser, then clears the crossing', () => {
  const space = new Physics(),
    t = new Traffic(space)
  const c = t.cars[0],
    patrol = t.watch
  startRoad(c.path, -22, 0, 1, 2, () => 0.9)
  c.cruise = 10
  vehicle(c.actor, c.path, c.cruise)
  vehicle(patrol, { x: 2, z: 40.4, yaw: 0 }, 16)
  let braking = 0
  for (let i = 0; i < 420; i++) {
    t.drive(c, dt, 12 + i * dt, patrol)
    if (c.braking) braking++
    assert.equal(space.step(dt).length, 0)
    if (patrol.z >= 0) assert.ok(c.actor.x < -3.5)
  }
  assert.ok(braking > 50)
  assert.ok(c.actor.x > 15 && c.actor.speed > 9)
})

test('Moving over does not grant civilians permission to run their own red light', () => {
  const space = new Physics(),
    t = new Traffic(space)
  const c = t.cars[0],
    patrol = t.watch
  startRoad(c.path, 0, 45, 0, 2, () => 0.9)
  c.cruise = 10
  vehicle(c.actor, c.path, c.cruise)
  vehicle(patrol, { x: 2, z: 76, yaw: 0 }, 18)
  for (let i = 0; i < 320; i++) {
    t.drive(c, dt, 12 + i * dt, patrol)
    assert.equal(space.step(dt).length, 0)
    assert.ok(c.actor.z > 13)
  }
  assert.ok(c.actor.x > 5 && c.actor.speed < 0.1 && patrol.z < -15)
})

test('The siren never sends a driver into a walker beyond the immediate lane-change box', () => {
  for (const [side, pace] of [
    [2.6, 0],
    [8, 1.3],
  ]) {
    const space = new Physics(),
      t = new Traffic(space)
    const c = t.cars[0],
      patrol = t.watch
    startRoad(c.path, 0, 66, 0, 2, () => 0.9)
    c.cruise = 11
    vehicle(c.actor, c.path, c.cruise)
    vehicle(patrol, { x: 2, z: 103, yaw: 0 }, 17)
    vehicle(t.walkers[0].actor, { x: 2 + side, z: 43, yaw: Math.PI / 2 }, pace)
    for (let i = 0; i < 160; i++) {
      if (i > 35) patrol.seek(0, 0, 10, dt)
      t.drive(c, dt, 1 + i * dt, patrol)
      assert.equal(space.step(dt).length, 0)
      assert.equal(c.path.lane, 2)
    }
    assert.ok(c.actor.z < 41)
  }
})
