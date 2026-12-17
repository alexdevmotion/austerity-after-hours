import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { angle, distance } from '../src/world.ts'
import { Footwork } from '../src/models/footwork.ts'

const origin = { x: 0, z: 0, yaw: 0 }
const close = (x, y, tolerance = 0.001) =>
  assert.ok(Math.abs(x - y) < tolerance, `Expected ${x} within ${tolerance} of ${y}`)
function street(blocks = []) {
  const g = new Simulation(
    blocks,
    () => {},
    () => {},
    false
  )
  g.hero.place(origin)
  g.viewYaw = 0
  function move(ticks, ...codes) {
    const keys = new Set(codes)
    for (let i = 0; i < ticks; i++) g.step(keys, 1 / 60)
  }
  move(1)
  return { g, h: g.hero, a: g.action, move }
}

test('Walking accelerates through short steps, normalizes diagonals and settles on release', () => {
  for (const [shift, pace, stop] of [
    [[], 4.1, 0.21],
    [['ShiftRight'], 7.4, 0.55],
  ]) {
    for (const keys of [['KeyW'], ['KeyD'], ['KeyW', 'KeyD']]) {
      const { h, move } = street()
      move(3, ...keys, ...shift)
      assert.ok(h.speed > 0.7 && h.speed < 2.2)
      move(19, ...keys, ...shift)
      close(h.speed, pace)
      if (keys.length > 1) close(h.x, -h.z)
      const released = { x: h.x, z: h.z }
      move(1)
      assert.ok(h.speed < pace && h.speed > 0.7 * pace)
      move(14)
      close(h.speed, 0)
      assert.ok(distance(h, released) < stop)
    }
  }
})

test('A reversal plants and turns before the next sprint, aim permits independent footwork', () => {
  const { h, a, move } = street()
  move(25, 'KeyW', 'ShiftLeft')
  move(1, 'KeyS', 'ShiftLeft')
  assert.ok(h.velocity.y < -6)
  assert.ok(Math.abs(h.yaw) <= 0.251)
  move(30, 'KeyS', 'ShiftLeft')
  close(Math.abs(h.yaw), Math.PI, 0.02)
  close(h.velocity.y, 7.4)
  a.holdAim = true
  move(30, 'KeyA', 'ShiftLeft')
  close(h.yaw, 0, 0.02)
  close(h.velocity.x, -2.36)
  move(24, 'KeyS')
  close(h.yaw, 0)
  close(h.velocity.y, 2.36)
})

test('A running jump carries speed through release and brakes on landing', () => {
  const { a, h, move } = street()
  move(21, 'KeyW', 'ShiftLeft')
  a.jump()
  move(24)
  assert.ok(a.airborne && h.lift > 1 && h.speed > 5)
  move(27)
  assert.ok(!a.airborne && a.kick > 0 && h.speed > 0)
  move(12)
  close(h.speed, 0)
  close(h.lift, 0)
})

test('Dodging follows the initial view-relative heading, defaults backward and respects solid walls', () => {
  for (const [keys, x, z] of [
    [[], 0, 1],
    [['KeyW'], 0, -1],
    [['KeyD'], 1, 0],
    [['KeyA'], -1, 0],
    [['KeyW', 'KeyD'], Math.SQRT1_2, -Math.SQRT1_2],
  ]) {
    const { a, g, h, move } = street()
    a.evade(new Set(keys))
    move(7)
    assert.ok(a.evading && h.speed > 7)
    g.viewYaw = Math.PI / 2
    move(24)
    assert.equal(a.dodge, 0)
    const span = distance(origin, h)
    assert.ok(span > 2.3 && span < 2.9)
    close(h.x / span, x)
    close(h.z / span, z)
    close(h.speed, 0)
  }
  const { a, h, move } = street([{ x: 1.4, z: 0, w: 0.2, d: 6, height: 2 }])
  a.evade(new Set(['KeyD']))
  move(35)
  assert.ok(h.x > 0.82 && h.x < 0.95)
  close(h.speed, 0)
})

test('Combat steps close short gaps and keep the last contact facing without overriding retreat', () => {
  for (const back of [false, true]) {
    const { a, g, h, move } = street()
    const opponent = g.space.actor('inspector', { x: 0, z: -2.7, yaw: Math.PI })
    a.press()
    move(55, ...(back ? ['KeyS'] : []))
    if (back) {
      assert.equal(opponent.hp, 100)
      assert.ok(h.z > 1)
    } else {
      assert.equal(opponent.hp, 0)
      assert.equal(a.combo, 3)
      assert.ok(h.z < -1)
      g.viewYaw = 1.23
      move(4)
      close(h.yaw, 0)
    }
  }
})

test('The rig phase tracks travelled distance across render rates and neither drifts nor leans on a paused frame', () => {
  for (const speed of [1.61, 4.1, 7.4]) {
    const snapshots = []
    for (const rate of [24, 30, 60, 120]) {
      const gait = new Footwork()
      for (let frame = 0; frame <= Math.ceil(rate * 0.75); frame++) {
        const t = Math.min(0.75, frame / rate)
        gait.update(t, speed, angle(3 + 0.8 * t), false, 1)
      }
      assert.ok(gait.bank < -0.01 && gait.bank > -0.04, 'Turn crosses ±π without a jolt')
      const phase = gait.cycle
      snapshots.push(phase)
      for (let i = 0; i < 10; i++) gait.update(0.75, speed, angle(3.6), false, 1)
      close(gait.cycle, phase)
      gait.update(0.8, speed, 0, false, 0)
      close(gait.cycle, phase)
      gait.update(0, 0, 0, false, 1)
      close(gait.bank, 0)
      close(gait.pitch, 0)
      close(gait.move, 0)
    }
    for (const phase of snapshots) close(phase, snapshots[0])
    if (speed === 1.61) close(snapshots[0], 0.75)
  }
})

test('Short steps, full sprints and a standing turn each retain their own rhythm', () => {
  const normal = new Footwork()
  const short = new Footwork(0, 0.84)
  for (const [gait, scale] of [
    [normal, 1],
    [short, 0.84],
  ]) {
    gait.update(0, 1.61, 0, false, 1)
    close(gait.stride, 1.61 * scale)
    gait.update(0.1, 1.61, 0, false, 1)
    close(gait.cycle, 0.1 / scale)
    gait.update(1, 7.4, 0, false, 1)
    close(gait.stride, 7.4 / 2.28)
    gait.update(2, 0, 0, false, 1)
    const phase = gait.cycle
    gait.update(2.1, 0, Math.PI, false, 1)
    close(gait.cycle, phase)
    close(gait.pivot, 0)
    gait.update(2.13, 0.6, Math.PI, false, 1)
    assert.ok(gait.stride < 1.61 * scale && gait.starting < 0.04)
  }
})

test('A pivot loads one leg, swings the other and resets after a discontinuity', () => {
  const gait = new Footwork()
  gait.update(0, 2.1, 0, false, 1)
  for (let i = 1; i <= 8; i++) gait.update(i / 60, 2.1 - 0.22 * i, -i * 0.25, false, 1)
  assert.ok(gait.pivot > 0.9)
  const phase = gait.cycle
  const planted = gait.pivotFoot
  gait.update(8 / 60, 0.34, -2, false, 1)
  close(gait.cycle, phase)
  assert.equal(gait.pivotFoot, planted)
  gait.update(1, 0, 0.7, false, 1)
  close(gait.pivot, 0)
  assert.equal(gait.starting, Infinity)
})
