import assert from 'node:assert/strict'
import test from 'node:test'
import { inEnglish } from '../src/audio/english.ts'
import { Pocket } from '../src/life/pocket.ts'
import { routes, stations } from '../src/life/places.ts'
import { list } from '../src/pile/advice.ts'
import { bruise, gentle } from '../src/pile/cargo.ts'
import { dishes, enough, goods, hands, strings } from '../src/pile/goods.ts'
import { guestIds, guestLines, seats } from '../src/pile/guests.ts'
import { dishOf, leads, stringOf } from '../src/pile/leads.ts'
import * as lines from '../src/pile/lines.ts'
import { revelionSeconds } from '../src/pile/scenes.ts'
import { emptyPile, readPile } from '../src/pile/state.ts'
import { Simulation } from '../src/simulation.ts'

const none = new Set()
function start(id = 'line', ledger = {}) {
  const written = []
  const raw = JSON.stringify({ ...new Pocket().book, ...ledger })
  const purse = new Pocket(raw, (s) => written.push(s))
  const g = new Simulation(
    [],
    () => {},
    () => {},
    true,
    undefined,
    purse
  )
  g.driveFromGarage(routes[id].style, 'Sunset', id)
  const said = []
  const line = g.line
  g.line = function (text) {
    said.push(text)
    return line.call(this, text)
  }
  return { g, purse, life: g.life, pile: g.life.pile, written, said }
}
const run = (g, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) g.step(none, 1 / 60)
}
const stand = (g, at) => {
  g.hero.place({ ...at })
  // The street reads the new position one step later.
  g.step(none, 1 / 60)
  g.step(none, 1 / 60)
}
const load = (id, more = {}) => ({ id, from: 'veta', left: goods[id].pieces, seen: false, ...more })
const served = (id) => ({ id, from: 'veta', left: goods[id].pieces })
const withPile = (more) => ({ pile: { ...emptyPile(), ...more } })
const pick = (life, test) => {
  const i = life.form.choices.findIndex(test)
  assert.ok(i >= 0, 'no such row on ' + life.panel + ': ' + life.form.choices.map((c) => c.title).join(', '))
  life.select(i)
}

test('every dish has two people behind it, and every lead names a real place', () => {
  for (const id of dishes) {
    const who = new Set(leads.filter((l) => dishOf(l) === id).map((l) => l.who))
    assert.ok(who.size >= 2, id)
    // One way in never needs a string, so a dish cannot depend on another trade.
    assert.ok(
      leads.some((l) => dishOf(l) === id && !l.string),
      id
    )
  }
  for (const id of strings) {
    assert.ok(
      leads.some((l) => stringOf(l) === id),
      id
    )
    assert.ok(
      leads.some((l) => l.string === id),
      id + ' buys nothing'
    )
  }
  const fresh = new Pocket().book
  for (const l of leads) {
    assert.ok(stations[l.at(fresh)], l.id)
    assert.ok(l.task(fresh).endsWith('.'), l.id)
  }
  assert.equal(new Set(leads.map((l) => l.id)).size, leads.length)
})

test('saves from before the table open with an empty one, and a bad entry harms nothing else', () => {
  const { pile, ...old } = JSON.parse(JSON.stringify(new Pocket().book))
  assert.ok(pile)
  const before = new Pocket(JSON.stringify({ ...old, lei: 319, shifts: 4 }))
  assert.equal(before.lei, 319)
  assert.deepEqual(before.book.pile, emptyPile())
  for (const bad of [null, 7, 'x', [], { table: 'x', loads: [{ id: 'aur', left: 1 }], notes: [3], strings: null }])
    assert.deepEqual(readPile(bad), emptyPile())
  const torn = readPile({
    table: [served('oua'), served('oua'), { id: 'vin', from: 'contele', left: 9 }],
    loads: [load('oua'), load('brad'), load('lumina'), load('cafea'), load('vin')],
    strings: { kent: -1, bilet: 2, miere: 1.5 },
    evenings: 3,
  })
  assert.deepEqual(
    torn.table.map((s) => s.id),
    ['oua']
  )
  assert.deepEqual(
    torn.loads.map((s) => s.id),
    ['brad', 'lumina', 'cafea'],
    'a served dish is not also in the bag'
  )
  assert.equal(torn.loads.length, hands)
  assert.deepEqual(torn.strings, { kent: 0, bilet: 2, miere: 0 })
  assert.equal(torn.evenings, 3)
})

