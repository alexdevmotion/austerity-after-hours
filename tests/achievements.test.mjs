import { courses as stagesACR } from '../src/carpati/rally.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groups, groupSize, ids, Profile, target, trials } from '../src/achievements/profile.ts'
import { courses } from '../src/litoral/waters.ts'
import { Pocket } from '../src/life/pocket.ts'
import { emblem } from '../src/achievements/emblems.ts'
import { Archive } from '../src/plan/archive.ts'
import { jobs, tapes } from '../src/plan/districts.ts'
import { outerStops } from '../src/outer.ts'
import { challenges, nightStart, venues } from '../src/night/venues.ts'
import { dishes, goods } from '../src/pile/goods.ts'
import { emptyPile } from '../src/pile/state.ts'
import { Simulation } from '../src/simulation.ts'

function run() {
  const writes = []
  const book = new Profile(null, (raw) => writes.push(raw))
  const g = new Simulation(
    [],
    () => {},
    () => {}
  )
  g.onFeat = book.earn
  g.load(null)
  const frame = () => book.observe(g, outerStops)
  return { book, g, frame, writes }
}

test('Starting a drive, failing a pursuit and standing still do not unlock story or pursuit medals', () => {
  const { book, g, frame, writes } = run()
  g.driveFromGarage(21, 'Pursuit')
  assert.equal(g.state.stage, 'alex')
  for (let i = 0; i < 10; i++) frame()
  g.chaseResult = { escaped: false, seconds: 30 }
  frame()
  assert.equal(writes.length, 0)
  assert.equal(book.count, 0)
  g.chaseResult = { escaped: true, seconds: 33 }
  frame()
  assert.deepEqual(book.pending, ['getaway'])
  g.car.body.setLinearVelocity({ x: 0, y: -44 })
  frame()
  assert.equal(book.earned('redline'), false)
  g.car.body.setLinearVelocity({ x: 0, y: -45 })
  frame()
  assert.equal(book.earned('redline'), true)
  assert.equal(writes.length, 2)
})

test('Milestones unlock once, keep distinct partial progress and survive a new campaign', () => {
  const { book, g, frame, writes } = run()
  for (const feat of ['combo', 'parry', 'combo', 'scatter', 'scatter', 'arc', 'patrol', 'takeover']) g.onFeat(feat)
  assert.equal(book.progress('spectrum'), 2)
  assert.deepEqual(book.pending, ['combo', 'parry', 'patrol', 'takeover'])
  g.state.hacked.push(2, 2, 4)
  g.state.file = 2
  g.state.stage = 'alex'
  frame()
  const restored = new Profile(writes.at(-1))
  assert.equal(restored.progress('spectrum'), 2)
  assert.equal(restored.progress('relays'), 2)
  assert.equal(restored.progress('paper'), 2)
  assert.equal(restored.earned('backup'), true)
  assert.deepEqual(restored.pending, [])
  g.load(null)
  g.state.hacked.push(0, 1, 2, 3, 5)
  restored.observe(g, outerStops)
  restored.earn('arc')
  restored.earn('pulse')
  restored.earn('pulse')
  assert.deepEqual(restored.pending, ['relays', 'spectrum'])
  assert.equal(restored.progress('paper'), 2)
  assert.equal(restored.earned('backup'), true)
})

test('Visiting a district twice or in the wrong location never replaces another stop', () => {
  const { book, g, frame, writes } = run()
  function visit(i, d) {
    Object.assign(g.state.hero, { x: outerStops[i].x + d, z: outerStops[i].z })
    frame()
  }
  visit(1, 96)
  assert.equal(book.progress('journey'), 0)
  visit(1, 95)
  visit(1, 5)
  assert.equal(book.progress('journey'), 1)
  visit(0, -4)
  visit(2, 10)
  assert.equal(writes.length, 3)
  const restored = new Profile(writes.at(-1))
  Object.assign(g.state.hero, outerStops[3])
  restored.observe(g, outerStops)
  assert.deepEqual(restored.pending, ['journey'])
  assert.equal(restored.last, 'journey')
})

