// Ambient occlusion by ray casting against a small bounding volume tree.
const leaf = 4

function tree(position, index) {
  const count = index.length / 3
  const boxes = new Float32Array(count * 6),
    middle = new Float32Array(count * 3)
  for (let t = 0; t < count; t++)
    for (let k = 0; k < 3; k++) {
      const a = position[index[t * 3] * 3 + k],
        b = position[index[t * 3 + 1] * 3 + k],
        c = position[index[t * 3 + 2] * 3 + k]
      boxes[t * 6 + k] = Math.min(a, b, c)
      boxes[t * 6 + 3 + k] = Math.max(a, b, c)
      middle[t * 3 + k] = (a + b + c) / 3
    }
  const order = Uint32Array.from({ length: count }, (_, i) => i)
  const bounds = [],
    links = []
  function build(from, to) {
    const id = links.length / 2,
      box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity],
      mid = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
    for (let i = from; i < to; i++)
      for (let k = 0; k < 3; k++) {
        const t = order[i]
        box[k] = Math.min(box[k], boxes[t * 6 + k])
        box[k + 3] = Math.max(box[k + 3], boxes[t * 6 + 3 + k])
        mid[k] = Math.min(mid[k], middle[t * 3 + k])
        mid[k + 3] = Math.max(mid[k + 3], middle[t * 3 + k])
      }
    bounds.push(...box)
    links.push(from, to)
    if (to - from <= leaf) return id
    let axis = 0
    for (let k = 1; k < 3; k++) if (mid[k + 3] - mid[k] > mid[axis + 3] - mid[axis]) axis = k
    order.subarray(from, to).sort((a, b) => middle[a * 3 + axis] - middle[b * 3 + axis])
    const half = (from + to) >> 1
    build(from, half)
    const right = build(half, to)
    links[id * 2] = -right
    links[id * 2 + 1] = 0
    return id
  }
  build(0, count)
  // Corner and two edges of each triangle, in the order the leaves read them.
  const faces = new Float32Array(count * 9)
  for (let i = 0; i < count; i++)
    for (let k = 0; k < 3; k++) {
      const t = order[i] * 3,
        a = position[index[t] * 3 + k]
      faces[i * 9 + k] = a
      faces[i * 9 + 3 + k] = position[index[t + 1] * 3 + k] - a
      faces[i * 9 + 6 + k] = position[index[t + 2] * 3 + k] - a
    }
  return { bounds: Float32Array.from(bounds), links: Int32Array.from(links), faces }
}

const trees = new WeakMap()
function treeOf(solid) {
  if (!trees.has(solid)) trees.set(solid, tree(solid.position, solid.index))
  return trees.get(solid)
}

/** Share of the open sky at each vertex, 0 to 1. A surface further than
 * `range` metres away does not count and nearer ones count more. */
