import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { driverHands } from '../src/models/driver.ts'
import { sleeve, boot } from '../src/models/first-person/clothing.ts'
import { Gesture } from '../src/models/gestures.ts'
import { liftParcel, luggage, parcelGeometry } from '../src/models/munte/delivery.ts'
import { rust, gold } from '../src/models/munte/nylon.ts'
import { fittingRoom, settleSeams } from '../src/models/unirea.ts'

// Decode the same mesh, joints, bind matrices and clips as the game.
// The original WebP texture has no decoder in Node.
const packet = await readFile(new URL('../src/models/people/ilie.glb', import.meta.url))
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
loader.register(() => ({ name: 'geometry-only', loadMaterial: async () => new T.MeshStandardMaterial() }))
const { scene, animations } = await loader.parseAsync(
  packet.buffer.slice(packet.byteOffset, packet.byteOffset + packet.byteLength),
  ''
)
settleSeams(scene.getObjectByName('Ilie'))
const texture = new T.Texture()
function hiker() {
  const root = clone(scene)
  const body = root.getObjectByName('Ilie')
  const base = body.geometry
  const dress = fittingRoom(root, body, base, body.material, texture)
  const wear = (seat = 0, stow = false, helmet = false, phase = 0) =>
    dress('munte', base, seat, 1.43 + phase, 6.1, -0.28, helmet, undefined, stow, phase)
  wear()
  return { root, body, base, dress, wear, layer: root.getObjectByName('Unirea · munte') }
}

function inspect(g) {
  const { position } = g.attributes
  const t = new T.Triangle()
  for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
  const indices = g.index.array
  for (let i = 0; i < indices.length; i += 3) {
    t.setFromAttributeAndIndices(position, indices[i], indices[i + 1], indices[i + 2])
    assert.ok(t.getArea() > 0)
  }
}

test('A passenger can stow the frame while another Ilie keeps his pack and original facial targets', () => {
  const { layer, body, base, wear, dress } = hiker()
  const second = hiker(),
    full = layer.geometry
  assert.equal(layer.skeleton, body.skeleton)
  assert.equal(second.layer.geometry, full)
  assert.notEqual(body.geometry.attributes.position, base.attributes.position)
  assert.equal(body.geometry.morphAttributes, base.morphAttributes)
  assert.ok(full.index.count + body.geometry.index.count < base.index.count)
  inspect(full)
  const { skinIndex, skinWeight } = full.attributes
  for (let i = 0; i < skinWeight.count; i++) {
    let sum = 0
    for (let k = 0; k < 4; k++) {
      const w = skinWeight.getComponent(i, k)
      assert.ok(w >= 0 && w <= 1)
      assert.ok(skinIndex.getComponent(i, k) < body.skeleton.bones.length)
      sum += w
    }
    assert.ok(Math.abs(sum - 1) < 1e-5)
  }
  wear(1)
  const seated = layer.geometry
  assert.notEqual(seated, full)
  assert.ok(seated.drawRange.count < full.index.count && seated.drawRange.count % 3 === 0)
  assert.equal(seated.attributes.position, full.attributes.position)
  assert.equal(seated.index, full.index)
  assert.equal(seated.morphAttributes, full.morphAttributes)
  assert.equal(second.layer.geometry.drawRange.count, Infinity)
  assert.deepEqual(layer.morphTargetInfluences, [1, 0, 0])
  for (const args of [
    [0, true],
    [0, false, true],
  ]) {
    wear()
    assert.equal(layer.geometry, full)
    wear(...args)
    assert.equal(layer.geometry, seated)
  }
  dress('courier', base, 0, 2, 0, 0)
  assert.equal(body.geometry, base)
  assert.equal(layer.visible, false)
  wear()
  assert.equal(layer.geometry, full)
  assert.equal(layer.visible, true)
})

