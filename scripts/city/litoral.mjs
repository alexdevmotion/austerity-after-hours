import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { houseWalls } from '../../src/obstacles.ts'
import { Simulation } from '../../src/simulation.ts'
import { stations, routes } from '../../src/life/places.ts'
import { Pocket } from '../../src/life/pocket.ts'
import { distance } from '../../src/world.ts'
import { landmarks } from '../../src/outer-capital.ts'
import { steps, choreography } from '../../src/litoral/ring.ts'
import { courses, elapsed } from '../../src/litoral/waters.ts'
import { onFoot } from './on-foot.mjs'
import { driver } from './driver.mjs'

// A single visit with one balance, physical approaches and live traffic.
// Provide the full scene collision export, as described in docs/city.md.
const [path, ...flags] = process.argv.slice(2)
assert(path, 'Pass city.solids from the running game')
const solids = [...JSON.parse(readFileSync(path, 'utf8')), ...houseWalls]
assert(solids.some((p) => distance(p, stations.lakeClub) < 4))
const p = new Pocket()
const g = new Simulation(
  solids,
  () => {},
  () => {},
  true,
  undefined,
  p
)
g.driveFromGarage(routes.sea.style, 'Sunset', 'sea')
const l = g.life,
  h = l.holiday,
  w = l.aquatics
const dt = 1 / 60,
  idle = new Set(),
  power = new Set(['KeyW', 'ShiftLeft'])
let ticks = 0,
  walking = 0,
  driven = 0,
  buoys = 0
const summary = () =>
  [
    ticks,
    g.player.x.toFixed(2) + ', ' + g.player.z.toFixed(2),
    p.lei + ' lei',
    l.panel ?? g.prompt(),
    l.message,
  ].join(' · ')
