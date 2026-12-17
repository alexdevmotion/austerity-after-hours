import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Dacia1100, Skoda, vehicles } from '../../src/fleet.ts'
import { houseWalls } from '../../src/obstacles.ts'
import { orbitalLength, orbitalRoad, outerStops } from '../../src/outer.ts'
import { Simulation } from '../../src/simulation.ts'
import { distance, local } from '../../src/world.ts'

// Use the same exported static geometry as the city replays. Stage only the
// pedestrian. The live route supplies the car, driver, lane, speed and brakes.
assert(process.argv[2], 'Pass the exported city.solids JSON as described in docs/city.md')
const city = JSON.parse(readFileSync(process.argv[2], 'utf8'))
assert.ok(city.length)
const solids = [...city, ...houseWalls]
for (let id = Dacia1100; id <= Skoda; id++) {
  const region = (id - Dacia1100) % outerStops.length
  const stop = orbitalRoad((orbitalLength / outerStops.length) * region, 9.3)
  const name = vehicles[id].name
  const saves = []
  const g = new Simulation(
    solids,
    () => {},
    (s) => saves.push(JSON.stringify(s))
  )
  const ticks = (n = 1, codes = []) => {
    const keys = new Set(codes)
    for (let i = 0; i < n; i++) g.step(keys, 1 / 60)
  }
  g.load(null)
  g.hero.place(stop)
  g.viewYaw = stop.yaw
  ticks()
  const target = g.traffic.cars[id - 1].actor
  assert.ok(target.active && target.style === id && target.speed > 5, name + ' traffic')
  const pedestrian = { ...local(target, 0, -12.1), yaw: target.yaw + Math.PI }
  g.hero.place(pedestrian)
  g.viewYaw = pedestrian.yaw
  for (let i = 0; i < 150 && g.availableCar !== target; i++) ticks()
  assert.ok(g.availableCar === target, name + ' in range')
  const speed = target.speed
  g.vehicle()
  const pull = g.traffic.takeover
  assert.ok(pull && pull.car === target && !pull.person.active, name + ' occupied')
  let elapsed = 0
  while (g.transfer && elapsed < 300) {
    ticks()
    elapsed++
  }
  assert.ok(g.state.driving && g.car === target && target.reserved, name + ' / ' + g.toast)
  assert.ok(g.state.stars >= 2 && !g.policeCar)
  const from = { x: target.x, z: target.z }
  ticks(80, ['KeyW'])
  assert.ok(distance(from, g.car) > 1, name + ' handoff')
  g.save(g.state)
  const resumed = new Simulation(
    solids,
    () => {},
    () => {}
  )
  resumed.load(saves.at(-1))
  assert.ok(resumed.state.style === id && resumed.state.driving && !resumed.policeCar, name + ' restored')
  assert.ok(distance(g.car, resumed.car) < 0.1, name + ' checkpoint')
  console.log(
    outerStops[region].name,
    '/',
    name,
    '/',
    Math.round(speed * 3.6),
    'km/h on approach /',
    (elapsed / 60).toFixed(2),
    's to control / checkpoint restored'
  )
}