test('Each After Dark venue counts as a visit to its outer district', () => {
  const { book, g, frame } = run()
  for (const id of challenges) {
    Object.assign(g.state, nightStart(id))
    frame()
  }
  assert.deepEqual(book.pending, ['journey'])
})

test('Motorcade awards State Property at completed entry, never at the approach or a cancellation', () => {
  const { book, g, frame } = run()
  const idle = new Set()
  g.driveFromGarage(venues.heist.style, 'Sunset', 'heist')
  assert.equal(g.availableCar, g.night.heist.van)
  g.vehicle()
  g.step(idle, 1 / 60)
  assert.ok(g.transfer?.approaching)
  g.vehicle()
  assert.equal(g.transfer, null)
  assert.equal(book.count, 0)
  g.vehicle()
  for (let i = 0; g.transfer && i < 360; i++) {
    assert.equal(book.earned('patrol'), false)
    g.step(idle, 1 / 60)
    frame()
  }
  assert.ok(g.state.driving && g.policeCar)
  assert.deepEqual(book.pending, ['patrol'])
})

test('Sound Check counts each weapon once, even when a shot lights several speakers', () => {
  const { book, g } = run()
  const idle = new Set()
  g.driveFromGarage(venues.gallery.style, 'Night', 'gallery')
  g.step(idle, 1 / 60)
  g.interact()
  const gallery = g.night.gallery
  for (const slot of [1, 2, 3]) {
    for (let i = 0; i < 90 && (g.time < g.action.nextShot || gallery.targets.every((t) => t.lit)); i++)
      g.step(idle, 1 / 60)
    const speaker = gallery.targets.find((t) => !t.lit)
    const x = g.hero.x - speaker.x,
      z = g.hero.z - speaker.z
    g.viewYaw = Math.atan2(x, z)
    g.pitch = Math.atan2(g.hero.lift + 1.43 - speaker.y, Math.hypot(x, z))
    g.action.equip(slot)
    assert.equal(book.progress('spectrum'), slot - 1)
    g.action.attack()
    assert.equal(book.progress('spectrum'), slot)
  }
  assert.deepEqual(book.pending, ['spectrum'])
})

test('Pre-existing story, annex, tape and pursuit records count without a notification backlog', () => {
  const { book, g, frame, writes } = run()
  Object.assign(g.state, { stage: 'free', file: 3, hacked: [0, 1, 2, 3, 4, 5], best: 81 })
  const archive = g.plan.archive
  for (const id of jobs) archive.score(id, id === 'rally' ? 80 : 58)
  for (const t of tapes) archive.discover(t.id)
  book.restore(JSON.stringify(g.state), archive, true)
  assert.equal(book.count, 10)
  assert.deepEqual(book.pending, [])
  assert.equal(writes.length, 1)
  frame()
  archive.score('rally', 76)
  frame()
  assert.equal(book.earned('rally'), false)
  archive.score('rally', 75.99)
  frame()
  assert.deepEqual(book.pending, ['rally'])
  assert.equal(writes.length, 2)
})

