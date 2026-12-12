import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Fog, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, Scene, Triangle } from 'three'
import { perimeterLimit, shoreDepth, terrainFields, terrainSize, trackDistance } from '../src/fringe.ts'
import { Batch, propSpans } from '../src/city/batch.ts'
import { createOutskirts } from '../src/city/outskirts.ts'
import { riverZ } from '../src/city/riverPath.ts'

test('All outer boulevards open onto land and end at a continuous, uneven waterline', () => {
  const limits = []
  for (const sign of [-1, 1]) {
    for (const swap of [true, false]) {
      const depth = (u, r) => (swap ? shoreDepth(u, r * sign) : shoreDepth(r * sign, u))
      for (let u = -perimeterLimit; u <= perimeterLimit; u++) {
        if (Math.abs(u) <= 411) assert.ok(depth(u, 411) < 0)
        assert.ok(depth(u, perimeterLimit) > 25)
        if (Math.abs(u) > 400 || u % 100 !== 0) continue
        let r = 411
        while (r < perimeterLimit && depth(u, r) < 0) r++
        assert.ok(r >= 430 && r <= 489)
        limits.push(r)
      }
    }
    const x = sign * 412.5,
      z = riverZ(x)
    assert.equal(shoreDepth(x, z), 0)
    assert.ok(shoreDepth(x - sign, z) < 0)
    assert.ok(shoreDepth(x + sign, z) > 0)
    assert.ok(shoreDepth(x + sign, z + 19) < 0)
  }
  assert.equal(limits.length, 36)
  assert.ok(Math.max(...limits) - Math.min(...limits) > 30)
})

test('Filtered ground field stays within 36 cm of physical water along both estuaries and the full shore', () => {
  const map = terrainFields()
  const n = terrainSize
  assert.equal(map.length, n * n * 2)
  let inspected = 0
  for (let z = 1 - n / 2; z < n / 2; z++)
    for (let x = 1 - n / 2; x < n / 2; x++) {
      if (Math.max(Math.abs(x), Math.abs(z)) < 411) continue
      const depth = shoreDepth(x, z)
      if (Math.abs(depth) > 3) continue
      // At whole metres the fragment samples halfway between the four texel centres.
      const k = 2 * (x + n / 2 + n * (z + n / 2))
      const sample = (map[k] + map[k - 2] + map[k - 2 * n] + map[k - 2 * n - 2]) * 0.25
      assert.ok(Math.abs((sample * 64) / 255 - 32 - depth) < 0.36)
      inspected++
    }
  assert.ok(inspected > 17000)
})

const scene = new Scene()
scene.fog = new Fog(0xd8ae8a, 18, 224)
const fixtures = []
const sunlit = new MeshLambertMaterial()
const contacts = new Batch()
const update = createOutskirts(scene, sunlit, new MeshBasicMaterial(), contacts, fixtures)

test('Only houses are fixed. Every wild trunk and its shadow can detach, clear of the tracks and Palace', () => {
  const stems = fixtures.filter((f) => f.kind === 'tree')
  assert.ok(stems.length > 220)
  assert.ok(fixtures.length > stems.length)
  const ids = new Set(stems.map((t) => t.prop.id))
  assert.equal(ids.size, stems.length)
  const shadows = contacts.emit(new Scene(), new MeshBasicMaterial(), 'Shadows')
  const leaves = scene.children.flatMap((m) => propSpans.get(m) ?? [])
  assert.deepEqual(new Set(leaves.map((s) => s.id)), ids)
  assert.deepEqual(new Set(propSpans.get(shadows).map((s) => s.id)), ids)
  for (const f of fixtures) {
    assert.ok(Math.max(Math.abs(f.x), Math.abs(f.z)) > 411)
    assert.ok(f.z > -408 || Math.abs(f.x) >= 99)
    const radius = Math.hypot(f.w, f.d) / 2
    assert.ok(shoreDepth(f.x, f.z) < -radius)
    assert.ok(trackDistance(f.x, f.z) > radius + 3.4)
    if (f.kind === 'tree') assert.equal(f.prop.kind, 'tree')
    else assert.ok(f.kind === 'concrete' && f.w > 5 && f.d > 3 && !f.prop)
  }
})

test('Offshore architecture is beyond the recovery contour and garden meshes have no collapsed faces', () => {
  const face = new Triangle()
  for (const m of scene.children) {
    const geometry = m.geometry,
      p = geometry.getAttribute('position')
    assert.ok(p.array.every(Number.isFinite))
    if (m.name.startsWith('Dincolo de dig') || m.name === 'Linia de centură') {
      for (let i = 0; i < p.count; i++)
        if (p.getY(i) < 4) assert.ok(Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))) > perimeterLimit)
    }
    if (!geometry.index) continue
    const ids = geometry.index.array
    for (let i = 0; i < ids.length; i += 3) {
      face.a.fromBufferAttribute(p, ids[i])
      face.b.fromBufferAttribute(p, ids[i + 1])
      face.c.fromBufferAttribute(p, ids[i + 2])
      assert.ok(face.getArea() > 1e-8)
    }
  }
})

test('Move between city, power plant and rail bridge with local grass and a stable paused scene', () => {
  const camera = new PerspectiveCamera()
  const reed = scene.getObjectByName('Stufăriș')
  const local = scene.getObjectByName('Accelerat')
  const steam = scene.getObjectByName('Abur de la CET')
  update(0, camera)
  assert.equal(
    scene.children.some((m) => m.visible),
    false
  )
  camera.position.set(-429, 3, 121)
  update(3, camera, 0.52)
  assert.ok(steam.visible && reed.visible && !local.visible)
  assert.ok(reed.geometry.instanceCount > 100)
  assert.ok(reed.geometry.instanceCount < reed.geometry.attributes.root.count / 4)
  const version = reed.geometry.attributes.root.version
  const p = local.position.clone()
  update(3, camera, 0.52)
  assert.equal(reed.geometry.attributes.root.version, version)
  assert.ok(local.position.equals(p))
  camera.position.set(439, 2, 12)
  update(4, camera, 0.8)
  assert.ok(!steam.visible && local.visible && reed.visible)
  assert.notEqual(local.position.z, p.z)
  assert.equal(reed.material.uniforms.dusk.value, 0.8)
  camera.position.set(0, 0, 0)
  update(5, camera)
  assert.equal(reed.geometry.instanceCount, 0)
  assert.equal(
    scene.children.some((m) => m.visible),
    false
  )
})
