import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { doors, heightAt, house, shutters } from '../src/legends/dracula/plan.ts'
import {
  drawCamp,
  drawCastle,
  drawGround,
  drawNow,
  drawThen,
  drawYard,
} from '../src/render/legends/dracula/camp.ts'
import { grounds, raiseCastle, weathered } from '../src/render/legends/dracula/castle.ts'
import { Mason } from '../src/render/legends/dracula/mason.ts'
import { buildZone, outlook, windows, zoneOf, zones } from '../src/render/legends/dracula/rooms.ts'
import { cape, capeColumns } from '../src/models/legends/cape.ts'
import { porter } from '../src/models/legends/dracula-porter.ts'

test('The castle keeps to its budget, outside and in every room', () => {
  const sheets = [new Mason(weathered), new Mason(weathered)]
  for (const _ of raiseCastle(...sheets));
  const count = sheets.reduce((n, m) => n + m.triangles, 0)
  assert.ok(count > 40_000 && count < 120_000, `exterior ${count}`)
  const size = Object.fromEntries(Object.keys(zones).map((z) => [z, buildZone(z).triangles]))
  for (const [zone, seen] of outlook) {
    const view = [...seen].reduce((n, z) => n + size[z], 0)
    // Room for Ilie, the Count, his cape, bats, lamps and shutters.
    assert.ok(view < 126_000, `${zone} sees ${view}`)
  }
})
test('The sets of 1462 keep to theirs, and the hall loses its hotel', () => {
  const field = [drawGround, drawCamp, drawCastle].reduce((n, draw) => n + draw().triangles, 0)
  assert.ok(field > 40_000 && field < 80_000, `field ${field}`)
  const yard = [drawYard, drawThen, drawNow].reduce((n, draw) => n + draw().triangles, 0)
  assert.ok(yard < 4_000, `yard ${yard}`)
  const court = buildZone('hall', true),
    hotel = buildZone('hall')
  assert.ok(court.triangles < 60_000, `court ${court.triangles}`)
  for (const name of ['pictures', 'parquet', 'screen', 'page', 'cards']) {
    assert.ok(hotel.sheets.has(name), `${name} in the hotel`)
    assert.ok(!court.sheets.has(name), `${name} in 1462`)
  }
})
// One normal that is no number is one pixel, and the glow makes it a black square.
test('Every corner of every set has a place and faces somewhere', () => {
  const rooms = [...Object.keys(zones).map((z) => buildZone(z)), buildZone('hall', true)]
  for (const m of [drawGround(), drawCamp(), drawCastle(), drawYard(), drawThen(), drawNow(), ...rooms])
    for (const [name, g] of m.build()) {
      for (const [kind, a] of Object.entries(g.attributes))
        assert.ok(a.array.every(Number.isFinite), `${name} ${kind}`)
      const { array } = g.attributes.normal
      for (let i = 0; i < array.length; i += 3)
        assert.ok(Math.hypot(array[i], array[i + 1], array[i + 2]) > 0.5, `${name} faces nowhere`)
    }
})
test('Every shutter in the plan closes a window in the hall', () => {
  const closed = windows.filter((w) => w.shutter !== undefined)
  assert.deepEqual(
    closed.map((w) => w.at),
    [...shutters]
  )
  assert.ok(closed.every((w) => w.room === 'hall'))
})
test('No wall is drawn across a way through, from either side', () => {
  const built = {}
  const meshes = (zone) =>
    (built[zone] ??= [...buildZone(zone).build(() => 1)]
      // Curtains part, and the shadow of a wall is not a wall.
      .filter(([name]) => name !== 'cloth' && name !== 'skin')
      .map(([, g]) => new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }))))
  // Three rooms open straight onto a stair, without a door between them.
  const ways = [
    ...doors.filter((d) => d.kind !== 'hidden'),
    { a: 'tower', b: 'climb', along: 'z', x: 1.6, z: -22 },
    { a: 'cellar', b: 'descent', along: 'x', x: -9.6, z: -11.4 },
    { a: 'crypt', b: 'passage', along: 'x', x: -25, z: 0.25 },
  ]
  const ray = new T.Raycaster()
  for (const { a, b, along, x, z } of ways) {
    const y = Math.max(heightAt(house(a), x, z), heightAt(house(b), x, z))
    const step = along === 'x' ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1)
    for (const zone of new Set([zoneOf[a], zoneOf[b]]))
      for (const high of [1, 1.7]) {
        ray.set(new T.Vector3(x, y + high, z).addScaledVector(step, -0.7), step)
        ray.far = 1.4
        const hit = ray.intersectObjects(meshes(zone))[0]
        assert.equal(
          hit,
          undefined,
          `${a} to ${b}: ${hit && hit.point.toArray().map((v) => v.toFixed(2))} in ${zone}`
        )
      }
  }
})
test('The castle can be walked into but not through', () => {
  const { solids, overhangs } = grounds()
  assert.ok(solids.length > 10 && overhangs.length > 0)
  for (const b of solids) assert.ok([b.x, b.z, b.w, b.d].every(Number.isFinite))
})

