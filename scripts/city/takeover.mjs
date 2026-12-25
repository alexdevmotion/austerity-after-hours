import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { houseWalls } from '../../src/obstacles.ts'
import { Simulation } from '../../src/simulation.ts'
import { distance } from '../../src/world.ts'
import { doorPoint } from '../../src/motor.ts'

// Start at the garage and catch the first Tico at the red light outside AFI.
// No repositioning, scripted traffic, or changes to the light cycle.
assert(process.argv[2], 'Pass the exported city.solids JSON as described in docs/city.md')
const solids = JSON.parse(readFileSync(process.argv[2], 'utf8'))
assert(solids.length > 0)
for (const right of [false, true]) {
  const g = new Simulation(
    [...solids, ...houseWalls],
    () => {},
    () => assert.fail('Garage created a checkpoint')
  )
  function step(ticks, ...codes) {
    const keys = new Set(codes)
    for (let i = 0; i < ticks; i++) g.step(keys, 1 / 60)
  }
  g.driveFromGarage(0)
  step(145)
  g.vehicle(new Set(right ? ['ArrowRight'] : []))
  assert.equal(g.transfer.side, right ? 1 : -1)
  step(75)
  assert(!g.state.driving && g.hero.active)
  if (right) {
    // Cross in front of the queue, move alongside the passenger window and
    // turn to face the cabin. The driver is now on the far side.
    step(11, 'ArrowRight')
    step(365, 'ShiftLeft', 'KeyW')
    step(23, 'ShiftLeft', 'KeyD')
    step(71, 'ArrowRight')
  } else {
    // Keep left of the lamp post and the concrete planter on the pavement.
    step(100, 'ShiftLeft', 'KeyW')
    step(20, 'ShiftLeft', 'KeyW', 'KeyA')
    step(222, 'ShiftLeft', 'KeyW')
  }
  const tico = g.availableCar
  assert(tico && tico.style === 7 && !tico.reserved && tico.speed < 0.1)
  assert.equal(g.prompt(), 'F|Take Daewoo Tico')
  assert.equal(distance(g.hero, doorPoint(tico, 1)) < distance(g.hero, doorPoint(tico, -1)), right)
  g.vehicle()
  assert.equal(g.transfer.side, -1)
  if (right) assert(g.transfer.detour)
  const { person } = g.traffic.takeover
  assert(!person.active && !g.state.stars && g.transfer.approaching)
  let time = 0
  while (time++ < 250 && g.traffic.takeover?.phase < 0.5) step(1)
  assert.equal(g.state.stars, 2)
  assert.equal(g.transfer.opening, -1)
  assert(g.traffic.takeover.phase > 0.4 && g.traffic.takeover.phase < 0.7)
  assert(!person.active && !g.hero.active && g.car === g.dacia)
  while (time++ < 295 && g.traffic.takeover) step(1)
  assert(g.car === tico && person.active && person.panic && !g.state.driving)
  assert(distance(person, doorPoint(tico, -1)) > 1)
  while (time++ < 345 && g.transfer) step(1)
  assert(g.state.driving && !g.transfer && !g.traffic.takeover)
  assert.deepEqual(
    g.events.filter((e) => e.type === 'action').map((e) => e.kind),
    ['doorOpen', 'doorShut', 'doorOpen', 'scuffle', 'land', 'doorShut']
  )
  // A 40-hp Tico needs four seconds to 10 m/s.
  step(260, 'ArrowUp')
  assert(g.speed > 10 && g.state.stars >= 2 && g.pursuers.length)
  console.log(
    right ? 'Passenger side /' : 'Driver side /',
    'AFI signal / Daewoo Tico /',
    Math.round(g.speed * 3.6),
    'km/h /',
    g.state.stars,
    'stars /',
    g.pursuers.length,
    'pursuers'
  )
}
