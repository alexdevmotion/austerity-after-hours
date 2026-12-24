import { test } from 'node:test'
import assert from 'node:assert/strict'
import { passLane } from '../src/carpati/motoring/course.ts'
import { nearestPass } from '../src/carpati/terrain.ts'
import {
  Aro240,
  Capri,
  civilians,
  Deux,
  Fiat125,
  Gaz21,
  Kadett,
  Lada1200,
  Lada2107,
  Man,
  Niva,
  ParadeVolga,
  Renault4,
  Sl280,
  Spider,
  Tramp,
  Uaz,
  vehicles,
} from '../src/fleet.ts'
import { borgoLine } from '../src/borgo/terrain.ts'
import { coast } from '../src/litoral.ts'
import { orbitalRoad } from '../src/outer.ts'
import { landmarks } from '../src/outer-capital.ts'
import { Physics } from '../src/physics.ts'
import { BERTHS, placeOf } from '../src/streets/roster.ts'
import { Traffic } from '../src/streets/traffic.ts'
import { offCamera } from '../src/streets/visibility.ts'
import { distance } from '../src/world.ts'

const dt = 1 / 60
const noop = () => {}
const west = [Renault4, Deux, Spider, Sl280, Kadett, Capri]
const shuttle = {
  city: [
    { x: -289.7, z: 234, yaw: 0 },
    { x: 202, z: -98, yaw: 0 },
  ],
  ring: [orbitalRoad(600, 9.3), orbitalRoad(1100, 9.3)],
  capital: [landmarks.arch, landmarks.press],
  coast: [coast.arrival, { ...coast.arrival, x: coast.arrival.x + 1, z: coast.arrival.z }],
  pass: [passLane(720, 1), passLane(1700, 1)],
  borgo: [borgoLine.at(500, 2), borgoLine.at(1300, 2)],
}

/** Everyone met while jumping between two spots, like a morning of errands. */
function census(place, outing, rounds = 12) {
  const space = new Physics(),
    traffic = new Traffic(space),
    hero = space.actor('hero')
  const met = new Map()
  let most = 0
  const visit = (where) => {
    hero.reset(where)
    traffic.update(dt, 0, hero, 0, false, noop, undefined, false, where.yaw ?? 0, undefined, outing)
  }
  for (let i = 0; i < rounds; i++) {
    // Somewhere out of range of both, so that every place is filled again.
    visit(shuttle[place === 'city' ? 'capital' : 'city'][0])
    visit(shuttle[place][i % 2])
    assert.equal(placeOf(hero), place)
    const cars = traffic.cars.map((c) => c.actor).filter((a) => a.active)
    most = Math.max(most, cars.length)
    for (const a of cars) met.set(a.style, (met.get(a.style) ?? 0) + 1)
  }
  const share = (...styles) =>
    styles.reduce((n, style) => n + (met.get(style) ?? 0), 0) / [...met.values()].reduce((a, b) => a + b)
  return { met, most, share }
}

test('Seventeen new models share the places of the original thirty, so no street carries more cars than before', () => {
  const before = {
    city: [21, 18],
    ring: [28, 18],
    capital: [28, 18],
    coast: [29, 19],
    pass: [6, 6],
    borgo: [6, 6],
  }
  const seen = new Set()
  for (const place of Object.keys(shuttle))
    for (const outing of [false, true]) {
      const { most, met } = census(place, outing)
      assert.ok(most <= before[place][+outing], place + ' / ' + most)
      for (const style of met.keys()) seen.add(style)
    }
  for (const style of civilians)
    if (style && style !== 30) assert.ok(seen.has(style), vehicles[style].name + ' never leaves the garage')
})

test('In ’89 Ladas, Polish Fiats and Volgas are everyday cars, while western ones keep to the sea', () => {
  const town = census('city', true),
    sea = census('coast', true)
  for (const style of [3, 4, 5, 7, 13]) assert.ok(!town.met.has(style) && !sea.met.has(style))
  assert.ok(town.share(Lada1200, Lada2107, Fiat125, Gaz21) > 0.1)
  assert.ok(town.share(...west) < 0.04)
  assert.ok(sea.share(...west, Tramp) > 0.08)
  assert.ok(sea.share(...west) > town.share(...west) * 2)
})

