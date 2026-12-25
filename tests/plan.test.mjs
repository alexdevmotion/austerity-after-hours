import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { limits } from '../src/plan/activity.ts'
import { Archive, ghostAt, sample } from '../src/plan/archive.ts'
import { Switchboard } from '../src/plan/boards.ts'
import { paceAt, rallySplits } from '../src/plan/pace.ts'
import { copies, jobs, officeWalls, offices, rally, rendezvous, stops, tapes } from '../src/plan/districts.ts'
import { angle, distance, forward, local } from '../src/world.ts'
import { garageOrder, vanStyle } from '../src/fleet.ts'
import { doorPoint } from '../src/motor.ts'
import { windows } from '../src/paperwork.ts'

function session(traffic = false, walls = officeWalls) {
  const story = [],
    records = [],
    cues = []
  const archive = new Archive(null, (raw) => records.push(raw))
  const g = new Simulation(
    walls,
    (c) => cues.push(c),
    (s) => story.push(JSON.stringify(s)),
    traffic,
    archive
  )
  const p = g.plan
  function move(at, yaw = 0) {
    const pose = { x: at.x, z: at.z, yaw }
    Object.assign(g.player, pose)
    const a = g.state.driving ? g.car : g.hero
    a.place(pose)
  }
  function step(ticks, ...held) {
    const keys = new Set(held)
    for (let i = 0; i < ticks; i++) g.step(keys, 1 / 60)
  }
  function begin(id) {
    const at = rendezvous(id)
    g.state.driving = at.driving
    g.hero.active = !at.driving
    const location = at.driving ? at.car : at.hero
    move(location, location.yaw)
    assert.equal(p.nearby, id)
    g.interact()
    assert.equal(p.active, id)
  }
  return { g, p, move, begin, step, story, archive, records, cues }
}

test('Both desk games freeze the street, accept keyboard controls and only file completed work', () => {
  const { g, p, step, archive, records, story, begin } = session()
  begin('press')
  p.key('KeyP')
  p.key('KeyQ')
  assert.equal(p.panel.press.strikes, 1)
  assert.equal(p.panel.press.letters, 1)
  step(420, 'KeyW')
  assert.equal(g.time, 0)
  assert.equal(p.panel.press.letters, 0)
  assert.equal(archive.count, 0)
  const keys = (s) => {
    for (const letter of s) {
      p.key('Key' + letter)
      step(6)
    }
  }
  keys('PAINE')
  keys('CUR')
  step(480)
  assert.equal(p.panel.press.row, 1)
  keys('CURENTLIBERTATE')
  assert.equal(p.panel, null)
  assert.equal(p.result.id, 'press')
  assert.ok(archive.best.press > 13)
  assert.equal(records.length, 1)
  assert.equal(story.length, 0)
  begin('power')
  p.key('ArrowUp')
  p.key('ArrowLeft')
  assert.equal(p.panel.board.selected, 3)
  p.key('ArrowRight')
  p.key('Space')
  for (const n of [0, 0, 2, 5, 5, 5, 6, 6, 7, 9, 11]) p.rotate(n)
  assert.equal(p.panel, null)
  assert.equal(archive.best.power, 12)
  assert.ok(p.reveal)
  const saved = new Archive(records.at(-1))
  assert.equal(saved.count, 2)
  assert.equal(saved.best.press, archive.best.press)
  begin('press')
  p.key('KeyL')
  p.key('Escape')
  assert.equal(p.panel, null)
  assert.equal(records.length, 2)
  assert.equal(g.state.stage, 'brief')
})

test('All current paths require reciprocal contacts and both switchboard layouts are solvable', () => {
  const solutions = [
    [0, 0, 0, 2, 5, 5, 5, 6, 6, 7, 9, 11],
    [0, 0, 0, 1, 3, 4, 4, 5, 5, 6, 6, 6, 7, 8, 8, 9, 9, 9, 10, 10, 10],
  ]
  for (let i = 0; i < 2; i++) {
    const board = new Switchboard(!!i)
    assert(!board.sockets.every(Boolean))
    for (const n of [-1, 12, NaN, 2.4]) assert.equal(board.rotate(n), false)
    assert.equal(board.moves, 0)
    for (const n of solutions[i]) board.rotate(n)
    assert.deepEqual(board.sockets, [true, true, true])
    board.rotate(4)
    if (board.mask[4] & 8) board.rotate(4)
    assert.deepEqual(board.sockets, [false, false, false])
  }
})

