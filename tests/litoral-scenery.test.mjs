import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Batch, propSpans } from '../src/city/batch.ts'
import { beachTowels, holidayFriends, holidayTowels } from '../src/city/litoral/beach.ts'
import { picnics } from '../src/city/litoral/picnics.ts'
import { buildLitoral } from '../src/city/litoral/index.ts'
import { flyers, gullPosition } from '../src/city/litoral/gulls.ts'
import { hullDistance } from '../src/city/litoral/hulls.ts'
import { coast, lakeDepth, sandy } from '../src/litoral.ts'
import { Physics } from '../src/physics.ts'
import { fallingScenery } from '../src/render/scenery.ts'

const scene = new T.Scene(),
  solids = [],
  eaves = []
const update = buildLitoral(scene, new T.MeshLambertMaterial({ side: T.DoubleSide }), solids, eaves)
const camera = new T.PerspectiveCamera(63, 16 / 9, 0.06, 460)

test('Each resort tree carries its trunk, close crown and contact patch through impact and reset', () => {
  const trees = solids.filter((o) => o.kind === 'tree')
  assert.equal(trees.length, 375)
  const spans = new Map()
  scene.traverse((m) => {
    for (const s of propSpans.get(m) ?? []) {
      if (!spans.has(s.id)) spans.set(s.id, [])
      spans.get(s.id).push({ mesh: m, ...s })
    }
  })
  assert.equal(new Set(trees.map((t) => t.prop.id)).size, trees.length)
  for (const tree of trees) {
    assert.equal(tree.prop.kind, 'tree')
    assert.deepEqual(
      spans
        .get(tree.prop.id)
        ?.map((s) => s.motion)
        .sort(),
      ['hide', 'move', 'move']
    )
  }
  const tree = trees.find((t) => t.x === 1028 && t.z === 951)
  const id = tree.prop.id,
    space = new Physics(solids),
    f = space.scenery
  const pose = { x: tree.x, z: tree.z + 5.45, yaw: 0 }
  const car = space.actor('dacia', pose)
  assert.ok(space.canSpawn(car, pose))
  const draw = fallingScenery(scene)
  camera.position.set(1036, 2.4, 940)
  const read = () =>
    spans
      .get(id)
      .map(({ mesh, start, count }) =>
        mesh.geometry.attributes.position.array.slice(start * 3, 3 * (start + count))
      )
  const original = read()
  car.body.setLinearVelocity({ x: 0, y: -24 })
  for (let i = 0; i < 60 && !f.broken.has(id); i++) space.step(1 / 60)
  const hit = f.broken.get(id)
  assert.ok(hit)
  draw(f, hit.at + hit.duration + 1, camera)
  assert.ok(f.joints.get(id).bases.every((b) => !b.active))
  const height = (a) => Math.max(...a.filter((_, k) => k % 3 === 1))
  read().forEach((a, i) => {
    if (spans.get(id)[i].motion === 'hide') assert.ok(a.every((n) => n === 0))
    else assert.ok(height(a) < height(original[i]) * 0.5)
  })
  f.restore(id)
  draw(f, 0, camera)
  assert.deepEqual(read(), original)
  assert.ok(f.joints.get(id).bases.every((b) => b.active))
})

test('Six minutes of flight clear masts, buildings and playable water, including the low pass', () => {
  const birds = Array.from({ length: flyers }, () => new T.Vector3())
  let lowest = Infinity
  const previous = new T.Vector3()
  for (let k = 0; k <= 7200; k++) {
    for (let i = 0; i < birds.length; i++) {
      const p = birds[i]
      previous.copy(p)
      gullPosition(p, i, 0.05 * k)
      const { x, y, z } = p
      if (k > 0) assert.ok(p.distanceTo(previous) < 0.7)
      for (let j = 0; j < i; j++) assert.ok(p.distanceTo(birds[j]) > 2)
      if (x < 1000) assert.ok(lakeDepth(x, z) > 6 && y > 7.8)
      else assert.ok(x > 1074 && hullDistance(x, z, true, 10) > 17)
      if (x < 1275) assert.ok(y > 5)
      lowest = Math.min(lowest, y)
    }
  }
  assert.ok(lowest > 1.1 && lowest < 1.6)
})

