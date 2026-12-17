import { elevation } from '../src/carpati/terrain.ts'
import { waterDepth } from '../src/water.ts'
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { PerspectiveCamera } from 'three'
import { Simulation } from '../src/simulation.ts'
import { Pocket } from '../src/life/pocket.ts'
import { inView, nearby, shotPose, subjects, travelSubjects, framed } from '../src/photo/subjects.ts'
import { filePrint, printAt, reelSlot, onSheet, onRoll } from '../src/photo/album.ts'
import { rainfall } from '../src/life/weather.ts'
import { solarPath } from '../src/render/sky.ts'

function shot(g, view, subject) {
  const { yaw, pitch } = shotPose(view.position, subject)
  view.rotation.set(-pitch, yaw, 0, 'YXZ')
  view.updateMatrixWorld()
  return inView(g, view, nearby(g))
}

test('Each bus stop prioritises its own subject, even when the arch is nearer than the newspaper tower', () => {
  const g = new Simulation(
    [],
    () => {},
    () => {},
    true
  )
  g.driveFromGarage(1, 'Sunset', 'line')
  const view = new PerspectiveCamera(55, 16 / 9, 0.065, 550)
  let time = g.time
  for (const subject of subjects) {
    assert.ok(g.life.travel(subject.id === 'village' ? 'ignat' : 'see-' + subject.id))
    g.life.key('Space')
    assert.ok(!g.life.moving, 'a fresh Space skips even on frame zero')
    assert.equal(g.time, time)
    assert.equal(nearby(g), subject, subject.id)
    view.position.set(g.hero.x, 1.57, g.hero.z)
    assert.equal(shot(g, view, subject), subject)
    if (subject.id === 'press') assert.equal(shot(g, view, subjects[1]), subjects[1])
    g.step(new Set(), 1 / 60)
    time = g.time
  }
})
test('A wall between the photographer and the landmark rejects a shot, as does looking away', () => {
  const g = new Simulation(
    [{ x: 0, z: -1018, w: 18, d: 2, height: 32 }],
    () => {},
    () => {},
    true
  )
  g.driveFromGarage(1, 'Sunset', 'line')
  assert.ok(g.life.travel('see-press'))
  g.life.key('Space')
  const view = new PerspectiveCamera(60, 1.6, 0.065, 550)
  view.position.set(0, 1.6, -995.5)
  assert.equal(shot(g, view, subjects[0]), undefined)
  view.position.x = 30
  assert.equal(shot(g, view, subjects[0]), subjects[0])
  view.rotation.set(0, 1.57, 0, 'YXZ')
  view.updateMatrixWorld()
  assert.equal(inView(g, view, subjects[0]), undefined)
})
test('The photo bonus is paid once per subject, independently of collecting postcards and across reloads', () => {
  let raw
  const p = new Pocket(null, (x) => (raw = x))
  assert.deepEqual(
    [-1, 1.2, 8, NaN].map((i) => p.photograph(i)),
    [0, 0, 0, 0]
  )
  assert.equal(p.photograph(5), 10)
  assert.equal(p.photograph(5), 0)
  assert.equal(p.book.visits, 0)
  assert.ok(p.visit(5))
  assert.equal(p.lei, 85)
  const copy = new Pocket(raw, (x) => (raw = x))
  for (const i of [1, 2, 7, 3, 4, 0]) assert.equal(copy.photograph(i), 10)
  assert.equal(copy.photograph(6), 55)
  assert.equal(copy.lei, 200)
  const again = new Pocket(raw)
  assert.equal(again.book.prints, 255)
  for (let i = 0; i < 8; i++) assert.equal(again.photograph(i), 0)
  assert.equal(new Pocket('{"lei":5,"prints":65535}').book.prints, 0)
})
test('Thumbnail storage is bounded and ignores unexpected markup and formats', (t) => {
  const data = new Map()
  globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  t.after(() => delete globalThis.localStorage)
  assert.equal(filePrint(12, 'bad'), false)
  assert.equal(filePrint(7, 'x'.repeat(98001)), false)
  const frame = 'data:image/webp;base64,UkxFVA=='
  assert.equal(filePrint(2, frame), true)
  for (let i = 0; i < 13; i++) {
    assert.equal(reelSlot(), 8 + (i % 4))
    assert.equal(filePrint(reelSlot(), frame), true)
  }
  assert.equal(printAt(2), frame)
  assert.equal(data.size, 6)
  data.set('after-hours:print:v1:2', frame + '" onerror="bad')
  assert.equal(printAt(2), undefined)
})
test('The sky, roof, street and cabin share a bounded shower with a clear midday and snowy village', () => {
  const clock = { player: { x: 0, z: 0 }, time: 0, life: { hour: 16.5, quick: 'line', winter: 0 } }
  let low = 1,
    high = 0
  for (let t = 0; t < 310; t += 0.068) {
    clock.time = t
    const rain = rainfall(clock)
    assert.ok(rain >= 0 && rain <= 1)
    low = Math.min(low, rain)
    high = Math.max(high, rain)
  }
  assert.ok(low < 0.03 && high > 0.96)
  clock.player = { x: 1069, z: 885 }
  assert.equal(rainfall(clock), 0)
  clock.player = { x: 0, z: 0 }
  clock.life.hour = 12
  assert.equal(rainfall(clock), 0)
  clock.life.winter = 1
  clock.life.hour = 20
  assert.equal(rainfall(clock), 0)
  const noon = solarPath(12, 0)
  const dawn = solarPath(7, 0.09)
  assert.ok(noon.day > 0.9 && dawn.day < 0.1 && noon.altitude > dawn.altitude)
  assert.ok(solarPath(23, 1).altitude < 0)
})

