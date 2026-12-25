import { test } from 'node:test'
import assert from 'node:assert/strict'
import { angle, distance } from '../src/world.ts'
import { Simulation } from '../src/simulation.ts'
import { Pocket } from '../src/life/pocket.ts'
import { routes } from '../src/life/places.ts'
import { PlayerKeys } from '../src/controller/input.ts'
import { Buttons, X } from '../src/controller/pad.ts'
import { Controller } from '../src/controller/play.ts'
import { waterDepth } from '../src/water.ts'
import { hullDistance } from '../src/city/litoral/hulls.ts'
import { heading, toShip, toWorld } from '../src/litoral/epava/frame.ts'
import { allFinds, extras, finds } from '../src/litoral/epava/finds.ts'
import {
  deckAt,
  floors,
  heightOf,
  inboard,
  ladders,
  level,
  rooms,
  roomAt,
  solids,
} from '../src/litoral/epava/plan.ts'
import { footing, headroom, Walker } from '../src/litoral/epava/walker.ts'

const values = new Map()
globalThis.localStorage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }
const still = new Set()
const tick = (g, n = 1, keys = still) => {
  for (let i = 0; i < n; i++) g.step(keys, 1 / 60)
}
function outing(pocket = new Pocket(), hour = 11) {
  const saves = []
  const g = new Simulation(
    [],
    (s) => saves.push(structuredClone(s)),
    () => assert.fail('The wreck never touches the story'),
    true,
    undefined,
    pocket
  )
  g.driveFromGarage(routes.sea.style, 'Sunset', 'sea')
  g.life.setClock(hour)
  const water = g.life.aquatics,
    ship = water.ship
  tick(g)
  const beach = [1093, 836]
  g.hero.place({ x: beach[0], z: beach[1], yaw: 0 })
  Object.assign(g.state.hero, { x: beach[0], z: beach[1] })
  g.viewYaw = -Math.PI / 2
  for (let i = 0; i < 900 && !water.active; i++) tick(g, 1, new Set(['KeyW', 'ShiftLeft']))
  assert.ok(water.active, 'in the water')
  return { g, water, ship, w: ship.walker, pocket, saves }
}
/** Put the swimmer beside the hull without the long way over. */
function float({ g }, x, z) {
  const [wx, , wz] = toWorld(x, 0, z)
  g.hero.place({ x: wx, z: wz, yaw: 0 })
  Object.assign(g.state.hero, { x: wx, z: wz })
  tick(g)
}
/** Steer with the view, as a player does, until the feet are at the mark. */
function walk(v, x, z, { run = false, within = 0.22, limit = 1500, extra = [] } = {}) {
  const { g, w } = v
  const keys = new Set(['KeyW', ...(run ? ['ShiftLeft'] : []), ...extra])
  let stuck = 0,
    best = Infinity
  for (let i = 0; i < limit; i++) {
    const d = Math.hypot(x - w.x, z - w.z)
    if (d < within) return
    if (d < best - 0.01) {
      best = d
      stuck = 0
    } else if (++stuck > 150)
      assert.fail(
        `Stuck at ${w.x.toFixed(2)}, ${w.y.toFixed(2)}, ${w.z.toFixed(2)} on the way to ${x}, ${z} (${v.ship.room?.id})`
      )
    g.viewYaw = angle(Math.atan2(w.x - x, w.z - z) + heading)
    tick(g, 1, keys)
    assert.ok(v.ship.aboard, `fell off near ${w.x.toFixed(2)}, ${w.y.toFixed(2)}, ${w.z.toFixed(2)}`)
  }
  assert.fail('Too far to ' + x + ', ' + z)
}
const route = (v, ...stops) => {
  for (const [x, z, y] of stops) {
    walk(v, x, z)
    if (y !== undefined) assert.ok(Math.abs(v.w.y - y) < 0.2, `height ${v.w.y} at ${x}, ${z}, wanted ${y}`)
  }
}
const press = (v, k) => {
  v.water.key(k)
  tick(v.g)
}
function climb(v, up, room) {
  const { w, g } = v
  assert.ok(w.reachable(), `no ladder at ${w.x}, ${w.y}, ${w.z}`)
  if (!w.ladder) press(v, 'KeyE')
  assert.ok(w.ladder)
  for (let i = 0; i < 700 && w.ladder; i++) tick(g, 1, new Set([up ? 'KeyW' : 'KeyS']))
  assert.equal(w.ladder, undefined)
  if (room) assert.equal(roomAt(w.x, w.y + 0.3, w.z)?.id, room)
}
function find(v, id) {
  const f = finds.find((f) => f.id === id)
  const { w, g, ship } = v
  g.viewYaw = angle(Math.atan2(w.x - f.x, w.z - f.z) + heading)
  if (Math.hypot(w.x - f.x, w.z - f.z) > 0.5) tick(g, 2, new Set(['KeyW']))
  tick(g, 20)
  assert.match(ship.hint, new RegExp(f.verb.slice(0, 12)), `${id} from ${w.x.toFixed(2)}, ${w.z.toFixed(2)}`)
  press(v, 'KeyE')
  if (g.life.panel) {
    assert.equal(g.life.panel, 'logbook')
    g.life.close()
  }
  assert.ok(ship.has(id), id)
}

