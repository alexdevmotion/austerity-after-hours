import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Dacia1310 } from '../src/fleet.ts'
import { coast, resortTrack } from '../src/litoral.ts'
import { orbitalRoad } from '../src/outer.ts'
import { capitalLoop, capitalProgress, capitalRoad, landmarks } from '../src/outer-capital.ts'
import { Physics } from '../src/physics.ts'
import { causeway, joinBlock } from '../src/streets/capital.ts'
import { OrbitalTraffic } from '../src/streets/orbital.ts'
import { Traffic } from '../src/streets/traffic.ts'
import { offCamera } from '../src/streets/visibility.ts'
import { distance } from '../src/world.ts'

const noop = () => {}
const dt = 1 / 60
const bridges = [
  { x: 976.2, z: 535, yaw: Math.PI },
  { x: 535, z: 991.8, yaw: -Math.PI / 2 },
]

test('The loaded TX joins traffic by the sea while December streets retain the mainland fleet', () => {
  const space = new Physics()
  const traffic = new Traffic(space)
  const hero = space.actor('hero')
  const tx = traffic.cars.find((c) => c.actor.style === Dacia1310).actor
  for (const where of [coast.arrival, orbitalRoad(0, 9.3), landmarks.arch]) {
    traffic.reset(true)
    hero.reset(where)
    traffic.update(dt, 0, hero, 0, false, noop)
    assert.equal(tx.active, where === coast.arrival)
  }
})

function observe(where, seconds, check) {
  const space = new Physics()
  const traffic = new Traffic(space)
  const hero = space.actor('hero', where)
  const previous = new Map()
  const actors = [...traffic.cars, ...traffic.walkers].map(({ actor }) => actor)
  for (let frame = 0; frame < seconds * 60; frame++) {
    hero.walk(where.yaw, 0, dt)
    traffic.update(dt, frame * dt, hero, 0, false, noop)
    const active = []
    for (const a of actors) {
      if (!a.active) {
        previous.delete(a)
        continue
      }
      const last = previous.get(a)
      if (frame > 2 && (!last || distance(a, last) > 2))
        assert.ok(offCamera(hero, a, a.motor), 'a new arrival popped into view')
      previous.set(a, { x: a.x, z: a.z })
      active.push(a)
    }
    check(active)
    for (const { a, b } of space.step(dt, frame * dt)) assert.ok(!a.motor && !b.motor, 'traffic collision')
  }
}

test('At the holiday check-in, turning cars and walkers share crossings without gridlock', () => {
  const stopped = new Map()
  let maxWait = 0,
    driving = 0,
    samples = 0
  const crossing = new Set()
  observe(coast.arrival, 35, (active) => {
    const cars = active.filter((a) => a.motor)
    assert.ok(cars.length >= 14)
    assert.ok(active.length - cars.length >= 28)
    for (const a of cars) {
      const idle = a.speed < 0.34 ? (stopped.get(a) || 0) + dt : 0
      stopped.set(a, idle)
      maxWait = Math.max(maxWait, idle)
      if (a.speed > 1.3) driving++
      samples++
    }
    for (const a of active) if (a.person && resortTrack(a.x, a.z) < 4.8) crossing.add(a)
  })
  assert.ok(crossing.size >= 2)
  assert.ok(maxWait < 18, 'one driver waited ' + maxWait.toFixed(1) + ' s')
  assert.ok(driving > samples * 0.6)
})

test('A walker clears the nose of a stopped Dacia on the turn into the coastal crossing', () => {
  const space = new Physics()
  const street = new OrbitalTraffic(space)
  const car = space.actor('car', { x: 981.6854, z: 683.07, yaw: -3.0977 }, 0, 8)
  const actor = space.actor('walker', { x: 983.19, z: 684.645, yaw: 0.4 })
  const walker = { actor, phase: 0, avoid: 0 }
  street.routes.set(actor, { loop: capitalLoop(actor), direction: 1, lane: 8.305, offset: 0, crossing: true })
  for (let frame = 0; frame < 6 * 60; frame++) {
    street.begin(car)
    street.walk(walker, car, 22, dt, frame * dt)
    assert.equal(space.step(dt).length, 0)
  }
  assert.ok(distance(actor, car) > 6, 'pedestrian still pacing at the bumper')
})

test('A driver turns left around the nose of a car waiting over the line', () => {
  const space = new Physics()
  const street = new OrbitalTraffic(space)
  const waiting = space.actor('car', { x: 981.7, z: 977.3, yaw: -3.08 }, 0, Dacia1310)
  waiting.reserved = true
  const a = space.actor('car', { x: 976, z: 986.3, yaw: -1.5 }, 0, 8)
  const car = { actor: a, cruise: 10, steer: 0, delay: 0, blocked: 0, braking: false }
  street.routes.set(a, { loop: capitalLoop({ x: 970, z: 970 }), direction: 1, lane: 2.5, offset: 0 })
  for (let frame = 0; frame < 8 * 60; frame++) {
    street.begin(waiting)
    street.drive(car, waiting, 0, dt)
    assert.equal(space.step(dt).length, 0)
  }
  assert.ok(a.z < 965 && Math.abs(a.x - 986.5) < 0.6, 'still waiting for each other')
})

