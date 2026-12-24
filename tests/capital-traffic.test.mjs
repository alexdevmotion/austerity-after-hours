import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Physics } from '../src/physics.ts'
import { Dacia1100, Estafette, Skoda, Tourist, vanStyle } from '../src/fleet.ts'
import {
  bonusSights,
  capitalLoops,
  capitalProgress,
  capitalRoad,
  frontage,
  landmarks,
  sector,
  sectorPoint,
  inCapital,
} from '../src/outer-capital.ts'
import { beltway, orbitalLength, orbitalRadius, orbitalRoad, outerTrack } from '../src/outer.ts'
import { doorPoint, hailSpeed } from '../src/motor.ts'
import { angle, distance, forward, local, street } from '../src/world.ts'
import { AvenueTraffic, periodRegistration, tangent } from '../src/streets/capital.ts'
import { Traffic } from '../src/streets/traffic.ts'
import { offCamera } from '../src/streets/visibility.ts'
import { FlyingSquad } from '../src/streets/intercept.ts'

const dt = 1 / 60
const noop = () => {}

test('A replacement pedestrian enters outside the current view on the beltway and the avenues', () => {
  for (const [start, end, yaw] of [
    [orbitalRoad(0, 9.3), orbitalRoad(127, 9.3), Math.PI / 2],
    [landmarks.press, { x: 127, z: landmarks.press.z }, 0],
  ]) {
    const space = new Physics()
    const t = new Traffic(space)
    t.cars.length = 0
    const hero = space.actor('hero', start)
    const step = (frame) => {
      t.update(dt, frame * dt, hero, 0, false, noop, undefined, false, yaw)
      space.step(dt)
    }
    for (let i = 0; i < 3; i++) step(i)
    const crowd = t.walkers.map((p) => p.actor).filter((a) => a.active)
    for (const a of crowd) a.injure(100)
    hero.place(end)
    const retained = crowd.filter((a) => distance(a, hero) < 116)
    step(3)
    const replacements = crowd.filter((a) => a.active && a.hp)
    assert.ok(retained.length && replacements.length)
    assert.ok(retained.every((a) => a.active && !a.hp))
    assert.ok(replacements.every((a) => offCamera({ ...end, yaw }, a, false)))
  }
})

test('Each landmark receives a period street fleet, a crowd and a car in each of the seven classic places', () => {
  const space = new Physics()
  const traffic = new Traffic(space)
  const hero = space.actor('hero')
  for (const p of Object.values(landmarks)) {
    traffic.reset(true)
    hero.reset(p)
    traffic.update(dt, 0, hero, 0, false, noop)
    const cars = traffic.cars.map((c) => c.actor).filter((a) => a.active)
    const walkers = traffic.walkers.filter((p) => p.actor.active)
    assert.ok(cars.length >= 15 && walkers.length >= 25, p.name)
    assert.ok(
      walkers.every((w) => w.period && outerTrack(w.actor.x, w.actor.z) > 6.5),
      p.name
    )
    assert.ok(
      cars.every((a) => periodRegistration(a.style) && a.speed > 2 && outerTrack(a.x, a.z) < 3),
      p.name
    )
    for (let id = Dacia1100; id <= Skoda; id++)
      assert.ok(cars.includes(traffic.roster.street[id - 1].actor), p.name + ' / ' + id)
    assert.ok(
      cars.some((a) => distance(a, hero) < 35),
      p.name + ' / reachable'
    )
  }
})

test('Each square gets visitors on both sides while the entrance aisle stays open', () => {
  const space = new Physics()
  const traffic = new Traffic(space)
  const hero = space.actor('hero', landmarks.press)
  for (let f = 0; f < 3; f++) traffic.update(dt, f * dt, hero, 0, false, noop)
  for (const p of [landmarks.concert, landmarks.unirea, landmarks.theatre, ...Object.values(bonusSights)]) {
    const side = sector(p.x, p.z)
    const origin = frontage(side, p)
    hero.place(p)
    traffic.update(dt, 0, hero, 0, false, noop)
    const visitors = traffic.walkers
      .map((w) => w.actor)
      .filter((a) => a.active && distance(hero, a) < 72 && Math.max(Math.abs(a.x), Math.abs(a.z)) > 1003)
    assert.equal(visitors.length, 10, p.name + ' / crowd')
    const start = visitors.map((a) => ({ x: a.x, z: a.z }))
    const lateral = (a) => frontage(side, a) - origin
    assert.equal(visitors.filter((a) => lateral(a) > 0).length, 5, p.name + ' / balance')
    for (let f = 1; f <= 120; f++) {
      traffic.update(dt, f * dt, hero, 0, false, noop)
      space.step(dt, f * dt)
      for (const a of visitors) assert.ok(Math.abs(lateral(a)) > 1.8, p.name + ' / entrance')
    }
    assert.ok(
      visitors.every((a, i) => distance(a, start[i]) > 1),
      p.name + ' / missing footsteps'
    )
  }
})

