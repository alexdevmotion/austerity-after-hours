import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { scarf } from '../src/models/ilie/scarf.ts'

const calm = new T.Vector3()
/** Shoulders at the height Ilie carries them. The shapes are in his own frame. */
function wearer() {
  const root = new T.Group(),
    chest = new T.Bone()
  chest.name = 'Spine2'
  chest.position.y = 0.86
  root.add(chest)
  root.updateMatrixWorld(true)
  const wool = scarf({ skeleton: { bones: [chest], boneInverses: [new T.Matrix4()] } })
  root.add(wool.mesh)
  let time = 0
  const wait = (seconds, pack = true, each = () => {}) => {
    for (let i = 0; i < seconds * 60; i++) (wool.update((time += 1 / 60), root, calm, pack), each())
  }
  const reach = (axis, end) => {
    const values = wool.mesh.geometry.attributes.position.array.filter((_, i) => i % 3 === axis)
    return Math[end](...values)
  }
  return { root, chest, wait, reach }
}

test('the scarf lies on the lid of the pack and hangs down the back without one', () => {
  const { wait, reach } = wearer()
  wait(2)
  assert.ok(reach(2, 'min') < -0.45, 'behind the pack')
  assert.ok(reach(1, 'max') < 0.86 + 0.76)
  wait(1 / 60, false)
  assert.ok(reach(2, 'min') > -0.36, 'close to the coat at once: ' + reach(2, 'min'))
  wait(2, false)
  assert.ok(reach(2, 'min') > -0.36)
})

test('a sudden change of pose never throws the scarf over his head', () => {
  const { chest, wait, reach } = wearer()
  for (const [lean, height] of [
    [-1.5, 0.2],
    [0, 0.86],
    [0.7, 0.7],
    [0, 0.86],
  ]) {
    chest.rotation.x = lean
    chest.position.y = height
    let top = 0
    wait(1.5, true, () => (top = Math.max(top, reach(1, 'max'))))
    assert.ok(top < height + 0.95, lean + ' rad: ' + top.toFixed(2) + ' m')
  }
})
