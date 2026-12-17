import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { makeSpanner } from '../src/models/spanner.ts'
import { SpannerSwing } from '../src/models/spanner-motion.ts'

test('The rack and both hands share one casting with open jaws, a worm and a through eye', () => {
  const tool = makeSpanner(),
    other = makeSpanner(),
    eye = makeSpanner(true)
  assert.ok(tool !== other && tool.geometry === other.geometry && eye.geometry === tool.geometry)
  assert.ok(tool.material === other.material && tool.material !== eye.material)
  assert.notEqual(tool.material.customProgramCacheKey(), eye.material.customProgramCacheKey())
  assert.equal(eye.castShadow, false)
  const g = tool.geometry
  for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
  assert.ok(g.index.count / 3 < 4000 && !g.groups.length)
  const size = g.boundingBox.getSize(new Vector3())
  assert.ok(Math.abs(size.y - 0.388) < 0.001 && size.x < 0.115 && size.z < 0.026)
  const ray = new Raycaster(new Vector3(), new Vector3(0, 0, -1))
  function through(x, y) {
    ray.ray.origin.set(x * 0.001, y * 0.001, 0.1)
    return ray.intersectObject(tool).map((p) => p.point.z)
  }
  assert.equal(through(0, -70).length, 0)
  assert.equal(through(0, -82).length, 2)
  assert.equal(through(12, 268).length, 0)
  assert.ok(through(-20, 272).length && through(43, 269).length)
  assert.ok(through(0, 219).length >= 6)
})

test('A strike carries velocity through contact and a caught blow produces one short rebound', () => {
  const motion = new SpannerSwing()
  for (const heavy of [false, true]) {
    const contact = heavy ? 0.52 : 0.43
    for (const combo of [1, 2, 3]) {
      const sample = (punch) => {
        motion.update(3 + punch, { punch, combo, heavy })
        return motion.path(0, -1, 0, 1, 0.1)
      }
      const before = sample(contact - 0.0001)
      assert.equal(sample(contact), 0)
      const after = sample(contact + 0.0001)
      assert.ok(after > 0 && before < 0 && Math.abs(1 + before / after) < 0.025)
      assert.equal(sample(1), 0)
    }
  }
  for (const [time, weight] of [
    [4, 0],
    [4.055, 1],
    [4.055, 1],
    [4.27, 0],
    [4.32, 0],
  ]) {
    motion.update(time, { guard: 1, riposte: true })
    assert.ok(Math.abs(motion.deflect - weight) < 1e-6)
  }
})
