import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ShaderChunk, Vector3, Vector4 } from 'three'
import { atmosphericBlock, borgoAir, deck, installAir, mist, opticalDepth } from '../src/render/air.ts'
import { installSunShadow, snapToLight, wideReach, wideShadow } from '../src/render/air-shadow.ts'

const span = 1500

test('Haze has no step anywhere on the map and never thins below nothing', () => {
  const step = 6,
    here = {},
    ahead = {}
  // The most a trait may change over one metre: a border takes 120 m or more.
  const slope = { density: 1.2e-4, base: 0.01, height: 2.4, pool: 3e-4, floor: 0.6, depth: 0.5 }
  for (let x = -span; x <= span; x += 25)
    for (let z = -span; z <= span; z += 25) {
      mist({ x, z }, here)
      for (const k in here) assert.ok(here[k] >= -1e-9, `${k} at ${x}, ${z} is ${here[k]}`)
      assert.ok(here.density > 0 && here.height > 40 && here.depth > 5)
      for (const [dx, dz] of [
        [step, 0],
        [0, step],
      ]) {
        mist({ x: x + dx, z: z + dz }, ahead)
        for (const k in slope)
          assert.ok(
            Math.abs(ahead[k] - here[k]) <= slope[k] * step,
            `${k} jumps by ${ahead[k] - here[k]} at ${x}, ${z}`
          )
        for (const k of ['fill', 'beam', 'glow', 'cloud']) assert.ok(Math.abs(ahead[k] - here[k]) < 0.12)
      }
    }
})

test('Each region keeps its own air', () => {
  const town = mist({ x: 104, z: 60 }),
    beach = mist({ x: 1080, z: 920 }),
    borgo = mist({ x: 1050, z: -900 })
  assert.equal(borgoAir({ x: 104, z: 60 }), 0)
  assert.equal(borgoAir({ x: 1050, z: -900 }), 1)
  assert.ok(beach.density < town.density / 2)
  assert.ok(borgo.density > town.density * 1.5)
  assert.ok(borgo.pool > town.pool * 5, 'Borgo pools in the low ground')
  // Standing in the pool hides the road that a rider 40 m up still sees.
  assert.ok(opticalDepth(borgo, 3, 0, 100) > 2 * opticalDepth(borgo, 43, 0, 100))
})

test('Optical depth agrees with a sum along the ray and grows with distance', () => {
  const air = mist({ x: 1050, z: -900 })
  // Both layers are full at or below their base, so march above it.
  for (const [y, rise, length] of [
    [4, 0, 300],
    [4, 40, 300],
    [60, -50, 220],
    [90, 0.001, 700],
  ]) {
    let sum = 0
    const n = 4000
    for (let i = 0; i < n; i++) {
      const h = y + (rise * (i + 0.5)) / n
      sum +=
        air.density * Math.exp(-(h - air.base) / air.height) + air.pool * Math.exp(-(h - air.floor) / air.depth)
    }
    sum *= length / n
    assert.ok(Math.abs(opticalDepth(air, y, rise, length) / sum - 1) < 0.002, `${y} ${rise} ${length}`)
  }
  let last = 0
  for (let d = 10; d < 900; d += 10) {
    const depth = opticalDepth(air, 5, d * 0.05, d)
    assert.ok(depth > last)
    last = depth
  }
})

test('Rain closes the sky at noon and leaves an evening its light', () => {
  assert.equal(deck(0, 1), 0)
  assert.equal(deck(1, 1), 1)
  assert.ok(deck(1, 0) < 0.35)
})

test('The shared block matches the layout that the shaders declare', () => {
  installAir()
  const rows = ShaderChunk.fog_pars_fragment.match(/vec4 air[A-Z]\w+;/g)
  const block = atmosphericBlock()
  assert.equal(block.data.length, rows.length * 4)
  // Plain fog indoors: the flag every fogged material reads.
  block.data[11] = 1
  block.indoors()
  assert.equal(block.data[11], 0)
})

test('A shadow box moves in whole texels along the light, whatever the bearing', () => {
  const step = 0.0586,
    corner = new Vector4(0, 0, 60, 0)
  for (const [azimuth, height] of [
    [0.3, 0.2],
    [2.1, 0.7],
    [-1.4, 1.2],
  ]) {
    const ray = new Vector3(
      Math.sin(azimuth) * Math.cos(height),
      Math.sin(height),
      Math.cos(azimuth) * Math.cos(height)
    )
    const right = new Vector3(ray.z, 0, -ray.x).normalize(),
      up = new Vector3().crossVectors(ray, right)
    for (let i = 0; i < 40; i++) {
      const wish = new Vector3(i * 0.137, 0, 700 - i * 0.211)
      const at = snapToLight(wish.clone(), ray, step, corner)
      for (const axis of [right, up]) {
        const texels = at.dot(axis) / step
        assert.ok(Math.abs(texels - Math.round(texels)) < 1e-5)
      }
      assert.ok(at.distanceTo(wish) <= step * Math.SQRT1_2 + 1e-9)
      assert.ok(Math.abs(at.clone().sub(wish).dot(ray)) < 1e-9, 'never slides along the ray')
      assert.ok(Math.abs(corner.x + 30 - at.dot(right)) < 1e-6)
    }
  }
})

test('The wide map rests while the camera and the sun do', () => {
  const wide = wideShadow()
  wide.resize(1)
  const eye = new Vector3(0, 2, 0),
    ahead = new Vector3(0, 0, -1),
    ray = new Vector3(0.6, 0.5, 0.62).normalize()
  const aim = () => wide.aim(eye, ahead, 0, ray, true)
  assert.equal(aim(), true)
  assert.equal(aim(), false)
  eye.z -= wideReach[1] / 20
  assert.equal(aim(), false)
  eye.z -= wideReach[1] / 20
  assert.equal(aim(), true)
  let draws = 0
  for (let i = 0; i < 180; i++) draws += Number(aim())
  assert.equal(draws, 3)
  // Performance and a sunless sky never draw it, but the sampler stays bound.
  assert.equal(wide.aim(eye, ahead, 0, ray, false), false)
  assert.equal(wide.light.shadow.intensity, 0)
  wide.resize(0)
  wide.light.shadow.needsUpdate = false
  assert.equal(aim(), false)
  assert.equal(wide.light.shadow.needsUpdate, true)
  assert.equal(wide.light.intensity, 0)
})

test('Three still has the lines that the sun shadow replaces', () => {
  installSunShadow()
  assert.match(ShaderChunk.lights_fragment_begin, /sunShadow\(\)/)
  assert.match(ShaderChunk.shadowmask_pars_fragment, /sunShadow\(\)/)
  assert.match(ShaderChunk.shadowmap_vertex, /DOUBLE_SIDED/)
})
