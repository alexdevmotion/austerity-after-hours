import { test } from 'node:test'
import assert from 'node:assert/strict'
import { roadVersion } from '../src/storage.ts'
import * as T from 'three'
import { Simulation } from '../src/simulation.ts'
import { Pocket } from '../src/life/pocket.ts'
import { routes, stations } from '../src/life/places.ts'
import { Dacia1310, vanStyle } from '../src/fleet.ts'
import { coast, resortRoadHalf, resortTrack, seasideStreets } from '../src/litoral.ts'
import { capitalRoad, capitalProgress, resortLoops, trafficLoops } from '../src/outer-capital.ts'
import { Archive } from '../src/plan/archive.ts'
import { boardPoint, landscape } from '../src/render/litoral/checkmate.ts'
import {
  GardenChess,
  forces,
  inCheck,
  legal,
  moved,
  notation,
  position,
  square,
  studies,
} from '../src/litoral/chess.ts'
import { Dance, choreography, steps, stepTime } from '../src/litoral/ring.ts'
import { hand, Volleyball, ballAt } from '../src/litoral/volleyball.ts'
import { distance } from '../src/world.ts'

const none = new Set()
function launch(pocket = new Pocket(), id = 'sea') {
  const heard = []
  const g = new Simulation(
    [],
    (kind) => heard.push(kind),
    () => assert.fail('Outing saved over the story'),
    true,
    undefined,
    pocket
  )
  g.driveFromGarage(routes[id].style, 'Sunset', id)
  const l = g.life
  const tick = (n = 1) => {
    for (let i = 0; i < n; ++i) g.step(none, 1 / 60)
  }
  const at = (name) => {
    if (l.panel) l.close()
    g.hero.place(stations[name])
    Object.assign(g.state.hero, stations[name])
    tick()
    g.interact()
    assert.equal(l.panel, name)
  }
  tick()
  return { g, l, h: l.holiday, tick, at, p: pocket, heard }
}

