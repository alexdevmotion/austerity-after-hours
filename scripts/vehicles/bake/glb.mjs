// Read a plain GLB and write a compressed one. Only what the car bake needs.
import { Matrix3, Matrix4, Quaternion, Vector3 } from 'three'
import { MeshoptEncoder } from 'meshoptimizer/encoder'

const kinds = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
const arrays = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }

/** Meshes and empties by name, with every transform applied. */
export function readScene(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const length = view.getUint32(12, true)
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length)))
  const bin = bytes.subarray(28 + length)
  function read(index) {
    const a = json.accessors[index],
      v = json.bufferViews[a.bufferView],
      size = kinds[a.type],
      Kind = arrays[a.componentType]
    const step = (v.byteStride ?? size * Kind.BYTES_PER_ELEMENT) / Kind.BYTES_PER_ELEMENT
    const start = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0)
    const source = new Kind(
      bin.buffer.slice(start, start + ((a.count - 1) * step + size) * Kind.BYTES_PER_ELEMENT)
    )
    if (step === size) return source
    const out = new Kind(a.count * size)
    for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) out[i * size + k] = source[i * step + k]
    return out
  }
  const meshes = [],
    empties = {}
  const visit = (index, parent) => {
    const node = json.nodes[index]
    const local = node.matrix
      ? new Matrix4().fromArray(node.matrix)
      : new Matrix4().compose(
          new Vector3(...(node.translation ?? [0, 0, 0])),
          new Quaternion(...(node.rotation ?? [0, 0, 0, 1])),
          new Vector3(...(node.scale ?? [1, 1, 1]))
        )
    const world = parent.clone().multiply(local)
    const name = (node.name ?? '').split('.')[0]
    if (node.mesh === undefined) {
      if (name) empties[name] = world
    } else
      for (const p of json.meshes[node.mesh].primitives) {
        const material = json.materials?.[p.material]
        const position = Float32Array.from(read(p.attributes.POSITION)),
          normal = Float32Array.from(read(p.attributes.NORMAL))
        const turn = new Matrix3().getNormalMatrix(world),
          v = new Vector3()
        for (let i = 0; i < position.length; i += 3) {
          v.fromArray(position, i).applyMatrix4(world).toArray(position, i)
          v.fromArray(normal, i).applyMatrix3(turn).normalize().toArray(normal, i)
        }
        const index = p.indices === undefined ? undefined : Uint32Array.from(read(p.indices))
        meshes.push({
          name,
          material: (material?.name ?? 'black').split('.')[0],
          color: (material?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1]).slice(0, 3),
          position,
          normal,
          index: index ?? Uint32Array.from({ length: position.length / 3 }, (_, i) => i),
        })
      }
    for (const child of node.children ?? []) visit(child, world)
  }
  for (const root of json.scenes[json.scene ?? 0].nodes) visit(root, new Matrix4())
  return { meshes, empties }
}

/** Quarter of a millimetre: finer steps only cost bytes. */
const step = 0.00025

/** Nodes hold { position, normal, kit, index }. Positions are whole steps,
 * normals 10 bit octahedral, kit four plain bytes with light in 64 levels. */