test('Through a stride, jump, strike and fall the frame stays close to the back and the boots track the ankles', () => {
  const { root, body, wear, layer } = hiker()
  const { bones, boneInverses } = body.skeleton
  const bone = (name) => bones.findIndex((b) => b.name === name)
  const chest = bone('Spine2'),
    middle = bone('Spine1')
  const { position, skinIndex } = layer.geometry.attributes
  const vertices = Array.from({ length: position.count }, (_, i) => i)
  const pack = vertices.filter((i) => skinIndex.getX(i) === chest && skinIndex.getY(i) === middle)
  const boots = ['Left', 'Right'].map((side) => {
    const shin = bone(side + 'Leg')
    return { ankle: bones[bone(side + 'Foot')], markers: vertices.filter((i) => skinIndex.getX(i) === shin) }
  })
  assert.ok(pack.length > 1000 && boots.every((b) => b.markers.length > 100))
  const mixer = new T.AnimationMixer(root)
  const v = new T.Vector3(),
    ref = v.clone()
  const chestBind = boneInverses[chest].clone().invert()
  const frame = new T.Matrix4()
  for (const name of ['idle', 'walk', 'run', 'leap', 'punch', 'knockdown', 'signal', 'drive_car']) {
    const clip = T.AnimationClip.findByName(animations, name)
    const action = mixer.clipAction(clip).reset().play()
    for (const phase of [0, 0.24, 0.51, 0.73, 0.92]) {
      wear(Number(name === 'drive_car'), false, false, phase)
      mixer.setTime(phase * clip.duration)
      root.updateMatrixWorld(true)
      if (name !== 'drive_car') {
        frame.copy(bones[chest].matrixWorld).invert().premultiply(chestBind).multiply(layer.matrixWorld)
        for (const i of pack) {
          layer.getVertexPosition(i, v).applyMatrix4(frame)
          assert.ok(v.z < -0.16 && Math.abs(v.x) < 0.26 && v.y < 0.795, name)
          assert.ok(v.distanceTo(ref.fromBufferAttribute(position, i)) < 0.035, name)
        }
      }
      for (const { ankle, markers } of boots) {
        ref.setFromMatrixPosition(ankle.matrixWorld)
        for (const i of markers) {
          layer.getVertexPosition(i, v).applyMatrix4(layer.matrixWorld)
          assert.ok(v.distanceTo(ref) < 0.238, name)
        }
      }
    }
    action.stop()
  }
})

test('One parcel follows the palm through turns, clears a leading knee and disappears when stowed', () => {
  const { root } = hiker(),
    hand = root.getObjectByName('LeftHand')
  const carry = luggage(root, hand, texture),
    pose = new Gesture()
  let item
  for (const cargo of ['rescue', 'cheese']) {
    const geo = parcelGeometry(cargo)
    inspect(geo)
    assert.ok(geo.index.count < 3 * 1750)
    const grip = (knee) => {
      pose.update(1.7, 0, 'shopper', 1, 0.21)
      liftParcel(pose, cargo, 0, knee)
      return pose.hands[0].x
    }
    assert.ok(grip(0.24) > grip(0.12) + 0.07)
    for (const yaw of [0, -0.8, Math.PI, 1.54]) {
      root.position.set(17, 2, 33)
      root.rotation.y = yaw
      carry(cargo, 3, yaw, 1)
      item ??= root.children.at(-1)
      assert.ok(item.geometry === geo && item.visible)
      const anchor = hand.localToWorld(new T.Vector3(0.041, 0.098, -0.006))
      assert.ok(item.getWorldPosition(new T.Vector3()).distanceTo(anchor) < 1e-6)
      const up = new T.Vector3(0, 1, 0).applyQuaternion(item.quaternion)
      assert.ok(up.y > 0.979)
    }
    carry(undefined, 0, 0, 0)
    assert.equal(item.visible, false)
  }
})

test('The anorak reaches both steering gloves and switches back to the summer watch and street kit', () => {
  const wheel = new T.Mesh(),
    car = new T.Group(),
    pair = driverHands()
  car.add(wheel)
  const select = (id) => {
    pair.update(wheel, id)
    return pair.root.children.map((m) => m.geometry)
  }
  const stock = select('courier'),
    summer = select('vacanta'),
    hiking = select('munte')
  assert.equal(hiking[0], stock[0])
  assert.equal(hiking[2], stock[2])
  assert.equal(hiking[1], hiking[3])
  assert.notEqual(hiking[1], stock[1])
  assert.notEqual(summer[1], summer[3])
  inspect(boot('munte'))
  for (const arm of [hiking[1], sleeve('munte')]) {
    const colors = arm.attributes.color
    const swatches = new Set(
      Array.from({ length: colors.count }, (_, i) => new T.Color().fromBufferAttribute(colors, i).getHex())
    )
    assert.ok(swatches.has(rust) && swatches.has(gold))
  }
  for (const angle of [-1.6, -0.45, 0, 0.45, 1.6]) {
    wheel.rotation.set(-0.42, 0, angle)
    for (const [id, parts] of [
      ['munte', hiking],
      ['vacanta', summer],
      ['courier', stock],
    ]) {
      const shape = select(id)
      assert.ok(shape.length === 4 && shape.every((g, i) => g === parts[i]))
      for (const i of [1, 3]) {
        const arm = pair.root.children[i],
          glove = pair.root.children[i - 1]
        assert.ok(Math.abs(arm.position.distanceTo(glove.position) - 0.0796) < 0.002)
        assert.ok(Math.abs(glove.position.distanceTo(wheel.position) - 0.163) < 1e-6)
      }
    }
  }
})