const trace = (line) => {
  if (flags.includes('--trace')) console.log(line, summary())
}
if (flags.includes('--trace')) {
  const apply = g.impact.bind(g)
  g.impact = (hit) => {
    if (hit.a === g.car || hit.b === g.car)
      trace('Contact ' + hit.a.kind + ' ' + hit.b.kind + ' ' + hit.speed.toFixed(2))
    apply(hit)
  }
}
function tick(keys = idle) {
  if (keys !== idle && !w.active && !g.state.driving) walking++
  const hp = g.car.hp
  g.step(keys, dt)
  if (hp !== g.car.hp) trace('car health ' + g.car.hp)
  g.events.length = 0
  ticks++
  if (g.state.stars || g.hero.down) throw Error('interrupted at ' + summary())
}
const { follow } = onFoot(g, tick, summary, trace)
function visit(id) {
  if (id !== 'camp') follow(stations[id], id === 'lostKey' ? 0.84 : 1.55)
  trace('visit ' + id)
  g.interact()
  assert.equal(l.panel, id, summary())
}
function choose(n = 1) {
  assert(l.form?.choices[n - 1], summary())
  trace(l.form.choices[n - 1].title)
  l.key('Digit' + n)
}
function end(label) {
  console.log(label, summary())
  l.key('Escape')
  assert(!l.panel && !h.active && !w.active, summary())
  tick()
}
function holiday() {
  tick()
  visit('camp')
  choose()
  assert.equal(p.lei, 13)
  choose(4)
  assert.equal(g.waypoint, stations.loudspeaker)
  visit('loudspeaker')
  choose(2)
  assert.equal(h.dedication, 1)
  assert.equal(p.lei, 12)
  g.interact()
  choose()
  assert.equal(g.waypoint, stations.lostKey)
  visit('lostKey')
  choose()
  assert.equal(g.waypoint, stations.catalin)
  visit('catalin')
  choose()
  assert.equal(p.book.hotelKey, 2)
  assert.equal(p.lei, 36)
  end('Key 208')
}
function volleyball() {
  visit('beach')
  choose()
  const m = h.match
  assert(m)
  let flight
  for (let i = 0; i < 6000 && h.match; i++) {
    if (m.waiting) l.key('KeyJ')
    if (m.hitting && m.left < 0.241 && flight !== m.flight) {
      flight = m.flight
      l.key(flight.move === 'spike' ? 'KeyV' : 'KeyJ')
    }
    tick()
  }
  assert.equal(l.panel, 'verdict', summary())
  assert.equal(p.book.volleyWins, 1)
  assert.equal(p.lei, 81)
  end('Volleyball ' + m.ours + '–' + m.theirs)
}
function trial(key) {
  const course = courses[key]
  visit(course.ticket)
  choose(key === 'swimTime' ? 3 : 2)
  assert.equal(w.trial, key)
  const before = p.lei
  w.key('KeyE')
  let index = 0,
    ready = true
  for (let i = 0; i < 8100 && w.active; i++) {
    if (w.started && w.phase < 0.034 && ready) {
      w.key('KeyJ')
      ready = false
    }
    if (w.phase > 0.17) ready = true
    tick(power)
    if (w.active && w.index !== index) assert.equal(w.index, ++index)
  }
  assert.equal(l.panel, 'nauticalResult', summary())
  assert.equal(index + 1, course.marks.length)
  assert(p.book[key] > 0 && p.book[key] <= 100 * course.gold)
  assert.equal(p.lei, before + course.pay + 15)
  buoys += index + 1
  end(course.name + ' ' + elapsed(p.book[key] * 0.01))
}
function dance() {
  visit('discoteca')
  choose()
  const d = h.disc
  assert(d)
  let at = 0
  for (let i = 0; i < 1900 && h.disc; i++) {
    if (choreography[at] && d.time >= choreography[at].time) l.key(steps[choreography[at++].lane])
    tick()
  }
  assert.equal(p.book.dance, 100)
  end('Ring ' + d.perfect + '/' + choreography.length)
}
function chess() {
  for (let n = 1; n <= 3; n++) {
    visit('board')
    choose(n)
    const c = h.chess
    assert(c)
    let moves = 0
    for (let i = 0; i < 660 && h.chess; i++) {
      if (!c.waiting && !c.won) {
        l.key('KeyH')
        assert(c.hint)
        l.key('KeyE')
        moves++
      }
      tick()
    }
    assert.equal(moves, c.study.moves)
    end('Chess ' + n)
  }
  assert.equal(p.book.mates, 7)
}
function lodging() {
  visit('forum')
  choose()
  assert.equal(l.clockText, '06:15')
  assert.equal(h.stamps, 5)
  assert.equal(buoys, 32)
  assert.equal(p.lei, 75 - 62 - 1 + 24 + 45 + 32 + 36 + 22 + 35 + 72 + 45)
  end('Forum ' + l.clockText)
}
function bridge() {
  follow(g.state.car, 3.8)
  assert.equal(g.state.style, routes.sea.style)
  g.vehicle()
  for (let i = 0; i < 230 && !g.state.driving; i++) tick()
  assert(g.state.driving, summary())
  const goal = landmarks.village.parking
  // Brake before turning the loaded TX onto the causeway so the nose
  // stays in its own lane, clear of the cars turning from the south.
  const drive = driver(g, goal, { cornerSpeed: 6.4 })
  let input = idle,
    passed = false
  for (let i = 0; i < 10400 && (distance(g.car, goal) > 18 || g.car.speed > 1.3); i++) {
    if (i % 4 === 0) input = drive()
    tick(input)
    driven += g.car.speed * dt
    if (g.car.x < 562 && g.car.x > 537 && Math.abs(g.car.z - 984) < 6) passed = true
    assert(g.state.driving, summary())
    if (i % 540 === 0) trace('towards Satul Nou')
  }
  assert(passed)
  assert(distance(g.car, goal) < 18, summary())
  assert(g.car.speed < 1.3)
  g.vehicle()
  for (let i = 0; i < 180 && (g.transfer || g.state.driving); i++) tick()
  assert(!g.transfer && !g.state.driving)
  console.log('Satul Nou', summary())
}
holiday()
volleyball()
trial('swimTime')
trial('seaTime')
dance()
chess()
trial('lakeTime')
lodging()
bridge()
console.log({
  ticks,
  walking,
  driven: Math.round(driven),
  fixtures: solids.length,
  buoys,
  stamps: h.stamps,
  lei: p.lei,
  health: g.hero.hp,
  car: g.car.hp,
})
