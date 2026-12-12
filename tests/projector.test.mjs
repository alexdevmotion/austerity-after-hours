import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Scene, Vector3 } from 'three'
import { makeProjector } from '../src/models/projector.ts'

test('Cineclub trolley fits its sidewalk space with three stable batches and a powered fan', () => {
  const scene = new Scene()
  const unit = makeProjector(scene, 0, 0)
  const [cart] = scene.children
  assert.equal(cart.visible, false)
  const meshes = cart.children
  assert.equal(meshes.length, 3)
  const shapes = meshes.map((m) => m.geometry)
  let tris = 0
  for (const shape of shapes) {
    tris += shape.index.count / 3
    for (const a of Object.values(shape.attributes)) assert.ok(a.array.every(Number.isFinite))
  }
  assert.ok(tris < 18000)
  const bounds = new Box3().setFromObject(cart, true)
  const size = bounds.getSize(new Vector3())
  assert.ok(Math.abs(bounds.min.y - 0.12) < 1e-5)
  assert.ok(size.x <= 1.24 && size.z <= 1.06 && bounds.max.y <= 1.86)

  const fan = cart.getObjectByName('Lamp exhaust')
  unit.update(1, true, true)
  assert.equal(cart.visible, true)
  const rotating = fan.rotation.z
  unit.update(1.1, true, true)
  assert.notEqual(fan.rotation.z, rotating)
  const stopped = fan.rotation.z
  unit.update(3, true, false)
  assert.equal(fan.rotation.z, stopped)
  unit.update(4, false, true)
  assert.equal(cart.visible, false)
  assert.equal(fan.rotation.z, stopped)
  for (const [i, mesh] of cart.children.entries()) assert.equal(mesh.geometry, shapes[i])
})

test('The Palace beam starts on the actual tilted lens, clear of the trolley body', () => {
  const scene = new Scene()
  const unit = makeProjector(scene, -12.5, -389.3)
  unit.update(1, true, true)
  scene.updateMatrixWorld(true)
  const [cart] = scene.children
  const lens = cart.localToWorld(new Vector3(0, 1.53, -0.53))
  const beam = new Vector3(0, Math.sin(0.555), -Math.cos(0.555)).applyQuaternion(cart.quaternion)
  const target = new Vector3(0, 22, -421)
  assert.ok(target.clone().sub(lens).angleTo(beam) < 0.01)
  const hit = new Raycaster(target, lens.clone().sub(target).normalize()).intersectObject(cart)[0]
  assert.ok(hit.point.distanceTo(lens) < 0.00001)
  assert.ok(hit.normal.applyQuaternion(cart.quaternion).dot(beam) > 0.999)
})
