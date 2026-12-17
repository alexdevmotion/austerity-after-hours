import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Pocket, spannerPrice } from '../src/life/pocket.ts'
import { Shift, shipment, stationsPerShift } from '../src/life/shift.ts'
import { routes, outings, place, stations, linePlace, stops, neighbours } from '../src/life/places.ts'
import { editions } from '../src/life/press.ts'
import { timetable } from '../src/life/transit.ts'
import { venues } from '../src/night/venues.ts'
import { Simulation } from '../src/simulation.ts'
import { distance } from '../src/world.ts'

function start(id, purse = new Pocket()) {
  const events = [],
    writes = [],
    feats = []
  const g = new Simulation(
    [],
    (e) => events.push(e),
    (s) => writes.push(JSON.stringify(s)),
    true,
    undefined,
    purse
  )
  g.onFeat = (id) => feats.push(id)
  g.driveFromGarage(routes[id].style, 'Sunset', id)
  const { life: l } = g
  const step = (frames = 1, ...keys) => {
    const held = new Set(keys)
    for (let i = 0; i < frames; i++) g.step(held, 1 / 60)
  }
  const go = (p) => {
    g.hero.place(p)
    Object.assign(g.state.hero, p)
  }
  step()
  return { g, l, go, step, events, writes, feats, purse }
}

test('Money, items, stamps and receipts commit together across outings and survive reloading', () => {
  const writes = []
  const p = new Pocket(null, (raw) => writes.push(JSON.parse(raw)))
  assert.equal(p.lei, 75)
  assert.ok(p.collect('ration', 2))
  assert.equal(p.lei, 49)
  assert.ok(!p.collect('ration', 1))
  assert.ok(!p.collect('fruit', 4))
  assert.ok(p.collect('fruit', 0))
  assert.equal(p.lei, 35)
  assert.ok(!p.buy('kit'))
  assert.ok(!p.buy('pork'))
  assert.equal(writes.length, 2)
  assert.equal(writes[1].bag.orange, 2)
  assert.ok(new Pocket(JSON.stringify(writes[1])).hasBasket)
  assert.ok(p.deliver())
  assert.equal(p.book.bag.orange, 1)
  assert.equal(p.lei, 77)
  assert.ok(!p.deliver())
  assert.ok(!p.work('bad', 0, false))
  assert.ok(!p.canPost(-90))
  assert.ok(!p.canPost(1, { oil: 100 }))
  assert.equal(writes.length, 3)
  assert.ok(p.work('CTC', 98, true))
  assert.equal(p.book.shifts, 1)
  assert.equal(p.book.checks, 1)
  assert.ok(!p.book.ration && !p.book.fruit)
  assert.ok(p.saveAtCec(125))
  assert.ok(!p.saveAtCec(-126))
  assert.ok(!p.saveAtCec(100))
  assert.equal(p.lei, 50)
  assert.equal(p.book.savings, 125)
  assert.ok(p.saveAtCec(-125))
  assert.equal(p.lei, 175)
  assert.deepEqual(new Pocket(JSON.stringify(writes.at(-1))).book, p.book)
})
test('Corrupt pockets do not grant money, food, holiday credit or clippings', () => {
  for (const raw of ['', 'not-json', '{"lei":-1}', '{"lei":2.5}', 'null', '[1]'])
    assert.equal(new Pocket(raw).lei, 75)
  const p = new Pocket(
    '{"lei":5,"bag":{"kit":300,"bread":-1,"milk":1},"portions":7,"papers":16,"visits":4095,"shifts":-1,"history":[{}]}'
  )
  assert.equal(p.count, 1)
  assert.equal(p.book.bag.milk, 1)
  assert.equal(p.book.portions + p.book.papers + p.book.visits + p.book.shifts, 0)
  assert.equal(p.book.history.length, 0)
})

test('All six on-foot starts have an immediate E action and leave the campaign untouched', () => {
  for (const id of outings) {
    const { g, l, writes } = start(id)
    assert.equal(l.quick, id)
    assert.match(g.prompt(), /^E\|/)
    assert.equal(g.state.driving, false)
    assert.ok(distance(g.player, routes[id].hero) < 0.02)
    g.interact()
    assert.ok(l.active, id)
    assert.equal(g.action.ready, false)
    g.vehicle()
    assert.equal(g.transfer, null)
    l.cancel()
    g.save(g.state)
    assert.deepEqual(writes, [])
  }
})

test('Waiting physically advances Ilie past the queue through checkout exactly once', () => {
  const { g, l, purse, step, feats } = start('line')
  g.interact()
  assert.equal(l.queue.ahead, 8)
  step(265)
  assert.equal(l.queue.ahead, 7)
  assert.ok(distance(g.player, linePlace('ration', 7)) < 0.5)
  assert.equal(l.queue.people[0].slot, -1)
  step(1020)
  assert.equal(l.panel, 'ration')
  assert.ok(distance(g.player, stations.ration) < 0.5)
  assert.equal(purse.lei, 75)
  const t = g.time
  step(60, 'KeyS')
  assert.equal(g.time, t)
  l.key('Enter')
  assert.equal(l.panel, undefined)
  assert.equal(purse.lei, 66)
  assert.ok(purse.book.ration)
  assert.equal(l.queue, undefined)
  assert.deepEqual(feats, ['provisions'])
  g.interact()
  assert.equal(g.life.tracked?.key, 'works')
  assert.equal(purse.lei, 66)
})

