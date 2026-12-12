import test from 'node:test'
import assert from 'node:assert/strict'
import { Simulation, barrier, holdDuration } from '../src/simulation.ts'
import { garage, sites, distance, pos, race, kiosks, blocked, carBlocked, route, start } from '../src/world.ts'
import { stages, next } from '../src/story.ts'
import { advanceRoad, startRoad, collisionOffset } from '../src/streets/roads.ts'

function session(blocks = []) {
  const saved = []
  const g = new Simulation(
    blocks,
    () => {},
    (s) => saved.push(JSON.stringify(s)),
    () => {}
  )
  const at = (p) => Object.assign(g.player, p)
  const run = (seconds, ...keys) => {
    const down = new Set(keys)
    for (let i = 0; i < Math.round(60 * seconds); i++) {
      g.step(down, 1 / 60)
      g.respond(1 / 60, 0, 0, [])
    }
  }
  const walk = (p) => {
    g.viewYaw = Math.atan2(g.player.x - p.x, g.player.z - p.z)
    run(distance(p, g.player) / (g.state.stage === 'load' ? 3.3 : 4.1), 'KeyW')
  }
  return { g, s: g.state, at, run, walk, saved }
}

test('AFI Park 1 to liberation, including each checkpoint and a return to the street', () => {
  const { g, s, at, run, walk, saved } = session()
  assert.equal(s.stage, 'brief')
  g.interact()
  assert.equal(s.stage, 'brief')
  walk(sites.brief)
  g.interact()
  walk(sites.server)
  g.interact()
  assert.equal(s.stage, 'load')
  walk(garage)
  g.vehicle()
  assert.equal(s.driving, true)
  run(8.5, 'KeyW')
  assert.equal(s.stage, 'alex')
  g.vehicle()
  assert.ok(s.driving, 'cannot exit at full speed')
  run(3, 'Space')
  g.vehicle()
  assert.equal(s.driving, false)
  at(sites.alex)
  g.interact()
  at(sites.nicu)
  g.interact()
  assert.equal(s.stage, 'evade')
  assert.equal(s.stars, 3)
  run(20)
  assert.equal(s.stage, 'tower')
  at(sites.tower)
  g.interact()
  g.interact()
  assert.equal(g.tuning, 0, 'a missed lock should not advance')
  for (let n = 0; n < 3; n++) {
    let limit = 300
    while (Math.abs(g.dial - g.frequency[n]) > 0.04 && --limit) run(1 / 60)
    assert.ok(limit > 0)
    g.interact()
  }
  assert.equal(s.stage, 'hold')
  run(6)
  at(start)
  run(1)
  assert.ok(s.signal > 0 && s.signal < 6)
  at(sites.tower)
  run(holdDuration)
  assert.equal(s.stars, 5)
  assert.equal(s.stage, 'gate')
  at(sites.gate)
  g.interact()
  assert.equal(s.stage, 'lift')
  assert.equal(s.upstairs, false)
  assert.equal(s.stars, 0)
  at(sites.lift)
  g.interact()
  assert.equal(s.upstairs, true)
  assert.equal(s.stage, 'desk')
  g.interact()
  assert.equal(s.stage, 'desk', 'cannot restore power from the lift')
  walk(sites.desk)
  g.interact()
  assert.equal(s.stage, 'free')
  assert.deepEqual(
    saved.map((v) => JSON.parse(v).stage),
    stages.slice(1)
  )
  for (const raw of saved) {
    const restored = session().g
    restored.load(raw)
    assert.deepEqual(restored.state, JSON.parse(raw))
  }
  at(sites.down)
  g.interact()
  assert.equal(s.upstairs, false)
  g.interact()
  assert.equal(s.upstairs, true)
  assert.equal(next('free'), 'free')
})

test('wall and car collision prevent skipping the barricade, ram opens for foot only', () => {
  const { g, s, run } = session()
  assert.ok(blocked(barrier, 0.25, g.walls))
  s.stage = 'gate'
  s.driving = true
  s.car = { x: -296, z: 226, yaw: -Math.PI / 2 }
  run(2, 'KeyW')
  assert.equal(s.stage, 'lift')
  assert.ok(s.car.x < barrier.x)
  assert.equal(blocked(barrier, 0.32, g.walls), false)
  assert.equal(carBlocked(barrier, 0, g.cars), true)
  g.interact()
  assert.equal(s.stage, 'lift')
})