test('All 32 outer blocks carry both light and heavy traffic around inside and outside turns', () => {
  const space = new Physics()
  const traffic = new Traffic(space),
    avenue = new AvenueTraffic(space)
  const step = 1 / 30
  for (const loops of capitalLoops)
    for (const [i, loop] of loops.entries()) {
      for (const dir of [-1, 1]) {
        const car = traffic.cars[(i % 2 === 0) === dir > 0 ? 8 : 22]
        const a = car.actor
        const lane = dir * 2.5
        const p = loop.pieces[i % 4]
        const start = dir > 0 ? p.at + p.length - 15 : p.at + 15
        const path = { loop, direction: dir, lane, offset: 0 }
        a.reset(tangent(loop, start, lane, dir))
        const yaw = a.yaw
        let worst = 0
        for (let f = 0; f < 270; f++) {
          avenue.drive(car, path, step, !f)
          space.step(step)
          const m = capitalProgress(loop, a)
          worst = Math.max(worst, distance(a, capitalRoad(loop, m, lane)))
        }
        assert.ok(Math.abs(Math.abs(angle(a.yaw - yaw)) - Math.PI / 2) < 0.16, [loop.side, i, dir, 'turn'])
        assert.ok(worst < 0.85, [loop.side, i, dir, 'lane error', worst])
        assert.ok(a.speed > 5.8)
        a.active = false
      }
    }
})

test('A driver can clear a parked car at the kerb, then return to the original lane', () => {
  for (const dir of [-1, 1]) {
    const space = new Physics(),
      traffic = new Traffic(space),
      avenue = new AvenueTraffic(space)
    const loop = capitalLoops[0][3]
    const path = { loop, direction: dir, lane: dir * 2.5, offset: 0 }
    const parked = space.actor('car', tangent(loop, 75, dir * 4.16, dir), 0, 1)
    parked.reserved = true
    const car = traffic.cars[25],
      a = car.actor
    a.reset(tangent(loop, 75 - dir * 42, path.lane, dir))
    for (let f = 0; f < 660; f++) {
      avenue.drive(car, path, dt, !f)
      assert.equal(space.step(dt).length, 0)
      assert.ok(outerTrack(a.x, a.z) < 5.35)
    }
    const at = capitalProgress(loop, a)
    assert.ok((at - 75) * dir > 18 && a.speed > 5)
    assert.ok(distance(a, capitalRoad(loop, at, path.lane)) < 0.17)
  }
})

test('New patrols respect the actual camera, including free orbit and rear view', () => {
  const space = new Physics(),
    traffic = new Traffic(space),
    hero = space.actor('hero')
  const places = [...Object.values(landmarks)]
  for (let i = 0; i < 8; i++) {
    const m = (orbitalLength * (i + 0.41)) / 8
    places.push(
      { ...orbitalRoad(m, 10.8), name: 'beltway ' + i },
      { ...orbitalRoad(m, 72), name: 'service road ' + i },
      { ...sectorPoint(i % 4, i < 4 ? -200 : 200, 440), yaw: (i * Math.PI) / 2, name: 'bridge ' + i }
    )
  }
  for (const p of places)
    for (const yaw of [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5]) {
      hero.reset(p)
      traffic.reset(true)
      traffic.update(dt, 0, hero, 3, false, noop, undefined, false, yaw)
      assert.equal(traffic.dispatch.units.length, 5, p.name)
      for (const a of traffic.dispatch.units) {
        const along = (hero.x - a.x) * Math.sin(yaw) + (hero.z - a.z) * Math.cos(yaw)
        const cross = Math.abs((a.x - hero.x) * Math.cos(yaw) - (a.z - hero.z) * Math.sin(yaw))
        assert.ok(distance(hero, a) > (a.motor ? 155 : 97) || cross > 2 * (along + 10), p.name + ' ' + yaw)
        if (a.motor) {
          // A unit can reach the bridge from its inner-city approach.
          const road = Math.max(Math.abs(a.x), Math.abs(a.z)) < 400 ? distance(a, street(a)) : outerTrack(a.x, a.z)
          assert.ok(road < 4, p.name)
        }
      }
    }
})

test('Foot patrols approach each side window without walking into the bumper', () => {
  for (const style of [Dacia1100, Estafette, vanStyle, 9])
    for (const side of [-1, 1]) {
      const space = new Physics(),
        traffic = new Traffic(space)
      const car = space.actor(style === vanStyle ? 'van' : 'car', orbitalRoad(1270, 5.6), 0, style)
      const officer = traffic.patrols[0]
      officer.reset({ ...local(car, side * 0.55, -car.d * 0.5 - 5.3), yaw: car.yaw + Math.PI })
      traffic.dispatch.units.push(officer)
      let pressure = 0
      for (let f = 0; f < 210; f++) {
        traffic.dispatch.update(car, 3, dt, f * dt)
        pressure = Math.max(pressure, traffic.chase(officer, car, 3, dt, f * dt, noop, 0))
        assert.equal(space.step(dt, f * dt).length, 0)
      }
      assert.ok(distance(officer, doorPoint(car, side)) < 0.25 && pressure > 0.15, [style, side])
    }
})

