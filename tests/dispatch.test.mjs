import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Physics } from '../src/physics.ts'
import { Dispatch } from '../src/streets/dispatch.ts'
import { Traffic } from '../src/streets/traffic.ts'
import { distance } from '../src/world.ts'

const dt = 1 / 60

test('A patrol searches the last sighting, cannot follow through walls, and reports a new sighting once', () => {
  const space = new Physics([{ x: 9, z: 5, w: 1, d: 30, height: 7 }])
  const player = space.actor('hero', { x: 0, z: -5, yaw: 0 })
  const unit = space.actor('car', { x: 0, z: 13, yaw: 0 }, 0, 8)
  const d = new Dispatch(space)
  d.units.push(unit)
  let time = 0,
    sightings = 0
  function report(n, stars = 3) {
    for (let i = 0; i < n; i++) {
      d.update(player, stars, dt, (time += dt))
      if (d.reacquired) sightings++
    }
  }
  report(8)
  assert.equal(d.target(unit, player, 0), player)
  const last = { ...d.last }
  player.place({ x: 13, z: -4, yaw: 0 })
  report(96)
  assert.equal(d.searching, true)
  assert.deepEqual(d.last, last)
  player.place({ x: 21, z: -5, yaw: 1.75 })
  report(112)
  assert.deepEqual(d.last, last)
  assert.ok(distance(d.target(unit, player, 0), d.target(unit, player, 1)) > 25)
  player.place({ x: 3, z: -2 })
  report(18)
  assert.equal(d.searching, false)
  assert.equal(sightings, 1)
  assert.equal(d.target(unit, player, 0), player)
  report(1, 0)
  assert.equal(d.units.length, 0)
  assert.equal(d.closestMotor, Infinity)
  assert.equal(d.reacquired, false)
})

test('Off-duty cars pull away, brake for a pedestrian, and stop applying detention pressure', () => {
  const space = new Physics()
  const traffic = new Traffic(space)
  const player = space.actor('hero', { x: 23, z: 0, yaw: 0 })
  const unit = traffic.patrols.at(-1)
  const start = { x: 2.35, z: 22, yaw: 0 }
  const walker = space.actor('walker', { x: start.x, z: 6, yaw: 0 })
  unit.reset(start)
  traffic.dispatch.units.push(unit)
  // Keep the lane empty other than the pedestrian and the departing patrol.
  traffic.walkers.length = traffic.cars.length = 0
  for (let i = 0; i < 240; i++) {
    const pressure = traffic.update(dt, i * dt, player, 0, true, assert.fail)
    const hits = space.step(dt)
    assert.equal(pressure, 0)
    assert.equal(traffic.pursuers.length, 0)
    assert.equal(traffic.dispatch.units.length, 0)
    assert.ok(!hits.some((hit) => hit.a === walker || hit.b === walker))
  }
  assert.ok(unit.active && unit.z < start.z - 8 && unit.z > walker.z + unit.d * 0.5 && unit.speed < 0.3)
  assert.equal(walker.z, 6)
})

test('A two-star patrol stops behind a stationary vehicle to detain the driver without a rear impact', () => {
  for (const style of [7, 9, 10, 12, 15]) {
    const space = new Physics()
    const traffic = new Traffic(space)
    const car = space.actor('car', { x: 2.35, z: 5, yaw: 0 }, 0, style)
    const unit = traffic.patrols.at(-2)
    unit.reset({ x: 2.35, z: 24, yaw: 0 })
    unit.body.setLinearVelocity({ x: 0, y: -15 })
    traffic.dispatch.units.push(unit)
    let pressure = 0
    for (let i = 0; i < 200; i++) {
      traffic.dispatch.update(car, 2, dt, i * dt)
      pressure = traffic.chase(unit, car, 2, dt, i * dt, assert.fail, 0)
      const hits = space.step(dt)
      assert.ok(
        hits.every((hit) => hit.a !== car && hit.b !== car),
        'rear impact on style ' + style
      )
    }
    assert.ok(pressure > 0.68 && unit.speed < 0.12, 'missing pressure on style ' + style)
    assert.ok(distance(unit, car) > (unit.d + car.d) * 0.5 + 0.6)
  }
})
