import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { passLane } from '../src/carpati/motoring/course.ts'
import { nearestPass, passAt } from '../src/carpati/terrain.ts'
import { PlayerKeys } from '../src/controller/input.ts'
import { DaciaRally, ministryVan, vanStyle, vehicles } from '../src/fleet.ts'
import { Powertrain } from '../src/motor.ts'
import { Physics } from '../src/physics.ts'
import { lineProtection } from '../src/render/carpati/land/safety.ts'
import { Simulation } from '../src/simulation.ts'
import { angle, clamp, forward } from '../src/world.ts'
import { chauffeur } from './chauffeur.mjs'

const dt = 1 / 60

test('Tyre grip, braking and loose shoulders still limit a fast corner', () => {
  // Metres per second of sideways speed change in a second of full lock.
  const corner = ({ speed = 26, style = 0, keys = [], rain = 0, place = { x: 2, z: 60, yaw: 0 } } = {}) => {
    const space = new Physics()
    const car = space.actor('dacia', place, 0, style)
    const v = forward(place.yaw, speed)
    car.body.setLinearVelocity({ x: v.x, y: v.z })
    const motor = new Powertrain()
    motor.rain = rain
    let turned = 0,
      last = Math.atan2(v.x, v.z)
    for (let i = 0; i < 75; i++) {
      motor.step(car, new Set(['ArrowLeft', ...keys]), dt, false)
      space.step(dt)
      // Hold the car on the same patch of ground.
      car.body.setTransform({ x: place.x, y: place.z }, car.body.getAngle())
      car.sync()
      const heading = Math.atan2(car.velocity.x, car.velocity.y)
      if (i >= 30) turned += Math.abs(angle(heading - last)) * car.speed
      last = heading
    }
    return turned / (45 * dt)
  }
  const dry = corner()
  assert.ok(dry > 5 && dry < 9, 'dry ' + dry)
  assert.ok(corner({ rain: 1 }) < dry * 0.93, 'wet')
  assert.ok(corner({ keys: ['Space'] }) < dry * 0.95, 'locked rear wheels')
  const verge = { ...passAt(500, 18), yaw: passAt(500).yaw }
  assert.ok(corner({ place: verge }) < dry * 0.85, 'grass')
  assert.ok(corner({ style: 10, speed: 20 }) < dry * 0.95, 'a lorry')
})

test('Every registration can turn at speed, trim its line and release on either side of the pass boundary', () => {
  for (const [style, spec] of [...vehicles, ministryVan].entries()) {
    function run(turn, hold = 24, start = passAt(225)) {
      const space = new Physics()
      const car = space.actor(style === vanStyle ? 'van' : 'dacia', start, 0, style)
      const v = forward(start.yaw, spec.top)
      car.body.setLinearVelocity({ x: v.x, y: v.z })
      const motor = new Powertrain()
      const keys = new PlayerKeys()
      function step(frames) {
        for (let i = 0; i < frames; i++) {
          motor.step(car, keys, dt, false)
          space.step(dt)
        }
      }
      keys.x = turn
      step(hold)
      const yaw = angle(start.yaw - car.yaw)
      const rate = car.body.getAngularVelocity()
      keys.clear()
      step(12)
      const settled = angle(start.yaw - car.yaw)
      step(24)
      return { yaw, settled, residual: car.body.getAngularVelocity() / rate }
    }

    const pass = run(1)
    const city = run(1, 24, { x: 2, z: 285, yaw: 0 })
    // Real tyres pull less than one g, so 0.4 s at top speed turns the nose
    // by a few degrees. Damp mountain tarmac may cost or give a little.
    assert.ok(pass.yaw > 0.06 && pass.yaw < 0.2, spec.name + ' full lock')
    assert.ok(Math.abs(city.yaw - pass.yaw) < 0.035, spec.name + ' steering cliff')
    // The tyre saturates: half a stick is well over half of the turn.
    const half = run(0.5).yaw / pass.yaw
    assert.ok(half > 0.5 && half < 0.9, spec.name + ' half lock ' + half)
    assert.ok(Math.abs(run(-1).yaw + pass.yaw) < 0.01, spec.name + ' left turn')
    assert.ok(
      Math.abs(city.residual) < (spec.heavy ? 0.7 : 0.5),
      spec.name + ' still turning after 600 ms ' + city.residual
    )
    const tap = run(1, 6)
    assert.ok(tap.settled > 0.025 && tap.settled < 0.09, spec.name + ' 100 ms tap')
  }
})

// Hold each decision for 100 ms and brake for the bends like a rally driver.
// The car is never slowed or steered except through its controls.
for (const analog of [false, true]) {
  test('Climb to Bâlea Lac for gold on ' + (analog ? 'stick and triggers' : 'arrow keys'), () => {
    const g = new Simulation(
      lineProtection().solids,
      () => {},
      () => {}
    )
    const keys = new PlayerKeys()
    g.driveFromGarage(DaciaRally, 'Sunset', 'pass')
    for (let i = 0; i < 5; i++) g.step(keys, dt)
    g.interact()
    g.life.mountain.launch(1, true)
    const rally = g.life.mountain.rally
    assert.ok(rally && g.state.driving)
    let s = 0
    const drive = chauffeur({ lane: (d) => passLane(s + d, 1), hold: 6, stop: 5.5 })
    for (let i = 0; i < 145 * 60 && !rally.finished; i++) {
      const car = g.car
      const p = nearestPass(car.x, car.z)
      assert.ok(Math.abs(p.right - 2.4) < 1.65, 'left the lane at ' + Math.round(p.s) + ' m')
      assert.ok(Math.abs(angle(g.viewYaw - car.yaw)) < 0.17, 'camera lag at ' + Math.round(p.s) + ' m')
      if (i % 6 === 0) {
        s = p.s
        const { turn, pace } = drive(car, keys)
        if (analog) {
          keys.clear()
          keys.x = clamp(-turn * 9, -1, 1)
          keys.z = clamp((pace - car.speed) * 0.7, -1, 1)
        }
      }
      g.step(keys, dt)
    }
    assert.ok(rally.finished && !rally.penalty && g.car.hp === 100)
    assert.ok(rally.seconds < rally.course.gold, 'took ' + rally.seconds)
  })
}
