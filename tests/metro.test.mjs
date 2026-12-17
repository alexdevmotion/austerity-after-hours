import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { Pocket } from '../src/life/pocket.ts'
import { metroStops, platform, platformSolids } from '../src/metro-stops.ts'
import { trainCars, trainDoors } from '../src/city/metro/train-layout.ts'
import { Service, track } from '../src/metro/line.ts'
import { carried, leftBehind, parcels } from '../src/metro/lost.ts'
import { distance } from '../src/world.ts'

const clock = (g, ticks = 1, ...codes) => {
  const keys = new Set(codes)
  for (let i = 0; i < ticks; i++) g.step(keys, 1 / 60)
}
function visit(index = 0, pocket = new Pocket(), enter = true) {
  const sounds = [],
    saves = []
  const g = new Simulation(
    [],
    (e) => sounds.push(e),
    (s) => saves.push(JSON.stringify(s)),
    false,
    undefined,
    pocket
  )
  g.load(null)
  const street = metroStops[index].landing
  g.hero.place(street)
  Object.assign(g.state.hero, street)
  clock(g)
  if (enter) {
    assert.match(g.prompt(), /^E\|M2/)
    g.interact()
    assert.ok(g.life.metro)
  }
  return { g, p: pocket, m: g.life.metro, sounds, saves, step: (...a) => clock(g, ...a) }
}

function boarding(m, direction, z) {
  m.person.x = direction * 3.1
  m.person.z = z * direction
  if (!m.preview.canBoard) m.key('Space')
  clock(m.g, 90)
  assert.ok(m.preview.canBoard)
  assert.match(m.prompt, /Board/)
  m.key('KeyE')
  clock(m.g, 38)
  assert.equal(m.aboard?.direction, direction)
}

test('All four entrances charge one coin. Exit, pause and saving never serialize a train position', () => {
  for (const [index, stop] of metroStops.entries()) {
    const { g, m, step, sounds, saves, p } = visit(index)
    const car = { ...g.state.car }
    assert.deepEqual(m.person, { x: 0, z: 37 })
    assert.equal(p.lei, 74)
    assert.equal(p.book.metro, 1 << index)
    assert.ok(sounds.includes('ticket'))
    assert.equal(g.action.ready, false)
    g.vehicle()
    assert.equal(g.transfer, null)
    assert.ok(g.life.cannotTravel)
    g.viewYaw = 0
    step(115, 'KeyW', 'KeyD')
    assert.ok(m.person.x > 3)
    g.save(g.state)
    assert.ok(distance(JSON.parse(saves.at(-1)).hero, stop.landing) < 0.1)
    m.key('KeyX')
    assert.ok(!g.life.metro)
    assert.ok(distance(g.hero, stop.landing) < 0.35)
    assert.deepEqual(g.state.car, car)
    assert.ok(g.action.ready)
  }
})

test('There is no remote boarding or free passage during chases or with an empty wallet', () => {
  const { g, p } = visit(1, new Pocket(), false)
  for (const stage of ['desk', 'gate', 'escape', 'evade', 'hold']) {
    g.state.stage = stage
    g.interact()
    assert.ok(!g.life.metro)
  }
  g.state.stage = 'brief'
  g.heat(1)
  g.interact()
  assert.ok(!g.life.metro)
  g.heat(0)
  assert.ok(p.post('test', -75))
  g.interact()
  assert.ok(!g.life.metro)
  assert.ok(!p.book.metro)
  assert.equal(p.lei, 0)
  assert.ok(g.life.travel('works'))
})

test('Every sliding door boards and disembarks from the actual coach, in both directions', () => {
  for (const dir of [-1, 1])
    for (const door of trainDoors) {
      const { m, g, step, p } = visit(dir === 1 ? 1 : 2)
      boarding(m, dir, door)
      assert.equal(
        m.coach,
        trainCars.find((c) => c.doors.includes(door))
      )
      assert.equal(m.person.z, dir * door)
      assert.ok(Math.abs(m.person.x - dir * track) < 0.25)
      assert.ok(m.audio.trains.find((t) => t.direction === dir).aboard)
      assert.match(m.prompt, /Step out/)
      g.interact()
      step(38)
      assert.ok(!m.aboard && !m.crossing)
      assert.equal(m.person.z, dir * door)
      assert.equal(m.person.x, dir * 3.03)
      assert.equal(p.lei, 74)
    }
})

