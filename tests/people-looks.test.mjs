import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Bone, BufferAttribute, BufferGeometry, Matrix4, Skeleton, SkinnedMesh } from 'three'
import { layer, repeat } from '../src/models/surface/swatches.ts'
import { visageOf, withFace } from '../src/models/visage.ts'

const bodies = ['worker', 'ana', 'commuter', 'ema', 'anton', 'vera', 'doru']

test('twenty-eight neighbours are told apart by face, hair or beard and look the same on every visit', () => {
  const looks = new Set()
  for (let seed = 0; seed < 28; seed++) {
    const key = bodies[seed % 7]
    const v = visageOf(key, seed)
    assert.deepEqual(v, visageOf(key, seed))
    assert.ok(v.tone > 0.9 && v.tone < 1.1 && v.stubble < 0.8 && v.years <= 1)
    looks.add([key, Object.values(v.shape), v.hair, v.shaven].join())
  }
  assert.equal(looks.size, 28)
  for (const key of bodies) {
    const faces = new Set([0, 7, 14, 21].map((k) => visageOf(key, bodies.indexOf(key) + k).shape))
    assert.equal(faces.size, 4, key)
  }
})

/** A head joint and two hands with a few loose points of skin, hair and eye. */
function sitter(points) {
  const bones = ['Head', 'LeftHand', 'RightHand'].map((name) => Object.assign(new Bone(), { name }))
  const inverse = [
    new Matrix4().makeTranslation(0, -1.6, 0),
    new Matrix4().makeRotationX(Math.PI).setPosition(-0.5, 1, 0),
    new Matrix4().makeRotationX(Math.PI).setPosition(0.5, 1, 0),
  ]
  const g = new BufferGeometry()
  const fill = (size, pick) => new BufferAttribute(new Float32Array(points.flatMap(pick)), size)
  g.setAttribute('position', fill(3, (p) => p.at))
  g.setAttribute('normal', fill(3, () => [0, 0, 1]))
  g.setAttribute('uv1', fill(2, (p) => [p.part, 0]))
  g.setAttribute('skinIndex', fill(4, (p) => [p.bone, 0, 0, 0]))
  g.setIndex([0, 1, 2])
  const mesh = new SkinnedMesh(g)
  mesh.bind(new Skeleton(bones, inverse), new Matrix4())
  return mesh
}

test('a new face leaves the eyes, the clothes and the shared body alone, and is made once', () => {
  const mesh = sitter([
    { at: [0.031, 1.631, 0.09], part: 0.03, bone: 0 },
    { at: [0, 1.596, 0.12], part: 0.31, bone: 0 },
    { at: [0.2, 1.2, 0.05], part: 0.97, bone: 0 },
    { at: [0.01, 1.58, 0.1], part: 0.085, bone: 0 },
  ])
  const before = Array.from(mesh.geometry.attributes.position.array)
  const look = { ...visageOf('worker', 0), shaven: true }
  const shape = [7, 14, 21].map((k) => visageOf('worker', k).shape).find((s) => s.nose > 0.8)
  const face = withFace(mesh, { ...look, shape }, true)
  const now = Array.from(face.attributes.position.array)
  const moved = (i) => Math.hypot(...[0, 1, 2].map((k) => now[i * 3 + k] - before[i * 3 + k]))
  assert.ok(moved(0) < 1e-6, 'eye')
  assert.ok(moved(1) > 0.002 && moved(1) < 0.012, 'nose')
  assert.ok(moved(2) < 1e-6, 'coat')
  assert.ok(now[11] < 0.06, 'the moustache is gone')
  assert.deepEqual(Array.from(mesh.geometry.attributes.position.array), before)
  assert.equal(withFace(mesh, { ...look, shape }, true), face)
  assert.equal(face.index, mesh.geometry.index)
})

test('the swatch sheet has a true scale for each of its layers', () => {
  const rows = Object.keys(layer)
  assert.deepEqual(rows, Object.keys(repeat))
  assert.deepEqual(Object.values(layer), rows.map((_, i) => i))
  for (const metres of Object.values(repeat)) assert.ok(metres > 0.02 && metres < 0.6)
  const webp = readFileSync(new URL('../src/models/people/surface/swatches.webp', import.meta.url))
  assert.equal(webp.toString('latin1', 8, 12), 'WEBP')
  const at = webp.indexOf('VP8 ') + 14
  assert.deepEqual([webp.readUInt16LE(at) & 0x3fff, webp.readUInt16LE(at + 2) & 0x3fff], [512 * 3, 512 * rows.length])
})

test('the simulated folds stay within a hand of the pattern', () => {
  const file = readFileSync(new URL('../src/models/people/surface/palton.bin', import.meta.url))
  const folds = new Int16Array(file.buffer, file.byteOffset, file.byteLength / 2)
  assert.equal(folds.length % 4, 0)
  for (let i = 0; i < folds.length; i += 4) {
    assert.ok(Math.hypot(folds[i], folds[i + 1], folds[i + 2]) < 1e4)
    assert.ok(folds[i + 3] >= 5000 && folds[i + 3] <= 11400)
  }
})
