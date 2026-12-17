import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { houseWalls } from '../../src/obstacles.ts'
import { Simulation } from '../../src/simulation.ts'
import { routes, place, linePlace, stations, neighbours, bottleSites } from '../../src/life/places.ts'
import { Pocket } from '../../src/life/pocket.ts'
import { onFoot } from './on-foot.mjs'
import { editions } from '../../src/life/press.ts'
import { bookNumber, agency } from '../../src/life/passbook.ts'
import { chart, keys } from '../../src/life/concert.ts'
import { distance } from '../../src/world.ts'
import { driver } from './driver.mjs'
import { homecoming } from '../../src/life/homecoming.ts'
import { circus } from '../../src/outer.ts'

// Walk on the same fixtures as the rendered game. Travel between neighbourhoods
// by public transport, then drive the prize car. No position or inventory edits.
const [path, ...flags] = process.argv.slice(2)
assert(path, 'Pass the exported city.solids as described in docs/city.md')
const city = JSON.parse(readFileSync(path, 'utf8'))
assert(Array.isArray(city) && city.length)
const solids = [...city, ...houseWalls]
const idle = new Set(),
  run = new Set(['KeyW', 'ShiftLeft'])
const dt = 1 / 60
let ticks = 0,
  steps = 0
const pocket = new Pocket()
const g = new Simulation(
  solids,
  () => {},
  () => {},
  true,
  undefined,
  pocket
)
const l = g.life
g.driveFromGarage(routes.line.style, 'Sunset', 'line')
const here = () => [g.player.x, g.player.z].map((x) => x.toFixed(2)).join(', ')
const summary = () =>
  g.time.toFixed(2) +
  's  (' +
  here() +
  ')  ' +
  g.hero.hp +
  'hp  ' +
  pocket.lei +
  ' lei  ' +
  (l.panel ?? g.prompt()) +
  ' ' +
  l.message
const trace = (log) => {
  if (flags.includes('--trace')) console.log(log, summary())
}
function tick(input = idle) {
  g.step(input, dt)
  if (input !== idle) steps++
  ticks++
  assert(!g.state.driving && !g.state.stars && !g.hero.down, summary())
}
function until(done, max, label) {
  for (let i = 0; i < 60 * max && !done(); i++) tick()
  assert(done(), label + ' timed out. ' + summary())
}
const { arrive, follow } = onFoot(g, tick, summary, trace)
function route(lot, ...waypoints) {
  for (const [x, d, r] of waypoints) arrive(place(lot, x, d), r)
}
function visit(page) {
  trace('E')
  g.interact()
  assert.equal(l.panel, page, summary())
}
function select(n = 1) {
  assert(l.form?.choices[n - 1], summary())
  trace(l.form.choices[n - 1].title)
  l.key('Digit' + n)
}
function bus(key) {
  assert(l.travel(key), key + ' ' + l.cannotTravel + ' ' + summary())
  until(() => !l.moving, 3.3, 'transport')
  tick()
  trace('arrived ' + key)
}

