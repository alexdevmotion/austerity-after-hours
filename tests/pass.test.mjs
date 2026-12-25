import { filePrint, mailedPrint } from '../src/photo/album.ts'
import { cardHome, cardFront } from '../src/carpati/papers.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { roadVersion } from '../src/storage.ts'
import { Simulation } from '../src/simulation.ts'
import { Pocket } from '../src/life/pocket.ts'
import { routes, stations } from '../src/life/places.ts'
import { readOuting, saveOuting, resumeOuting, locationOf, chapterOf } from '../src/life/outing.ts'
import { DaciaRally, Dacia1310 } from '../src/fleet.ts'
import { distance } from '../src/world.ts'
import { Rally, courses, sectorCount, gradeOf, rallyClock } from '../src/carpati/rally.ts'
import { Panou } from '../src/carpati/panou.ts'
import { passAt, trailStop } from '../src/carpati/terrain.ts'
import { mountainStops, mountainClerks, inside } from '../src/carpati/places.ts'
import { passDistrict } from '../src/carpati/district.ts'

const values = new Map()
globalThis.localStorage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }
const idle = new Set(),
  noop = () => {},
  dt = 1 / 60
function step(g, frames = 1, keys = idle) {
  for (let i = 0; i < frames; i++) g.step(keys, dt)
}
function world(wallet) {
  const g = new Simulation([], noop, () => assert.fail('outing wrote the campaign'), true, undefined, wallet)
  g.onOuting = saveOuting(g, () => false)
  return g
}
function start(wallet = new Pocket()) {
  values.clear()
  const g = world(wallet)
  g.driveFromGarage(routes.pass.style, 'Sunset', 'pass')
  step(g)
  return g
}
function visit(g, id) {
  g.life.close()
  const p = id === 'hiker' ? trailStop : inside(stations[id], 0.1, -0.28)
  g.hero.place(p)
  Object.assign(g.state.hero, p)
  step(g)
  assert.ok(g.prompt().startsWith('E|'), id + ' ' + g.prompt())
  g.interact()
  assert.equal(g.life.panel, id)
}
function choose(g, title) {
  const index = g.life.form.choices.findIndex((a) => a.title.includes(title))
  assert.ok(index >= 0, 'missing option ' + title)
  g.life.select(index)
}

test('At the control, E is in reach without turning. Five real counters stamp one 55 lei travel book', () => {
  const g = start(),
    l = g.life,
    m = l.mountain
  assert.match(g.prompt(), /^E\|/)
  assert.equal(g.state.driving, false)
  assert.equal(g.state.style, DaciaRally)
  assert.equal(l.wardrobe, 'munte')
  assert.ok(g.pocket.owns('munte'))
  assert.equal(l.indoors, false)
  assert.equal(g.pocket.book.trailBook, 0)
  g.interact()
  assert.equal(l.panel, 'control')
  assert.equal(m.stampCount, 1)
  choose(g, 'Carnet')
  assert.equal(l.panel, 'mountains')
  choose(g, 'Vidraru')
  assert.equal(g.waypoint, stations.hydro)
  assert.equal(l.connection.key, 'pass')
  assert.equal(l.status.title, 'Barajul Vidraru')
  for (const id of ['control', 'hydro', 'cableHigh', 'chalet', 'cableLow', 'rescue', 'hiker']) {
    visit(g, id)
    if (id !== 'hiker') assert.ok(l.indoors, id)
  }
  assert.equal(g.pocket.lei, 75)
  assert.equal(m.stampCount, 4)
  visit(g, 'workshop')
  assert.equal(g.pocket.book.trailBook, 31)
  assert.equal(m.stampCount, 5)
  assert.equal(g.pocket.lei, 130)
  visit(g, 'workshop')
  assert.equal(g.pocket.lei, 130)
  assert.equal(g.pocket.book.history.filter((e) => e.label === 'Carnet de drum').length, 1)
})

