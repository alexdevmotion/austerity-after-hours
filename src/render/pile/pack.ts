import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

type Range = [at: number, bytes: number]
type Entry = {
  name: string
  n: number
  count: number
  lo: [number, number, number]
  span: number
  reach: number
  lm: boolean
  pos: Range
  nor: Range
  uv: Range
  tint: Range
  light: Range
  idx: Range
}
/** `room.material.chart` or `room.material.vertex`: how its light is stored. */
export type Part = { room: string; surface: string; charted: boolean; geometry: T.BufferGeometry }

/** Meshes written by the flat's own packer: a JSON head, then meshopt
 * streams. Light is a chart in the shared light map, or six bytes a vertex. */
export async function unpack(url: string): Promise<Part[]> {
  const answer = await fetch(url)
  if (!answer.ok) throw new Error('Apartment 16: ' + answer.status)
  const file = await answer.arrayBuffer()
  await MeshoptDecoder.ready
  const head = new DataView(file).getUint32(0, true)
  const { meshes } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, head))) as { meshes: Entry[] }
  const read = (e: Entry, [at, bytes]: Range, stride: number, index = false) => {
    const into = new Uint8Array((index ? e.count : e.n) * stride)
    MeshoptDecoder.decodeGltfBuffer(
      into,
      index ? e.count : e.n,
      stride,
      new Uint8Array(file, 4 + head + at, bytes),
      index ? 'TRIANGLES' : 'ATTRIBUTES'
    )
    return into.buffer as ArrayBuffer
  }
  return meshes.map((e) => {
    const g = new T.BufferGeometry()
    const p = new Uint16Array(read(e, e.pos, 8)),
      u = new Int16Array(read(e, e.uv, 4))
    const place = new Float32Array(e.n * 3),
      uv = new Float32Array(e.n * 2)
    for (let i = 0; i < e.n; i++) {
      for (let k = 0; k < 3; k++) place[i * 3 + k] = e.lo[k] + (p[i * 4 + k] / 65535) * e.span
      for (let k = 0; k < 2; k++) uv[i * 2 + k] = (u[i * 2 + k] / 32767) * e.reach
    }
    g.setAttribute('position', new T.BufferAttribute(place, 3))
    g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    const nor = new T.InterleavedBuffer(new Int8Array(read(e, e.nor, 4)), 4)
    g.setAttribute('normal', new T.InterleavedBufferAttribute(nor, 3, 0, true))
    const tint = new T.InterleavedBuffer(new Uint8Array(read(e, e.tint, 4)), 4)
    g.setAttribute('tint', new T.InterleavedBufferAttribute(tint, 3, 0, true))
    if (e.lm) g.setAttribute('chart', new T.BufferAttribute(new Uint16Array(read(e, e.light, 4)), 2, true))
    else {
      const light = new T.InterleavedBuffer(new Uint8Array(read(e, e.light, 8)), 8)
      g.setAttribute('lightA', new T.InterleavedBufferAttribute(light, 3, 0, true))
      g.setAttribute('lightB', new T.InterleavedBufferAttribute(light, 3, 3, true))
    }
    g.setIndex(new T.BufferAttribute(new Uint32Array(read(e, e.idx, 4, true)), 1))
    g.computeBoundingSphere()
    g.computeBoundingBox()
    const [room, surface, kind] = e.name.split('.')
    return { room, surface, charted: kind === 'lm', geometry: g }
  })
}
