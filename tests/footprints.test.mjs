import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { footImpressions } from '../src/render/life/footprints.ts'
import { footContact } from '../src/models/footwork.ts'

function crossing(x, z) {
  const scene = new T.Scene()
  const root = new T.Group()
  const gait = { cycle: 0, run: 0 }
  const hero = { active: true, x, z, speed: 3.88, lift: 0 }
  for (const [side, left] of [
    ['Left', -0.12],
    ['Right', 0.12],
  ]) {
    for (const [joint, front] of [
      ['Foot', 0.083],
      ['ToeBase', -0.082],
    ]) {
      const o = new T.Object3D()
      o.name = side + joint
      o.position.set(left, 0.05, front)
      root.add(o)
    }
  }
  const draw = footImpressions(scene, { root, gait })
  const g = { time: 1, hero, state: {}, life: { hour: 13, family: {} }, action: {} }
  const frame = (cycle, time = 0.063, outdoors = true) => {
    root.position.set(hero.x, 0, hero.z)
    g.time += time
    gait.cycle = cycle + footContact(gait.run)
    draw(g, outdoors)
  }
  const [sole, flecks] = scene.children
  const at = (i) => {
    const transform = new T.Matrix4()
    sole.getMatrixAt(i, transform)
    return new T.Vector3().setFromMatrixPosition(transform)
  }
  return { sole, flecks, g, hero, frame, at, draw }
}

test('Snow tracks follow alternating heels through an actual step, never copy a paused foot and expire', () => {
  const { sole, flecks, hero, frame, at, g, draw } = crossing(328, 1041)
  frame(0.37)
  frame(0.43)
  frame(0.59)
  assert.equal(sole.count, 1)
  assert.equal(flecks.count, 12)
  assert.ok(at(0).x < hero.x)
  assert.ok(sole.geometry.attributes.stamp.getZ(0) > 0)
  frame(0.59, 0)
  assert.equal(sole.count, 1)
  const left = at(0)
  hero.z -= 0.8
  frame(0.83)
  frame(1.05)
  assert.equal(sole.count, 2)
  assert.ok(at(1).x > hero.x && Math.abs(at(1).z - hero.z) < 0.06)
  assert.ok(at(0).equals(left))
  hero.speed = 0
  frame(1.05, 1)
  assert.ok(!flecks.visible && sole.visible)
  frame(1.05, 59)
  assert.ok(!sole.visible)
  draw({ ...g, time: 0 }, true)
  assert.equal(sole.count, 0)
})

test('Both soles land together, while a jump, a bus cut and a roof suppress steps', () => {
  const { sole, g, hero, frame } = crossing(327, 1041)
  frame(0.25)
  frame(0.42)
  g.action.airborne = true
  frame(0.56)
  assert.equal(sole.count, 0)
  g.action.airborne = false
  frame(0.59)
  assert.equal(sole.count, 2)
  hero.x += 16
  frame(1.1)
  assert.equal(sole.count, 2)
  frame(1.45, 0.04, false)
  frame(1.55)
  assert.equal(sole.count, 2)
  g.life.moving = {}
  frame(2.1)
  assert.equal(sole.count, 2)
})

test('Only wet asphalt gets a wake, and it fades much faster than the village snow', () => {
  const { sole, frame, hero } = crossing(-298, 219)
  frame(0.2)
  frame(0.36)
  frame(0.55)
  assert.ok(sole.visible && sole.count === 1)
  assert.ok(sole.geometry.attributes.stamp.getZ(0) < 0)
  hero.speed = 0
  frame(0.55, 0.95)
  assert.ok(!sole.visible)
  hero.z = 229
  hero.speed = 3.12
  frame(0.55)
  frame(0.89)
  frame(1.04)
  assert.equal(sole.count, 1)
})

test('A cloud stays where it was exhaled, dissipates as the line advances and cannot be emitted behind the counter', async () => {
  const { coldAir } = await import('../src/render/life/breath.ts')
  const THREE = await import('three')
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera()
  camera.position.set(611, 1.52, 18)
  const cloud = coldAir(scene, new THREE.Texture())
  const walker = new THREE.Group(),
    face = new THREE.Bone()
  face.name = 'Head'
  face.position.y = 1.53
  walker.add(face)
  walker.position.set(610, 0, 18)
  cloud.add(walker, 1)
  const g = { life: { winter: 0 } }
  const batch = scene.getObjectByName('Răsuflare')
  for (let i = 0; i < 117; i++) cloud.update(g, camera, 1 / 60)
  assert.ok(batch.visible && batch.count >= 4)
  const x = batch.instanceMatrix.array[12],
    count = batch.count
  walker.position.x = 602
  for (let i = 0; i < 215; i++) cloud.update(g, camera, 1 / 60)
  assert.equal(batch.count, count)
  assert.equal(x, 610)
  assert.equal(batch.instanceMatrix.array[12], x)
  assert.ok(!batch.visible)
})

test('Summer imprints use sand on the beach, never puddles on the exercise court or promenade', () => {
  const { sole, flecks, frame } = crossing(1081, 887)
  frame(0.27)
  frame(0.49)
  frame(0.55)
  assert.equal(sole.count, 1)
  assert.equal(flecks.count, 12)
  assert.ok(sole.geometry.attributes.stamp.getW(0) < 0)
  assert.ok(flecks.geometry.attributes.heel.getW(0) > 2)
  const hard = crossing(1035, 866)
  hard.frame(0.28)
  hard.frame(0.42)
  hard.frame(0.56)
  assert.equal(hard.sole.count, 0)
})