test('Bottles hold the original queue while another shop serves the player, then a grocery delivery pays', () => {
  const { g, l, step, go, purse } = start('line')
  g.interact()
  step(210)
  g.interact()
  assert.equal(l.holding.id, 'ration')
  assert.deepEqual(l.fruitLead, linePlace('fruit', 3))
  assert.deepEqual(g.pin, l.holding.goal)
  assert.match(l.status.hint, /Oranges at Fructe/)
  const left = l.holding.secondsLeft
  go(linePlace('fruit', 3))
  g.interact()
  assert.equal(l.queue.id, 'fruit')
  assert.ok(!l.fruitLead)
  assert.match(l.status.hint, /Alimentara/)
  step(520)
  assert.equal(l.panel, 'fruit')
  assert.ok(l.holding.ahead < 6)
  assert.ok(l.holding.secondsLeft < left)
  l.key('Digit1')
  assert.ok(!l.fruitLead)
  const bag = l.holding
  go(bag.goal)
  g.interact()
  assert.equal(l.queue, bag)
  step(850)
  assert.equal(l.panel, 'ration')
  l.key('Digit1')
  assert.ok(purse.hasBasket)
  assert.equal(purse.lei, 52)
  go(stations.basket)
  g.interact()
  l.key('KeyE')
  assert.equal(purse.lei, 94)
  assert.equal(purse.book.baskets, 1)
  assert.equal(purse.book.bag.orange, 1)
})

test('Leaving bottles warns before boarding and still explains the lost place on arrival', () => {
  const { g, l, step, purse } = start('line')
  g.interact()
  step(40)
  g.interact()
  assert.ok(l.holding)
  assert.match(timetable(g).rows, /Leave queue/)
  assert.match(timetable(g).info, /place at Alimentara/)
  assert.match(timetable(g, true).info, /place at Alimentara/)
  l.pin('works')
  assert.equal(l.fruitLead, undefined)
  assert.equal(purse.lei, 75)
  assert.ok(l.travel('works'))
  l.key('Space')
  step()
  assert.equal(purse.lei, 74)
  assert.equal(l.holding, undefined)
  assert.ok(g.toastEnd > g.time)
  assert.match(g.toast, /Gave up your place at Alimentara/)
  assert.doesNotMatch(timetable(g).rows, /Leave queue/)
})
test('If the turn is missed a saved place expires and clears the milk bag', () => {
  const { g, l, step } = start('line')
  g.interact()
  step(7)
  step(17, 'KeyS')
  assert.ok(l.holding)
  step(2700)
  assert.equal(l.holding, undefined)
  assert.equal(l.lines[0].ahead, 8)
  assert.ok(!g.pocket.book.ration)
})

test('No money still allows a trip to work. A driver, chase and story escape cannot use transit', () => {
  const { g, l, step, purse } = start('line', new Pocket('{"lei":0}'))
  const parked = { ...g.state.car }
  g.heat(1)
  assert.ok(!l.travel('works'))
  g.heat(0)
  g.state.stage = 'escape'
  assert.ok(!l.travel('works'))
  g.state.stage = 'free'
  g.state.driving = true
  assert.ok(!l.travel('works'))
  g.state.driving = false
  assert.ok(!l.travel('not-a-stop'))
  assert.ok(l.travel('works'))
  step(190)
  assert.ok(distance(g.player, routes.works.hero) < 0.03)
  assert.equal(purse.lei, 0)
  assert.ok(distance(g.car, parked) < 0.01)
  assert.ok(!l.moving)
  assert.ok(l.pin('line'))
  assert.equal(g.pin, stops[0])
})

test('Every manufacturing manifest has a pass, diameter fault and hole fault, with a real quota tradeoff', () => {
  for (let i = 0; i < 120; i++) {
    const stock = shipment(i)
    assert.deepEqual(stock, shipment(i))
    assert.ok(stock.some((p) => p.holes !== 4))
    assert.ok(stock.some((p) => Math.abs(p.diameter - 64) > 2))
    assert.equal(stock.filter((p) => p.holes === 4 && Math.abs(p.diameter - 64) <= 2).length, 5 + (i % 2))
  }
  const abandoned = new Shift('inspection', 0)
  abandoned.tick(125)
  assert.equal(abandoned.index, 0)
  abandoned.decide('pass')
  assert.equal(abandoned.decide('pass'), undefined)
  for (let i = 0; i < 30; i++) abandoned.tick(12)
  assert.ok(abandoned.complete)
  assert.equal(abandoned.salary.net, 0)
})