test('An unseen driver remains on the correct avenue while the pursuing cruiser goes around a solid block', () => {
  for (let side = 0; side < 4; side++) {
    const inside = sectorPoint(side, 100, 908)
    const bounds = { ...inside, w: side % 2 ? 124 : 168, d: side % 2 ? 168 : 124, height: 18 }
    const space = new Physics([bounds])
    const traffic = new Traffic(space)
    const yaw = Math.PI * 0.5 * (side + 1)
    const p = space.actor('car', { ...sectorPoint(side, 85, 986.5), yaw }, 0, 12)
    const cop = traffic.patrols.find((a) => a.kind === 'car')
    cop.reset({ ...sectorPoint(side, 74, 834.5), yaw })
    const dispatch = traffic.dispatch
    dispatch.units.push(cop)
    let searched = false,
      reacquired = false
    for (let f = 0; f < 1800 && distance(cop, p) > 6; f++) {
      dispatch.update(p, 3, dt, f * dt)
      searched ||= dispatch.searching
      reacquired ||= dispatch.reacquired
      if (dispatch.searching) assert.ok(inCapital(dispatch.target(cop, p, 0)))
      traffic.chase(cop, p, 3, dt, f * dt, noop, 0)
      const hits = space.step(dt, f * dt)
      assert.ok(!hits.some((h) => h.a.kind === 'wall' || h.b.kind === 'wall'))
    }
    assert.ok(searched && reacquired && distance(cop, p) < 6.01, 'sector ' + side)
  }
})

test('An avenue roadblock starts outside draw distance, perpendicular to a real cross street', () => {
  for (let i = 0; i < 4; i++) {
    const space = new Physics()
    const yaw = (Math.PI * (i + 1)) / 2
    const driver = space.actor('car', { ...sectorPoint(i, 283, 986.5), yaw }, 0, 1)
    const v = forward(yaw, 23)
    driver.body.setLinearVelocity({ x: v.x, y: v.z })
    const reserves = [space.actor('car', undefined, 0, 8), space.actor('car', undefined, 0, 8)]
    for (const car of reserves) car.active = false
    const squad = new FlyingSquad(reserves)
    for (let f = 0; f < 210 && !squad.deployed; f++) squad.update(space, driver, 4, dt, f * dt)
    assert.ok(squad.deployed && squad.intercept, 'sector ' + i)
    for (const car of reserves) {
      assert.ok(car.active && distance(car, driver) > 160)
      assert.ok(Math.abs(Math.cos(car.yaw - driver.yaw)) < 0.001)
      assert.ok(outerTrack(car.x, car.z) < 3.1)
    }
  }
})

test('Beltway passing traffic clears the slower kerb lane and stops when somebody steps out', () => {
  const space = new Physics()
  const traffic = new Traffic(space)
  const hero = space.actor('hero', orbitalRoad(0, 9.3))
  traffic.update(dt, 0, hero, 0, false, noop)
  const lane = (a) => Math.abs(orbitalRadius(a.x, a.z) - beltway)
  const passing = [],
    kerb = []
  for (const c of traffic.cars) {
    if (!c.actor.active || lane(c.actor) > 8) continue
    if (lane(c.actor) < 3.6) passing.push(c.cruise)
    else kerb.push(c.cruise)
  }
  assert.ok(passing.length > 4 && kerb.length > 4)
  assert.ok(Math.min(...passing) > Math.max(...kerb))
  assert.ok(Math.max(...kerb) < hailSpeed)

  // A fast driver used to swerve out of reach, then accelerate alongside
  // the pedestrian before F could be pressed.
  const a = traffic.roster.street[Tourist - 1].actor
  const side = lane(a)
  hero.place(local(a, 0, -12.1))
  let stopped = false
  for (let f = 1; f <= 120; f++) {
    traffic.update(dt, f * dt, hero, 0, false, noop)
    for (const { a, b } of space.step(dt, f * dt)) assert.ok(a !== hero && b !== hero)
    assert.ok(Math.abs(lane(a) - side) < 0.3)
    if (a.speed < 0.5 && distance(hero, a) < 5.4) stopped = true
  }
  assert.ok(stopped)
  hero.place(local(a, 8, 0))
  for (let f = 121; f <= 210; f++) {
    traffic.update(dt, f * dt, hero, 0, false, noop)
    space.step(dt, f * dt)
  }
  assert.ok(a.speed > 3)
})
