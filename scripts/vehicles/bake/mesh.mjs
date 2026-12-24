// Triangle soups with one record per corner, welded into indexed meshes.
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'

await MeshoptSimplifier.ready

/** kit is [coat, occlusion, part, flags] per vertex. */
export const flags = { wheel: 1, cabin: 2, wiperLeft: 4, wiperRight: 8, hoodDown: 16, hoodUp: 32 }

export class Soup {
  position = []
  normal = []
  kit = []
  add(mesh, triangles, kit) {
    for (const t of triangles)
      for (let k = 0; k < 3; k++) {
        const v = mesh.index[t * 3 + k] * 3
        this.position.push(mesh.position[v], mesh.position[v + 1], mesh.position[v + 2])
        this.normal.push(mesh.normal[v], mesh.normal[v + 1], mesh.normal[v + 2])
        this.kit.push(kit[0], 255, kit[1], kit[2])
      }
  }
  get triangles() {
    return this.position.length / 9
  }
  /** Merge corners that agree in everything. */
  weld() {
    const seen = new Map(),
      position = [],
      normal = [],
      kit = [],
      index = []
    for (let i = 0; i < this.position.length / 3; i++) {
      const p = this.position.slice(i * 3, i * 3 + 3),
        n = this.normal.slice(i * 3, i * 3 + 3),
        k = this.kit.slice(i * 4, i * 4 + 4)
      const key = p.map((x) => Math.round(x * 1e4)) + '|' + n.map((x) => Math.round(x * 60)) + '|' + k
      let at = seen.get(key)
      if (at === undefined) {
        seen.set(key, (at = position.length / 3))
        position.push(...p)
        normal.push(...n)
        kit.push(...k)
      }
      index.push(at)
    }
    const flat = []
    for (let t = 0; t < index.length; t += 3)
      if (index[t] !== index[t + 1] && index[t + 1] !== index[t + 2] && index[t] !== index[t + 2])
        flat.push(index[t], index[t + 1], index[t + 2])
    return {
      position: Float32Array.from(position),
      normal: Float32Array.from(normal),
      kit: Uint8Array.from(kit),
      index: Uint32Array.from(flat),
    }
  }
}

export function compact({ position, normal, kit, index }) {
  const map = new Map(),
    out = { position: [], normal: [], kit: [], index: [] }
  for (const i of index) {
    let at = map.get(i)
    if (at === undefined) {
      map.set(i, (at = map.size))
      out.position.push(position[i * 3], position[i * 3 + 1], position[i * 3 + 2])
      out.normal.push(normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2])
      out.kit.push(kit[i * 4], kit[i * 4 + 1], kit[i * 4 + 2], kit[i * 4 + 3])
    }
    out.index.push(at)
  }
  return {
    position: Float32Array.from(out.position),
    normal: Float32Array.from(out.normal),
    kit: Uint8Array.from(out.kit),
    index: Uint32Array.from(out.index),
  }
}

export function join(...meshes) {
  const total = (key) => meshes.reduce((n, m) => n + m[key].length, 0)
  const out = {
    position: new Float32Array(total('position')),
    normal: new Float32Array(total('normal')),
    kit: new Uint8Array(total('kit')),
    index: new Uint32Array(total('index')),
  }
  let v = 0,
    i = 0
  for (const m of meshes) {
    out.position.set(m.position, v * 3)
    out.normal.set(m.normal, v * 3)
    out.kit.set(m.kit, v * 4)
    for (const x of m.index) out.index[i++] = x + v
    v += m.position.length / 3
  }
  return out
}

/** Keep the triangles for which `test(kit offset, vertex offset)` holds at the first corner. */
export function pick(mesh, test) {
  const index = []
  for (let t = 0; t < mesh.index.length; t += 3)
    if (test(mesh.index[t])) index.push(mesh.index[t], mesh.index[t + 1], mesh.index[t + 2])
  return compact({ ...mesh, index: Uint32Array.from(index) })
}

/** Reach a budget by giving up shading first and shape last. */
export function squeeze(mesh, triangles, { error, sharp, loose = false, prune = 0 }) {
  let out = mesh
  for (const [i, slack] of [1, 1.6, 2.5, 4, 6].entries()) {
    out = reduce(mesh, triangles, { error: error * slack, sharp: sharp / 2 ** i, loose: loose || i > 1, prune })
    if (out.index.length / 3 <= triangles * 1.08) break
  }
  return out
}

/** Collapse edges to about `triangles`, with the error bounded in metres.
 * `sharp` weighs normals: high for paint, low for things seen at a distance. */
export function reduce(mesh, triangles, { error = 0.02, sharp = 0.5, loose = false, prune = 0 } = {}) {
  let { index } = mesh
  if (prune)
    index = MeshoptSimplifier.simplifyPrune(
      index,
      mesh.position,
      3,
      prune / MeshoptSimplifier.getScale(mesh.position, 3)
    )
  if (index.length > triangles * 3) {
    const n = mesh.position.length / 3,
      extra = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) {
      extra.set(mesh.normal.subarray(i * 3, i * 3 + 3), i * 4)
      extra[i * 4 + 3] = mesh.kit[i * 4 + 1] / 255
    }
    const kinds = ['ErrorAbsolute', 'Prune', ...(loose ? ['Permissive'] : [])]
    ;[index] = MeshoptSimplifier.simplifyWithAttributes(
      index,
      mesh.position,
      3,
      extra,
      4,
      [sharp, sharp, sharp, 0.2],
      null,
      triangles * 3,
      error,
      kinds
    )
  }
  return compact({ ...mesh, index })
}