export async function writeCar(nodes, extras) {
  await MeshoptEncoder.ready
  let reach = step * 32767
  for (const { position } of nodes) for (const x of position) reach = Math.max(reach, Math.abs(x))
  const chunks = [],
    json = {
      asset: { version: '2.0', generator: 'After Hours car bake' },
      extensionsUsed: ['EXT_meshopt_compression', 'KHR_mesh_quantization'],
      extensionsRequired: ['EXT_meshopt_compression', 'KHR_mesh_quantization'],
      scene: 0,
      scenes: [{ nodes: nodes.map((_, i) => i), extras }],
      nodes: [],
      meshes: [],
      accessors: [],
      bufferViews: [],
      buffers: [{ byteLength: 0 }, { byteLength: 0, extensions: { EXT_meshopt_compression: { fallback: true } } }],
    }
  let packed = 0,
    plain = 0
  function add(source, count, stride, mode, accessor, filter = 'NONE') {
    const data = MeshoptEncoder.encodeGltfBuffer(source, count, stride, mode)
    json.bufferViews.push({
      buffer: 1,
      byteOffset: plain,
      byteLength: count * stride,
      ...(mode === 'ATTRIBUTES' ? { byteStride: stride } : {}),
      extensions: {
        EXT_meshopt_compression: {
          buffer: 0,
          byteOffset: packed,
          byteLength: data.length,
          byteStride: stride,
          count,
          mode,
          filter,
        },
      },
    })
    plain += count * stride
    const pad = (4 - (data.length % 4)) % 4
    chunks.push(Buffer.from(data), Buffer.alloc(pad))
    packed += data.length + pad
    json.accessors.push({ bufferView: json.bufferViews.length - 1, count, ...accessor })
    return json.accessors.length - 1
  }
  for (const { name, position, normal, kit, index } of nodes) {
    const [order, count] = MeshoptEncoder.reorderMesh(index, true, true)
    const xyz = new Int16Array(count * 4),
      dir = new Float32Array(count * 4),
      code = new Uint8Array(count * 4)
    const low = [Infinity, Infinity, Infinity],
      high = [-Infinity, -Infinity, -Infinity]
    for (let from = 0; from < order.length; from++) {
      const to = order[from]
      if (to === 0xffffffff) continue
      for (let k = 0; k < 3; k++) {
        const v = Math.round((position[from * 3 + k] / reach) * 32767)
        xyz[to * 4 + k] = v
        low[k] = Math.min(low[k], v)
        high[k] = Math.max(high[k], v)
        dir[to * 4 + k] = normal[from * 3 + k]
      }
      for (let k = 0; k < 4; k++) code[to * 4 + k] = kit[from * 4 + k]
      code[to * 4 + 1] = Math.min(255, Math.round(code[to * 4 + 1] / 4) * 4)
    }
    const oct = MeshoptEncoder.encodeFilterOct(dir, count, 8, 10)
    const wide = count > 65535
    const indices = wide ? index : Uint16Array.from(index)
    const primitive = {
      attributes: {
        POSITION: add(new Uint8Array(xyz.buffer), count, 8, 'ATTRIBUTES', {
          componentType: 5122,
          normalized: true,
          type: 'VEC3',
          min: low,
          max: high,
        }),
        NORMAL: add(
          oct,
          count,
          8,
          'ATTRIBUTES',
          { componentType: 5122, normalized: true, type: 'VEC3' },
          'OCTAHEDRAL'
        ),
        _KIT: add(code, count, 4, 'ATTRIBUTES', { componentType: 5121, type: 'VEC4' }),
      },
      indices: add(
        new Uint8Array(indices.buffer, indices.byteOffset, indices.byteLength),
        index.length,
        wide ? 4 : 2,
        'TRIANGLES',
        { componentType: wide ? 5125 : 5123, type: 'SCALAR' }
      ),
      mode: 4,
    }
    json.meshes.push({ name, primitives: [primitive] })
    json.nodes.push({ name, mesh: json.meshes.length - 1, scale: [reach, reach, reach] })
  }
  json.buffers[0].byteLength = packed
  json.buffers[1].byteLength = plain
  let text = Buffer.from(JSON.stringify(json))
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)])
  const head = Buffer.alloc(20)
  head.writeUInt32LE(0x46546c67, 0)
  head.writeUInt32LE(2, 4)
  head.writeUInt32LE(28 + text.length + packed, 8)
  head.writeUInt32LE(text.length, 12)
  head.writeUInt32LE(0x4e4f534a, 16)
  const mid = Buffer.alloc(8)
  mid.writeUInt32LE(packed, 0)
  mid.writeUInt32LE(0x004e4942, 4)
  return Buffer.concat([head, text, mid, ...chunks])
}
