import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Pocket } from '../src/life/pocket.ts'
import { Archive } from '../src/plan/archive.ts'
import { jobs, tapes } from '../src/plan/districts.ts'
import { newsTime, phoneTime, Simulation } from '../src/simulation.ts'
import { inEnglish } from '../src/audio/english.ts'
import { distance, kiosks } from '../src/world.ts'

const none = new Set()
function play(stage, archive = new Archive(null, () => {})) {
  const saves = []
  const g = new Simulation(
    [],
    () => {},
    (s) => saves.push(JSON.stringify(s)),
    true,
    archive,
    new Pocket()
  )
  g.load(null)
  g.state.stage = stage
  return { g, saves, step: (seconds) => Array.from({ length: seconds * 60 }, () => g.step(none, 1 / 60)) }
}
const titles = (g) => g.life.form.choices.map((c) => c.title)

test('The neighbours chip in three times on the way to the hot water', () => {
  const { g } = play('brief')
  let lei = g.pocket.lei
  const paid = {}
  while (g.state.stage !== 'free') {
    g.advance()
    if (g.pocket.lei !== lei) paid[g.state.stage] = g.pocket.lei - lei
    lei = g.pocket.lei
  }
  assert.deepEqual(paid, { alex: 45, tower: 90, free: 240 })
})

test('Every arrest hands Ilie a slip. The wording changes twice, the number keeps counting', () => {
  const { g, saves } = play('alex')
  const seen = []
  for (let i = 1; i <= 4; i++) {
    g.recover(true)
    assert.equal(g.state.arrests, i)
    assert.ok(g.receipt.loose && g.receipt.until > g.time)
    assert.equal(g.receipt.paper.id, 'NR. ' + i)
    assert.ok(inEnglish(g.receipt.paper.copy))
    seen.push(g.receipt.paper.copy)
  }
  assert.equal(new Set(seen).size, 3)
  assert.equal(seen[3], seen[2])
  g.save(g.state)
  g.load(saves.at(-1))
  assert.equal(g.state.arrests, 4)
  assert.equal(g.receipt, undefined)
  g.driveFromGarage(0)
  g.recover(true)
  assert.equal(g.receipt, undefined, 'a test drive keeps no police record')
})

test('The story clock stops at the ending and stays out of saves that began without one', () => {
  const { g, step, saves } = play('desk')
  step(2)
  assert.ok(Math.abs(g.state.clock - 2) < 0.02)
  g.advance()
  const total = g.state.clock
  step(2)
  assert.equal(g.state.clock, total)
  const old = JSON.parse(saves.at(-1))
  delete old.clock
  delete old.arrests
  old.stage = 'alex'
  g.load(JSON.stringify(old))
  step(1)
  assert.equal(g.state.clock, -1)
  assert.equal(g.state.arrests, 0)
})

test('The valve opens, then the news cuts in, then the phone rings', () => {
  const { g, step, saves } = play('desk')
  assert.equal(g.valve, 0)
  g.advance()
  const start = g.time
  assert.equal(g.valve, 0)
  assert.equal(g.flowing, false)
  step(0.6)
  assert.ok(g.valve > 0.4 && g.valve < 0.55)
  step(0.7)
  assert.ok(g.flowing)
  assert.ok(Math.abs(g.winEnd - start - 1.25 - newsTime) < 1e-9)
  assert.ok(Math.abs(g.lineEnd - g.winEnd - phoneTime) < 1e-9)
  // Coming back to a finished story skips straight to the running water.
  g.load(saves.at(-1))
  assert.ok(g.flowing && g.winEnd <= g.time)
})

test('The notice is signed according to the choice, and every lead sets the GPS', () => {
  const { g } = play('desk')
  g.lift(true)
  g.state.supply = 'city'
  g.advance()
  assert.ok(g.epilogue && g.state.upstairs)
  g.life.show('aviz')
  assert.match(g.life.form.text, /toată lumea/)
  assert.ok(inEnglish(g.life.form.text))
  assert.deepEqual(titles(g), ['Du-te acasă', 'Planul cincinal', 'Casete sub tejghea', 'Ieși la plimbare'])
  g.life.form.choices[1].select()
  assert.equal(g.life.panel, undefined)
  assert.equal(g.plan.tracking, jobs[0])
  g.life.show('aviz')
  g.life.form.choices[2].select()
  assert.equal(g.plan.tracking, tapes[0])
  g.life.show('aviz')
  g.life.form.choices[0].select()
  assert.ok(g.waypoint && !g.plan.tracking)

  g.state.supply = 'block'
  g.life.show('aviz')
  assert.match(g.life.form.text, /numai la scara B/)
  assert.ok(inEnglish(g.life.form.text))
  assert.equal(titles(g)[0], 'Dă și la vecini')
  g.life.form.choices[0].select()
  const nearest = Math.min(...kiosks.map((k) => distance(k, g.player)))
  assert.equal(distance(g.waypoint, g.player), nearest)
  // With the relays taken over there is only the walk home left to do.
  g.state.hacked = [0, 1, 2]
  g.life.show('aviz')
  assert.equal(titles(g)[0], 'Du-te acasă')
  // Setting the GPS is all that can be done before the lift ride down.
  assert.ok(g.plan.restricted)
})

test('The notice waits for the end of the call, and for whatever else is open', () => {
  const { g, step } = play('desk')
  g.lift(true)
  g.advance()
  const due = g.lineEnd
  step(2)
  // Any document silences whoever is speaking.
  g.life.show('bag')
  g.life.close()
  assert.ok(g.time >= g.lineEnd && !g.noticeDue)
  step(due - g.time - 0.1)
  assert.ok(!g.noticeDue)
  step(0.2)
  assert.ok(g.noticeDue)
  g.life.show('bag')
  assert.ok(!g.noticeDue)
  g.life.close()
  g.plan.panel = { kind: 'book' }
  assert.ok(!g.noticeDue)
  g.plan.panel = undefined
  assert.ok(g.noticeDue)
})

test('A key pressed as the notice opens does not answer it', () => {
  const { g } = play('free')
  g.state.supply = 'city'
  for (const [arrow, row] of [
    ['ArrowDown', 0],
    ['ArrowUp', 3],
  ]) {
    g.life.show('aviz')
    for (const code of ['KeyE', 'Space', 'Enter']) g.life.key(code)
    assert.equal(g.life.panel, 'aviz')
    g.life.key(arrow)
    assert.equal(g.life.selected, row)
  }
  g.life.key('KeyE')
  assert.equal(g.life.panel, undefined)
})

test('Finished work drops off the notice', () => {
  const { g } = play('free')
  for (const id of jobs) g.plan.archive.done.add(id)
  for (const t of tapes) g.plan.archive.done.add(t.id)
  g.state.supply = 'city'
  g.life.show('aviz')
  assert.deepEqual(titles(g), ['Du-te acasă', 'Ieși la plimbare'])
})
