import { test } from 'node:test'
import assert from 'node:assert/strict'
import { passLane } from '../src/carpati/motoring/course.ts'
import { coast } from '../src/litoral.ts'
import { orbitalRoad } from '../src/outer.ts'
import { landmarks } from '../src/outer-capital.ts'
import { Physics } from '../src/physics.ts'
import { Dispatch } from '../src/streets/dispatch.ts'
import { OFFICERS, Traffic } from '../src/streets/traffic.ts'
import { offCamera } from '../src/streets/visibility.ts'
import { angle, distance, forward, local } from '../src/world.ts'

const dt = 1 / 60

test('Fallen inspectors and ejected drivers stay on the street but leave the pursuit', () => {
  const space = new Physics()
  const t = new Traffic(space)
  t.cars.length = 0
  t.walkers.length = 1
  const player = space.actor('hero', { x: 2, z: 0, yaw: Math.PI })
  const officer = t.patrols[0]
  officer.reset({ x: 2, z: -2, yaw: 0 })
  t.watch.reset({ x: 6, z: 0, yaw: 0 })
  t.reserveDriver(t.watch)
  const driver = t.takeover.person
  t.takeover.phase = 1
  t.releaseDriver()
  t.watch.protectDoor(0)
  const walker = t.walkers[0].actor
  walker.reset({ x: -3, z: 1, yaw: 0 })
  t.dispatch.units.push(officer, driver)
  const people = [officer, driver, walker]
  for (const a of people) a.injure(100)
  const camera = { x: player.x, z: player.z, yaw: 0 }
  let time = 0
  function run(steps, stars) {
    for (let i = 0; i < steps; i++) {
      const pressure = t.update(dt, (time += dt), player, stars, true, assert.fail, undefined, false, camera.yaw)
      space.step(dt)
      assert.equal(pressure, 0)
    }
  }
  for (const reserve of t.patrols.slice(1, OFFICERS)) {
    run(1, 1)
    assert.ok(t.pursuers.length === 1 && t.pursuers[0] === reserve)
    assert.ok(offCamera(camera, reserve, false))
    reserve.injure(100)
    people.push(reserve)
  }
  for (const stars of [1, 0, 1]) {
    run(240, stars)
    assert.ok(people.every((a) => a.active && a.hp === 0 && a.down === 1 && a.speed === 0))
    assert.equal(t.dispatch.units.length, 0)
    assert.equal(t.pursuers.length, 0)
  }
  player.place({ x: 2, z: -190, yaw: Math.PI })
  // Driving around the block must not turn a casualty into an active
  // reinforcement in the same pursuit, even beyond the render radius.
  run(120, 1)
  assert.ok(t.patrols.slice(0, OFFICERS).every((a) => a.dead && a.active))
  assert.equal(t.dispatch.units.length, 0)
  run(1, 0)
  assert.ok(!officer.active && !driver.active)
  run(1, 1)
  assert.ok(officer.active && officer.hp === 100 && !officer.down)
  assert.ok(t.pursuers.includes(officer) && t.dispatch.units.includes(officer))
  camera.z = player.z
  assert.ok(offCamera(camera, officer, false))
  assert.ok(walker.active && walker.hp === 100 && offCamera(camera, walker, false))
})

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

function response(yaw = 0, right = 2, style = 7, speed = 25) {
  const space = new Physics()
  const traffic = new Traffic(space)
  for (const t of traffic.trams) t.actor.active = false
  const origin = { x: 0, z: 0, yaw }
  const car = space.actor('car', { ...local(origin, right, 0), yaw }, 0, style)
  const lead = traffic.patrols.find((a) => a.kind === 'car')
  lead.reset({ ...local(origin, right, 25), yaw })
  const d = traffic.dispatch
  d.units.push(lead)
  const reserves = d.reserves.cars
  const v = forward(yaw, speed)
  for (const a of [lead, car]) a.body.setLinearVelocity({ x: v.x, y: v.z })
  let time = 0
  const slips = []
  function run(stars, frames) {
    let impact = false
    for (let i = 0; i < frames; i++) {
      d.update(car, stars, dt, (time += dt))
      if (d.slipped) slips.push(time)
      for (const a of reserves) d.reserves.cover(a, dt)
      const hits = space.step(dt)
      impact ||= hits.some(
        ({ a, b }) => (a === car && reserves.includes(b)) || (b === car && reserves.includes(a))
      )
    }
    return impact
  }
  return { space, traffic, car, lead, d, reserves, run, slips }
}

