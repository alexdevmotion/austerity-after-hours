import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Rally } from '../src/carpati/rally.ts'
import { passAt } from '../src/carpati/terrain.ts'
import { halfChannel, riverZ } from '../src/city/riverPath.ts'
import { DaciaRally } from '../src/fleet.ts'
import { heistSpot } from '../src/outer.ts'
import { inEnglish } from '../src/audio/english.ts'
import { routes, stations } from '../src/life/places.ts'
import { Pocket } from '../src/life/pocket.ts'
import { presentFile, windows } from '../src/paperwork.ts'
import { limits } from '../src/plan/activity.ts'
import { nightStart } from '../src/night/venues.ts'
import { peco } from '../src/peco-site.ts'
import { Simulation } from '../src/simulation.ts'
import { waterDepth } from '../src/water.ts'
import { distance } from '../src/world.ts'

const dt = 1 / 60
const none = new Set()
function play(stage = 'free', pocket = new Pocket()) {
  const g = new Simulation(
    [],
    () => {},
    () => {},
    true,
    undefined,
    pocket
  )
  g.load(null)
  g.state.stage = stage
  const step = (seconds, until = () => false, keys = none) => {
    for (let i = 0; i < seconds * 60; i++) {
      if (until()) return true
      g.step(keys, dt)
    }
    return until()
  }
  return { g, step }
}
function wade(g, at = { x: 50, z: riverZ(50), yaw: 0 }) {
  g.state.driving = false
  g.hero.active = true
  g.hero.reset(at)
  g.viewYaw = 0
}

test('T brings a wader back to the bank, since the quay railing is higher than a jump', () => {
  const { g, step } = play()
  wade(g)
  step(1)
  assert.equal(g.wading, 1)
  g.callCar()
  assert.ok(step(0.5, () => !g.wading && Math.abs(g.hero.z - riverZ(g.hero.x)) > halfChannel))
  assert.match(g.toast, /^Back on the bank/)
  assert.equal(g.hero.hp, 100)
  // On dry land T is the tow truck again.
  const parked = { x: g.car.x, z: g.car.z }
  g.callCar()
  assert.ok(distance(g.car, g.hero) < 36 && distance(g.car, parked) > 1)
})

test('Nobody stays shut in the river, and a slow crossing is left alone', () => {
  const { g, step } = play()
  wade(g)
  assert.ok(!step(41, () => !g.wading && g.time > 2), 'a stroll across takes 41 seconds')
  assert.ok(
    step(8, () => !g.wading),
    'the bank is reached without pressing anything'
  )
})

test('Shallows without a railing can be left at any time, so nobody is fetched out of them', () => {
  const { g, step } = play()
  // The edge of the reservoir, east of the last block.
  const at = { x: 400, z: 230, yaw: 0 }
  while (waterDepth(at.x, at.z) < 1) at.x += 0.5
  assert.ok(at.x < 460)
  wade(g, at)
  assert.ok(!step(60, () => !g.wading && g.time > 2))
  assert.ok(distance(g.hero, at) < 2)
  g.callCar()
  assert.ok(
    step(0.5, () => !g.wading && waterDepth(g.hero.x, g.hero.z) < 0),
    'T still helps'
  )
})

test('A slip from the Miliția does not hold up the file window', () => {
  const { g } = play()
  g.hero.active = true
  g.state.driving = false
  g.hero.reset({ ...windows[0], yaw: 0 })
  Object.assign(g.state.hero, windows[0])
  g.hand(presentFile(0, 0).paper)
  g.interact()
  assert.equal(g.state.file, 1)
  assert.ok(!g.receipt.loose)
  // The stamped answer stays up long enough to be read.
  g.interact()
  assert.equal(g.state.file, 1)
})

test('F and T explain themselves during the PECO run', () => {
  const { g, step } = play()
  g.driveFromGarage(0)
  const lane = g.life.sunday
  g.car.place(peco.start)
  Object.assign(g.state.car, peco.start)
  step(0.1)
  g.interact()
  for (const id of [0, 1]) if (!lane.phase) g.life.select(id)
  assert.equal(lane.phase, 'queue')
  for (const key of [() => g.vehicle(), () => g.callCar()]) {
    g.toast = ''
    key()
    assert.match(g.toast, /^X .* PECO/)
    assert.equal(lane.phase, 'queue')
  }
})

test('A mountain rally in the middle of "Find a getaway car" still leaves the player with a getaway car', () => {
  const { g, step } = play('load')
  const { mountain } = g.life
  const run = new Rally(0, DaciaRally, [])
  mountain.rally = run
  g.state.driving = true
  assert.ok(g.startPass(passAt(run.start, 3.18), true, true))
  step(0.5)
  assert.ok(g.state.driving)
  assert.equal(g.state.stage, 'load', 'the rally car is only lent for the run')
  mountain.abandon(false)
  step(0.1)
  assert.notEqual(g.state.stage, 'load')
})

test('An arrest in the Motorcade ends with a result and a retry', () => {
  const { g, step } = play()
  const { hero } = nightStart('heist')
  g.testDrive = true
  g.state.driving = false
  g.hero.active = true
  g.hero.place(hero)
  Object.assign(g.state.hero, hero)
  g.night.ready('heist')
  assert.equal(g.night.active, 'heist')
  const { van } = g.night.heist
  assert.ok(distance(van, heistSpot) < 60)
  g.recover(true)
  assert.equal(g.night.active, undefined)
  assert.ok(g.night.canRetry)
  assert.equal(g.night.result.won, false)
  assert.match(g.night.result.detail, /Caught/)
  assert.ok(step(1, () => g.night.canRetry))
})

