import { test } from 'node:test'
import assert from 'node:assert/strict'
import { vehicles } from '../src/fleet.ts'
import { Simulation } from '../src/simulation.ts'
import { distance, garage, local } from '../src/world.ts'
import { doorClear, doorPoint } from '../src/motor.ts'
import { CameraArm } from '../src/render/camera-arm.ts'

function scenario(style = 4, side = 1, yaw = 0) {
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
  const pose = { x: 2, z: 35, yaw, style }
  g.hero.place({ ...doorPoint(pose, side), yaw })
  g.syncStory()
  frames(1)
  const car = traffic.cars[style - 1].actor
  car.reset(pose)
  return { g, car, traffic, frames }
}

test('Every occupied vehicle uses a single left door from either approach, including rotated truck cabs', () => {
  for (let style = 1; style < vehicles.length; style++)
    for (const side of [-1, 1]) {
      const { g, car, traffic, frames } = scenario(style, side, side < 0 ? 0.69 : 0)
      const v = vehicles[style]
      assert.equal(g.availableCar, car)
      assert.equal(g.prompt(), 'F|Take ' + v.name)
      g.vehicle(new Set(['ArrowRight']))
      const pull = traffic.takeover,
        driver = pull.person
      assert.ok(!driver.active && g.hero.active)
      assert.equal(g.transfer.side, -1)
      if (side > 0) assert.ok(g.transfer.path.length >= 3)
      let walking = 0
      while (g.transfer?.approaching && walking++ < 280) {
        assert.equal(g.state.stars, 0)
        assert.equal(g.car, g.dacia)
        assert.equal(g.transfer.opening, 0)
        assert.equal(pull.driver().seat, 1)
        assert.ok(distance(pull.driver(), local(car, -v.seatX, v.seatZ)) < 0.001)
        frames(1)
      }
      assert.ok(walking < 280 && !g.hero.active, v.name + ' did not reach the door')
      assert.ok(distance(g.hero, doorPoint(car, -1)) < 0.15)
      assert.equal(g.state.stars, 2)
      assert.ok(car.body.getFixtureList().getNext())
      let previous = pull.driver(),
        moving = 0
      for (let i = 0; i < 160 && traffic.takeover; i++) {
        assert.equal(g.state.style, 0)
        assert.ok(!driver.active && !g.state.driving)
        frames(1, 'ArrowUp')
        assert.ok(car.speed < 0.01)
        if (!pull.phase) continue
        assert.equal(g.transfer.opening, -1)
        const p = pull.driver(),
          q = pull.hero(g.transfer)
        assert.ok(distance(p, q) > 0.68, v.name + ' bodies overlap')
        assert.ok(distance(p, previous) < 0.075 && Math.abs(p.y - previous.y) < 0.07, v.name + ' driver jumped')
        if (p.seat < 1 && p.seat > 0) moving++
        previous = p
      }
      assert.ok(moving >= 29)
      assert.equal(traffic.takeover, null)
      assert.ok(driver.active && driver.panic > 0 && driver.speed > 0)
      assert.ok(distance(driver, previous) < 0.05)
      assert.ok(g.space.fitsPerson(driver, 0, driver))
      assert.ok(!g.state.driving && g.car === car && car.reserved)
      assert.equal(g.state.style, style)
      assert.equal(g.transfer.opening, -1)
      frames(v.heavy ? 70 : 50)
      assert.ok(g.state.driving && !g.transfer && !g.hero.active)
      assert.equal(car.body.getFixtureList().getNext(), null)
      assert.ok(distance(driver, doorPoint(car, -1)) > 2.8)
      const sequence = g.events.filter((e) => e.type === 'action').map((e) => e.kind)
      assert.deepEqual(sequence, ['doorOpen', 'scuffle', 'land', 'doorShut'])
      assert.ok(distance(g.dacia, garage) < 0.1)
    }
})

test('The automatic walk around the Tico stays in view between queued vehicles', () => {
  for (const style of [14, 9]) {
    const { g, car, frames } = scenario(7, 1, 0.62)
    const gap = 1.25
    const rear = local(car, 0, (car.d + vehicles[style].d) / 2 + gap)
    g.space.actor('car', { ...rear, yaw: car.yaw }, 0, style)
    g.viewYaw = car.yaw + Math.PI / 2
    g.vehicle()
    assert.ok(g.transfer?.detour)
    const arm = new CameraArm()
    let pitch = g.pitch,
      peak = pitch
    for (let i = 0; i < 220 && g.transfer?.approaching; i++) {
      frames(1)
      if (!g.transfer?.approaching) break
      const eye = arm.resolve(
        g.space,
        {
          ...g.player,
          yaw: g.viewYaw,
          pitch: g.pitch,
          shoulder: 0.43 * Math.cos(g.pitch),
          y: 1.51,
          back: 3.41,
          floor: 0,
          vehicle: null,
          follow: false,
        },
        1 / 60
      )
      assert.ok(eye.clearance > 0.67, vehicles[style].name + ' pushed the camera into Ilie')
      assert.ok(Math.abs(eye.pitch - pitch) < 0.046)
      pitch = eye.pitch
      peak = Math.max(peak, pitch)
    }
    assert.ok(g.traffic.takeover && !g.transfer.approaching && peak > 0.7 && pitch < peak)
  }
})