test('A marked cross-street pair drives into position, keeps a truck-width exit and blocks the other side', () => {
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const right = yaw > 0 ? -2.6 : 2.6
    const { car, space, d, reserves, run, slips } = response(yaw, right)
    run(5, 159)
    assert(!d.intercept && reserves.every((a) => !a.active))
    run(5, 19)
    const gate = d.intercept
    assert.ok(gate && gate.started > 2.8 && Math.abs(angle(gate.yaw - yaw)) < 0.001)
    assert.equal(gate.side, -Math.sign(right))
    assert.ok(reserves.every((a) => d.units.includes(a) && distance(a, car) > 160))
    const start = reserves.map((a) => ({ x: a.x, z: a.z }))
    run(5, 240)
    for (const [i, a] of reserves.entries()) {
      assert.ok(distance(a, start[i]) > 25 && a.speed < 0.2 && distance(a, gate) < 6)
    }
    assert.ok(space.fits(local(gate, gate.side * 4.9, 0), 3.6, 16, yaw, false, 0))
    assert.ok(!space.fits(local(gate, right, 0), 1.5, 16, yaw, false, 0))
    assert.ok(run(5, 350), 'a car ignoring the sign passed through the checkpoint')
    assert.equal(slips.length, 0)
  }
})

test('A clean pass earns one break in pursuit. A hard hit in the gap cancels it', () => {
  for (const damage of [0, 0.1, 20]) {
    const { car, lead, d, slips, run } = response()
    run(5, 188)
    assert.equal(d.intercept.side, -1)
    lead.active = false
    // Take 3.5 s to move across to the left-hand exit. The new patrol
    // has to see us itself after we shake the original tail.
    car.body.setLinearVelocity({ x: -2, y: -25 })
    run(5, 210)
    car.body.setLinearVelocity({ x: 0, y: -25 })
    assert.ok(d.searching)
    run(5, 320)
    assert.ok(!d.searching && d.intercept && car.z < -298 && car.z > -301)
    car.hp -= damage
    assert.equal(run(5, 88), false)
    assert.equal(d.intercept, null)
    assert.equal(slips.length, damage < 1 ? 1 : 0)
    assert.equal(d.slipped, false)
  }
})

test('A laden lorry reaches the gap before the trap gives up, and earns the same break', () => {
  // It crosses the 260 m after the warning at 50 km/h.
  const { car, d, run, slips } = response(0, 2, 9, 14)
  run(5, 185)
  const gate = d.intercept
  assert.ok(gate && gate.side === -1 && distance(car, gate) > 240)
  car.body.setLinearVelocity({ x: -2, y: -14 })
  run(5, 210)
  car.body.setLinearVelocity({ x: 0, y: -14 })
  assert.equal(run(5, 1100), false)
  assert.ok(car.z < gate.z - 8 && !d.intercept)
  assert.equal(slips.length, 1)
})

test('A visible turn releases the reserves into the pursuit. They cannot warp to a second roadblock.', () => {
  const { car, d, reserves, run } = response()
  run(4, 195)
  assert.ok(d.intercept)
  car.body.setLinearVelocity({ x: 23, y: 0 })
  run(4, 45)
  assert.equal(d.intercept, null)
  assert.ok(reserves.every((a) => a.active && d.units.includes(a)))
  run(5, 215)
  assert.equal(d.intercept, null)
  run(0, 1)
  assert.equal(d.reserves.deployed, false)
  assert.equal(d.units.length, 0)
})

