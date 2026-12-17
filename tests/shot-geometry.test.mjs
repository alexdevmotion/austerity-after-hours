import { test } from 'node:test'
import assert from 'node:assert/strict'
import { discharge, devices, weapons } from '../src/combat/arsenal.ts'
import { Dacia1310, Estafette, Tourist, vehicles } from '../src/fleet.ts'
import { Physics } from '../src/physics.ts'
import { Simulation } from '../src/simulation.ts'
import { local } from '../src/world.ts'

const noop = () => {}
const at = (car, x, y, z) => ({ ...local(car, x, z), y })
const shoot = (space, start, end, pad = 0.045) => space.trace(start, end, 0, noop, pad, 'shot')

test('The AFI Pulse ray clears the cruiser bonnet while the movement volume remains solid', () => {
  // Reticle and character capsule at the two-shot first-person AFI replay.
  const space = new Physics()
  const car = space.actor('car', { x: -294.4, z: 231.8, yaw: Math.PI - 0.145 }, 0, 8)
  const eye = { x: -293.028, y: 1.644, z: 231.758 }
  const hand = { x: -293.0074, y: 1.43, z: 231.7103 }
  const end = { x: -321.9602, y: -10.1451, z: 298.8397 }
  for (const [from, pad] of [
    [eye, 0.018],
    [hand, 0.045],
  ]) {
    assert.ok(space.trace(from, end, 0, noop, pad).actor === car)
    assert.ok(!shoot(space, from, end, pad).actor)
  }
  // An actual obstacle farther along the ray must still be found.
  const wall = space.wall({ x: -296.1, z: 239, w: 4, d: 0.24, height: 3 })
  assert.ok(shoot(space, eye, end).actor === wall)
})

test('Shots over the bonnet and boot can still enter the sloping glass in either direction', () => {
  for (const yaw of [0, Math.PI / 2, -0.81, 2.4]) {
    const space = new Physics()
    const car = space.actor('car', { x: 61, z: -48, yaw }, 0, 8)
    const side = (z, y) => shoot(space, at(car, -3, y, z), at(car, 3, y, z)).actor
    for (const z of [-1.46, 1.71]) {
      assert.ok(!side(z, 1.17))
      assert.ok(side(z, 0.69) === car)
    }
    assert.ok(side(0, 1.29) === car)
    assert.ok(!side(0, 1.55))
    const across = (a, b, x = 0) => shoot(space, at(car, x, 1.19, a), at(car, x, 1.19, b))
    const front = across(-4, 4),
      rear = across(4, -4)
    assert.ok(front.actor === car && front.t > 0.38 && front.t < 0.44)
    assert.ok(rear.actor === car && rear.t > 0.34 && rear.t < 0.4)
    assert.ok(!across(-4, 4, 0.83).actor, 'grazing the side glass')
    assert.ok(!across(-4, -0.92).actor, 'short shot above the bonnet')
    // The cruiser mesh meets this tangent 0.413 m from the centreline.
    // A flat screen would register a hit 0.26 m before the actual glass.
    for (const sign of [-1, 1]) {
      const tangent = shoot(space, at(car, 3 * sign, 1.2, -0.64), at(car, 0, 1.2, -0.64), 0)
      assert.ok(tangent.actor === car && Math.abs(3 * (1 - tangent.t) - 0.413) < 0.05)
    }
    // A real hit can enter through the top without moving in X or Z.
    const vertical = shoot(space, at(car, 0, 2, -1.51), at(car, 0, 0, -1.51))
    assert.ok(vertical.actor === car && vertical.y > 0.8 && vertical.y < 0.96)
    assert.equal(shoot(space, at(car, 0, 0.7, 0), at(car, 0, 2, 0)).t, 0)
  }
})