test('All service counters and their clerks belong to their own terrace, even over a switchback', () => {
  const names = {
    control: 'Poarta A.C.R.',
    hydro: 'Barajul Vidraru',
    cableHigh: 'Bâlea Lac',
    chalet: 'Bâlea Lac',
    cableLow: 'Bâlea Cascadă',
    rescue: 'Bâlea Cascadă',
    workshop: 'Cârțișoara',
  }
  for (const id in names)
    for (const p of [mountainStops[id], mountainClerks[id]]) {
      assert.equal(passDistrict(p.x, p.z), names[id], id)
    }
})
test('Ticket, glass or exterior view, bag pin and reload all agree about which side of the cable to resume on', () => {
  const g = start(),
    l = g.life,
    m = l.mountain
  const car = { ...g.state.car }
  visit(g, 'cableLow')
  l.select(0)
  assert.ok(m.ride.ascending)
  assert.ok(l.active)
  l.key('KeyC')
  step(g, 122, new Set(['ArrowLeft', 'ArrowUp']))
  assert.equal(m.ride.view, 1)
  assert.equal(m.ride.look, 1.34)
  assert.equal(m.ride.pitch, -0.83)
  assert.equal(g.pocket.lei, 70)
  assert.equal(g.pocket.book.crossings, 1)
  g.save(g.state)
  const b = readOuting()
  assert.equal(chapterOf(b), 'pass')
  assert.equal(locationOf(b), 'Bâlea Lac')
  assert.deepEqual(b.pin, { station: 'chalet' })
  const first = world(g.pocket)
  resumeOuting(first, b)
  assert.ok(distance(first.hero, stations.cableHigh) < 4.2)
  assert.ok(distance(first.hero, stations.cableHigh) > 3.4)
  assert.ok(distance(first.car, car) < 0.2)
  assert.equal(first.waypoint, stations.chalet)
  assert.equal(first.pocket.lei, 70)
  assert.equal(first.life.status.title, 'Cabana Bâlea Lac')
  assert.equal(first.life.mountain.ride, undefined)
  l.key('KeyX')
  assert.equal(m.ride, undefined)
  assert.ok(distance(first.hero, g.hero) < 0.05)
  assert.equal(g.waypoint, stations.chalet)
  assert.equal(g.pocket.lei, 70)
  assert.equal(g.pocket.book.crossings, 1)
})
test('Paid cable trip refuses an empty wallet and completes at the same endpoint after 46 real seconds', () => {
  const g = start(new Pocket('{"lei":0}')),
    m = g.life.mountain
  visit(g, 'cableHigh')
  g.life.select(0)
  assert.ok(!m.ride)
  assert.equal(m.b.crossings, 0)
  assert.match(g.life.message, /5 lei/)
  assert.ok(g.pocket.post('Advance', 5))
  visit(g, 'cableHigh')
  g.life.select(0)
  step(g, 45 * 60)
  assert.ok(m.ride && !m.ride.ascending)
  step(g, 61)
  assert.equal(m.ride, undefined)
  assert.equal(m.b.lei, 0)
  assert.equal(m.b.crossings, 1)
  assert.ok(distance(g.hero, stations.cableLow) < 4.1)
  assert.equal(m.pinned, 'rescue')
  assert.ok(!m.contact)
})
test('Salvamont issues the lift pass, the pair need their case and a radio report pays once, including a return', () => {
  const g = start(new Pocket('{"lei":0}')),
    m = g.life.mountain
  visit(g, 'hiker')
  g.life.select(0)
  assert.equal(m.pinned, 'rescue')
  assert.equal(m.b.salvage, 0)
  visit(g, 'rescue')
  choose(g, 'Trusa')
  assert.equal(m.b.salvage, 1)
  assert.equal(m.cargo, 'rescue')
  assert.equal(m.pinned, 'cableLow')
  visit(g, 'cableLow')
  assert.equal(m.freeRide, true)
  g.life.select(0)
  g.life.key('KeyX')
  assert.equal(m.pinned, 'hiker')
  assert.equal(m.b.lei, 0)
  visit(g, 'hiker')
  g.life.select(0)
  assert.equal(m.b.salvage, 2)
  assert.equal(m.cargo, undefined)
  assert.equal(m.pinned, 'chalet')
  assert.equal(m.b.lei, 0)
  visit(g, 'chalet')
  choose(g, 'stație')
  assert.equal(m.b.salvage, 3)
  assert.equal(m.b.lei, 72)
  assert.ok(m.b.rescueReturn)
  assert.equal(m.pinned, 'cableHigh')
  visit(g, 'chalet')
  assert.ok(!g.life.form.choices.some((c) => c.title.includes('stație')))
  visit(g, 'cableHigh')
  assert.equal(m.freeRide, true)
  g.life.select(0)
  g.life.key('KeyX')
  assert.equal(m.b.lei, 72)
  assert.equal(m.b.crossings, 2)
  assert.equal(m.b.rescueReturn, false)
  visit(g, 'cableHigh')
  assert.equal(m.freeRide, false)
  g.life.select(0)
  assert.equal(m.b.lei, 67)
})
test('Village delivery stays in the bag until handed in. Soup heals the player and tea boosts sprint for 65 seconds', () => {
  const g = start(),
    l = g.life,
    m = l.mountain
  visit(g, 'workshop')
  choose(g, 'Până')
  assert.equal(m.b.cheese, true)
  assert.equal(m.cargo, 'cheese')
  assert.equal(m.pinned, 'chalet')
  visit(g, 'workshop')
  assert.ok(!l.form.choices.some((c) => c.title.includes('Până')))
  const next = world(g.pocket)
  resumeOuting(next, readOuting())
  assert.equal(next.waypoint, stations.chalet)
  visit(next, 'chalet')
  choose(next, 'Brânză')
  assert.equal(m.b.cheese, false)
  assert.equal(m.b.dispatches, 1)
  assert.equal(m.b.lei, 133)
  visit(next, 'chalet')
  next.hero.hp = next.state.health = 41
  choose(next, 'Ciorbă')
  assert.equal(next.hero.hp, 83)
  assert.equal(next.state.health, 83)
  visit(next, 'chalet')
  choose(next, 'Ceai')
  assert.equal(Math.round(next.life.energy - next.time), 65)
  assert.equal(m.b.lei, 123)
  assert.equal(next.life.panel, undefined)
})
test('Another tab paying for the same delivery invalidates the old choice before it can pay twice', () => {
  let raw = null
  const pocket = () =>
    new Pocket(
      raw,
      (v) => {
        raw = v
      },
      () => raw
    )
  const a = start(pocket())
  visit(a, 'workshop')
  choose(a, 'Până')
  visit(a, 'chalet')
  const b = start(pocket())
  visit(b, 'chalet')
  choose(a, 'Brânză')
  choose(b, 'Brânză')
  assert.equal(b.pocket.book.dispatches, 1)
  assert.equal(b.pocket.lei, 133)
  assert.ok(!b.life.form.choices.some((c) => c.title.includes('Brânză')))
})
test('Vidraru only listens on the reply beat, repeats a missed call and pays for three rounds just once', () => {
  const g = start(),
    l = g.life,
    m = l.mountain
  visit(g, 'hydro')
  l.select(0)
  const job = m.game
  assert.ok(job)
  l.key('Digit' + (job.pattern[0] + 1))
  assert.equal(job.pointer, 0)
  step(g, 36)
  assert.equal(job.lamp, job.pattern[0])
  step(g, 165)
  assert.ok(!job.calling)
  l.key('Digit' + (((job.pattern[0] + 1) % 4) + 1))
  assert.equal(job.strikes, 1)
  assert.ok(job.calling)
  assert.equal(job.lamp, -1)
  assert.equal(m.b.lei, 75)
  const keys = ['ArrowLeft', 'KeyW', 'ArrowDown', 'KeyD']
  for (let i = 0; i < 3; i++) {
    assert.equal(job.length, 3 + i)
    step(g, 320)
    for (const n of job.pattern.slice(0, job.length)) l.key(keys[n])
  }
  assert.ok(job.done)
  assert.equal(m.game, undefined)
  assert.equal(l.panel, 'generator')
  assert.equal(m.panelPay, 42)
  assert.equal(m.b.lei, 117)
  assert.equal(m.b.samplers, 1)
  assert.equal(job.press(1), undefined)
  l.select(0)
  l.select(0)
  assert.notDeepEqual(m.game.pattern, job.pattern)
  l.key('Escape')
  assert.equal(m.b.lei, 117)
  assert.equal(m.b.samplers, 1)
})
test('Each new school group gets a learnable sequence containing at least three distinct lamps', () => {
  for (let i = 0; i < 999; i++) {
    const game = new Panou(i)
    assert.ok(new Set(game.pattern).size >= 3)
    assert.deepEqual(game.pattern, new Panou(i).pattern)
    game.tick(5)
    assert.equal(game.press(-1), undefined)
    assert.equal(game.pointer, 0)
    game.replay()
    assert.equal(game.calling, true)
  }
})
test('Stage control rejects cuts, reverse crossings and distant starts, and assigns the recovery penalty once', () => {
  const r = new Rally(2, DaciaRally, [])
  r.advance(passAt(r.next), 1)
  assert.equal(r.tape.length, 0)
  assert.equal(r.seconds, 0)
  r.launch(3.25)
  r.advance(passAt(r.start + 8), dt)
  const before = r.high
  r.advance(passAt(r.end, 3), dt)
  assert.equal(r.valid, false)
  assert.equal(r.wrong, true)
  assert.equal(r.high, before)
  assert.equal(r.tape.length, 0)
  r.resetToRoad()
  assert.equal(r.penalty, 5)
  assert.ok(!r.wrong)
  assert.equal(r.s, before)
  for (let s = r.start + 10; s < r.gates[0] + 6; s += 3) r.advance(passAt(s, 3), 0.12)
  assert.equal(r.tape.length, 1)
  const previous = r.tape[0]
  r.advance(passAt(r.start + 15, 2), dt)
  assert.equal(r.wrong, true)
  r.advance(passAt(r.gates[0] + 1, 2), dt)
  assert.equal(r.tape.length, 1)
  assert.equal(r.tape[0], previous)
  r.advance(passAt(r.gates[0] + 2, 14), dt)
  assert.equal(r.valid, false)
  assert.equal(r.tape.length, 1)
})
test('Timing tape is independent of the frame interval, interpolates the last metre and compares against the best stamped split', () => {
  for (const id of [0, 1, 2, 3]) {
    const target = Math.round((courses[id].end - courses[id].start) * 4)
    for (const hz of [30, 60, 120]) {
      const r = new Rally(id, DaciaRally, [...Array(sectorCount(id)).fill(target + 14)])
      r.launch(4)
      let frame = 0
      while (!r.finished && frame < 600 * hz) {
        frame++
        r.advance(passAt(r.start + (25 * frame) / hz), 1 / hz)
      }
      assert.equal(r.tape.length, sectorCount(id))
      assert.equal(r.total, target)
      assert.equal(r.tape.at(-1), r.total)
      assert.equal(r.difference, -14)
      assert.equal(r.progress, 1)
      assert.equal(gradeOf(100 * courses[id].gold, id), 'Aur')
      assert.equal(gradeOf(100 * courses[id].gold + 1, id), 'Argint')
      assert.equal(gradeOf(100 * courses[id].silver + 1, id), 'Bronz')
      r.advance(passAt(r.start), 1)
      assert.equal(r.total, target)
    }
  }
  assert.equal(rallyClock(6535), '1:05.35')
})
test('The A.C.R. starts on a closed grid, then counts paid recovery, a best time and a faster retry', () => {
  const g = start(),
    l = g.life,
    m = l.mountain
  m.launch(0)
  assert.equal(m.rally, undefined)
  g.interact()
  l.select(0)
  assert.ok(g.state.driving && m.holding)
  assert.equal(g.car.style, DaciaRally)
  const grid = g.car.x
  step(g, 128, new Set(['ArrowUp']))
  assert.equal(g.car.x, grid)
  m.recover()
  assert.equal(m.rally.penalty, 0)
  step(g, 70)
  assert.equal(m.holding, false)
  m.recover()
  assert.equal(m.rally.penalty, 5)
  function finish(speed) {
    const r = m.rally
    for (let s = r.start + 3; s < r.end + 5 && !r.finished; s += 3) {
      g.car.place(passAt(s, 2.4))
      m.drive(3 / speed)
    }
    assert.ok(r.finished)
    assert.equal(l.panel, 'rallyResults')
    assert.ok(m.report.better)
    const receipt = m.b.lei
    m.drive(dt)
    assert.equal(m.b.lei, receipt)
    return r
  }
  const slow = finish(17)
  const pay = m.b.lei
  assert.equal(gradeOf(slow.total, 0), 'Bronz')
  assert.ok(pay > 75)
  assert.deepEqual(m.b.rallyRecords[0], slow.tape)
  choose(g, 'Retry')
  assert.ok(m.holding)
  step(g, 197)
  const fast = finish(30)
  assert.equal(gradeOf(fast.total, 0), 'Aur')
  assert.equal(m.b.lei, pay + courses[0].prize + 12)
  assert.deepEqual(m.b.rallyRecords[0], fast.tape)
  assert.deepEqual(new Pocket(JSON.stringify(m.b)).book.rallyRecords[0], fast.tape)
  choose(g, 'Next')
  assert.equal(m.rally.id, 1)
  assert.equal(m.holding, true)
  m.abandon(false)
  assert.equal(m.rally, undefined)
  assert.ok(g.state.driving)
})
test('Your own 1310 is eligible. Breaking off a run never rewrites another result', () => {
  const g = start(),
    m = g.life.mountain
  g.driveFromGarage(Dacia1310, 'Sunset', 'pass')
  step(g)
  g.interact()
  g.life.select(4)
  assert.equal(m.club, false)
  g.life.select(1)
  assert.equal(g.car.style, Dacia1310)
  assert.equal(m.rally.car, Dacia1310)
  m.rally.launch(4)
  g.state.stars = 1
  m.drive(dt)
  assert.equal(m.rally, undefined)
  assert.ok(m.b.rallyRecords.every((t) => !t.length))
  assert.equal(m.b.lei, 75)
})
test('Old, sparse and malformed household ledgers cannot create negative fares, incomplete gold times or phantom return tickets', () => {
  const bad = {
    lei: 55,
    trailBook: 32,
    salvage: 9,
    rescueReturn: true,
    crossings: -12,
    road: roadVersion,
    rallyRecords: [[0, 1, 2], [5], [23, 23], [-1, 4, 9]],
  }
  const b = new Pocket(JSON.stringify(bad)).book
  assert.equal(b.lei, 55)
  assert.equal(b.trailBook, 0)
  assert.equal(b.rescueReturn, false)
  assert.equal(b.crossings, 0)
  assert.equal(b.salvage, 0)
  assert.deepEqual(b.rallyRecords, [[], [], [], []])
  assert.deepEqual(new Pocket('{"lei":12}').book.rallyRecords, b.rallyRecords)
})

