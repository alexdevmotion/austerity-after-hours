import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { angle, distance } from '../src/world.ts'
import { waterDepth } from '../src/water.ts'
import { Simulation } from '../src/simulation.ts'
import { Pocket } from '../src/life/pocket.ts'
import { stations, routes } from '../src/life/places.ts'
import { clearance, courses, elapsed, swell } from '../src/litoral/waters.ts'
import { hullDistance } from '../src/city/litoral/hulls.ts'
import { aquaticCamera } from '../src/render/litoral/view.ts'
import { solarPath, twilight } from '../src/render/sky.ts'
import { windRipples } from '../src/render/wind.ts'
import { PlayerKeys } from '../src/controller/input.ts'
import { readOuting, saveOuting, resumeOuting } from '../src/life/outing.ts'

const values = new Map()
globalThis.localStorage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }
const still = new Set(),
  power = new Set(['KeyW', 'ShiftLeft']),
  ahead = new Set(['KeyW'])
const tick = (g, n = 1, keys = still) => {
  for (let i = 0; i < n; ++i) g.step(keys, 1 / 60)
}
function play(p = new Pocket()) {
  const g = new Simulation(
    [],
    () => {},
    () => assert.fail('Water sports never touch the story'),
    true,
    undefined,
    p
  )
  g.driveFromGarage(routes.sea.style, 'Sunset', 'sea')
  const l = g.life,
    w = l.aquatics
  function at(x, z, yaw = -Math.PI * 0.5) {
    l.close()
    g.hero.place({ x, z, yaw })
    Object.assign(g.state.hero, { x, z, yaw })
    g.viewYaw = yaw
    tick(g)
  }
  function open(where, index) {
    const { x, z, yaw } = stations[where]
    at(x, z, yaw)
    g.interact()
    assert.equal(l.panel, where)
    if (index !== undefined) l.select(index)
  }
  tick(g)
  return { g, w, p, l, at, open }
}

test('Walking from the sand changes to swimming, preserves the real body and walks back ashore', () => {
  const { g, w, at } = play()
  at(1093, 966)
  assert.ok(waterDepth(g.hero.x, g.hero.z) < 0)
  const original = g.hero
  tick(g, 370, power)
  assert.equal(g.hero, original)
  assert.equal(w.active, true)
  assert.equal(w.boat, false)
  assert.equal(g.action.ready, false)
  assert.equal(g.space.water.bather, original)
  assert.ok(waterDepth(w.home.x, w.home.z) < 0)
  assert.equal(w.audio.kind, 'swim')
  const pos = g.hero.x
  tick(g, 34)
  assert.ok(g.hero.x > pos && g.hero.x < pos + 1.25)
  tick(g, 75)
  assert.ok(g.hero.speed < 0.01)
  g.viewYaw = Math.PI * 0.5
  for (let i = 0; i < 980 && w.active; i++) tick(g, 1, power)
  assert.equal(w.active, false)
  assert.equal(g.space.water.bather, undefined)
  tick(g, 16, ahead)
  assert.ok(waterDepth(g.hero.x, g.hero.z) < 0)
  assert.equal(g.action.ready, true)
  assert.equal(g.state.health, 100)
})

test('A running beach entry keeps momentum and begins lowering the lens after the first swimming step', () => {
  const { g, w, at } = play()
  at(1093, 912)
  let before
  for (let i = 0; i < 320 && !w.active; i++) {
    before = { speed: g.hero.speed, sink: g.hero.sink }
    tick(g, 1, power)
    assert.doesNotMatch(g.toast ?? '', /Floodplain/)
  }
  assert.ok(w.active)
  assert.equal(w.dive, 0)
  assert.ok(before.speed > 1 && Math.abs(g.hero.speed - before.speed) < 0.28)
  assert.ok(Math.abs(g.hero.sink - before.sink) < 0.05)
  let last = w.dive
  for (let i = 0; i < 135; i++) {
    tick(g, 1, power)
    assert.ok(Math.abs(w.dive - last) < 0.086)
    last = w.dive
  }
  assert.equal(last, 1)
  g.viewYaw = Math.PI * 0.5
  for (let i = 0; i < 410 && w.active; i++) {
    tick(g, 1, power)
    assert.ok(Math.abs(w.dive - last) < 0.086)
    last = w.dive
  }
  assert.equal(last, 0)
  assert(!w.active)
})

