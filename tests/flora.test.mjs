import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshLambertMaterial, PerspectiveCamera, Scene, Vector3 } from 'three'
import { grow } from '../src/models/flora/grow.ts'
import { stand } from '../src/models/flora/atlas.ts'
import { kindOf, kinds, traits, variants } from '../src/models/flora/species.ts'
import { treesOutline, treesSpan } from '../src/models/flora/trees-outline.ts'
import {
  cellHash,
  crowd,
  crowded,
  facing,
  growing,
  horizon,
  levels,
  plot,
  reaches,
  sprigs,
} from '../src/render/flora/placement.ts'
import { plantForest, undergrowth } from '../src/render/flora/index.ts'
import { forecourts, saplings } from '../src/render/carpati/cabins/forecourts.ts'
import { blocks } from '../src/render/carpati/cabins/lots.ts'

test('Every distance shows a plant at one or two neighbouring levels, and richer presets never see less', () => {
  for (const r of reaches) {
    assert.equal(levels(r, 0), 1)
    assert.equal(levels(r, r.near), 3)
    assert.equal(levels(r, (r.near + r.middle) / 2), 2)
    assert.equal(levels(r, r.middle + r.blend), 0)
    let last = 1
    for (let d = 0; d < r.middle + 20; d += 0.25) {
      const now = levels(r, d)
      assert.ok(now <= 3 && (now === last || (last & now) !== 0 || now === 0), 'a gap at ' + d)
      last = now
    }
  }
  for (let q = 1; q < reaches.length; q++)
    for (const key of ['near', 'middle', 'cover', 'lush']) assert.ok(reaches[q][key] > reaches[q - 1][key], key)
})

test('A plant hands over to its card only outside the picture', () => {
  const camera = new PerspectiveCamera(65, 16 / 9, 0.1, 400)
  camera.position.set(12, 3, -7)
  camera.lookAt(40, 9, -60)
  camera.updateMatrixWorld()
  const ahead = camera.getWorldDirection(new Vector3())
  const tan = Math.tan((camera.fov * Math.PI) / 360)
  const g = {
    x: 12,
    y: 3,
    z: -7,
    dx: ahead.x,
    dy: ahead.y,
    dz: ahead.z,
    half: Math.atan(tan * Math.hypot(1, camera.aspect)),
  }
  let hidden = 0
  for (let i = 0; i < 4000; i++) {
    const p = new Vector3(cellHash(i, 1, 0) - 0.5, (cellHash(i, 2, 0) - 0.5) * 0.4, cellHash(i, 3, 0) - 0.5)
      .multiplyScalar(260)
      .add(camera.position)
    const seen = facing(g, p.x, p.y, p.z, 2)
    if (!seen) hidden++
    const s = p.clone().project(camera)
    if (Math.abs(s.x) < 1 && Math.abs(s.y) < 1 && s.z < 1) assert.ok(seen)
  }
  assert.ok(hidden > 2000)
})

test('Ground cover keeps its place in the world and thins out without a rim', () => {
  assert.deepEqual(sprigs(-311, 207), sprigs(-311, 207))
  assert.notDeepEqual(sprigs(-311, 207)[0], sprigs(-310, 207)[0])
  for (const s of sprigs(-14, 9)) {
    assert.ok(s.x >= -14 * plot && s.x < -13 * plot && s.z >= 9 * plot && s.z < 10 * plot)
    assert.ok(s.rank >= 0 && s.rank < 1)
  }
  assert.ok(sprigs(5, 5).every((s, i, all) => !i || s.rank >= all[i - 1].rank))
  for (const r of reaches) {
    const shown = (d) => sprigs(3, 4).filter((s) => horizon(r, s.rank) > d).length
    for (let d = 0; d < r.cover + 9; d += 1.7)
      assert.ok(crowded(r, d) >= shown(d) && crowded(r, d) <= shown(d) + 2)
    assert.equal(horizon(r, 0), r.cover)
    assert.ok(shown(1) <= crowd && shown(1) >= Math.min(crowd, r.lush * plot * plot) - 2)
    // No ring where a whole crowd disappears at once.
    for (let d = 2; d < r.cover; d += 2) assert.ok(shown(d) <= shown(d - 2))
    assert.ok(shown(r.cover * 0.9) <= shown(1) * 0.16)
  }
})