test('everything said has a subtitle and correct Romanian letters', () => {
  const said = [
    ...leads.flatMap((l) => [l.ask, l.give]),
    ...Object.values(lines.welcome).map((s) => s.line),
    ...Object.values(lines.mended).map((s) => s.line),
    ...Object.values(lines.ditch).map((s) => s.said.line),
    ...Object.values(lines.broken),
    ...lines.peephole,
    ...Object.values(lines.caiet),
    ...Object.values(lines.filtru),
    ...[lines.lost, lines.bus, lines.dark, lines.morning, lines.first, lines.second, lines.third],
  ]
  for (const [ro, en] of said) {
    assert.ok(en && inEnglish(ro) === en, ro)
    assert.doesNotMatch(ro, /[şţŞŢ]/, 'cedilla in ' + ro)
  }
  const books = [
    new Pocket().book,
    new Pocket(
      JSON.stringify({ ...new Pocket().book, dinners: 1, hagi: 1, beam: 9800, ...withPile({ spared: true }) })
    ).book,
  ]
  assert.equal([...guestLines(books)].length, guestIds.length * 2)
  for (const [ro, en] of guestLines(books)) assert.ok(ro && en && !/[şţ]/.test(ro))
})

test('a knock breaks a predictable number of eggs and a kerb breaks none', () => {
  const eggs = [load('oua')]
  assert.equal(bruise(eggs, gentle - 0.01).hit, undefined)
  const left = [4, 6, 9, 13, 20].map((v) => bruise(eggs, v).loads[0]?.left ?? 0)
  assert.deepEqual(left, [9, 7, 5, 2, 0])
  assert.deepEqual(bruise(eggs, 9), bruise(eggs, 9))
  const bottles = [load('vin')]
  assert.equal(bruise(bottles, 6).hit, undefined, 'a blanket is enough for a light knock')
  assert.equal(bruise(bottles, 9).loads[0].left, 1)
  assert.equal(
    list([load('oua'), load('vin', { left: 1 }), load('brad')]),
    'ten eggs, 1 bottle of wine and a fir tree'
  )
  assert.equal(list([load('oua', { left: 7 }), load('lumina', { left: 1 })]), '7 eggs and 1 bulb')
  const steady = [load('brad'), load('sarmale')]
  assert.deepEqual(bruise(steady, 25).loads, steady)
})

test('a real crash reaches the goods in the boot', () => {
  const { g, pile } = start('line', withPile({ loads: [load('oua'), load('brad')] }))
  g.state.driving = true
  const wall = { kind: 'wall', dead: false }
  const at = { x: g.car.x, z: g.car.z }
  g.impact({ a: g.car, b: { ...wall }, speed: 2.6, at })
  assert.equal(pile.loads[0].left, 10)
  g.impact({ a: g.car, b: { ...wall }, speed: 9, at })
  assert.equal(pile.loads[0].left, 5)
  g.impact({ a: g.car, b: { ...wall }, speed: 22, at })
  assert.deepEqual(
    pile.loads.map((l) => l.id),
    ['brad'],
    'no dead end: the eggs can be asked for again'
  )
  assert.ok(leads.filter((l) => dishOf(l) === 'oua').every((l) => pile.wanted(l)))
})

test('trading up: oil for eggs at the village gate, then a chair by the sofa', () => {
  const { g, purse, life, pile } = start('ignat')
  stand(g, stations.host)
  life.show('host')
  pick(life, (c) => c.pile === 'ask' && c.title === 'Ouă')
  assert.ok(inEnglish(life.message))
  assert.equal(pile.loads.length, 0)
  life.close()
  purse.post('', 0, { oil: 1 })
  life.show('host')
  pick(life, (c) => c.pile === 'take' && c.title === 'Ouă')
  assert.equal(purse.book.bag.oil, 0)
  assert.deepEqual(
    pile.loads.map((l) => [l.id, l.left]),
    [['oua', 10]]
  )
  life.close()
  stand(g, stations.masa)
  assert.match(g.prompt(), /Masa de Revelion/)
  g.interact()
  assert.equal(life.panel, 'masa')
  pick(life, (c) => c.pile === 'take')
  assert.equal(pile.scene.dish, 'oua')
  assert.ok(life.busy && pile.active)
  const { time } = g
  run(g, 1)
  assert.equal(g.time, time, 'the street waits')
  run(g, 5)
  assert.equal(pile.scene, undefined)
  assert.deepEqual(pile.table, [{ id: 'oua', from: 'veta', left: 10 }])
  assert.equal(pile.loads.length, 0)
})

