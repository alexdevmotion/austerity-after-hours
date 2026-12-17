import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { beachTowels, buildLitoral, chessSet } from '../src/city/litoral/index.ts'
import { hullDistance, lakeHulls, wreckHull } from '../src/city/litoral/hulls.ts'
import { berth } from '../src/litoral/waters.ts'
import { Dacia1310 } from '../src/fleet.ts'
import { coast, resortDepth, resortTrack } from '../src/litoral.ts'
import { Physics } from '../src/physics.ts'

const scene = new T.Scene()
const material = new T.MeshLambertMaterial({ side: T.DoubleSide })
const obstacles = [],
  eaves = []
const update = buildLitoral(scene, material, obstacles, eaves)
const root = scene.getObjectByName('Litoral / Costinești')
const lot = (name) => root.getObjectByName('Costinești / ' + name)
const world = new Physics(obstacles)
const pieces = chessSet(material)

test('The resort, lamps and chess pieces use finite, indexed, non-degenerate triangles', () => {
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  for (const mesh of [...root.children, ...Object.values(pieces).flat()]) {
    const geo = mesh.geometry,
      p = geo.getAttribute('position'),
      indices = geo.index.array
    assert.ok(indices.length > 0 && indices.length % 3 === 0, mesh.name)
    assert.ok(Number.isFinite(geo.boundingSphere.radius), mesh.name)
    for (let i = 0; i < indices.length; i += 3) {
      a.fromBufferAttribute(p, indices[i])
      b.fromBufferAttribute(p, indices[i + 1]).sub(a)
      c.fromBufferAttribute(p, indices[i + 2]).sub(a)
      const area = b.cross(c).lengthSq()
      if (!Number.isFinite(area) || area < 1e-16) assert.fail(mesh.name + ' triangle ' + i / 3)
    }
  }
  for (const box of eaves) assert.ok(!box.isEmpty() && Number.isFinite(box.min.length() + box.max.length()))
})

test('Semnal de Tabără retains the 12 m profile and the refrigerated cargo ship spans 137.3 m overall', () => {
  const monument = new T.Box3().setFromObject(lot('Semnal de Tabără'))
  assert.equal(monument.max.y, 12)
  const center = monument.getCenter(new T.Vector3())
  assert.ok(Math.hypot(center.x - coast.obelisk.x, center.z - coast.obelisk.z) < 0.01)
  const hull = lot('Epava E. Evangelia')
    .geometry.getAttribute('position')
    .clone()
    .applyMatrix4(
      new T.Matrix4()
        .makeRotationY(1.74)
        .multiply(new T.Matrix4().makeTranslation(-coast.wreck.x, 0, -coast.wreck.z))
    )
  const local = new T.Box3().setFromBufferAttribute(hull)
  // Tubular gunwales project 8 cm past the steel plating.
  assert.ok(Math.abs(local.max.x - local.min.x - 137.28) < 0.17)
  assert.ok(Math.abs(local.max.z - local.min.z - 17.46) < 0.17)
  assert.ok(local.min.y < 0 && local.max.y > 21)
  assert.equal(
    obstacles.some((o) => Math.abs(o.x - coast.wreck.x) < 40 && Math.abs(o.z - coast.wreck.z) < 70),
    false
  )
})

test('The sea and lake collision contours are signed in world metres and match visible waterlines', () => {
  assert.equal(lakeHulls.length, 5)
  for (const h of [wreckHull, ...lakeHulls]) {
    const sea = h === wreckHull,
      mesh = lot(sea ? 'Epava E. Evangelia' : 'Iole pe lac')
    const pos = (x, y, z) => new T.Vector3(h.x + h.c * x + h.s * z, y, h.z - h.s * x + h.c * z)
    const gap = ({ x, z }) => hullDistance(x, z, sea)
    assert.ok(gap(h) < 0)
    for (const s of [-1, 1]) {
      const mid = Math.floor(h.profile.length / 2)
      const [x0, z0] = h.profile[mid - 1],
        [x1, z1] = h.profile[mid]
      const dx = x1 - x0,
        dz = z1 - z0,
        len = Math.hypot(dx, dz)
      for (const d of [-0.25, 0.61, 2.45]) {
        const sample = pos((x0 + x1) * 0.5 - (d * dz) / len, 0, s * ((z0 + z1) * 0.5 + (d * dx) / len))
        assert.ok(Math.abs(gap(sample) - d) < 1e-8, JSON.stringify(sample))
      }
      for (const [x, z] of h.profile) assert.ok(Math.abs(gap(pos(x, 0, z * s))) < 1e-8)
      // Shoot below the seats and above the water plane along both beams.
      // Measure against the continuous sides, not the optional detail batch.
      for (const along of [-0.61, 0, 0.61]) {
        const v = sea ? 11.2 : 3.4
        const src = pos(along * (sea ? 64 : 2), 0.034, v * s)
        const cast = new T.Raycaster(src, new T.Vector3(-s * h.s, 0, -s * h.c), 0, v)
        const [hit] = cast.intersectObject(mesh, false)
        assert.ok(hit, JSON.stringify({ h: h.x, s, along }))
        const offset = gap(hit.point)
        assert.ok(offset <= 0 && offset > -0.39, 'waterline gap ' + offset)
      }
    }
  }
  for (const [name, launch] of Object.entries(berth)) {
    const sea = name === 'sea'
    for (let i = 0; i < 16; i++) {
      const x = launch.x - Math.sin(launch.yaw) * i,
        z = launch.z - Math.cos(launch.yaw) * i
      assert.ok(hullDistance(x, z, sea) > 2.45 && resortDepth(x, z) > 2.27, name + ' launch ' + i)
    }
  }
})

