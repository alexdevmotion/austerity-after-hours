import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  Box3,
  Group,
  Matrix4,
  MeshLambertMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Triangle,
  Vector3,
} from 'three'
import { local } from '../src/world.ts'
import { platformSolids, platform, metroStops, metroHoles, well, ticketBooth } from '../src/metro-stops.ts'
import { metroEntrances } from '../src/city/metro/entrances.ts'
import { metroStation } from '../src/city/metro/index.ts'
import { trainDoors, trainHalfBody, trainRail } from '../src/city/metro/train-layout.ts'
import { track, span } from '../src/metro/line.ts'

const close = (x, y, epsilon = 1e-4) => assert.ok(Math.abs(x - y) < epsilon, x + ' ≠ ' + y)
const xyz = (x, z) => new Vector3(x, 1.64, z)

function faces(mesh, check) {
  const pos = mesh.geometry.getAttribute('position'),
    index = mesh.geometry.index.array
  const tri = new Triangle(),
    box = new Box3()
  assert.ok(pos.array.every(Number.isFinite), mesh.name)
  for (let i = 0; i < index.length; i += 3) {
    tri.a.fromBufferAttribute(pos, index[i])
    tri.b.fromBufferAttribute(pos, index[i + 1])
    tri.c.fromBufferAttribute(pos, index[i + 2])
    if (!(tri.getArea() > 1e-10)) assert.fail(mesh.name + ' collapsed triangle ' + i / 3)
    if (check) check(box.setFromPoints([tri.a, tri.b, tri.c]))
  }
}

test('Each surface stair descends inside its ground opening and leaves a clear landing', () => {
  const city = new Scene(),
    solids = [],
    overhangs = []
  const camera = new PerspectiveCamera()
  const reveal = metroEntrances(city, new MeshLambertMaterial(), solids, overhangs)
  assert.equal(solids.length, 4)
  assert.equal(overhangs.length, 8)
  const openings = metroHoles.split('\n')
  for (const [i, { landing, name }] of metroStops.entries()) {
    const hole = local(landing, 0, -well.center)
    const solid = solids[i]
    close(hole.x, solid.x)
    close(hole.z, solid.z)
    const [x, z, halfX, halfZ] = openings[i].match(/-?\d+\.\d+/g).map(Number)
    close(hole.x, x)
    close(hole.z, z)
    assert.ok(halfX * 2 < solid.w && halfZ * 2 < solid.d)
    assert.ok(Math.max(Math.abs(x - landing.x) - solid.w * 0.5, Math.abs(z - landing.z) - solid.d * 0.5) > 1)
    camera.position.copy(xyz(landing.x, landing.z))
    reveal(camera, true)
    const stair = city.getObjectByName('Metrou / ' + name)
    assert.ok(stair.visible)
    const bounds = new Box3().setFromObject(stair)
    assert.ok(bounds.min.y < -3 && bounds.max.y > 4)
    faces(stair)
    reveal(camera, false)
    assert.equal(stair.visible, false)
  }
})

test('All halls are constructed on demand, use the same platform envelope and leave room for both trains', () => {
  const station = metroStation()
  const root = station.scene.getObjectByName('Metrou / stație')
  assert.equal(station.solids, platformSolids)
  const materials = new Set()
  for (const [i, stop] of metroStops.entries()) {
    assert.equal(root.getObjectByName(stop.name), undefined)
    station.update(i, 36, 0, xyz(0, 37))
    station.scene.updateMatrixWorld()
    const active = root.getObjectByName(stop.name)
    assert.equal(active.visible, true)
    assert.equal(metroStops.filter((other) => root.getObjectByName(other.name)?.visible).length, 1)
    let draws = 0,
      triangles = 0
    root.traverseVisible((mesh) => {
      if (!mesh.geometry) return
      ++draws
      materials.add(mesh.material)
      triangles += (mesh.geometry.index.count / 3) * (mesh.isInstancedMesh ? mesh.count : 1)
      faces(mesh, ({ min, max }) => {
        if (max.y <= -0.76 || min.y >= 2.668) return
        for (const s of [-1, 1]) {
          const x = track * s
          if (max.x > x - trainHalfBody - 0.039 && min.x < x + trainHalfBody + 0.039)
            assert.fail(
              stop.name + ' / ' + mesh.name + ' encroaches on a carriage at ' + JSON.stringify([min, max])
            )
        }
      })
    })
    assert.equal(draws, 4)
    assert.ok(triangles < 59000, stop.name + ' triangle count ' + triangles)
    const floor = (x, z) => {
      const ray = new Raycaster(xyz(x, z), new Vector3(0, -1, 0))
      const [hit] = ray.intersectObjects([active, root.getObjectByName('Metrou / mobilier')])
      assert.ok(hit, stop.name + ' missing floor at ' + x + ' / ' + z)
      return hit.point.y
    }
    for (const a of [platform.spawn, platform.booth, platform.waiting, platform.stairs]) close(floor(a.x, a.z), 0)
    close(floor(0.42, 20), 0.471)
    close(floor(0, ticketBooth.z + 1.186), 1.052)
    for (const s of [-1, 1]) {
      for (const z of trainDoors) close(floor(s * (platform.halfWidth - 0.19), s * z), 0)
      for (let z = -55; z <= 55; z += 2.5) close(floor(s * 2.813, z), 0)
    }
  }
  assert.equal(materials.size, 1)
  station.update(1, 49)
  assert.equal(root.children.filter((c) => c.name === metroStops[1].name).length, 1)
  assert.throws(() => station.update(-1, 11), RangeError)
})

