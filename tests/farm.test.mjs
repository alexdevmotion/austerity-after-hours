import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { farmPig } from '../src/models/farm/pig.ts'
import { sheepdog } from '../src/models/farm/dog.ts'
import { farmBird } from '../src/models/farm/bird.ts'

const cast = [
  ['Bazna', farmPig, 'Snout', 0.075],
  ['shepherd', sheepdog, 'Nose', 0.061],
  ['hen', farmBird, 'Head', 0.016],
  ['rooster', () => farmBird(true), 'Head', 0.016],
]

function sample(model, t, feeding) {
  model.animate(t, feeding)
  model.root.updateMatrixWorld(true)
  model.root.children[0].skeleton.update()
}

for (const [name, make, tip, height] of cast) {
  test(name + ' faces the player, has one skinned draw and stays inside its yard footprint', () => {
    const a = make(),
      m = a.root.children[0]
    assert.ok(m.isSkinnedMesh)
    assert.equal(a.root.children.length, 2)
    assert.equal(m.geometry.index.count % 3, 0)
    assert.ok(m.geometry.index.count / 3 < 16000)
    const { position, skinWeight, skinIndex } = m.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const n = skinIndex.getX(i)
      assert.ok(n < m.skeleton.bones.length && skinIndex.getY(i) < m.skeleton.bones.length)
      assert.ok(Math.abs(skinWeight.getX(i) + skinWeight.getY(i) - 1) < 1e-5)
    }
    const p = new Vector3()
    const box = new Box3()
    for (const food of [0, 0.5, 1]) {
      for (let t = 0; t < 5; t += 0.627) {
        sample(a, t, food)
        for (let i = 0; i < position.count; i++) box.expandByPoint(m.getVertexPosition(i, p))
      }
    }
    assert.ok(box.min.y > -0.001 && box.min.y < 0.005)
    assert.ok(box.max.y > 0.36 && box.max.y < 1)
    assert.ok(box.min.z > -1 && box.max.z < 1)
    assert.ok(box.min.x > -0.6 && box.max.x < 0.6)
    assert.ok(a.root.getObjectByName(tip).getWorldPosition(p).z < -0.13)
  })

  test(name + ' steps on alternating feet, lowers to feed and returns to a repeatable pose', () => {
    const a = make(),
      m = a.root.children[0],
      { bones } = m.skeleton
    const feet = bones.filter((b) => b.name.endsWith('Foot'))
    const p = new Vector3(),
      tipID = bones.findIndex((b) => b.name === tip)
    const { position, skinWeight, skinIndex } = m.geometry.attributes
    const muzzle = []
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) === tipID && skinWeight.getX(i) > 0.75) muzzle.push(i)
    }
    assert.ok(muzzle.length > 20)
    const paws = new Set(),
      poses = new Set()
    let lowest = 1,
      highest = 0
    for (const food of [0, 1]) {
      for (let i = 0; i < 123; i++) {
        const t = i * 0.0873
        sample(a, t, food)
        let grounded = 0
        for (const foot of feet) {
          const h = foot.getWorldPosition(p).y / a.root.scale.y
          if (h < height + 0.002) grounded++
          else paws.add(foot.name)
        }
        assert.ok(grounded >= feet.length - 1)
        let y = Infinity
        for (const j of muzzle) y = Math.min(y, m.getVertexPosition(j, p).y)
        if (food) {
          lowest = Math.min(lowest, y)
          highest = Math.max(highest, y)
        } else assert.ok(y > 0.278)
        poses.add(bones[1].rotation.y.toFixed(2))
      }
    }
    assert.equal(paws.size, feet.length)
    assert.ok(poses.size > 10)
    assert.ok(lowest > 0 && lowest < 0.033)
    assert.ok(highest - lowest > 0.025 && highest < 0.09)
    sample(a, 4.87, 0.52)
    const before = bones.map((b) => b.matrixWorld.clone())
    sample(a, 0.49, 1)
    sample(a, 4.87, 0.52)
    assert.ok(bones.every((b, i) => b.matrixWorld.equals(before[i])))
  })
}

test('yard hens keep their own markings, head timing and independent joints', () => {
  const a = farmBird(false, 0),
    b = farmBird(false, 1),
    twin = farmBird(false, 0)
  const colour = (m) => m.root.children[0].geometry.attributes.color.array
  assert.ok(colour(a).every((v, i) => v === colour(twin)[i]))
  assert.ok(colour(a).some((v, i) => v !== colour(b)[i]))
  assert.notEqual(a.root.getObjectByName('Head'), twin.root.getObjectByName('Head'))
  for (const bird of [a, b, twin]) sample(bird, 1.27, 0.64)
  const angle = (m) => m.root.getObjectByName('Head').rotation.y
  assert.equal(angle(a), angle(twin))
  assert.notEqual(angle(a), angle(b))
})

test('the feeding snout follows the raised manger as the Bazna turns its head', () => {
  const a = farmPig(0.115),
    m = a.root.children[0]
  const { position, skinWeight, skinIndex } = m.geometry.attributes
  const joint = m.skeleton.bones.findIndex((b) => b.name === 'Snout')
  const points = []
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) === joint && skinWeight.getX(i) > 0.75) points.push(i)
  }
  const p = new Vector3(),
    tip = new Vector3(),
    range = new Box3()
  // The manger measures 1.471 x .369 m, with a deck at .116 m.
  // Position the animal relative to its centre as in the village pen.
  a.root.position.set(-0.431, 0.021, -0.703)
  for (let n = 0; n < 204; n++) {
    const t = n * 0.0923
    a.root.rotation.y = -2.472 + 0.016 * Math.sin(t * 0.873)
    sample(a, t, 1)
    tip.y = Infinity
    for (const i of points) {
      m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld)
      if (p.y < tip.y) tip.copy(p)
    }
    range.expandByPoint(tip)
  }
  assert.ok(range.min.y > 0.116 && range.max.y < 0.19)
  assert.ok(range.min.y < 0.134 && range.max.y > 0.158)
  assert.ok(range.min.x > -0.65 && range.max.x < 0.65)
  assert.ok(range.min.z > -0.18 && range.max.z < 0.15)
})
