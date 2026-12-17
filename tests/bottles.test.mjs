import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Pocket } from '../src/life/pocket.ts'
import { bottleSites, stations, routes, place } from '../src/life/places.ts'
import { Simulation } from '../src/simulation.ts'

function walk(purse = new Pocket(), obstacles = []) {
  const g = new Simulation(
    obstacles,
    () => {},
    () => {},
    true,
    undefined,
    purse
  )
  g.driveFromGarage(routes.line.style, 'Sunset', 'line')
  const go = (pose) => {
    g.hero.place(pose)
    Object.assign(g.state.hero, pose)
    g.step(new Set(), 1 / 60)
  }
  go(routes.line.hero)
  return { g, go, l: g.life }
}

test('Every marked blue carrier can be collected once. Opening another outing and taking a wage have different results', () => {
  let raw
  const p = new Pocket(null, (x) => (raw = x))
  const { go, g } = walk(p)
  let count = 0
  for (const [i, site] of bottleSites.entries()) {
    go(site.at)
    assert.match(g.prompt(), /Pick up/, site.title)
    g.interact()
    count += site.count
    assert.equal(p.book.empties, count)
    assert.equal(p.collectGlass(i), false)
    assert.equal(new Pocket(raw).collectGlass(i), false)
  }
  assert.equal(p.book.collected, (1 << bottleSites.length) - 1)
  assert.equal(p.collectGlass(-1), false)
  assert.equal(p.collectGlass(bottleSites.length), false)
  assert.equal(p.collectGlass(0.1), false)
  assert.equal(p.work('Abandoned', 0, false), false)
  assert.equal(p.collectGlass(0), false)
  assert.equal(p.work('Shift', 79, false), true)
  assert.equal(p.book.empties, count)
  assert(p.collectGlass(0))
  assert.equal(p.book.empties, count + 2)
})

test('Empty milk, oil and Brifcor containers are kept after use. Delivery, an unopened bottle and a pot do not mint one', () => {
  const p = new Pocket()
  assert(p.collect('ration', 2))
  assert.equal(p.book.empties, 0)
  assert(p.eat('milk'))
  assert(!p.eat('milk'))
  assert(!p.eat('oil'))
  assert.equal(p.book.empties, 1)
  assert(p.buy('fizz'))
  assert(p.eat('fizz'))
  assert(p.buy('tinned'))
  assert(p.prepare(true))
  assert.equal(p.book.empties, 3)
  assert(p.share())
  assert(p.work('Shift', 79, true))
  assert(p.household('pot'))
  assert(p.buy('tinned'))
  assert(p.prepare(true))
  assert.equal(p.book.empties, 3)
  assert(p.share())
  assert(p.collect('ration', 0))
  assert(p.deliver())
  assert.equal(p.book.empties, 3)
  assert(p.work('Shift', 72, false))
  assert(p.collect('ration', 0))
  assert(p.prepare(false))
  assert.equal(p.book.empties, 4)
})

test('No change is lost at the glass window. Escaping and a full bag do not consume empties or stamp the family card', () => {
  const p = new Pocket('{"lei":0,"empties":7,"bag":{"bread":99}}')
  const { go, g, l } = walk(p)
  go(stations.returns)
  g.interact()
  assert.equal(l.panel, 'returns')
  l.key('Escape')
  assert.equal(p.book.empties, 7)
  g.interact()
  l.key('Digit2')
  assert(l.message && l.panel === 'returns')
  assert.equal(p.book.empties, 7)
  assert(p.eat('bread'))
  l.key('Digit2')
  // A transaction from outside the form invalidates its old action.
  assert.equal(l.panel, 'returns')
  assert.equal(p.book.empties, 7)
  l.key('Digit2')
  assert.equal(p.book.bag.bread, 99)
  assert.equal(p.book.empties, 1)
  assert.equal(p.book.ration, false)
  assert(!p.returnGlass(false))
  assert(!p.returnGlass(true))
  assert(p.collectGlass(0))
  assert(p.returnGlass(false))
  assert.equal(p.lei, 1)
  assert.equal(p.book.empties, 1)
  assert.equal(p.book.history[0].lei, 1)
})

test('A zero-lei player can earn a fare while a second bag holds their place. E resumes the original queue', () => {
  const p = new Pocket('{"lei":0}')
  const { go, g, l } = walk(p)
  g.interact()
  assert(l.queue)
  g.interact()
  const line = l.holding
  assert(line && line.ahead === 8)
  go(bottleSites[0].at)
  g.interact()
  assert.equal(p.book.empties, 2)
  assert.equal(l.holding, line)
  assert(g.events.some((e) => e.kind === 'bottles'))
  go(stations.returns)
  g.interact()
  assert.equal(l.form.speaker, 'Nina')
  l.key('Digit1')
  assert.equal(p.lei, 1)
  assert(g.events.some((e) => e.kind === 'returns'))
  assert.equal(p.book.empties, 0)
  assert.equal(l.holding, line)
  go(line.goal)
  g.interact()
  assert.equal(l.queue, line)
  assert.equal(line.status, 'waiting')
})

test('The pickup respects walls, the user’s other errand and street activity locks', () => {
  const { go, g, l } = walk()
  const site = bottleSites[0]
  go(site.at)
  g.waypoint = stations.stove
  for (const lock of ['stars', 'driving', 'upstairs']) {
    g.state[lock] = 1
    assert.equal(l.near, undefined)
    g.state[lock] = 0
  }
  g.interact()
  assert.equal(g.waypoint, stations.stove)
  const wall = place('alimentara', -8.65, 11.8)
  const indoor = walk(new Pocket(), [{ x: wall.x, z: wall.z, w: 0.18, d: 3, height: 3.8, kind: 'glass' }])
  indoor.go(place('alimentara', -8.65, 12.41))
  assert(!indoor.l.bottles.nearby())
})

test('Stale tabs cannot duplicate either end of a return. Malformed counts and masks are discarded', () => {
  let raw = '{"lei":0,"empties":-1,"collected":-2}'
  const a = new Pocket(
    raw,
    (s) => {
      raw = s
    },
    () => raw
  )
  const b = new Pocket(
    raw,
    (s) => {
      raw = s
    },
    () => raw
  )
  assert.equal(a.book.empties, 0)
  assert(a.collectGlass(1))
  assert(!b.collectGlass(1))
  assert.equal(b.book.empties, 4)
  assert(a.returnGlass(false))
  assert(!b.returnGlass(false))
  assert.equal(b.lei, 2)
  assert.equal(b.book.empties, 0)
  assert(!b.collectGlass(1))
})