test('Reverse thrust preserves the current grip and releasing the key does not snap it back', () => {
  const { g, w, open } = play()
  open('lakeClub', 0)
  tick(g, 29, power)
  for (const keys of [new Set(['KeyS']), still, ahead]) {
    const prev = w.row.phase
    tick(g, 1, keys)
    const gap = Math.abs(w.row.phase - prev)
    assert.ok(Math.min(gap, 1 - gap) < 0.02)
    tick(g, 8, keys)
  }
})

test('The summer horizon faces the sea in the morning and the town in the evening', () => {
  const sky = (h) => solarPath(h, twilight(h, 1), 1)
  assert.ok(Math.sin(sky(6.25).bearing) > 0.9)
  assert.ok(sky(6.25).altitude > 0 && sky(6.25).altitude < 0.15)
  assert.ok(sky(13).altitude > 1.5)
  assert.ok(Math.sin(sky(20).bearing) < -0.9)
  assert.equal(twilight(21.3, 1), 1)
  assert.equal(twilight(19, 0), 1)
  assert.equal(twilight(19, 1), 0)
})

test('Wave derivatives are repeatable, have negligible drift and retain crease detail', () => {
  const t = windRipples()
  const { data, width, height } = t.image
  assert.deepEqual(windRipples().image.data, data)
  assert.equal(width, height)
  assert.equal(t.wrapS, T.RepeatWrapping)
  assert.equal(t.wrapT, T.RepeatWrapping)
  for (let channel = 0; channel < 4; channel++) {
    let sum = 0,
      power = 0,
      clipped = 0
    for (let i = channel; i < data.length; i += 4) {
      const x = data[i] - 127.5
      sum += x
      power += x * x
      if (Math.abs(x) > 127) clipped++
    }
    const area = width * height
    assert.ok(Math.abs(sum / area) < 0.2)
    assert.ok(power / area > 26 * 26)
    assert.ok(clipped / area < 0.003)
  }
  t.dispose()
})

test('Joining, returning to shore and reloading keep water outside the dry save and charge only the hire', () => {
  const { g, w, p, open } = play()
  values.clear()
  g.onOuting = saveOuting(g, () => false)
  open('seaClub', 0)
  assert.equal(p.lei, 72)
  assert.ok(w.boat)
  assert.equal(w.audio.kind, 'boat')
  tick(g, 380, power)
  const off = { x: g.hero.x, z: g.hero.z }
  g.save(g.state)
  const b = readOuting()
  assert.ok(b)
  assert.ok(distance(b.state.hero, w.home) < 0.1)
  assert.equal(b.look, stations.seaClub.yaw)
  assert.ok(waterDepth(off.x, off.z) > 30)
  assert.ok(distance(g.state.hero, off) < 0.001)
  w.key('KeyX')
  assert.ok(!w.active && !g.space.water.bather)
  assert.ok(distance(g.hero, stations.seaClub) < 0.01)
  const { g: loaded } = play(p)
  loaded.load(JSON.stringify(b.state), b.start)
  resumeOuting(loaded, b)
  assert.equal(loaded.life.aquatics.active, false)
  assert.ok(distance(loaded.hero, stations.seaClub) < 0.01)
  assert.equal(loaded.pocket.lei, 72)
})