test('Forest cars climb the passes, the MAN works the ring road and the open Volga stays in the capital', () => {
  const hills = census('pass', false, 30),
    forest = census('borgo', false, 30),
    ring = census('ring', false),
    town = census('city', false),
    capital = census('capital', false)
  const rough = [15, 24, Niva, Uaz, Aro240]
  assert.ok(Math.min(hills.share(...rough), forest.share(...rough)) > ring.share(...rough) * 1.5)
  assert.ok(ring.met.has(Man) && hills.share(9, 10, Man) > 0)
  // The Bârgău road has no room for two lorries.
  for (const style of [9, 10, Man]) assert.ok(!forest.met.has(style))
  for (const where of [hills, forest, ring, town]) assert.ok(!where.met.has(ParadeVolga))
  assert.ok(capital.met.has(ParadeVolga))
})

test('A place changes its car only out of sight, and two runs meet the same cars in the same order', () => {
  function drive() {
    const space = new Physics(),
      traffic = new Traffic(space),
      hero = space.actor('hero', orbitalRoad(0, 9.3))
    const log = []
    let last = []
    for (let i = 0; i < 60 * 60; i++) {
      hero.place(orbitalRoad(i * 0.3, 9.3))
      const yaw = hero.yaw
      traffic.update(dt, i * dt, hero, 0, false, noop, undefined, false, yaw)
      space.step(dt)
      const now = traffic.cars.map((c) => c.actor).filter((a) => a.active)
      assert.ok(now.length <= BERTHS)
      if (i > 3) {
        for (const a of now)
          if (!last.includes(a)) {
            assert.ok(distance(a, hero) > 105 || offCamera({ ...hero, yaw }, a, true), vehicles[a.style].name)
            log.push(a.style)
          }
        for (const a of last) if (!now.includes(a)) assert.ok(distance(a, hero) > 150, vehicles[a.style].name)
      }
      last = now
    }
    return log
  }
  const first = drive()
  assert.ok(first.filter((style) => style >= Lada1200).length > 5)
  assert.deepEqual(drive(), first)
})

test('A visitor taken by the player leaves its place empty until it is abandoned', () => {
  const space = new Physics(),
    traffic = new Traffic(space),
    hero = space.actor('hero')
  const at = (where) => {
    hero.reset(where)
    traffic.update(dt, 0, hero, 0, false, noop)
  }
  let berth = -1
  for (let i = 0; i < 12 && berth < 0; i++) {
    at(shuttle.city[0])
    at(shuttle.ring[i % 2])
    berth = traffic.roster.street.findIndex(({ actor: a }) => a.active && a.style >= Lada1200)
  }
  const car = traffic.roster.street[berth].actor
  car.reserved = true
  hero.place({ x: car.x + 3, z: car.z, yaw: 0 })
  for (let i = 0; i < 60; i++) {
    traffic.update(dt, i * dt, hero, 0, false, noop)
    assert.equal(traffic.roster.street[berth].actor, car)
    assert.ok(car.active && car.reserved)
  }
  at(shuttle.city[1])
  assert.ok(!car.reserved)
  at(shuttle.ring[0])
  assert.ok(traffic.cars.filter((c) => c.actor.active).length <= 28)
})

test('A lorry on the Transfăgărășan keeps to its own lane past every other vehicle', () => {
  const space = new Physics(),
    traffic = new Traffic(space),
    hero = space.actor('hero')
  let met = 0
  for (const s of [900, 1500, 3100, 5000, 6400, 7900]) {
    const spot = passLane(s, 1)
    hero.reset({ ...spot, x: spot.x + Math.cos(spot.yaw) * 3.4, z: spot.z - Math.sin(spot.yaw) * 3.4 })
    for (let i = 0; i < 900; i++) {
      traffic.update(dt, i * dt, hero, 0, false, noop, undefined, false, spot.yaw)
      assert.equal(space.step(dt).length, 0)
      for (const { actor: a } of traffic.cars) {
        if (!a.active || !vehicles[a.style].heavy) continue
        met++
        assert.ok(Math.abs(Math.abs(nearestPass(a.x, a.z).right) - 2.4) < 0.42)
      }
    }
  }
  assert.ok(met > 300)
})
