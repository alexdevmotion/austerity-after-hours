import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  outingKey,
  readOuting,
  resumeOuting,
  saveOuting,
  locationOf,
  activityOf,
  chapterOf,
} from '../src/life/outing.ts'
import { Pocket } from '../src/life/pocket.ts'
import { bottleSites, stations, routes, linePlace, stopByKey } from '../src/life/places.ts'
import { Shift } from '../src/life/shift.ts'
import { metroStops } from '../src/metro-stops.ts'
import { peco } from '../src/peco-site.ts'
import { Simulation } from '../src/simulation.ts'
import { distance } from '../src/world.ts'

const values = new Map()
globalThis.localStorage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }
const noKeys = new Set()
function step(g, n = 1) {
  for (let i = 0; i < n; ++i) g.step(noKeys, 1 / 60)
}
function at(g, pose) {
  g.hero.place(pose)
  Object.assign(g.state.hero, pose)
}
function start(id = 'line') {
  const wallet = new Pocket()
  function create() {
    return new Simulation(
      [],
      () => {},
      () => assert.fail('an outing wrote to the campaign'),
      true,
      undefined,
      wallet
    )
  }
  const g = create()
  g.driveFromGarage(routes[id].style, 'Sunset', id)
  g.onOuting = saveOuting(g, () => true)
  step(g)
  function reload() {
    const next = create()
    const mark = readOuting()
    assert.ok(mark)
    resumeOuting(next, mark)
    next.onOuting = saveOuting(next, () => mark.cab)
    assert.equal(next.life.quick, id)
    assert.equal(next.testDrive, true)
    assert.equal(next.pocket, wallet)
    return next
  }
  return { g, reload, wallet }
}

test('A food ticket survives a reload, advances to checkout and cannot redraw that ration', () => {
  const { g, reload, wallet } = start()
  g.interact()
  step(g, 510)
  assert.equal(g.life.queue.ahead, 5)
  g.save(g.state)
  const mark = readOuting()
  assert.equal(locationOf(mark), 'Alimentara')
  const resumed = reload()
  assert.equal(resumed.life.queue.ahead, 5)
  assert.equal(resumed.life.clockText, g.life.clockText)
  step(resumed, 870)
  assert.equal(resumed.life.panel, 'ration')
  resumed.life.select(0)
  assert.equal(wallet.lei, 66)
  assert.equal(wallet.book.bag.milk, 1)
  // Simulate the tab being closed after an immediate receipt and before
  // the next position autosave. The wallet always wins.
  assert.equal(reload().life.queue, undefined)
  assert.ok(wallet.work('CTC', 98, true))
  assert.equal(reload().life.queue, undefined)
})

test('Leaving bottles and getting fruit keeps both places, including the remaining grace time', () => {
  const { g, reload } = start()
  g.interact()
  step(g, 440)
  g.life.queue.leave()
  at(g, linePlace('fruit', 3))
  step(g)
  g.interact()
  step(g, 45)
  assert.equal(g.life.queue.id, 'fruit')
  g.save(g.state)
  const next = reload()
  assert.deepEqual(
    next.life.lines.map((q) => q.ticket),
    g.life.lines.map((q) => q.ticket)
  )
  step(next, 615)
  assert.equal(next.life.panel, 'fruit')
  next.life.select(0)
  assert.equal(next.pocket.lei, 61)
  assert.ok(next.life.holding)
  step(next, 445)
  assert.ok(next.life.holding.grace < 24)
  next.save(next.state)
  const last = reload()
  assert.equal(last.life.holding.grace, next.life.holding.grace)
})

