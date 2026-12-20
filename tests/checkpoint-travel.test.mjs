import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { checkpointWriter } from '../src/checkpoint-writer.ts'
import { readOuting, resumeOuting, saveOuting } from '../src/life/outing.ts'
import { Pocket } from '../src/life/pocket.ts'
import { routes } from '../src/life/places.ts'
import { metroStops } from '../src/metro-stops.ts'
import { doorPoint } from '../src/motor.ts'
import { Simulation } from '../src/simulation.ts'
import { storage } from '../src/storage.ts'
import { distance } from '../src/world.ts'

const key = 'after-hours:story:v1'
const disk = new Map()
globalThis.localStorage = {
  getItem: (id) => disk.get(id) ?? null,
  setItem: (id, value) => disk.set(id, value),
  removeItem: (id) => disk.delete(id),
}
beforeEach(() => disk.clear())

function campaign(onConflict = () => assert.fail('Unexpected conflict')) {
  const raw = storage.getItem(key)
  const g = new Simulation([], () => {}, checkpointWriter(key, raw, onConflict), false, undefined, Pocket.open())
  g.load(raw)
  return g
}
const saved = () => JSON.parse(disk.get(key))
function step(g, ticks) {
  const keys = new Set()
  for (let i = 0; i < ticks; i++) g.step(keys, 1 / 60)
}
function outing(id, bookmark) {
  const g = new Simulation(
    [],
    () => {},
    () => assert.fail('Outing saved over campaign')
  )
  if (bookmark) resumeOuting(g, bookmark)
  else g.driveFromGarage(routes[id].style, 'Sunset', id)
  g.onOuting = saveOuting(g, () => false, bookmark)
  return g
}

test('A suspended campaign cannot undo a later checkpoint or an intentional new story', () => {
  let conflicts = 0
  const old = campaign(() => conflicts++)
  old.save(old.state)
  const current = campaign(() => conflicts++)
  current.state.stage = 'alex'
  current.save(current.state)
  old.save(old.state)
  old.save(old.state)
  assert.equal(conflicts, 1)
  assert.equal(saved().stage, 'alex')
  current.state.stage = 'nicu'
  current.save(current.state)
  assert.equal(saved().stage, 'nicu')

  storage.removeItem(key)
  current.save(current.state)
  assert.equal(storage.getItem(key), null)
  assert.equal(conflicts, 2)
  const fresh = campaign()
  fresh.save(fresh.state)
  assert.equal(saved().stage, 'brief')
  old.state.stage = 'gate'
  old.save(old.state)
  assert.equal(saved().stage, 'brief')
  fresh.state.stage = 'alex'
  fresh.save(fresh.state)
  assert.equal(saved().stage, 'alex')
})

test('The bus fare saves the destination even before the travel cut', () => {
  const g = campaign()
  const origin = { ...g.state.hero }
  assert.ok(g.life.travel('line'))
  assert.equal(g.pocket.lei, 74)
  assert.ok(distance(saved().hero, routes.line.hero) < 0.1)
  step(g, 6)
  assert.equal(g.life.moving.cut, false)
  assert.deepEqual(g.state.hero, origin)
  g.save(g.state)
  const restored = campaign()
  assert.ok(distance(restored.hero, routes.line.hero) < 0.1)
  assert.equal(restored.life.moving, undefined)
  assert.equal(restored.pocket.lei, 74)
})

test('Continuing from a stale menu cannot replace an outing saved while the city was loading', () => {
  const first = outing('line')
  first.save(first.state)
  const selected = readOuting()
  const newer = outing('pass')
  newer.save(newer.state)
  const late = outing('line', selected)
  late.save(late.state)
  assert.equal(readOuting().start, 'pass')
  assert.match(late.toast, /another tab/)
})

test('Interrupting either door animation resumes the committed seat and the current outing', () => {
  const prior = outing('line')
  prior.save(prior.state)
  const g = outing('pass')
  const door = { ...doorPoint(g.car, -1), yaw: g.car.yaw }
  g.hero.place(door)
  Object.assign(g.state.hero, door)
  step(g, 1)
  g.vehicle()
  step(g, 20)
  assert.ok(g.transfer?.entering)
  g.save(g.state)
  const next = outing('pass', readOuting())
  assert.equal(next.life.quick, 'pass')
  assert.equal(next.state.driving, false)
  assert.ok(next.hero.active)
  assert.equal(next.availableCar, next.car)
  next.vehicle()
  step(next, 120)
  assert.equal(next.state.driving, true)
  next.vehicle()
  step(next, 20)
  assert.equal(next.transfer?.entering, false)
  next.save(next.state)
  const seated = outing('pass', readOuting())
  assert.equal(seated.state.driving, true)
  assert.equal(seated.hero.active, false)
  assert.equal(seated.transfer, null)
  seated.vehicle()
  step(seated, 120)
  assert.equal(seated.state.driving, false)
  assert.ok(seated.hero.active)
})

test('M2 checkpoints entry, arrival and exit without charging twice or moving the parked car', () => {
  const g = campaign()
  const car = { ...g.state.car }
  const street = metroStops[0].landing
  g.hero.place(street)
  Object.assign(g.state.hero, street)
  g.interact()
  assert.equal(saved().metro, 0)
  assert.equal(g.pocket.lei, 74)
  const next = campaign()
  const m = next.life.metro
  assert.equal(m.station, 0)
  assert.match(m.message, /Ticket valid/)
  assert.equal(next.pocket.lei, 74)
  Object.assign(m.person, { x: 3.1, z: 2.27 })
  if (!m.preview.canBoard) m.key('Space')
  step(next, 90)
  m.key('KeyE')
  step(next, 38)
  assert.equal(m.aboard.direction, 1)
  next.save(next.state)
  assert.equal(saved().metro, 0)
  m.key('Space')
  step(next, 135)
  assert.equal(saved().metro, 1)
  const arrival = campaign()
  assert.equal(arrival.life.metro.station, 1)
  assert.equal(arrival.life.metro.aboard, undefined)
  assert.equal(arrival.pocket.lei, 74)
  arrival.life.metro.key('KeyX')
  assert.equal(saved().metro, undefined)
  const outside = campaign()
  assert.equal(outside.life.metro, undefined)
  assert.ok(distance(outside.hero, metroStops[1].landing) < 0.35)
  assert.deepEqual(outside.state.car, car)
  outside.interact()
  assert.equal(outside.pocket.lei, 73)
})

test('Unknown, unpaid and incompatible metro data leave a playable street checkpoint', () => {
  const g = campaign()
  g.state.stage = 'alex'
  for (const metro of [undefined, -1, 0, '0', 4, null, 2.2]) {
    disk.set(key, JSON.stringify({ ...g.state, metro }))
    const restored = campaign()
    assert.equal(restored.state.stage, 'alex')
    assert.equal(restored.life.metro, undefined)
    restored.save(restored.state)
    assert.equal(saved().metro, undefined)
  }
  assert.ok(g.pocket.reachMetro(1, true))
  for (const invalid of [{ driving: true }, { stars: 2 }, { stage: 'escape' }, { health: 0 }]) {
    disk.set(key, JSON.stringify({ ...g.state, metro: 1, ...invalid }))
    const restored = campaign()
    assert.equal(restored.life.metro, undefined)
    assert.equal(restored.pocket.lei, 74)
  }
})