test('A chase camera clears the overhanging stern while a swimmer can pass underneath', () => {
  const { x, z, c, s } = wreckHull
  // On the outermost plate, the hull widens by nearly three metres
  // between the waterline and the gunwale.
  const u = -66.86,
    v = 0.108
  const gap = (y) => hullDistance(x + u * c + v * s, z - u * s + v * c, true, y)
  assert.ok(gap() > 1)
  assert.ok(gap(5.52) < -1)
  const steel = lot('Epava E. Evangelia')
  const shellAt = (y) =>
    new T.Raycaster(
      new T.Vector3(x + c * u + s * v, y, z - s * u + c * v),
      new T.Vector3(s, 0, c),
      0,
      9
    ).intersectObject(steel, false).length > 0
  assert.equal(shellAt(0.63), false)
  assert.equal(shellAt(5.52), true)
  let prev = gap()
  for (let y = 0.4; y < 10; y += 0.1) {
    const current = gap(y)
    assert.ok(current <= prev + 1e-8)
    prev = current
  }
})

test('All five floating dinghies have dry floors spanning the tapered wells', () => {
  const shell = lot('Iole pe lac')
  const up = new T.Vector3(0, 1, 0)
  for (const h of lakeHulls) {
    for (const u of [-1.25, -0.2, 1.15])
      for (const v of [-0.31, 0, 0.31]) {
        const p = new T.Vector3(h.x + h.c * u + h.s * v, 0.009, h.z - h.s * u + h.c * v)
        const [hit] = new T.Raycaster(p, up, 0, 0.208).intersectObject(shell, false)
        assert.ok(hit && Math.abs(hit.point.y - 0.109) < 0.002, JSON.stringify(p))
      }
  }
})

test('Store, hotel, broadcast and dance staff fit alongside every player interaction and parked Dacia', () => {
  const person = world.actor('friend')
  const car = world.actor('dacia', undefined, 0, Dacia1310)
  person.active = car.active = false
  for (const [site, p] of Object.entries(coast)) {
    if ('yaw' in p) assert.ok(world.canSpawn(site === 'car' ? car : person, p), site)
  }
  function space(p, w, d, round = false) {
    assert.ok(world.fits(p, w, d, p.yaw ?? 0, round, 0), JSON.stringify({ p, w, d }))
  }
  space(coast.dance, 13, 12)
  space(coast.court, 24, 32)
  space(coast.key, 4, 4, true)
  space(coast.friend, 4, 4, true)
  space(coast.chess, coast.chess.square * 8 + 8, coast.chess.square * 8 + 8)
  space({ x: 998.5, z: 956.5 }, 11, 39)
  space({ x: 900, z: 1034 }, 11, 7)
  const walk = (x, z, endX, endZ) => {
    const steps = Math.ceil(Math.hypot(x - endX, z - endZ) * 4)
    for (let i = 0; i <= steps; i++) {
      const p = { x: x + ((endX - x) * i) / steps, z: z + ((endZ - z) * i) / steps, yaw: 0 }
      assert.ok(world.canSpawn(person, p), JSON.stringify(p))
    }
  }
  // Camp reception to both launch counters, then out to the water's edge.
  walk(coast.arrival.x, coast.arrival.z, 1037.63, 938.5)
  walk(1037.63, 938.5, 1037.63, coast.seaDesk.z)
  walk(1037.63, coast.seaDesk.z, coast.seaDesk.x, coast.seaDesk.z)
  walk(coast.seaDesk.x, coast.seaDesk.z, 1079, 841)
  walk(1079, 841, 1085, 841)
  walk(coast.arrival.x, coast.arrival.z, 954.5, 938.5)
  walk(954.5, 938.5, 954.5, coast.lakeDesk.z)
  walk(954.5, coast.lakeDesk.z, coast.lakeDesk.x, coast.lakeDesk.z)
  walk(1016, 934, 1016, 938.5)
  walk(1016, 938.5, 1029, 938.5)
  walk(1029, 938.5, 1055, 935.8)
  walk(1033, 844, 1033, 851)
  walk(1017.5, 1052, 1037.63, 1052)
  walk(900, 1034, 900, 1109)
  walk(760, 723, 760, 828)
})