test('Track gauge, railhead and the six-metre tunnel lining continue through either signed journey wrap', () => {
  const station = metroStation()
  const trackMesh = station.scene.getObjectByName('Metrou / cale')
  const roof = station.scene.getObjectByName('Metrou / inele')
  const rails = new Set()
  faces(trackMesh, ({ min, max }) => {
    if (Math.abs(min.y - trainRail) < 1e-5 && Math.abs(max.y - trainRail) < 1e-5) rails.add((min.x + max.x) / 2)
  })
  assert.equal(rails.size, 4)
  const [a, b, c, d] = [...rails].sort((a, b) => a - b)
  close(b - a, 1.435)
  close(d - c, 1.435)
  close((a + b) * 0.5, -track)
  close((c + d) * 0.5, track)
  function worldZ(mesh) {
    const instance = new Matrix4()
    return Array.from({ length: mesh.count }, (_, i) => {
      mesh.getMatrixAt(i, instance)
      return instance.elements[14] + mesh.position.z + mesh.parent.position.z
    })
  }
  for (const side of [-1, 1])
    for (const z of [-46.55, 0, 28.11]) {
      const eye = xyz(track * side, z * side)
      const views = []
      for (const [i, travel] of [
        [0, (side * span) / 2],
        [1, (-side * span) / 2],
      ]) {
        station.update(i, 12, travel, eye)
        const floor = worldZ(trackMesh),
          walls = worldZ(roof)
        const inFog = (list) => list.filter((v) => Math.abs(v - eye.z) < 77)
        assert.deepEqual(inFog(walls), inFog(floor))
        assert.ok(floor[0] < eye.z - 74 && floor.at(-1) > eye.z + 74)
        views.push(inFog(floor))
      }
      assert.deepEqual(views[0], views[1])
    }
})

test('Commuters share a bounded cast, vary by stop and always leave the east lost-property seat free', () => {
  const cast = []
  const station = metroStation((role, seed, outfit) => {
    const p = {
      root: new Group(),
      role,
      seed,
      outfit,
      animate(...args) {
        p.action = args.at(-1)
      },
    }
    cast.push(p)
    return p
  })
  assert.equal(cast.length, 0)
  station.update(0, 0.1, 0, xyz(0, 37))
  assert.ok(cast.length > 0 && cast.length < 11)
  const clerks = new Set()
  for (const [i] of metroStops.entries()) {
    const eye = xyz(0, 30)
    station.update(i, 4.2, 0, eye)
    const clerk = cast.find((p) => p.root.visible && p.root.position.z > 28 && p.root.position.z < 29)
    assert.ok(clerk)
    assert.notEqual(clerk.outfit, 'clerk')
    clerks.add(clerk)
    assert.equal(clerk.action.speaking, true)
    assert.equal(clerk.action.gaze, eye)
    station.update(i, 5.2, 0, xyz(2, 7))
    assert.equal(clerk.action.speaking, false)
    for (const p of cast.filter((p) => p.root.visible)) {
      const { x, y, z } = p.root.position
      assert.ok(y > 3 || x <= 0 || Math.abs(z - 20) > 1.7)
      if (y < 3) assert.ok(platformSolids.some((b) => Math.abs(b.x - x) < b.w / 2 && Math.abs(b.z - z) < b.d / 2))
    }
  }
  assert.equal(clerks.size, 3)
  assert.equal(cast.length, 11)
  station.update(0, 10, span * 0.5, xyz(track, 0))
  assert.ok(cast.every((p) => !p.root.visible))
})