test('The driver stays in the car if Ilie cancels or the approach is cut off', () => {
  for (const stop of ['cancel', 'blocked', 'moving']) {
    const { g, car, traffic, frames } = scenario()
    g.vehicle()
    frames(14)
    assert.ok(traffic.takeover && car.reserved)
    assert.equal(g.prompt(), 'F|Cancel entry')
    assert.equal(g.state.style, 0)
    assert.equal(g.state.original, null)
    if (stop === 'cancel') g.vehicle()
    else {
      if (stop === 'blocked') g.space.wall({ ...g.transfer.path[0], w: 1.1, d: 1.1 })
      else car.body.setLinearVelocity({ x: 0, y: 6 })
      frames(stop === 'blocked' ? 200 : 1)
    }
    assert.ok(!g.transfer && !traffic.takeover && !car.reserved && g.hero.active)
    assert.equal(g.car, g.dacia)
    assert.equal(g.state.stars, 0)
    assert.ok(!g.events.some((e) => e.type === 'action'))
    assert.equal(car.body.getFixtureList().getNext(), null)
  }
})

test('The passenger door may be against a wall during a takeover, but the left landing must be clear', () => {
  const { g, car, traffic, frames } = scenario(3, -1, -1.73)
  g.space.wall({ ...doorPoint(car, 1), w: 0.34, d: 0.36 })
  const block = g.space.wall({ ...local(car, -1.5, 1.11), w: 0.25, d: 0.27 })
  assert.ok(doorClear(g.space, g.hero, car, -1))
  g.vehicle()
  assert.ok(!traffic.takeover && !g.transfer && !car.reserved)
  assert.match(g.toast, /driver.*blocked/i)
  block.active = false
  g.vehicle()
  assert.equal(g.transfer.side, -1)
  frames(155)
  assert.ok(g.state.driving && g.car === car && !traffic.takeover)
})

test('Taking a vehicle is available from the outset and only loading the server advances the opening mission', () => {
  for (const stage of ['brief', 'server', 'load', 'escape']) {
    const { g, car, frames } = scenario(3, -1)
    car.place({ x: -260, z: 200, yaw: 0 })
    g.hero.place(doorPoint(car, -1))
    g.state.stage = stage
    g.syncStory()
    g.vehicle()
    assert.ok(g.transfer?.entering && g.car === g.dacia)
    frames(149)
    assert.ok(g.car === car && g.state.driving)
    assert.equal(g.state.stage, stage === 'load' || stage === 'escape' ? 'escape' : stage)
    g.load(JSON.stringify(g.state))
    assert.ok(g.car === car && g.state.driving && g.state.original)
  }
})

test('Fast traffic passes, and a blocked driver door triggers a passenger-side pull', () => {
  const { g, car, traffic, frames } = scenario()
  g.state.stage = 'free'
  car.body.setLinearVelocity({ x: 0, y: -18 })
  g.vehicle()
  assert.ok(!traffic.takeover && !g.transfer)
  car.body.setLinearVelocity({ x: 0, y: 0 })
  g.space.wall({ ...doorPoint(car, -1), w: 0.32, d: 0.47 })
  g.vehicle()
  assert.equal(traffic.takeover?.side, 1)
  assert.equal(g.transfer?.side, 1)
  assert.equal(g.state.stars, 0)
  const { person } = traffic.takeover
  frames(165)
  assert.ok(person.active && g.state.driving && g.car === car)
  assert.ok(person.x > car.x)
})

test('A driver keeps the same body across cancellation and re-approach without removing a bystander', () => {
  const { g, car, traffic, frames } = scenario()
  traffic.walkers.forEach(({ actor }, i) => actor.reset({ x: 10 + (i % 8), z: 30 + Math.floor(i / 8), yaw: 0 }))
  g.vehicle()
  const driver = traffic.takeover.person
  assert.ok(traffic.walkers.every(({ actor }) => actor.active && actor !== driver))
  g.vehicle()
  assert.ok(!driver.active && !traffic.takeover)
  g.vehicle()
  assert.equal(traffic.takeover.person, driver)
  frames(165)
  assert.ok(traffic.takeover?.phase > 0 && !g.hero.active)
  g.load(null)
  assert.equal(traffic.takeover, null)
  assert.ok(g.hero.active && !driver.active && !car.reserved)
  assert.equal(car.body.getFixtureList().getNext(), null)
})

