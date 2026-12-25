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
  /** Give corners that meet with nearly the same normal one normal, by area. */
  calm(limit = 0.9) {
    const groups = new Map(),
      { position: p, normal: n, kit } = this
    for (let i = 0; i < p.length / 3; i++) {
      const key = [0, 1, 2].map((k) => Math.round(p[i * 3 + k] * 5e3)) + '|' + kit[i * 4] + '|' + kit[i * 4 + 2]
      const at = (i - (i % 3)) * 3,
        u = [0, 1, 2].map((k) => p[at + 3 + k] - p[at + k]),
        v = [0, 1, 2].map((k) => p[at + 6 + k] - p[at + k])
      const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
      const own = [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]]
      if (!groups.has(key)) groups.set(key, [])
      const list = groups.get(key)
      let to = list.find(({ first }) => first[0] * own[0] + first[1] * own[1] + first[2] * own[2] > limit)
      if (!to) list.push((to = { first: own, sum: [0, 0, 0], corners: [] }))
      for (let k = 0; k < 3; k++) to.sum[k] += own[k] * (area + 1e-9)
      to.corners.push(i)
    }
    for (const list of groups.values())
      for (const { sum, corners } of list) {
        const l = Math.hypot(...sum) || 1
        for (const i of corners) for (let k = 0; k < 3; k++) n[i * 3 + k] = sum[k] / l
      }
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
  return compact(unmixed({ ...mesh, index }))
}

/** Wind every triangle the way its normals point. */
export function faced(mesh) {
  const { position: p, normal: n, index } = mesh
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3]
    const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]],
      v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]
    const side =
      (u[1] * v[2] - u[2] * v[1]) * (n[a] + n[b] + n[c]) +
      (u[2] * v[0] - u[0] * v[2]) * (n[a + 1] + n[b + 1] + n[c + 1]) +
      (u[0] * v[1] - u[1] * v[0]) * (n[a + 2] + n[b + 2] + n[c + 2])
    if (side < 0) [index[t + 1], index[t + 2]] = [index[t + 2], index[t + 1]]
  }
  return mesh
}

function side(mesh, t) {
  const { position: p, index } = mesh,
    [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3]
  const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]],
    v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const l = Math.hypot(...n) || 1
  return { n: n.map((x) => x / l), at: [0, 1, 2].map((k) => (p[a + k] + p[b + k] + p[c + k]) / 3) }
}

/** The outer skin alone, for the far level. Bonnets, roofs and doors have a
 * second skin a centimetre inside, and a coarse outer one would sink below it. */
export function outer(mesh) {
  const { kit, index } = mesh,
    kept = []
  let half = 0
  for (let i = 0; i < mesh.position.length; i += 3) half = Math.max(half, Math.abs(mesh.position[i]))
  for (let t = 0; t < index.length; t += 3) {
    const light = Math.max(...[0, 1, 2].map((k) => kit[index[t + k] * 4 + 1]))
    if (light < 24) continue
    const { n, at } = side(mesh, t)
    if (n[1] < -0.5 && at[1] > 0.55) continue
    if (light < 130 && Math.abs(at[0]) > half * 0.6 && n[0] * Math.sign(at[0]) < -0.4) continue
    kept.push(index[t], index[t + 1], index[t + 2])
  }
  return compact({ ...mesh, index: Uint32Array.from(kept) })
}

/** Light a coarse mesh by its own faces wherever the old normals no longer fit. */
export function relit(mesh) {
  const seen = new Map()
  const out = {
    position: [...mesh.position],
    normal: [...mesh.normal],
    kit: [...mesh.kit],
    index: [...mesh.index],
  }
  for (let t = 0; t < mesh.index.length; t += 3) {
    const { n } = side(mesh, t)
    for (let k = 0; k < 3; k++) {
      const i = mesh.index[t + k]
      if (n[0] * mesh.normal[i * 3] + n[1] * mesh.normal[i * 3 + 1] + n[2] * mesh.normal[i * 3 + 2] > 0.5) continue
      const key = i + '|' + n.map((x) => Math.round(x * 12))
      if (!seen.has(key)) {
        seen.set(key, out.position.length / 3)
        out.position.push(...mesh.position.subarray(i * 3, i * 3 + 3))
        out.normal.push(...n)
        out.kit.push(...mesh.kit.subarray(i * 4, i * 4 + 4))
      }
      out.index[t + k] = seen.get(key)
    }
  }
  return {
    position: Float32Array.from(out.position),
    normal: Float32Array.from(out.normal),
    kit: Uint8Array.from(out.kit),
    index: Uint32Array.from(out.index),
  }
}

/** A collapse can join corners of two coats. A triangle has to keep one coat
 * and one part, or its finish would slide from the one to the other. */
function unmixed(mesh) {
  const { kit, index } = mesh,
    kind = (i) => kit[i * 4] | (kit[i * 4 + 2] << 8) | (kit[i * 4 + 3] << 16)
  const twins = new Map(),
    extra = []
  const n = mesh.position.length / 3
  const out = index.slice()
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [kind(index[t]), kind(index[t + 1]), kind(index[t + 2])]
    if (a === b && b === c) continue
    const want = b === c ? b : a
    for (let k = 0; k < 3; k++) {
      const i = index[t + k]
      if (kind(i) === want) continue
      const key = i + '|' + want
      if (!twins.has(key)) {
        twins.set(key, n + extra.length)
        extra.push([i, want])
      }
      out[t + k] = twins.get(key)
    }
  }
  if (!extra.length) return mesh
  const grow = (from, size) => {
    const to = new from.constructor(from.length + extra.length * size)
    to.set(from)
    extra.forEach(([i], j) => to.set(from.subarray(i * size, (i + 1) * size), from.length + j * size))
    return to
  }
  const next = {
    ...mesh,
    position: grow(mesh.position, 3),
    normal: grow(mesh.normal, 3),
    kit: grow(kit, 4),
    index: out,
  }
  extra.forEach(([, want], j) => {
    const at = (n + j) * 4
    next.kit[at] = want & 255
    next.kit[at + 2] = (want >> 8) & 255
    next.kit[at + 3] = want >> 16
  })
  return next
}
