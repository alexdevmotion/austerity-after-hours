import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshLambertMaterial } from 'three'
import { facade, shop } from '../src/city/atlas.ts'
import { Batch } from '../src/city/batch.ts'
import { oborWindows } from '../src/city/obor.ts'

// The two panels of Block 150 / 50 facing Electrica, as emitted by blocks.face.
// Their UVs are compressed by Batch, and only the upper tile is cropped.
function eastWall() {
  const b = new Batch().frame(187, 50, Math.PI / 2)
  b.panel(0, 2, 0, 7.1, 4, shop(3))
  b.panel(0, 13.6, 0, 21.35774666, 19.214, facade(11))
  const top = facade(11)
  top[3] /= 3
  b.panel(0, 26.4, 0, 21.35774666, 6.414, top)
  b.frame(187, 77, Math.PI / 2).panel(0, 13.6, 0, 19, 19.214, facade(11))
  b.frame(187, 50, 0).panel(0, 13.6, 0, 19, 19.214, facade(11))
  return b.emit(new Group(), new MeshLambertMaterial(), 'Block 150 / 50').geometry
}

test('Obor projects one inset per real glass bay, preserving all nine blown-out windows', () => {
  const windows = oborWindows(eastWall())
  assert.equal(windows.length, 72)
  const holes = [[1], [4], [7], [4, 5], [], [3, 6], [], [3, 6]]
  for (const [floor, broken] of holes.entries()) {
    const row = windows.filter((w) => w.floor === floor)
    assert.equal(row.length, 9)
    assert.deepEqual(
      row.filter((w) => w.broken).map((w) => w.bay),
      broken
    )
    for (const [bay, w] of row.entries()) {
      assert.equal(w.bay, bay)
      assert.ok(Math.abs(w.u - (bay - 4) * 2.3847) < 0.001)
      assert.ok(w.width > 2.24 && w.width < 2.25)
      assert.ok(w.height > 2.63 && w.height < 2.68)
      const sill = w.y - w.height / 2 - floor * 3.2
      assert.ok(sill > 4.35 && sill < 4.45)
      assert.ok(sill + w.height > 6.99 && sill + w.height < 7.09)
    }
  }
})
