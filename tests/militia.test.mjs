import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { inspector } from '../src/models/militia/index.ts'
import { eyeAnchor } from '../src/models/portrait.ts'

// Read the shipped mesh, joints, bind matrices and both levels of detail.
// Node has no image decoder. Only the original WebP material is omitted.
const packet = await readFile(new URL('../src/models/people/inspector.glb', import.meta.url))
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
loader.register(() => ({ name: 'geometry-only', loadMaterial: async () => new T.MeshStandardMaterial() }))
const { scene, animations } = await loader.parseAsync(
  packet.buffer.slice(packet.byteOffset, packet.byteOffset + packet.byteLength),
  ''
)
const main = scene.getObjectByName('Inspector'),
  distant = scene.getObjectByName('Distant')
const weave = new T.Texture()
function patrol(seed) {
  const rig = clone(scene),
    near = rig.getObjectByName('Inspector'),
    far = rig.getObjectByName('Distant')
  far.skeleton = near.skeleton
  const uniform = inspector(near, far, seed, weave)
  return { rig, near, far, uniform }
}
const kit = (mesh) => mesh.getObjectByName('Service dress')
const phases = [
  [false, false],
  [true, false],
  [true, true],
]
test('Duty changes preserve the original eye anchor, facial targets and intact GLB', () => {
  const counts = [main, distant].map((o) => o.geometry.index.count)
  const eye = eyeAnchor(main).clone()
  assert.ok(eye.z > 0.07 && eye.z < 0.11)
  const faces = new Set()
  for (let seed = 0; seed < 4; seed++) {
    const { near, far, uniform } = patrol(seed)
    const original = kit(near).geometry
    for (const args of phases) {
      uniform(...args)
      assert.ok(eye.distanceTo(eyeAnchor(near)) < 1e-6, 'discarded headgear must not affect eyelids')
      const blink = near.geometry.morphAttributes.position[0]
      assert.equal(blink.name, 'blink')
      assert.ok(blink.array.some((x) => x !== 0))
      assert.equal(far.geometry.morphAttributes.position, undefined)
      faces.add(near.morphTargetInfluences[6])
      for (const m of [near, far]) {
        assert.equal(kit(m).skeleton, near.skeleton)
        const {
          index,
          attributes: { uv1, position },
        } = m.geometry
        for (const i of index.array)
          if (position.getY(i) > 0.8) assert.ok(uv1.getX(i) < 0.4, 'unremoved cap or glasses')
        assert.equal(m.children.filter((o) => o.isSkinnedMesh).length, 1)
      }
    }
    uniform(false, false)
    assert.equal(kit(near).geometry, original)
    assert.equal(kit(patrol(seed + 4).near).geometry, original)
  }
  assert.equal(faces.size, 4)
  assert.deepEqual(
    [main, distant].map((o) => o.geometry.index.count),
    counts
  )
  assert.deepEqual(main.geometry.morphAttributes, {})
})
test('Period and campaign kit stay bound, non-degenerate and within the model budget', () => {
  const triangle = new T.Triangle()
  for (let seed = 0; seed < 4; seed++) {
    const { near, far, uniform } = patrol(seed)
    for (const [period, winter] of phases) {
      const standing = []
      uniform(period, winter)
      for (const m of [near, far]) {
        const g = kit(m).geometry,
          { position, skinWeight, skinIndex } = g.attributes
        const head = m.skeleton.bones.findIndex((b) => b.name === 'Head')
        const frame = m.skeleton.boneInverses[head],
          v = new T.Vector3()
        let highest = -1
        for (let i = 0; i < position.count; i++) {
          const joint = skinIndex.getX(i)
          assert.ok(joint >= 0 && joint < m.skeleton.bones.length)
          assert.ok(Math.abs(skinWeight.getX(i) + skinWeight.getY(i) - 1) < 1e-5)
          if (joint === head) highest = Math.max(highest, v.fromBufferAttribute(position, i).applyMatrix4(frame).y)
        }
        assert.ok(highest > 0.165 && highest < 0.195)
        standing.push(highest)
        const indices = g.index.array
        for (let i = 0; i < indices.length; i += 3) {
          triangle.setFromAttributeAndIndices(position, indices[i], indices[i + 1], indices[i + 2])
          assert.ok(triangle.getArea() > 0)
        }
        assert.ok((indices.length + m.geometry.index.count) / 3 < (m === near ? 22500 : 3150))
      }
      assert.ok(Math.abs(standing[0] - standing[1]) < 0.003, [seed, period, winter, standing].join('|'))
    }
  }
})

test('Both hands curl around the service grip without moving the face, sleeves or seated pose', () => {
  const { near, uniform } = patrol(1)
  const { skinIndex } = near.geometry.attributes
  const grip = near.geometry.morphAttributes.position[near.morphTargetDictionary['Service grip']]
  const bent = new Set()
  for (let i = 0; i < grip.count; i++) {
    const change = new T.Vector3().fromBufferAttribute(grip, i).length()
    assert.ok(Number.isFinite(change) && change < 0.21)
    if (change) bent.add(near.skeleton.bones[skinIndex.getX(i)].name)
  }
  assert.deepEqual(bent, new Set(['LeftHand', 'RightHand']))
  for (const args of phases) {
    uniform(...args)
    const index = near.morphTargetDictionary['Service grip']
    assert.equal(near.geometry.morphAttributes.position[index], grip)
    assert.equal(near.morphTargetInfluences[index], 0)
  }
})

test('Both detail levels keep the fitted helmet and winter hat on the head through combat and a fall', () => {
  const { rig, near, far, uniform } = patrol(1)
  const mixer = new T.AnimationMixer(rig)
  const head = near.skeleton.bones.findIndex((b) => b.name === 'Head')
  const bone = near.skeleton.bones[head],
    inverse = near.skeleton.boneInverses[head]
  const v = new T.Vector3(),
    expected = new T.Vector3()
  for (const period of [false, true]) {
    uniform(period, period)
    for (const name of ['run', 'punch', 'knockdown']) {
      const clip = T.AnimationClip.findByName(animations, name)
      mixer.clipAction(clip).reset().play()
      for (const t of [0.12, 0.4, 0.79]) {
        mixer.setTime(t * clip.duration)
        rig.updateMatrixWorld(true)
        for (const m of [near, far]) {
          const layer = kit(m),
            { position, skinIndex } = layer.geometry.attributes
          for (let i = 0; i < position.count; i += 9) {
            if (skinIndex.getX(i) !== head) continue
            v.fromBufferAttribute(position, i)
            expected.copy(v).applyMatrix4(inverse).applyMatrix4(bone.matrixWorld)
            layer.applyBoneTransform(i, v).applyMatrix4(layer.matrixWorld)
            assert.ok(v.distanceTo(expected) < 1e-5, name + ' displaced headwear')
          }
        }
      }
      mixer.stopAllAction()
    }
  }
})
