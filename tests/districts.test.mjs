import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Physics } from '../src/physics.ts'
import { Simulation } from '../src/simulation.ts'
import { Directions, footpath } from '../src/life/footpath.ts'
import { linePlace, stations } from '../src/life/places.ts'
import { distance } from '../src/world.ts'

test('Batched blocks keep the same rotated footprints, floors and sightlines as independent walls', () => {
  const x = -630,
    z = 239
  const boxes = Array.from({ length: 63 }, (_, i) => ({
    x: x + (i % 9) * 2.45,
    z: z + Math.floor(i / 9) * 3.2,
    yaw: (i * 3.21) % (2 * Math.PI),
    w: 0.4 + (i % 5) * 0.27,
    d: 0.74 + ((i + 1) % 4) * 0.4,
    floor: i % 8 === 1 ? 1 : i % 3 ? 0 : -1,
    height: 0.6 + (i % 6) * 0.8,
    lift: i % 9 === 2 ? 3.2 : 0,
    kind: i % 2 ? 'metal' : 'concrete',
  }))
  const cells = new Physics(boxes),
    single = new Physics()
  for (const box of boxes) single.wall(box)
  assert.ok(cells.world.getBodyCount() <= 4)
  assert.equal(single.world.getBodyCount(), boxes.length)
  for (let i = 0; i < 1000; i++) {
    const p = { x: x - 1 + ((i * Math.SQRT2 * 11) % 23), z: z - 1 + (((i + 1) * Math.PI) % 22) }
    const round = i % 2 === 0,
      floor = i % 5 === 1 ? 1 : 0
    const args = [p, round ? 0.72 : 1.68, round ? 0.72 : 4.25, i * 0.38, round, floor]
    assert.equal(cells.clear(...args), single.clear(...args))
    const segment = [{ ...p, y: 1.55 }, { x: p.x + 4, z: p.z - 7, y: 1.9 }, floor, () => false, 0.045]
    const a = cells.trace(...segment),
      b = single.trace(...segment)
    assert.equal(a.actor?.material, b.actor?.material)
    assert.equal(a.t, b.t)
  }
})

test('Shearing and restoring fixtures never carries a neighbouring post or a second floor with it', () => {
  const fixture = (x, id) => ({ x, z: 981, w: 0.38, d: 0.38, height: 4, kind: 'tree', prop: { id, kind: 'tree' } })
  const p = new Physics([fixture(5, 'a'), fixture(11, 'b'), fixture(11.62, 'b'), { ...fixture(5, 'c'), floor: 1 }])
  const peek = (x, floor = 0) => p.trace({ x, z: 983, y: 1.5 }, { x, z: 979, y: 1.5 }, floor, () => false).actor
  const a = peek(5),
    b = peek(11),
    extra = peek(11.62),
    c = peek(5, 1)
  assert.ok(a && b && extra && c)
  assert.equal(a.body, b.body)
  assert.notEqual(a.fixture, b.fixture)
  const keep = b.fixture
  const count = () => {
    let n = 0
    p.each(0, 970, 20, 990, () => {
      n++
      return true
    })
    return n
  }
  for (let repeat = 0; repeat < 6; repeat++) {
    p.scenery.strike(a, repeat, 1, 0, 500)
    assert.equal(peek(5), null)
    assert.equal(peek(11), b)
    assert.equal(b.fixture, keep)
    assert.equal(peek(5, 1), c)
    assert.equal(count(), 3)
    p.scenery.restore('a')
    assert.equal(peek(5), a)
    assert.equal(count(), 4)
  }
  p.scenery.strike(b, 7, 0, 1, 500)
  assert.equal(peek(11), null)
  assert.equal(peek(11.62), null)
  assert.equal(count(), 2)
  p.scenery.reset()
  assert.equal(peek(11), b)
  assert.equal(peek(11.62), extra)
  assert.equal(count(), 4)
  const gate = p.wall({ x: 8, z: 981, w: 0.45, d: 1.5 })
  assert.equal(peek(8), gate)
  gate.active = false
  assert.equal(peek(8), null)
  gate.place({ x: 7, z: 981, yaw: 0.5 })
  gate.active = true
  assert.equal(peek(7), gate)
  assert.equal(peek(5), a)
})

const shop = [
  { x: 0, z: -5, w: 10, d: 0.3 },
  { x: -4.85, z: 0, w: 0.3, d: 10 },
  { x: 4.85, z: 0, w: 0.3, d: 10 },
  { x: -1.6, z: 5, w: 6.8, d: 0.3 },
  { x: 4.4, z: 5, w: 1.2, d: 0.3 },
  { x: 0, z: 0.6, w: 6.2, d: 0.35, yaw: 0.27 },
  { x: 0, z: -1, w: 9, d: 3, floor: 1 },
  { x: 2.8, z: 5, w: 2, d: 1, lift: 2.8 },
]
const start = { x: -2, z: 9 },
  end = { x: -1, z: -2.7 }

test('The local map walks through a usable doorway and round a slanted counter without clipping', () => {
  const p = new Physics(shop)
  const path = footpath(p, start, end)
  assert.ok(path?.length >= 4)
  assert.equal(path[0], start)
  assert.equal(path.at(-1), end)
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i]
    const sight = p.trace({ ...a, y: 0.48 }, { ...b, y: 0.48 }, 0, () => false, 0.36)
    assert.ok(!sight.actor)
  }
  assert.equal(footpath(new Physics([...shop, { x: 2.8, z: 5, w: 1.7, d: 0.3 }]), start, end), undefined)
  assert.equal(footpath(p, { x: 3, z: 84 }, end), undefined)
  assert.deepEqual(footpath(p, start, { x: 4, z: 8 }), [start, { x: 4, z: 8 }])
})

test('A changing errand and a shorter way into a shop invalidate a cached walking route', () => {
  const p = new Physics(shop)
  const d = new Directions()
  const path = d.route(p, start, end, 20)
  assert.equal(d.route(p, start, end, 20.2), path)
  const outside = { x: -3, z: 7 }
  assert.deepEqual(d.route(p, start, outside, 20.3), [start, outside])
  const inside = { x: -1, z: -1 }
  assert.deepEqual(d.route(p, inside, end, 20.4), [inside, end])
  assert.equal(d.route(p, inside, { x: 500, z: 3 }, 20.4), undefined)
  assert.notEqual(d.route(p, start, end, 1), path)
})

test('Leaving bottles creates a moving destination until the player re-enters the queue or changes route', () => {
  const g = new Simulation(
    [],
    () => {},
    () => {},
    true
  )
  g.driveFromGarage(1, 'Sunset', 'line')
  const l = g.life
  const wait = (n) => {
    for (let i = 0; i < n; i++) g.step(new Set(), 1 / 60)
  }
  wait(1)
  g.interact()
  wait(15)
  g.interact()
  assert.equal(l.holding.id, 'ration')
  const old = g.pin
  assert.deepEqual(old, linePlace('ration', 8))
  wait(300)
  assert.ok(distance(old, g.pin) > 1)
  assert.deepEqual(l.walkRoute(g.pin).at(-1), l.holding.goal)
  l.trackStation('basket')
  assert.equal(g.pin, stations.basket)
  g.waypoint = null
  assert.deepEqual(g.pin, l.holding.goal)
  g.hero.place(g.pin)
  g.interact()
  assert.equal(l.queue.id, 'ration')
  assert.equal(l.bagPin, null)
})