test('Every award can be earned and restored independently of game saves', () => {
  const { book, g, frame, writes } = run()
  Object.assign(g.state, { stage: 'free', file: 3, hacked: [0, 1, 2, 3, 4, 5], best: 81 })
  for (const id of jobs) g.plan.archive.score(id, 53)
  for (const t of tapes) g.plan.archive.discover(t.id)
  for (const p of outerStops) {
    Object.assign(g.state.hero, p)
    frame()
  }
  for (const feat of [
    'combo',
    'parry',
    'pulse',
    'scatter',
    'arc',
    'takeover',
    'patrol',
    'circuit',
    'contender',
    'freeKick',
    'longLob',
    'perfectTen',
    'nightPorter',
  ])
    g.onFeat(feat)
  g.pocket.collect('ration', 0)
  frame()
  g.pocket.work('Inspection', 90, true)
  for (let i = 0; i < 4; i++) g.pocket.read(i)
  for (let i = 0; i < 8; i++) g.pocket.visit(i)
  g.pocket.prepare(false)
  g.pocket.share()
  g.pocket.post('Hora', 30, {}, { tuned: true, bestConcert: 45 })
  for (let i = 0; i < 8; i++) g.pocket.photograph(i)
  for (let i = 0; i < 4; i++) {
    g.pocket.reachMetro(i)
    g.pocket.recoverParcel(i)
    g.pocket.returnParcel((i + 1) % 4)
  }
  g.pocket.saveAtCec(200)
  for (let i = 1; i <= 4; i++) g.pocket.stampPassbook(i)
  g.pocket.feast()
  for (let i = 0; i < 3; i++) g.pocket.serve(i)
  g.pocket.post('Costinești', 0, {}, { hotelKey: 2, volleyWins: 1, mates: 7, dance: 65 })
  for (const id of trials) g.pocket.post(courses[id].name, 0, {}, { [id]: Math.round(courses[id].gold * 100) })
  g.driveFromGarage(21, 'Pursuit')
  g.car.body.setLinearVelocity({ x: 0, y: -49 })
  g.chaseResult = { escaped: true, seconds: 26.1 }
  frame()
  assert.equal(book.count, 44)
  g.pocket.post(
    'Transfăgărășan',
    0,
    {},
    {
      trailBook: 31,
      samplers: 1,
      salvage: 3,
      crossings: 1,
      dispatches: 1,
      rallyRecords: stagesACR.map((c) => {
        const n = Math.ceil((c.end - c.start) / 465)
        return Array.from({ length: n }, (_, i) => Math.round((c.gold * 100 * (i + 1)) / n))
      }),
    }
  )
  frame()
  assert.equal(book.count, 52)
  g.pocket.post('Evangelia', 0, {}, { epava: 1023, leap: 90 })
  frame()
  assert.equal(book.count, 56)
  const table = dishes.map((id) => ({ id, from: 'veta', left: goods[id].pieces }))
  g.pocket.post('', 0, {}, { pile: { ...emptyPile(), table, evenings: 1 } })
  frame()
  assert.equal(book.count, 60)
  assert.equal(new Set(book.pending).size, ids.length)
  assert.equal(book.pending.length, ids.length)
  const restored = new Profile(writes.at(-1))
  for (const id of ids) assert.equal(restored.progress(id), target(id), id)
  assert.equal(restored.count, book.count)
  assert.equal(restored.last, book.last)
  assert.equal(restored.pending.length, 0)
})

test('Litoral follows completed activities, preserves distinct chess progress and honours the 65% cutoff', () => {
  const { book, g, frame, writes } = run()
  const mark = (patch) => {
    assert.ok(g.pocket.post('Costinești', 0, {}, patch))
    frame()
  }
  mark({ hotelKey: 1, volleyWins: 0, dance: 64, mates: 4 })
  assert.equal(book.count, 0)
  assert.equal(book.progress('checkmate'), 1)
  mark({ mates: 4 })
  assert.equal(writes.length, 1)
  mark({ mates: 5 })
  assert.equal(book.progress('checkmate'), 2)
  assert.equal(new Profile(writes.at(-1)).progress('checkmate'), 2)
  mark({ hotelKey: 2 })
  mark({ volleyWins: 1 })
  mark({ dance: 65 })
  mark({ mates: 7 })
  mark({ volleyWins: 2, dance: 99 })
  assert.deepEqual(book.pending, ['forumKey', 'doubles', 'ringDance', 'checkmate'])
  assert.equal(writes.length, 6)
  const restored = new Profile(writes.at(-1))
  assert.equal(restored.count, 4)
  assert.equal(restored.last, 'checkmate')
  assert.equal(restored.progress('checkmate'), 3)
  assert.equal(restored.pending.length, 0)
})

