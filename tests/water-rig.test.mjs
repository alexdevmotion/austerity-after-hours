import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inhale, oarlock, rowDrive, rowGrip, swimEffort } from '../src/models/water-sports.ts'

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

test('the grips describe opposite arcs around fixed oarlocks at every effort', () => {
  for (const effort of [0, 0.1, 0.53, 0.84, 1]) {
    let previous
    for (let i = 0; i <= 500; i++) {
      const pose = { phase: i / 500, effort }
      const left = rowGrip(-1, pose)
      const right = rowGrip(1, pose)
      assert.deepEqual(left, { ...right, x: -right.x })
      assert.ok(Math.abs(distance(right, oarlock(1)) - 0.602) < 1e-12)
      assert.ok(right.x >= 0.118 && right.x < 0.23)
      if (previous) assert.ok(distance(right, previous) <= 0.0055 * effort)
      previous = right
    }
    assert.deepEqual(previous, rowGrip(1, { phase: 0, effort }))
  }
})

test('the pull clears the blade on recovery and repeats through the catch', () => {
  const at = (phase) => rowGrip(1, { phase, effort: 1 })
  assert.equal(rowDrive(0), 0)
  assert.equal(rowDrive(0.46), 1)
  assert.ok(at(0.46).z - at(0).z > 0.39)
  assert.ok(at(0.46).z < -0.2 && at(0.5).y > 0.29)
  assert.ok(at(0.23).y - at(0.73).y > 0.12)
  assert.ok(distance(at(-0.2), at(0.8)) < 1e-10)
  for (const phase of [0, 0.46]) {
    const before = at(phase - 0.001),
      current = at(phase),
      after = at(phase + 0.001)
    for (const axis of ['x', 'y', 'z']) {
      assert.ok(Math.abs(after[axis] - current[axis] - (current[axis] - before[axis])) < 0.00008)
    }
  }
})

test('a bather sculls near shore and breathes in time with each stroke', () => {
  assert.equal(swimEffort({ immersion: 0.6, effort: 1 }), 0)
  assert.equal(swimEffort({ immersion: 0.8, effort: 0 }), 0)
  assert.equal(swimEffort({ immersion: 1, effort: 0.61 }), 0.61)
  assert.ok(swimEffort({ immersion: 0.8, effort: 1 }) > 0.5)
  for (const [fast, phase] of [
    [false, 0.394],
    [true, 0.733],
  ]) {
    assert.ok(inhale({ phase, fast }) > 0.99)
    assert.equal(inhale({ phase: phase - 0.5, fast }), 0)
  }
})