test('The independent bookmark keeps camera, clock, rental, location, energy and the exact bus connection', () => {
  const { g, reload } = start('works')
  g.life.setClock(20.8)
  g.strolling = g.firstPerson = true
  g.life.energy = g.time + 41
  g.pitch = 0.6
  g.viewYaw = -0.8
  g.state.health = g.hero.hp = 78
  g.life.trackStation('phone')
  g.action.equip(3)
  g.save(g.state)
  const next = reload()
  assert.equal(next.state.health, 78)
  assert.equal(next.firstPerson, true)
  assert.equal(next.strolling, true)
  assert.equal(next.life.clockText, '20:48')
  assert.equal(next.life.energy, 41)
  assert.equal(next.pitch, 0.6)
  assert.equal(next.viewYaw, -0.8)
  assert.equal(next.action.slot, 3)
  assert.equal(next.waypoint, stations.phone)
  assert.equal(next.life.connection, stopByKey('line'))
  assert.equal(readOuting().cab, true)
  assert.equal(next.state.style, g.state.style)
  assert.ok(distance(next.hero, g.hero) < 0.05)
  assert.ok(distance(next.car, g.car) < 0.05)
  assert.ok(next.life.travel('line'))
  next.save(next.state)
  const end = reload()
  assert.ok(distance(end.hero, routes.line.hero) < 0.1)
  assert.equal(end.pocket.lei, 74)
  assert.equal(end.waypoint, stations.phone)
})

test('Continue keeps the metro ticket at the last platform without charging a second fare', () => {
  const { g, reload, wallet } = start('promenade')
  at(g, metroStops[1].landing)
  g.interact()
  assert.ok(g.life.metro)
  assert.equal(readOuting().metro, 1)
  step(g, 180)
  g.save(g.state)
  const next = reload()
  assert.equal(next.life.metro.station, 1)
  assert.match(next.life.metro.message, /Ticket valid/)
  assert.equal(next.life.clockText, g.life.clockText)
  assert.equal(wallet.lei, 74)
  next.life.metro.key('KeyX')
  assert.equal(next.life.metro, undefined)
  assert.equal(readOuting().metro, undefined)
  assert.ok(distance(next.hero, metroStops[1].landing) < 0.35)
})

test('PECO retains the meter and the queue separately from the free garage and the story', () => {
  const { g, reload } = start('works')
  g.driveFromGarage(0)
  g.life.ready('works')
  g.car.place(peco.start)
  Object.assign(g.state.car, peco.start)
  step(g, 3)
  g.interact()
  g.life.select(0)
  step(g, 412)
  g.save(g.state)
  let next = reload()
  assert.equal(next.life.sunday.phase, 'queue')
  assert.equal(next.life.sunday.ahead, g.life.sunday.ahead)
  while (next.life.sunday.phase === 'queue') next.life.sunday.advance()
  next.interact()
  step(next, 149)
  const litres = next.life.sunday.litres
  assert.ok(litres > 3)
  next.save(next.state)
  next = reload()
  assert.equal(next.life.sunday.phase, 'pump')
  assert.equal(next.life.sunday.litres, litres)
  step(next, 175)
  next.interact()
  assert.equal(next.life.sunday.phase, 'drive')
  next.save(next.state)
  assert.equal(reload().life.sunday.remaining, next.life.sunday.remaining)
  const previous = values.get(outingKey)
  next.driveFromGarage(7)
  next.save(next.state)
  assert.equal(values.get(outingKey), previous)
})

test('A shift resumes from its next part, honours the last verdict and cannot pay the same timecard twice', () => {
  for (const id of ['inspection', 'press']) {
    const { g, reload, wallet } = start('works')
    at(g, stations[id])
    g.life.clockIn(id)
    assert.equal(g.life.shift.line, id)
    function decide(s) {
      if (s.line === 'press') {
        s.pace = Math.acos(1 - 2 * s.part.target) / s.part.speed
        assert.equal(s.decide('stamp'), true)
      } else {
        const part = s.part
        assert.equal(s.decide(part.holes === 4 && Math.abs(part.diameter - 64) <= 2 ? 'pass' : 'return'), true)
      }
    }
    for (let i = 0; i < 4; i++) {
      decide(g.life.shift)
      step(g, 43)
    }
    g.save(g.state)
    const next = reload()
    assert.equal(next.life.shift.index, 4)
    for (let i = 4; i < 8; i++) {
      decide(next.life.shift)
      if (i < 7) step(next, 43)
    }
    next.save(next.state)
    const a = reload(),
      b = reload()
    assert.equal(a.life.shift.graded, true)
    step(a, 44)
    assert.equal(a.life.panel, 'slip')
    const after = wallet.lei
    assert.ok(after > 75)
    step(b, 44)
    assert.equal(wallet.lei, after)
    assert.notEqual(b.life.panel, 'slip')
    assert.equal(reload().life.shift, undefined)
  }
  assert.equal(Shift.resume({ sequence: 0, line: 'press', steps: [['return', 0]] }, 0), undefined)
})

