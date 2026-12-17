import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { makeMetroTrain } from '../src/city/metro/train.ts'
import {
  trainCars,
  trainDoors,
  trainHalfBody,
  trainRail,
  trainPitch,
  trainDoorWidth,
  trainBogie,
  trainWheelbase,
} from '../src/city/metro/train-layout.ts'
import { coachSlide, nearestSeat, track } from '../src/metro/line.ts'

const close = (a, b, tol = 1e-5) => assert.ok(Math.abs(a - b) < tol, `${a} must be within ${tol} of ${b}`)
function build(direction = 1, factory) {
  const train = makeMetroTrain(direction, factory)
  train.root.position.x = direction * track
  train.root.rotation.y = direction === 1 ? 0 : Math.PI
  return train
}

test('Two IVA pairs fit the platform, have independent sliding pairs, and sit on the rail heads', () => {
  const north = build(),
    south = build(-1)
  try {
    assert.equal(trainCars.length, 4)
    assert.equal(trainDoors.length, 16)
    assert.deepEqual(
      trainDoors,
      [...trainDoors].sort((a, b) => a - b)
    )
    close(trainBogie * 2, 12.3)
    close(trainWheelbase, 2.2)
    close(track - trainHalfBody, 4.09)
    let drops = 0
    const northCoach = north.root.getObjectByName('Salon')
    const southCoach = south.root.getObjectByName('Salon')
    assert.equal(northCoach.geometry, southCoach.geometry)
    assert.notEqual(northCoach.material, southCoach.material)
    northCoach.geometry.addEventListener('dispose', () => drops++)
    north.update(1, 1, 0)
    south.update(1, 0, 0)
    const boxes = new T.Box3()
    north.root.updateMatrixWorld(true)
    north.root.traverseVisible((mesh) => {
      if (!mesh.isMesh) return
      mesh.geometry.computeBoundingBox()
      boxes.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld))
    })
    close(boxes.min.x, track - trainHalfBody)
    close(boxes.max.x, track + trainHalfBody)
    close(boxes.min.y, trainRail)
    close(boxes.max.y - trainRail, 3.59)
    close(boxes.max.z - boxes.min.z, trainPitch * 4, 0.005)
    assert.ok(boxes.max.z < 57 && boxes.min.z > -57)
    assert.ok(north.root.getObjectByName('Uși stânga').position.z < -0.7)
    assert.equal(south.root.getObjectByName('Uși stânga').position.z + 0, 0)
    north.dispose()
    north.dispose()
    assert.equal(drops, 0)
    south.update(2, 0.5, 20, 1, new T.Vector3(-track, 1.56, 0), -117)
    south.dispose()
    assert.equal(drops, 1)
  } finally {
    north.dispose()
    south.dispose()
  }
})

test('All 32 entrances open on the island, and opposite doors always retain their moving-panel glass', () => {
  for (const direction of [1, -1]) {
    const train = build(direction)
    try {
      const ray = new T.Raycaster()
      const origin = new T.Vector3(),
        axis = new T.Vector3(1, 0, 0)
      function blocked(meshes, z, y, side = -1) {
        ray.set(
          origin.set((track + side * 1.637) * direction, y, direction * z),
          axis.set(-side * direction, 0, 0)
        )
        ray.near = 0.008
        ray.far = 0.33
        return ray.intersectObjects(meshes, false).length > 0
      }
      for (const open of [0, 0.5, 1]) {
        train.update(open, open, 0)
        train.root.updateMatrixWorld(true)
        for (const [i, c] of trainCars.entries()) {
          const meshes = []
          train.root.getObjectByName('IVA / vagon ' + (i + 1)).traverseVisible((m) => {
            if (m.isMesh) meshes.push(m)
          })
          for (const d of c.doors) {
            assert.equal(blocked(meshes, d + 0.103, 1.43), open === 0)
            assert.equal(blocked(meshes, d - 0.153, 1.49, 1), true)
            assert.equal(blocked(meshes, d - 0.608, 0.334), open < 1)
            if (open === 1)
              for (const edge of [-1, 1]) {
                const z = d + edge * (trainDoorWidth / 2 - 0.021)
                assert.equal(blocked(meshes, z, 1.806), false)
              }
          }
        }
      }
    } finally {
      train.dispose()
    }
  }
})