test('nothing can be taken twice and nobody carries more than three things', () => {
  const { life, pile } = start('ignat', {
    portions: 7,
    ignat: true,
    ...withPile({ loads: ['brad', 'vin', 'cafea'].map((id) => load(id)) }),
  })
  life.show('table')
  pick(life, (c) => c.pile === 'take' && c.title === 'Sarmale')
  assert.equal(pile.loads.length, hands)
  assert.match(life.message, /three things/)
})

test('the bus sees everything, the dark sees nothing, and the notebook always has a free answer', () => {
  const { g, life, pile, said } = start('works', withPile({ loads: [load('brad')] }))
  life.setClock(15)
  assert.ok(life.travel('line'))
  run(g, 3.2)
  assert.equal(pile.book.notes.length, 1)
  assert.ok(pile.loads[0].seen)
  assert.ok(said.some((s) => s.startsWith('Ilie|')))
  const night = start('line', withPile({ loads: [load('brad')] }))
  night.life.setClock(23.5)
  stand(night.g, stations.landing)
  assert.equal(night.pile.book.notes.length, 0)
  assert.ok(night.pile.loads[0].seen)
  const notes = [1, 2].map((minute) => ({ id: 'vin', minute }))
  for (const answer of ['Pune radioul mai tare', 'Citiți-mi și mie']) {
    const day = start('line', withPile({ loads: [load('brad')], notes }))
    day.life.setClock(12)
    stand(day.g, stations.landing)
    assert.equal(day.life.panel, 'caiet')
    pick(day.life, (c) => c.title === answer)
    assert.equal(day.life.panel, undefined)
    assert.equal(day.pile.book.notes.length, 0)
    assert.equal(day.pile.loads.length, 1, 'nothing is taken away')
  }
})

test('the filter looks once, takes nothing and leaves the story alone', () => {
  const notes = [1, 2].map((minute) => ({ id: 'vin', minute }))
  const { g, life, pile } = start('line', withPile({ loads: [load('brad')], notes }))
  life.setClock(12)
  g.state.driving = true
  g.step(none, 1 / 60)
  g.state.driving = false
  g.hero.place({ ...routes.line.hero })
  g.step(none, 1 / 60)
  g.step(none, 1 / 60)
  assert.equal(life.panel, 'filtru')
  pick(life, (c) => c.title === 'E pentru Revelion')
  assert.equal(pile.loads.length, 1)
  assert.ok(pile.loads[0].seen)
  assert.equal(pile.book.notes.length, 2)
})

test('a rumour is true in the morning', () => {
  const { life, purse, pile } = start('line', {
    ration: true,
    fruit: true,
    ...withPile({ rumour: 'milk', notes: [{ id: 'vin', minute: 3 }] }),
  })
  life.show('masa')
  pick(life, (c) => c.title === 'Culcă-te')
  assert.equal(purse.book.ration, false)
  assert.equal(purse.book.fruit, true, 'only what was promised')
  assert.equal(pile.book.rumour, 'none')
  assert.equal(pile.book.notes.length, 0)
  assert.equal(life.clockText, '06:30')
})