function dinner() {
  tick()
  g.interact()
  assert.equal(l.queue.id, 'ration')
  until(() => l.panel === 'ration', 26, 'milk')
  select()
  assert.equal(pocket.lei, 66)
  follow(stations.landing)
  visit('landing')
  select()
  assert.equal(g.waypoint, stations.stove)
  follow(stations.phone)
  visit('phone')
  assert.match(l.form.text, /s-a terminat/)
  l.key('Escape')
  arrive(stations.television)
  visit('television')
  select()
  assert.equal(l.panel, 'broadcast')
  for (let j = 0; j < 5; j++) l.key('ArrowRight')
  assert.equal(l.home.signal, 1)
  for (let i = 0; i < 3; i++) l.key('Space')
  assert(l.home.blackout)
  l.key('Escape')
  follow(stations.wireless)
  visit('wireless')
  select(1)
  assert.equal(l.home.listening.station.music, 'tricolor')
  for (let i = 0; i < 180; i++) tick()
  assert(l.home.blackout)
  select(6)
  until(() => /Timișoara/.test(l.home.wireless.caption[0]) && l.home.wireless.time >= 3.2, 4, 'bulletin')
  assert(l.home.blackout)
  until(() => !l.home.blackout, 8, 'electricity')
  assert.match(l.home.wireless.caption[0], /Operei|Timișoara/)
  until(() => l.home.wireless.finished, 15, 'sign-off')
  select(7)
  assert.equal(l.home.wireless.channel, 0)
  l.key('Escape')
  follow(stations.stove)
  visit('stove')
  select(2)
  assert(pocket.book.packed)
  assert.equal(g.waypoint, stations.neighbour)
  follow(g.waypoint)
  visit('neighbour')
  select()
  assert(!pocket.book.packed)
  assert.equal(pocket.book.bag.orange, 2)
  assert.equal(pocket.book.dinners, 1)
  assert.equal(pocket.book.tuned, true)
  console.log('Milk queue → Scara B → TV → hot supper → No. 17', summary())
}
function works() {
  bus('works')
  for (const line of ['inspection', 'press']) {
    if (line === 'press') follow(stations.press, 2.66)
    visit(line)
    select()
    until(() => l.shift, 5, 'worker')
    const before = pocket.lei
    const shift = l.shift
    while (!shift.complete) {
      if (!shift.transfer) {
        const part = shift.part
        if (line === 'inspection')
          l.key(part.diameter < 62 || part.diameter > 66 || part.holes !== 4 ? 'KeyD' : 'KeyA')
        else if (shift.linedUp) l.key('Space')
      }
      tick()
    }
    assert.equal(l.panel, 'slip', summary())
    assert.equal(shift.correct, 8)
    assert.equal(pocket.lei, before + shift.salary.net)
    assert(!pocket.book.ration)
    console.log('Factory', line, '+' + shift.salary.net + ' lei', summary())
    select()
  }
}
function concert() {
  bus('see-concert')
  visit('postcard')
  select()
  assert.equal(g.waypoint, stations.concert)
  follow(g.waypoint, 3.8)
  visit('concert')
  select()
  until(() => l.concert, 4.2, 'stage')
  const s = l.concert
  const before = pocket.lei
  for (const note of chart) {
    until(() => s.time >= note.time, 4, 'count-in')
    l.key(keys[note.lane])
  }
  until(() => s.complete, 4, 'finale')
  assert.equal(l.panel, 'review')
  assert.equal(s.percent, 100)
  assert.equal(pocket.lei, before + 135)
  assert.equal(pocket.book.bestConcert, 100)
  assert.equal(pocket.book.performances, 1)
  select()
  console.log('Concert', s.hits + '/' + s.total, '+' + s.prize + ' lei', summary())
}
function bigTop() {
  bus('line')
  route('alimentara', [21, 1.3])
  arrive({ x: 619.5, z: -48 })
  follow({ x: 619.51, z: -78 })
  follow(circus.entry)
  visit('marquee')
  select()
  assert.equal(g.waypoint, circus.seat)
  follow(g.waypoint, 2.8)
  visit('circus')
  const before = pocket.lei
  select()
  until(() => l.audience !== undefined, 4, 'seat')
  assert.equal(pocket.lei, before - 2)
  until(() => l.audience === undefined, 25, 'curtain')
  console.log('Circus', summary())
}
function holiday() {
  bus('ignat')
  visit('host')
  select()
  follow(g.waypoint)
  visit('pen')
  select(2)
  select()
  assert(!pocket.book.ignat)
  visit('pen')
  select(2)
  select(2)
  until(() => !l.moving, 5, 'Ignat')
  tick()
  assert(pocket.book.ignat)
  visit('table')
  select()
  for (const [i, n] of neighbours.entries()) {
    assert.equal(l.plate, i)
    assert.equal(g.waypoint, stations[n.id])
    follow(g.waypoint, 1.17)
    assert.match(g.prompt(), /Serve/)
    g.interact()
  }
  assert.equal(pocket.book.portions, 7)
  assert.equal(pocket.book.bag.pork, 3)
  console.log('Ignat → dinner for five', summary())
}
function shops() {
  bus('promenade')
  visit('paper')
  for (let i = 0; i < 4; i++) {
    const e = editions[l.nextPaper]
    select(e.years.indexOf(e.year) + 1)
    assert.equal(l.panel, 'article')
    select()
  }
  l.key('Escape')
  assert.equal(pocket.book.papers, 15)
  for (const page of ['bank', 'parts', 'hire', 'cafe']) {
    follow(stations[page], 1.45)
    visit(page)
    l.key('Escape')
  }
  console.log('Newsstand → CEC → Tehnometal → cofetărie', summary())
}
function book() {
  if (pocket.lei < 205) works()
  l.trackStation('phone')
  bus(l.connection.key)
  assert.equal(g.waypoint, stations.phone)
  follow(g.waypoint)
  visit('phone')
  select(4)
  assert.equal(pocket.book.passbook, 1)
  select()
  assert.equal(l.connection.key, 'promenade')
  bus(l.connection.key)
  follow(g.waypoint, 1.34)
  visit('bank')
  const before = pocket.lei
  select(2)
  assert.equal(pocket.book.savings, 200)
  const chooseBook = () => select(l.form.choices.findIndex((x) => x.title === 'Libretul tatei') + 1)
  chooseBook()
  select()
  assert.equal(pocket.book.passbook, 2)
  select()
  follow(g.waypoint, 1.39)
  visit('draw')
  select(l.form.choices.findIndex((c) => c.title === bookNumber && c.detail.endsWith(agency)) + 1)
  select()
  follow(g.waypoint, 1.37)
  visit('bank')
  chooseBook()
  select()
  assert.equal(g.prizeCar, g.car, summary())
  assert.equal(pocket.lei, before - 200)
  assert.equal(pocket.book.passbook, 4)
  // The desk must deliver the prize to a road reachable from the shops.
  follow(g.state.car, 3.8)
  assert.equal(g.availableCar, g.prizeCar, summary())
  console.log('Rotary phone → CEC → newsstand → keys → 1-B-2436', summary())
  g.vehicle()
  for (let i = 0; i < 240 && !g.state.driving; i++) {
    g.step(idle, dt)
    ticks++
  }
  assert.equal(g.state.driving, true, summary())
  assert.equal(g.waypoint, homecoming)
  assert.equal(g.pin, homecoming)
  const next = driver(g, g.pin)
  let input = idle,
    distanceDriven = 0
  for (let i = 0; i < 18500 && (!l.family.nearby || g.car.speed > 1); i++) {
    if (i % 4 === 0) input = next()
    if (i % 600 === 0) trace('towards Satul Nou')
    g.step(input, dt)
    ticks++
    distanceDriven += g.car.speed * dt
    if (g.state.stars || !g.state.driving || !g.state.prize) {
      const nearby = g.space.actors
        .filter((a) => a.active && distance(a, g.car) < 8 && a !== g.car)
        .map((a) => [a.kind, a.x, a.z, a.speed, a.stunned])
      assert.fail(
        summary() +
          ' ' +
          JSON.stringify({
            speed: g.car.speed,
            prize: g.state.prize,
            stars: g.state.stars,
            driving: g.state.driving,
            nearby,
            events: g.events.slice(-4),
          })
      )
    }
  }
  assert(distanceDriven > 1100)
  assert.match(g.prompt(), /Show Dad/)
  g.interact()
  assert(l.family.active, summary())
  const parked = { ...g.state.car },
    stop = g.time
  for (let i = 0; i < 1230; i++) {
    g.step(run, dt)
    ticks++
  }
  assert(l.family.ready)
  assert.deepEqual(g.state.car, parked)
  assert.equal(g.time, stop)
  l.key('Space')
  assert(l.family.shutter)
  l.key('KeyE')
  assert(!l.active)
  assert(g.state.driving && g.state.prize)
  console.log('Drive home → family portrait', Math.round(distanceDriven) + ' m', g.car.hp + '% intact', summary())
}
function glass() {
  tick()
  const gather = (i) => {
    const { at, count } = bottleSites[i]
    const before = pocket.book.empties
    follow(at, 0.89)
    trace('collect ' + i)
    assert.match(g.prompt(), /Pick up/, summary())
    g.interact()
    assert.equal(pocket.book.empties, before + count, summary())
    assert(pocket.book.collected & (1 << i))
  }
  g.interact()
  assert(l.queue)
  g.interact()
  assert(l.holding)
  route('alimentara', [-8.62, 5.1])
  gather(0)
  gather(1)
  route('alimentara', [-16.35, 10.48])
  follow(stations.returns)
  visit('returns')
  select(2)
  assert.equal(pocket.book.bag.bread, 1)
  assert(!pocket.book.ration)
  assert.equal(pocket.book.empties, 0)
  assert(l.holding)
  route('alimentara', [-13.66, 9.99], [-8.67, 9.12])
  follow(l.holding.goal, 1.32)
  g.interact()
  assert(l.queue, summary())
  console.log('Six empties → one loaf → back in line', summary())
  l.cancel()
  route('alimentara', [-4.12, 4.43], [12.32, 3.54])
  gather(2)
  route('alimentara', [21.39, 10.73])
  gather(3)
  route('alimentara', [21.39, 14.55], [21, 4.35], [-16, 4.18], [-16.4, 10.45])
  follow(stations.returns)
  visit('returns')
  select(1)
  assert.equal(pocket.lei, 78)
  assert.equal(pocket.book.empties, 0)
  bus('works')
  gather(4)
  gather(5)
  route('factory', [4.62, 1.21], [-24, 1.26])
  follow({ x: -658, z: 339 })
  gather(6)
  bus('promenade')
  gather(7)
  gather(8)
  bus('ignat')
  gather(9)
  gather(10)
  bus('see-unirea')
  gather(11)
  assert.equal(pocket.book.collected, (1 << bottleSites.length) - 1)
  const n = pocket.book.empties
  bus('line')
  route('alimentara', [-16.2, 5.91], [-16.4, 10.45])
  follow(stations.returns)
  visit('returns')
  select(1)
  assert.equal(pocket.lei, 73 + n / 2)
  assert.equal(pocket.book.empties, 0)
  console.log('All carriers → bus circuit → final cash receipt', summary())
}
const runs = { dinner, works, shops, concert, holiday, bigTop, book }
if (flags.includes('glass')) glass()
else for (const [id, run] of Object.entries(runs)) if (!flags.some((f) => f in runs) || flags.includes(id)) run()
console.log('Verified', steps, 'walking inputs,', ticks, 'ticks,', solids.length, 'fixtures')