test('Boarding is locked once the doors start closing. Walking in a clear doorway also works', () => {
  const { m, g, step } = visit(0)
  const t = m.trains[0]
  Object.assign(m.person, { x: 3.64, z: 2.27 })
  t.phase = 15.16
  g.interact()
  assert.ok(!m.crossing)
  g.viewYaw = -Math.PI * 0.5
  step(120, 'KeyW')
  assert.ok(m.person.x < 4 && !m.aboard)
  m.key('Space')
  step(110)
  step(52, 'KeyW')
  assert.equal(m.aboard, t)
  step(85, 'KeyW')
  assert.ok(m.person.x <= track + 1.23)
  assert.ok(m.person.x > 4.1)
})

test('A complete train journey moves through the tunnel, stops and returns to a safe street with no second fare', () => {
  const { m, g, step, p } = visit(0)
  boarding(m, 1, 2.27)
  const car = { ...g.state.car }
  const before = m.person.z
  const samples = new Set()
  for (let i = 0; i < 60 * 39 && !m.station; i++) {
    step()
    samples.add(m.visual)
    assert.ok(Math.abs(m.travel) <= 180.001)
    if (m.tunnel === 1) {
      assert.ok(m.aboard.speed > 15)
      assert.ok(Math.abs(m.audio.trains[0].offset) < 0.0001)
      assert.equal(m.person.z, before)
    }
  }
  assert.deepEqual([...samples], [0, 1])
  assert.equal(m.station, 1)
  assert.equal(p.book.metro, 3)
  step(138)
  assert.ok(m.aboard.canBoard)
  m.key('Space')
  step(130)
  assert.equal(m.station, 2)
  assert.equal(p.book.metro, 7)
  m.key('Space')
  step(194)
  assert.equal(m.station, 3)
  assert.equal(p.book.metro, 15)
  assert.ok(!m.aboard && !m.crossing)
  assert.equal(p.lei, 74)
  m.key('KeyX')
  assert.ok(!g.life.metro)
  assert.ok(distance(g.hero, metroStops[3].landing) < 0.01)
  assert.deepEqual(g.state.car, car)
})

test('Standing, sitting, getting up and requesting the next exit do not move the outside body early', () => {
  const { g, m, step } = visit(2)
  boarding(m, -1, -1.98)
  const outside = { ...g.state.hero }
  g.viewYaw = 0
  step(19, 'KeyW')
  assert.ok(m.nearbySeat)
  const p = { ...m.person }
  m.key('KeyC')
  step(36)
  assert.ok(m.seat)
  assert.ok(m.head.y < 1.3)
  step(10, 'KeyS')
  assert.ok(!m.seat && distance(p, m.person) > 0.1)
  step(60 * 18)
  assert.ok(m.aboard.rolling)
  m.key('KeyX')
  assert.ok(m.waitingForExit)
  assert.deepEqual(g.state.hero, outside)
  m.key('Space')
  step(180)
  assert.equal(g.life.metro, m)
  assert.ok(!m.aboard && !m.crossing)
  assert.deepEqual(g.state.hero, outside)
  m.key('KeyX')
  assert.ok(!g.life.metro)
  assert.ok(distance(g.hero, metroStops[1].landing) < 0.1)
})

test('Lost property survives exiting. Every object is delivered only once to the right booth', () => {
  let raw = null
  for (const [i, parcel] of parcels.entries()) {
    const { p, m } = visit(i, new Pocket(raw, (value) => (raw = value)))
    Object.assign(m.person, { x: leftBehind.x + 1.1, z: leftBehind.z })
    assert.ok(m.found)
    m.key('KeyE')
    assert.equal(carried(p), parcel)
    assert.ok(!m.found)
    Object.assign(m.person, platform.booth)
    m.key('KeyE')
    assert.equal(p.book.returned, (1 << i) - 1)
    m.key('KeyX')
    const { p: q, m: n } = visit(parcel.to, new Pocket(raw, (value) => (raw = value)))
    const before = q.lei
    Object.assign(n.person, platform.booth)
    n.key('KeyE')
    assert.equal(q.book.parcel, 0)
    assert.equal(q.book.returned, (1 << (i + 1)) - 1)
    assert.equal(q.lei, before + (i === 3 ? 63 : 23))
    assert.ok(!q.recoverParcel(i))
    assert.equal(q.returnParcel(parcel.to), 0)
  }
  assert.equal(new Pocket(raw).lei, 75 - 8 + 4 * 23 + 40)
  assert.equal(new Pocket('{"lei":17,"parcel":1,"returned":1}').book.parcel, 0)
})

test('Aisles remain open along the entire platform, and doors cannot open in motion', () => {
  for (const dir of [-1, 1]) {
    const { m, step, g } = visit()
    Object.assign(m.person, { x: 2.95 * dir, z: 55 })
    g.viewYaw = 0
    step(1100, 'KeyW', 'ShiftLeft')
    assert.ok(m.person.z < -56)
    for (const box of platformSolids) assert.ok(Math.abs(box.x - 2.95 * dir) > box.w / 2 + 0.23 || box.z > 43)
    const t = new Service(dir, true)
    for (let i = 0; i < 60 * 74; i++) {
      t.advance(1 / 60)
      assert.ok(t.doors === 0 || t.speed === 0)
      assert.ok(t.doors >= 0 && t.doors <= 1)
      assert.ok(!t.canBoard || t.untilClose > 0.61)
    }
  }
})

