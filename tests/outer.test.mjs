import { test } from 'node:test'
import assert from 'node:assert/strict'
import { district, distance, pathLength } from '../src/world.ts'
import {
  beltway,
  bridgeOffset,
  junctions,
  orbitalLength,
  orbitalProgress,
  orbitalRadius,
  orbitalRoad,
  orbitalRoute,
  outerParking,
  outerStops,
  roadEdge,
  sectorPoint,
  serviceRoad,
} from '../src/outer.ts'
import { mapUnit, mapWaypoint, navigation } from '../src/trails.ts'
import { looseGround } from '../src/fringe.ts'
import { waterDepth, drySite } from '../src/water.ts'

const project = (p) => mapWaypoint(mapUnit(p.x), mapUnit(p.z))
const close = (a, b, epsilon = 1e-6) => assert.ok(Math.abs(a - b) < epsilon, a + ' ≠ ' + b)

test('Each lap passes all four districts, with no gaps or kinks where a turn meets a straight', () => {
  const anchors = [
    [200, -632],
    [-632, -200],
    [-200, 632],
    [632, 200],
  ]
  assert.equal(outerStops.length, 4)
  for (const [i, p] of outerStops.entries()) {
    close(p.x, anchors[i][0])
    close(p.z, anchors[i][1])
    assert.equal(district(p), p.name)
    close(orbitalProgress(p), (i * orbitalLength) / 4)
  }
  close(distance(orbitalRoute[0], orbitalRoute.at(-1)), 0)
  close(pathLength(orbitalRoute), orbitalLength, 0.05)
  for (let m = 0; m < orbitalLength; m += 1.17) {
    for (const lane of [-6, 0, 6, serviceRoad - beltway]) {
      const p = orbitalRoad(m, lane)
      close(orbitalProgress(p), m)
      close(orbitalRadius(p.x, p.z), beltway + lane)
      close(distance(p, orbitalRoad(m - orbitalLength, lane)), 0)
      const q = orbitalRoad(m + 0.025, lane)
      const heading = Math.atan2(p.x - q.x, p.z - q.z)
      assert.ok(Math.cos(heading - p.yaw) > 0.9999999)
      assert.ok(roadEdge(p.x, p.z) <= -1.999)
      assert.equal(looseGround(p.x, p.z), 0)
    }
  }
})

test('Parking selects a driveable lane within reach on the arcs and on bridge approaches', () => {
  function check(p) {
    const choices = outerParking(p)
    assert.ok(choices.length >= 6)
    assert.ok(distance(p, choices[0]) < 4)
    for (const [i, v] of choices.entries()) {
      if (i) assert.ok(distance(p, choices[i - 1]) <= distance(p, v) + 1e-6)
      assert.ok(roadEdge(v.x, v.z) <= -1.49)
      assert.ok(drySite(v, 2.4, 6, v.yaw, false))
    }
  }
  for (let m = 0; m < orbitalLength; m += 37) {
    check(orbitalRoad(m))
    check(orbitalRoad(m, serviceRoad - beltway))
  }
  for (let side = 0; side < 4; side++)
    for (const u of junctions) {
      for (let d = Math.abs(u) === bridgeOffset ? 410 : beltway; d <= serviceRoad; d += 8)
        check(sectorPoint(side, u, d))
    }
})

test('The map snaps to both loops, GPS stays dry both ways, and a nearby destination never routes through the centre', () => {
  const home = { x: -300, z: 200 }
  for (let m = 0; m < orbitalLength; m += 39.4) {
    for (const lane of [0, serviceRoad - beltway]) {
      const p = orbitalRoad(m, lane),
        q = project(p)
      assert.ok(distance(p, q) < 4.03)
      for (const path of [navigation(home, q, 0), navigation(q, home, Math.PI)]) {
        const out = distance(path[0], home) < 1
        close(distance(path.at(-1), out ? q : home), 0)
        let bridge = false
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1],
            b = path[i]
          if (orbitalRadius(a.x, a.z) < 411 && orbitalRadius(b.x, b.z) < 411) continue
          assert.ok(distance(a, b) <= 8.01)
          assert.ok(waterDepth((a.x + b.x) * 0.5, (a.z + b.z) * 0.5) < -4.9)
          if (orbitalRadius(a.x, a.z) > 485 && orbitalRadius(a.x, a.z) < 517) {
            assert.equal(Math.min(Math.abs(a.x), Math.abs(a.z)), bridgeOffset)
            bridge = true
          }
        }
        assert.ok(bridge)
      }
    }
  }
  for (let m = 0; m < orbitalLength; m += 346) {
    const path = navigation(project(orbitalRoad(m)), project(orbitalRoad(m + 61)), 0)
    assert.ok(pathLength(path) < 70)
    for (const p of path) close(orbitalRadius(p.x, p.z), beltway)
  }
})
