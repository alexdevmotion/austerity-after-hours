import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { houseWalls } from '../../src/obstacles.ts'
import { Physics } from '../../src/physics.ts'
import { Simulation } from '../../src/simulation.ts'
import { garageOrder } from '../../src/fleet.ts'
import { doorClear, doorPoint, Transfer } from '../../src/motor.ts'
import { booth, jobs, offices, stops, tapes } from '../../src/plan/districts.ts'
import { distance, garage, kiosks, sites, start, street } from '../../src/world.ts'

// The renderer builds collision geometry alongside each mesh in the browser.
// Read that actual build instead of reproducing its procedural layout in Node.
const file = process.argv[2]
assert(file, 'See docs/city.md for how to export the city solids JSON from a dev build')
const solids = JSON.parse(readFileSync(file, 'utf8'))
assert(Array.isArray(solids) && solids.length > 0, 'Expected a non-empty window.game.city.solids array')
for (const b of solids) {
  const shape = [b.x, b.z, b.w, b.d, b.yaw ?? 0, b.height ?? 60]
  assert(shape.every(Number.isFinite) && b.w > 0 && b.d > 0 && (b.height ?? 60) > 0, JSON.stringify(b))
}
const space = new Physics([...solids, ...houseWalls])
let samples = 0
function lane(x, z, yaw) {
  // A slightly wider footprint than the Dacia leaves steering margin.
  assert(space.fits({ x, z }, 1.9, 4.52, yaw, false, 0), `Lane blocked at (${x}, ${z}) yaw ${yaw}`)
  samples++
}
for (let center = -400; center <= 400; center += 100)
  for (const offset of [-5.6, -2, 2, 5.6])
    for (let u = -402; u <= 402; u += 0.5) {
      lane(center + offset, u, 0)
      lane(u, center + offset, Math.PI / 2)
    }
for (let u = 0; u <= 30; u += 0.5) lane(garage.x, garage.z - u, 0)
console.log(`${solids.length} city solids + ${houseWalls.length} fixed obstacles. ${samples} lane probes clear.`)

// Local flood fill allows walking around poles and wrecks. Stop next to the
// target, since kiosks and terminals occupy the interaction point themselves.
function approach(name, from, to, floor = 0) {
  const queue = [[0, 0]]
  const seen = new Set()
  for (let i = 0; i < queue.length; i++) {
    const [u, v] = queue[i]
    const key = u + ',' + v
    if (seen.has(key) || Math.max(Math.abs(u), Math.abs(v)) > 80) continue
    seen.add(key)
    const p = { x: from.x + u * 0.4, z: from.z + v * 0.4 }
    if (!space.fitsPerson(p, floor)) continue
    if (distance(p, to) < 1.6) {
      const hit = space.trace({ ...p, y: 1.25 }, { ...to, y: 1.25 }, floor, (a) => distance(a, to) < 0.7)
      if (!hit.actor) return
    }
    queue.push([u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1])
  }
  assert.fail(`No walkable approach to ${name} from (${from.x}, ${from.z}) on floor ${floor}`)
}
approach('Mara', start, sites.brief)
approach('server', sites.brief, sites.server)
approach('Dacia', start, garage)
for (const key of ['alex', 'nicu', 'tower', 'gate']) approach(key, street(sites[key]), sites[key])
approach('lift', sites.gate, sites.lift)
approach('reception', sites.down, sites.desk, 1)
kiosks.forEach((point, i) => approach('kiosk ' + (i + 1), street(point), point))
console.log(`All story approaches and ${kiosks.length} kiosks reachable through static geometry.`)
assert(space.fitsPerson(booth, 0), 'Projectionist would intersect a wall')
approach('Cinema Popular', street(booth), booth)
for (const tape of tapes) {
  assert(space.fitsPerson(tape.near, 0), 'Search marker inside geometry / ' + tape.label)
  approach(tape.label, tape.near, tape)
}
for (const id of jobs) {
  const { goal, label } = offices[id]
  approach(label, street(goal), goal)
}
console.log(`${tapes.length} tapes and ${jobs.length} jobs accessible from their public routes.`)
const g = new Simulation(
  [...solids, ...houseWalls],
  () => {},
  () => assert.fail('Garage created a checkpoint')
)
for (const style of garageOrder) {
  for (const id of jobs) {
    g.driveFromGarage(style, 'Sunset', id)
    const tag = style + ' / ' + id
    assert(distance(g.player, offices[id].goal) < 0.05, tag + ' moved at spawn')
    assert(doorClear(g.space, g.hero, g.car, -1) || doorClear(g.space, g.hero, g.car, 1), tag + ' stuck')
    assert.equal(g.plan.nearby, id, tag)
    g.interact()
    assert.equal(g.plan.ride?.id ?? g.plan.panel?.kind, id, tag)
    g.plan.cancel()
  }
  const neighbour = g.space.actor('walker')
  for (const [i, s] of stops.entries()) {
    const car = g.car
    const point = { ...s.at, yaw: i % 2 ? Math.PI : -Math.PI / 2 }
    const tag = style + ' / taxi bay ' + (i + 1)
    neighbour.active = false
    assert(g.space.canSpawn(car, point), tag + ' blocked')
    car.place(point)
    assert(doorClear(g.space, neighbour, car, 1), tag + ' passenger door blocked')
    assert(g.space.fitsPerson(doorPoint(car, 1), 0, neighbour), tag + ' no exit')
    if (i === stops.length - 1) continue
    neighbour.reset({ ...s.stand, yaw: point.yaw })
    assert(Transfer.plan(g.space, neighbour, car, true, 'passenger'), tag + ' no route from kerb')
  }
  neighbour.active = false
}
console.log(
  `${jobs.length * garageOrder.length} direct starts and ${stops.length * garageOrder.length} passenger stops clear.`
)
