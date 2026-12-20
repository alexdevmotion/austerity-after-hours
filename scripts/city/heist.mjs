import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Simulation } from '../../src/simulation.ts'
import { houseWalls } from '../../src/obstacles.ts'
import { distance, kiosks, sites, start } from '../../src/world.ts'
import { routes, stations } from '../../src/life/places.ts'
import { fountainStops, riverZ } from '../../src/city/riverPath.ts'

const file = process.argv[2]
assert(file, 'Pass the city.solids JSON exported by the running game')
const g = new Simulation(
  [...JSON.parse(readFileSync(file, 'utf8')), ...houseWalls],
  () => {},
  () => {}
)
const jog = new Set(['KeyW'])
const run = new Set(['KeyW', 'ShiftLeft'])

// Start at a saved doorway or a street. Follow the floating marker on every
// tick, including the hand-off from indoor directions to the street network.
function follow(stage, from, goal, done, seconds, supply) {
  g.load(null)
  const hero = { ...g.state.hero, ...from }
  g.load(JSON.stringify({ ...g.state, hero, stage, supply }))
  if (supply) g.waypoint = goal
  let steps = 0
  while (!done() && steps < seconds * 60) {
    const path = g.life.walkRoute(goal)
    const marker = path?.length > 2 ? path[1] : goal
    g.viewYaw = Math.atan2(g.player.x - marker.x, g.player.z - marker.z)
    g.step(distance(g.player, marker) > 2.65 ? run : jog, 1 / 60)
    steps++
  }
  assert(done(), stage + ' lost at ' + [g.player.x, g.player.z] + ' on the way to ' + [goal.x, goal.z])
  assert.equal(g.state.stage, stage)
  assert(!g.hero.down)
  return steps
}

const reached = () => g.onTask
const overland = follow('petition', { x: 51, z: -350 }, stations.neighbour, reached, 230)
console.log('Service yard to Scara B', overland, 'ticks')
const entrance = follow('petition', routes.line.hero, stations.neighbour, reached, 12)
g.interact()
assert.equal(g.life.panel, 'pipes')
for (const n of '122211121') g.life.key(n === '1' ? 'ArrowLeft' : 'ArrowRight')
assert.equal(g.state.stage, 'tower')
assert.equal(g.life.connection?.key, 'afi')
console.log('Scara B', entrance, 'ticks, three floors signed')
for (const from of [stations.neighbour, start]) {
  const ticks = follow('tower', from, sites.tower, reached, 230)
  g.interact()
  assert.equal(g.tuning, 0)
  console.log((from === start ? 'AFI stop' : 'Anica') + ' to TVR', ticks, 'ticks')
}

// The five-star pursuit is exercised in playthrough.mjs. This walk isolates
// the route out of the fenced broadcasting yard with civilian traffic.
const yard = follow('gate', { x: -157, z: -142 }, sites.gate, reached, 150)
assert.match(g.prompt(), /^E\|Rip off/)
console.log('TVR yard to Ministry', yard, 'ticks')

for (const point of fountainStops) {
  const bank = Math.sign(point.z - riverZ(point.x))
  const from = { x: Math.round(point.x / 100) * 100, z: point.z + 2 * bank }
  follow('free', from, point, () => g.prompt().startsWith('E|Warm up'), 15, 'city')
  g.interact()
  assert.equal(g.life.energy, g.time + 60)
  assert.equal(g.hero.immersion, 0)
}
for (const point of kiosks) {
  const x = Math.round(point.x / 100) * 100,
    z = Math.round(point.z / 100) * 100
  const from = Math.abs(point.x - x) < Math.abs(point.z - z) ? { x, z: point.z } : { x: point.x, z }
  follow('free', from, point, () => g.prompt().startsWith('E|Pirate'), 15, 'block')
  g.interact()
  assert.deepEqual(g.state.hacked, [kiosks.indexOf(point)])
}
console.log(fountainStops.length, 'dry fountain approaches and', kiosks.length, 'radio relays')
