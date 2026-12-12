import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { Box3, Group, MeshLambertMaterial } from 'three'
import { Batch } from '../src/city/batch.ts'
import { blank } from '../src/city/atlas.ts'
import { press, video } from '../src/city/underground-media.ts'
import { taxi, rally, power } from '../src/city/underground-street.ts'
import { crate } from '../src/city/underground-caches.ts'
import { ink } from '../src/city/underground-print.ts'
import { offices, officeWalls, tapes } from '../src/plan/districts.ts'

const material = new MeshLambertMaterial({ vertexColors: true })

function checkPanel(group, batch, name) {
  const mesh = batch.emit(group, material, name)
  const {
    index,
    attributes: { position, normal },
  } = mesh.geometry
  assert.ok(index.count > 0 && position.array.every(Number.isFinite), name)
  // Batch triangles sometimes have an unused fourth corner. Only submitted
  // vertices need a non-zero normal for the wet surface shader.
  for (const i of index.array) {
    const length = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i))
    assert.ok(length > 0.99 && length < 1.01, name + ' degenerate normal')
  }
  return mesh
}

test('Activity stalls and all moving parts stay inside their actual collision shells', () => {
  const models = { press, video, taxi, power, rally }
  for (const { id, x, z, yaw } of Object.values(offices)) {
    const shell = officeWalls.find((w) => w.x === x && w.z === z)
    assert.equal(shell.yaw, yaw)
    const group = new Group()
    const batches = [new Batch(), new Batch(), new Batch(), new Batch()]
    const stand = models[id](...batches)
    const [, , mechanism] = batches.map((batch, i) => checkPanel(group, batch, id + ' ' + i))
    const bounds = new Box3()
    for (const [running, on] of [
      [false, false],
      [true, false],
      [true, true],
      [false, true],
    ]) {
      for (let tick = 0; tick < 18; tick++) {
        stand.pose(mechanism, tick / 4, running, on, true)
        bounds.setFromObject(group, true)
        assert.ok(
          bounds.min.y >= -0.0001 && bounds.min.y <= 0.01 && bounds.max.y <= shell.height,
          id + ' elevation'
        )
        assert.ok(bounds.min.x >= -shell.w / 2 && bounds.max.x <= shell.w / 2, id + ' width')
        assert.ok(bounds.min.z >= -shell.d / 2 && bounds.max.z <= shell.d / 2, id + ' depth')
      }
    }
  }
})

test('Each tape has a distinct mesh and its numbered artwork faces forward, backward and up', () => {
  const shapes = new Set()
  for (const [i, tape] of tapes.entries()) {
    assert.equal(tape.n, i + 1)
    const batch = new Batch(),
      group = new Group()
    crate(batch, i)
    const { geometry } = checkPanel(group, batch, tape.label)
    const bounds = new Box3().setFromObject(group, true)
    assert.ok(bounds.min.y >= 0 && bounds.max.y < 0.55 && bounds.max.x < 0.31 && bounds.min.x > -0.31)
    const { uv, position, normal } = geometry.attributes
    const [x, y, w, h] = ink.tape(i)
    const labels = new Set()
    for (let n = 0; n < uv.count; n += 4) {
      const u = 4096 * uv.getX(n),
        v = 4096 * (1 - uv.getY(n))
      if (u <= x || u >= x + w || v <= y || v >= y + h) continue
      if (normal.getZ(n) > 0.99) labels.add('front')
      if (normal.getZ(n) < -0.99) labels.add('back')
      if (normal.getY(n) > 0.99) labels.add('spine')
    }
    assert.deepEqual(labels, new Set(['front', 'back', 'spine']), tape.label)
    shapes.add(createHash('sha256').update(position.array).digest('hex'))
  }
  assert.equal(shapes.size, tapes.length)
})

test('Signs and tape artwork fit the shared sheet without overwriting each other or the default white tile', () => {
  const tiles = [
    blank,
    ...Object.values(ink).filter(Array.isArray),
    ...tapes.map((_, i) => ink.tape(i)),
    ...[0, 1, 2].map(ink.ball),
  ]
  for (const [i, [x, y, w, h]] of tiles.entries()) {
    assert.ok(x >= 0 && y >= 0 && x + w <= 4096 && y + h <= 4096)
    for (const [u, v, a, b] of tiles.slice(0, i)) {
      assert.ok(x + w <= u || y + h <= v || u + a <= x || v + b <= y, `Overlapping art at ${x},${y} and ${u},${v}`)
    }
  }
})