test('Both production benches pay for eight real decisions, stamp overtime and restock the lines', () => {
  const { g, l, step, purse, feats, go } = start('works')
  purse.collect('ration', 0)
  for (const id of ['inspection', 'press']) {
    go(stations[id])
    g.interact()
    assert.equal(l.panel, id)
    l.key('Enter')
    assert.ok(l.shift && l.shift.line === id)
    const work = l.shift
    for (let i = 0; i < stationsPerShift; i++) {
      if (id === 'inspection') {
        const { holes, diameter } = work.part
        l.key(holes === 4 && Math.abs(diameter - 64) <= 2 ? 'KeyA' : 'KeyD')
      } else {
        for (let ticks = 0; !work.linedUp && ticks < 160; ticks++) step()
        l.key('Space')
      }
      assert.equal(work.correct, i + 1)
      step(44)
    }
    assert.equal(l.panel, 'slip')
    assert.ok(l.result.perfect)
    assert.equal(l.result.salary.net, id === 'press' ? 128 : 98)
    assert.ok(purse.hasSpanner)
    assert.equal(l.form.text.includes('Cheie franceză'), id === 'inspection')
    l.key('Enter')
    assert.ok(!purse.book.ration)
  }
  assert.equal(purse.lei, 292)
  assert.equal(purse.book.shifts, 2)
  assert.deepEqual(feats, ['norm', 'norm'])
})

test('Tehnometal sells one permanent spanner, respects perfect shifts and never double-debits a stale ticket', () => {
  let raw = null
  const open = () =>
    new Pocket(
      raw,
      (v) => {
        raw = v
      },
      () => raw
    )
  const buyer = open(),
    old = open()
  const { g, go, l } = start('promenade', buyer)
  go(stations.parts)
  g.interact()
  assert.equal(l.panel, 'parts')
  assert.equal(l.form.choices[2].badge, spannerPrice + ' lei')
  l.key('Digit3')
  assert.ok(!l.panel && buyer.hasSpanner && g.action.wrench)
  assert.equal(buyer.lei, 75 - spannerPrice)
  assert.ok(open().hasSpanner && !old.buySpanner())
  assert.equal(open().lei, buyer.lei)
  g.action.equip(0)
  g.interact()
  assert.equal(l.form.choices[2].badge, 'Equip · 5')
  l.key('Digit3')
  assert.equal(buyer.lei, 75 - spannerPrice)
  assert.ok(g.action.wrench)
  const worker = new Pocket('{"lei":17,"checks":1,"shifts":1}')
  assert.ok(worker.hasSpanner && !worker.buySpanner())
  const poor = new Pocket('{"lei":53,"spanner":1}')
  assert.ok(!poor.hasSpanner && !poor.buySpanner())
  assert.equal(poor.lei, 53)
})

test('A postcard never hides the door of a called vehicle. E still collects it and the original pin is preserved', () => {
  const { g, l, go } = start('promenade')
  assert.ok(l.travel('see-unirea'))
  l.key('Space')
  assert.match(g.prompt(), /^E\|Postcard/)
  l.trackStation('bank')
  const pin = g.waypoint
  g.callCar()
  assert.ok(g.pickup)
  assert.equal(g.pickup, g.state.car)
  assert.equal(g.waypoint, pin)
  g.vehicle()
  assert.match(g.toast, /m.*F by the door/)
  const car = g.car,
    p = g.hero,
    d = distance(car, p)
  go({ x: car.x + ((p.x - car.x) * 3.9) / d, z: car.z + ((p.z - car.z) * 3.9) / d, yaw: 0 })
  assert.equal(g.pickup, null)
  assert.equal(g.availableCar, car)
  assert.match(g.prompt(), /^F\|Drive/)
  g.interact()
  assert.equal(l.panel, 'postcard')
})

test('The newsstand explicitly dates four periods and never pays twice for the same edition', () => {
  const { g, l, purse } = start('promenade')
  g.interact()
  for (let i = 0; i < 4; i++) {
    assert.equal(l.panel, 'paper')
    const index = l.nextPaper
    const e = editions[index]
    l.select(e.years.findIndex((y) => y !== e.year))
    assert.equal(l.message, e.clue)
    assert.equal(purse.lei, 75 + i * 6)
    l.select(e.years.indexOf(e.year))
    assert.equal(l.panel, 'article')
    assert.ok(l.form.issuer.includes(String(e.year)))
    assert.equal(purse.lei, 75 + (i + 1) * 6)
    assert.ok(!purse.read(index))
    l.key('Enter')
  }
  assert.ok(purse.hasScrapbook)
  assert.equal(l.nextPaper, -1)
  assert.equal(purse.lei, 99)
})

