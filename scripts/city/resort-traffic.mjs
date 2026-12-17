import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Dacia1310 } from '../../src/fleet.ts'
import { stations } from '../../src/life/places.ts'
import { coast, resortTrack } from '../../src/litoral.ts'
import { houseWalls } from '../../src/obstacles.ts'
import { capitalRoad, resortLoops } from '../../src/outer-capital.ts'
import { Physics } from '../../src/physics.ts'
import { Simulation } from '../../src/simulation.ts'
import { footway } from '../../src/streets/capital.ts'
import { nearbySquare } from '../../src/streets/squares.ts'
import { Traffic } from '../../src/streets/traffic.ts'
import { offCamera } from '../../src/streets/visibility.ts'
import { angle, distance } from '../../src/world.ts'

assert.ok(process.argv[2], 'Pass the exported city.solids JSON as described in docs/city.md')
const city = JSON.parse(readFileSync(process.argv[2], 'utf8'))
for (const desk of [coast.hotel, coast.lakeDesk, coast.seaDesk])
  assert.ok(
    city.some((p) => distance(p, desk) < 5),
    'Export geometry with Hotel Forum and both boat kiosks'
  )
for (const side of [-1, 1]) {
  const rail = 984 + side * 10.34
  for (const p of [
    { x: rail, z: 548.5 },
    { x: 548.5, z: rail },
  ])
    assert.ok(
      city.some((b) => distance(b, p) < 1),
      'Export geometry with the causeway railings'
    )
}
const solids = [...city, ...houseWalls]
const space = new Physics(solids)
const dt = 1 / 60
const noop = () => {}
const location = (a) => [a.x.toFixed(1), a.z.toFixed(1)].join(',')

// Check both sides of each bend with a full bus and both edges of each
// pedestrian stream. Include the two long bridge decks and their railings.
let checked = 0
const clear = (p, walk) => {
  assert.ok(space.fits(p, walk ? 1.05 : 2.6, walk ? 1.05 : 10, p.yaw, walk, 0), 'blocked at ' + location(p))
  checked++
}
for (const lane of [-8.56, -8.05, -2.5, 2.5, 8.05, 8.56]) {
  const walk = Math.abs(lane) > 4
  for (const loop of resortLoops)
    for (let m = 0; m < loop.length; m += 0.5) clear((walk ? footway : capitalRoad)(loop, m, lane), walk)
  for (let m = 400; m <= 690; m += 0.5) {
    clear({ x: 984 + lane, z: m, yaw: 0 }, walk)
    clear({ x: m, z: 984 + lane, yaw: Math.PI * 0.5 }, walk)
  }
}
for (const z of [757, 894, 1032]) {
  const square = nearbySquare({ x: 1056, z })
  assert.equal(square?.paths.length, 2)
  for (const path of square.paths) {
    for (const [i, a] of path.entries()) {
      const b = path[(i + 1) % path.length]
      const hit = space.trace({ ...a, y: 0.62 }, { ...b, y: 0.62 }, 0, noop, 0.67)
      assert.ok(!hit.actor, 'obstructed promenade at ' + location(a))
    }
  }
}
console.log(
  city.length,
  'city solids +',
  houseWalls.length,
  'house walls,',
  checked,
  'road and footway samples, 6 promenade walks'
)

const stops = {
  arrival: coast.arrival,
  radio: coast.radio,
  lakeDesk: coast.lakeDesk,
  seaDesk: coast.seaDesk,
  obelisk: coast.pickUp,
  beach: stations.beach,
  hotel: coast.hotel,
  dance: coast.dance,
  board: coast.board,
  promenade: { x: 1085, z: 1000 },
  crossing: { x: 803, z: 975 },
  south: { x: 976.2, z: 535, yaw: Math.PI },
  east: { x: 535, z: 991.8, yaw: -Math.PI * 0.5 },
}
const traffic = new Traffic(space)
const hero = space.actor('hero')
const actors = [...traffic.cars, ...traffic.walkers].map(({ actor }) => actor)
for (const [name, p] of Object.entries(stops)) {
  traffic.reset(true)
  hero.reset({ yaw: 0, ...p })
  let moving = 0,
    total = 0,
    cars = Infinity,
    people = Infinity,
    wait = 0
  const previous = new Map()
  for (let f = 0; f < 60 * 60; f++) {
    hero.walk(hero.yaw, 0, dt)
    traffic.update(dt, dt * f, hero, 0, false, noop)
    let motor = 0,
      walk = 0
    for (const a of actors) {
      if (!a.active) {
        previous.delete(a)
        continue
      }
      const last = previous.get(a)
      if (f > 2 && (!last || distance(last, a) > 2))
        assert.ok(offCamera(hero, a, a.motor), name + ' visible respawn at ' + location(a))
      assert.ok(a.immersion < 0.1, name + ' wet traffic at ' + location(a))
      const idle = a.speed < 0.34 ? (last?.idle ?? 0) + dt : 0
      previous.set(a, { x: a.x, z: a.z, idle })
      if (a.motor) {
        total++
        motor++
        if (a.speed > 1.3) moving++
        wait = Math.max(wait, idle)
      } else walk++
    }
    cars = Math.min(cars, motor)
    people = Math.min(people, walk)
    for (const { a, b } of space.step(dt, dt * f))
      assert.ok(
        !a.motor && !b.motor && a.kind !== 'wall' && b.kind !== 'wall',
        name + ' collision at ' + location(a) + ' / ' + location(b)
      )
  }
  assert.ok(cars >= 4 && people >= 8, name + ' empty streets')
  assert.ok(moving > total * 0.5 && wait < 22, name + ' traffic stopped for ' + wait.toFixed(1) + 's')
  console.log(
    name,
    cars,
    'cars,',
    people,
    'walkers,',
    Math.round((moving * 100) / total) + '% driving, longest wait',
    wait.toFixed(1) + 's'
  )
}