test('A pass includes either boat and the trials stay open to people without fare money', () => {
  const { p, w, l, open } = play(new Pocket(JSON.stringify({ lei: 2 })))
  open('lakeClub', 0)
  assert.ok(!w.active)
  assert.equal(l.panel, 'lakeClub')
  assert.match(l.message, /3 lei/)
  l.select(1)
  assert.ok(w.active && w.boat && w.course.ticket === 'lakeClub')
  assert.equal(p.lei, 2)
  w.returnToLand()
  p.post('', 0, {}, { holiday: true })
  for (const dock of ['seaClub', 'lakeClub']) {
    open(dock, 0)
    assert.ok(w.active)
    assert.equal(p.lei, 2)
    w.returnToLand()
  }
})

test('A repeated press only counts once for the current stroke', () => {
  const { g, w, open } = play()
  open('seaClub', 1)
  assert.equal(w.index, 0)
  tick(g, 45)
  assert.equal(w.timer, 0)
  tick(g, 7, power)
  assert.ok(w.stroke)
  for (let i = 0; i < 50; i++) w.key('KeyJ')
  assert.equal(w.chain, 1)
  assert.ok(w.impact > 0)
  tick(g, 90, power)
  w.key('KeyJ')
  assert.equal(w.chain, 2)
  w.key('KeyR')
  assert.equal(w.chain, 0)
  assert.equal(w.index, 0)
  assert.equal(w.started, false)
  assert.equal(w.timer, 0)
  assert.equal(w.auto, false)
  w.key('KeyE')
  assert.equal(w.auto, true)
  w.key('KeyX')
  assert.equal(w.auto, false)
  assert.equal(w.trial, undefined)
})

test('Analogue rowing steers in both directions and braking checks the glide', () => {
  const { g, w, open } = play()
  const pad = new PlayerKeys()
  open('seaClub', 0)
  pad.z = 0.42
  tick(g, 150, pad)
  // The boat slows between pulls. Measure one complete steady stroke.
  const start = g.hero.x
  const frames = Math.round((60 * 2.05) / Math.pow(pad.z, 0.49))
  tick(g, frames, pad)
  const mean = ((g.hero.x - start) * 60) / frames
  assert.ok(Math.abs(mean - 3.2 * pad.z) < 0.05, 'steady pace ' + mean)
  pad.z = 1
  pad.sprint = true
  tick(g, 150, pad)
  assert.ok(g.hero.speed > 3.7)
  const yaw = g.hero.yaw
  pad.x = -0.61
  tick(g, 44, pad)
  assert.ok(angle(g.hero.yaw - yaw) > 0.37)
  pad.x = 0.81
  tick(g, 70, pad)
  assert.ok(angle(g.hero.yaw - yaw) < -0.2)
  pad.neutral()
  pad.brake = true
  tick(g, 51, pad)
  assert.ok(g.hero.speed < 0.19)
  pad.neutral()
  pad.z = -1
  tick(g, 90, pad)
  assert.ok(g.hero.longitudinal < -0.88)
  assert.ok(w.flip)
})

test('Both shoulders of the ship remain visible along a tangent swim, with a fallback near the plating', () => {
  const { g, w, open } = play()
  open('seaClub', 2)
  const cam = new T.PerspectiveCamera(54, 16 / 9, 0.06, 550)
  const hero = { root: new T.Group() }
  for (const [x, z, yaw] of [
    [1207.34248, 742.74228, 2.96751],
    [1189.321565, 739.66364, 2.96751],
  ]) {
    g.hero.place({ x, z, yaw })
    g.viewYaw = yaw
    g.pitch = 0.16
    assert.ok(clearance(x, z, true, false) > 0)
    aquaticCamera(g, cam, hero)
    assert.equal(hero.root.visible, true)
    assert.ok(hullDistance(cam.position.x, cam.position.z, true, cam.position.y) > 0.08)
    for (let i = 0; i < 50; i++) {
      g.viewYaw = (i * Math.PI) / 25
      aquaticCamera(g, cam, hero)
      assert.ok(hullDistance(cam.position.x, cam.position.z, true, cam.position.y) > 0.08)
      assert.ok(cam.position.y > swell(cam.position.x, cam.position.z, w.time))
      assert.ok(cam.matrixWorld.elements.every(Number.isFinite))
    }
  }
  g.hero.place({ x: 1185.46125, z: 815.77044, yaw: 2.97915 })
  g.viewYaw = g.hero.yaw
  aquaticCamera(g, cam, hero)
  assert.equal(hero.root.visible, false)
  assert.ok(hullDistance(cam.position.x, cam.position.z, true, cam.position.y) > 0.08)
})

