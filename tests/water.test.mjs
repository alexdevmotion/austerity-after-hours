import { test } from 'node:test'
import assert from 'node:assert/strict'
import { riverZ, halfChannel } from '../src/city/riverPath.ts'
import { looseGround, perimeterLimit, shoreDepth } from '../src/fringe.ts'
import { Physics } from '../src/physics.ts'
import { Simulation } from '../src/simulation.ts'
import { waterDepth, drySite } from '../src/water.ts'
import { distance } from '../src/world.ts'

const dt = 1 / 60,
  idle = new Set(),
  walk = new Set(['KeyW', 'ShiftLeft']),
  reverse = new Set(['ArrowDown'])
function play() {
  const g = new Simulation(
    [],
    () => {},
    () => {},
    false
  )
  g.load(null)
  g.state.stage = 'free'
  return g
}
function drive(g, p, speed) {
  g.hero.active = false
  g.car.reset(p)
  Object.assign(g.state.car, p)
  g.state.driving = true
  g.viewYaw = p.yaw
  g.car.body.setLinearVelocity({ x: -Math.sin(p.yaw) * speed, y: -Math.cos(p.yaw) * speed })
}

test('Channel geometry leaves nine dry decks and opens into water beyond both terminal bridges', () => {
  for (let x = -400; x <= 400; x += 100) {
    const z = riverZ(x)
    for (const s of [-1, 1]) {
      const u = x + s * 12.49,
        v = x + s * 12.51
      assert.ok(waterDepth(u, z) < 0)
      assert.ok(waterDepth(v, z) > 0)
      assert.equal(drySite({ x: u, z }, 1.7, 4.4, 0, false), false)
      assert.equal(drySite({ x, z }, 2.4, 9.6, Math.PI / 2, false), true)
    }
    if (x === 400) continue
    for (const s of [-1, 1]) {
      const centre = riverZ(x + 50)
      assert.ok(waterDepth(x + 50, centre + (halfChannel - 0.01) * s) > 0)
      assert.ok(waterDepth(x + 50, centre + (halfChannel + 0.01) * s) < 0)
    }
  }
})

test('All four former boundary walls can be crossed at speed by a Tico, DAC, ARO and Porsche. Water arrests them before the end of the terrain.', () => {
  for (const style of [7, 9, 15, 21])
    for (const [x, z, yaw] of [
      [-400, 141, Math.PI / 2],
      [400, 22, -Math.PI / 2],
      [231, -400, 0],
      [-162, 400, Math.PI],
    ]) {
      const p = new Physics(),
        car = p.actor('dacia', { x, z, yaw }, 0, style)
      car.body.setLinearVelocity({ x: -Math.sin(yaw) * 74, y: -Math.cos(yaw) * 74 })
      car.hp = 66
      car.damage.left = 0.5
      let extent = 0,
        wet = 0
      const events = []
      for (let i = 0; i < 350; i++) {
        assert.equal(p.step(dt).length, 0, 'Water cannot generate a wall impact')
        extent = Math.max(extent, Math.abs(car.x), Math.abs(car.z))
        wet = Math.max(wet, car.immersion)
        for (const event of p.water.events) {
          assert.equal(event.actor, car)
          events.push(event.type)
        }
      }
      assert.ok(extent > 432 && extent < perimeterLimit)
      assert.equal(wet, 1)
      assert.deepEqual(events, ['enter', 'rescue'])
      assert.ok(car.speed === 0 && car.immersion === 0 && p.canSpawn(car, car))
      assert.ok(car.hp === 66 && car.damage.left === 0.5 && car.active)
      assert.ok(Math.cos(car.yaw - yaw) < -0.9, 'Tow should leave the vehicle pointing inland')
      assert.ok(waterDepth(car.x, car.z) < -car.d / 2)
    }
})