test('No ambush at low alert, after a blind report, over tracks, at a dead end or on a blocked approach', () => {
  for (const condition of ['low', 'blind', 'tram', 'edge', 'blocked']) {
    const { space, d, car, lead, reserves, run } = response()
    if (condition === 'blind') lead.active = false
    if (condition === 'edge') {
      car.place({ x: 2, z: -100, yaw: 0 })
      lead.place({ x: 2, z: -75, yaw: 0 })
      for (const a of [car, lead]) a.body.setLinearVelocity({ x: 0, y: -25 })
    }
    if (condition === 'tram') {
      car.place({ x: 0, z: 102, yaw: -Math.PI / 2 })
      lead.place({ x: -25, z: 102, yaw: -Math.PI / 2 })
      for (const a of [car, lead]) a.body.setLinearVelocity({ x: 25, y: 0 })
    }
    if (condition === 'blocked')
      for (const side of [-1, 1]) space.wall({ x: side * 16, z: -300, w: 1.5, d: 13, height: 4 })
    run(condition === 'low' ? 3 : 5, 235)
    assert.ok(!d.intercept && reserves.every((a) => !a.active), condition)
  }
})

test('A fast tail closes a moving gap, makes contact, then drops back instead of pushing indefinitely', () => {
  const { space, d, traffic, car, lead } = response()
  car.place({ x: 2.35, z: 318, yaw: 0 })
  car.body.setLinearVelocity({ x: 0, y: -22 })
  lead.reset({ x: 2.35, z: 362, yaw: 0 })
  lead.body.setLinearVelocity({ x: 0, y: -22 })
  let peak = 0,
    contact = false,
    breakaway = 0
  for (let i = 0; i < 1020; i++) {
    d.update(car, 5, dt, i * dt)
    traffic.chase(lead, car, 5, dt, i * dt, assert.fail, 0)
    const hits = space.step(dt)
    peak = Math.max(peak, lead.speed)
    contact ||= hits.some(({ a, b }) => (a === car && b === lead) || (a === lead && b === car))
    if (contact) breakaway = Math.max(breakaway, distance(lead, car))
  }
  assert.ok(peak > 28 && peak < 40 && contact && breakaway > 22)
})

test('A patrol braking behind a fast lorry leaves the rear bumper clear and makes another approach', () => {
  for (const style of [9, 10])
    for (const yaw of [0, Math.PI / 2]) {
      const space = new Physics()
      const traffic = new Traffic(space)
      for (const t of traffic.trams) t.actor.active = false
      const p = { x: 2, z: -2, yaw }
      const truck = space.actor('car', p, 0, style)
      const unit = traffic.patrols.find((a) => a.kind === 'car')
      const reach = (unit.d + truck.d) / 2
      unit.reset({ ...local(p, 0, reach + 3), yaw })
      for (const [a, speed] of [
        [truck, 20],
        [unit, 25],
      ]) {
        const v = forward(yaw, speed)
        a.body.setLinearVelocity({ x: v.x, y: v.z })
      }
      const dispatch = traffic.dispatch
      dispatch.units.push(unit)
      let gap = 0,
        fastestReturn = 0
      for (let i = 0; i < 10 * 60; i++) {
        dispatch.update(truck, 5, dt, i * dt)
        traffic.chase(unit, truck, 5, dt, i * dt, assert.fail, 0)
        for (const hit of space.step(dt)) assert.ok(hit.a !== truck && hit.b !== truck, 'ran under the tailgate')
        gap = Math.max(gap, distance(unit, truck) - reach)
        if (i > 4 * 60) fastestReturn = Math.max(unit.speed, fastestReturn)
      }
      assert.ok(gap > 25 && fastestReturn > truck.speed, 'patrol should regroup and give chase again')
    }
})