test('The frame turns there and back, and lists towards the beach', () => {
  for (const p of [
    [0, 0, 0],
    [60, 9, -4],
    [-55, 6, 7.5],
  ]) {
    const back = toShip(...toWorld(...p))
    back.forEach((n, i) => assert.ok(Math.abs(n - p[i]) < 1e-9))
  }
  assert.ok(toWorld(0, 6, 8)[1] < toWorld(0, 6, -8)[1])
  assert.ok(toWorld(0, 6, 8)[0] < toWorld(0, 6, -8)[0], 'starboard is the landward side')
})

test('Every deck has headroom and every room has a floor', () => {
  for (const r of rooms) {
    const [x0, x1, z0, z1] = r.area
    let stands = 0
    for (let x = x0 + 0.4; x < x1; x += 0.35)
      for (let z = z0 + 0.4; z < z1; z += 0.35) {
        const at = footing(x, z, r.y1 - 0.3)
        if (!at || at.y < r.y0 || inboard(x, at.y + 0.6, z) < 0.4) continue
        if (headroom(x, z, at.y + 0.4) > at.y + 1.78) stands++
      }
    assert.ok(stands > 12, `${r.id} has ${stands} places to stand`)
  }
  for (const f of floors) assert.ok(f.x1 > f.x0 && f.z1 > f.z0 && Number.isFinite(heightOf(f, f.x0, f.z0)))
  for (const b of solids) assert.ok(b.x1 > b.x0 && b.y1 > b.y0 && b.z1 > b.z0, JSON.stringify(b))
})