test('A quick reverse can drive out of the shallows before a tow starts', () => {
  const g = play(),
    x = 50,
    z = riverZ(x) + 19.95
  drive(g, { x, z, yaw: 0 }, 13)
  let entry = -1,
    max = 0
  for (let i = 0; i < 200; i++) {
    g.step(entry >= 0 && i - entry > 8 ? reverse : idle, dt)
    max = Math.max(max, g.wading)
    for (const e of g.space.water.events) {
      assert.equal(e.type, 'enter')
      assert.equal(entry, -1)
      assert.match(g.toast, /Reverse to shore/)
      entry = i
    }
  }
  assert.ok(entry > 0 && max > 0.3 && g.wading === 0 && g.car.z > z)
  assert.ok(g.state.driving && g.speed < 0 && g.state.integrity === 100)
})

test('A reversing driver can follow the water prompt forward, while a sideways slide calls for a turn', () => {
  const x = 50,
    z = riverZ(x) + 19.95
  const g = play(),
    forward = new Set(['ArrowUp'])
  drive(g, { x, z, yaw: Math.PI }, -10)
  let entry = -1
  for (let i = 0; i < 180; i++) {
    g.step(entry >= 0 && i - entry > 8 ? forward : idle, dt)
    for (const ev of g.space.water.events) {
      assert.equal(ev.type, 'enter')
      assert.match(g.toast, /Drive forward to shore/)
      entry = i
    }
  }
  assert.ok(entry > 0 && g.speed > 0 && g.hero.active === false && !g.wading && g.car.z > z)
  const slide = play()
  drive(slide, { x, z: riverZ(x) + halfChannel + 0.035, yaw: Math.PI / 2 }, 0)
  slide.car.body.setLinearVelocity({ x: 0, y: -11 })
  slide.step(idle, dt)
  assert.equal(slide.space.water.events[0]?.type, 'enter')
  assert.match(slide.toast, /Turn toward shore/)
})

test('The river is fordable on foot. Open water returns the walker to the local shore, with their progress.', () => {
  const g = play()
  const x = 50,
    z = riverZ(x)
  g.hero.reset({ x, z: z + 22, yaw: 0 })
  g.viewYaw = 0
  let wet = 0,
    enter = 0
  for (let i = 0; i < 950; i++) {
    g.step(walk, dt)
    wet = Math.max(wet, g.wading)
    for (const ev of g.space.water.events) {
      assert.equal(ev.type, 'enter')
      enter++
    }
  }
  assert.equal(enter, 1)
  assert.equal(wet, 1)
  assert.ok(g.hero.z < z - 22 && !g.wading)
  g.hero.reset({ x: 412, z: 0, yaw: -Math.PI / 2 })
  g.viewYaw = -Math.PI / 2
  let restored = false
  for (let i = 0; i < 900; i++) {
    g.step(walk, dt)
    if (g.space.water.events.some((e) => e.type === 'rescue')) {
      restored = true
      break
    }
  }
  assert.ok(restored && g.hero.x > 443 && g.wading === 0 && shoreDepth(g.hero.x, g.hero.z) < 0)
  assert.ok(g.hero.hp === 100 && g.state.stage === 'free')
  assert.deepEqual(g.state.hero, { x: g.hero.x, z: g.hero.z, yaw: g.hero.yaw })
})

test('Deep water cannot bring a defeated pedestrian back to shore', () => {
  const space = new Physics()
  const origin = { x: 470, z: 22, yaw: 0 }
  assert.ok(waterDepth(origin.x, origin.z) > 8)
  const a = space.actor('walker', origin)
  a.injure(100)
  for (let i = 0; i < 240; i++) {
    space.step(dt)
    assert.ok(!space.water.events.some((event) => event.type === 'rescue'))
  }
  assert.ok(a.hp === 0 && a.down === 1 && a.immersion === 1)
  assert.equal(distance(a, origin), 0)
})