test('Inspectors split around a visible runner at high alert, and a sprint still beats a foot pursuit', () => {
  const space = new Physics()
  const traffic = new Traffic(space)
  const hero = space.actor('hero', { x: 0, z: 0, yaw: 0 })
  const officers = traffic.patrols.slice(0, 3)
  officers.forEach((unit, i) => unit.reset({ x: [0, 2, -2][i], z: 14, yaw: 0 }))
  const d = traffic.dispatch
  d.units.push(...officers)
  for (let i = 0; i < 90; i++) {
    hero.walk(0, 7.4, dt)
    d.update(hero, 5, dt, i * dt)
    officers.forEach((a, slot) => traffic.chase(a, hero, 5, dt, i * dt, assert.fail, slot))
    space.step(dt)
  }
  const [first, right, left] = officers.map((a, i) => d.onFoot(a, hero, i, distance(a, hero)))
  assert.equal(first, hero)
  assert.ok(right.x > 1 && left.x < -1 && left.z < hero.z && right.z < hero.z)
  assert.ok(officers[1].x > hero.x && officers[2].x < hero.x)
  assert.ok(officers.every((a) => distance(a, hero) > 14 && a.speed > 5.1 && a.speed < hero.speed))
  d.update(hero, 2, dt, 1.6)
  assert.equal(d.onFoot(officers[1], hero, 1, 18), hero)
})

test('Cruisers reverse away from a jam and can steer past a stopped car without moving it', () => {
  for (const jammed of [true, false]) {
    const { space, traffic, car, lead: unit } = response()
    unit.reset({ x: 2.35, z: 22, yaw: 0 })
    car.place({ x: 2.35, z: -22, yaw: 0 })
    const obstacle = jammed
      ? space.wall({ x: 2.35, z: 19.2, w: 2.5, d: 1, height: 1.55 })
      : space.actor('car', { x: 2.35, z: 6, yaw: 0 }, 0, 8)
    const spotter = space.actor('inspector', { x: -1.3, z: -16, yaw: 0 })
    traffic.dispatch.units.push(spotter)
    let reverse = false
    for (let i = 0; i < 480; i++) {
      traffic.dispatch.update(car, 5, dt, i * dt)
      traffic.chase(unit, car, 5, dt, i * dt, assert.fail, 0)
      space.step(dt)
      reverse ||= unit.longitudinal < -2
    }
    assert.ok(distance(unit, car) < 7)
    if (jammed) assert.ok(reverse)
    else assert.ok(distance(obstacle, { x: 2.35, z: 6 }) < 0.04)
  }
})

test('A police car never arrives inside the stopping distance of a moving car', () => {
  for (const [name, p] of Object.entries({
    city: { x: 202, z: 40, yaw: 0 },
    ring: orbitalRoad(72, 5.68),
    avenue: { yaw: 0, ...landmarks.arch },
    coast: { yaw: 0, ...coast.radio },
    pass: passLane(4300, 1),
  })) {
    const space = new Physics()
    const t = new Traffic(space)
    const unit = t.patrols[OFFICERS]
    const deploy = () => {
      unit.active = false
      t.deploy(unit, 5, p, p)
      assert.ok(unit.active, name + ' / no police car')
      return { x: unit.x, z: unit.z, yaw: unit.yaw }
    }
    const spot = deploy()
    const pose = { ...local(spot, 0, 12.5), yaw: spot.yaw }
    const car = space.actor('car', pose, 0, 8)
    assert.ok(distance(deploy(), spot) < 0.1, name + ' / a standing car is no danger')
    const v = forward(spot.yaw, 17)
    car.body.setLinearVelocity({ x: v.x, y: v.z })
    assert.ok(distance(deploy(), spot) > 4, name + ' / in front of a moving car')
    // The same car in the opposite lane, or already past, changes nothing.
    car.place({ ...local(spot, -5, 12.5), yaw: spot.yaw })
    car.body.setLinearVelocity({ x: v.x, y: v.z })
    assert.ok(distance(deploy(), spot) < 0.1, name + ' / a car in another lane')
  }
})