test('Street jobs and the Garage use the same five check-ins. Every vehicle can start and abort cleanly', () => {
  const { g, p, archive, story } = session(true)
  for (const style of garageOrder)
    for (const id of jobs) {
      g.driveFromGarage(style, 'Sunset', id)
      assert.equal(g.state.style, style)
      assert.equal(g.state.driving, offices[id].car)
      assert.equal(g.goal, offices[id].goal)
      assert.match(g.prompt(), /^E\|/)
      g.interact()
      assert.equal(p.ride?.id ?? p.panel?.kind, id)
      p.cancel()
      g.save(g.state)
      assert(g.car.opening === null)
    }
  assert.equal(archive.count, 0)
  assert.equal(story.length, 0)
})

test('Desk jobs respect street obstructions, mission stages and the alert; the five-star grid cannot be bypassed', () => {
  const { g, p, move } = session(true)
  move(offices.power.goal)
  g.state.stage = 'hold'
  p.track('power')
  assert.equal(p.tracking, null)
  g.interact()
  assert.equal(p.panel, null)
  g.state.stage = 'alex'
  g.heat(1)
  g.interact()
  assert.match(g.toast, /Lose the Miliția/)
  g.heat(0)
  move(local(offices.power, 0, -0.8))
  assert.equal(p.nearby, null)
  g.driveFromGarage(21, 'Pursuit', 'rally')
  assert(g.onGrid && !p.tracking && !p.ride)
  move(offices.rally.goal)
  g.interact()
  assert.equal(p.ride, null)
  assert.equal(g.state.stars, 5)
  assert.equal(g.state.stage, 'alex')
})

test('All eight VHS finds switch from street search to precise marker, persist once and restore a shared radio', () => {
  const { g, p, move, step, archive, records, story } = session()
  for (const [i, t] of tapes.entries()) {
    const d = distance(t.near, t)
    assert(d > 15 && d <= 35)
    assert(!(t.near.x % 100 && t.near.z % 100))
    move(t.near)
    p.track(t)
    assert.equal(g.goal, t.near)
    assert.notEqual(p.nearby, t)
    move(local(t, 0, 1.34), t.yaw)
    assert.equal(g.goal, t)
    assert.equal(p.nearby, t)
    g.interact()
    const time = g.time
    step(120, 'ArrowUp')
    assert.equal(g.time, time)
    assert.equal(p.panel.tape, t)
    assert.equal(p.tracking, null)
    assert.equal(archive.found, i + 1)
    assert.equal(archive.radio, i === 7)
    p.key('KeyE')
    assert.equal(p.panel, null)
    assert.notEqual(p.nearby, t)
    assert(!archive.discover(t.id))
  }
  assert.equal(records.length, 8)
  const restored = new Archive(records.at(-1))
  assert(restored.radio)
  assert(!restored.complete)
  assert.equal(story.length, 0)
})

test('Closing the garage reconciles a cassette recovered while a story was suspended', () => {
  const { p, archive } = session()
  p.track(tapes[4])
  const garage = new Simulation(
    [],
    () => {},
    () => {},
    true,
    archive
  )
  garage.driveFromGarage(6, 'Night')
  garage.plan.archive.discover(tapes[4].id)
  p.refresh()
  assert.equal(p.tracking, null)
  assert.equal(p.status, null)
})

test('A damaged VHS loses the run. Once all copies are safe, heat and detention still matter', () => {
  const { g, p, begin, archive, move, step } = session()
  begin('video')
  step(60)
  assert.equal(g.state.stars, 0)
  assert.equal(p.ride.time, 0)
  step(2, 'ArrowUp')
  assert.equal(g.state.stars, 3)
  g.damageVehicle(g.car, local(g.car, 0, 1), 0.4)
  assert(p.ride.tape < 80 && p.ride.tape > 70)
  p.damage(98)
  step(1)
  assert(!p.ride)
  assert.equal(archive.count, 0)
  assert.match(g.toast, /tape snapped/)
  g.heat(0)
  begin('video')
  step(1, 'ArrowUp')
  for (const [i, point] of copies.entries()) {
    move(point)
    step(1)
    assert.equal(g.state.stars, i === 2 ? 5 : 4)
    assert.equal(p.ride.index, i + 1)
  }
  assert.equal(g.goal, null)
  assert.equal(p.status.title, 'Lose the Miliția')
  p.damage(100)
  assert.equal(p.ride.tape, 100)
  assert.equal(archive.count, 0)
  g.recover(true)
  assert(!p.ride && !archive.done.has('video'))
})

