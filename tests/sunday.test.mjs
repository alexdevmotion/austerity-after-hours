import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { Pocket } from '../src/life/pocket.ts'
import { peco, pecoLane } from '../src/peco-site.ts'
import { distance } from '../src/world.ts'
import { carAt, parity, runs } from '../src/life/sunday.ts'
import { registration } from '../src/plates.ts'
const drift = new Set(['ArrowLeft', 'ArrowUp'])
const empty = new Set()
function visit(style = 0, solids = [], p = new Pocket()) {
  const sounds = []
  const g = new Simulation(
    solids,
    (k) => sounds.push(k),
    () => {},
    true,
    undefined,
    p
  )
  g.driveFromGarage(style)
  const l = g.life,
    s = l.sunday
  function step(n = 1, keys = empty) {
    for (let i = 0; i < n; i++) g.step(keys, 1 / 60)
  }
  g.car.place(peco.start)
  Object.assign(g.state.car, peco.start)
  step(3)
  return { g, l, s, step, sounds, p }
}

test('Printed registrations decide the Sunday, including the CEC plate, period registrations and city pickups', () => {
  assert.equal(parity(registration(8, 'prize')), 0)
  assert.equal(parity(registration(6)), 1)
  assert.equal(parity(registration(26)), 1)
  assert.equal(parity(registration(22)), 0)
  for (const style of [0, 6, 22, 26]) {
    const { g, s, l, step } = visit(style)
    assert.match(g.prompt(), /^E\|PECO/)
    const id = parity(s.plate)
    g.interact()
    assert.equal(l.panel, 'coupon')
    l.select(1 - id)
    assert.match(l.message, /other Sunday/)
    assert.equal(s.phase, undefined)
    l.select(id)
    assert.equal(s.phase, 'queue', l.message)
    assert.equal(l.panel, undefined)
    assert.equal(s.ahead, 3)
    assert.equal(g.pin, null)
    step(10, drift)
    assert.equal(g.car.x, peco.start.x)
    s.advance()
    assert.equal(s.ahead, 2)
    s.advance()
    assert.equal(s.ahead, 1)
    s.advance()
    assert.equal(s.phase, 'pump')
    assert.ok(distance(g.car, peco.pump) < 0.01)
    g.interact()
    step(86, drift)
    assert.ok(s.litres > 2 && s.litres < 2.2)
    g.interact()
    assert.equal(s.phase, 'pump')
    step(320)
    assert.equal(s.phase, 'drive')
    assert.equal(s.litres, 10)
    assert.equal(s.cost, 90)
    assert.equal(g.pin, runs[id].target)
    const car = g.car
    g.vehicle()
    assert.ok(g.state.driving && !g.transfer)
    g.callCar()
    step(170, new Set(['KeyW']))
    assert.equal(g.car, car)
    assert.ok(s.remaining < 10)
    assert.ok(s.metres > 5)
    l.cancel()
    assert.equal(g.pin, null)
    assert.equal(g.pocket.lei, 75)
    assert.equal(g.pocket.book.sundays, 0)
    assert.equal(s.phase, undefined)
  }
})
test('Three occupied cars take turns at the pump, with no overlapping bumpers or drive input while waiting', () => {
  const { g, l, s, step } = visit()
  g.interact()
  l.select(0)
  for (let i = 0; i < 910; i++) {
    const age = i / 60
    for (let n = 0; n < 3; n++) assert.ok(carAt(n, age) - carAt(n + 1, age) >= 5.98)
    const before = { ...g.state.car }
    step(1, drift)
    assert.ok(distance(g.car, before) < 0.073)
    assert.ok(Math.abs(g.car.z - 360) < 0.001)
    assert.equal(g.car.hp, 100)
  }
  assert.equal(s.phase, 'pump')
  g.interact()
  step(276)
  g.interact()
  assert.equal(s.phase, 'drive')
  assert.equal(s.remaining, 6.99)
  assert.equal(s.cost, 63)
  g.recover(true)
  assert.equal(s.phase, undefined)
  assert.equal(g.pocket.book.sundays, 0)
})

