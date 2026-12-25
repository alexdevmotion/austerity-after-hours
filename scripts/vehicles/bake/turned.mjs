// Wheels for the street and far levels. Collapsing edges makes a wheel lumpy
// long before it saves enough, so measure the detailed one from outside and
// turn a new one on the lathe. Holes and spokes stay as shading.
import { faced } from './mesh.mjs'

const tau = 2 * Math.PI
const rings = 56,
  rays = 144

/** Depth, coat and light of the outer face over radius and angle. */
function survey({ position: p, kit, index }, radius) {
  const depth = new Float32Array(rings * rays).fill(-Infinity),
    coat = new Uint8Array(rings * rays),
    light = new Uint8Array(rings * rays)
  const y = new Float32Array(rings * rays),
    z = new Float32Array(rings * rays)
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < rays; j++) {
      const r = ((i + 0.5) / rings) * radius,
        a = (j / rays) * tau
      y[i * rays + j] = r * Math.cos(a)
      z[i * rays + j] = r * Math.sin(a)
    }
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]]
    const ay = p[a * 3 + 1],
      az = p[a * 3 + 2],
      by = p[b * 3 + 1] - ay,
      bz = p[b * 3 + 2] - az,
      cy = p[c * 3 + 1] - ay,
      cz = p[c * 3 + 2] - az
    const area = by * cz - bz * cy
    if (Math.abs(area) < 1e-10) continue
    for (let s = 0; s < depth.length; s++) {
      const u = ((y[s] - ay) * cz - (z[s] - az) * cy) / area
      if (u < 0 || u > 1) continue
      const v = (by * (z[s] - az) - bz * (y[s] - ay)) / area
      if (v < 0 || u + v > 1) continue
      const x = p[a * 3] * (1 - u - v) + p[b * 3] * u + p[c * 3] * v
      if (x <= depth[s]) continue
      depth[s] = x
      coat[s] = kit[a * 4]
      light[s] = kit[a * 4 + 1] * (1 - u - v) + kit[b * 4 + 1] * u + kit[c * 4 + 1] * v
    }
  }
  return { depth, coat, light }
}

/** Leave out the point that matters least until `most` are left. */
function thin(points, most, least) {
  points = points.slice()
  while (points.length > 2) {
    let at = 0,
      loss = Infinity
    for (let i = 1; i < points.length - 1; i++) {
      const [a, b, c] = [points[i - 1], points[i], points[i + 1]]
      const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
      const off = area / (Math.hypot(c[0] - a[0], c[1] - a[1]) || 1e-6)
      if (off < loss) [at, loss] = [i, off]
    }
    if (points.length <= most && loss > least) break
    points.splice(at, 1)
  }
  return points
}

