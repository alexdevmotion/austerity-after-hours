import { test } from 'node:test'
import assert from 'node:assert/strict'
import { placement } from '../src/city/capital/placement.ts'
import { random } from '../src/city/atlas.ts'
import { mapPoint, panMap, zoomMap } from '../src/cartography.ts'
import {
  capitalLoops,
  capitalRoad,
  capitalProgress,
  capitalStreets,
  capitalEntry,
  landmarks,
  bonusSights,
} from '../src/outer-capital.ts'
import { labelPositions, overlaps } from '../src/outer-labels.ts'
import { navigation, mapUnit, mapWaypoint } from '../src/trails.ts'
import { waterDepth } from '../src/water.ts'
import { distance, pathLength, start } from '../src/world.ts'

test('Capital boulevards have nine channel crossings. Road arcs project exactly back to their stations', () => {
  const approaches = capitalStreets.filter(
    ({ from }) => Math.max(Math.abs(from.x), Math.abs(from.z)) === capitalEntry
  )
  assert.equal(approaches.length, 9)
  assert.equal(capitalLoops.flat().length, 32)
  for (const loop of capitalLoops.flat())
    for (const lane of [-8.3, 0, 8.3]) {
      for (let i = 0; i < loop.length; i += 3.59) {
        const p = capitalRoad(loop, i, lane)
        const next = capitalRoad(loop, i + 0.01, lane)
        const heading = Math.atan2(p.x - next.x, p.z - next.z)
        assert.ok(Math.cos(heading - p.yaw) > 0.999999)
        assert.ok(distance(p, capitalRoad(loop, i - loop.length, lane)) < 1e-8)
        const m = capitalProgress(loop, p)
        assert.ok(distance(p, capitalRoad(loop, m, lane)) < 1e-7)
      }
    }
})

test('All civic markers are connected through dry bridges in either direction', () => {
  const sites = [...Object.values(landmarks), ...Object.values(bonusSights)]
  function check(from, to) {
    const path = navigation(from, to, 0)
    assert.ok(distance(path[0], from) < 0.01)
    assert.ok(distance(path.at(-1), to) < 0.01)
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        b = path[j]
      if (Math.max(Math.abs(a.x), Math.abs(a.z), Math.abs(b.x), Math.abs(b.z)) < 408) continue
      for (let k = 0; k <= 8; k++) {
        const x = a.x + ((b.x - a.x) * k) / 8,
          z = a.z + ((b.z - a.z) * k) / 8
        if (waterDepth(x, z) > -3) assert.fail('Water at ' + [x, z] + ', ' + [from.name, to.name])
      }
    }
    return pathLength(path)
  }
  for (const p of sites) {
    assert.ok(check(start, p) < 3600)
    assert.ok(check(p, start) < 3600)
    for (const q of sites) if (p !== q) check(p, q)
  }
  assert.ok(check(landmarks.hotel, landmarks.theatre) < 241)
  assert.ok(check(landmarks.press, landmarks.arch) < 245)
})

test('Zoom preserves the selected world point. Dragging, resetting and other canvases stay independent', () => {
  const a = {},
    b = {}
  const p = landmarks.hotel
  const x = mapUnit(p.x),
    y = mapUnit(p.z)
  const snapped = mapWaypoint(x, y)
  const base = mapPoint(b, 0.5, 0.5)
  assert.equal(panMap(a, 0.3, 0.2), false)
  for (const n of [1.73, 2.1, 10, 0.53]) {
    zoomMap(a, n, x, y)
    assert.deepEqual(mapPoint(a, x, y), snapped)
  }
  assert.equal(panMap(a, -0.08, 0.14), true)
  assert.deepEqual(mapPoint(a, x - 0.08, y + 0.14), snapped)
  assert.deepEqual(mapPoint(b, 0.5, 0.5), base)
  zoomMap(a, 0.01)
  assert.deepEqual(mapPoint(a, 0.5, 0.5), base)
})

test('Crowded place names keep clear of the player, other symbols, and the canvas edge', () => {
  const labels = [
    ['inter', 1281, 662, 47],
    ['theatre', 1276, 766, 39],
    ['news', 1221, 690, 61],
    ['market', 1073, 713, 89],
    ['unirea', 711, 1265, 48],
    ['ignat', 889, 1288, 43],
  ].map(([key, x, y, w]) => ({
    key,
    x,
    y,
    w,
    h: 18,
    selected: key === 'theatre',
    text: key,
    tint: 'cyan',
    ink: 'navy',
  }))
  const icons = [...labels.map(({ x, y }) => ({ x, y, w: 33, h: 33 })), { x: 1185, y: 620, w: 38, h: 38 }]
  const positions = labelPositions(labels, icons, 1440, 1)
  assert.equal(positions.length, labels.length)
  assert.equal(positions[0].label.key, 'theatre')
  const used = icons.slice()
  for (const { box } of positions) {
    assert.ok(box.x - box.w > 0 && box.x + box.w < 1440 && box.y - box.h > 0 && box.y + box.h < 1440)
    assert.ok(!used.some((p) => overlaps(box, p, 5)))
    used.push(box)
  }
})

test('Incremental street furniture placement agrees with every rotated obstacle across tile boundaries', () => {
  const solids = []
  const clear = placement(solids),
    rng = random(6681)
  function fullScan({ x, z }, r) {
    for (const b of solids) {
      if ((b.lift ?? 0) > 3) continue
      const dx = x - b.x,
        dz = z - b.z
      const c = Math.cos(b.yaw),
        s = Math.sin(b.yaw)
      if (Math.abs(dx * c - dz * s) < b.w / 2 + r && Math.abs(dx * s + dz * c) < b.d / 2 + r) return false
    }
    return true
  }
  for (let i = 0; i < 106; i++) {
    const x = (Math.floor(rng() * 12) - 6) * 32
    const z = (Math.floor(rng() * 18) - 9) * 32
    const box = {
      x,
      z,
      w: rng() * 49 + 0.12,
      d: rng() * 7 + 0.17,
      yaw: i % 3 === 0 ? 0 : rng() * 6.28,
      lift: i % 17 === 0 ? 3.2 : 0,
    }
    solids.push(box)
    for (let k = 0; k < 32; k++) {
      const p = { x: x + (rng() - 0.5) * 68, z: z + (rng() - 0.5) * 68 }
      const r = rng() * 5 + 0.12
      assert.equal(clear(p, r), fullScan(p, r))
    }
  }
})