test('detention preserves campaign, resets pursuit, costs transmission time', () => {
  const { g, s } = session()
  s.stage = 'hold'
  s.stars = 4
  s.signal = 15
  for (let i = 0; i < 435; i++) g.respond(1 / 60, 0, 1, [g.player])
  assert.equal(s.signal, 5)
  assert.equal(s.stage, 'hold')
  assert.equal(s.stars, 4)
  assert.equal(g.pressure, 0)
  assert.ok(g.grace > 8)
  s.stage = 'gate'
  g.recover(true)
  assert.equal(s.stars, 5)
})

test('server recovery, relay progress, circuit finish and cancellation', () => {
  const { g, s, at, run } = session()
  s.stage = 'load'
  at(sites.alex)
  g.recover()
  assert.ok(distance(g.player, s.car) < 13)
  s.stage = 'free'
  s.stars = 3
  at(kiosks[0])
  g.interact()
  g.interact()
  assert.deepEqual(s.hacked, [0])
  assert.equal(s.stars, 1)
  s.driving = true
  at(race[0])
  g.interact()
  assert.equal(g.raceIndex, 1)
  for (const cp of race.slice(1)) {
    at(cp)
    run(0.2)
  }
  assert.equal(g.raceIndex, -1)
  assert.ok(s.best > 0)
  const time = s.best
  g.interact()
  g.vehicle()
  assert.equal(g.raceIndex, -1)
  assert.equal(s.best, time)
})

test('saved data has bounded stars, valid positions and a consistent floor', () => {
  const { g, s } = session()
  for (const raw of [
    '{',
    null,
    JSON.stringify({ ...s, stage: 'desk' }),
    JSON.stringify({ ...s, stars: -1 }),
    JSON.stringify({ ...s, car: {} }),
  ]) {
    g.load(raw)
    assert.equal(g.state.stage, 'brief')
    assert.equal(g.state.stars, 0)
    assert.deepEqual(g.state.car, { ...garage, yaw: 0 })
  }
})

test('GPS remains on public streets between the access points for every mission and relay', () => {
  const list = [...Object.values(sites), ...kiosks, ...race, pos(408, 408), pos(-407, 133)]
  for (const a of list)
    for (const b of list) {
      const path = route(a, b, 0.2)
      assert.deepEqual(path[0], a)
      assert.deepEqual(path.at(-1), b)
      for (let i = 2; i < path.length - 1; i++) {
        const p = path[i - 1],
          q = path[i]
        assert.ok((p.x === q.x && p.x % 100 === 0) || (p.z === q.z && p.z % 100 === 0))
        assert.ok(Math.max(Math.abs(q.x), Math.abs(q.z)) <= 411)
      }
    }
})

test('traffic follows connected streets across city edges, tram uses its actual footprint', () => {
  const car = { junction: pos(0, 0) }
  let seed = 339
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  startRoad(car, -295, 232, 0, 5.6, rand)
  for (let i = 0; i < 40000; i++) {
    advanceRoad(car, 0.3, rand)
    assert.ok(Math.max(Math.abs(car.x), Math.abs(car.z)) < 408)
  }
  const tram = { x: 0, z: 100, yaw: Math.PI / 2 }
  assert.ok(collisionOffset({ x: 6, z: 100, yaw: 0 }, tram, 2.6, 13))
  assert.equal(collisionOffset({ x: 0, z: 105, yaw: 0 }, tram, 2.6, 13), null)
})

test('head-on and oblique impacts separate the chassis, a direct hit rebounds', () => {
  const { s, g } = session()
  s.driving = true
  s.car = { x: 2, z: 342, yaw: 0 }
  for (const angle of [0, 0.5, 1.2, Math.PI]) {
    g.speed = 25
    const van = { x: s.car.x, z: s.car.z - (angle === Math.PI ? 4.12 : 2.8), yaw: angle }
    const push = collisionOffset(s.car, van, 2, 4.96)
    assert.ok(push)
    g.respond(1 / 60, 0.5, 0, [], push)
    assert.equal(collisionOffset(s.car, van, 2, 4.96), null)
    if (angle === Math.PI) assert.ok(g.speed < 0)
  }
})

test('calling a car from its parking lane never moves Ilie or traps him inside the chassis', () => {
  const { g, s, at } = session()
  for (const p of [pos(-205.7, 140), pos(33, -305.7), pos(205.7, 405), pos(-198, 5.7)]) {
    at(p)
    g.recover()
    assert.equal(s.hero.x, p.x)
    assert.equal(s.hero.z, p.z)
    assert.ok(distance(s.car, s.hero) > 2.5)
    assert.ok(g.nearCar)
  }
})