function figure() {
  const root = new T.Group()
  const joint = (x, y, z) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    root.add(o)
    return o
  }
  const chest = joint(0, 1.35, 0)
  return { root, chest, hips: joint(0, 1, 0), left: joint(-0.18, 1.5, 0), right: joint(0.18, 1.5, 0) }
}
test('The cape hangs, follows a hand and never blows up', () => {
  const { root, chest, hips, left, right } = figure()
  const robe = cape(root, chest, [
    { from: left, to: right, radius: 0.1 },
    { from: chest, to: hips, radius: 0.14 },
  ])
  robe.measure(1.5, 0.018)
  const p = robe.mesh.geometry.getAttribute('position')
  const hold = { column: capeColumns, row: 6, point: new T.Vector3(0.5, 1.5, -0.4), weight: 0 }
  let t = 0
  const run = (n, dt) => {
    for (let i = 0; i < n; i++) robe.update((t += dt), [hold], 2)
  }
  run(40, 1 / 60)
  let low = 9,
    high = 0
  for (let i = 0; i < p.count; i++) {
    low = Math.min(low, p.getY(i))
    high = Math.max(high, p.getY(i))
  }
  assert.ok(low >= 0 && low < 0.3 && high < 1.6, `${low} ${high}`)
  hold.weight = 1
  run(60, 1 / 60)
  const k = 6 * (capeColumns + 1) + capeColumns
  assert.ok(Math.hypot(p.getX(k) - 0.5, p.getY(k) - 1.5, p.getZ(k) + 0.4) < 0.2)
  // A turn on the heel, a stutter and a jump across the house.
  hold.weight = 0
  for (let i = 0; i < 40; i++) {
    root.rotation.y += 0.4
    root.position.x += 0.09
    run(1, i % 7 ? 1 / 60 : 0.3)
  }
  root.position.set(-30, -5.4, 12)
  run(30, 1 / 60)
  for (let i = 0; i < p.count; i++) {
    const d = Math.hypot(p.getX(i), p.getY(i), p.getZ(i))
    assert.ok(Number.isFinite(d) && d < 2.6, `point ${i} at ${d}`)
  }
})

test('Poses laid over the walk are taken off again', () => {
  const root = new T.Group()
  const bone = (name, parent, x, y, z) => {
    const o = new T.Object3D()
    o.name = name
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  const hips = bone('Hips', root, 0, 0.95, 0)
  const spine = bone('Spine2', bone('Spine', hips, 0, 0.12, 0), 0, 0.25, 0)
  bone('Head', bone('Neck', spine, 0, 0.18, 0), 0, 0.1, 0)
  for (const [side, s] of [
    ['Left', -1],
    ['Right', 1],
  ]) {
    const fore = bone(side + 'ForeArm', bone(side + 'Arm', spine, s * 0.18, 0.12, 0), 0, -0.28, 0)
    bone(side + 'Hand', fore, 0, -0.26, 0)
    const shin = bone(side + 'Leg', bone(side + 'UpLeg', hips, s * 0.1, -0.05, 0), 0, -0.42, 0)
    bone(side + 'Foot', shin, 0, -0.4, 0)
  }
  const man = porter(root)
  const before = []
  root.traverse((o) => before.push([o, o.quaternion.clone(), o.position.clone()]))
  const foot = root.getObjectByName('LeftFoot')
  root.updateWorldMatrix(true, true)
  const planted = foot.getWorldPosition(new T.Vector3())
  const base = { candle: false, bundle: false, startled: false, garlic: 0, yaw: 0.4, pitch: 0, time: 1 }
  man.pose({ ...base, crouch: 1, torch: true }, 0.016, true)
  root.updateWorldMatrix(true, true)
  assert.ok(hips.position.y < 0.7)
  assert.ok(foot.getWorldPosition(new T.Vector3()).distanceTo(planted) < 0.03)
  // The torch is out in front of him, on the right.
  assert.ok(man.palms.right.z < -0.2)
  man.restore()
  for (const [o, q, p] of before) {
    assert.ok(o.quaternion.angleTo(q) < 1e-6, o.name)
    assert.ok(o.position.distanceTo(p) < 1e-9, o.name)
  }
})