test('Flight and roost share one finite, shadow-free batch, culled by view, range and night', () => {
  const flock = scene.getObjectByName('Pescăruși / Costinești')
  assert.ok(flock.isInstancedMesh)
  assert.equal(flock.castShadow, false)
  const g = flock.geometry
  assert.ok(g.index.count <= 600)
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  for (const key of ['position', 'rest']) {
    const p = g.attributes[key]
    for (let i = 0; i < g.index.count; i += 3) {
      a.fromBufferAttribute(p, g.index.getX(i))
      b.fromBufferAttribute(p, g.index.getX(i + 1)).sub(a)
      c.fromBufferAttribute(p, g.index.getX(i + 2)).sub(a)
      assert.ok(b.cross(c).lengthSq() > 1e-16, key + ' triangle ' + i / 3)
    }
  }
  camera.position.set(1068, 1.64, 835)
  camera.lookAt(1085, 11, 835)
  update(camera, 6, 0)
  assert.ok(flock.visible && flock.count >= 4)
  const first = g.attributes.pose.array.slice()
  update(camera, 6.1, 0)
  assert.notDeepEqual(g.attributes.pose.array, first)
  assert.ok(flock.instanceMatrix.array.every(Number.isFinite))
  camera.position.set(1192.5, 1.42, 684)
  camera.lookAt(1203, 9, 688)
  update(camera, 5, 0)
  const rail = scene.getObjectByName('Costinești / Epava E. Evangelia / detalii')
  assert.ok(rail.visible)
  let perched = 0
  for (let i = 0; i < flock.count; i++) {
    if (g.attributes.pose.getZ(i) >= 0) continue
    const matrix = new T.Matrix4()
    flock.getMatrixAt(i, matrix)
    const ray = new T.Raycaster(a.setFromMatrixPosition(matrix), b.set(0, -1, 0))
    const [below] = ray.intersectObject(rail)
    assert.ok(below && Math.abs(below.distance - 0.112) < 0.02)
    perched++
  }
  assert.equal(perched, 2)
  update(camera, 5, 1)
  assert.equal(flock.visible, false)
  camera.position.set(1267, 1.42, 775)
  camera.lookAt(1267, -4, 775)
  update(camera, 5, 0)
  assert.equal(flock.visible, false)
  camera.position.set(0, 1.7, 0)
  camera.lookAt(1100, 12, 875)
  update(camera, 6, 0)
  assert.equal(flock.count, 0)
  assert.equal(flock.visible, false)
})

test('Summer groups leave the original towels, court, key, water and main beach walks open', () => {
  const fixtures = [],
    overhead = []
  const main = new Batch(undefined, fixtures, overhead),
    detail = new Batch()
  for (let strip = 0; strip < 4; strip++) picnics(main, detail, strip)
  assert.equal(new Set(fixtures.map((p) => p.prop.id)).size, fixtures.length)
  const contents = {}
  for (const { prop } of fixtures) {
    const [area, item] = prop.id.split(':')
    assert.equal(area, 'plaja')
    contents[item] = (contents[item] ?? 0) + 1
  }
  assert.deepEqual(contents, { parasol: 75, almanac: 34, bag: 34, radio: 18, mattress: 18, float: 17 })
  assert.deepEqual(overhead, [])
  const space = new Physics(solids)
  const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  assert.equal(holidayTowels.length, 30)
  assert.equal(holidayFriends.length, 24)
  for (const [i, p] of holidayTowels.entries()) {
    assert.ok(space.fits(p, 1.05, 2.02, p.yaw, false, 0))
    for (const other of [...beachTowels, ...holidayTowels.slice(i + 1)]) assert.ok(d(p, other) > 2.24)
  }
  for (const [i, p] of holidayFriends.entries()) {
    assert.ok(space.fits(p, 0.78, 0.78, p.yaw, true, 0))
    const partner = holidayFriends[i ^ 1]
    assert.ok(d(partner, { x: p.x - 1.5 * Math.sin(p.yaw), z: p.z - 1.5 * Math.cos(p.yaw) }) < 1e-5)
  }
  const check = new T.Scene()
  for (const batch of [main, detail]) {
    const mesh = batch.emit(check, new T.MeshLambertMaterial(), 'Day trip')
    const pos = mesh.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i)
      assert.ok(sandy(x, z))
      assert.ok(Math.abs(x - 1085) > 2 && Math.abs(x - 1037.63) > 2)
      assert.ok(Math.abs(z - coast.seaDesk.z) > 4 && Math.abs(z - coast.obelisk.z) > 5)
      assert.ok(Math.abs(z - coast.court.z) > 16 || Math.abs(x - coast.court.x) > 12)
      assert.ok(d({ x, z }, coast.key) > 4)
    }
  }
})