test('a nautical finish earns its pin while each gold needs a distinct qualifying centisecond time', () => {
  const { book, g, frame, writes } = run()
  const record = (id, delta) => {
    const time = Math.round(courses[id].gold * 100) + delta
    assert.ok(g.pocket.post(courses[id].name, 0, {}, { [id]: time }))
    frame()
    assert.equal(book.times[id], time)
  }
  frame()
  assert.equal(book.count, 0)
  for (const id of trials) record(id, 1)
  assert.deepEqual(book.pending, [...trials])
  assert.equal(book.progress('tripleGold'), 0)
  record('lakeTime', 0)
  assert.equal(book.progress('tripleGold'), 1)
  assert(book.has('tripleGold', 1) && !book.has('tripleGold', 0))
  const count = writes.length
  record('lakeTime', -1)
  record('lakeTime', -2)
  assert.equal(writes.length, count)
  record('seaTime', -1)
  const partial = new Profile(writes.at(-1))
  assert.equal(partial.progress('tripleGold'), 2)
  assert(partial.has('tripleGold', 2) && !partial.has('tripleGold', 0))
  record('swimTime', 0)
  record('swimTime', -1)
  assert.equal(book.count, 4)
  assert.deepEqual(book.pending, [...trials, 'tripleGold'])
  const done = new Profile(writes.at(-1))
  assert.equal(done.last, 'tripleGold')
  assert.equal(done.progress('tripleGold'), 3)
  assert.equal(done.pending.length, 0)
})

test('the ticket office restores prior bests silently and damaged or unfinished trials cannot earn awards', () => {
  const writes = []
  const book = new Profile('{"tripleGold":8}', (raw) => writes.push(raw))
  const archive = new Archive()
  for (const time of [0, -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    book.restore(null, archive, false, { swimTime: time, lakeTime: time, seaTime: time })
  }
  assert.equal(book.count, 0)
  assert.equal(writes.length, 0)
  const times = Object.fromEntries(trials.map((id) => [id, Math.round(courses[id].gold * 100)]))
  const pocket = new Pocket(JSON.stringify({ lei: 45, ...times }))
  book.restore(null, archive, false, pocket.book)
  assert.equal(book.count, 4)
  assert.deepEqual(book.pending, [])
  assert.deepEqual(book.times, times)
  assert.equal(writes.length, 1)
  const restored = new Profile(writes.at(-1), (raw) => writes.push(raw))
  restored.restore(null, archive, false, pocket.book)
  assert.equal(writes.length, 1)
  assert.deepEqual(restored.times, times)
  assert.deepEqual(restored.pending, [])
})

test('the original pins keep their positions and the two new racks have eight distinct enamel dies', () => {
  assert.equal(groupSize, 4)
  assert.equal(groups.length, 15)
  assert.deepEqual(groups.slice(8), [
    'Litoral',
    'Nautic',
    'Munții Făgăraș',
    'Transfăgărășan',
    'Legende',
    'Evangelia',
    'Revelion',
  ])
  assert.equal(ids[31], 'prize')
  assert.deepEqual(ids.slice(32, 40), [
    'forumKey',
    'doubles',
    'checkmate',
    'ringDance',
    'swimTime',
    'lakeTime',
    'seaTime',
    'tripleGold',
  ])
  const old = new Profile('{"prize":1,"last":"prize","checkmate":8}')
  assert.equal(old.last, 'prize')
  assert.equal(old.count, 1)
  assert.equal(old.progress('checkmate'), 0)
  const pins = ids.map(emblem)
  for (const [i, svg] of pins.entries()) {
    assert.ok(svg.includes('die-' + Math.floor(i / groupSize)))
    assert.doesNotMatch(svg, /undefined|NaN|<image\b|<use\b/)
  }
  assert.equal(new Set(pins).size, ids.length)
})

test('Invalid masks and out-of-range counts cannot forge achievements or break the profile', () => {
  const profile = new Profile('{"paper":8,"spectrum":8,"journey":-1,"patrol":1,"jobs":2.5,"last":"made-up"}')
  assert.equal(profile.count, 1)
  assert.equal(profile.last, undefined)
  assert.equal(profile.earned('patrol'), true)
  for (const valid of ['null', '[1,2]', '{}', '{malformed']) {
    const empty = new Profile(valid)
    empty.restore(valid, new Archive(), false)
    assert.equal(empty.count, 0)
  }
})