test('Ignat requires a separate affirmative decision, hides the transition and keeps the household meal', () => {
  const { g, l, purse, go, step } = start('ignat')
  g.interact()
  assert.equal(l.panel, 'host')
  l.select(0)
  assert.equal(g.pin, stations.pen)
  go(place('village', -10.61, 16.9))
  g.interact()
  assert.equal(l.panel, 'pen')
  l.select(1)
  assert.equal(l.panel, 'confirm')
  l.key('Enter')
  assert.ok(!l.moving && !purse.book.ignat)
  g.interact()
  l.select(1)
  l.select(1)
  assert.equal(l.moving.kind, 'ignat')
  step(30)
  assert.equal(purse.book.ignat, false)
  step(260)
  assert.equal(purse.book.ignat, true)
  assert.equal(purse.book.bag.pork, 2)
  assert.ok(!purse.feast())
  g.interact()
  assert.equal(l.panel, 'table')
  l.select(0)
  for (const [i, n] of neighbours.entries()) {
    assert.equal(l.plate, i)
    go(stations[n.id])
    g.interact()
  }
  assert.equal(l.plate, -1)
  assert.equal(purse.book.portions, 7)
  assert.equal(purse.book.bag.pork, 3)
  assert.ok(!purse.serve(1))
  go(stations.pen)
  assert.doesNotMatch(g.prompt(), /pig pen/)
})

test('Unirea tries on a jacket without billing, sells it once and keeps purchases across visits', () => {
  let saved
  const p = new Pocket('{"lei":290}', (raw) => (saved = raw))
  const { g, l, go } = start('works', p)
  go(stations.clothes)
  g.interact()
  assert.equal(l.panel, 'clothes')
  assert.equal(p.book.visits, 64)
  assert.equal(l.wardrobe, 'palton')
  assert.equal(l.selected, 5)
  l.key('ArrowDown')
  assert.equal(l.wardrobe, 'vacanta')
  l.key('ArrowDown')
  assert.equal(l.wardrobe, 'munte')
  l.key('ArrowDown')
  assert.equal(l.wardrobe, 'courier')
  l.key('ArrowDown')
  assert.equal(l.wardrobe, 'cojoc')
  const a = l.rotation
  l.key('ArrowLeft')
  assert.notEqual(l.rotation, a)
  assert.equal(l.selected, 1)
  assert.equal(p.lei, 290)
  l.close()
  assert.equal(l.wardrobe, 'palton')
  go(stations.fitting)
  g.interact()
  assert.equal(l.panel, 'clothes')
  l.key('Digit2')
  assert.equal(p.lei, 290)
  assert.equal(l.wardrobe, 'cojoc')
  assert.equal(p.book.wearing, 'courier')
  l.select(2)
  assert.equal(l.wardrobe, 'salopeta')
  assert.equal(p.lei, 290)
  l.select(1)
  l.key('KeyE')
  assert.equal(p.lei, 142)
  assert.equal(l.wardrobe, 'cojoc')
  assert.ok(p.owns('cojoc'))
  assert.ok(!p.wear('trening'))
  assert.ok(p.wear('courier'))
  assert.equal(l.wardrobe, 'courier')
  l.show('wardrobe')
  l.key('Digit2')
  assert.equal(l.wardrobe, 'cojoc')
  assert.equal(p.lei, 142)
  const restored = new Pocket(saved)
  assert.equal(restored.book.wearing, 'cojoc')
  assert.equal(restored.lei, 142)
  assert.ok(restored.owns('cojoc'))
  assert.equal(new Pocket('{"lei":5,"wearing":"tribuna","outfits":0}').book.wearing, 'courier')
  assert.equal(new Pocket('{"lei":5,"wearing":"invalid","outfits":31}').book.wearing, 'courier')
  assert.ok(!p.wear('unknown', true))
  go(stations.electro)
  g.interact()
  assert.equal(l.panel, 'electro')
  assert.ok(!l.toggleRadio())
  l.key('Enter')
  assert.equal(p.lei, 46)
  assert.ok(l.broadcast)
  assert.ok(!p.household('radio'))
  assert.ok(l.toggleRadio(false))
  go(stations.pots)
  g.interact()
  assert.equal(l.panel, 'pots')
  l.key('Enter')
  assert.equal(p.lei, 1)
  assert.ok(new Pocket(saved).book.pot)
  assert.ok(p.post('', 0, { tinned: 1 }))
  g.hero.hp = 20
  l.use('tinned')
  assert.equal(g.hero.hp, 50)
})

test('E during the last customer’s handoff accepts the turn and never puts the bag back down', () => {
  const { g, l, step, purse } = start('line')
  g.interact()
  for (let i = 0; i < 1290 && !l.queue.ready; i++) step()
  assert.ok(l.queue.ready)
  assert.ok(l.queue.serving > 0.8)
  assert.equal(l.near.verb, 'Collect your parcel')
  g.interact()
  assert.equal(l.holding, undefined)
  assert.equal(l.panel, 'ration')
  assert.equal(purse.lei, 75)
  l.key('Enter')
  assert.equal(purse.lei, 66)
})

