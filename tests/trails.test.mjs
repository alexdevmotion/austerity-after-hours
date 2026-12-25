import { test } from 'node:test'
import assert from 'node:assert/strict'
import { roadVersion } from '../src/storage.ts'
import { passLimit } from '../src/carpati.ts'
import { mapSpan, mapUnit, mapWaypoint, navigation } from '../src/trails.ts'
import { shoreDepth, trackDistance, perimeterLimit } from '../src/fringe.ts'
import { waterDepth } from '../src/water.ts'
import { pathLength, pos, street, route, distance } from '../src/world.ts'
import { Archive } from '../src/plan/archive.ts'
const click = (x, z) => mapWaypoint(mapUnit(x), mapUnit(z))
const radius = (p) => Math.max(Math.abs(p.x), Math.abs(p.z))

test('Map clicks and GPS use the expanded frame, and the original city grid stays connected', () => {
  assert.equal(mapSpan, passLimit + perimeterLimit)
  assert.equal(mapUnit(-passLimit), 0)
  assert.equal(mapUnit(perimeterLimit), 1)
  for (const p of [pos(-350, -192), pos(63, 97), pos(300, -343), pos(-20, 63), pos(0, 0)]) {
    assert.ok(distance(click(p.x, p.z), street(p)) < 0.001)
    assert.deepEqual(navigation(p, pos(-200, 200), 0.73), route(p, pos(-200, 200), 0.73))
  }
  assert.deepEqual(street(pos(485, -423)), pos(400, -400))
})

test('Outlying GPS pins land on dry tracks and every approach stays above water', () => {
  for (const s of [-1, 1])
    for (const vertical of [true, false]) {
      for (let i = -500; i <= 500; i += 8) {
        const pin = vertical ? click(i, 515 * s) : click(s * 515, i)
        assert.ok(radius(pin) >= 408)
        assert.ok(shoreDepth(pin.x, pin.z) < -4.9 && trackDistance(pin.x, pin.z) < 2.2)
        const home = pos(-300, 200)
        for (const path of [navigation(home, pin, 0), navigation(pin, home, Math.PI)]) {
          assert.ok(distance(path.at(-1), home) === 0 || distance(path.at(-1), pin) === 0)
          for (let j = 1; j < path.length; j++) {
            const a = path[j - 1],
              b = path[j]
            if (radius(a) <= 400 && radius(b) <= 400) continue
            assert.ok(distance(a, b) <= 8.01)
            assert.ok(waterDepth((a.x + b.x) * 0.5, (a.z + b.z) * 0.5) < 0)
            assert.ok(waterDepth(b.x, b.z) < 0)
            assert.ok(!(b.z < -424 && Math.abs(b.x) < 92), 'route crosses the Palace')
          }
        }
      }
    }
})

test('Nearby trailheads with different street exits stay on the bank, both sides of the river use the bridges', () => {
  for (const [a, b] of [
    [pos(-436, -452), pos(-430, -458)],
    [pos(450, -436), pos(454, -430)],
  ]) {
    const path = navigation(a, b, 0)
    assert.ok(pathLength(path) < 18 && path.every((p) => radius(p) > 421))
    assert.deepEqual(path[0], a)
    assert.deepEqual(path.at(-1), b)
  }
  for (const side of [-1, 1]) {
    const path = navigation(click(side * 456, 302), click(side * 456, 390), 0)
    assert.ok(path.some((p) => p.x === side * 400))
    assert.ok(path.every((p) => waterDepth(p.x, p.z) < 0))
  }
})

test('Rally recordings can take a shortcut outside the old grid and still reject off-map data', () => {
  const data = {
    done: ['rally'],
    road: roadVersion,
    best: { rally: 1 },
    ghost: { style: 7, splits: [0.2, 0.4, 0.6, 0.8, 1], samples: Array(10).fill([44500, 200, 0]).flat() },
  }
  assert.deepEqual(new Archive(JSON.stringify(data)).ghost, data.ghost)
  data.ghost.samples[0] = perimeterLimit * 100 + 1
  assert.equal(new Archive(JSON.stringify(data)).ghost, undefined)
})