test('Taxi fares stand on real bodies, cannot enter through a blocked door and board the passenger seat once clear', () => {
  const { g, p, begin, move, step } = session()
  begin('taxi')
  step(1, 'ArrowUp')
  const s = stops[0],
    yaw = -Math.PI / 2
  move({ ...s.at, x: s.at.x + 9.4 }, yaw)
  step(2)
  assert.equal(p.prompt(), '')
  move(s.at, yaw)
  step(2)
  assert.match(p.prompt(), /^H\|/)
  const passenger = p.cab.fares[0]
  assert(passenger.active)
  const blocked = g.space.actor('walker', { ...doorPoint(g.car, 1), yaw: 0 })
  p.horn()
  step(1)
  assert(!p.cab.busy)
  assert.match(g.toast, /right door/)
  assert.equal(p.ride.index, 0)
  blocked.active = false
  p.horn()
  let open = false,
    moved = false,
    inside = false
  for (let i = 0; i < 290 && p.ride.index === 0; i++) {
    step(1, 'ArrowUp')
    assert(distance(g.car, s.at) < 0.15)
    const transfer = p.cab.transfer
    if (transfer?.approaching) {
      assert(passenger.active)
      moved ||= distance(passenger, s.stand) > 0.5
    } else if (transfer) {
      assert(!passenger.active)
      assert.equal(transfer.side, 1)
      open ||= transfer.opening > 0.9
      inside ||= transfer.seat > 0.91
    }
  }
  assert(open && moved && inside)
  assert.equal(p.cab.seated, 0)
  assert.equal(p.ride.index, 1)
  assert.equal(g.car.opening, null)
  // Even an explicit request to slide across the cabin may not pass
  // through a seated passenger.
  const wall = g.space.wall({ ...doorPoint(g.car, -1), w: 0.52, d: 0.52 })
  g.vehicle(new Set(['ArrowRight']))
  assert(g.transfer === null)
  assert.equal(p.cab.seated, 0)
  wall.active = false
  g.vehicle(new Set(['ArrowRight']))
  assert.equal(g.transfer.side, -1)
  step(75)
  assert.ok(!g.state.driving && !p.ride)
  p.cancel('Cancelled')
  assert(!p.cab.busy)
  assert(p.cab.fares.every((a) => !a.active))
})

test('The clock, abort, detention and recovery each clear taxi door reservations and pending pickups', () => {
  for (const method of ['abort', 'clock', 'detained']) {
    const { g, p, begin, move, step, archive } = session()
    begin('taxi')
    step(1, 'ArrowUp')
    move(stops[0].at, -Math.PI / 2)
    p.horn()
    for (let i = 0; i < 240 && !g.car.opening; i++) step(1)
    assert(g.car.opening)
    if (method === 'clock') {
      p.ride.time = limits.taxi - 0.001
      step(1)
    } else if (method === 'detained') g.recover(true)
    else p.cancel()
    // A failed `equal` would print the whole physics world and never finish.
    assert(g.car.opening === null, method)
    assert(!p.cab.busy && !p.ride)
    assert.equal(archive.count, 0)
    assert(!p.cab.fares.some((a) => a.active))
  }
})

test('The state driver gets twelve free metres but crosses each official timing beam at the advertised time', () => {
  assert.equal(paceAt(undefined, 0).x - rally[0].x, 12)
  for (const [i, t] of rallySplits.entries()) {
    const dest = rally[i + 1]
    assert(distance(paceAt(undefined, t - 0.05), dest) > 12)
    assert(distance(paceAt(undefined, t + 0.05), dest) < 12)
  }
  let previous = paceAt(undefined, 0)
  for (let tick = 1; tick <= 76 * 60; tick++) {
    const next = paceAt(undefined, tick / 60)
    assert(distance(previous, next) < 0.68)
    assert(Math.abs(angle(previous.yaw - next.yaw)) < 0.035)
    previous = next
  }
})

