import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Scene, Triangle, Vector3 } from 'three'
import { Simulation } from '../src/simulation.ts'
import { vehicles } from '../src/fleet.ts'
import { cityPigeons } from '../src/city/capital/pigeons.ts'

const plaza = { x: 0, z: 1013 }
function square() {
  const scene = new Scene()
  const camera = new PerspectiveCamera()
  const birds = cityPigeons(scene)
  const g = new Simulation(
    [],
    () => {},
    () => {},
    false
  )
  function stand(x, z) {
    g.state.hero = { x, z, yaw: Math.PI }
    g.hero.place(g.state.hero)
  }
  function frame(t) {
    g.time = t
    birds(g, camera)
    scene.updateMatrixWorld(true)
    return scene.getObjectByName('Porumbei')
  }
  function look(x, z) {
    camera.position.set(x, 1.66, z - 6)
    camera.lookAt(x, 0, z)
  }
  look(plaza.x, plaza.z)
  stand(0, 1004)
  return { scene, camera, frame, stand, look, g }
}

test('A single flock serves the outdoor squares. No geometry stays in the scene indoors or far away', () => {
  const { scene, look, frame, stand, g, camera } = square()
  look(0, 0)
  assert.equal(frame(0), undefined)
  assert.equal(scene.children.length, 0)
  let first
  for (const [x, z] of [
    [0, -1012],
    [-300, -1015],
    [-1016, 0],
    [-1015, 296],
    [0, 1013],
    [-302, 1001],
    [1010, 82],
  ]) {
    look(x, z)
    const flock = frame(1)
    first ??= flock
    assert.equal(flock, first)
    assert.equal(flock.parent.position.distanceTo(new Vector3(x, 0, z)), 0)
    assert.ok(flock.isSkinnedMesh)
    assert.equal(flock.parent.children.length, 2)
    assert.ok(flock.parent.children[1].isInstancedMesh)
    assert.equal(flock.parent.children[1].count, flock.children.length)
    assert.ok(flock.geometry.index.count / 3 < 15000)
  }
  look(0, 1013)
  stand(0, 1064)
  assert.equal(g.life.indoors, true)
  assert.equal(frame(2), undefined)
  stand(0, 1004)
  assert.equal(frame(3), first)
  camera.position.set(0, 1.66, 991)
  camera.lookAt(0, 1.66, 975)
  assert.equal(frame(4), undefined)
  look(0, 0)
  assert.equal(frame(5), undefined)
  assert.equal(g.events.length, 0)
})

test('Idle birds walk and peck. A single approach lifts the flock in staggered wingbeats, then it settles and returns', () => {
  const { g, frame, stand } = square()
  const flock = frame(0),
    birds = flock.children
  assert.ok(birds.length >= 5)
  const first = birds[0],
    neck = first.getObjectByName('Head')
  const foot = first.getObjectByName('Left ankle'),
    wing = first.getObjectByName('Right primaries')
  const home = first.position.clone(),
    maxHead = neck.position.y
  let low = maxHead,
    step = 0
  for (let i = 1; i <= 360; i++) {
    frame(i / 60)
    low = Math.min(low, neck.position.y)
    step = Math.max(step, foot.position.y)
  }
  assert.ok(maxHead - low > 0.06)
  assert.ok(step > 0.031)
  assert.ok(first.position.distanceTo(home) > 0.15)
  assert.equal(g.events.length, 0)
  stand(0, 1011)
  frame(7)
  const start = wing.matrixWorld.clone()
  frame(7.145)
  const lifted = birds.filter((b) => b.position.y > 0.07)
  assert.ok(lifted.length > 0 && lifted.length < birds.length)
  frame(7.77)
  assert.ok(birds.every((b) => b.position.y > 1.5))
  assert.ok(!wing.matrixWorld.equals(start))
  const pose = wing.matrixWorld.clone()
  frame(7.77)
  assert.ok(wing.matrixWorld.equals(pose), 'A paused photo must not advance the wings')
  frame(9.8)
  frame(18)
  assert.ok(birds.every((b) => b.position.y < 0.018 && Math.hypot(b.position.x, b.position.z) > 4))
  assert.deepEqual(g.events, [{ type: 'action', kind: 'wings', at: { ...plaza } }])
  stand(0, 1001)
  frame(21)
  frame(22)
  assert.ok(birds.every((b) => b.position.y > 1.5))
  frame(24)
  assert.ok(birds.every((b) => b.position.y < 0.018 && Math.hypot(b.position.x, b.position.z) < 2.1))
  assert.equal(g.events.length, 1)
})

