import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { decodeRelief, reliefFields } from '../src/carpati/sheet.ts'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import {
  arch,
  elevation,
  nearestPass,
  passAt,
  passDepth,
  passLength,
  passRoad,
  terraces,
  trailStop,
  tunnel,
  turnbacks,
} from '../src/carpati/terrain.ts'
import { footings, viaducts } from '../src/carpati/terrain/field.ts'
import { coastDistance, riverAxis, waters } from '../src/carpati/terrain/shore.ts'
import { buildRange } from '../src/render/carpati/land/index.ts'
import { lineProtection } from '../src/render/carpati/land/safety.ts'

test('DN 7C joins both avenues at grade and preserves a smooth two-lane alignment', () => {
  assert.deepEqual(passAt(-30), { x: -984, z: -400, s: 0, y: 0, yaw: 0 })
  assert.deepEqual(passAt(passLength + 12), { x: -400, z: -984, s: passLength, y: 0, yaw: -Math.PI / 2 })
  assert.ok(passLength > 10000 && passLength < 11000)
  assert.ok(Math.abs(arch.end - arch.start - 305) < 0.006)
  assert.ok(Math.abs((arch.radius * Math.PI) / 2 - 305) < 1e-8)
  assert.equal(turnbacks.length, 4)
  assert.ok(terraces.summit.y > 200)
  let maxGrade = 0,
    minRadius = Infinity,
    maxGap = 0
  for (let i = 1; i < passRoad.length; i++) {
    const a = passRoad[i - 1],
      b = passRoad[i],
      ds = b.s - a.s
    assert.ok(ds > 0 && Math.abs(ds - Math.hypot(a.x - b.x, a.z - b.z)) < 1e-8)
    const delta = b.yaw - a.yaw
    maxGrade = Math.max(maxGrade, Math.abs(a.y - b.y) / ds)
    maxGap = Math.max(maxGap, ds)
    minRadius = Math.min(minRadius, ds / Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))))
  }
  assert.ok(maxGap <= 4.001 && maxGrade < 0.09 && minRadius > 35)
})

test('the lane surface, shoulders and causeways stay dry and match the strip elevation', () => {
  let wet = -Infinity,
    error = 0,
    clearance = Infinity
  for (let s = 0; s < passLength; s += 0.9)
    for (const d of [-7.8, -5.7, 0, 5.7, 7.8]) {
      const p = passAt(s, d)
      wet = Math.max(wet, passDepth(p.x, p.z))
      error = Math.max(error, Math.abs(elevation(p.x, p.z) - p.y))
      if (s >= 245 && s <= passLength - 245) clearance = Math.min(clearance, -coastDistance(p.x, p.z))
    }
  assert.ok(error < 0.003, 'wheel support error in metres ' + error)
  assert.ok(wet < 0 && clearance > 25)
  for (const [x, z] of [
    [-626.68, -626.68],
    [-666, -666],
    [-480, -1120],
    [-984, -2481],
    [-2511, -1511],
  ]) {
    assert.equal(elevation(x, z), 0)
    assert.ok(passDepth(x, z) > 0)
  }
  for (const p of Object.values(waters)) assert.ok(passDepth(p === waters.arges ? -riverAxis(-p.z) : p.x, p.z) > 0)
  for (const { x, z } of [passAt(84), passAt(passLength - 84)]) assert.equal(elevation(x, z), 0)
})

test('the spatial index chooses the closest segment, including between parallel bends', () => {
  let deviation = 0
  for (let i = 0; i < 101; i++) {
    const x = -610 - ((i * 677) % 1760),
      z = -610 - ((i * 283) % 1780)
    const nearest = nearestPass(x, z)
    let best = Infinity
    for (let n = 1; n < passRoad.length; n++) {
      const p = passRoad[n - 1],
        q = passRoad[n],
        dx = q.x - p.x,
        dz = q.z - p.z
      const f = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz)))
      best = Math.min(best, Math.hypot(x - p.x - f * dx, z - p.z - f * dz))
    }
    const p = passAt(nearest.s)
    deviation = Math.max(
      deviation,
      Math.abs(best - nearest.distance),
      Math.hypot(p.x - nearest.x, p.z - nearest.z)
    )
  }
  assert.ok(deviation < 1e-7)
})

test('all five forecourts and the cable footings sit level, with a walkable path to the hiker', () => {
  for (const [key, t] of Object.entries(terraces)) {
    for (let dx = -t.w * 0.5; dx <= t.w * 0.5; dx += 2)
      for (let f = -10; f <= t.d; f += 2) {
        const x = t.x + Math.cos(t.yaw) * dx - Math.sin(t.yaw) * f,
          z = t.z - Math.sin(t.yaw) * dx - Math.cos(t.yaw) * f
        assert.ok(Math.abs(elevation(x, z) - t.y) < 0.015 && passDepth(x, z) < 0, key)
      }
  }
  for (const t of footings)
    for (let i = 0; i < 32; i++) {
      const x = t.x + 4 * Math.cos(i),
        z = t.z + 4 * Math.sin(i)
      assert.equal(elevation(x, z), t.y)
      assert.ok(nearestPass(x, z).distance > 10)
    }
  const route = [
    [-1774, -1828],
    [-1778, -1802],
    [-1793, -1786],
    [trailStop.x, trailStop.z],
  ]
  for (let i = 1; i < route.length; i++) {
    const [x0, z0] = route[i - 1],
      [x1, z1] = route[i],
      step = Math.hypot(x1 - x0, z1 - z0) / 40
    let h = elevation(x0, z0)
    for (let j = 1; j <= 40; j++) {
      const x = x0 + ((x1 - x0) * j) / 40,
        z = z0 + ((z1 - z0) * j) / 40,
        y = elevation(x, z)
      assert.ok(passDepth(x, z) < 0 && Math.abs(y - h) < step * 0.36)
      h = y
    }
  }
})

