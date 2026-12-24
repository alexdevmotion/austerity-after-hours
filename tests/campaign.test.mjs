import test from 'node:test'
import assert from 'node:assert/strict'
import { Simulation, barrier, holdDuration } from '../src/simulation.ts'
import { garage, sites, distance, pos, race, kiosks, route, start } from '../src/world.ts'
import { stations } from '../src/life/places.ts'
import { stages, next } from '../src/story.ts'
import { Physics } from '../src/physics.ts'
import { advanceRoad, startRoad } from '../src/streets/roads.ts'

function session(blocks = []) {
  const saved = []
  const g = new Simulation(
    blocks,
    () => {},
    (s) => saved.push(JSON.stringify(s)),
    false
  )
  const at = (p) => {
    Object.assign(g.player, p)
    const a = g.state.driving ? g.car : g.hero
    a.place(g.player, +g.state.upstairs)
    g.hero.active = !g.state.driving
  }
  const run = (seconds, ...keys) => {
    const down = new Set(keys)
    for (let i = 0; i < Math.round(60 * seconds); i++) {
      g.step(down, 1 / 60)
    }
  }
  const walk = (p) => {
    g.viewYaw = Math.atan2(g.player.x - p.x, g.player.z - p.z)
    run(distance(p, g.player) / (g.state.stage === 'load' ? 3.3 : 4.1), 'KeyW')
  }
  return { g, s: g.state, at, run, walk, saved }
}

test('Scara B to the dispatch office, including each checkpoint and a return to the street', () => {
  const { g, s, at, run, walk, saved } = session()
  assert.equal(s.stage, 'brief')
  g.interact()
  assert.equal(s.stage, 'brief')
  walk(sites.brief)
  g.interact()
  assert.equal(g.life.panel, 'bill')
  g.life.key('KeyE')
  walk(sites.meter)
  g.interact()
  assert.equal(s.stage, 'load')
  walk(garage)
  g.vehicle()
  assert.equal(s.driving, false)
  run(4)
  assert.equal(s.driving, true)
  run(13.5, 'KeyW')
  assert.equal(s.stage, 'alex')
  g.vehicle()
  assert.ok(s.driving, 'cannot exit at full speed')
  run(10, 'Space')
  g.vehicle()
  run(2)
  assert.equal(s.driving, false)
  at(sites.alex)
  g.interact()
  assert.equal(g.life.panel, 'register')
  g.life.key('Digit1')
  assert.equal(s.stage, 'alex')
  assert.match(g.life.message, /vasele/)
  g.life.key('Digit2')
  at(sites.nicu)
  g.interact()
  assert.equal(s.stage, 'evade')
  assert.equal(s.stars, 3)
  run(20)
  assert.equal(s.stage, 'petition')
  at(stations.neighbour)
  g.interact()
  assert.equal(g.life.panel, 'pipes')
  for (const n of '122211121') g.life.key('Digit' + n)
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
  assert.equal(s.stage, 'desk', 'cannot route the water from the lift')
  walk(sites.desk)
  g.interact()
  assert.equal(g.life.panel, 'valves')
  g.life.key('Digit1')
  assert.equal(s.supply, 'city')
  assert.equal(s.stage, 'free')
  assert.deepEqual(
    saved.map((v) => JSON.parse(v).stage),
    stages.slice(1)
  )
  for (const raw of saved) {
    const restored = session().g
    restored.load(raw)
    const expected = JSON.parse(raw)
    // Saves on the exact centre of a mission NPC must move to free ground.
    assert.ok(distance(restored.state.hero, expected.hero) < 1.55)
    assert.deepEqual({ ...restored.state, hero: expected.hero }, expected)
    if (!expected.driving) assert.ok(restored.space.fitsPerson(restored.hero, restored.hero.floor, restored.hero))
  }
  at(sites.down)
  g.interact()
  assert.equal(s.upstairs, false)
  g.interact()
  assert.equal(s.upstairs, true)
  assert.equal(next('free'), 'free')
})

test('wall and car collision prevent skipping the barricade, a ram opens the gate', () => {
  const { g, s, run, at } = session()
  assert.ok(g.gate.active)
  s.stage = 'gate'
  g.syncStory()
  s.driving = true
  // The boom gives way at 25 km/h, which takes a run-up.
  at({ x: -304, z: 226, yaw: -Math.PI / 2 })
  run(4, 'KeyW')
  assert.equal(s.stage, 'lift')
  assert.ok(s.car.x < barrier.x)
  assert.equal(g.gate.active, false)
  g.interact()
  assert.equal(s.stage, 'lift')
})

test('detention preserves campaign, resets pursuit, costs transmission time', () => {
  const { g, s } = session()
  s.stage = 'hold'
  s.stars = 4
  s.signal = 15
  for (let i = 0; i < 435; i++) g.respond(1 / 60, 1, [g.player])
  assert.equal(s.signal, 5)
  assert.equal(s.stage, 'hold')
  assert.equal(s.stars, 4)
  assert.equal(g.pressure, 0)
  assert.ok(g.grace > 8)
  s.stage = 'gate'
  g.recover(true)
  assert.equal(s.stars, 5)
})

test('meter recovery, relay progress, circuit finish and cancellation', () => {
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
  run(2)
  assert.equal(g.raceIndex, -1)
  assert.equal(s.best, time)
})

test('a damaged checkpoint returns to the home street in the same chapter', () => {
  const { g, s } = session()
  for (const [raw, stage] of [
    ['{', 'brief'],
    [null, 'brief'],
    [JSON.stringify({ ...s, stage: 'credits' }), 'brief'],
    [JSON.stringify({ ...s, stage: 'escape', stars: -1 }), 'escape'],
    [JSON.stringify({ ...s, stage: 'petition', car: {} }), 'petition'],
    // The desk is upstairs, so the chapter resumes at the lift.
    [JSON.stringify({ ...s, stage: 'desk' }), 'lift'],
    [JSON.stringify({ ...s, stage: 'free', hero: {} }), 'free'],
  ]) {
    g.load(raw)
    assert.equal(g.state.stage, stage)
    assert.equal(g.state.upstairs, false)
    assert.equal(g.state.stars, 0)
    assert.deepEqual(g.state.car, { ...garage, yaw: 0 })
    assert.equal(g.state.supply, stage === 'free' ? 'city' : undefined)
    if (stage !== 'free') assert.ok(g.target)
  }
  const done = { ...s, stage: 'free', supply: 'block', hacked: [4, 1, 1, 'x', 99], hero: {} }
  g.load(JSON.stringify(done))
  assert.equal(g.state.supply, 'block')
  assert.deepEqual(g.state.hacked, [1, 4])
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
  const space = new Physics()
  space.actor('tram', { x: 0, z: 100, yaw: Math.PI / 2 })
  const dacia = space.actor('dacia')
  assert.equal(space.canSpawn(dacia, { x: 6, z: 100, yaw: 0 }), false)
  assert.equal(space.canSpawn(dacia, { x: 0, z: 105, yaw: 0 }), true)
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