test('Empty coupons, interrupted deliveries and out-of-range car calls cannot award or debit money', () => {
  const { g, s, l, step } = visit()
  assert.equal(g.pecoCar(6), false)
  g.interact()
  l.select(0)
  for (let n = 0; n < 3; n++) s.advance()
  g.interact()
  step(300)
  g.interact()
  const cash = g.pocket.lei
  s.remaining = 0.00001
  step(90, new Set(['ArrowUp']))
  assert.equal(s.phase, undefined)
  assert.equal(g.pocket.lei, cash)
  assert.equal(s.receipt, undefined)
  assert.ok(g.car.speed > 0)
  assert.equal(g.pocket.finishSunday(2, 89), false)
  const p = new Pocket(JSON.stringify({ lei: cash, sundays: 99 }))
  assert.equal(p.book.sundays, 0)
})

test('A sub-point scuff keeps the bonus until a visible loss, and repairs cannot undo a crash', () => {
  const { g, s, l, step } = visit()
  g.interact()
  l.select(0)
  for (let n = 0; n < 3; n++) s.advance()
  g.interact()
  step(410)
  assert.equal(s.phase, 'drive')
  g.car.hp = 99.73
  step()
  assert.equal(s.clean, true)
  g.car.hp = 98.2
  step()
  assert.equal(s.clean, false)
  g.car.hp = 100
  step()
  assert.equal(s.clean, false)
})

test('The cashier can lend both plate types and sends the family Dacia only to its owner', () => {
  for (const [choice, style, fee] of [
    [0, 0, 0],
    [1, 6, 26],
    [2, 22, 38],
  ]) {
    const { g, l, p, step } = visit()
    g.driveFromGarage(1, 'Sunset', 'works')
    g.hero.place(peco.window)
    Object.assign(g.state.hero, peco.window)
    step(4)
    assert.match(g.prompt(), /PECO/)
    g.interact()
    assert.equal(l.panel, 'peco')
    assert.equal(g.pecoCar(8, true), false)
    l.select(choice)
    assert.equal(g.car.style, style)
    assert.ok(distance(g.car, peco.start) < 0.2)
    assert.equal(l.panel, undefined)
    assert.equal(p.lei, 75 - fee)
    assert.equal(g.waypoint, g.state.car)
  }
})
test('Changing the car at the window frees the right lane and never bills twice for the same keys', () => {
  const { g, s, l, step, p } = visit()
  g.driveFromGarage(1, 'Sunset', 'works')
  g.hero.place(peco.window)
  Object.assign(g.state.hero, peco.window)
  step(4)
  for (const [choice, style, fee] of [
    [0, 0, 0],
    [1, 6, 26],
    [1, 6, 0],
    [2, 22, 38],
    [2, 22, 0],
    [0, 0, 0],
  ]) {
    const cash = p.lei
    g.interact()
    assert.equal(l.panel, 'peco')
    l.select(choice)
    assert.equal(l.panel, undefined, l.message)
    assert.equal(p.lei, cash - fee)
    assert.equal(g.car.style, style)
    assert.ok(distance(g.car, peco.start) < 0.1)
    assert.ok(s.clearLane(g.car))
    step(2)
  }
})

test('A blocked lane declines a paid pickup before it can move a car or debit the wallet', () => {
  const { g, l, step, p } = visit(0, [{ ...pecoLane(-5), d: 1, w: 1, height: 1 }])
  g.driveFromGarage(1, 'Sunset', 'works')
  g.hero.place(peco.window)
  Object.assign(g.state.hero, peco.window)
  step(4)
  g.interact()
  const prev = { ...g.state.car },
    cash = p.lei
  l.select(1)
  assert.equal(l.panel, 'peco')
  assert.match(l.message, /busy/)
  assert.deepEqual(g.state.car, prev)
  assert.equal(p.lei, cash)
})