test('A supper feeds two, remains packed on reload and returns a single gift at door 17', () => {
  let raw
  const p = new Pocket(null, (s) => (raw = s))
  assert.ok(!p.prepare(false))
  assert.ok(p.collect('ration', 0))
  const { g, l, go } = start('line', p)
  go(stations.stove)
  assert.equal(l.home.inside, true)
  g.hero.hp = 35
  g.interact()
  assert.equal(l.panel, 'stove')
  l.key('Digit2')
  assert.equal(g.hero.hp, 100)
  assert.equal(g.waypoint, stations.neighbour)
  assert.equal(p.count, 0)
  assert.equal(p.book.packed, true)
  const resume = new Pocket(raw)
  assert.equal(resume.book.packed, true)
  assert.ok(!resume.prepare(false))
  assert.ok(resume.share())
  assert.equal(resume.book.bag.orange, 2)
  assert.equal(resume.book.dinners, 1)
  assert.ok(!resume.share())
  go(stations.neighbour)
  g.interact()
  l.key('Enter')
  assert.equal(p.book.dinners, 1)
  assert.equal(p.book.packed, false)
  assert.equal(g.waypoint, null)
})
test('An enamel pot saves the household oil, one supper still uses one tin', () => {
  const p = new Pocket()
  assert.ok(p.buy('tinned'))
  assert.ok(!p.prepare(true))
  assert.ok(p.household('pot'))
  assert.ok(p.prepare(true))
  assert.equal(p.book.bag.tinned, 0)
  assert.ok(!p.prepare(true))
})
test('Watching TV advances the shared household clock, handles the power cut and freezes street time', () => {
  const { g, l, step, go, purse } = start('line')
  go(stations.television)
  assert.ok(l.home.flat)
  g.interact()
  assert.equal(l.panel, 'television')
  const t = g.time
  l.key('Enter')
  assert.equal(l.panel, 'broadcast')
  assert.equal(l.clockText, '19:00')
  assert.equal(l.home.segment, 0)
  for (let i = 0; i < 5; i++) l.key('ArrowRight')
  assert.equal(l.home.signal, 1)
  assert.ok(purse.book.tuned)
  step(120, 'KeyW')
  assert.equal(g.time, t)
  assert.equal(l.clockText, '19:02')
  l.key('Space')
  assert.equal(l.home.segment, 1)
  l.key('Space')
  assert.equal(l.home.segment, 2)
  assert.equal(l.clockText, '20:32')
  l.key('Space')
  assert.equal(l.home.blackout, true)
  assert.equal(l.home.signal, 0)
  assert.equal(l.clockText, '20:39')
  step(720)
  assert.equal(l.home.blackout, false)
  assert.equal(l.home.signal, 1)
  l.setClock(21.9)
  assert.equal(l.home.segment, 5)
  l.key('Space')
  assert.equal(l.home.segment, -1)
  assert.equal(l.clockText, '22:00')
  l.key('KeyR')
  assert.ok(!l.panel)
  assert.equal(l.home.power, false)
  assert.equal(g.time, t)
})

test('X or leaving by bus gives up a place at the till and restarts the full queue', () => {
  for (const leave of ['X', 'bus']) {
    const { g, l, step, go, purse } = start('line')
    g.interact()
    step(1300)
    assert.equal(l.panel, 'ration')
    l.key('Escape')
    const q = l.holding
    assert.ok(q.ready)
    if (leave === 'bus') {
      assert.ok(l.travel('works'))
      l.key('Space')
      assert.ok(l.travel('line'))
      l.key('Space')
    } else l.cancel()
    assert.equal(q.status, 'idle')
    assert.equal(q.ahead, q.seats)
    assert.equal(q.time, 0)
    assert.equal(q.serving, 0)
    go(stations.ration)
    g.interact()
    assert.notEqual(l.panel, 'ration')
    assert.equal(l.queue, undefined)
    go(linePlace('ration', q.seats))
    assert.match(g.prompt(), /Queue for milk/)
    g.interact()
    assert.equal(l.queue, q)
    assert.equal(q.ahead, 8)
    assert.equal(purse.book.ration, false)
  }
})

test('Suspended campaigns re-price CEC hire and refresh coupons before resuming', () => {
  const { g, l, purse, go, step } = start('promenade')
  go(stations.hire)
  g.interact()
  assert.equal(l.form.choices[1].badge, '22 lei')
  assert.ok(purse.work('CTC', 150, true))
  assert.ok(purse.saveAtCec(200))
  l.refresh()
  assert.equal(l.form.choices[1].badge, 'CEC')
  assert.ok(purse.saveAtCec(-200))
  l.select(1)
  assert.equal(l.panel, 'hire')
  assert.equal(l.form.choices[1].badge, '22 lei')
  assert.equal(purse.lei, 225)
  l.close()
  go(linePlace('ration', 8))
  step()
  g.interact()
  step(1300)
  assert.equal(l.panel, 'ration')
  assert.ok(purse.collect('ration', 0))
  l.refresh()
  assert.equal(l.queue, undefined)
  assert.equal(l.panel, undefined)
  assert.equal(purse.lei, 216)
})

