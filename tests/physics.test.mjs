import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Physics } from '../src/physics.ts'
import { scatterCargo } from '../src/obstacles.ts'
import { Powertrain, Transfer } from '../src/motor.ts'
import { distance } from '../src/world.ts'
import { deepest } from '../src/dynamics/crash.ts'
const pose = (x, z, yaw = 0) => ({ x, z, yaw })
const dt = 1 / 60

test('Both items in every pair of cones and drums start outside the kerb lane on either side of the road', () => {
  const cargo = scatterCargo(new Physics()).filter((a) => a.round)
  assert.ok(cargo.length > 80)
  for (const a of cargo) {
    const gap = (n) => Math.abs(n - 100 * Math.round(n / 100))
    const edge = Math.min(gap(a.x), gap(a.z)) - a.w * 0.5
    assert.ok(edge >= 7, `${a.kind} at ${a.x},${a.z} extends into traffic`)
  }
})

test('People cannot cross even under sustained opposing pressure', () => {
  const p = new Physics(),
    a = p.actor('hero', pose(0, 2)),
    b = p.actor('walker', pose(0, -2))
  for (let i = 0; i < 200; i++) {
    a.walk(0, 7.4, dt)
    b.walk(Math.PI, 3.8, dt)
    p.step(dt)
    assert.ok(a.z - b.z > 0.7)
  }
  assert.ok(distance(a, b) < 0.74)
})
test('Continuous contacts stop a speeding car at a thin pole and report one hard hit', () => {
  const p = new Physics([{ x: 0, z: 0, w: 0.08, d: 0.08, kind: 'metal' }])
  const a = p.actor('dacia', pose(0, 6))
  a.body.setLinearVelocity({ x: 0, y: -35 })
  const collisions = []
  for (let i = 0; i < 24; i++) {
    collisions.push(...p.step(dt))
    // The nose folds around the pole, but the pole never reaches the cabin.
    assert.ok(a.z > 0.04 + a.d / 2 - deepest('front', a.w, a.d))
  }
  assert.equal(collisions.length, 1)
  assert.ok(collisions[0].speed >= 34)
  assert.ok(a.longitudinal < 0)
})
test('A side impact spins and translates traffic. Two panels report different damage.', () => {
  const p = new Physics(),
    d = p.actor('dacia', pose(-1.3, 6)),
    c = p.actor('car', pose(0, 0, Math.PI / 2))
  d.body.setLinearVelocity({ x: 0, y: -20 })
  const impacts = Array.from({ length: 18 }, () => p.step(dt)).flat()
  assert.ok(impacts.length)
  assert.ok(c.z < -0.5)
  assert.ok(Math.abs(c.body.getAngularVelocity()) > 0.4)
  assert.equal(d.dent({ x: d.x - Math.sin(d.yaw) * 2, z: d.z - Math.cos(d.yaw) * 2 }, 0.5), 'front')
  assert.equal(c.dent({ x: c.x - Math.cos(c.yaw), z: c.z + Math.sin(c.yaw) }, 0.3), 'left')
})
test('Driving into a pedestrian or loose object transfers momentum without tunnelling', () => {
  for (const kind of ['hero', 'walker', 'inspector', 'crate', 'drum']) {
    const p = new Physics(),
      car = p.actor('van', pose(0, 4)),
      obj = p.actor(kind, pose(0, 0))
    car.body.setLinearVelocity({ x: 0, y: -29 })
    for (let i = 0; i < 12; i++) {
      p.step(dt)
      assert.ok(car.z > obj.z + 2.49)
    }
    assert.ok(obj.z < -1.5)
  }
})
test('Door selection sees parked cars, walls, other pedestrians and an alternative route', () => {
  const p = new Physics(),
    h = p.actor('hero', pose(-1.55, 0)),
    c = p.actor('dacia')
  assert.equal(Transfer.plan(p, h, c, true).side, -1)
  const wall = p.wall({ x: -1.45, z: -0.8, w: 0.3, d: 0.35 })
  assert.equal(Transfer.plan(p, h, c, true).side, 1)
  assert.equal(Transfer.plan(p, h, c, false).side, 1)
  const walker = p.actor('walker', pose(1.42, 0))
  assert.equal(Transfer.plan(p, h, c, false), undefined)
  walker.active = false
  wall.active = false
  assert.equal(Transfer.plan(p, h, c, false).side, -1)
  p.actor('car', pose(-2.51, 0))
  assert.equal(Transfer.plan(p, h, c, false).side, 1)
})
test('Arrow cluster and WASD produce identical power, steering, braking and reverse', () => {
  const drive = (codes) => {
    const p = new Physics(),
      car = p.actor('dacia'),
      engine = new Powertrain()
    for (const input of codes) {
      for (let i = 0; i < 60; i++) {
        engine.step(car, new Set(input), dt, false)
        p.step(dt)
      }
    }
    return [car.x, car.z, car.yaw, car.longitudinal]
  }
  const route = drive([['ArrowUp'], ['ArrowUp', 'ArrowLeft'], ['ArrowDown'], ['ArrowDown']])
  assert.deepEqual(route, drive([['KeyW'], ['KeyW', 'KeyA'], ['KeyS'], ['KeyS']]))
  assert.ok(route[0] < -1 && route[2] > 0 && route[3] < -1)
})
test('High traces clear crates, land on cover, stop at rotated walls and respect floor', () => {
  const space = new Physics([
    { x: 0, z: -5, w: 8, d: 0.1, yaw: 0.44 },
    { x: 0, z: -1, w: 2, d: 0.3, height: 0.8 },
  ])
  const trace = (y, end, floor = 0) => space.trace({ x: 0, y, z: 1 }, { x: 0, y: end, z: -10 }, floor, () => false)
  assert.ok(trace(0.7, 0.7).z > -1)
  assert.ok(trace(1.5, 1.5).z < -4.8)
  assert.equal(trace(1.5, 1.5, 1).actor, null)
  assert.ok(Math.abs(trace(0.98, 0).y - 0.8) < 0.001)
})