test('An occupied approach blocks the automatic move, and police and long vehicles need a civilian car', () => {
  const { g, s, l } = visit(0, [{ ...pecoLane(-3), d: 1, w: 1, height: 1 }])
  g.interact()
  l.select(0)
  assert.equal(l.panel, 'coupon')
  assert.equal(s.phase, undefined)
  assert.match(l.message, /blocked/)
  l.close()
  g.state.patrol = 'cruiser'
  g.interact()
  assert.equal(l.panel, undefined)
  assert.match(g.toast, /Private cars/)
  const heavy = visit(9)
  heavy.g.interact()
  assert.equal(heavy.l.panel, undefined)
})

test('Story saves keep the exact place in the PECO queue and pump reading, with a clear fallback', () => {
  let raw
  const p = new Pocket()
  const fresh = () =>
    new Simulation(
      [],
      () => {},
      (s) => (raw = JSON.stringify(s)),
      true,
      undefined,
      p
    )
  const init = visit(6).g.state
  init.hired = true
  let g = fresh()
  g.load(JSON.stringify(init))
  g.interact()
  g.life.select(1)
  const roundtrip = () => {
    const s = g.life.sunday,
      x = g.car.x
    g.save(g.state)
    assert.equal(g.car.x, x, 'saving does not reposition the live car')
    assert.deepEqual(JSON.parse(raw).car, peco.start)
    const next = fresh()
    next.load(raw)
    const t = next.life.sunday
    assert.equal(next.state.hired, true)
    assert.equal(t.phase, s.phase)
    assert.equal(t.ahead, s.ahead)
    assert.equal(t.route, 1)
    assert.equal(t.litres, s.litres)
    assert.equal(t.flowing, s.flowing)
    assert.ok(distance(next.car, g.car) < 0.09)
    assert.equal(p.lei, 75)
    g = next
  }
  for (const n of [0, 220, 425]) {
    for (let i = 0; i < n; ++i) g.step(empty, 1 / 60)
    roundtrip()
  }
  g.life.sunday.advance()
  assert.equal(g.life.sunday.phase, 'pump')
  roundtrip()
  g.interact()
  for (let i = 0; i < 241; ++i) g.step(empty, 1 / 60)
  roundtrip()
  const broken = JSON.parse(raw)
  broken.refuel.litres = -1
  const safe = fresh()
  safe.load(JSON.stringify(broken))
  assert.equal(safe.life.sunday.phase, undefined)
  assert.match(safe.prompt(), /Sunday delivery/)
  g.interact()
  assert.equal(g.life.sunday.phase, 'drive')
  const up = new Set(['ArrowUp'])
  for (let i = 0; i < 135; i++) g.step(up, 1 / 60)
  const { remaining, metres } = g.life.sunday
  assert.ok(metres > 4 && remaining < g.life.sunday.litres)
  g.save(g.state)
  const next = fresh()
  next.load(raw)
  assert.equal(next.life.sunday.phase, 'drive')
  assert.equal(next.life.sunday.remaining, remaining)
  assert.equal(next.life.sunday.metres, metres)
  assert.ok(distance(next.car, g.car) < 0.01)
  assert.equal(next.pin, runs[1].target)
  next.step(empty, 1 / 60)
  assert.equal(next.life.sunday.phase, 'drive')
  const corrupt = JSON.parse(raw)
  corrupt.refuel.remaining = 99
  const ignored = fresh()
  ignored.load(JSON.stringify(corrupt))
  assert.equal(ignored.life.sunday.phase, undefined)
  assert.equal(p.lei, 75)
  g = next
  g.life.cancel()
  g.save(g.state)
  assert.ok(!JSON.parse(raw).refuel)
})

test('Unattended vehicles parked midway in the queue do not get boxed in by new customers', () => {
  const { g, s, step } = visit()
  g.car.place(pecoLane(-6))
  Object.assign(g.state.car, pecoLane(-6))
  g.load(JSON.stringify(g.state))
  step(15)
  assert.ok(s.positions.every((m) => m === Infinity))
  step(150, new Set(['ArrowUp']))
  assert.ok(g.car.x < peco.pump.x)
  assert.equal(g.car.hp, 100)
})