test('Moving cars are anticipated. A truck parked over the first patch cannot trigger repeated takeoffs', () => {
  const { g, frame } = square()
  const style = vehicles.findIndex((v) => v.name.startsWith('ROMAN 8.135'))
  assert.ok(style >= 0)
  const truck = g.space.actor('car', { x: 0, z: 993, yaw: Math.PI }, 0, style)
  truck.body.setLinearVelocity({ x: 0, y: -30 })
  frame(0)
  assert.equal(g.events.length, 0)
  truck.body.setLinearVelocity({ x: 0, y: 30 })
  const flock = frame(1)
  assert.equal(g.events.length, 1)
  assert.ok(frame(1.7).children.every((b) => b.position.y > 1.5))
  truck.place(plaza)
  g.car = truck
  g.state.driving = true
  g.state.car = { ...plaza, yaw: Math.PI }
  for (let i = 0; i < 20; i++) frame(i + 2)
  assert.equal(g.events.length, 1)
  assert.ok(flock.children.every((b) => Math.hypot(b.position.x, b.position.z) > 4))
  truck.place({ x: 0, z: 990 })
  g.state.car.z = 990
  frame(24)
  frame(27)
  assert.ok(flock.children.every((b) => Math.hypot(b.position.x, b.position.z) < 2.1))
})

test('Birds turn to the clear side of a moving person or truck, including on a glancing pass', () => {
  const { g, frame } = square()
  const style = vehicles.findIndex((v) => v.name.startsWith('ROMAN 8.135'))
  const truck = g.space.actor('car', { x: 0, z: 950, yaw: Math.PI }, 0, style)
  for (const [actor, speed, offset] of [
    [g.hero, 4.1, -1.2],
    [g.hero, 7.5, 1.3],
    [truck, 1.4, 1.6],
    [truck, 22, -3.1],
  ]) {
    g.hero.place({ x: 0, z: 999 })
    truck.place({ x: 0, z: 950 })
    g.events.length = 0
    const flock = frame(0)
    const start = speed * 1.6 + 10
    for (let d = start; d > -11; d -= speed / 30) {
      actor.place({ x: offset, z: plaza.z - d })
      actor.body.setLinearVelocity({ x: 0, y: speed })
      frame(1 + (start - d) / speed)
      for (const { position: p } of flock.children) {
        const beside = Math.abs(p.x - offset) < actor.w / 2 + 0.1
        const level = Math.abs(p.z + d) < actor.d / 2 + 0.1
        if (beside && level) assert.ok(p.y + 0.1 >= actor.height, 'The bird must clear the approaching body')
      }
    }
    assert.equal(g.events.length, 1)
  }
})

test('Joints stay finite and the entire banked flock clears the pavement and the furniture ring', () => {
  const { frame, stand } = square()
  const flock = frame(0)
  const { geometry: geo } = flock
  const p = geo.getAttribute('position'),
    ix = geo.index.array,
    tri = new Triangle()
  for (let i = 0; i < ix.length; i += 3) {
    tri.a.fromBufferAttribute(p, ix[i])
    tri.b.fromBufferAttribute(p, ix[i + 1])
    tri.c.fromBufferAttribute(p, ix[i + 2])
    assert.ok(tri.getArea() > 1e-14)
  }
  stand(0, 1011)
  const v = new Vector3()
  let high = 0
  for (let k = 0; k <= 84; k++) {
    frame(1 + k / 30)
    for (let i = 0; i < p.count; i++) {
      flock.getVertexPosition(i, v)
      assert.ok(v.y >= 0 && v.x * v.x + v.z * v.z < 100, 'A wing, toe or feather left the clear area')
      high = Math.max(high, v.y)
    }
    for (const [i, b] of flock.children.entries()) {
      for (let j = 0; j < i; j++) assert.ok(b.position.distanceTo(flock.children[j].position) > 0.3)
    }
  }
  assert.ok(high > 3 && high < 4)
})
