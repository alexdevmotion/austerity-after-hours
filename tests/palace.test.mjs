import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, DoubleSide, Group, MeshBasicMaterial, Raycaster, Triangle, Vector3 } from 'three'
import { Batch } from '../src/city/batch.ts'
import { palace } from '../src/city/landmarks.ts'
import { Simulation } from '../src/simulation.ts'

const walls = []
const g = new Batch(undefined, walls)
palace(g)
const mesh = g.emit(new Group(), new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }), 'Palace')

test('Palace stays in the skyline batch, outside the street and behind the cinema screen', () => {
  const geometry = mesh.geometry
  const p = geometry.attributes.position,
    indices = geometry.index.array
  assert.ok(walls.every((b) => b.z + b.d / 2 < -411))
  assert.equal(walls.filter((b) => b.prop?.kind === 'pole').length, 10)
  assert.equal(new Set(walls.filter((b) => b.prop?.kind === 'rail').map((b) => b.prop.id)).size, 10)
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

test('Walk both flights, reload on the landing, then descend. Only the closed gates stop the hero.', () => {
  const g = new Simulation(
    walls,
    () => {},
    () => {},
    false
  )
  g.load(null)
  g.hero.reset({ x: 0, z: -408, yaw: 0 })
  const climb = new Set(['KeyW', 'ShiftLeft']),
    descend = new Set(['KeyS', 'ShiftLeft'])
  for (const keys of [climb, descend]) {
    g.viewYaw = 0
    const levels = new Set()
    for (let i = 0; i < 200; i++) {
      g.step(keys, 1 / 60)
      levels.add(Math.round(g.hero.lift * 100))
      assert.equal(g.action.airborne, false)
    }
    assert.deepEqual(
      [...levels],
      Array.from({ length: 19 }, (_, i) => (keys === climb ? i : 18 - i) * 18)
    )
    if (keys === climb) {
      assert.ok(g.hero.z < -422 && g.hero.z > -423)
      g.load(JSON.stringify(g.state))
      assert.ok(Math.abs(g.hero.lift - 3.24) < 0.001)
    } else assert.ok(g.hero.z > -411)
  }
})

test('A vehicle shears a brass lamp at the foot of the staircase before reaching the masonry', () => {
  const g = new Simulation(
    walls,
    () => {},
    () => {},
    false
  )
  g.load(null)
  g.state.stage = 'free'
  g.state.driving = true
  g.hero.active = false
  g.car.reset({ x: 4.242, z: -404, yaw: 0 })
  g.car.body.setLinearVelocity({ x: 0, y: -21 })
  for (let i = 0; i < 90; i++) g.step(new Set(), 1 / 60)
  const lost = [...g.space.scenery.broken.values()]
  assert.ok(lost.some((b) => b.kind === 'pole' && Math.abs(b.x - 4.242) < 0.001))
  assert.ok(g.car.z < -408 && g.car.z > -411.74)
  assert.ok(g.car.speed < 1.1)
})