test('A swimmer climbs the rope ladder, sees every room, finds everything and dives home', () => {
  const v = outing()
  const { g, water, ship, w, pocket } = v
  const lei = pocket.lei
  float(v, -50, 10.1)
  assert.equal(ship.approach, 'ladder')
  assert.match(g.prompt(), /rope ladder/)
  press(v, 'KeyE')
  assert.ok(ship.aboard && water.active && !water.boat)
  climb(v, true, 'aft')
  assert.ok(Math.abs(w.y - deckAt(w.x)) < 0.05)
  // Aft deck, into the house by the after door.
  route(v, [-49, 6.6], [-38, 6.4], [-30, 6.4], [-19, 6.2], [-17.6, 3], [-17.6, 0], [-16, -0.1, level.main])
  // Galley and mess.
  route(v, [-16.05, -1.9], [-16.05, -3.2], [-15.4, -4.2], [-13.9, -4.1])
  find(v, 'coffee')
  route(v, [-11.9, -3.6], [-10.2, -3.3], [-7.4, -3.2], [-4.6, -3.9], [-3, -3.9])
  assert.equal(ship.room.id, 'lobby')
  // Back along the corridor past the three cabins.
  route(v, [-3, 2.4], [-6.1, 2.4], [-6.1, 3.9])
  assert.equal(ship.room.id, 'cabinC')
  route(v, [-6.1, 2.4], [-10.4, 2.4], [-10.4, 3.9])
  assert.equal(ship.room.id, 'cabinB')
  find(v, 'postcard')
  route(v, [-10.4, 2.4], [-14.7, 2.4], [-14.7, 3.9])
  assert.equal(ship.room.id, 'cabinA')
  // Down through the engine casing to the plates.
  route(v, [-14.7, 2.4], [-16, 2.2], [-16, -0.6], [-14.3, -0.6, level.main], [-14.2, -1.95])
  route(v, [-8.6, -1.95, level.gallery], [-7.9, -2.9], [-3.95, -2.9], [-3.95, 2.2], [-9.8, 2.2, level.gallery])
  route(v, [-9.8, 3.4], [-4.6, 3.4, level.plates], [-3.1, 2.6], [-3.4, 0.1])
  assert.equal(ship.room.id, 'engine')
  find(v, 'plate')
  route(v, [-2.4, 2], [-2.4, 6.1], [0.6, 6.1], [7.6, 6.1], [8, 0])
  assert.equal(ship.room.id, 'boilers')
  route(v, [8.6, -5.7], [11, -5.7], [14, -5.7], [15.5, 0])
  assert.equal(ship.room.id, 'hold')
  assert.ok(w.wading > 0.3)
  // Up to the 'tween deck for the chalk, then out by the long ladder.
  route(v, [20.6, 2.45])
  climb(v, true, 'tween')
  route(v, [25, 2.4], [28.4, 1.6])
  find(v, 'chalk')
  route(v, [25, 2.4], [22, 2.45])
  climb(v, false)
  assert.ok(w.y < 0.6)
  route(v, [15, -2], [12.3, -2.2])
  climb(v, true, 'fore')
  // Alleyway, stairs and the upper deck.
  route(
    v,
    [9.4, -2.2],
    [9.4, 7.0],
    [5.2, 6.7],
    [-2.95, 6.7],
    [-2.95, 4.9],
    [-1.35, 4.6],
    [-1.35, 0],
    [-1.35, -0.7, level.upper]
  )
  route(v, [-3.2, -0.7], [-3.2, 2.75], [-4.9, 2.75])
  assert.equal(ship.room.id, 'radio')
  route(v, [-9, 2.75], [-11, 2.75])
  assert.equal(ship.room.id, 'engineer')
  route(v, [-9, 2.75], [-3.2, 2.75], [-3.2, -3.95], [-4.6, -3.95], [-6, -2.95])
  assert.equal(ship.room.id, 'saloon')
  route(v, [-4.6, -3.95], [-3.2, -3.95], [-2.95, -6.4], [-2.95, -4.8], [-0.02, -0.8], [-0.02, 4.4, level.boat])
  assert.equal(ship.room.id, 'stairs')
  route(v, [1.3, 4.85], [3.4, 4.85], [5.3, 4.9])
  assert.equal(ship.room.id, 'captain')
  find(v, 'safe')
  route(v, [3.4, 4.85], [1.3, 4.85], [1.3, -2.05], [3.2, -2.05], [4.2, -4.6])
  assert.equal(ship.room.id, 'chart')
  find(v, 'log')
  route(v, [3.2, -2.05], [1.3, -2.05], [1.3, -0.3], [-0.02, -0.55], [-0.02, -4.9, level.bridge])
  route(v, [0.1, -5.05], [2, -5.05], [4.6, 1.2])
  assert.equal(ship.room.id, 'bridge')
  find(v, 'telegraph')
  // Along the wing to the ladder, and the photograph on top.
  route(v, [1.45, 5.4], [1.45, 7.1], [-0.95, 7.1], [-0.95, 5.2])
  climb(v, true, 'monkey')
  route(v, [3.2, 1])
  g.viewYaw = angle(Math.atan2(w.x - 4.2, w.z) + heading)
  tick(g, 20)
  assert.match(ship.hint, /album/)
  press(v, 'KeyE')
  tick(g, 60 * 5)
  assert.ok(pocket.book.epava & extras.portrait)
  route(v, [0.4, 5.2])
  climb(v, false)
  assert.equal(ship.room.id, 'bridge')
  // Down the outside: boat deck, ladder, aft deck.
  route(v, [-0.95, -4.9], [-0.02, -4.9], [-0.02, -0.4, level.boat], [1.3, 0.2], [1.3, 5.2], [-1.5, 5.2])
  assert.equal(ship.room.id, 'boatdeck')
  route(v, [-3, 5.6], [-16, 5.6], [-17.2, 5.3])
  climb(v, false)
  assert.equal(ship.room.id, 'aft')
  // Forward past the hatches to the students.
  route(v, [-17.6, 6.7], [5.5, 6.7], [9, 6.6], [11, 6.6], [22, 6.6], [42.6, 6.4], [53, 5.6])
  route(v, [58.6, 4.5], [59.2, 1.1])
  assert.equal(ship.room.id, 'forecastle')
  find(v, 'bell')
  assert.equal(pocket.book.epava & allFinds, allFinds)
  assert.equal(pocket.lei, lei + 40, 'the set pays once')
  for (const r of rooms) assert.ok(ship.seen.has(r.id), 'never saw ' + r.id)
  // A run along the plank, a tuck, and a mark.
  route(v, [58.8, 4.4], [62.5, 2.2])
  const keys = new Set(['KeyW', 'ShiftLeft'])
  g.viewYaw = angle(Math.PI + heading)
  let height = 0
  for (let i = 0; i < 400 && ship.aboard; i++) {
    height = Math.max(height, w.y)
    if (w.z > 5.7) keys.add('Space')
    if (ship.leap && ship.leap.time > 0.3 && !ship.leap.tuck) water.key('KeyV')
    if (ship.leap?.tuck > 0.5 && ship.leap.tucked) water.key('KeyV')
    tick(g, 1, keys)
  }
  assert.ok(!ship.aboard && water.active && !water.boat, 'swimming')
  assert.ok(height > 8.5)
  assert.ok(pocket.book.leap >= 88, 'mark ' + pocket.book.leap)
  // Under he goes, and up again.
  assert.ok(water.plunge.force > 0.7, 'force ' + water.plunge.force)
  let deepest = 0
  for (let i = 0; i < 100; i++) {
    tick(g, 1, new Set())
    deepest = Math.max(deepest, water.under)
  }
  assert.ok(deepest > 1 && deepest < 2 && water.under === 0, 'depth ' + deepest)
  assert.ok(hullDistance(g.hero.x, g.hero.z, true) > 0.61)
  // Home on her own strokes.
  g.viewYaw = Math.PI / 2
  for (let i = 0; i < 4200 && water.active; i++) tick(g, 1, keys)
  assert.ok(!water.active && waterDepth(g.hero.x, g.hero.z) < 1)
})