test('An early E is remembered through arrival and walking away cancels it', () => {
  const { m, g, step } = visit(1)
  Object.assign(m.person, { x: 2.55, z: 2.27 })
  assert.match(m.prompt, /Wait & board/)
  g.interact()
  assert.match(m.prompt, /Waiting by the door/)
  step(2, 'KeyW')
  assert.match(m.prompt, /Wait & board/)
  g.interact()
  m.key('Space')
  step(184)
  assert.equal(m.aboard, m.trains[0])
  step(1110)
  assert(m.aboard.rolling)
  g.interact()
  assert.match(m.prompt, /Leaving at Piața Romană/)
  m.key('KeyE')
  assert.match(m.prompt, /Get off at Piața Romană/)
  m.key('Space')
  step(15)
  assert.equal(m.station, 2)
  g.interact()
  m.key('Space')
  step(180)
  assert.equal(m.station, 2)
  assert(!m.aboard && !m.crossing && !m.seat)
  assert.equal(g.life.metro, m)
  assert.ok(m.person.x > 2 && m.person.x < 3.6)
})

test('Street, train and platform clocks agree during long and skipped trips across midnight', () => {
  const { m, g, step } = visit(0)
  g.life.setClock(23.95)
  boarding(m, 1, 2.27)
  assert.equal(g.life.clockText, '00:02')
  m.key('Space')
  step(155)
  assert.equal(m.station, 1)
  assert.equal(g.life.clockText, '00:38')
  m.key('KeyX')
  step(40)
  assert.ok(!m.aboard)
  const hour = g.life.hour
  m.key('KeyX')
  assert(!g.life.metro)
  assert.ok(Math.abs(g.life.hour - hour) < 1e-8)
})

test('X from the saloon leads to the platform, so a last-leu passenger can return a parcel', () => {
  const { m, p, step, g } = visit(0, new Pocket('{"lei":1}'))
  assert.equal(p.lei, 0)
  Object.assign(m.person, { x: leftBehind.x + 1.1, z: leftBehind.z })
  m.key('KeyE')
  assert.equal(carried(p), parcels[0])
  boarding(m, 1, 2.27)
  m.key('Space')
  step(145)
  assert.equal(m.station, 1)
  assert.ok(m.aboard.canBoard)
  m.key('KeyX')
  step(50)
  assert.equal(g.life.metro, m)
  assert.ok(!m.aboard)
  assert.equal(p.lei, 0)
  assert.match(m.guidance, /booth/)
  Object.assign(m.person, platform.booth)
  m.key('KeyE')
  assert.equal(p.lei, 23)
  assert.equal(p.book.returned, 1)
  m.key('KeyX')
  assert.ok(!g.life.metro)
})

test('M2 uses the same stroll toggle as the pavement and the sound tracks the moving viewpoint', () => {
  const { g, m, step } = visit(0)
  g.strolling = true
  step(40, 'KeyW')
  assert.ok(Math.abs(m.walk - 1.53) < 0.01)
  let previous = m.audio.gait
  for (let i = 0; i < 60; i++) {
    step(1, 'KeyW', 'ShiftLeft')
    assert.ok(m.audio.gait - previous <= 4.36 / 120)
    assert.ok(m.audio.gait >= previous)
    previous = m.audio.gait
  }
  assert.ok(m.walk > 6.2)
  step(60)
  assert.ok(m.walk < 0.001)
})

test('Reading the line diagram pauses the journey and never spends the only fare on a hidden exit', () => {
  const { m, g, p, step } = visit(0, new Pocket(JSON.stringify({ lei: 1 })))
  const clock = m.time,
    person = { ...m.person }
  for (const back of ['KeyX', 'Escape', 'KeyM']) {
    m.key('KeyM')
    assert.ok(m.peek)
    for (const k of ['KeyE', 'Space', 'Enter', 'KeyC']) m.key(k)
    step(240, 'KeyW', 'ShiftLeft')
    assert.deepEqual(m.person, person)
    assert.equal(m.time, clock)
    m.key(back)
    assert.ok(!m.peek)
    assert.equal(g.life.metro, m)
    assert.equal(p.lei, 0)
  }
  step(2)
  assert.ok(m.time > clock)
  m.key('KeyX')
  assert.equal(g.life.metro, undefined)
})