test('A driver leaving the beach junction brakes through the full diagonal sprint from Ring to the lake', () => {
  const space = new Physics()
  const street = new OrbitalTraffic(space)
  const a = space.actor('car', { x: 986.86, z: 822.51, yaw: 0.01 }, 0, 23)
  const hero = space.actor('hero', { x: 992.54, z: 804.89, yaw: 2.2 })
  const car = { actor: a, cruise: 12.85, steer: 0, delay: 0, blocked: 0, braking: false }
  street.routes.set(a, { loop: capitalLoop(a), direction: 1, lane: 2.5, offset: 0 })
  a.body.setLinearVelocity({ x: -0.1, y: -10.04 })
  let closest = Infinity
  for (let frame = 0; frame < 120; frame++) {
    hero.body.setLinearVelocity({ x: -5.91, y: 4.48 })
    street.begin(hero)
    street.drive(car, hero, 0, dt)
    assert.equal(space.step(dt).length, 0)
    closest = Math.min(closest, distance(a, hero))
  }
  assert.ok(closest > a.d * 0.5 + 1.5 && hero.x < 981)
  for (let frame = 0; frame < 150; frame++) {
    street.begin(hero)
    street.drive(car, hero, 0, dt)
    space.step(dt)
  }
  assert.ok(a.speed > 5, 'traffic resumes once the runner is clear')
})

test('A lorry held by a walker lets the next driver through the beach junction, then waits for the car', () => {
  const space = new Physics()
  const street = new OrbitalTraffic(space)
  const corner = { x: 984, z: 838 }
  const join = (pose, style) => {
    const actor = space.actor('car', pose, 0, style)
    street.routes.set(actor, { loop: capitalLoop(actor), direction: 1, lane: 2.5, offset: 0 })
    return { actor, cruise: 8, steer: 0, delay: 0, blocked: 0, braking: false }
  }
  const lorry = join({ x: 986.5, z: 852.5, yaw: 0 }, 9)
  const car = join({ x: 958, z: 840.5, yaw: -Math.PI / 2 }, 11)
  const walker = space.actor('hero', { x: 986.5, z: 845.6, yaw: Math.PI / 2 })
  let inside = 0,
    clear = 0,
    left = 0
  for (let frame = 0; frame < 30 * 60 && !left; frame++) {
    // The walker moves off while the car is still on the crossing.
    walker.walk(walker.yaw, inside ? 3 : 0, dt)
    street.begin(walker)
    street.drive(lorry, walker, 0, dt)
    street.drive(car, walker, 1, dt)
    assert.equal(space.step(dt).length, 0, 'contact on the crossing')
    const gap = distance(car.actor, corner)
    if (!inside && gap < 9) inside = frame
    if (inside && !clear && gap > 13) clear = frame
    if (!clear) assert.ok(distance(lorry.actor, corner) - lorry.actor.d * 0.5 > 7, 'the lorry cut in')
    if (distance(lorry.actor, corner) < 7) left = frame
  }
  assert.ok(inside && inside < 10 * 60, 'the car waited behind a lorry that could not go')
  assert.ok(clear && left > clear, 'the lorry never got its turn')
})

test('Both coast bridges carry two-way traffic with walkers outside the lanes', () => {
  for (const where of bridges) {
    const signs = new Set()
    observe(where, 24, (active) => {
      const cars = active.filter((a) => a.motor)
      assert.ok(cars.length >= 4)
      assert.ok(active.length - cars.length >= 8)
      for (const a of active) {
        if (Math.min(a.x, a.z) < 448 || Math.min(a.x, a.z) > 649) continue
        const across = Math.abs(Math.max(a.x, a.z) - 984)
        if (a.person) assert.ok(across > 6 && across < 10, 'missed footway')
        else {
          assert.ok(Math.abs(across - 2.5) < 0.6)
          const speed = where.x > where.z ? a.velocity.y : a.velocity.x
          if (Math.abs(speed) > 4) signs.add(Math.sign(speed))
        }
      }
    })
    assert.equal(signs.size, 2)
  }
})

test('The bridge hands off to either bank without reversing a walker looking sideways', () => {
  for (const p of bridges) {
    const span = causeway(p)
    for (const dir of [-1, 1]) {
      const u = dir > 0 ? span.end + 19 : 381
      const pose = p.x > p.z ? { x: 984, z: u } : { x: u, z: 984 }
      const at = capitalProgress(span.loop, pose)
      const a = capitalRoad(span.loop, at, 8.3)
      a.yaw += Math.PI * 0.5
      const path = { span, loop: span.loop, direction: dir * span.sign, lane: 8.3, offset: 0 }
      joinBlock(a, path)
      assert.ok(!path.span)
      const n = capitalProgress(path.loop, a)
      const next = capitalRoad(path.loop, n + path.direction, path.lane)
      assert.ok(Math.abs(distance(a, next) - 1) < 0.05)
      assert.ok((Math.min(next.x, next.z) - u) * dir > 0.95)
    }
  }
})

test('Inspectors reach a stationary suspect on the sand and both spans while cruisers stay on the road', () => {
  for (const p of [coast.pickUp, { x: 1085, z: 1000, yaw: Math.PI }, ...bridges]) {
    const space = new Physics()
    const traffic = new Traffic(space)
    const hero = space.actor('hero', p)
    let pressure = 0
    for (let frame = 0; frame < 8 * 60; frame++) {
      hero.walk(p.yaw, 0, dt)
      pressure = Math.max(pressure, traffic.update(dt, frame * dt, hero, 3, false, noop))
      if (!frame) {
        const { units } = traffic.dispatch
        assert.equal(units.length, 5)
        assert.ok(units.every((a) => offCamera(hero, a, a.motor)))
      }
      for (const a of traffic.dispatch.units) {
        if (a.motor && p.x > 1000) assert.ok(resortTrack(a.x, a.z) < 6, 'cruiser drove across promenade')
      }
      space.step(dt, frame * dt)
    }
    assert.ok(pressure > 0.5, 'no inspector arrived near ' + p.x + ',' + p.z)
  }
})