/** `mesh` is one wheel whose outer face looks along +X. */
export function turned(mesh, { triangles, segments = 0, coats = 5 }) {
  const { position: p } = mesh
  let radius = 0,
    low = Infinity,
    high = -Infinity
  for (let i = 0; i < p.length; i += 3) radius = Math.max(radius, Math.hypot(p[i + 1], p[i + 2]))
  for (let i = 0; i < p.length; i += 3)
    if (Math.hypot(p[i + 1], p[i + 2]) > radius * 0.85) {
      low = Math.min(low, p[i])
      high = Math.max(high, p[i])
    }
  const face = survey(mesh, radius)

  // The profile of the face, from the tread to the centre.
  const open = new Float32Array(rings * rays)
  let line = []
  for (let i = rings - 1; i >= 0; i--) {
    const row = Array.from({ length: rays }, (_, j) => i * rays + j),
      hit = row.filter((s) => face.depth[s] > -Infinity)
    if (hit.length < rays * 0.2) continue
    const x = hit.map((s) => face.depth[s]).sort((a, b) => a - b)[Math.floor(hit.length * 0.7)]
    const votes = new Map()
    for (const s of row) {
      open[s] = face.depth[s] > x - 0.014 ? 1 : 0
      if (open[s]) votes.set(face.coat[s], (votes.get(face.coat[s]) ?? 0) + 1)
    }
    const [coat] = [...votes].sort((a, b) => b[1] - a[1])[0]
    line.push({ i, r: ((i + 0.5) / rings) * radius, x, coat })
  }
  const runs = []
  for (const q of line) {
    if (runs.at(-1)?.coat !== q.coat) runs.push({ coat: q.coat, list: [] })
    runs.at(-1).list.push(q)
  }
  while (runs.length > 1 && (runs.length > coats || runs.some((r) => r.list.length < 2))) {
    const at = runs.indexOf(runs.reduce((a, b) => (b.list.length < a.list.length ? b : a)))
    const into = !at
      ? 1
      : at === runs.length - 1
        ? at - 1
        : runs[at - 1].list.length > runs[at + 1].list.length
          ? at - 1
          : at + 1
    const [first, second] = [Math.min(at, into), Math.max(at, into)]
    runs[into].list = [...runs[first].list, ...runs[second].list]
    runs.splice(at, 1)
    for (let i = runs.length - 1; i > 0; i--)
      if (runs[i].coat === runs[i - 1].coat) {
        runs[i - 1].list.push(...runs[i].list)
        runs.splice(i, 1)
      }
  }

  // A spoke or a hole gets at least two segments, and a vertex in its middle.
  let phase = 0
  if (!segments) {
    segments = 18
    let best = 0
    for (let k = 3; k <= 12; k++) {
      let re = 0,
        im = 0
      for (let i = Math.floor(rings * 0.2); i < rings * 0.66; i++)
        for (let j = 0; j < rays; j++) {
          const a = (j / rays) * tau * k
          re += open[i * rays + j] * Math.cos(a)
          im += open[i * rays + j] * Math.sin(a)
        }
      const power = Math.hypot(re, im)
      if (power <= Math.max(best * 1.15, rays * 0.8)) continue
      best = power
      segments = [18, 16, 20, 18, 14, 16, 18, 20, 22, 24][k - 3]
      phase = Math.atan2(im, re) / k
    }
  }

  const rubber = runs[0].coat,
    width = high - low,
    edge = Math.min(0.3 * width, Math.max(0.08 * width, high - line[0].x))
  const back = [
    [radius * 0.68, low + 0.1 * width],
    [radius * 0.93, low],
    [radius, low + edge],
  ]
  // Twin tyres have a gap between them.
  if (width > 0.75 * radius) {
    const mid = (low + high) / 2
    back.push([radius, mid - 0.06 * width], [radius * 0.8, mid], [radius, mid + 0.06 * width])
  }
  const crown = [radius, high - edge]
  if (triangles < 100) back.splice(0, back.length, [radius * 0.9, low])
  const bands = Math.floor(triangles / (2 * segments) + 0.5) - back.length
  let last = crown
  const shapes = runs.map(({ list, coat }, i) => {
    const points = [last, ...list.map(({ r, x }) => [r, x])]
    if (i === runs.length - 1) points.push([0, list.at(-1).x])
    last = points.at(-1)
    return { coat, points }
  })
  // Share the bands out: one for each coat, and the rest where the shape bends most.
  const share = shapes.map(() => 1)
  for (let n = shapes.length; n < bands; n++) {
    const gain = shapes.map(({ points }, i) => {
      const bend = (m) => {
        const kept = thin(points, m + 1, 0)
        let worst = 0
        for (const [r, x] of points) {
          const k = kept.findIndex((q, j) => j && q[0] <= r)
          const [a, b] = [kept[Math.max(0, k - 1)], kept[Math.max(1, k)]]
          const u = a[0] === b[0] ? 0 : (a[0] - r) / (a[0] - b[0])
          worst += Math.abs(a[1] + (b[1] - a[1]) * u - x)
        }
        return worst
      }
      return bend(share[i]) - bend(share[i] + 1)
    })
    const at = gain.indexOf(Math.max(...gain))
    if (gain[at] < 0.004) break
    share[at]++
  }
  const strips = shapes.map(({ coat, points }, i) => ({ coat, points: thin(points, share[i] + 1, 0) }))
  strips.unshift({ coat: rubber, points: [...back, crown] })

  const out = { position: [], normal: [], kit: [], index: [] }
  const glow = (r, a) => {
    const i = Math.min(rings - 1, Math.floor((r / radius) * rings)),
      j = Math.round((a / tau) * rays),
      half = Math.floor(rays / segments / 2)
    let sum = 0,
      n = 0
    for (let k = Math.max(0, i - 1); k <= Math.min(rings - 1, i + 1); k++)
      for (let m = -half; m <= half; m++) {
        const s = k * rays + ((((j + m) % rays) + rays) % rays)
        sum += face.light[s] * (open[s] ? 1 : 0.16)
        n++
      }
    return sum / n
  }
  for (const [n, { coat, points }] of strips.entries()) {
    const lean = points.slice(1).map(([r, x], i) => {
      const dr = r - points[i][0],
        dx = x - points[i][1],
        d = Math.hypot(dr, dx) || 1
      return [dx / d, -dr / d]
    })
    for (let i = 0; i < lean.length; i++) {
      const start = out.position.length / 3
      for (const end of [0, 1]) {
        const [r, x] = points[i + end],
          near = lean[i + (end ? 1 : -1)]
        let [nr, nx] = lean[i]
        if (near && near[0] * nr + near[1] * nx > 0.7) [nr, nx] = [nr + near[0], nx + near[1]]
        const d = Math.hypot(nr, nx)
        for (let j = 0; j < segments; j++) {
          const a = phase + (j / segments) * tau
          out.position.push(x, r * Math.cos(a), r * Math.sin(a))
          out.normal.push(nx / d, (nr / d) * Math.cos(a), (nr / d) * Math.sin(a))
          out.kit.push(coat, Math.round(n ? glow(r, a) : i || end ? 200 : 90), 0, 0)
        }
      }
      for (let j = 0; j < segments; j++) {
        const k = (j + 1) % segments,
          [a, b, c, d] = [start + j, start + k, start + segments + j, start + segments + k]
        if (points[i][0] > 1e-6) out.index.push(a, b, c)
        if (points[i + 1][0] > 1e-6) out.index.push(b, d, c)
      }
    }
  }
  return faced({
    position: Float32Array.from(out.position),
    normal: Float32Array.from(out.normal),
    kit: Uint8Array.from(out.kit),
    index: Uint32Array.from(out.index),
  })
}