test('All eight travel sites offer dry standing room, a GPS pin, a bus connection and a clear picture', () => {
  const g = new Simulation(
    [],
    () => {},
    () => {},
    true
  )
  g.driveFromGarage(1, 'Sunset', 'pass')
  const view = new PerspectiveCamera(55, 16 / 9, 0.065, 2500)
  for (const entry of travelSubjects) {
    assert.ok(g.life.pin('view-' + entry.id))
    assert.equal(g.waypoint, entry.pin)
    assert.ok(g.life.errand)
    assert.equal(g.life.connection?.key, entry.i >= 16 ? 'pass' : 'sea')
    const { x, z } = entry.pin
    assert.ok(waterDepth(x, z) < 0)
    Object.assign(g.state.hero, { x, z })
    g.hero.place({ x, z, yaw: 0 })
    view.position.set(x, 1.57 + elevation(x, z), z)
    assert.equal(nearby(g), entry, entry.name)
    assert.equal(shot(g, view, entry), entry, entry.name)
    assert.equal(onRoll(onSheet(entry.i), true), entry.i)
    assert.equal(onRoll(onSheet(entry.i), false), entry.i - 12)
  }
  for (const i of [8, 9, 10, 11]) assert.equal(onRoll(onSheet(i), true), i)
  assert.ok(!g.life.pin('view-unknown'))
})
test('Altitude never lets you photograph through a lodge wall', () => {
  const tower = travelSubjects[5]
  const p = tower.pin
  const g = new Simulation(
    [{ x: p.x, z: p.z - 4, w: 9, d: 1, height: 6 }],
    () => {},
    () => {},
    true
  )
  g.driveFromGarage(1, 'Sunset', 'pass')
  Object.assign(g.state.hero, p)
  const view = new PerspectiveCamera(55, 16 / 9, 0.065, 2500)
  view.position.set(p.x, 1.57 + elevation(p.x, p.z), p.z)
  assert.ok(view.position.y > 200)
  shot(g, view, tower)
  assert.equal(framed(g, view, tower), false)
})
test('Two sets pay separately and an album assignment never advances the four personal slots', (t) => {
  const data = new Map()
  globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  t.after(() => delete globalThis.localStorage)
  const image = 'data:image/webp;base64,UkxFVA=='
  let raw
  const p = new Pocket(null, (x) => (raw = x))
  assert.ok(filePrint(8, image))
  for (let i = 12; i < 20; i++) {
    assert.ok(filePrint(i, image))
    assert.equal(p.photograph(i), i === 19 ? 55 : 10)
    assert.equal(p.photograph(i), 0)
    assert.equal(reelSlot(), 9)
  }
  assert.equal(filePrint(20, image), false)
  const q = new Pocket(raw)
  assert.equal(q.lei, 200)
  assert.equal(q.book.prints, 0)
  assert.equal(q.book.travelPrints, 255)
  for (const i of [8, 11, 11.9, 12.1, 14, 20, -1, NaN]) assert.equal(q.photograph(i), 0)
  assert.equal(new Pocket('{"lei":5,"travelPrints":-1}').book.travelPrints, 0)
  for (let i = 0; i < 8; i++) q.photograph(i)
  assert.equal(q.lei, 325)
})