test('The breach leads into the flooded hold and out again', () => {
  const v = outing()
  const { g, ship, w, water } = v
  float(v, 16, 9.7)
  assert.equal(ship.approach, 'breach')
  press(v, 'KeyE')
  assert.ok(ship.aboard)
  tick(g, 60)
  assert.equal(ship.room.id, 'hold')
  assert.ok(w.grounded && w.wading > 0)
  walk(v, 16, 3)
  g.viewYaw = angle(Math.PI + heading)
  for (let i = 0; i < 500 && ship.aboard; i++) tick(g, 1, new Set(['KeyW']))
  assert.ok(!ship.aboard && water.active)
  assert.ok(hullDistance(g.hero.x, g.hero.z, true) > 0.6)
})

test('A rowing boat waits under the ladder, and the beach is always one key away', () => {
  const v = outing()
  const { g, ship, water, w, saves } = v
  water.embark()
  float(v, -50, 11.6)
  press(v, 'KeyE')
  assert.ok(ship.aboard && ship.moored && !water.boat)
  climb(v, true)
  walk(v, -50, 6)
  walk(v, -50, 7.7)
  climb(v, false)
  assert.ok(!ship.aboard && !water.boat && ship.moored)
  const { x, z } = ship.moored
  g.hero.place({ x: x + 1.2, z })
  tick(g)
  assert.match(g.prompt(), /into the boat/)
  press(v, 'KeyE')
  assert.ok(water.boat && !ship.moored)
  float(v, -50, 11.6)
  press(v, 'KeyE')
  climb(v, true)
  g.save(g.state)
  const saved = saves.at(-1)
  if (saved) assert.ok(waterDepth(saved.hero.x, saved.hero.z) < 0, 'a save wakes on the sand')
  const home = { ...water.home }
  press(v, 'KeyX')
  assert.ok(!water.active && !ship.aboard && !ship.moored)
  assert.ok(distance(g.hero, home) < 11)
})