test('Ghost interpolation follows the shortest angle across ±π and rejects damaged recordings on load', () => {
  const samples = []
  for (let i = 0; i <= 100; i++) sample(samples, { x: i, z: i === 0 ? 0 : -i, yaw: i % 2 ? 3.13 : -3.13 })
  const run = { style: 20, samples, splits: [1, 3, 5, 7, 10] }
  const p = ghostAt(run, 0.05)
  assert.equal(p.x, 0.5)
  assert.equal(p.z, -0.5)
  assert(Math.abs(Math.abs(p.yaw) - Math.PI) < 0.001)
  assert.equal(ghostAt(run, 20).x, 100)
  let raw
  const a = new Archive(null, (v) => (raw = v))
  assert(a.score('rally', 10, run))
  assert(a.medal)
  assert(!a.score('rally', 10.5, run))
  assert.deepEqual(new Archive(raw).ghost, run)
  for (const corrupt of [
    { style: 99 },
    { style: -1 },
    { samples: [0] },
    { samples: [...samples, 0, 0, 5100] },
    { splits: [1, 3, 4, 6, 8] },
    { splits: [1, 3, 3, 7, 10] },
  ]) {
    const b = new Archive(JSON.stringify({ ...JSON.parse(raw), ghost: { ...run, ...corrupt } }))
    assert.equal(b.ghost, undefined)
    assert.equal(b.best.rally, 10)
  }
  assert.equal(new Archive('{}').count, 0)
  assert.equal(new Archive('null').count, 0)
  assert.equal(new Archive('not-json').count, 0)
})

test('A damaged ghost keeps the medal and uses the state pace car and its own time target', () => {
  const { p, archive, begin } = session()
  assert(archive.score('rally', 35))
  assert(archive.medal)
  begin('rally')
  p.ride.started = true
  p.ride.time = 40
  assert.match(p.status.hint, /State ghost 76\.00 s/)
  assert.deepEqual(p.pace, paceAt(undefined, 40))
  p.ride.time = 79
  assert.equal(p.pace, null)
})

test('Records compare time and fares in opposite directions and keep the first five files separate from the story', () => {
  const { g, p, archive, story } = session(true)
  g.driveFromGarage(0, 'Sunset', 'press')
  assert(!g.canOrder && !g.order(19))
  for (const invalid of [-1, 0, Infinity, NaN]) assert(!archive.score('press', invalid))
  assert.equal(archive.count, 0)
  for (const job of jobs) assert(archive.score(job, job === 'rally' ? 80 : 60))
  assert(!archive.medal)
  assert(!archive.score('taxi', 55))
  assert(archive.score('taxi', 61))
  assert(!archive.score('press', 62))
  assert(archive.score('press', 19.66))
  assert(archive.complete && !archive.radio)
  assert(!g.order(-2) && !g.order(vanStyle))
  g.heat(1)
  assert(!g.order(14))
  g.heat(0)
  assert(g.order(21))
  const turbo = g.car,
    spot = { ...g.state.car }
  assert.equal(turbo.style, 21)
  assert(g.space.canSpawn(turbo, spot))
  g.damageVehicle(turbo, turbo, 0.2)
  const hp = turbo.hp
  assert(g.order(17))
  assert.equal(g.car.style, 17)
  assert(turbo.active && turbo.reserved)
  assert(g.order(21))
  assert.equal(g.car, turbo)
  assert.equal(g.state.integrity, hp)
  assert.equal(story.length, 0)
  assert(!p.ride)
})

test('Street rumours enforce the right car, timing and location. The high-speed filter requires sustained speed', () => {
  const { g, p, move, archive } = session(true)
  g.driveFromGarage(14)
  move({ x: 0, z: -390 })
  p.horn()
  g.time += 3
  p.horn()
  assert(!archive.done.has('protocol'))
  g.time += 0.45
  p.horn()
  assert(archive.done.has('protocol'))
  move(windows[1])
  g.time += 3
  p.horn()
  p.horn()
  assert(!archive.done.has('portocale'))
  p.horn()
  assert(archive.done.has('portocale'))
  const prior = { ...p.fruitOrigin }
  move({ x: 70, z: 0 })
  assert.deepEqual(p.fruitOrigin, prior)
  g.driveFromGarage(21, 'Sunset', 'video')
  const keys = new Set(['ArrowUp'])
  // Already flying down an empty street: the last stretch to 200 is the test.
  g.traffic.update = () => 0
  g.car.place({ x: 2, z: 285, yaw: 0 })
  const fast = forward(g.car.yaw, 53.6)
  g.car.body.setLinearVelocity({ x: fast.x, y: fast.z })
  for (let i = 0; i < 206; i++) {
    g.step(keys, 1 / 60)
    if (g.speed * 3.6 < 198.9) assert(!archive.done.has('viteza'))
  }
  assert(archive.done.has('viteza'))
  assert(!archive.complete && !archive.radio)
})