test('Tabs see the same saved wages, coupons and purchases', () => {
  let raw = null
  const open = () =>
    new Pocket(
      raw,
      (next) => {
        raw = next
      },
      () => raw
    )
  const a = open(),
    b = open()
  assert.ok(a.work('CTC', 98, true))
  assert.ok(b.buy('coffee'))
  const c = open()
  assert.equal(c.lei, 171)
  assert.equal(c.book.shifts, 1)
  assert.equal(c.book.bag.coffee, 1)
  assert.equal(a.refresh(), true)
  assert.equal(a.refresh(), false)
  assert.ok(a.collect('ration', 0))
  assert.equal(c.collect('ration', 1), false)
  assert.equal(c.book.ration, true)
  assert.equal(c.book.bag.oil, 0)
  assert.equal(c.book.bag.bread, 1)
  assert.deepEqual(open().book, a.book)
})

test('The home link in the bag preserves a restricted story route', () => {
  const { g, l } = start('line')
  const original = (g.waypoint = { x: 123, z: 321 })
  for (const stage of ['desk', 'gate', 'hold', 'escape', 'evade']) {
    g.state.stage = stage
    l.show('bag')
    const i = l.form.choices.findIndex((c) => c.title === 'Acasă la bloc')
    assert.ok(i >= 0)
    l.select(i)
    assert.equal(g.waypoint, original)
    assert.match(l.message, /mission/)
    l.close()
  }
})

test('Anica can still give two oranges after a full-bag shopping attempt', () => {
  const p = new Pocket()
  assert.ok(p.post('test', 0, { orange: 97, tinned: 1, oil: 1 }))
  assert.ok(p.prepare(true))
  assert.ok(!p.collect('fruit', 0))
  assert.ok(!p.collect('fruit', 1))
  assert.ok(!p.book.fruit)
  assert.ok(p.share())
  assert.equal(p.book.bag.orange, 99)
  assert.equal(p.book.dinners, 1)
})

test('A bus connection keeps the exact walking pin across a full ride, skipped ride and reselection', () => {
  const { g, l, step } = start('works')
  for (const [key, name] of [
    ['phone', 'line'],
    ['bank', 'promenade'],
    ['press', 'works'],
    ['clothes', 'see-unirea'],
    ['pen', 'ignat'],
    ['concert', 'see-concert'],
  ]) {
    l.trackStation(key)
    assert.equal(l.connection?.key, name)
    assert.equal(l.tracked, undefined)
    assert(l.pin(name))
    assert.equal(g.waypoint, stations[key])
    assert(l.travel(l.connection.key))
    if (key === 'phone') step(191)
    else l.key('Space')
    assert(!l.moving)
    assert.equal(g.waypoint, stations[key], key)
    assert.equal(l.connection?.key, name)
    assert(l.errand)
  }
  assert(l.travel('line'))
  l.key('Space')
  assert.equal(g.waypoint, null)
  assert.equal(l.connection, undefined)
})

test('After Dark routes suggest the nearest bus and keep the last walking leg', () => {
  const { g, l } = start('works')
  for (const [id, venue] of Object.entries(venues)) {
    g.waypoint = venue.goal
    assert.equal(g.night.tracked, id)
    const best = l.connection
    assert.ok(best)
    for (const stop of stops) assert.ok(distance(best.landing, venue.goal) <= distance(stop.landing, venue.goal))
    assert(l.pin(best.key))
    assert(l.travel(best.key))
    l.key('Space')
    assert.equal(g.waypoint, venue.goal)
    assert.equal(g.night.tracked, id)
  }
})

test('The eighth decision locks the wages even when X or Escape skips the conveyor animation', () => {
  for (const code of ['KeyX', 'Escape']) {
    const { g, l, step, purse, go, feats } = start('works')
    go(stations.inspection)
    g.interact()
    assert.match(l.form.stamp, /at least 4 parts/)
    l.key('Enter')
    const work = l.shift
    for (let i = 0; i < stationsPerShift; i++) {
      const { holes, diameter } = work.part
      l.key(holes === 4 && Math.abs(diameter - 64) <= 2 ? 'KeyA' : 'KeyD')
      step(i === 7 ? 12 : 44)
    }
    assert.ok(work.graded && !work.complete)
    l.key(code)
    assert.equal(l.panel, 'slip')
    assert.ok(work.complete)
    assert.equal(purse.lei, 173)
    assert.equal(purse.book.shifts, 1)
    l.key(code)
    step(100)
    assert.equal(purse.lei, 173)
    assert.deepEqual(feats, ['norm'])
  }
})

test('Giving up an unfinished batch does not settle a partial shift', () => {
  const { g, l, purse, step, go } = start('works')
  go(stations.inspection)
  g.interact()
  l.key('Enter')
  for (let i = 0; i < 6; i++) {
    l.key('KeyA')
    step(44)
  }
  assert.ok(l.shift.decisions >= 4 && !l.shift.graded)
  l.key('KeyX')
  assert.equal(purse.lei, 75)
  assert.equal(purse.book.shifts, 0)
  assert.equal(l.shift, undefined)
})

