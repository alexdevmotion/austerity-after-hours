import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

/** One mesh as the bake wrote it. `kit` holds coat, occlusion, part and flags. */
export type Piece = {
  count: number
  position: Float32Array
  normal: Float32Array
  kit: Uint8Array
  index: Uint16Array | Uint32Array
}
export const flags = { wheel: 1, cabin: 2, hoodDown: 16, hoodUp: 32 }

type View = {
  extensions: {
    EXT_meshopt_compression: {
      byteOffset: number
      byteLength: number
      byteStride: number
      count: number
      mode: string
      filter: string
    }
  }
}
type Header = {
  nodes: { name: string; mesh: number; scale: number[] }[]
  meshes: { primitives: { attributes: Record<string, number>; indices: number }[] }[]
  accessors: { bufferView: number; count: number }[]
  bufferViews: View[]
}

/** Opens a baked car. Meshes unpack one at a time, so that a car can be
 * dressed over several frames and a passing one never pays for its cabin. */
export class Packet {
  private json: Header
  private bin: Uint8Array
  constructor(bytes: Uint8Array) {
    const length = new DataView(bytes.buffer, bytes.byteOffset).getUint32(12, true)
    this.json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length)))
    this.bin = bytes.subarray(28 + length)
  }
  static ready: Promise<void> = MeshoptDecoder.ready
  has(name: string) {
    return this.json.nodes.some((n) => n.name === name)
  }
  piece(name: string): Piece | undefined {
    const { json } = this
    const node = json.nodes.find((n) => n.name === name)
    if (!node) return
    const { attributes, indices } = json.meshes[node.mesh].primitives[0]
    const read = (accessor: number) => {
      const v = json.bufferViews[json.accessors[accessor].bufferView].extensions.EXT_meshopt_compression
      const out = new Uint8Array(v.count * v.byteStride)
      const source = this.bin.subarray(v.byteOffset, v.byteOffset + v.byteLength)
      MeshoptDecoder.decodeGltfBuffer(out, v.count, v.byteStride, source, v.mode, v.filter)
      return { bytes: out, stride: v.byteStride, count: v.count }
    }
    const xyz = read(attributes.POSITION),
      dir = read(attributes.NORMAL),
      kit = read(attributes._KIT),
      order = read(indices)
    const p = new Int16Array(xyz.bytes.buffer),
      n = new Int16Array(dir.bytes.buffer),
      scale = node.scale[0] / 32767
    const position = new Float32Array(xyz.count * 3),
      normal = new Float32Array(xyz.count * 3)
    for (let i = 0; i < xyz.count; i++)
      for (let k = 0; k < 3; k++) {
        position[i * 3 + k] = p[i * 4 + k] * scale
        normal[i * 3 + k] = n[i * 4 + k] / 32767
      }
    return {
      count: xyz.count,
      position,
      normal,
      kit: kit.bytes,
      index: order.stride === 4 ? new Uint32Array(order.bytes.buffer) : new Uint16Array(order.bytes.buffer),
    }
  }
}