test('the evening waits for seven dishes, seats the people who helped and leaves the city open', () => {
  const table = dishes.slice(0, enough - 1).map(served)
  const early = start('line', withPile({ table }))
  assert.equal(early.pile.host(), false)
  const all = start('line', {
    hagi: 1,
    beam: 9000,
    castle: 3,
    salvage: 3,
    hotelKey: 2,
    bestConcert: 80,
    baskets: 1,
    passbook: 4,
    ...withPile({ table: dishes.map(served), friend: true }),
  })
  const { g, life, pile, purse } = all
  assert.equal(pile.guests.length, seats)
  assert.deepEqual(
    pile.guests.slice(0, 3).map((p) => p.id),
    ['mama', 'anica', 'titi']
  )
  life.show('masa')
  pick(life, (c) => c.title === 'Cheamă-i pe toți')
  const beats = new Set()
  let asked = false
  for (let t = 0; t < revelionSeconds + 4 && pile.scene; t += 1 / 60) {
    beats.add(pile.scene.beat)
    if (pile.scene.said) assert.ok(inEnglish(pile.scene.said.line[0]))
    if (pile.scene.shutter) {
      asked = true
      pile.failed()
    }
    g.step(none, 1 / 60)
  }
  assert.ok(asked)
  assert.deepEqual([...beats], ['arrive', 'table', 'dark', 'candles', 'toast', 'balcony', 'photo', 'quiet'])
  assert.equal(purse.book.pile.evenings, 1)
  assert.equal(life.busy, false)
  assert.equal(life.clockText, '00:30')
})

test('the notebook never sends anybody to a counter that has nothing for them', () => {
  const { g, purse, life, pile } = start('line')
  assert.equal(pile.next(1)[0].at, 'ration', 'bread first, as Mama says')
  purse.collect('ration', 0)
  assert.equal(pile.next(1)[0].at, 'masa', 'the first loaf goes straight home')
  for (const l of leads) {
    const { at, detail } = pile.thread(l)
    if (l.string) assert.ok(!pile.next(26).some((n) => n.lead === l), l.id + ' needs a string first')
    if (stringOf(l)) assert.match(detail, /swaps it for/)
    if (at === 'stove') assert.ok(purse.book.bag.bread && purse.book.bag.milk)
  }
  // The counter in front of him is not a place to go.
  purse.work('Presa', 98, false)
  for (const n of pile.next(3, 'slip')) assert.ok(!n.lead?.pages.includes('slip'), n.title)
  stand(g, stations.host)
  life.show('host')
  const asked = life.form.choices.filter((c) => c.pile).map((c) => c.title)
  assert.equal(new Set(asked).size, asked.length, 'one question for each dish')
})

test('every page that closes an activity says what it opens, at any point in the search', () => {
  const pages = [
    ...['slip', 'waybill', 'review', 'verdict', 'hagiResult', 'nadiaResult', 'draculaResult', 'rallyResults'],
    ...['generator', 'nauticalResult'],
  ]
  for (const n of [0, 4, 9])
    for (const page of pages) {
      const { pile } = start('line', withPile({ table: dishes.slice(0, n).map(served) }))
      const form = { issuer: '', title: '', text: '', choices: [] }
      const next = pile.extend(page, form).choices.filter((c) => c.pile === 'next')
      assert.equal(next.length, 2, page + ' with ' + n)
      for (const { title, detail } of next) assert.ok(title && detail.endsWith('.'), page)
    }
  const { pile } = start('line', withPile({ table: dishes.map(served), evenings: 1 }))
  const done = { issuer: '', title: '', text: '', choices: [] }
  assert.equal(pile.extend('slip', done), done, 'a full table asks for nothing')
})

test('each result page ends with two places to go, and G follows the first', () => {
  const { g, life } = start('works')
  life.result = {
    salary: { net: 98, base: 24, piecework: 56, bonus: 18 },
    correct: 8,
    passed: 6,
    quota: 6,
    perfect: false,
    line: 'press',
  }
  g.pocket.work('Presa', 98, false)
  life.show('slip')
  const rows = life.form.choices
  assert.ok(rows.some((c) => c.pile === 'take' && c.title === 'Salată de boeuf'))
  const next = rows.filter((c) => c.pile === 'next')
  assert.equal(next.length, 2)
  assert.notEqual(next[0].title, next[1].title)
  for (const n of next) assert.ok(n.detail.length > 20 && n.detail.length < 110, n.detail)
  life.key('KeyG')
  assert.equal(life.panel, undefined)
  assert.ok(g.waypoint)
  assert.match(life.status.label, /P\.C\.R\./)
})