test('Nobody falls through a deck or gets wedged, wherever a drunk walk ends', () => {
  let seed = 1968
  const roll = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const starts = [
    [-15, 6.12, 2.4],
    [-3, 8.42, -2],
    [-8, 0.95, -5],
    [8, 0.95, 0],
    [16, -0.5, 0],
    [26, 3.2, 0],
    [1.3, 10.92, 2],
    [3, 13.77, 2],
    [3, 16.97, 3],
    [-30, 6.23, 5],
    [40, 6.9, 5.8],
    [-16, 10.92, 5],
  ]
  for (const [sx, sy, sz] of starts) {
    const w = new Walker()
    w.put(sx, sy, sz, 0)
    let a = roll() * 6.28,
      far = 0
    for (let i = 0; i < 60 * 45; i++) {
      if (roll() < 0.025) a += (roll() - 0.5) * 4
      if (roll() < 0.006) w.jump()
      if (roll() < 0.003) w.crouched ? w.stand() : w.grounded && (w.crouched = true)
      w.step(Math.sin(a), Math.cos(a), roll() < 0.6, 0, 1 / 60)
      if (w.overboard && w.y < 0.4) break
      assert.ok(Number.isFinite(w.x + w.y + w.z))
      assert.ok(w.y > -0.75, `sank at ${w.x}, ${w.y}, ${w.z}`)
      if (w.y < deckAt(w.x) - 0.5 && !w.overboard && !(w.z > 0 && w.x > 14 && w.x < 18))
        assert.ok(inboard(w.x, w.y + 0.5, w.z) > 0, `through the shell at ${w.x}, ${w.y}, ${w.z}`)
      far = Math.max(far, Math.hypot(w.x - sx, w.z - sz))
    }
    assert.ok(far > 1.2, `wedged at ${sx}, ${sy}, ${sz}`)
  }
})

test('Aboard, X on a gamepad jumps, as its hint says', () => {
  const v = outing()
  const { g, ship, w } = v
  const game = { sim: g, hud: { map: false }, keys: new PlayerKeys() }
  const driver = new Controller(),
    pad = new Buttons()
  const hold = (button, n) => {
    const buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: i === button, value: Number(i === button) }))
    for (let i = 0; i < n; i++) {
      pad.read({ axes: [0, 0, 0, 0], buttons, mapping: 'standard', connected: true, index: 0 }, g.time * 1000)
      driver.play(game, pad, 1 / 60)
      tick(g, 1, game.keys)
    }
  }
  float(v, -50, 10.1)
  press(v, 'KeyE')
  climb(v, true, 'aft')
  walk(v, -50, 5)
  hold(-1, 5)
  const deck = w.y
  hold(X, 12)
  assert.ok(ship.aboard && w.y > deck + 0.2, `${w.y - deck} m off the deck`)
})

test('Racing past the wreck never offers a ladder', () => {
  const v = outing()
  const { water, ship } = v
  water.trial = 'seaTime'
  float(v, -50, 10.1)
  assert.equal(ship.approach, undefined)
  assert.equal(ship.board(), false)
  for (const l of ladders) assert.ok(l.y1 > l.y0)
})
