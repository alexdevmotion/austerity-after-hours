import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { Physics } from '../src/physics.ts'
import { countersOnMap, stations, routes, mapStops } from '../src/life/places.ts'
import { destinations, timetable } from '../src/life/transit.ts'
import { focusSheet, frameMap, nextSheet, mapPoint, panMap, paperCursor } from '../src/cartography.ts'
import { sheetAt, sheets, inserts } from '../src/life/atlas.ts'
import { navigation, stageRoute, mapSpan, mapUnit, mapWaypoint } from '../src/trails.ts'
import { distance, pathLength } from '../src/world.ts'
import { waterDepth } from '../src/water.ts'
import { footpath, Directions } from '../src/life/footpath.ts'
import { validPose } from '../src/checkpoint.ts'
import { passAt, passRoad, passLength, nearestPass, terraces } from '../src/carpati/terrain.ts'
import { mountainStops } from '../src/carpati/places.ts'
import { courses } from '../src/carpati/rally.ts'
const noop = () => {}

test('The folded tourist map has a unique target for every bus stop and every activity symbol', () => {
  const keys = mapStops.map((s) => s.key)
  for (const bus of destinations) assert.ok(keys.includes(bus.key), bus.key)
  assert.equal(new Set(keys).size, keys.length)
  const g = new Simulation([], noop, noop, true)
  const l = g.life
  g.driveFromGarage(routes.line.style, 'Sunset', 'line')
  assert.equal(l.pin('desk-__proto__'), false)
  for (const s of countersOnMap) {
    assert(l.pin(s.key), s.key)
    assert.equal(g.waypoint, s.id === 'fruit' ? l.lineEnd : stations[s.id])
    assert.ok(l.connection, s.key)
  }
  g.interact()
  assert.equal(l.queue.id, 'ration')
  assert.equal(l.pin('desk-hiker'), false)
})
test('E at the bus timetable preserves the last leg of a mountain, shop or beach journey', () => {
  const g = new Simulation([], noop, noop, true)
  const l = g.life
  g.driveFromGarage(routes.line.style, 'Sunset', 'line')
  const car = { ...g.state.car }
  const addresses = [
    ['desk-cableHigh', 'pass', 'Telecabină · Lac'],
    ['desk-rescue', 'pass', 'Salvamont'],
    ['desk-hiker', 'pass', 'Poteca'],
    ['desk-seaClub', 'sea', 'Salvamar'],
    ['desk-board', 'sea', 'Grădina de șah'],
    ['desk-clothes', 'see-unirea', 'Confecții'],
    ['desk-hire', 'promenade', 'Închirieri'],
  ]
  for (const [key, expected, label] of addresses) {
    assert(l.pin(key))
    const id = key.slice(5)
    assert.equal(l.connection.key, expected, id)
    assert.ok(timetable(g).info.includes(label), key)
    const stop = l.connection
    assert(l.travel(stop.key))
    l.key('Space')
    assert.equal(g.waypoint, stations[id], id)
    assert(!l.moving)
    assert(distance(g.hero, stop.landing) < 1.9)
    assert(distance(car, g.state.car) < 0.1)
  }
  assert.equal(g.pocket.lei, 75 - addresses.length)
})
test('Key Z and the profile inset select the same sheets without changing another atlas or the player cursor', () => {
  const a = {},
    b = {}
  const base = mapPoint(a, 0.5, 0.5)
  for (const [i, s] of sheets.entries()) {
    const q = inserts[i]
    assert.equal(sheetAt(q.x / 1440, q.y / 1440), i)
    const p = mapWaypoint(mapUnit(s.x), mapUnit(s.z))
    nextSheet(a)
    assert.deepEqual(mapPoint(a, 0.5, 0.5), p)
    assert.deepEqual(mapPoint(b, 0.5, 0.5), base)
    assert.equal(panMap(a, 0, 0), true)
    focusSheet(b, i)
    assert.deepEqual(mapPoint(b, 0.5, 0.5), p)
    assert.deepEqual(paperCursor(b, 0.2, 0.1, true), { u: 0.7, v: 0.6 })
    assert.deepEqual(mapPoint(b, 0.5, 0.5), base)
  }
  nextSheet(a)
  assert.equal(panMap(a, 0.3, 0.2), false)
  assert.deepEqual(mapPoint(a, 0.5, 0.5), base)
  assert.equal(sheetAt(0.77, 0.15), 1)
  assert.equal(sheetAt(0.4, 0.4), -1)
})
test('Clerks on the plateau attach to their own forecourt. The cable route never asks a driver to stop on the switchback below', () => {
  for (const [id, site] of Object.entries({
    chalet: 'summit',
    cableHigh: 'summit',
    rescue: 'falls',
    cableLow: 'falls',
    workshop: 'village',
    hydro: 'dam',
    control: 'gate',
  })) {
    const dest = mountainStops[id]
    const projected = mapWaypoint(mapUnit(dest.x), mapUnit(dest.z))
    assert.ok(Math.abs(nearestPass(projected.x, projected.z).s - terraces[site].s) < 47, id)
    const path = navigation(mountainStops.control, dest, 0)
    assert.equal(path[0], mountainStops.control)
    assert.equal(path.at(-1), dest)
    assert.ok(pathLength(path) < 5800)
    if (site === 'summit') assert.ok(pathLength(path) < 4850)
  }
})
test('Every measured stage section is traversable in both directions. The radar and full map end on the same road', () => {
  for (const course of courses.slice(0, 3)) {
    for (const dir of [-1, 1]) {
      const from = passAt(dir === 1 ? course.start : course.end)
      const to = passAt(dir === 1 ? course.end : course.start)
      const path = navigation(from, to, from.yaw)
      assert.ok(Math.abs(pathLength(path) - Math.abs(to.s - from.s)) < 9)
      for (let j = 1; j < path.length; j++) {
        assert.ok(distance(path[j - 1], path[j]) <= 6.1)
        assert.ok(waterDepth(path[j].x, path[j].z) < 0)
      }
    }
  }
  const go = courses[3]
  for (let s = go.start; s < go.end; s += 83) {
    const from = passAt(s, 3)
    const local = stageRoute(from, s, go.end, false)
    const full = stageRoute(from, s, go.end, true)
    assert.deepEqual(local.at(-1), passAt(Math.min(s + 185, go.end)))
    assert.deepEqual(full.at(-1), passAt(go.end))
    assert.equal(full[0], from)
    assert.ok(local.length < 55)
    assert.ok(distance(local[0], local[1]) < 6)
  }
})
test('The world checkpoint accepts the surveyed pass but does not expand unrelated edges', () => {
  assert.ok(passLength > 10000)
  for (const p of passRoad) assert.ok(validPose(p))
  for (const [x, z] of [
    [-2345, 36],
    [1297, -1500],
    [-2500, -354],
    [-2600, -1500],
    [-2300, -2561],
    [-1790, NaN],
  ])
    assert(!validPose({ x, z, yaw: 0 }))
})
test('Walking guidance avoids a parked car right after exiting from the driver side and can still target that car', () => {
  const space = new Physics([])
  const location = passAt(terraces.dam.s, 4)
  const car = space.actor('car', location)
  const driver = passAt(terraces.dam.s, 2.52)
  const door = stations.hydro
  const path = footpath(space, driver, door)
  assert(path.length > 2)
  const guide = new Directions()
  assert.deepEqual(guide.route(space, driver, door, 0.1), path)
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i]
    assert(!space.trace({ ...a, y: 0.48 }, { ...b, y: 0.48 }, 0, (thing) => thing !== car, 0.32).actor)
  }
  assert.deepEqual(guide.route(space, door, car, 0.2), [door, car])
  car.active = false
  assert.deepEqual(footpath(space, driver, door), [driver, door])
})

test('The map opens on the player with the destination in the frame, and never beyond the sheet', () => {
  for (const [player, goal] of [
    [{ x: -294, z: 224 }, null],
    [
      { x: -294, z: 224 },
      { x: -260, z: -117 },
    ],
    [
      { x: 380, z: 380 },
      { x: -380, z: -380 },
    ],
    // The forum in Costinești and the chalet at Bâlea: the two farthest corners.
    [
      { x: -294, z: 224 },
      { x: 1018, z: 1052 },
    ],
    [
      { x: 1018, z: 1052 },
      { x: -1696, z: -1869 },
    ],
  ]) {
    const seen = frameMap({}, player, goal)
    for (const p of [player, goal])
      if (p)
        assert.ok(
          Math.max(Math.abs(p.x - seen.x), Math.abs(p.z - seen.z)) < seen.span / 2,
          JSON.stringify([p, seen])
        )
    if (!goal) assert.ok(seen.span < 900, 'only the central city, not the mountains')
  }
  assert.equal(frameMap({}).span, mapSpan, 'the bus network shows the whole sheet')
})
