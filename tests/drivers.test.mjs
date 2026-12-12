import { test } from 'node:test'
import assert from 'node:assert/strict'
import { vehicles } from '../src/fleet.ts'
import { Simulation } from '../src/simulation.ts'
import { distance, garage } from '../src/world.ts'
import { doorPoint } from '../src/motor.ts'

function scenario(style = 4, side = 1) {
  const g = new Simulation(
    [],
    () => {},
    () => {}
  )
  g.load(null)
  const { traffic } = g
  const frames = (n, ...codes) => {
    const input = new Set(codes)
    for (let i = 0; i < n; i++) g.step(input, 1 / 60)
  }
  g.state.stage = 'alex'
  g.hero.place({ x: 2 + side * 1.62, z: 35.5, yaw: 0 })
  g.syncStory()
  frames(1)
  const car = traffic.cars[style - 1].actor
  car.reset({ x: 2, z: 35, yaw: 0 })
  return { g, car, traffic, frames }
}

test('A stopped street driver leaves before boarding. Both sides work and the car drives on arrows', () => {
  for (const [style, side] of [
    [4, 1],
    [7, -1],
    [6, -1],
  ]) {
    const { g, car, traffic, frames } = scenario(style, side)
    assert.equal(g.availableCar, car)
    assert.equal(g.prompt(), 'F|Take ' + vehicles[style].name)
    g.vehicle()
    assert.equal(g.state.stars, 2)
    assert.equal(g.state.style, style)
    const driver = traffic.leaving.person
    assert.ok(!driver.active && g.hero.active)
    assert.equal(traffic.leaving.exit.side, -side)
    assert.equal(g.transfer.side, side)
    frames(30, 'ArrowUp')
    assert.ok(traffic.leaving.exit.opening * side < -0.95)
    assert.ok(!g.state.driving && g.transfer.approaching && car.speed < 0.01)
    frames(30)
    assert.equal(traffic.leaving, null)
    assert.ok(driver.active && driver.panic > 0 && distance(driver, g.hero) > 2.2)
    assert.ok(distance(driver, doorPoint(car, -side)) < 0.32)
    frames(95)
    assert.ok(g.state.driving && g.car === car && g.car.reserved)
    frames(65, 'ArrowUp')
    assert.ok(g.speed > 8)
    assert.ok(car.z < 30.2)
    assert.ok(distance(g.dacia, garage) < 0.1)
    assert.equal(g.hero.active, false)
  }
})

test('Street traffic cannot bypass the server run or be boarded while moving', () => {
  const { g, car, traffic } = scenario()
  for (const stage of ['brief', 'server', 'load', 'escape']) {
    g.state.stage = stage
    g.vehicle()
    assert.equal(g.transfer, null)
    assert.equal(g.car, g.dacia)
  }
  g.state.stage = 'free'
  car.body.setLinearVelocity({ x: 0, y: -9 })
  g.vehicle()
  assert.equal(traffic.leaving, null)
  assert.equal(g.transfer, null)
  car.body.setLinearVelocity({ x: 0, y: 0 })
  g.space.wall({ ...doorPoint(car, -1), w: 0.32, d: 0.47 })
  g.vehicle()
  assert.equal(traffic.leaving, null)
  assert.equal(g.transfer, null)
  assert.equal(g.state.stars, 0)
  assert.equal(car.reserved, false)
})
test('A side impact during the handoff does not eject a civilian or steal control from the wrong car', () => {
  const { g, car, traffic, frames } = scenario()
  g.vehicle()
  frames(18)
  assert.ok(traffic.leaving)
  car.body.setLinearVelocity({ x: 6, y: -4 })
  frames(2)
  assert.equal(traffic.leaving, null)
  assert.equal(g.transfer, null)
  assert.equal(g.car, g.dacia)
  assert.equal(car.reserved, false)
  assert.equal(car.body.getFixtureList().getNext(), null)
  assert.ok(g.hero.active && !g.state.driving)
})
test('Checkpoints restore the current street car and the yellow Dacia with independent panel damage', () => {
  const { g, car, frames } = scenario(3)
  g.damageVehicle(g.dacia, { x: g.dacia.x + 0.88, z: g.dacia.z }, 0.35)
  g.vehicle()
  frames(160)
  assert.ok(g.state.driving)
  g.damageVehicle(car, { x: car.x, z: car.z - 2 }, 0.48)
  const position = { ...g.state.car }
  const restored = new Simulation(
    [],
    () => {},
    () => {}
  )
  restored.load(JSON.stringify(g.state))
  assert.equal(restored.state.driving, true)
  assert.equal(restored.state.style, 3)
  assert.ok(restored.car.reserved && restored.car !== restored.dacia)
  assert.ok(distance(restored.car, position) < 0.01)
  assert.ok(distance(restored.dacia, garage) < 0.01)
  assert.equal(restored.dacia.damage.right, 0.35)
  assert.equal(restored.car.damage.front, 0.48)
  assert.equal(restored.state.integrity, car.hp)
  restored.vehicle()
  for (let i = 0; i < 80; i++) restored.step(new Set(), 1 / 60)
  assert.equal(restored.state.driving, false)
  restored.hero.place({ x: 2, z: 54 })
  restored.step(new Set(), 1 / 60)
  restored.callCar()
  assert.equal(restored.car, restored.dacia)
  assert.equal(restored.state.integrity, g.dacia.hp)
  assert.equal(restored.state.original, null)
  assert.equal(restored.state.style, 0)
})
