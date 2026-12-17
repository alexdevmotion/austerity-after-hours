import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Pocket } from '../src/life/pocket.ts'
import { stations } from '../src/life/places.ts'
import { agency, bookNumber } from '../src/life/passbook.ts'
import { Simulation } from '../src/simulation.ts'
import { distance } from '../src/world.ts'

function fixture(cash = new Pocket(), raw = null) {
  let saved
  const g = new Simulation(
    [],
    () => {},
    (s) => (saved = JSON.stringify(s)),
    true,
    undefined,
    cash
  )
  g.load(raw)
  const l = g.life
  function enter(station, panel = station) {
    l.close()
    g.hero.place(stations[station])
    Object.assign(g.state.hero, stations[station])
    g.interact()
    assert.equal(l.panel, panel)
  }
  function select(name) {
    const i = l.form.choices.findIndex((c) => c.title.includes(name))
    assert.ok(i >= 0, name + ' expected in ' + l.panel)
    l.select(i)
  }
  return { g, l, enter, select, p: cash, saved: () => saved }
}
function playDraw() {
  const f = fixture(),
    { g, l, enter, select, p } = f
  assert(!g.collectDacia())
  enter('bank')
  select('Libret')
  l.select(0)
  assert.equal(g.waypoint, stations.phone)
  enter('phone')
  select('Libret')
  assert.equal(p.book.passbook, 1)
  assert.equal(p.lei, 75)
  l.select(0)
  assert.equal(g.waypoint, stations.bank)
  enter('bank')
  select('Libret')
  l.select(0)
  assert.equal(l.panel, 'bank')
  p.work('Acord', 128, true)
  enter('bank')
  l.select(1)
  assert.equal(p.lei, 3)
  assert.equal(p.book.savings, 200)
  select('Libret')
  l.select(0)
  assert.equal(p.book.passbook, 2)
  l.select(0)
  assert.equal(g.waypoint, stations.paper)
  enter('paper', 'draw')
  const rows = l.form.choices.slice(0, -1)
  assert.equal(rows.length, 6)
  let right = -1
  for (const [i, row] of rows.entries()) {
    if (row.title === bookNumber && row.detail.endsWith(agency)) {
      assert.equal(right, -1)
      right = i
    } else {
      l.select(i)
      assert.equal(l.panel, 'draw')
      assert(l.message)
      assert.equal(p.book.passbook, 2)
    }
  }
  assert.notEqual(right, -1)
  l.select(right)
  assert.equal(l.panel, 'passbook')
  assert.equal(p.book.papers, 0)
  assert.equal(p.book.passbook, 3)
  assert.equal(p.lei, 3)
  assert(!g.collectDacia())
  l.select(0)
  assert.equal(g.waypoint, stations.bank)
  enter('bank')
  select('Libret')
  return f
}

test('A matching series and branch win the civilian 1300, preserve savings and stay distinct from police cars across reload', () => {
  const { g, l, p, saved } = playDraw()
  l.select(0)
  assert(!l.panel)
  assert.equal(g.car, g.traffic.cars[7].actor)
  assert.equal(g.prizeCar, g.car)
  assert.equal(g.state.prize, true)
  assert.equal(g.state.patrol, false)
  assert.equal(g.waypoint, g.state.car)
  assert.equal(p.book.passbook, 4)
  assert.equal(p.book.savings, 200)
  assert.equal(p.lei, 3)
  assert(distance(g.car, stations.bank) < 42)
  assert.match(g.carName, /1-B-2436/)
  assert(p.saveAtCec(-200))
  assert.equal(p.lei, 203)
  const again = fixture(p, saved())
  assert.equal(again.g.prizeCar, again.g.car)
  assert.match(again.g.carName, /1-B-2436/)
  const old = fixture(new Pocket(), saved())
  assert(!old.g.state.prize)
  assert(!old.g.prizeCar)
  assert(!old.g.policeCar)
  assert(!old.g.collectDacia())
  const patrol = fixture(p, JSON.stringify({ ...JSON.parse(saved()), patrol: 'cruiser' }))
  assert(!patrol.g.prizeCar)
  assert.equal(patrol.g.state.prize, false)
  assert.equal(patrol.g.carName, 'Miliția cruiser')
})

test('There is no stamp, car or money loss with no space or a lapsed balance. Recalling the car preserves dents', () => {
  const { g, l, p, select } = playDraw()
  const original = g.car
  const parking = g.parkingSpot.bind(g)
  g.parkingSpot = () => null
  l.select(0)
  assert(l.message)
  assert.equal(g.car, original)
  assert.equal(p.book.passbook, 3)
  assert.equal(p.lei, 3)
  g.parkingSpot = parking
  p.saveAtCec(-50)
  l.select(0)
  l.select(0)
  assert.equal(p.book.passbook, 3)
  assert.equal(g.car, original)
  p.saveAtCec(50)
  l.select(0)
  l.select(0)
  assert.equal(g.prizeCar, g.car)
  const car = g.car
  car.hp = 47
  l.bag()
  select('Dacia tatei')
  g.heat(1)
  l.select(0)
  assert.equal(l.panel, 'passbook')
  g.state.stars = 0
  l.select(0)
  assert(!l.panel)
  assert.equal(car.hp, 47)
  assert.equal(g.state.integrity, 47)
  assert.equal(p.book.history.filter((e) => e.label.includes('2436')).length, 1)
})

test('An unopened or corrupted family book cannot skip the register or claim a car twice', () => {
  let raw
  const p = new Pocket(JSON.stringify({ passbook: 21, lei: 200 }), (s) => (raw = s))
  assert.equal(p.book.passbook, 0)
  assert(!p.stampPassbook(3))
  assert(p.stampPassbook(1))
  assert(!p.stampPassbook(2))
  assert(p.saveAtCec(200))
  assert(p.stampPassbook(2))
  assert(!p.stampPassbook(4))
  assert(p.stampPassbook(3))
  const pass = new Pocket(raw)
  assert(pass.stampPassbook(4))
  assert(!pass.stampPassbook(4))
  assert.equal(pass.book.passbook, 4)
  assert.equal(pass.lei, 0)
})
