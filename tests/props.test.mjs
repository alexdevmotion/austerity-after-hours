import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { cargo } from '../src/physics.ts'

function at(speed, kind) {
  const g = new Simulation(
    [],
    () => {},
    () => {},
    false
  )
  g.load(null)
  const { state: s, car, hero, space } = g
  hero.active = false
  s.driving = true
  car.place({ x: 0, z: 7, yaw: 0 })
  car.body.setLinearVelocity({ x: 0, y: -speed })
  const obj = space.actor(kind, { x: 0.17, z: 3, yaw: 0 })
  const pass = (n, buttons = []) => {
    const keys = new Set(buttons)
    for (let i = 0; i < n; i++) g.step(keys, 1 / 60)
  }
  return { g, obj, pass }
}

test('Cones and oil drums tumble on impact, keep mass and present lower cover when down', () => {
  for (const kind of ['cone', 'drum']) {
    const { g, obj, pass } = at(20, kind)
    const [w, d, h, kg] = cargo[kind]
    pass(12)
    assert.ok(obj.tumble && obj.lift > 0)
    assert.ok(obj.z < 3)
    pass(100)
    assert.equal(obj.lift, 0)
    assert.equal(obj.height, w)
    assert.equal(obj.d, h)
    assert.equal(obj.round, false)
    assert.ok(Math.abs(obj.body.getMass() - kg) < 1e-6)
    assert.ok(g.space.fits(obj, 0.2, 0.2, 0, true, 0, obj))
    assert.ok(!g.space.fitsPerson(obj, 0))
    assert.equal(g.space.trace({ ...obj, y: w + 0.1 }, { ...obj, y: w + 0.05 }, 0, (a) => a !== obj).actor, null)
    obj.reset({ x: 0, z: 20, yaw: 0 })
    assert.equal(obj.tumble, null)
    assert.equal(obj.height, h)
    assert.equal(obj.d, d)
    assert.ok(obj.round)
  }
})

test('A brush moves a crate or barricade, a hard impact breaks it once and clears the solid', () => {
  for (const kind of ['crate', 'fence']) {
    const low = at(5, kind)
    low.pass(47)
    assert.ok(low.obj.active && low.obj.z < 3)
    assert.equal(low.g.events.filter((e) => e.type === 'debris').length, 0)
    const { g, obj, pass } = at(24, kind)
    pass(14)
    assert.ok(!obj.active)
    g.damageProp(obj, 30)
    assert.equal(g.events.filter((e) => e.type === 'debris' && e.kind === kind).length, 1)
    assert.equal(g.space.trace({ ...obj, y: 1 }, { ...obj, y: 0.1 }, 0, (a) => a !== obj).actor, null)
  }
})
