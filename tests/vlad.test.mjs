import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { boneFrame, figure, morphs } from '../src/models/legends/vlad-body.ts'
import { pearlCap } from '../src/models/legends/vlad-cap.ts'
import { follow } from '../src/models/legends/vlad-form.ts'
import { skirts } from '../src/models/legends/vlad-robe.ts'
import { makeLooks } from '../src/models/legends/vlad-skin.ts'
import { cup, dragonEmblem, sabre, scabbard, torch } from '../src/models/legends/vlad-things.ts'
import { turning, turnLength } from '../src/models/legends/vlad-turn.ts'
import { turningEffects } from '../src/render/legends/dracula/turning.ts'

const steps = Array.from({ length: 201 }, (_, i) => i / 200)
const weave = new T.DataTexture(new Uint8Array(4), 1, 1)

test('The turn starts with Vlad, ends with the Count and leaves the room as it was', () => {
  assert.ok(turnLength >= 6 && turnLength <= 9)
  const man = ['shadow', 'drain', 'cloth', 'hair', 'moustache', 'eyes']
  for (const calm of [false, true]) {
    const [a, b] = [turning(0, calm), turning(1, calm)]
    for (const key of man) assert.deepEqual([a[key], b[key]], [0, 1], key)
    for (const key of ['struggle', 'bats', 'smoke', 'lean', 'cold'])
      assert.deepEqual([a[key], b[key]], [0, 0], key)
    assert.deepEqual([a.flame, b.flame], [1, 1])
  }
  assert.deepEqual(turning(-3), turning(0))
  assert.deepEqual(turning(7), turning(1))
})
test('Nothing in the turn jumps, goes back on itself or overtakes the shadow', () => {
  for (const calm of [false, true]) {
    // Steps of a frame at 26 a second.
    let was = turning(0, calm)
    for (const t of steps.slice(1)) {
      const now = turning(t, calm)
      for (const key of Object.keys(now)) assert.ok(Math.abs(now[key] - was[key]) < 0.1, `${key} jumps at ${t}`)
      for (const key of ['shadow', 'drain', 'cloth', 'hair', 'moustache', 'eyes'])
        assert.ok(now[key] >= was[key], key)
      assert.ok(now.shadow >= now.drain && now.shadow >= now.cloth && now.drain >= now.cloth, `order at ${t}`)
      assert.ok(now.flame > 0.15, 'the candles never go out')
      was = now
    }
  }
})
test('Reduced motion keeps the change and drops the flicker, the bats and the wind', () => {
  for (const t of steps) {
    const [full, calm] = [turning(t), turning(t, true)]
    assert.equal(calm.cloth, full.cloth)
    assert.equal(calm.bats, 0)
    assert.equal(calm.lean, 0)
    assert.ok(calm.struggle <= full.struggle / 2 + 1e-9)
    assert.ok(calm.flame >= full.flame)
  }
})
test('Bats and mist come and go with the turn, the same in either direction', () => {
  const scene = new T.Scene()
  const fx = turningEffects(scene, 1)
  const root = new T.Group()
  root.position.set(4, 0, -2)
  const man = { root, turn: 0, reduced: false }
  const at = (turn) => {
    fx.update(Object.assign(man, { turn }), 9)
    const group = scene.getObjectByName('Prefacerea')
    return { seen: group.visible, bats: [...group.getObjectByName('Lilieci').instanceMatrix.array] }
  }
  assert.equal(at(0).seen, false)
  const up = [0.5, 0.6, 0.7].map(at)
  assert.ok(up.every((f) => f.seen && f.bats.every(Number.isFinite)))
  const down = [0.7, 0.6, 0.5].map(at).reverse()
  assert.deepEqual(down, up)
  assert.equal(at(1).seen, false)
  // His lamp stands in front of him and only while he changes.
  const spot = new T.SpotLight(0xffffff, 0)
  fx.lamp(spot, man)
  assert.equal(spot.intensity, 0)
  man.turn = 0.4
  fx.lamp(spot, man)
  assert.ok(spot.intensity > 5 && spot.position.z < root.position.z - 2)
  fx.dispose()
  assert.equal(scene.children.length, 0)
})
test('His things are whole and cost what they should', () => {
  const things = {
    cup: [cup(), 5200],
    mug: [cup('aluminium'), 1000],
    sabre: [sabre(), 1300],
    scabbard: [scabbard(), 500],
  }
  Object.assign(things, { torch: [torch(), 900], emblem: [dragonEmblem(), 500], cap: [pearlCap(weave), 7600] })
  for (const [name, [{ geometry }, most]] of Object.entries(things)) {
    const triangles = geometry.index.count / 3
    assert.ok(triangles > 100 && triangles <= most, `${name}: ${triangles}`)
    for (const key of ['position', 'normal', 'finish'])
      assert.ok(geometry.getAttribute(key).array.every(Number.isFinite), `${name} ${key}`)
  }
  things.cup[0].geometry.computeBoundingBox()
  const { min, max } = things.cup[0].geometry.boundingBox
  assert.ok(Math.abs(min.y) < 0.002 && Math.abs(max.y - 0.19) < 0.004, 'the cup stands on its foot')
})
test('The kaftan falls to the calf, lies over a raised knee and stays off the floor', () => {
  const root = new T.Group()
  const joint = (x, y, z) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    root.add(o)
    return o
  }
  const hips = joint(0, 0.92, 0)
  const legs = [-1, 1].map((s) => [joint(s * 0.1, 0.9, 0), joint(s * 0.11, 0.5, 0), joint(s * 0.12, 0.09, 0)])
  const waist = new T.CylinderGeometry(0.14, 0.14, 0.3, 32, 8).translate(0, 0.98, 0)
  waist.setAttribute(
    'uv1',
    new T.Float32BufferAttribute(new Float32Array(waist.attributes.position.count * 2).fill(1), 2)
  )
  const body = new T.Mesh(waist)
  root.add(body)
  const skirt = skirts(root, body, { hips, legs }, makeLooks(), weave)
  const { array, count } = skirt.mesh.geometry.attributes.position
  const box = () => {
    skirt.mesh.geometry.computeBoundingBox()
    return skirt.mesh.geometry.boundingBox
  }
  skirt.update(1, 0.72)
  assert.ok(array.every(Number.isFinite))
  assert.ok(box().min.y > 0.24 && box().min.y < 0.36, `hem at ${box().min.y}`)
  const straight = box().min.z
  // One knee up and well ahead of him: ahead is −Z.
  legs[1][1].position.set(0.11, 0.86, -0.4)
  legs[1][2].position.set(0.12, 0.45, -0.42)
  skirt.update(1.02, 0.72)
  assert.ok(box().min.z < straight - 0.15, 'the cloth goes with the knee')
  assert.ok(box().min.y > 0)
  const thigh = new T.Line3(legs[1][0].position, legs[1][1].position)
  const p = new T.Vector3(),
    q = new T.Vector3()
  let inside = 0
  for (let i = 0; i < count; i++) {
    p.fromArray(array, i * 3)
    // Below the belt, where cloth is loose.
    if (p.y < 0.86 && thigh.closestPointToPoint(p, true, q).distanceTo(p) < 0.07) inside++
  }
  assert.ok(inside <= 4, `${inside} points inside the leg`)
})
test('A stone on the cloth keeps its shape and the cloth under it bends', () => {
  // A body whose every row of vertices belongs to another bone.
  const body = new T.PlaneGeometry(0.4, 0.4, 40, 40)
  const n = body.attributes.position.count
  const joints = Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : Math.floor(i / 4 / 41)))
  body.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  body.setAttribute(
    'skinWeight',
    new T.Float32BufferAttribute(
      joints.map((_, i) => (i % 4 ? 0 : 1)),
      4
    )
  )
  const bones = (garment) => {
    follow(garment, body, () => true)
    const { skinIndex } = garment.attributes
    return new Set(Array.from({ length: skinIndex.count }, (_, i) => skinIndex.getX(i))).size
  }
  assert.equal(bones(new T.IcosahedronGeometry(0.02, 1)), 1)
  assert.ok(bones(new T.PlaneGeometry(0.02, 0.3, 1, 30)) > 20)
})
test('Both hands close on a hilt without tearing a finger', async () => {
  const file = await readFile(new URL('../src/models/people/commuter.glb', import.meta.url))
  // Only the shape: node has no pictures.
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loader.register(() => ({ name: 'geometry-only', loadMaterial: async () => new T.MeshStandardMaterial() }))
  const { scene } = await loader.parseAsync(new Uint8Array(file).buffer, '')
  const body = scene.getObjectByProperty('isSkinnedMesh', true)
  scene.updateMatrixWorld(true)
  const g = figure(body)
  const { position, uv1 } = g.attributes
  const a = new T.Vector3(),
    b = new T.Vector3(),
    step = new T.Vector3()
  for (const [name, morph] of [
    ['LeftHand', morphs.fistLeft],
    ['RightHand', morphs.fistRight],
  ]) {
    const into = boneFrame(body, name),
      close = g.morphAttributes.position[morph]
    const at = (out, i, fist) =>
      out
        .fromBufferAttribute(position, i)
        .addScaledVector(step.fromBufferAttribute(close, i), fist)
        .applyMatrix4(into)
    let edges = 0
    for (let n = 0; n < g.index.count; n++) {
      const i = g.index.getX(n),
        j = g.index.getX(n % 3 === 2 ? n - 2 : n + 1)
      if (uv1.getX(i) >= 0.4 || at(a, i, 0).length() > 0.25 || a.y < 0.02) continue
      const open = a.distanceTo(at(b, j, 0))
      const half = at(a, i, 0.45).distanceTo(at(b, j, 0.45))
      edges++
      assert.ok(half < Math.max(0.012, open * 2.5), `${name} ${open} ${half}`)
    }
    assert.ok(edges > 300, name)
  }
})