test('The fleet retains solid bodies, extended estate roofs, full-height vans, trucks and trams', () => {
  const space = new Physics()
  for (const [style, v] of vehicles.entries()) {
    const car = space.actor(style ? 'car' : 'dacia', { x: 0, z: 0, yaw: 0.71 }, 0, style)
    const hit = (z, y) => shoot(space, at(car, -3, y, z), at(car, 3, y, z)).actor === car
    assert.ok(hit(-v.d * 0.36, 0.56) && hit(0, 1.1), v.name + ' / low shot or cabin')
    assert.equal(hit(-v.d * 0.36, 1.25), v.heavy || style === Estafette, v.name + ' / front')
    if ([1, Tourist].includes(style)) assert.ok(hit(1.48, 1.15), v.name + ' / estate')
    if (style === 0 || style === Dacia1310) assert.ok(!hit(0, 1.56), 'a roof rack should not fill the whole roof')
    car.active = false
  }
  for (const kind of ['tram', 'van']) {
    const car = space.actor(kind, { x: 2, z: 5, yaw: -0.46 })
    assert.ok(shoot(space, at(car, -4, 1.6, -2), at(car, 4, 1.6, -2)).actor === car)
    car.active = false
  }
})

const scene = (bonnet, blocks = []) => {
  const g = new Simulation(blocks, noop, noop)
  g.hero.place({ x: 0, z: 0, yaw: 0 })
  g.viewYaw = 0
  g.pitch = 0.045
  g.car.place({ x: bonnet ? 1.67 : 0, z: -3.3, yaw: Math.PI / 2 })
  const inspector = (x, z) => g.space.actor('inspector', { x, z, yaw: Math.PI })
  return { g, inspector }
}

test('Pulse, Scatter and Arc primary hits and aim assistance respect the same silhouette', () => {
  for (const weapon of weapons)
    for (const bonnet of [true, false]) {
      const { g, inspector } = scene(bonnet)
      const target = inspector(0, -7)
      discharge(g, weapon, { x: 0, y: 1.64, z: 0 })
      const first = g.events.find((e) => e.type === 'beam')
      assert.equal(g.car.hp === 100, bonnet, weapon)
      assert.ok(bonnet ? first.end.z < -6 : first.end.z > -4)
      if (bonnet) assert.equal(target.hp, 100 - devices[weapon].strength)
      else if (weapon !== 'arc') assert.equal(target.hp, 100)
    }
  for (const bonnet of [true, false]) {
    const { g, inspector } = scene(bonnet)
    const target = inspector(0.78, -7)
    g.traffic.pursuers.push(target)
    discharge(g, 'pulse', { x: 0, y: 1.64, z: 0 })
    assert.equal(target.hp, bonnet ? 43 : 100)
  }
})

test('Arc can link two inspectors across the bonnet but cannot link through an intervening cabin', () => {
  for (const bonnet of [true, false]) {
    const { g, inspector } = scene(bonnet)
    const first = inspector(0, -5),
      second = inspector(4, -5)
    g.car.place({ x: 2, z: bonnet ? -3.45 : -5, yaw: 0 })
    discharge(g, 'arc', { x: 0, y: 1.64, z: 0 })
    assert.equal(first.hp, 52)
    assert.equal(second.hp, bonnet ? 60 : 100)
    assert.equal(g.car.hp, 100)
  }
})

function flare(g) {
  g.pocket.findSignal()
  g.action.equip(5)
  g.action.press()
  const f = g.action.launcher.shots[0]
  for (let i = 0; i < 60 && !f.burst; i++) g.action.launcher.update(g, 1 / 60)
  assert.ok(f.burst)
  return f.at
}

test('Signal aim, projectile sweep and dazzle all use the visible line over the bonnet', () => {
  for (const bonnet of [true, false]) {
    const { g } = scene(bonnet)
    g.action.camera = { x: 0, y: 1.59, z: 0 }
    g.pitch = 0.14
    const impact = flare(g)
    assert.ok(bonnet ? impact.z < -10 : impact.z > -3)
    // Fire sideways into a short post. The flash must reach the inspector
    // through the gap above the bonnet, even though the projectile never
    // travels in that direction.
    const other = scene(bonnet, [{ x: 0.11, z: -1.6, w: 0.16, d: 0.35, height: 2 }])
    const target = other.inspector(0, -5.5)
    const game = other.g
    game.hero.place({ x: -1.55, z: -1.6, yaw: -Math.PI / 2 })
    game.viewYaw = -Math.PI / 2
    game.pitch = 0.16
    assert.ok(Math.abs(flare(game).x) < 0.05)
    assert.equal(target.stunned > 0, bonnet)
  }
})