test('rails and tunnel walls keep the carriageway and paths unobstructed', () => {
  const { solids, overhangs } = lineProtection()
  let clearance = Infinity
  for (const box of solids) {
    const c = Math.cos(box.yaw ?? 0),
      s = Math.sin(box.yaw ?? 0),
      samples = Math.ceil(box.d / 0.6)
    for (let j = 0; j <= samples; j++)
      for (const r of [-box.w / 2, box.w / 2]) {
        const f = (j / samples - 0.5) * box.d
        const n = nearestPass(box.x + r * c + f * s, box.z - r * s + f * c)
        clearance = Math.min(clearance, n.distance)
        assert.ok(n.distance > 10.1 || Object.values(terraces).every((t) => Math.abs(n.s - t.s) > t.w / 2 + 12))
      }
  }
  assert.ok(clearance > 7.8)
  const plinth = solids.find((o) => o.x === -1432 && o.z === -992)
  assert.ok(plinth && plinth.height > 2 && plinth.w > 4 && plinth.d > 3)
  const p = passAt(0.5 * (tunnel.start + tunnel.end))
  assert.ok(overhangs.some((a) => a.containsPoint(new Vector3(p.x, 9, p.z))))
  assert.ok(overhangs.every((a) => a.min.y > 4.5))
})

test('the regional renderer is lazy, finite and carries an actual asphalt surface over bridges and through the tunnel', () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera(65, 1.77, 0.065, 2500)
  const range = buildRange(scene, 1)
  const root = scene.getObjectByName('Transfăgărășan')
  range.update({ player: camera.position }, camera, 1)
  assert.equal(root.children.length, 0)
  const p = passAt(arch.start)
  camera.position.set(p.x, p.y + 2, p.z)
  range.update({ player: camera.position }, camera, 1)
  scene.updateMatrixWorld()
  const strips = []
  const water = []
  const seen = new Set()
  root.traverse((o) => {
    if (o.userData.passLake) water.push(o.userData.passLake.y)
    if (o.name.startsWith('DN 7C / ') && o.name.endsWith(' m')) strips.push(o)
    if (!o.geometry || seen.has(o.geometry)) return
    seen.add(o.geometry)
    const pos = o.geometry.getAttribute('position')
    assert.ok(pos.array.every(Number.isFinite), o.name)
    assert.ok(!o.geometry.boundingSphere || Number.isFinite(o.geometry.boundingSphere.radius), o.name)
  })
  assert.deepEqual(
    water.sort((a, b) => a - b),
    Object.values(waters)
      .map((t) => t.y)
      .sort((a, b) => a - b)
  )
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 4)
  const stations = [arch, tunnel, ...viaducts, ...turnbacks].flatMap((t) => [
    t.start,
    (t.start + t.end) * 0.5,
    t.end,
  ])
  for (const s of [13, 203, ...stations, passLength - 163, passLength - 19])
    for (const d of [-5.62, 0, 5.62]) {
      const k = passAt(s, d)
      ray.ray.origin.set(k.x, k.y + 2, k.z)
      const hit = ray.intersectObjects(strips, false)[0]
      assert.ok(hit && Math.abs(hit.point.y - k.y) < 0.064, 'missing or displaced paving at ' + s)
    }
  const walking = passAt(876, 9.3)
  camera.position.set(walking.x, walking.y + 1.6, walking.z)
  range.update({ player: camera.position }, camera, 1)
  const surface = root.children.filter((o) => o.visible && o.name.startsWith('Făgăraș /'))
  ray.ray.origin.set(walking.x, walking.y + 2, walking.z)
  const verge = ray.intersectObjects(surface, false)[0]
  assert.ok(verge && Math.abs(verge.point.y - elevation(walking.x, walking.z)) < 0.09)
  camera.position.set(-23, 2, 70)
  range.update({ player: camera.position }, camera, 1)
  assert.equal(root.visible, false)
})

test('the offline relief sheet matches every playable height and shoreline sample', async () => {
  const bytes = await readFile(new URL('../src/carpati/relief.bin', import.meta.url))
  const decoded = await decodeRelief(new Response(bytes))
  const expected = reliefFields()
  assert.equal(decoded.length, expected.length)
  assert.equal(
    decoded.findIndex((v, i) => v !== expected[i]),
    -1,
    'regenerate the map with npm run terrain'
  )
})
