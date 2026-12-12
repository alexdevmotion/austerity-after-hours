import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { Archive } from '../src/plan/archive.ts'
import { tapes, booth, projector, jobs } from '../src/plan/districts.ts'

function session() {
  const checkpoints = [],
    records = []
  const a = new Archive(null, (data) => records.push(data))
  const g = new Simulation(
    [projector],
    () => {},
    (s) => checkpoints.push(s),
    false,
    a
  )
  g.load(null)
  const c = g.plan.cinema
  function move(at) {
    const pose = { ...at, yaw: projector.yaw }
    g.hero.place(pose)
    Object.assign(g.state.hero, pose)
  }
  move(booth)
  function step(n) {
    for (let i = 0; i < n; i++) g.step(new Set(), 1 / 60)
  }
  return { a, g, c, records, checkpoints, step, move }
}
test('A tape is required. The projector is solid, reachable and synchronized in the live street', () => {
  const { a, g, c, records, checkpoints, step, move } = session()
  assert(!g.space.fitsPerson(projector, 0, g.hero))
  assert(g.space.fitsPerson(booth, 0, g.hero))
  c.pin(9)
  g.interact()
  assert(!c.active && !g.pin)
  a.discover(tapes[2].id)
  c.pin(9)
  step(1)
  assert.equal(g.goal, booth)
  g.interact()
  assert(c.watching && c.tuning)
  assert.equal(c.active.n, 3)
  assert.equal(c.audio, 0)
  assert(!g.pin)
  const origin = g.time
  for (let i = 0; i < 4; i++) c.adjust(1)
  step(90)
  assert(c.tuning)
  step(20)
  assert(g.time > origin + 1.8)
  assert(!c.tuning && c.watching)
  assert.equal(c.audio, 3)
  move({ x: 4, z: -395 })
  step(1)
  assert(!c.watching && c.active)
  assert.equal(c.audio, 0)
  move({ x: 3, z: -110 })
  step(1)
  assert(!c.active)
  assert.equal(records.length, 1)
  assert.equal(checkpoints.length, 0)
})
test('Coda needs both collections and a completed screening. Cancelling leaves the archive intact', () => {
  const { a, g, c, step, records } = session()
  for (const t of tapes) a.discover(t.id)
  c.pin(9)
  g.interact()
  assert.equal(c.active.n, 1)
  c.leave()
  assert(!c.active)
  for (const j of jobs) a.score(j, 41)
  c.pin()
  g.interact()
  assert.equal(c.active.n, 9)
  c.adjust(4)
  step(606)
  assert.equal(c.audio, 9)
  assert(!a.done.has('anexa-zero'))
  c.leave()
  step(750)
  assert(!a.done.has('anexa-zero'))
  c.pin(9)
  g.interact()
  assert.equal(c.active.n, 9)
  assert(!c.tuning)
  step(656)
  assert(a.done.has('anexa-zero'))
  const last = records.at(-1)
  step(320)
  assert(!c.watching)
  assert.equal(records.at(-1), last)
  const b = new Archive(last)
  assert(b.done.has('anexa-zero') && b.radio && b.complete)
  assert.equal(b.found, 8)
  assert.equal(b.count, 5)
})
test('A screening cannot interrupt a chase. Changing a reel honors the selected tape', () => {
  const { a, g, c, step } = session()
  a.discover(tapes[0].id)
  a.discover(tapes[5].id)
  g.heat(2)
  g.interact()
  assert(!c.watching)
  g.heat(0)
  c.pin(6)
  g.interact()
  assert.equal(c.offset, 4)
  assert.equal(c.active.n, 6)
  c.adjust(-4)
  step(120)
  assert.equal(c.audio, 6)
  g.interact()
  assert.equal(c.active.n, 1)
  assert.equal(c.audio, 1)
  assert(!c.tuning)
  g.heat(3)
  step(1)
  assert(!c.watching)
  assert.equal(c.audio, 0)
})
