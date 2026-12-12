import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, DoubleSide, Group, MeshBasicMaterial, Raycaster, Triangle, Vector3 } from 'three'
import { Batch } from '../src/city/batch.ts'
import { palace } from '../src/city/landmarks.ts'

const walls = []
const g = new Batch(undefined, walls)
palace(g)
const mesh = g.emit(new Group(), new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }), 'Palace')

test('Palace stays in the skyline batch, outside the street and behind the cinema screen', () => {
  const geometry = mesh.geometry
  const p = geometry.attributes.position,
    indices = geometry.index.array
  assert.deepEqual(walls, [])
  assert.deepEqual(geometry.groups, [])
  assert.ok(p.array.every(Number.isFinite))
  geometry.computeBoundingBox()
  assert.ok(geometry.boundingBox.max.z < -411)
  // Test triangles, including edges that might span the reserved volume
  // with all three corners outside of it.
  const screen = new Box3(new Vector3(-22, 10.6, -422), new Vector3(22, 35.35, -411))
  const triangle = new Triangle()
  for (let i = 0; i < indices.length; i += 3) {
    triangle.a.fromBufferAttribute(p, indices[i])
    triangle.b.fromBufferAttribute(p, indices[i + 1])
    triangle.c.fromBufferAttribute(p, indices[i + 2])
    assert.ok(triangle.getArea() > 1e-8)
    assert.equal(screen.intersectsTriangle(triangle), false)
  }
})

test('Two nine-step flights and both landings carry the 4.46 m Protocol runner all the way to the gates', () => {
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  function height(x, z) {
    ray.ray.origin.set(x, 4.35, z - 460)
    return ray.intersectObject(mesh)[0].point.y
  }
  function check(z, expected) {
    for (const x of [-7, 7, -2.25, 2.25]) assert.ok(Math.abs(height(x, z) - expected) < 0.001)
    for (const x of [-2.215, 0, 2.215]) assert.ok(Math.abs(height(x, z) - expected - 0.009) < 0.001)
  }
  for (let i = 0; i < 18; i++) check(48.26 - (i + 0.5) * 0.36 - (i < 9 ? 0 : 1.53), (i + 1) * 0.18)
  check(44.25, 1.62)
  check(37.56, 3.24)
})