test('A midstream save resumes the ford at the same depth, with the bank still reachable', () => {
  const g = play(),
    x = 50,
    z = riverZ(x)
  g.hero.reset({ x, z: z + 22, yaw: 0 })
  g.viewYaw = 0
  for (let i = 0; i < 600 && g.hero.z > z; i++) g.step(walk, dt)
  const saved = { ...g.state.hero }
  assert.ok(Math.abs(saved.z - z) < 0.1 && g.wading === 1)
  g.load(JSON.stringify(g.state))
  assert.deepEqual(g.state.hero, saved)
  assert.equal(g.hero.sink, 0.96)
  assert.equal(g.wading, 1)
  assert.ok(!g.space.fitsPerson(g.hero, 0, g.hero), 'the ford is still closed to new spawns')
  for (let i = 0; i < 600; i++) g.step(walk, dt)
  assert.ok(g.hero.z < z - 22 && !g.wading)
})

test('Reloading in deep marsh water, a restored rail or a submerged car finds local dry ground', () => {
  const g = play(),
    x = 50,
    z = riverZ(x)
  const midstream = { x, z, yaw: 0 }
  for (const [p, driving] of [
    [{ x: 486, z: 0, yaw: 1 }, false],
    [midstream, false],
    [midstream, true],
  ]) {
    if (p === midstream && !driving) g.space.wall({ ...midstream, w: 5, d: 1, height: 1.2 })
    assert.ok(waterDepth(p.x, p.z) > 7.2)
    if (driving) drive(g, p, 0)
    else Object.assign(g.state.hero, p)
    g.state.stars = 3
    g.state.integrity = 66
    g.load(JSON.stringify(g.state))
    const actor = driving ? g.car : g.hero
    assert.ok(g.space.canSpawn(actor, actor))
    assert.ok(distance(p, actor) < 33 && waterDepth(actor.x, actor.z) < 0)
    assert.equal(g.state.stars, 3)
    assert.equal(g.car.hp, 66)
    assert.equal(g.wading, 0)
  }
})

test('A tow respects a new obstacle on the last dry spot and never grants free repairs or drops a wanted level', () => {
  const g = play(),
    x = 50,
    z = riverZ(x) + 24
  drive(g, { x, z, yaw: 0 }, 25)
  g.state.stars = 5
  g.state.integrity = g.car.hp = 62
  const car = g.car
  let dropped = false
  const at = { x, z: riverZ(x) + 20 }
  for (let frame = 0; frame < 200; frame++) {
    g.step(idle, dt)
    for (const e of g.space.water.events) {
      if (e.type === 'enter') g.space.wall({ ...at, w: 5, d: 4 })
      else dropped = true
    }
    if (dropped) break
  }
  assert.ok(dropped && g.car === car && g.space.canSpawn(car, car))
  assert.ok(distance(at, car) > 3 && distance(at, car) < 12 && car.z > riverZ(x))
  assert.equal(g.state.integrity, 62)
  assert.equal(g.state.stars, 5)
  assert.ok(g.state.driving && !g.hero.active)
  assert.equal(g.state.car.z, car.z)
  assert.equal(g.state.car.yaw, car.yaw)
})

test('The dry fringe survives a save and reload. The same car coasts farther on tarmac than over rough grass.', () => {
  const g = play(),
    position = { x: 430, z: 19, yaw: -Math.PI / 2 }
  assert.equal(looseGround(position.x, position.z), 1)
  drive(g, position, 0)
  g.load(JSON.stringify(g.state))
  assert.deepEqual(g.state.car, position)
  assert.ok(g.state.driving && g.state.stage === 'free' && distance(g.car, position) < 0.001)
  const speeds = []
  for (const p of [{ x: 33, z: 0, yaw: -Math.PI / 2 }, position]) {
    drive(g, p, 11)
    for (let i = 0; i < 30; i++) g.step(idle, dt)
    speeds.push(g.speed)
  }
  assert.ok(speeds[0] - speeds[1] > 0.6)
  assert.equal(looseGround(0, -419), 0)
  assert.equal(looseGround(495, -50), 0)
})
