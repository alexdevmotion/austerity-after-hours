import { test } from 'node:test'
import assert from 'node:assert/strict'
import { passAt, tunnel } from '../src/carpati/terrain.ts'
import { DaciaCabrio, ParadeVolga, vehicles } from '../src/fleet.ts'
import { rainfall } from '../src/life/weather.ts'
import { inEnglish } from '../src/audio/english.ts'
import { Simulation } from '../src/simulation.ts'

const dt = 1 / 60
const open = vehicles.flatMap((v, style) => (v.open ? style : []))
function trip(style, start = 'Sunset', job) {
  const g = new Simulation(
    [],
    () => {},
    () => {}
  )
  g.driveFromGarage(style, start, job)
  g.step(new Set(), dt)
  const said = []
  const line = g.line
  g.line = (s) => {
    said.push(s)
    line.call(g, s)
  }
  // Hold the cruise so that the test needs neither a route nor a road.
  const cruise = (seconds, speed = 12) => {
    for (let i = 0; i < seconds * 60; i++) {
      g.car.body.setLinearVelocity({ x: -Math.sin(g.car.yaw) * speed, y: -Math.cos(g.car.yaw) * speed })
      g.time += dt
      g.life.convertible.tick(dt)
    }
  }
  return { g, said, cruise }
}
/** The next moment at which the sky does what the test needs. */
function wait(g, wet) {
  while (wet ? rainfall(g) < 0.3 : rainfall(g) > 0.02) g.time += 0.1
}

test('The eight open cars fold their tops in the dry and raise them for rain; a saloon never counts as open', () => {
  assert.equal(open.length, 8)
  for (const style of [...open, 0, 33]) {
    const { g, cruise } = trip(style)
    wait(g, false)
    cruise(0.1)
    assert.equal(g.life.convertible.open, open.includes(style), vehicles[style].name)
    wait(g, true)
    cruise(0.1)
    assert.ok(g.life.convertible.raised && !g.life.convertible.open)
  }
})

test('A top raised in the rain stays up through the Capra tunnel', () => {
  const { g, cruise } = trip(DaciaCabrio)
  const move = (s) => Object.assign(g.state.car, passAt(s, 2.4))
  move(tunnel.start - 60)
  wait(g, true)
  cruise(0.05, 0)
  assert.ok(g.life.convertible.raised)
  move((tunnel.start + tunnel.end) / 2)
  assert.ok(rainfall(g) < 0.01)
  cruise(2, 0)
  assert.ok(g.life.convertible.raised)
})

test('Mara and Ilie remark on the missing roof once, never over a chase, and Ilie is alone on an outing', () => {
  for (const style of open) {
    const { g, said, cruise } = trip(style)
    wait(g, false)
    g.lineEnd = 0
    cruise(12)
    assert.ok(said.length <= 1)
    g.time += 60
    wait(g, false)
    cruise(12)
    assert.ok(said.length >= 1, vehicles[style].name)
    assert.equal(new Set(said).size, said.length)
    for (const line of said) assert.ok(inEnglish(line), line)
  }
  const chase = trip(ParadeVolga)
  wait(chase.g, false)
  chase.g.lineEnd = 0
  chase.g.state.stars = 3
  chase.cruise(15)
  assert.deepEqual(chase.said, [])
  const outing = trip(DaciaCabrio, 'Sunset', 'works')
  outing.g.state.driving = true
  wait(outing.g, false)
  outing.g.lineEnd = 0
  outing.cruise(20)
  assert.ok(outing.said.length && outing.said.every((line) => line.startsWith('Ilie|')))
})