test('Calling a paid car in the campaign preserves it across distance and saves until a change of keys', () => {
  let raw
  const p = new Pocket()
  const run = () => {
    const g = new Simulation(
      [],
      () => {},
      (s) => (raw = JSON.stringify(s)),
      true,
      undefined,
      p
    )
    g.load(raw ?? null)
    return g
  }
  const g = run()
  g.hero.place(stations.hire)
  Object.assign(g.state.hero, stations.hire)
  g.step(new Set(), 1 / 60)
  g.interact()
  assert.equal(g.life.panel, 'hire')
  assert.ok(!g.hire(25, 1) && !g.hire(8, 0))
  assert.equal(p.lei, 75)
  g.life.key('Digit2')
  assert.equal(g.state.style, 25)
  assert.ok(g.state.hired)
  assert.equal(p.lei, 53)
  const fiat = g.car
  g.callCar()
  assert.equal(g.car, fiat)
  const after = run()
  assert.equal(after.state.style, 25)
  assert.ok(after.state.hired)
  after.hero.place({ x: -290, z: 235, yaw: 0 })
  after.step(new Set(), 1 / 60)
  assert.ok(!after.nearCar)
  after.callCar()
  assert.equal(after.state.style, 25)
  assert.equal(p.lei, 53)
  assert.ok(distance(after.hero, after.car) < 30)
  const before = JSON.parse(raw)
  before.style = 8
  const tampered = run()
  tampered.load(JSON.stringify(before))
  assert.ok(!tampered.state.hired)
})

test('No space or insufficient cash cannot overwrite the current car or charge an incomplete hire', () => {
  for (const blocked of [true, false]) {
    const { g, l, purse, go } = start('works', new Pocket(blocked ? null : '{"lei":5}'))
    go(stations.hire)
    const car = g.car
    const balance = purse.lei
    g.interact()
    if (blocked) g.parkingSpot = () => undefined
    l.key('Digit2')
    assert.equal(purse.lei, balance)
    assert.equal(g.car, car)
    assert.ok(!g.state.hired)
  }
})

test('Two ration customers trade remarks, the camera yields to manual look, and a held place retains the same story', () => {
  const { g, l, step } = start('line')
  g.interact()
  const q = l.queue
  step(188)
  assert.ok(q.conversation > 0 && q.conversation < 1)
  assert.equal(q.listener(7), q.people[6].body)
  assert.equal(q.listener(6), q.people[7].body)
  assert.match(g.dialogue, /^Nae\|.*tălpile/)
  step(1, 'ArrowLeft')
  assert.equal(q.conversation, undefined)
  step(144)
  assert.equal(g.dialogue, 'Viorica|Pune Scînteia sub picioare.')
  q.leave()
  q.join()
  step(154)
  assert.match(g.dialogue, /^Nae\|.*portocale/)
  assert.equal(q.conversation, undefined)
  q.cancel()
  q.join()
  step(163)
  assert.match(g.dialogue, /^Nae\|.*lumina/)
  q.cancel()
  q.join()
  step(163)
  assert.match(g.dialogue, /^Rodica\|/)
  assert.equal(q.conversation, undefined)
})

test('First person stays in control as the line moves. A stamped fruit counter gets its own reply', () => {
  const { g, l, purse, step } = start('line')
  assert.ok(purse.collect('fruit', 0))
  g.firstPerson = true
  g.interact()
  step(477)
  assert.equal(l.queue.ahead, 5)
  assert.match(g.dialogue, /prins portocale/)
  assert.equal(l.queue.conversation, undefined)
  g.firstPerson = false
  step(150)
  assert.equal(l.queue.conversation, undefined)
  assert.match(g.dialogue, /brad/)
})

test('The battery radio plays through the blackout, follows the listener and yields to the television', () => {
  const { g, l, go, step, purse } = start('line')
  go(stations.landing)
  g.interact()
  assert.equal(l.panel, 'landing')
  l.key('Digit4')
  assert.equal(g.waypoint, stations.wireless)
  go(stations.wireless)
  g.interact()
  assert.equal(l.panel, 'wireless')
  assert.equal(l.home.listening, undefined)
  const r = l.home.wireless
  l.key('Digit1')
  assert.equal(r.station.music, 'tricolor')
  assert.equal(l.home.listening, r)
  step(40)
  assert.ok(Math.abs(r.needle - r.station.mark) < 0.001)
  l.setClock(20 + 37 / 60)
  l.key('Digit6')
  assert.equal(r.station.music, 'shortwave')
  step(253)
  assert.ok(l.home.blackout)
  assert.match(r.caption[0], /Timișoara/)
  assert.match(r.caption[1], /workers walking/)
  l.key('Escape')
  step(350)
  assert.match(r.caption[0], /Operei/)
  go(stations.stove)
  step(264)
  assert.match(r.caption[1], /looking for/)
  go(stations.shelf)
  const atExit = r.time
  step(305)
  assert.equal(l.home.listening, undefined)
  assert.equal(r.time, atExit)
  go(stations.wireless)
  g.interact()
  assert.equal(l.selected, 5)
  step(460)
  assert.ok(r.finished)
  l.key('KeyE')
  assert.ok(!r.finished)
  assert.equal(r.time, 0)
  l.key('Digit7')
  assert.equal(r.channel, 0)
  l.key('Digit5')
  l.key('Escape')
  go(stations.television)
  g.interact()
  assert.equal(l.panel, 'television')
  l.key('Digit1')
  assert.equal(l.home.power, true)
  assert.equal(r.channel, 0)
  l.key('Escape')
  go(stations.wireless)
  g.interact()
  l.key('Digit2')
  assert.equal(l.home.power, false)
  assert.equal(r.channel, 2)
  assert.equal(purse.lei, 75)
})

