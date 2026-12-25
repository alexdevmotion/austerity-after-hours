import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Dacia1100, vehicles } from '../../src/fleet.ts'
import { houseWalls } from '../../src/obstacles.ts'
import { bonusSights, capitalName, frontage, landmarks, sector, sectorPoint } from '../../src/outer-capital.ts'
import { Physics } from '../../src/physics.ts'
import { Simulation } from '../../src/simulation.ts'
import { Traffic } from '../../src/streets/traffic.ts'
import { nearbySquare } from '../../src/streets/squares.ts'
import { distance, local } from '../../src/world.ts'

assert.ok(process.argv[2], 'Pass the exported city.solids JSON as described in docs/city.md')
const city = JSON.parse(readFileSync(process.argv[2], 'utf8'))
assert.ok(city.length)
const solids = [...city, ...houseWalls]
const noop = () => {}
const dt = 1 / 60

// Stage the observer at the signed destinations. Keep every moving
// actor under the same controller and contact solver as the running game.
const space = new Physics(solids)
const traffic = new Traffic(space)
const hero = space.actor('hero')
const frames = 60 * 60
console.log('City solids', city.length)
for (const p of [...Object.values(landmarks), ...Object.values(bonusSights)]) {
  traffic.reset(true)
  hero.reset(p)
  const square = nearbySquare(p)
  const side = sector(p.x, p.z)
  // Sweep a 1.4 m corridor around the two walks, including the narrow
  // spaces between planters, bins and the ends of the benches.
  for (const path of square?.paths ?? []) {
    for (const [i, a] of path.entries()) {
      const b = path[(i + 1) % path.length]
      const hit = space.trace({ ...a, y: 0.72 }, { ...b, y: 0.72 }, 0, (o) => o.person || o.motor, 0.7)
      assert.ok(!hit.actor, p.name + ' / blocked walk ' + i)
    }
  }
  let across = Infinity
  let moving = 0,
    total = 0
  let cars = Infinity,
    people = Infinity,
    contacts = 0
  const previous = new Map()
  for (let f = 0; f < frames; f++) {
    traffic.update(dt, dt * f, hero, 0, false, noop)
    for (const ev of space.step(dt, f * dt)) {
      if (ev.a.motor || ev.b.motor) contacts++
    }
    const active = traffic.cars.map((c) => c.actor).filter((a) => a.active)
    // The places of the historic cars, whichever period car fills them today.
    if (!f)
      assert.equal(
        traffic.roster.street.slice(Dacia1100 - 1).filter((c) => c.actor.active).length,
        7,
        p.name + ' / historic cars'
      )
    cars = Math.min(cars, active.length)
    people = Math.min(people, traffic.walkers.filter((p) => p.actor.active && p.period).length)
    if (square) {
      let visiting = 0
      for (const { actor: a } of traffic.walkers) {
        if (!a.active || distance(a, square.centre) > 36 || Math.max(Math.abs(a.x), Math.abs(a.z)) < 1003) continue
        visiting++
        assert.ok(Math.abs(frontage(side, a) - frontage(side, p)) > 1.8, p.name + ' / central aisle obstructed')
      }
      across = Math.min(visiting, across)
    }
    for (const a of active) {
      const last = previous.get(a)
      if (last && distance(last, hero) < 153) assert.ok(distance(last, a) < 1, p.name + ' / visible car jumped')
      previous.set(a, { x: a.x, z: a.z })
      total++
      if (a.speed > 0.5) moving++
    }
  }
  assert.ok(cars >= 12 && people >= 24, p.name + ' / population dropped')
  assert.ok(moving > total * 0.5, p.name + ' / stalled junction')
  assert.equal(contacts, 0, p.name + ' / unprovoked vehicle contact')
  if (square) assert.ok(across >= 8, p.name + ' / empty plaza')
  let pressure = 0
  for (const angle of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
    traffic.reset(true)
    const eye = { ...p, yaw: p.yaw + angle }
    hero.reset(eye)
    traffic.update(dt, 0, hero, 3, false, noop)
    assert.equal(traffic.dispatch.units.length, 5, p.name + ' / patrol deployment')
    for (const a of traffic.dispatch.units) {
      const along = (eye.x - a.x) * Math.sin(eye.yaw) + (eye.z - a.z) * Math.cos(eye.yaw)
      const cross = Math.abs((a.x - eye.x) * Math.cos(eye.yaw) - (a.z - eye.z) * Math.sin(eye.yaw))
      assert.ok(
        distance(a, eye) > (a.motor ? 155 : 97) || cross > 2 * (along + 10),
        p.name + ' / on-camera patrol'
      )
    }
    if (angle !== 0) continue
    for (let i = 1; i < 540; i++) {
      pressure = Math.max(pressure, traffic.update(dt, i * dt, hero, 3, false, noop))
      space.step(dt, i * dt)
    }
  }
  assert.ok(pressure > 0.55, p.name + ' / inspector could not approach')
  console.log(
    p.name,
    '/',
    cars,
    'cars /',
    people,
    square ? 'walkers (' + across + ' in the square) /' : 'walkers /',
    Math.round((100 * moving) / total) + '% moving / no contacts / patrol arrived'
  )
}