test('Corrupt bookmarks fail closed, and an older page cannot displace another tab’s save', () => {
  const { g } = start('ignat')
  g.save(g.state)
  const valid = readOuting()
  for (const b of [
    null,
    {},
    { ...valid, start: 'all' },
    { ...valid, hour: -1 },
    { ...valid, state: { ...valid.state, stage: 'desk' } },
    { ...valid, state: { ...valid.state, hero: { x: 1e6, z: 0, yaw: 0 } } },
  ]) {
    assert.equal(readOuting(JSON.stringify(b)), undefined)
  }
  assert.equal(readOuting('bad'), undefined)
  const newer = start('line').g
  newer.save(newer.state)
  g.save(g.state)
  assert.equal(readOuting().start, 'line')
})

test('The Gloria dial and spoken bulletin pick up on the same sentence after Continue outing', () => {
  const { g, reload } = start()
  at(g, stations.wireless)
  g.interact()
  g.life.key('Digit6')
  step(g, 600)
  const radio = g.life.home.wireless
  assert.match(radio.caption[0], /Operei/)
  g.save(g.state)
  const next = reload()
  assert.equal(next.life.home.wireless.channel, 6)
  assert.ok(Math.abs(next.life.home.wireless.time - radio.time) < 0.02)
  assert.deepEqual(next.life.home.wireless.caption, radio.caption)
  next.life.home.wireless.tune(71, Infinity)
  assert.equal(next.life.home.wireless.channel, 6)
  next.life.home.wireless.tune(6, NaN)
  assert.equal(next.life.home.wireless.time, 0)
})

test('A search from the ledger keeps its carrier through a bus trip and reload, then points back to the shop', () => {
  const { g, reload, wallet } = start('works')
  g.life.bag()
  g.life.select(g.life.form.choices.findIndex((c) => c.title === 'Sticle și borcane'))
  assert.equal(g.life.panel, 'bottles')
  g.life.select(1)
  assert(g.life.bottles.pinned >= 0)
  assert(g.life.errand)
  g.life.bottles.track(0)
  assert.equal(g.life.connection.key, 'line')
  assert(g.life.travel('line'))
  g.life.key('Space')
  step(g, 3)
  assert.equal(g.waypoint, bottleSites[0].at)
  g.save(g.state)
  const after = reload()
  assert.equal(after.waypoint, bottleSites[0].at)
  at(after, bottleSites[0].at)
  after.interact()
  assert.equal(wallet.book.empties, 2)
  assert.equal(after.waypoint, stations.returns)
  assert(after.life.status.hint.includes('Nina'))
  const stale = reload()
  assert.equal(stale.waypoint, stations.returns)
})

test('Continue keeps the original launch but previews the current address, vehicle and platform', () => {
  const { g, reload, wallet } = start('line')
  g.interact()
  g.save(g.state)
  const ticket = readOuting()
  assert.equal(activityOf(ticket, wallet), 'ration')
  g.life.cancel()
  at(g, stations.discoteca)
  g.save(g.state)
  const mark = readOuting()
  assert.equal(mark.start, 'line')
  assert.equal(chapterOf(mark), 'sea')
  assert.equal(locationOf(mark), 'Disco Ring')
  assert.equal(activityOf(mark, wallet), 'onFoot')
  const next = reload()
  assert.equal(next.life.quick, 'line')
  assert.ok(distance(next.hero, stations.discoteca) < 0.5)
  assert.equal(next.life.outfit, 'vacanta')
  mark.state.driving = true
  mark.state.car = { ...routes.works.car }
  assert.equal(chapterOf(mark), 'works')
  assert.equal(activityOf(mark, wallet), 'car')
  mark.state.driving = false
  mark.state.hero = { ...stations.stove }
  assert.equal(chapterOf(mark), 'line')
  assert.equal(locationOf(mark), 'Scara B')
  mark.metro = 1
  assert.equal(chapterOf(mark), 'metro')
  assert.equal(activityOf(mark, wallet), 'metro')
  mark.metro = -1
  mark.state.hero = { x: 22, z: 5, yaw: 0 }
  assert.equal(chapterOf(mark), 'capital')
})
