import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { Physics } from '../src/physics.ts'
import { houseWalls } from '../src/obstacles.ts'
import { windows } from '../src/paperwork.ts'
import { queueSolids } from '../src/city/queue-life.ts'
import { distance } from '../src/world.ts'

const idle = new Set()
test('Orbiting next to AFI retracts the camera in front of the projecting eviction sign', () => {
  const space = new Physics(houseWalls)
  const hit = space.trace(
    { x: -287.3, z: 229.43, y: 2.02 },
    { x: -282.01, z: 231.16, y: 2.92 },
    0,
    () => false,
    0.17
  )
  assert.equal(hit.actor?.material, 'glass')
  assert.ok(hit.x < -284.54)
  assert.ok(space.fitsPerson({ x: -284.9, z: 229.43 }, 0))
})
function run(g, n, keys = idle) {
  for (let i = 0; i < n; i++) g.step(keys, 1 / 60)
}
function world(raw, traffic = false) {
  const cues = [],
    saves = []
  const g = new Simulation(
    queueSolids,
    (e) => cues.push(e),
    (s) => saves.push(JSON.stringify(s)),
    traffic
  )
  g.load(raw || null)
  return { g, cues, saves }
}
const place = (actor, p, yaw = 0) => actor.place({ ...p, yaw })
function visit(g, index) {
  place(g.hero, windows[index], index ? Math.PI / 2 : -Math.PI / 2)
  run(g, 3)
  assert.equal(g.window, index)
  assert.ok(g.prompt().startsWith('E|'))
  g.interact()
  run(g, 90)
  assert.ok(g.queues[index].view.closed > 0.99)
}
test('A090 survives reloads. A file from APROZAR gets an approval and a working repair perk', () => {
  let { g, saves } = world()
  visit(g, 1)
  assert.equal(g.state.file, 0)
  assert.equal(g.receipt.paper.id, 'BANANE')
  visit(g, 0)
  assert.equal(g.state.file, 1)
  assert.equal(g.receipt.paper.id, 'A 090')
  assert.equal(saves.length, 1)
  ;({ g, saves } = world(saves.at(-1)))
  assert.equal(g.state.file, 1)
  g.trackFile = true
  assert.deepEqual(g.pin, windows[1])
  visit(g, 0)
  assert.equal(g.state.file, 1)
  visit(g, 1)
  assert.equal(g.state.file, 2)
  assert.deepEqual(g.pin, windows[0])
  visit(g, 0)
  assert.equal(g.receipt.paper.stamp, 'APROBAT')
  assert.equal(g.trackFile, false)
  assert.equal(g.state.file, 3)
  assert.equal(g.state.stage, 'brief')
  assert.equal(saves.length, 2)
  const approved = saves.at(-1)
  for (const [file, expected] of [
    [3, 3],
    [2, 2],
    [null, 0],
    [4, 0],
    ['3', 0],
    [undefined, 0],
  ]) {
    const { g } = world(JSON.stringify({ ...JSON.parse(approved), file }))
    assert.equal(g.state.file, expected)
    place(g.hero, { x: g.car.x + 1.6, z: g.car.z })
    g.damageVehicle(g.car, { x: g.car.x + 1, z: g.car.z }, 0.4)
    run(g, 80, new Set(['KeyT']))
    assert.equal(g.car.hp === 100, expected === 3)
    assert.equal(g.state.stage, 'brief')
  }
})
test('Approaching two counters creates seven solid, independently moving people and no phantom line on the other side', () => {
  const { g } = world()
  const sizes = [3, 4]
  for (const index of [0, 1]) {
    visit(g, index)
    const active = g.queues[index].view.visitors
    assert.equal(active.filter((a) => a.active).length, sizes[index])
    assert.ok(g.queues[1 - index].view.visitors.every((a) => !a.active))
    for (const a of active) {
      assert.ok(distance(a, g.hero) > 0.704)
      assert.ok(a.kind === 'walker')
      for (const b of active) if (a !== b) assert.ok(distance(a, b) > 0.701)
    }
    const before = active[0].x
    run(g, 400)
    assert.equal(g.queues[index].view.closed, 0)
    assert.ok(Math.abs(active[0].x - before) > 0.16)
  }
})
const crashSite = { x: 22, z: 20, yaw: 0 }
function incident(driver, speed, style = 8) {
  const { g } = world()
  const vehicle = driver ? g.car : g.space.actor('car', undefined, 0, style)
  const pedestrian = driver ? g.space.actor('walker') : g.hero
  g.state.stage = 'free'
  g.state.driving = driver
  g.hero.active = !driver
  place(vehicle, { x: 22, z: 24.9 })
  place(pedestrian, crashSite)
  vehicle.body.setLinearVelocity({ x: 0, y: -speed })
  const observed = { highest: 0, prone: 0, hit: false, minSpeed: Infinity, hitAt: null }
  const keys = driver ? new Set(['ArrowUp']) : idle
  for (let i = 0; i < 120; i++) {
    if (driver) pedestrian.walk(0, 0, 1 / 60)
    g.step(keys, 1 / 60)
    if (pedestrian.fall) {
      if (!driver && !observed.hit) {
        const before = { x: g.car.x, z: g.car.z }
        g.callCar()
        assert.deepEqual({ x: g.car.x, z: g.car.z }, before, 'recall during impact')
      }
      observed.hit = true
      observed.hitAt ??= i
      observed.prone = Math.max(pedestrian.down, observed.prone)
      observed.highest = Math.max(pedestrian.lift, observed.highest)
    }
    observed.minSpeed = Math.min(observed.minSpeed, vehicle.speed)
  }
  return { g, vehicle, pedestrian, observed }
}
test('A high-speed impact leaves the pedestrian down, clears the vehicle and draws a patrol response', () => {
  const { g, vehicle, pedestrian, observed } = incident(true, 19)
  assert.ok(observed.hit && observed.hitAt > 0)
  assert.ok(observed.highest > 0.28 && observed.prone > 0.92)
  assert.ok(g.state.stars >= 2)
  assert.ok(vehicle.z < pedestrian.z - 5)
  assert.ok(vehicle.damage.front > 0 && vehicle.hp < 100)
  assert.equal(g.hero.hp, 100)
  run(g, 660)
  assert.ok(pedestrian.active && !pedestrian.fall && !pedestrian.speed)
  assert.equal(pedestrian.hp, 0)
  assert.equal(pedestrian.down, 1)
  assert.equal(pedestrian.lift, 0)
})
test('A low-speed knockdown still lets a surviving pedestrian get up', () => {
  const { g, pedestrian, observed } = incident(true, 7)
  assert.ok(observed.hit && observed.prone > 0.9)
  run(g, 140)
  assert.ok(pedestrian.hp > 0 && !pedestrian.fall && !pedestrian.down)
  pedestrian.walk(0, 1, 1 / 60)
  assert.ok(pedestrian.speed > 0)
})
test('A stationary car cannot trigger a defeated pedestrian’s roll-out or another impact', () => {
  const space = new Physics()
  const a = space.actor('walker', crashSite)
  const car = space.actor('car', crashSite)
  a.injure(100)
  a.fall = { age: 0, vertical: 0, spin: 0, roll: 0, side: 1, landed: false }
  for (let i = 0; i < 250; i++) assert.equal(space.step(1 / 60).length, 0)
  assert.ok(a.down === 1 && !a.fall && distance(a, crashSite) === 0)
  car.body.setLinearVelocity({ x: 0, y: -7 })
  for (let i = 0; i < 50; i++) assert.equal(space.step(1 / 60).length, 0)
  assert.ok(distance(a, crashSite) === 0 && distance(a, car) > 5)
})
test('Traffic can knock Ilie off his feet, carry on past him, then he can recover and move again', () => {
  for (const [style, speed] of [
    [7, 9],
    [8, 16],
    [9, 18],
    [13, 26],
  ]) {
    const { g, vehicle, pedestrian: h, observed } = incident(false, speed, style)
    assert.ok(observed.highest > 0 && observed.prone > 0.9, 'missing fall ' + style)
    assert.ok(h.hp > 0 && h.hp < 100)
    assert.ok(vehicle.z < h.z - 3)
    assert.equal(g.state.stars, 0)
    run(g, 220)
    assert.ok(!h.fall && !h.down && !h.stunned && h.lift === 0)
    const z = h.z
    run(g, 42, new Set(['KeyW']))
    assert.ok(h.z < z - 1)
  }
})
test('Running into a parked Dacia does not count as getting hit or let Ilie walk through it', () => {
  const { g } = world()
  place(g.hero, { x: 22, z: 28 })
  place(g.car, crashSite)
  g.viewYaw = 0
  run(g, 105, new Set(['KeyW', 'ShiftLeft']))
  assert.equal(g.hero.hp, 100)
  assert.equal(g.hero.fallen, 0)
  assert.equal(g.state.integrity, 100)
  assert.ok(g.hero.z > g.car.z + g.car.d * 0.5)
})

test('A walker can land on a low obstacle and drops to street level after walking off it', () => {
  const space = new Physics([{ x: 0, z: 0, w: 1.55, d: 2.1, height: 0.92 }])
  const pedestrian = space.actor('walker', { x: 0, z: 0, yaw: 0 })
  pedestrian.lift = 1.1
  pedestrian.fall = { age: 0, vertical: 0, spin: 0, roll: 0, side: 1, landed: false }
  pedestrian.fallen = 1.4
  for (let i = 0; i < 180; i++) space.step(1 / 60)
  assert.equal(pedestrian.lift, 0.92)
  assert.equal(pedestrian.fall, undefined)
  for (let i = 0; i < 130; i++) {
    pedestrian.walk(0, 2, 1 / 60)
    space.step(1 / 60)
  }
  assert.ok(Math.abs(pedestrian.z) > 2)
  assert.equal(pedestrian.lift, 0)
})