test('Out of district, the bakery asks for a stamped travel slip before taking the household food coupon', () => {
  const g = start(),
    l = g.life,
    p = g.pocket
  visit(g, 'villageBread')
  assert.match(l.form.text, /Buletinul/)
  l.select(0)
  assert.equal(g.waypoint, stations.control)
  assert.equal(p.book.bag.bread, 0)
  visit(g, 'control')
  visit(g, 'villageBread')
  assert.match(l.form.text, /same coupon/)
  choose(g, 'O pâine')
  assert.equal(p.book.bag.bread, 1)
  assert.equal(p.lei, 71)
  assert(p.book.ration)
  assert.equal(p.collect('ration', 0), false)
  assert.equal(l.lines[0].available, false)
  visit(g, 'villageBread')
  assert(!l.form.choices.some((c) => c.title.includes('O pâine')))
  assert.equal(l.form.choices[0].title, 'Uzina 23 August')
  const g2 = start(new Pocket('{"lei":2,"trailBook":1}'))
  visit(g2, 'villageBread')
  choose(g2, 'O pâine')
  assert(!g2.pocket.book.ration)
  assert.equal(g2.pocket.lei, 2)
  assert.equal(g2.pocket.book.bag.bread, 0)
})

test('Cards home use real trip milestones. The reply on the landing and the copy beside the phone share one parcel', () => {
  const g = start(),
    l = g.life
  visit(g, 'villagePost')
  assert.equal(l.form.choices.filter((c) => c.badge === '2 lei').length, 1)
  l.close()
  assert.ok(g.pocket.post('', 0, {}, { salvage: 3, samplers: 1, rallyRecords: [[1200, 2400, 3700], [], [], []] }))
  visit(g, 'villagePost')
  assert.equal(l.form.choices.filter((c) => c.badge === '2 lei').length, 4)
  choose(g, 'Salvamont')
  assert.equal(l.panel, 'postmark')
  assert.equal(g.pocket.lei, 73)
  assert.equal(g.pocket.book.letter, 3)
  assert.equal(g.pocket.book.answered, false)
  choose(g, 'Scara B')
  assert.equal(g.waypoint, stations.landing)
  assert.equal(l.connection.key, 'line')
  assert(l.travel(l.connection.key))
  l.key('Space')
  visit(g, 'landing')
  choose(g, 'Scrisoare')
  assert.equal(l.panel, 'reply')
  choose(g, 'pachețelul')
  assert.equal(g.pocket.book.bag.cake, 1)
  assert(g.pocket.book.answered)
  assert.equal(g.pocket.lei, 72)
  const next = start(new Pocket(JSON.stringify(g.pocket.book)))
  visit(next, 'phone')
  choose(next, 'Scrisoare')
  assert.equal(next.pocket.book.letter, 3)
  assert.equal(next.life.panel, 'reply')
  assert.ok(!next.life.form.choices.some((c) => c.title.includes('pachețelul')))
  visit(next, 'villagePost')
  choose(next, 'ilustrata')
  assert.equal(next.life.panel, 'postmark')
  assert.equal(next.pocket.lei, 72)
  assert.equal(next.pocket.book.bag.cake, 1)
})

