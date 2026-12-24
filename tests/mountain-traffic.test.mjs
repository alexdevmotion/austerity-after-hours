import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mountainGrade, mountainParking, terraceParking } from '../src/carpati/motoring.ts'
import { passLane, passSpeed, passVisible } from '../src/carpati/motoring/course.ts'
import { mountainStart } from '../src/carpati/places.ts'
import { passAt, passLength, nearestPass, terraces, tunnel } from '../src/carpati/terrain.ts'
import { Gearbox } from '../src/dynamics/gearbox.ts'
import { pull, uphillPull } from '../src/dynamics/pull.ts'
import { specFor } from '../src/dynamics/specs.ts'
import { Dacia1310, vehicles } from '../src/fleet.ts'
import { doorClear, Powertrain } from '../src/motor.ts'
import { Physics } from '../src/physics.ts'
import { civilianSpeed, followPass, passObstacle } from '../src/streets/pass-drive.ts'
import { Traffic } from '../src/streets/traffic.ts'
import { offCamera } from '../src/streets/visibility.ts'
import { boardingPlaces } from '../src/transit-stops.ts'
import { distance, forward } from '../src/world.ts'

const dt = 1 / 60,
  noop = () => {}
function speed(a, v) {
  const b = forward(a.yaw, v)
  a.body.setLinearVelocity({ x: b.x, y: b.z })
}
const trafficCars = (t) => t.cars.map((c) => c.actor).filter((a) => a.active && !a.reserved)

test('Gravity follows the nose of the vehicle. Level ground retains the city drivetrain for every registration', () => {
  const p = new Physics(),
    keys = new Set(['ArrowUp'])
  const up = passLane(720, 1),
    down = { ...up, yaw: up.yaw + Math.PI }
  assert.ok(mountainGrade(up) > 0.08)
  assert.ok(Math.abs(mountainGrade(up) + mountainGrade(down)) < 1e-8)
  const flat = passAt(340, 2.4)
  assert.equal(mountainGrade(flat), 0)
  for (const [style, vehicle] of vehicles.entries()) {
    const a = p.actor(style ? 'car' : 'dacia', flat, 0, style)
    // Hold the car on one piece of road for a second and read what it gained
    // from a rolling start: the first tick of a launch is all clutch.
    let spun = 0
    const acceleration = (pose) => {
      const train = new Powertrain()
      spun = 0
      a.place(pose)
      speed(a, 7)
      for (let i = 0; i < 60; i++) {
        train.step(a, keys, dt, false)
        for (const w of train.chassis.wheels) spun = Math.max(spun, w.slip)
        p.step(dt)
        a.body.setTransform({ x: pose.x, y: pose.z }, -pose.yaw)
        a.sync()
      }
      return a.longitudinal - 7
    }
    const level = acceleration(flat)
    const city = acceleration({ x: 2, z: 60, yaw: 0 })
    // The drivetrain is the same. Only a car that spins its wheels can tell the
    // damp tarmac up here from the dry road in town.
    const same = spun > 0.4 ? city > level && city < level + 0.5 : Math.abs(city - level) < 0.1
    assert.ok(same, vehicle.name + ' changed level acceleration ' + (city - level) + ' slip ' + spun)
    assert.ok(acceleration(up) < level - 0.76, vehicle.name + ' uphill')
    assert.ok(acceleration(down) > level + 0.1, vehicle.name + ' downhill ' + (acceleration(down) - level))
    a.active = false
  }
})

test('A loaded uphill shift briefly unloads the driven wheels. A car already at speed enters the correct gear', () => {
  const spec = specFor(Dacia1310)
  const gate = spec.gates[0]
  const box = new Gearbox()
  for (let i = 0; i < 120; i++) box.step(spec, Math.min(gate - 0.4, i * 0.1), 1, false, dt)
  assert.equal(box.gear, 1)
  assert.equal(box.clutch, 1)
  let least = 1
  for (let i = 0; i < 40; i++) {
    box.step(spec, gate + 0.4, 1, false, dt)
    least = Math.min(least, box.clutch)
  }
  assert.equal(box.gear, 2)
  assert.ok(least < 0.1 && box.clutch === 1, 'the change ends')
  box.step(spec, 2, 1, true, dt)
  assert.equal(box.gear, -1)
  const rolling = new Gearbox()
  rolling.step(spec, 34, 1, false, dt)
  assert.equal(rolling.gear, spec.engine.shifts.length + 1)
  assert.equal(rolling.clutch, 1)
  // The steepest ramp takes speed off a car that arrives flat out.
  assert.ok(pull(Dacia1310, 34) < uphillPull(Dacia1310, 0.08))
  // Every vehicle in the garage can still pull away on it.
  for (const [style, vehicle] of vehicles.entries())
    assert.ok(pull(style, 1) > uphillPull(style, 0.08) + 0.2, vehicle.name)
})