test('Weather-appropriate clothes open each outing and changing clothes is explicit, free and persistent', () => {
  let saved
  const p = new Pocket(null, (raw) => (saved = raw))
  const { l, g } = start('line', p)
  for (const id of outings) {
    g.driveFromGarage(routes[id].style, 'Sunset', id)
    assert.equal(l.wardrobe, id === 'sea' ? 'vacanta' : id === 'pass' ? 'munte' : 'palton')
  }
  assert.ok(p.owns('palton') && p.owns('courier'))
  assert.ok(p.buy('cake'))
  const story = new Simulation(
    [],
    () => {},
    () => {},
    true,
    undefined,
    new Pocket(saved)
  )
  assert.equal(story.life.wardrobe, 'courier')
  assert.equal(start('promenade', new Pocket(saved)).l.wardrobe, 'palton')
  l.show('wardrobe')
  l.key('Digit1')
  assert.equal(l.wardrobe, 'courier')
  assert.equal(start('promenade', new Pocket(saved)).l.wardrobe, 'courier')
  assert.equal(p.lei, 69)
  const legacy = start('ignat', new Pocket('{"lei":32,"outfits":9,"wearing":"courier"}'))
  assert.equal(legacy.l.wardrobe, 'courier')
  assert.ok(legacy.purse.owns('palton') && legacy.purse.owns('trening'))
  assert.ok(legacy.purse.wear('palton'))
  assert.equal(legacy.purse.lei, 32)
  assert.equal(legacy.l.wardrobe, 'palton')
})

test('After paying for oranges, E walks to the moving bag. E, X and movement only interrupt the walk', () => {
  const { g, l, step, go, purse } = start('line')
  g.interact()
  step(177)
  g.interact()
  const bag = l.holding
  go(linePlace('fruit', 3))
  g.interact()
  step(520)
  l.key('Digit1')
  assert.equal(purse.lei, 61)
  assert.equal(l.holding, bag)
  assert.match(g.prompt(), /Walk back to your bag/)
  for (const stop of [() => g.interact(), () => l.cancel(), () => step(1, 'KeyW')]) {
    g.interact()
    step(2)
    assert.equal(bag.returning, true)
    assert.match(g.prompt(), /Stop walking/)
    stop()
    assert.equal(bag.returning, false)
    assert.equal(l.holding, bag)
  }
  g.interact()
  step(925)
  assert.equal(l.panel, 'ration')
  assert.equal(l.queue, bag)
  assert.ok(distance(g.player, stations.ration) < 0.55)
  l.key('Digit1')
  assert.equal(purse.lei, 52)
  assert.equal(g.waypoint, stations.basket)
  assert.match(l.status.hint, /Tanti Mioara/)
  assert.doesNotMatch(g.prompt() ?? '', /Restock/)
  go(stations.basket)
  g.interact()
  l.key('Digit1')
  assert.equal(purse.lei, 94)
})

test('Bus, street directions and the Unirea postcard lead to the actual counters and performance', () => {
  const { g, l } = start('line')
  const stops = timetable(g).rows
  assert.match(stops, /Play țambal live/)
  assert.match(stops, /Coats, radios &amp; pans|Coats, radios & pans/)
  assert.ok(l.pin('see-unirea'))
  assert.match(timetable(g).info, /central doors/)
  assert.ok(l.travel('see-unirea'))
  l.key('Space')
  assert.match(l.status.hint, /central doors/)
  g.interact()
  assert.equal(l.panel, 'postcard')
  for (const [index, name, id] of [
    [0, 'Confecții', 'clothes'],
    [1, 'Electrice', 'electro'],
    [2, 'Menaj', 'pots'],
  ]) {
    if (index) l.openCard(6, false)
    assert.equal(l.form.choices[index].title, name)
    l.key('Digit' + (index + 1))
    assert.equal(g.waypoint, stations[id])
    assert.match(l.status.hint, /central doors/)
  }
  l.show('clothes')
  assert.match(l.form.text, /1–8/)
  l.key('Digit8')
  assert.equal(l.wardrobe, 'munte')
  l.key('Digit7')
  assert.equal(l.selected, 6)
  assert.equal(l.wardrobe, 'vacanta')
  l.close()
  assert.ok(l.travel('see-concert'))
  l.key('Space')
  assert.match(l.status.hint, /țambal player/)
  l.trackStation('bank')
  assert.doesNotMatch(l.status?.hint ?? '', /țambal player/)
})
