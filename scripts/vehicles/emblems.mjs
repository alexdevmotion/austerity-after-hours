// Writes emblems as a GLB for a close look in Blender.
// node --experimental-transform-types scripts/vehicles/emblems.mjs OUT.glb NAME...   (no name: all)
import { writeFileSync } from 'node:fs'
import { gallery } from '../../src/models/vehicles/emblems/index.ts'
import { coats } from '../../src/models/vehicles/coats.ts'

const [out, ...names] = process.argv.slice(2)
const traffic = names.includes('--traffic')
const picked = names.filter((n) => !n.startsWith('--'))
const pieces = gallery(!traffic).filter((p) => !picked.length || picked.includes(p.name))
const coat = Object.fromEntries(Object.entries(coats).map(([k, v]) => [v.finish, k]))
const chunks = [],
  gltf = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    materials: Object.entries(coats).map(([name, c]) => ({
      name,
      pbrMetallicRoughness: { roughnessFactor: c.roughness, metallicFactor: c.metal ? 1 : 0 },
    })),
    accessors: [],
    bufferViews: [],
    buffers: [],
  }
let offset = 0
function accessor(array, type, target) {
  const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength)
  gltf.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target })
  chunks.push(bytes)
  offset += bytes.length
  const size = { SCALAR: 1, VEC3: 3 }[type]
  const a = {
    bufferView: gltf.bufferViews.length - 1,
    componentType: array instanceof Uint32Array ? 5125 : 5126,
    count: array.length / size,
    type,
  }
  if (type === 'VEC3') {
    a.min = [0, 1, 2].map((k) => array.reduce((m, v, i) => (i % 3 === k ? Math.min(m, v) : m), Infinity))
    a.max = [0, 1, 2].map((k) => array.reduce((m, v, i) => (i % 3 === k ? Math.max(m, v) : m), -Infinity))
  }
  return gltf.accessors.push(a) - 1
}
for (const { name, geometry } of pieces) {
  const get = (k) => geometry.getAttribute(k).array
  const attributes = {
    POSITION: accessor(get('position'), 'VEC3', 34962),
    NORMAL: accessor(get('normal'), 'VEC3', 34962),
    COLOR_0: accessor(get('color'), 'VEC3', 34962),
  }
  const groups = new Map(),
    idx = geometry.index.array,
    finish = get('finish')
  for (let i = 0; i < idx.length; i += 3) {
    const k =
      coat[
        Object.keys(coat).reduce((a, b) => (Math.abs(b - finish[idx[i]]) < Math.abs(a - finish[idx[i]]) ? b : a))
      ]
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(idx[i], idx[i + 1], idx[i + 2])
  }
  const primitives = [...groups].map(([k, list]) => ({
    attributes,
    indices: accessor(new Uint32Array(list), 'SCALAR', 34963),
    material: Object.keys(coats).indexOf(k),
  }))
  gltf.scenes[0].nodes.push(gltf.nodes.push({ name, mesh: gltf.meshes.push({ name, primitives }) - 1 }) - 1)
  geometry.computeBoundingBox()
  const s = geometry.boundingBox
  console.log(
    name.padEnd(18),
    String(idx.length / 3).padStart(5),
    'triangles ',
    ((s.max.x - s.min.x) * 1000).toFixed(0),
    '×',
    ((s.max.y - s.min.y) * 1000).toFixed(0),
    'mm'
  )
}
gltf.buffers.push({ byteLength: offset })
const pad = (b, c) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, c)])
const json = pad(Buffer.from(JSON.stringify(gltf)), 32),
  bin = pad(Buffer.concat(chunks), 0)
const head = (n, type) => {
  const b = Buffer.alloc(8)
  b.writeUInt32LE(n, 0)
  b.writeUInt32LE(type, 4)
  return b
}
const start = Buffer.alloc(12)
start.write('glTF')
start.writeUInt32LE(2, 4)
start.writeUInt32LE(28 + json.length + bin.length, 8)
writeFileSync(out, Buffer.concat([start, head(json.length, 0x4e4f534a), json, head(bin.length, 0x004e4942), bin]))