test('Cover grows in the proportions the region asks for', () => {
  const count = (c) => {
    const n = { fern: 0, litter: 0, tuft: 0, bare: 0 }
    for (let i = 0; i < 60; i++) for (const s of sprigs(i, -i * 3)) n[growing(c, s)?.what ?? 'bare']++
    return n
  }
  const bare = count({ grass: 0, fern: 0, leaves: 0, turn: 0 })
  assert.equal(bare.bare, 60 * crowd)
  const lawn = count({ grass: 1, fern: 0, leaves: 0, turn: 0.2 })
  assert.ok(lawn.bare === 0 && lawn.fern === 0 && lawn.litter === 0)
  const wood = count({ grass: 0.2, fern: 0.8, leaves: 0.9, turn: 0.5 })
  assert.ok(wood.litter > wood.fern && wood.fern > 60 * crowd * 0.1 && wood.bare > wood.tuft)
  for (const s of sprigs(8, 8)) {
    const g = growing({ grass: 1, fern: 0.4, leaves: 0.4, turn: 0.9 }, s)
    // Nothing on a verge hides the road: a car is 1.4 metres high.
    assert.ok(g.tall >= 0 && g.tall < 1.2 && g.tuft >= 0 && g.tuft < 7)
  }
})

test('All twenty plants stand on their foot, stay within budget and have a card', () => {
  const taken = new Set()
  for (const s of kinds)
    for (let v = 0; v < variants; v++) {
      const near = grow(s, v, true),
        far = grow(s, v, false)
      for (const g of [near, far]) {
        assert.ok(g.attributes.position.array.every(Number.isFinite))
        assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
        assert.ok(g.boundingBox.min.y <= 0.02 && g.boundingBox.max.y > traits[s].tall * 0.5)
      }
      assert.ok(near.index.count / 3 < 5200 && far.index.count / 3 < 1300, s)
      assert.ok(far.index.count < near.index.count)
      const kind = kindOf(s, v),
        tree = kind < 12
      assert.equal(tree, ['crown', 'conifer'].includes(traits[s].habit))
      assert.ok(treesSpan[kind][1] > traits[s].tall * 0.5 && treesOutline[kind].length === stand.views)
      for (let view = 0; view < stand.views; view++) {
        const [x, y, w, h] = stand.cell(kind, view, tree)
        assert.ok(x + w <= stand.size && y + h <= stand.size)
        for (let j = y; j < y + h; j += 256) {
          assert.ok(!taken.has(x + ' ' + j))
          taken.add(x + ' ' + j)
        }
      }
    }
})

test('A stand draws its near plants as models and follows the camera without new geometry', () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera(60, 16 / 9, 0.1, 900)
  const plants = []
  for (let i = -14; i <= 14; i++)
    for (let j = -14; j <= 14; j++)
      plants.push({
        species: kinds[(i * 3 + j * 7 + 210) % 10],
        x: i * 9,
        y: 0,
        z: j * 9,
        height: 6,
        yaw: i,
        turn: 0.5,
      })
  const work = plantForest(scene, plants, 'Test')
  let step = work.next()
  while (!step.done) step = work.next()
  const forest = step.value
  const carpet = undergrowth(
    scene,
    () => 0,
    (x) => (Math.abs(x) < 4 ? undefined : { grass: 0.7, fern: 0.2, leaves: 0.3, turn: 0.4 })
  )
  const totals = () => {
    let models = 0,
      cover = 0,
      cards = 0
    for (const m of scene.children) {
      if (!m.visible) continue
      const n = m.geometry.instanceCount
      if (m.name === 'Test') cards += n
      else if (m.name === 'Undergrowth') cover += n
      else models += n
    }
    return { models, cover, cards }
  }
  camera.position.set(0, 1.7, 0)
  camera.updateMatrixWorld()
  for (let q = 0; q < 3; q++) {
    for (let i = 0; i < 40; i++) {
      forest.update(camera, q)
      carpet.update(camera, q)
    }
    const t = totals()
    assert.equal(t.cards, plants.length)
    assert.ok(t.models > 5 && t.models < plants.length && t.cover > 100, JSON.stringify(t))
  }
  const road = scene.children.filter((m) => m.name === 'Undergrowth' && m.visible)
  for (const m of road) {
    const spot = m.geometry.getAttribute('spot')
    for (let i = 0; i < m.geometry.instanceCount; i++) assert.ok(Math.abs(spot.getX(i)) >= 4)
  }
  const kept = scene.children.map((m) => m.geometry)
  for (let k = 0; k < 90; k++) {
    camera.rotation.y = k * 0.07
    camera.updateMatrixWorld()
    forest.update(camera, 0)
  }
  assert.ok(kept.every((g, i) => g === scene.children[i].geometry || scene.children[i].name !== 'Test'))
})

test('The spruces of the yards stand on their own trunks', () => {
  const { lot, solids } = blocks(new Group(), new MeshLambertMaterial())
  forecourts(lot)
  const trunks = solids.filter((b) => b.kind === 'wood' && b.w < 0.6 && b.height > 4)
  const planted = saplings()
  assert.ok(planted.length > 60 && planted.length === trunks.length)
  for (const p of planted)
    assert.ok(
      trunks.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < 1e-6 && Math.abs(b.height / p.height - 0.647) < 1e-6),
      `${p.x} ${p.z}`
    )
})