test('Cancelling an empty-car approach keeps the previous vehicle and its panel damage through a reload', () => {
  const { g, car, frames } = scenario(4, -1)
  g.vehicle()
  frames(155)
  g.damageVehicle(car, local(car, -0.8, 0), 0.4)
  g.vehicle()
  frames(80)
  g.hero.place(local(g.dacia, 2.4, 1))
  frames(1)
  g.vehicle()
  assert.equal(g.doorCar, g.dacia)
  assert.equal(g.transfer.side, 1)
  frames(3)
  g.vehicle()
  assert.ok(!g.transfer && g.car === car && g.doorCar === car)
  g.load(JSON.stringify(g.state))
  assert.equal(g.state.style, 4)
  assert.equal(g.car.damage.left, 0.4)
  assert.ok(g.state.original && g.hero.active)
  g.vehicle()
  frames(115)
  assert.ok(g.state.driving && g.car === g.dacia)
})
test('A side impact during the handoff does not eject a civilian or steal control from the wrong car', () => {
  const { g, car, traffic, frames } = scenario(4, -1)
  g.vehicle()
  frames(53)
  assert.ok(traffic.takeover.phase > 0.4 && !g.hero.active)
  const retry = JSON.stringify(g.state)
  car.body.setLinearVelocity({ x: 6, y: -4 })
  frames(2)
  assert.equal(traffic.takeover, null)
  assert.equal(g.transfer, null)
  assert.equal(g.car, g.dacia)
  assert.equal(car.reserved, false)
  assert.equal(car.body.getFixtureList().getNext(), null)
  assert.ok(g.hero.active && !g.state.driving)
  assert.ok(g.space.fitsPerson(g.hero, 0, g.hero))
  g.load(retry)
  assert.ok(g.hero.active && g.car === g.dacia && !car.reserved)
})

test('After release the driver stays out, even if an impact interrupts entry. Re-entry uses the nearest door', () => {
  const { g, car, traffic, frames } = scenario(4, -1)
  g.vehicle()
  const { person } = traffic.takeover
  frames(103)
  assert.ok(person.active && !traffic.takeover && g.transfer)
  car.body.setLinearVelocity({ x: 5, y: 0 })
  frames(1)
  assert.ok(g.hero.active && !g.transfer && car.reserved && g.car === car)
  assert.ok(person.active && person.panic)
  car.place(car)
  g.hero.place(doorPoint(car, 1))
  g.vehicle()
  assert.equal(g.transfer.side, 1)
  assert.ok(!traffic.takeover)
  frames(78)
  assert.ok(g.state.driving && g.car === car)
  assert.equal(g.events.filter((e) => e.kind === 'scuffle').length, 1)
  frames(65, 'ArrowUp')
  assert.ok(g.speed > 8)
  assert.ok(car.z < 30.2)
})
test('A late collision keeps both people on the pavement, clear of the closing door', () => {
  for (const style of [7, 9, 21]) {
    const { g, car, traffic, frames } = scenario(style, -1, 0.53)
    g.vehicle()
    const pull = traffic.takeover
    for (let i = 0; pull.phase < 0.94 && i < 160; i++) frames(1)
    assert.ok(pull.grounded && pull.phase < 1)
    const at = pull.driver()
    car.body.setLinearVelocity({ x: 5, y: -3 })
    frames(1)
    assert.ok(!traffic.takeover && !g.transfer && !g.state.driving)
    assert.ok(car.reserved && g.car === car && g.hero.active)
    assert.ok(pull.person.active && pull.person.panic > 0)
    assert.ok(distance(pull.person, at) < 0.08 && distance(pull.person, g.hero) > 0.7)
    assert.equal(car.body.getFixtureList().getNext(), null)
  }
})
test('Checkpoints restore the current street car and the yellow Dacia with independent panel damage', () => {
  const { g, car, frames } = scenario(3)
  g.damageVehicle(g.dacia, { x: g.dacia.x + 0.88, z: g.dacia.z }, 0.35)
  g.vehicle()
  frames(286)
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

test('E loads the server in the marked vehicle even while F targets a passing car', () => {
  for (const entry of ['E', 'F']) {
    const { g, car, traffic } = scenario(4)
    g.state.stage = 'load'
    g.state.stars = 1
    const position = { x: g.hero.x + 2.35, z: g.hero.z, yaw: 0 }
    g.dacia.place(position)
    Object.assign(g.state.car, position)
    Object.assign(g.state.hero, { x: g.hero.x, z: g.hero.z, yaw: 0 })
    g.viewYaw = Math.PI / 2
    assert.equal(g.availableCar, car)
    assert.equal(g.prompt(), 'E|Load server & drive')
    if (entry === 'E') {
      g.interact()
      assert.equal(g.transfer?.target, g.dacia)
      assert.equal(traffic.takeover, null)
    } else {
      g.vehicle()
      assert.equal(g.transfer?.target, car)
      assert.ok(traffic.takeover)
    }
  }
})
