import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Dacia1310 } from '../../src/fleet.ts'
import { readOuting, resumeOuting, saveOuting } from '../../src/life/outing.ts'
import { routes } from '../../src/life/places.ts'
import { houseWalls } from '../../src/obstacles.ts'
import { Simulation } from '../../src/simulation.ts'
import { distance } from '../../src/world.ts'

// Start outside the B.T.T. counter and take the normal route to the kerb.
// No actor placement, traffic changes or direct steering of physics bodies.
assert(process.argv[2], 'Pass the exported city.solids JSON as described in docs/city.md')
const city = JSON.parse(readFileSync(process.argv[2], 'utf8'))
assert.ok(
  city.some((b) => distance(b, routes.sea.hero) < 10),
  'Export geometry with the B.T.T. counter'
)
const create = () =>
  new Simulation(
    [...city, ...houseWalls],
    () => {},
    () => assert.fail('Overwrote story')
  )
const g = create()
const step = (n, ...keys) => {
  const held = new Set(keys)
  for (let i = 0; i < n; i++) g.step(held, 1 / 60)
}
g.driveFromGarage(routes.sea.style, 'Sunset', 'sea')
g.onOuting = saveOuting(g, () => true)
assert.equal(g.car.style, Dacia1310)
assert.ok(!g.state.driving && distance(g.hero, g.car) > 20)
step(2)
step(72, 'ShiftLeft', 'KeyA', 'KeyS')
step(123, 'ShiftLeft', 'KeyA')
step(10)
step(48, 'ArrowLeft')
assert.equal(g.prompt(), 'F|Drive Dacia 1310 TX')
const range = distance(g.hero, g.car)
g.vehicle()
assert.equal(g.transfer?.side, 1)
let ticks = 0
while (g.transfer && ticks < 180) {
  step(1)
  ticks++
}
assert.ok(g.state.driving && g.car.style === Dacia1310, g.toast)
// The approach, seat change and settling at idle take a little over three seconds together.
step(202 - ticks)
const start = { x: g.car.x, z: g.car.z }
step(275, 'ArrowUp')
const kmh = Math.round(3.6 * g.speed)
assert.ok(kmh > 110 && g.state.integrity === 100, 'Unobstructed run to the crossing')
g.vehicle()
assert.ok(!g.transfer && g.state.driving, 'Unsafe dismount at speed')
step(160, 'Space')
assert.ok(g.speed < 0.1)
const metres = distance(g.car, start)
assert.ok(metres > 100 && metres < 145)
g.vehicle(new Set(['ArrowRight']))
step(90)
assert.ok(!g.state.driving && g.hero.x > g.car.x && g.availableCar === g.car)
g.vehicle()
step(100)
assert.ok(g.state.driving && g.car.style === Dacia1310 && g.state.integrity === 100)
g.save(g.state)
const bookmark = readOuting()
assert.ok(bookmark && bookmark.start === 'sea' && bookmark.cab)
const next = create()
resumeOuting(next, bookmark)
assert.ok(next.state.driving && !next.policeCar && next.car.style === Dacia1310)
assert.ok(distance(next.car, g.car) < 0.1)
console.log(
  `Costinești / F from ${range.toFixed(1)} m / ${(ticks / 60).toFixed(2)} s to seat / ${kmh} km/h / ${metres.toFixed(1)} m / exit, re-entry and checkpoint restored`
)