test('Turnouts keep the footpath clear, the gate bus has a reachable pickup and the shoulder always offers both directions', () => {
  const space = new Physics(),
    hero = space.actor('hero'),
    car = space.actor('car', undefined, 0, 10)
  for (const id of Object.keys(terraces)) {
    const bays = terraceParking(id),
      t = terraces[id]
    assert.equal(bays.length, 12)
    if (id === 'gate') assert.ok(distance(bays[0], mountainStart.car) < 1e-8)
    for (const b of bays) {
      const cross = (b.x - t.x) * Math.cos(t.yaw) - (b.z - t.z) * Math.sin(t.yaw)
      assert.ok(Math.abs(cross) > 4.99)
      assert.ok(space.canSpawn(car, b))
      assert.ok([-1, 1].every((side) => doorClear(space, hero, car, side, { pose: b })))
    }
  }
  const stop = boardingPlaces.find((p) => p.key === 'pass')
  const near = mountainParking(stop)
  assert.ok(distance(stop, near[0]) < 5.4)
  for (const side of [-1, 1]) {
    const here = passAt(5420, side * 6.4)
    const [b] = mountainParking(here)
    const axis = nearestPass(b.x, b.z)
    assert.ok(Math.abs(axis.right - side * 5.61) < 0.04)
    assert.ok(Math.cos(axis.yaw - b.yaw) * side > 0.99)
  }
})

test('A turnout has two occupied cars, two streams and walking pairs. A timed ascent leaves its racing lane free', () => {
  const p = new Physics(),
    t = new Traffic(p),
    hero = p.actor('hero', mountainStart.hero)
  const trial = (at, rally) => {
    t.reset(true)
    hero.reset(at)
    const first = []
    for (let i = 0; i < 720; i++) {
      t.update(dt, i * dt, hero, 0, false, noop, undefined, false, hero.yaw, undefined, true, rally)
      const hits = p.step(dt)
      assert.equal(hits.length, 0)
      const moving = trafficCars(t).filter((a) => a.speed > 0.25)
      if (!i) first.push(...moving)
      if (rally) {
        assert.ok(moving.length <= 1)
        for (const a of moving) assert.ok(nearestPass(a.x, a.z).right < 0)
      }
      for (const a of moving) {
        const q = nearestPass(a.x, a.z)
        assert.ok(Math.abs(Math.abs(q.right) - 2.4) < 0.42)
        assert.ok(Math.cos(q.yaw - a.yaw) * q.right > 1.8)
      }
      for (const { actor: a } of t.walkers) {
        if (!a.active) continue
        const side = Math.abs(nearestPass(a.x, a.z).right)
        assert.ok(side > 6 && side < 7.7)
      }
    }
    return first
  }
  assert.equal(trial(mountainStart.hero, false).length, 4)
  const parked = trafficCars(t).filter((a) => a.speed < 0.25)
  assert.equal(parked.length, 2)
  assert.ok(parked.every((a) => [-1, 1].every((side) => doorClear(p, hero, a, side, { pair: true }))))
  assert.equal(t.walkers.filter((w) => w.actor.active).length, 4)
  assert.equal(trial(passAt(400, 3.18), true).length, 1)
  assert.equal(trial(passAt(tunnel.start + 60, 6.45), false).length, 4)
  assert.equal(t.walkers.filter((w) => w.actor.active).length, 0)
})

test('On a clear straight a driver waits for distant oncoming traffic, then pulls round a stopped car. No passing an open door, walker or blind bend', () => {
  const run = (s, mode) => {
    const p = new Physics(),
      t = new Traffic(p)
    const obstacle = p.actor(mode === 'walker' ? 'hero' : 'dacia', passLane(s + 42, 1))
    const cars = t.cars.slice(0, mode === 'traffic' ? 2 : 1)
    const paths = cars.map(({ actor: a }, i) => {
      const dir = i ? -1 : 1
      a.reset(passLane(s + (i ? 104 : 0), dir))
      speed(a, passSpeed(s, dir, i ? 18 : 16))
      return { dir, until: -Infinity, yielding: 0 }
    })
    let stopped = false
    for (let i = 0; i < 900; i++) {
      for (const [j, c] of cars.entries()) {
        const here = nearestPass(c.actor.x, c.actor.z),
          path = paths[j]
        civilianSpeed(
          p,
          c,
          path,
          here,
          obstacle,
          passSpeed(here.s, path.dir, j ? 18 : 16),
          dt,
          mode === 'door' ? obstacle : undefined
        )
      }
      assert.equal(p.step(dt).length, 0)
      if (cars[0].actor.speed < 0.25) stopped = true
    }
    assert.ok(stopped)
    return nearestPass(cars[0].actor.x, cars[0].actor.z).s - s
  }
  assert.ok(run(1750, 'traffic') > 90)
  for (const [s, mode] of [
    [1750, 'door'],
    [1750, 'walker'],
    [4420, 'tunnel'],
    [5435, 'bend'],
  ])
    assert.ok(run(s, mode) < 38)
})