test('All seats and doorways use the same collision data as the playable cabin', () => {
  for (const car of trainCars) {
    assert.equal(car.seats.length, 34)
    assert.equal(car.standing.length, 2)
    assert.equal(car.seats.filter((s) => !s.occupied && !s.available).length, 1)
    for (const dir of [1, -1]) {
      const p = { x: dir * track, z: (car.minZ + 0.248) * dir }
      for (let j = 0; j < 320; j++) assert.ok(coachSlide(p, dir, car, 0, dir * 0.049) > 0.048)
      for (const door of car.doors) {
        const position = { x: (track - 1.189) * dir, z: door * dir }
        for (let j = 0; j < 24; j++) assert.ok(coachSlide(position, dir, car, 0.05 * dir, 0) > 0.049)
      }
      for (const seat of car.seats) {
        if (!seat.available) continue
        const pt = { x: (track + seat.side * 0.229) * dir, z: seat.z * dir }
        assert.equal(nearestSeat(car, dir, pt, (-dir * seat.side * Math.PI) / 2), seat)
        const x = seat.x - seat.side * 0.06
        for (const other of [...car.seats.filter((s) => s.occupied), ...car.standing]) {
          assert.ok(Math.hypot(x - other.x, seat.z - other.z) > 0.46)
        }
      }
    }
  }
})

test('Riders follow the world eye on a rotated train, retain their rigs and line up with the vertical poles', () => {
  const actors = []
  function citizen(role, seed, outfit) {
    assert.equal(role, 'citizen')
    const root = new T.Group()
    const sample = { root, seed, outfit }
    actors.push(sample)
    return {
      root,
      animate(time, speed, dance, carry, react, action) {
        sample.action = action
      },
    }
  }
  const train = build(-1, citizen)
  try {
    train.root.position.z = 14
    const eye = new T.Vector3(-track, 1.6, 14)
    train.update(5, 1, 0, 0, eye)
    train.root.updateMatrixWorld(true)
    const main = trainCars[2]
    assert.equal(actors.length, main.seats.filter((s) => s.occupied).length + 2)
    const rider = actors.find((a) => a.seed === 213)
    const rail = rider.action.rail
    const anchor = rider.root.localToWorld(new T.Vector3(rail.x, rail.y, rail.z))
    close(anchor.x, -track - 0.834, 0.002)
    close(anchor.z, 14 + 4.105 + 1.244, 0.002)
    assert.ok(actors.find((a) => a.seed === 97).action.audience)
    const previous = actors.length
    train.update(6, 0, 24, 1, new T.Vector3(-track, 1.2, 165))
    assert.ok(actors.every((a) => a.root.parent === null))
    train.update(7, 0, 24, 1, eye)
    assert.equal(actors.length, previous)
    train.update(8, 0, 24, 1, new T.Vector3(-track, 1.58, 14 + 46))
    assert.ok(actors.some((a) => a.action.operator && a.seed === 120))
  } finally {
    train.dispose()
  }
})

test('Close and distant meshes contain no zero-area faces or invalid normals that can corrupt HDR bloom', () => {
  const train = build()
  try {
    const checked = new Set()
    const a = new T.Vector3(),
      b = new T.Vector3(),
      c = new T.Vector3()
    function inspect(eye) {
      train.update(0, 0.37, 11, 0, eye)
      let triangles = 0
      train.root.traverseVisible((m) => {
        if (!m.isMesh) return
        const g = m.geometry
        triangles += g.index.count / 3
        if (checked.has(g)) return
        checked.add(g)
        const { position, normal } = g.attributes
        if (normal)
          for (let i = 0; i < normal.count; i++) {
            const length = a.fromBufferAttribute(normal, i).lengthSq()
            if (!Number.isFinite(length) || length < 0.98) assert.fail(m.name + ' invalid normal at ' + i)
          }
        for (let i = 0; i < g.index.count; i += 3) {
          a.fromBufferAttribute(position, g.index.getX(i))
          b.fromBufferAttribute(position, g.index.getX(i + 1))
          c.fromBufferAttribute(position, g.index.getX(i + 2))
          const area = b.sub(a).cross(c.sub(a)).lengthSq()
          if (!Number.isFinite(area) || area < 1e-14) assert.fail(m.name + ' invalid face at ' + i)
        }
      })
      return triangles
    }
    const full = inspect(),
      far = inspect(new T.Vector3(-17, 1.6, 0))
    assert.ok(full < 400000 && full > far * 3)
    assert.ok(far < 120000)
  } finally {
    train.dispose()
  }
})
