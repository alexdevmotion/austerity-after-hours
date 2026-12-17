import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { houseWalls } from '../../src/obstacles.ts'
import { Simulation } from '../../src/simulation.ts'
import { stations } from '../../src/life/places.ts'
import { footpath } from '../../src/life/footpath.ts'
import { Pocket } from '../../src/life/pocket.ts'
import { doorPoint } from '../../src/motor.ts'
import { distance } from '../../src/world.ts'
import { driver } from './driver.mjs'
import { peco } from '../../src/peco-site.ts'

// Real arrow, walk and context inputs from the factory floor all the way
// through the delivery. Read the player's map, never move an actor by hand.
const [file, ...options] = process.argv.slice(2)
assert(file, 'Pass exported city.solids as described in docs/city.md')
const solids = [...JSON.parse(readFileSync(file, 'utf8')), ...houseWalls]
let raw
const empty = new Set(),
  dash = new Set(['KeyW', 'ShiftLeft']),
  walk = new Set(['KeyW'])
const trace = options.includes('--trace') ? console.log : () => {}

function deliver(route) {
  const pocket = new Pocket(raw, (value) => (raw = value))
  const cues = []
  const g = new Simulation(
    solids,
    (k) => cues.push(k),
    () => {},
    true,
    undefined,
    pocket
  )
  const l = g.life,
    s = l.sunday
  let count = 0,
    steps = 0
  g.driveFromGarage(1, 'Sunset', 'works')
  const state = () =>
    [g.time, g.player.x, g.player.z, g.speed, g.car.hp, s.remaining].map((n) => n.toFixed(2)).join(' ') +
    ' ' +
    (l.panel || g.prompt() || g.toast)
  function tick(keys = empty) {
    g.step(keys, 1 / 60)
    if (keys !== empty) steps++
    g.events.length = 0
    assert(!g.hero.down && !g.state.stars, state())
    count++
  }
  function to(p) {
    const way = footpath(g.space, g.player, p)
    assert(way, 'Cannot walk to ' + JSON.stringify(p) + ' ' + state())
    for (const goal of way.slice(1)) {
      const until = g.time + 18
      while (distance(g.player, goal) > 0.32) {
        assert(g.time < until, 'Stuck walking to ' + JSON.stringify(goal) + ' ' + state())
        g.viewYaw = Math.atan2(g.player.x - goal.x, g.player.z - goal.z)
        tick(distance(g.player, goal) > 2.6 ? dash : walk)
      }
      for (let j = 0; j < 8; j++) tick()
    }
  }
  for (let i = 0; i < 5; i++) tick()
  to(stations.foreman)
  g.interact()
  assert.equal(l.panel, 'foreman', state())
  l.key('Digit3')
  assert.equal(g.waypoint, stations.peco)
  to(peco.window)
  trace('cashier', state())
  g.interact()
  assert.equal(l.panel, 'peco', state())
  if (route === 1) {
    // Swap the free, even Dacia for an odd plate before driving away.
    const balance = pocket.lei
    l.key('Digit1')
    assert.equal(l.panel, undefined, l.message)
    assert.ok(distance(g.car, peco.start) < 0.2)
    g.interact()
    l.key('Digit2')
    assert.equal(l.panel, undefined, l.message)
    assert.equal(pocket.lei, balance - 26)
    assert.ok(distance(g.dacia, peco.start) > 5.5)
    g.interact()
  }
  const before = pocket.lei
  l.key(route === 0 ? 'Digit1' : 'Digit2')
  assert.equal(l.panel, undefined, l.message)
  assert.equal(pocket.lei, before, 'Picking up keys a second time is free')
  to(doorPoint(g.car, -1))
  assert.equal(g.availableCar, g.car, state())
  g.vehicle()
  for (let i = 0; i < 210 && g.transfer; i++) tick()
  assert(g.state.driving, state())
  const cash = pocket.lei
  g.interact()
  assert.equal(l.panel, 'coupon', state())
  l.key(route === 0 ? 'Digit1' : 'Digit2')
  assert.equal(s.phase, 'queue', l.message + ' ' + state())
  for (let i = 0; i < 916 && s.phase === 'queue'; i++) tick()
  assert.equal(s.phase, 'pump', state())
  assert.ok(distance(g.car, peco.pump) < 0.1)
  g.interact()
  while (s.litres < s.trip.budget) tick()
  g.interact()
  assert.equal(s.phase, 'drive')
  trace('depart', state())
  const next = driver(g, g.pin)
  let input = empty
  for (let i = 0; i < 16000 && (!s.arrived || g.car.speed > 1); i++) {
    if (i % 4 === 0) input = next()
    if (i % 600 === 0) trace('drive', state())
    tick(input)
    assert.equal(s.phase, 'drive', state())
  }
  assert(s.arrived, state())
  const target = s.trip.title
  g.interact()
  assert.equal(l.panel, 'waybill', state())
  assert.equal(pocket.lei, cash + s.receipt.net)
  assert.ok(cues.includes('delivered'))
  assert.ok(s.receipt.kilometres > 1.41)
  assert.ok(s.receipt.left > 0)
  assert.ok(pocket.book.sundays & (1 << route))
  const paid = pocket.lei
  l.key('KeyE')
  g.interact()
  assert.equal(pocket.lei, paid)
  console.log(
    target,
    s.plate,
    count + ' ticks',
    steps + ' inputs',
    Math.round(g.car.hp) + '% integrity',
    JSON.stringify(s.receipt)
  )
}
for (const route of [0, 1]) {
  if (options.includes((1 - route).toString())) continue
  deliver(route)
}
if (!options.includes('0') && !options.includes('1')) assert.equal(new Pocket(raw).book.sundays, 3)