test('Both drives meet the old avenues and all six coastal blocks share the same centreline', () => {
  assert.equal(trafficLoops(coast.car), resortLoops)
  assert.equal(resortLoops.length, 6)
  const joins = seasideStreets.filter((s) => Math.min(s.from.x, s.from.z) === 400)
  assert.equal(joins.length, 2)
  for (const road of seasideStreets) {
    const { from: a, to: b } = road
    for (let i = 0; i <= 100; i++) {
      const u = i / 100,
        x = a.x + (b.x - a.x) * u,
        z = a.z + (b.z - a.z) * u
      assert.equal(resortTrack(x, z), 0)
    }
  }
  for (const loop of resortLoops)
    for (let s = 0; s < loop.length; s += 0.71) {
      const p = capitalRoad(loop, s)
      const q = capitalRoad(loop, capitalProgress(loop, p))
      assert.ok(distance(p, q) < 0.00001)
      for (const lane of [-2.5, 2.5]) {
        const v = capitalRoad(loop, s, lane)
        assert.ok(resortTrack(v.x, v.z) < resortRoadHalf)
      }
    }
})
test('A van ghost follows a moved garage slot without repainting a new seaside replay', () => {
  const race = { style: Dacia1310, samples: Array(300).fill(0), splits: [1, 3, 5, 7, 10] }
  const old = { done: ['rally'], best: { rally: 10 }, ghost: race, serviceStyle: Dacia1310, road: roadVersion }
  assert.equal(new Archive(JSON.stringify(old)).ghost.style, vanStyle)
  let raw
  new Archive(null, (v) => (raw = v)).score('rally', 10, race)
  assert.equal(new Archive(raw).ghost.style, Dacia1310)
})
test('Both independent and union passes cover the hotel and blue car, once, at the announced price', () => {
  for (const work of [false, true]) {
    const p = new Pocket()
    if (work) p.work('control', 96, false)
    const { g, l, at, h } = launch(p)
    assert.equal(g.state.style, Dacia1310)
    assert.equal(l.wardrobe, 'vacanta')
    g.interact()
    assert.equal(l.panel, 'camp')
    const before = p.lei
    const buy = l.form.choices[0].select
    l.key('Digit1')
    assert.ok(p.book.holiday)
    assert.equal(p.lei, before - (work ? 28 : 62))
    const after = p.lei
    buy()
    assert.equal(p.lei, after)
    g.hero.hp = g.state.health = 41
    at('forum')
    l.key('Digit3')
    assert.equal(l.clockText, '20:15')
    assert.equal(g.hero.hp, 100)
    assert.equal(g.pocket.lei, after)
    assert.equal(h.stamps, 1)
    l.show('holiday')
    l.key('Digit1')
    assert.equal(l.panel, undefined)
    assert.equal(g.state.hired, true)
    assert.equal(g.state.style, Dacia1310)
    assert.equal(p.lei, after)
    assert.ok(g.pickup)
  }
})
test('The discount cannot be bought on credit and the public beach remains open without it', () => {
  const { l, h, at, p } = launch(new Pocket('{"lei":5}'))
  at('camp')
  l.key('Digit1')
  assert.ok(!p.book.holiday)
  assert.equal(p.lei, 5)
  assert.match(l.message, /28 lei/)
  at('forum')
  l.key('Digit1')
  assert.equal(p.lei, 5)
  assert.ok(!p.book.forum)
  at('discoteca')
  l.key('Digit1')
  assert.ok(h.disc)
  assert.equal(p.lei, 2)
  l.cancel()
  assert.ok(!l.busy)
  at('discoteca')
  l.key('Digit1')
  assert.equal(l.panel, 'discoteca')
  assert.ok(!h.disc)
  at('beach')
  l.key('Digit1')
  assert.ok(h.match)
  l.key('KeyX')
  assert.ok(!h.active)
  assert.equal(p.lei, 2)
})
test('A dedication is paid once per request. Key 208 can be recovered, reloaded and returned only once', () => {
  let raw
  const { g, l, h, p, at } = launch(new Pocket(null, (v) => (raw = v)))
  at('loudspeaker')
  l.key('Digit2')
  assert.equal(p.lei, 74)
  assert.equal(h.dedication, 1)
  at('catalin')
  l.key('Digit1')
  assert.equal(g.waypoint, stations.lostKey)
  at('lostKey')
  l.key('KeyE')
  assert.equal(g.waypoint, stations.catalin)
  assert.equal(l.connection.key, 'sea')
  assert.equal(p.book.hotelKey, 1)
  assert.equal(g.prompt().includes('brass'), false)
  const next = launch(new Pocket(raw))
  next.at('catalin')
  const give = next.l.form.choices[0].select
  next.l.key('KeyE')
  assert.equal(next.p.book.hotelKey, 2)
  assert.equal(next.p.lei, 98)
  assert.equal(next.h.stamps, 1)
  give()
  assert.equal(next.p.lei, 98)
  assert.equal(next.p.book.requests, 1)
})
test('I can mark the front door and use the bus without losing the destination at B.T.T.', () => {
  const { g, l } = launch(undefined, 'line')
  l.trackStation('discoteca')
  assert.equal(l.connection.key, 'sea')
  assert.ok(l.travel('sea'))
  l.key('Space')
  assert.ok(distance(g.player, coast.arrival) < 0.1)
  assert.equal(g.waypoint, stations.discoteca)
  assert.equal(l.wardrobe, 'vacanta')
  assert.equal(g.pocket.lei, 74)
  assert.equal(l.status.label.includes('Costinești'), true)
})
test('The board ray agrees with all 64 square centres after a camera aspect change', () => {
  for (const a of [0.46, 0.91, 1.35, 1.6, 2.7]) {
    const cam = new T.PerspectiveCamera(54, a, 0.065, 480)
    landscape(cam)
    for (let i = 0; i < 64; i++) {
      const p = new T.Vector3(
        coast.chess.x + ((i % 8) - 3.5) * coast.chess.square,
        coast.chess.top,
        coast.chess.z + (3.5 - (i >> 3)) * coast.chess.square
      ).project(cam)
      assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y) < 0.9)
      assert.equal(boardPoint(cam, p.x * 0.5 + 0.5, 0.5 - p.y * 0.5), i)
      assert.equal(square(notation(i)), i)
    }
  }
})
test('The garden rejects check through a blocker, pinned moves, capturing kings and stalemate', () => {
  const pinned = position('Ke1 Re2 re7 ka8')
  assert.ok(!inCheck(pinned, true))
  assert.ok(!legal(pinned, true).some((m) => m.from === square('e2') && m.to === square('a2')))
  assert.ok(legal(pinned, true).some((m) => m.from === square('e2') && m.to === square('e7')))
  assert.ok(!legal(position('Ka1 Ra2 ka8'), true).some((m) => m.to === square('a8')))
  const ending = position('Kc6 Qd7 ka8')
  const stale = { from: square('d7'), to: square('c7') }
  assert.equal(legal(moved(ending, stale), false).length, 0)
  assert.equal(forces(ending, stale, 2), false)
})
test('Every revealed first move works against every legal reply, and the diagrams pay on first solution', () => {
  const { l, h, p, at, tick } = launch()
  for (let n = 0; n < 2; n++) {
    for (const [i, s] of studies.entries()) {
      at('board')
      l.select(i)
      const c = h.chess
      assert.equal(c.left, s.moves)
      const board = position(s.layout)
      assert.ok(!inCheck(board, false) && !inCheck(board, true))
      for (let j = 0; j < s.moves; j++) {
        l.key('KeyH')
        assert.ok(c.hint)
        assert.ok(forces(c.board, c.hint, c.left))
        c.select(c.hint.to)
        assert.equal(c.hint, undefined)
        tick(80)
      }
      assert.equal(l.panel, 'verdict')
      assert.equal(p.book.mates & (1 << i), 1 << i)
    }
    assert.equal(p.lei, 111)
  }
  const c = new GardenChess(0)
  c.select()
  c.select(square('a6'))
  assert.ok(c.waiting)
  c.tick(2)
  assert.equal(c.won, false)
  assert.equal(c.played, 0)
  assert.equal(c.cursor, square('a1'))
})
test('The club and music have the same sixteen bars and only timely directional steps count', () => {
  assert.equal(64 * stepTime, 30)
  for (const hz of [20, 30, 60, 144]) {
    const d = new Dance()
    for (const n of choreography) {
      while (d.time < n.time) d.tick(1 / hz)
      d.tap(steps[n.lane])
    }
    while (!d.done) d.tick(1 / hz)
    assert.equal(d.score, 100)
    assert.equal(d.perfect, choreography.length)
    assert.equal(d.best, choreography.length)
  }
  const spam = new Dance()
  for (let i = 0; i < 30 * 60; i++) {
    for (const key of steps) spam.tap(key)
    spam.tick(1 / 60)
  }
  assert.equal(spam.score, 0)
})
test('Only the first Ring prize pays. A cancelled set never earns a mark', () => {
  const { l, h, p, at, tick } = launch()
  at('discoteca')
  l.key('Digit1')
  tick(900)
  l.key('Escape')
  assert.equal(p.book.dance, 0)
  assert.equal(p.lei, 72)
  for (let times = 0; times < 2; times++) {
    at('discoteca')
    l.key('Digit1')
    for (const n of choreography) {
      while (h.disc.time < n.time) tick()
      l.key(steps[n.lane])
    }
    tick(120)
    assert.equal(l.panel, 'verdict')
    assert.equal(p.lei, 72 + 32 - 3 * (times + 1))
    assert.equal(p.book.dance, 100)
  }
})
function rally(match, plan, hz = 60) {
  const keys = new Set()
  let ticks = 0,
    net = 0
  while (!match.done && ticks < hz * 126) {
    if (match.waiting) match.tap('KeyJ')
    const f = match.flight
    if (match.hitting && match.left < 0.267 && plan !== 'miss')
      match.tap(f.move === 'spike' && plan === 'spike' ? 'KeyV' : 'KeyJ')
    match.tick(keys, 1 / hz)
    ticks++
    assert.ok(Number.isFinite(match.ball.x + match.ball.y + match.ball.z))
    if (f && match.flight !== f && match.flight) {
      const actual = hand(f.to, match.players[f.to], f.move)
      assert.ok(Math.hypot(f.end.x - actual.x, f.end.y - actual.y, f.end.z - actual.z) < 0.019)
    }
    if (f && match.flight !== f && f.start.z * f.end.z < 0) {
      net++
      const middle = ballAt(f, (f.span * f.start.z) / (f.start.z - f.end.z))
      assert.ok(middle.y >= 2.51 - 0.000001)
    }
  }
  assert.ok(match.done)
  return { ticks, net }
}
test('Every hit joins the two hands and clears the tape, while both a soft return and a spike can win', () => {
  for (const hz of [30, 60, 120]) {
    for (const plan of ['spike', 'soft', 'miss']) {
      const m = new Volleyball()
      const { ticks, net } = rally(m, plan, hz)
      assert.equal(m.ours, plan === 'miss' ? 0 : 5)
      assert.equal(m.theirs, plan === 'miss' ? 5 : 0)
      if (plan !== 'miss') assert.ok(net >= 15)
      if (plan === 'spike') assert.equal(m.spikes, 5)
      assert.ok(ticks < 90 * hz)
    }
  }
})
test('The court uses the household wallet, rewards only one cup and restores play at the sideline', () => {
  const { g, l, h, at, p, heard, tick } = launch()
  for (let n = 0; n < 2; n++) {
    at('beach')
    const t = g.time
    l.key('Digit1')
    const m = h.match
    for (let i = 0; i < 5500 && h.match; i++) {
      if (m.waiting) l.key('KeyJ')
      if (m.hitting && m.left < 0.241) l.key(m.flight.move === 'spike' ? 'KeyV' : 'KeyJ')
      tick()
    }
    assert.equal(l.panel, 'verdict')
    assert.equal(p.lei, 120)
    assert.equal(p.book.volleyWins, n + 1)
    assert.equal(g.time, t)
    l.close()
    assert.equal(l.busy, false)
    assert.ok(distance(g.hero, stations.beach) < 0.016)
  }
  const sounds = new Set(g.events.map((e) => e.kind))
  assert.ok(sounds.has('beachPoint') || heard.includes('beachPoint'))
})
