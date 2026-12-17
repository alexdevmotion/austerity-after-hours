import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { houseWalls } from '../../src/obstacles.ts'
import { Simulation } from '../../src/simulation.ts'
import { routes } from '../../src/life/places.ts'
import { Pocket } from '../../src/life/pocket.ts'
import { footpath } from '../../src/life/footpath.ts'
import { parcels } from '../../src/metro/lost.ts'
import { metroStops, platform } from '../../src/metro-stops.ts'
import { distance } from '../../src/world.ts'

// Start outside at a news-stand. Reach the stairs by bus, make all four
// deliveries on one coin and climb the stairs back to the same street.
// Every step on the street and on both platforms goes through the controller.
const [path, ...args] = process.argv.slice(2)
assert(path, 'Pass the exported city.solids as described in docs/city.md')
const city = JSON.parse(readFileSync(path, 'utf8'))
assert(Array.isArray(city) && city.length)
const cash = new Pocket()
const g = new Simulation(
  [...city, ...houseWalls],
  () => {},
  () => {},
  true,
  undefined,
  cash
)
const life = g.life,
  idle = new Set(),
  walk = new Set(['KeyW']),
  run = new Set(['KeyW', 'ShiftLeft'])
let ticks = 0,
  steps = 0,
  segments = 0
const here = () => life.metro?.person ?? g.player
function describe() {
  const m = life.metro,
    { x, z } = here()
  return [m?.stop.name ?? 'street', x.toFixed(2), z.toFixed(2), m?.guidance, g.prompt(), m?.message].join(' · ')
}
function log() {
  if (args.includes('--trace')) console.log(describe())
}
function tick(keys = idle) {
  g.step(keys, 1 / 60)
  ++ticks
  if (keys !== idle) ++steps
  assert(!g.state.driving && !g.state.stars && !g.hero.down)
}
function until(check, max = 180) {
  for (let i = 0; i < max && !check(); i++) tick()
  assert(check(), describe())
}
function reach({ x, z }) {
  let nearest = Infinity,
    blocked = 0
  while (distance(here(), { x, z }) > 0.258) {
    const from = here(),
      d = distance(from, { x, z })
    if (d < nearest - 0.075) {
      nearest = d
      blocked = 0
    } else if (++blocked > 120) throw Error('Stuck walking to ' + x + ', ' + z + ' from ' + describe())
    g.viewYaw = Math.atan2(from.x - x, from.z - z)
    tick(d > 2.7 ? run : walk)
  }
  for (let i = 0; i < 12; i++) tick()
  log()
}
function platformWalk(x, z) {
  reach({ x, z })
}
g.driveFromGarage(routes.promenade.style, 'Sunset', 'promenade')
tick()
assert(life.travel('see-unirea'))
until(() => !life.moving, 200)
tick()
const stairs = metroStops[0].landing
const pathToStation = footpath(g.space, g.player, stairs)
assert(pathToStation, describe())
for (const point of pathToStation.slice(1)) reach(point)
g.interact()
const m = life.metro
assert(m, describe())
assert.equal(cash.lei, 73)
assert.equal(m.station, 0)
platformWalk(0, 30)
g.interact()
assert.match(m.message, /bench/)
for (const [i, item] of parcels.entries()) {
  assert.equal(m.station, i)
  platformWalk(2.42, 30)
  platformWalk(2.09, 20)
  assert(m.found, describe())
  g.interact()
  assert.equal(cash.book.parcel, i + 1)
  const dir = Math.sign(item.to - i)
  platformWalk(2.44, 17.04)
  if (dir < 0) platformWalk(-2.44, 17.04)
  assert.equal(m.preview.direction, dir)
  const train = m.preview
  platformWalk(2.87 * dir, train.at(m.person).door)
  if (!train.canBoard) m.key('Space')
  until(() => train.canBoard, 210)
  log()
  assert.match(g.prompt(), /^E\|Board/)
  g.interact()
  until(() => !!m.aboard, 50)
  assert.equal(m.aboard, train)
  if (i === 0) {
    // Leave the first journey entirely unskipped. A ticket must still
    // cover the same distance when subsequent legs skip the wait.
    g.viewYaw = Math.PI / 2
    m.key('KeyC')
    assert(m.seat, describe())
    until(() => m.tunnel > 0.999, 1900)
    assert(m.seat && m.seat.amount === 1)
    m.key('KeyC')
    assert(!m.seat)
  }
  while (m.station !== item.to) {
    const prev = m.station
    if (i > 0) m.key('Space')
    until(() => m.station !== prev && train.canBoard, 2400)
    assert.equal(m.station, prev + dir)
    segments++
    log()
  }
  if (m.station !== 0 && m.station !== 3) g.interact()
  until(() => !m.aboard && !m.crossing, 75)
  const aisle = 2.51 * dir
  platformWalk(aisle, m.person.z)
  platformWalk(aisle, 30)
  platformWalk(0, 30.23)
  assert(m.desk, describe())
  assert.match(g.prompt(), /^E\|Return/)
  const before = cash.lei
  g.interact()
  assert.equal(cash.lei - before, i === 3 ? 63 : 23)
  assert.equal(cash.book.parcel, 0)
  assert.equal(cash.book.returned, (1 << (i + 1)) - 1)
  console.log(item.name, '→', m.stop.name, cash.lei, 'lei')
}
reach(platform.stairs)
assert(m.stairs)
g.interact()
tick()
assert(!life.metro)
assert(distance(g.player, stairs) < 0.5, describe())
assert.equal(cash.book.metro, 15)
assert.equal(cash.lei, 205)
assert.equal(segments, 6)
console.log({ ticks, steps, segments, solids: city.length, lei: cash.lei })