test('Missing postage, invalid topics and an unclaimed food coupon cannot create a letter or a second refund', () => {
  const g = start(new Pocket('{"lei":1,"letter":6,"answered":true}'))
  assert(!g.pocket.book.answered)
  visit(g, 'villagePost')
  g.life.select(0)
  assert.equal(g.life.panel, 'villagePost')
  assert.match(g.life.message, /Two lei/)
  assert.equal(g.pocket.lei, 1)
  assert.equal(g.pocket.book.letter, 0)
})

test('The photo mailed from Cârțișoara survives a retake and the addressed side survives a missing thumbnail', () => {
  const g = start()
  const a = 'data:image/webp;base64,AAAA'
  const b = 'data:image/webp;base64,BBBB'
  assert.ok(filePrint(17, a) && filePrint(19, b))
  g.pocket.photograph(17)
  g.pocket.photograph(19)
  visit(g, 'villagePost')
  const m = g.life.mountain
  assert.ok(cardFront(m).includes(a))
  choose(g, 'Alege vederea')
  assert.ok(cardFront(m).includes(b))
  choose(g, 'Despre munte')
  assert.ok(g.pocket.book.illustrated)
  assert.equal(mailedPrint(), b)
  assert.ok(filePrint(19, a))
  assert.ok(cardHome(m, true).includes(b))
  values.clear()
  const fallback = cardHome(m, true)
  assert.ok(fallback.includes('Anica Toderescu'))
  assert.ok(!fallback.includes('<img'))
})