test('A mountain patrol approaches off-camera. Losing sight behind a crest leads to a local search, then reacquisition', () => {
  const p = new Physics(),
    t = new Traffic(p),
    car = p.actor('dacia', passLane(300, 1))
  for (const s of [480, 4300, 5660, 8160])
    for (const dir of [1, -1]) {
      const target = passLane(s, dir)
      for (const [index, a] of t.patrols.slice(0, 9).entries()) {
        t.deploy(a, index, target, target)
        assert.ok(a.active)
        assert.ok(offCamera(target, a, a.motor))
        const here = nearestPass(a.x, a.z)
        assert.ok(here.distance < 7.1)
        if (a.motor) assert.ok(Math.cos(a.yaw - here.yaw) * here.right > 2.25)
      }
      t.reset(true)
    }
  const a = t.patrols[7]
  a.reset(passLane(232, 1))
  assert.ok(!passVisible(a, car))
  const d = t.dispatch
  d.units.push(a)
  for (let i = 0; i < 240; i++) d.update(car, 4, dt, i * dt)
  assert.ok(d.searching)
  const fix = d.target(a, car, 0)
  assert.ok(distance(fix, car) < 45 && nearestPass(fix.x, fix.z).distance < 2.6)
  car.place(passLane(252, 1))
  for (let i = 0; i < 10; i++) d.update(car, 4, dt, 4 + i * dt)
  assert.equal(d.searching, false)
  assert.ok(d.target(a, car, 0) === car)
})

test('A yielding driver waits for both the cruiser and its following van before rejoining the road', () => {
  const p = new Physics(),
    t = new Traffic(p)
  const c = t.cars[10],
    a = c.actor
  const units = [t.patrols[7], t.patrols[4]]
  a.reset(passLane(8150, -1))
  speed(a, 14)
  for (const [i, b] of units.entries()) {
    b.reset(passLane(8169 + i * 18, -1))
    speed(b, 18)
  }
  const path = { dir: -1, until: -Infinity, yielding: 0 }
  let verge = 0
  for (let i = 0; i < 660; i++) {
    const q = nearestPass(a.x, a.z)
    civilianSpeed(p, c, path, q, units[0], passSpeed(q.s, -1, 14.4), dt, undefined, units[0])
    for (const b of units) {
      const axis = nearestPass(b.x, b.z)
      const hit = passObstacle(p, b, axis, -1, 2.4)
      followPass(b, axis, -1, 2.4, Math.min(18, hit?.speed ?? 18), dt, true)
    }
    assert.equal(p.step(dt).length, 0)
    verge = Math.max(verge, -q.right)
  }
  const q = nearestPass(a.x, a.z)
  assert.ok(verge > 4.65 && Math.abs(q.right + 2.4) < 0.15)
  assert.ok(units.every((b) => nearestPass(b.x, b.z).s < q.s - 20))
})

test('Cars from both bridges follow their own city lane beyond the quayside junction without resetting', () => {
  for (const dir of [-1, 1]) {
    const p = new Physics(),
      t = new Traffic(p)
    const hero = p.actor('hero', passLane(dir < 0 ? 35 : passLength - 35, dir, 6.32))
    t.update(dt, 0, hero, 0, false, noop)
    const car = trafficCars(t).find((a) => Math.cos(a.yaw - hero.yaw) > 0.8 && distance(a, hero) < 70)
    assert.ok(car)
    for (let i = 1; i < 660; i++) {
      t.update(dt, i * dt, hero, 0, false, noop)
      const before = { x: car.x, z: car.z }
      p.step(dt)
      assert.ok(car.active && distance(before, car) < 0.34)
    }
    assert.ok((dir < 0 ? car.z : car.x) > -380)
    assert.ok(Math.abs((dir < 0 ? car.x : car.z) + 984 - 2.5 * dir) < 0.2)
  }
})