export function occlusion(solid, points, normals, { rays = 40, range = 0.9, ground = 0.55 } = {}) {
  const { bounds, links, faces } = treeOf(solid)
  const dirs = Array.from({ length: rays }, (_, i) => {
    const u = (i + 0.5) / rays,
      a = i * 2.399963229728653,
      r = Math.sqrt(u)
    return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]
  })
  const stack = new Int32Array(64),
    entry = new Float64Array(64),
    out = new Float32Array(points.length / 3)
  let ox = 0,
    oy = 0,
    oz = 0,
    ix = 0,
    iy = 0,
    iz = 0
  /** Distance at which the ray enters a box, or infinity. */
  function enter(n) {
    const b = n * 6
    const x0 = (bounds[b] - ox) * ix,
      x1 = (bounds[b + 3] - ox) * ix,
      y0 = (bounds[b + 1] - oy) * iy,
      y1 = (bounds[b + 4] - oy) * iy,
      z0 = (bounds[b + 2] - oz) * iz,
      z1 = (bounds[b + 5] - oz) * iz
    let near = x0 < x1 ? x0 : x1,
      far = x0 < x1 ? x1 : x0
    const ny = y0 < y1 ? y0 : y1,
      fy = y0 < y1 ? y1 : y0,
      nz = z0 < z1 ? z0 : z1,
      fz = z0 < z1 ? z1 : z0
    if (ny > near) near = ny
    if (nz > near) near = nz
    if (fy < far) far = fy
    if (fz < far) far = fz
    return far < 0 || near > far ? Infinity : near
  }
  function nearest(dx, dy, dz) {
    let best = range,
      top = 1
    ix = 1 / dx
    iy = 1 / dy
    iz = 1 / dz
    stack[0] = 0
    entry[0] = 0
    while (top) {
      const n = stack[--top]
      if (entry[top] > best) continue
      const from = links[n * 2],
        to = links[n * 2 + 1]
      if (!to) {
        // Look at the closer half first, so that the other is mostly skipped.
        const a = enter(n + 1),
          b = enter(-from)
        const first = a < b
        const far = first ? b : a,
          near = first ? a : b
        if (far < best) {
          stack[top] = first ? -from : n + 1
          entry[top++] = far
        }
        if (near < best) {
          stack[top] = first ? n + 1 : -from
          entry[top++] = near
        }
        continue
      }
      for (let i = from * 9; i < to * 9; i += 9) {
        const e1x = faces[i + 3],
          e1y = faces[i + 4],
          e1z = faces[i + 5],
          e2x = faces[i + 6],
          e2y = faces[i + 7],
          e2z = faces[i + 8]
        const hx = dy * e2z - dz * e2y,
          hy = dz * e2x - dx * e2z,
          hz = dx * e2y - dy * e2x
        const det = e1x * hx + e1y * hy + e1z * hz
        if (det < 1e-12 && det > -1e-12) continue
        const f = 1 / det,
          sx = ox - faces[i],
          sy = oy - faces[i + 1],
          sz = oz - faces[i + 2]
        const u = f * (sx * hx + sy * hy + sz * hz)
        if (u < 0 || u > 1) continue
        const gx = sy * e1z - sz * e1y,
          gy = sz * e1x - sx * e1z,
          gz = sx * e1y - sy * e1x
        const v = f * (dx * gx + dy * gy + dz * gz)
        if (v < 0 || u + v > 1) continue
        const d = f * (e2x * gx + e2y * gy + e2z * gz)
        if (d > 1e-4 && d < best) best = d
      }
    }
    return best
  }
  for (let i = 0; i < out.length; i++) {
    const nx = normals[i * 3],
      ny = normals[i * 3 + 1],
      nz = normals[i * 3 + 2]
    // Any frame around the normal, turned per vertex so that the pattern averages out.
    const s = nz < 0 ? -1 : 1,
      a = -1 / (s + nz),
      b = nx * ny * a
    const spin = (i * 0.7548776662466927) % 1,
      c = Math.cos(spin * Math.PI * 2),
      d = Math.sin(spin * Math.PI * 2)
    const t1 = [1 + s * nx * nx * a, s * b, -s * nx],
      t2 = [b, s + ny * ny * a, -ny]
    ox = points[i * 3] + nx * 0.0025
    oy = points[i * 3 + 1] + ny * 0.0025
    oz = points[i * 3 + 2] + nz * 0.0025
    let blocked = 0
    for (const [u, v, w] of dirs) {
      const p = u * c - v * d,
        q = u * d + v * c
      const dx = t1[0] * p + t2[0] * q + nx * w || 1e-9,
        dy = t1[1] * p + t2[1] * q + ny * w || 1e-9,
        dz = t1[2] * p + t2[2] * q + nz * w || 1e-9
      const hit = nearest(dx, dy, dz)
      let shade = 1 - hit / range
      if (ground && dy < 0 && -oy / dy < Math.min(hit, range)) shade = ground * (1 + oy / dy / range)
      blocked += Math.min(1, shade * 1.35)
    }
    out[i] = 1 - blocked / dirs.length
  }
  return out
}
