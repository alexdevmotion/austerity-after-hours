import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { passLane } from '../src/carpati/motoring/course.ts'
import { nearestPass, passAt } from '../src/carpati/terrain.ts'
import { PlayerKeys } from '../src/controller/input.ts'
import { DaciaRally, ministryVan, vanStyle, vehicles } from '../src/fleet.ts'
import { cornerRate, Powertrain } from '../src/motor.ts'
import { Physics } from '../src/physics.ts'
import { lineProtection } from '../src/render/carpati/land/safety.ts'
import { Simulation } from '../src/simulation.ts'
import { angle, clamp, forward } from '../src/world.ts'

const dt = 1 / 60

test('Tyre grip, braking and loose shoulders still limit a fast corner', () => {
  assert.equal(cornerRate(0.3, 8, 8, false, 0), 0.3)
  const asphalt = cornerRate(1, 40, 8, false, 0)
  assert.ok(asphalt > 0.8 && asphalt < 1)
  assert.ok(cornerRate(1, 40, 8, true, 0) < asphalt)
  assert.ok(cornerRate(1, 40, 8, false, 1) < asphalt)
  assert.ok(cornerRate(1, 40, 6.4, false, 0) < asphalt)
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
      return { yaw, settled: angle(start.yaw - car.yaw), residual: car.body.getAngularVelocity() / rate }
    }

    const pass = run(1)
    const city = run(1, 24, { x: 10, z: 105, yaw: 0 })
    assert.ok(pass.yaw > 0.12 && pass.yaw < 0.32, spec.name + ' full lock')
    assert.ok(Math.abs(city.yaw - pass.yaw) < 0.01, spec.name + ' steering cliff')
    assert.ok(Math.abs(run(0.5).yaw / pass.yaw - 0.5) < 0.03, spec.name + ' half lock')
    assert.ok(Math.abs(run(-1).yaw + pass.yaw) < 0.01, spec.name + ' left turn')
    assert.ok(Math.abs(pass.residual) < 0.3, spec.name + ' still turning after 200 ms')
    const tap = run(1, 6)
    assert.ok(tap.settled > 0.025 && tap.settled < 0.09, spec.name + ' 100 ms tap')
  }
})

// Hold each decision for 100 ms. Follow only the next stretch of road,
// without slowing for individual bends or changing the chassis directly.
for (const analog of [false, true]) {
  test('Climb to Bâlea Lac at 110 km/h on ' + (analog ? 'stick and triggers' : 'arrow keys'), () => {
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
    for (let i = 0; i < 115 * 60 && !rally.finished; i++) {
      const car = g.car
      const p = nearestPass(car.x, car.z)
      assert.ok(Math.abs(p.right - 2.4) < 1.65, 'left the lane at ' + Math.round(p.s) + ' m')
      assert.ok(Math.abs(angle(g.viewYaw - car.yaw)) < 0.17, 'camera lag at ' + Math.round(p.s) + ' m')
      if (i % 6 === 0) {
        const target = passLane(p.s + clamp(3.1 + car.speed * 0.51, 6, 16), 1)
        const yaw = Math.atan2(car.x - target.x, car.z - target.z)
        const turn = angle(yaw - car.yaw + car.body.getAngularVelocity() * 0.08 + g.steer * 0.05)
        keys.clear()
        if (analog) {
          keys.x = clamp(-turn * 9, -1, 1)
          keys.z = clamp(31.5 - car.speed, -1, 1)
        } else {
          if (Math.abs(turn) > 0.035) keys.add(turn > 0 ? 'ArrowLeft' : 'ArrowRight')
          if (car.speed < 30.82) keys.add('ArrowUp')
          else if (car.speed > 31.6) keys.add('ArrowDown')
        }
      }
      g.step(keys, dt)
    }
    assert.ok(rally.finished && !rally.penalty && g.car.hp === 100)
    assert.ok((rally.end - rally.start) / rally.seconds > 30)
  })
}