// Staged three-star reports from four view angles per stop. Each deployment
// must enter from out of view. Cars cover the avenues, inspectors walk in.
let slowest = 0
for (const [name, p] of Object.entries(stops))
  for (const rot of [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5]) {
    traffic.reset(true)
    hero.reset({ ...p, yaw: angle((p.yaw || 0) + rot) })
    let first = Infinity
    for (let f = 0; f < 12 * 60; f++) {
      hero.walk(hero.yaw, 0, dt)
      traffic.update(dt, f * dt, hero, 3, false, noop)
      const { units } = traffic.dispatch
      if (!f) {
        assert.equal(units.length, 5, name + ' dispatch')
        assert.ok(
          units.every((a) => offCamera(hero, a, a.motor)),
          name + ' visible deployment'
        )
      }
      for (const a of units) {
        if (a.person && distance(a, hero) < 2.8) first = Math.min(first, f * dt)
        if (a.motor && p.x > 1000)
          assert.ok(resortTrack(a.x, a.z) < 6, name + ' cruiser left road at ' + location(a))
      }
      for (const { a, b } of space.step(dt, dt * f))
        assert.ok(
          !(a.motor && units.includes(a)) && !(b.motor && units.includes(b)),
          name + ' cruiser collision at ' + location(a)
        )
    }
    assert.ok(first < 11, name + ' no inspector, yaw ' + hero.yaw.toFixed(2))
    slowest = Math.max(slowest, first)
  }
console.log(Object.keys(stops).length * 4, 'patrol approaches, longest response', slowest.toFixed(1) + 's')

// Only the alert is staged. Walk from the holiday counter to the TX, board
// via the offered door and escape towards Universitate using driving keys.
const g = new Simulation(solids, noop, () => assert.fail('Overwrote story'))
const step = (frames, ...keys) => {
  const held = new Set(keys)
  for (let i = 0; i < frames; i++) g.step(held, dt)
}
g.driveFromGarage(Dacia1310, 'Sunset', 'sea')
step(2)
step(72, 'ShiftLeft', 'KeyA', 'KeyS')
step(123, 'ShiftLeft', 'KeyA')
step(10)
step(48, 'ArrowLeft')
assert.equal(g.prompt(), 'F|Drive Dacia 1310 TX')
g.vehicle()
step(202)
assert.ok(g.state.driving && g.car.style === Dacia1310)
g.heat(5)
let gate = false,
  slipped = false,
  search = false,
  peak = 0,
  f = 0
const gas = new Set(['ArrowUp']),
  brake = new Set(['Space'])
for (; f < 30 * 60; f++) {
  g.step(g.car.z > 300 ? gas : brake, dt)
  if (!gate && g.traffic.dispatch.intercept) {
    assert.ok(distance(g.car, g.traffic.dispatch.intercept) > 160, 'roadblock appeared in front of the player')
    gate = true
  }
  slipped ||= g.traffic.dispatch.slipped
  search ||= g.searching
  peak = Math.max(peak, g.speed)
  assert.ok(
    g.state.driving && g.state.health === 100 && g.state.integrity === 100 && g.car.immersion === 0,
    'escape failed at ' + location(g.player)
  )
  if (g.car.z < 336 && !g.state.stars) break
}
assert.ok(g.car.z < 336 && gate && slipped && search, 'did not clear a roadblock and escape')
assert.equal(g.state.stars, 0)
console.log(
  'Five stars cleared in',
  (f * dt).toFixed(1) + 's,',
  Math.round(peak * 3.6),
  'km/h, clean roadblock, health and integrity 100'
)
