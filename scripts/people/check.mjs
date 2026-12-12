import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

// Validate the compressed game assets without installing the offline artist tools.
const actors = [
  'Ilie',
  'Mara',
  'Nicu',
  'Alex',
  'Inspector',
  'Ana',
  'Worker',
  'Vera',
  'Commuter',
  'Anton',
  'Doru',
  'Ema',
]
const common = ['idle', 'walk', 'run', 'hit', 'knockdown', 'punch', 'dance_bounce', 'dance_groove']
let bytes = 0
for (const name of actors) {
  const file = new URL('../../src/models/people/' + name.toLowerCase() + '.glb', import.meta.url)
  const data = await readFile(file)
  bytes += data.length
  assert.equal(data.toString('ascii', 0, 4), 'glTF', name)
  assert.equal(data.readUInt32LE(4), 2)
  assert.equal(data.readUInt32LE(8), data.length)
  assert.equal(data.toString('ascii', 16, 20), 'JSON')
  const doc = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
  const expected = [...common]
  if (name === 'Ilie') expected.push('leap', 'drive_car', 'signal', 'carry_walk', 'carry_idle')
  if (['Mara', 'Alex', 'Nicu'].includes(name)) expected.push('talk_gestures')
  for (const clip of expected)
    assert.ok(
      doc.animations.some((a) => a.name === clip && a.channels.length > 0),
      name + ' lost ' + clip
    )
  assert.ok(
    doc.images.every((i) => i.mimeType === 'image/webp' && i.bufferView !== undefined),
    name
  )
  // Drivers share the torso and limb chains even on the lightweight crowd rigs.
  for (const chain of [
    ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'],
    ...['Left', 'Right'].flatMap((side) => [
      ['Spine2', side + 'Shoulder', side + 'Arm', side + 'ForeArm', side + 'Hand'],
      ['Hips', side + 'UpLeg', side + 'Leg', side + 'Foot'],
    ]),
  ]) {
    for (let i = 1; i < chain.length; i++) {
      const parent = doc.nodes.find((n) => n.name === chain[i - 1])
      assert.ok(
        parent?.children?.some((j) => doc.nodes[j].name === chain[i]),
        name + ' lost the joint to ' + chain[i]
      )
    }
  }
  assert.equal(doc.meshes.length, name === 'Ilie' ? 1 : 2, name)
  assert.equal(doc.materials.length, 1, name)
  for (const mesh of doc.meshes) {
    assert.equal(mesh.primitives.length, 1, name)
    const p = mesh.primitives[0],
      count = doc.accessors[p.attributes.POSITION].count
    for (const key of ['NORMAL', 'COLOR_0', 'TEXCOORD_0', 'TEXCOORD_1', 'JOINTS_0', 'WEIGHTS_0']) {
      assert.equal(doc.accessors[p.attributes[key]].count, count, name + ' ' + key)
    }
    const distant = mesh.name === 'Distant'
    const morphs = distant ? 0 : name === 'Ilie' ? 8 : name === 'Mara' ? 7 : 0
    assert.equal(p.targets?.length ?? 0, morphs, name + ' shape count')
    for (const shape of p.targets ?? []) {
      assert.equal(doc.accessors[shape.POSITION].count, count, name + ' shape order')
    }
    const triangles = doc.accessors[p.indices].count / 3
    assert.ok(triangles > 0 && triangles <= (distant ? 3100 : 53000), name + ' triangle count')
  }
}
console.log(actors.length + ' character rigs passed (' + (bytes / 1048576).toFixed(2) + ' MiB).')