test('High orbit clears the projecting plate above the waterline at the stern', () => {
  const { g, open } = play()
  open('seaClub', 0)
  const cam = new T.PerspectiveCamera(54, 16 / 9, 0.06, 550)
  const hero = { root: new T.Group() }
  g.hero.place({ x: 1205.69263, z: 680.61303, yaw: Math.PI / 4 })
  g.viewYaw = g.hero.yaw
  for (const aspect of [16 / 9, 390 / 844]) {
    cam.aspect = aspect
    for (const pitch of [0.16, 0.43, 0.68, 0.92]) {
      g.pitch = pitch
      aquaticCamera(g, cam, hero)
      const { x, y, z } = cam.position
      assert.ok(hullDistance(x, z, true, y) > 0.14)
    }
  }
})

test('Wreck, moored hulls, red limits and land keep boats afloat even against full thrust', () => {
  const { g, w, open } = play()
  for (const [id, index, yaw] of [
    ['seaClub', 0, -2.324],
    ['seaClub', 0, -Math.PI / 2],
    ['lakeClub', 0, 0.812],
    ['lakeClub', 0, Math.PI],
  ]) {
    open(id, index)
    const a = g.hero
    a.yaw = yaw
    for (let j = 0; j < (w.sea ? 2770 : 500); j++) {
      tick(g, 1, power)
      assert.ok(w.active && a.speed < 7.4)
      assert.ok(clearance(a.x, a.z, w.sea, true) > -0.09)
      assert.ok(waterDepth(a.x, a.z) > 2.1)
    }
    assert.equal(g.state.health, 100)
    w.returnToLand()
  }
})

test('All 32 gates accept guided and timed strokes, store improvements and never re-award a trial', () => {
  let raw
  const { g, w, l, p, open } = play(
    new Pocket(null, (s) => {
      raw = s
    })
  )
  let expected = 75
  for (const [key, c] of Object.entries(courses)) {
    open(c.ticket, key === 'swimTime' ? 2 : 1)
    const run = (boost) => {
      w.key('KeyE')
      let index = 0,
        i = 0
      for (; i < 8850 && w.active; i++) {
        if (boost && w.phase < 0.034 && w.started) w.key('KeyJ')
        tick(g, 1, power)
        if (!w.active) break
        assert.ok(w.index === index || w.index === index + 1)
        index = w.index
      }
      assert.equal(index, c.marks.length - 1)
      assert.equal(l.panel, 'nauticalResult')
      assert.ok(distance(g.hero, stations[c.ticket]) < 0.01)
      assert.match(l.form.text, /buoys/)
      return i
    }
    const first = run(false)
    assert.ok(p.book[key] > c.gold * 100)
    expected += c.pay
    assert.equal(p.lei, expected)
    l.select(0)
    const second = run(true)
    expected += 15
    assert.ok(second < first)
    assert.ok(p.book[key] <= c.gold * 100)
    assert.equal(p.lei, expected)
    const best = p.book[key]
    assert.equal(new Pocket(raw).book[key], best)
    l.select(0)
    run(false)
    assert.equal(p.book[key], best)
    assert.equal(p.lei, expected)
  }
  assert.equal(p.lei, 249)
  assert.equal(elapsed(59.996), '1:00.00')
})