// Only place the pedestrian. Acquire real moving traffic, perform the
// normal F interaction once, then drive and reload the resulting save.
for (let side = 0; side < 4; side++)
  for (const police of [false, true]) {
    const saves = []
    const g = new Simulation(solids, noop, (s) => saves.push(JSON.stringify(s)))
    const ticks = (n = 1, keys = []) => {
      const held = new Set(keys)
      for (let f = 0; f < n; f++) g.step(held, dt)
    }
    g.load(null)
    const entry = { ...sectorPoint(side, 101, 981.5), yaw: Math.PI * 0.5 * (side + 1) }
    g.hero.place(entry)
    g.viewYaw = entry.yaw
    if (police) g.heat(3)
    ticks()
    const pick = police
      ? g.traffic.dispatch.units.find((a) => a.kind === 'car')
      : g.traffic.roster.street[Dacia1100 - 1 + 2 * side].actor
    const name = capitalName[side] + ' / ' + (police ? 'Miliția' : vehicles[pick.style].name)
    assert.ok(pick?.active, name + ' / missing target')
    const approach = { ...local(pick, 0, -12.1), yaw: pick.yaw + Math.PI }
    assert.ok(g.space.fitsPerson(approach, 0, g.hero), name + ' / approach clearance')
    g.hero.place(approach)
    g.viewYaw = approach.yaw
    // A cruiser stops short of a suspect on foot. Walk up while it still rolls.
    for (let f = 0; g.availableCar !== pick && f < 220; f++) ticks(1, police ? ['KeyW'] : [])
    assert.ok(g.availableCar === pick && pick.speed > 0.4, name + ' / approach')
    const speed = pick.speed
    g.vehicle()
    const pull = g.traffic.takeover
    assert.ok(pull?.car === pick && !pull.person.active, name + ' / initiation')
    let elapsed = 0
    while (g.transfer && elapsed++ < 270) ticks()
    assert.ok(g.state.driving && g.car === pick && g.policeCar === police, name + ' / ' + g.toast)
    assert.ok(pick.hp > 98 && pull.person.active && g.state.stars >= (police ? 3 : 2), name + ' / handoff')
    const from = { x: pick.x, z: pick.z }
    // The slowest of these to pull away needs 1.1 s.
    ticks(75, ['KeyW'])
    assert.ok(distance(from, pick) > 1.45, name + ' / drive')
    g.save(g.state)
    const resumed = new Simulation(solids, noop, noop)
    resumed.load(saves.at(-1))
    assert.ok(
      resumed.state.style === pick.style && resumed.state.driving && resumed.policeCar === police,
      name + ' / save'
    )
    assert.ok(distance(pick, resumed.car) < 0.1, name + ' / position')
    console.log(
      name,
      '/',
      Math.round(speed * 3.6),
      'km/h / one F /',
      (elapsed * dt).toFixed(2),
      's / drove and restored'
    )
  }