test('Both edges of each promenade circuit and all 54 full-length beach towels stay clear', () => {
  assert.equal(beachTowels.length, 54)
  for (const [i, p] of beachTowels.entries()) {
    assert.ok(world.fits(p, 1.03, 2.01, p.yaw, false, 0), 'towel ' + i)
  }
  for (const center of [1037.63, 1085]) {
    for (const x of [center - 0.58, center + 0.58]) {
      for (let z = 698; z <= 1098; z += 0.25) {
        assert.ok(world.fits({ x, z }, 1.66, 1.66, 0, true, 0), 'walker ' + x + ' ' + z)
      }
    }
  }
})

test('Rotated houses, screen walls and planted verges give the road at least ten metres from its centre line', () => {
  assert.ok(obstacles.length > 500)
  for (const o of obstacles) {
    const c = Math.cos(o.yaw ?? 0),
      s = Math.sin(o.yaw ?? 0)
    assert.ok(o.w > 0 && o.d > 0 && o.height > 0)
    for (const a of [-0.5, 0, 0.5])
      for (const b of [-0.5, 0, 0.5]) {
        const x = o.x + c * o.w * a + s * o.d * b,
          z = o.z - s * o.w * a + c * o.d * b
        assert.ok(resortTrack(x, z) >= 10 && resortDepth(x, z) < -1, JSON.stringify(o))
      }
  }
})

test('The garden board is flush, has ivory on the right, and takes independent templates at foot height', () => {
  const { x, z, square, top } = coast.chess
  const down = new T.Vector3(0, -1, 0)
  for (let rank = 0; rank < 8; rank++)
    for (let file = 0; file < 8; file++) {
      const ray = new T.Raycaster(new T.Vector3(x + (file - 3.5) * square, 2, z + (rank - 3.5) * square), down)
      const [hit] = ray.intersectObject(lot('Șah'), false)
      assert.ok(Math.abs(hit.point.y - top) < 0.00001)
      const color = hit.object.geometry.getAttribute('color')
      assert.equal(color.getX(hit.face.a) > 0.5, (rank + file) % 2 === 0)
    }
  for (const role of ['p', 'n', 'b', 'r', 'q', 'k']) {
    const pair = pieces[role]
    assert.equal(pair.length, 2)
    for (const model of pair) {
      const extents = new T.Box3().setFromObject(model)
      assert.equal(model.parent, null)
      assert.equal(extents.min.y, 0)
      assert.ok(extents.max.y > 0.5 && extents.max.y < 1.2)
      assert.ok(extents.max.x < square / 2 && extents.min.x > -square / 2)
      assert.ok(extents.max.z < square / 2 && extents.min.z > -square / 2)
    }
  }
})

test('One material covers the resort except ground contact, with detail culled before each skyline', () => {
  const cam = new T.PerspectiveCamera(66, 1.6, 0.035, 550)
  const level = lot('Hotel Forum / terase'),
    detail = lot('Hotel Forum / terase / detalii')
  const maps = new Set(
    root.children.filter((mesh) => mesh.material.isMeshLambertMaterial).map((mesh) => mesh.material)
  )
  assert.equal(maps.size, 1)
  cam.position.set(1052, 1.7, 1052)
  update(cam, 0, 0)
  assert.ok(root.visible && level.visible && detail.visible)
  cam.position.set(1052, 1.7, 895)
  update(cam, 30, 0.6)
  assert.ok(level.visible && !detail.visible)
  cam.position.set(0, 1.7, 0)
  update(cam, 100, 1)
  assert.equal(root.visible, false)
  const total = root.children.reduce((sum, m) => sum + m.geometry.index.count / 3, 0)
  assert.ok(total < 135000, 'static triangle budget ' + total)
})