test('A desk job pays in full once and again for a new best, but never for idle repeats', () => {
  const { g } = play()
  const { plan, pocket } = g
  const shift = (score) => {
    const before = pocket.lei
    plan.finish('press', score)
    return pocket.lei - before
  }
  assert.equal(shift(30), 55)
  assert.equal(shift(31), 8)
  assert.equal(shift(30), 8)
  assert.equal(shift(24), 55)
  assert.equal(shift(24), 8)
})

test('A lost street job can be tried again on the spot, but only in the session it was opened for', () => {
  const cues = []
  const g = new Simulation(
    [],
    (c) => cues.push(c),
    () => {},
    true
  )
  const start = () => {
    g.driveFromGarage(0, 'Sunset', 'taxi')
    g.step(none, dt)
    assert.equal(g.plan.retry, undefined, 'a fresh start has nothing to retry')
    if (!g.plan.ride) g.interact()
    assert.equal(g.plan.active, 'taxi')
    g.step(new Set(['ArrowUp']), dt)
  }
  start()
  g.plan.ride.time = limits.taxi
  g.step(none, dt)
  assert.equal(g.plan.retry, 'taxi')
  assert.match(g.toast, /Enter to try again/)
  // Straight back to the stand, well inside the eight seconds.
  start()
  cues.length = 0
  g.recover(true)
  assert.equal(g.plan.retry, 'taxi')
  assert.match(g.toast, /^Detained .* Enter to try again/)
  assert.equal(cues.filter((c) => c === 'fail').length, 1)
  assert.ok(cues.includes('arrest'))
  for (let i = 0; i < 9 * 60; i++) g.step(none, dt)
  assert.equal(g.plan.retry, undefined)
  // The campaign keeps its own wording.
  g.driveFromGarage(0)
  g.recover(true)
  assert.match(g.toast, /^Detained .* paid your fine/)
})

test('In 1989 Mara is not there to pay the fine', () => {
  const { g, step } = play()
  g.driveFromGarage(routes.works.style, 'Sunset', 'works')
  step(0.1)
  g.recover(true)
  assert.ok(!g.dialogue.startsWith('Mara|'))
  assert.match(g.toast, /^Detained/)
  g.driveFromGarage(0)
  g.recover(true)
  assert.ok(g.dialogue.startsWith('Mara|'))
})

test('The pig can be spared on a first visit, and the family still sits down to eat', () => {
  const pocket = new Pocket()
  const { g, step } = play('free', pocket)
  g.driveFromGarage(routes.ignat.style, 'Sunset', 'ignat')
  const { life } = g
  const open = (name) => {
    if (life.panel) life.close()
    g.hero.place(stations[name])
    Object.assign(g.state.hero, stations[name])
    step(0.05)
    g.interact()
    assert.equal(life.panel, name)
  }
  const pick = (title) => life.form.choices.find((c) => c.title === title).select()
  open('pen')
  pick('Feed the pig')
  assert.match(life.message, /Ask Veta/)
  open('host')
  assert.equal(pocket.book.bag.bread, 1)
  open('host')
  assert.equal(pocket.book.bag.bread, 1, 'one loaf a visitor')
  open('pen')
  pick('Feed the pig')
  assert.equal(g.waypoint, stations.table)
  g.state.health = 40
  open('table')
  pick('Stai la masă')
  assert.equal(g.state.health, 100)
  assert.ok(!pocket.book.ignat && life.seated)
  assert.match(life.status.hint, /spared/)
  open('table')
  assert.ok(!life.form.choices.some((c) => c.title === 'Stai la masă'), 'dinner is served once')
})

test('The fifth seaside stamp pays once, whichever comes last', () => {
  const pocket = new Pocket()
  const { g, step } = play('free', pocket)
  g.driveFromGarage(routes.sea.style, 'Sunset', 'sea')
  step(0.1)
  pocket.post('', 0, {}, { forum: true, hotelKey: 2, mates: 7, volleyWins: 1 })
  step(0.1)
  const lei = pocket.lei
  pocket.post('', 0, {}, { dance: 65 })
  step(0.1)
  assert.equal(pocket.lei, lei + 55)
  assert.ok(inEnglish(g.dialogue))
  // Neither another outing, nor the story, nor a second tab pays it again.
  step(1)
  g.driveFromGarage(routes.sea.style, 'Sunset', 'sea')
  step(1)
  const story = play('free', pocket)
  story.g.hero.place({ ...stations.camp })
  Object.assign(story.g.state.hero, stations.camp)
  story.step(1)
  assert.equal(pocket.lei, lei + 55)
})

test('A page closed over the card of the fifth stamp still pays on the next visit', () => {
  let disk = null
  const open = () => new Pocket(disk, (raw) => (disk = raw))
  const visit = () => {
    const pocket = open()
    const { g, step } = play('free', pocket)
    g.driveFromGarage(routes.sea.style, 'Sunset', 'sea')
    step(0.1)
    return { pocket, g, step }
  }
  const first = visit()
  first.g.life.show('verdict')
  first.pocket.post('', 0, {}, { forum: true, hotelKey: 2, mates: 7, volleyWins: 1, dance: 65 })
  const { lei } = first.pocket
  assert.equal(visit().pocket.lei, lei + 55)
  assert.equal(visit().pocket.lei, lei + 55)
})
