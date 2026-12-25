import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Character } from '../../src/core/human'
import type { MeshData } from '../../src/core/mesh'
import type { Cut } from './cast'
import { face } from './atlas'

/** MakeHuman fits its clothes to the skin, so they arrive as tight as a
 * diver's. Cut them loose, hang them on the body for a second of cloth
 * simulation in Blender, and keep the folds. Set BLENDER to a Python that can
 * `import bpy`. Straps, badges and pockets follow the cloth under them. */

type Follow = (x: number, y: number, z: number) => [number, number, number]
const garment = /Outfit|shirt|blouse|jacket|coat|trousers|pants|jeans|Techwear|Scrub/i
const trim = /panels|piping|vest|belt|shafts/i
const smooth = (x: number, a: number, b: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Split every triangle of the chosen groups in four. Shared edges share
 * the new vertex, so the skinning and the seams stay closed. */
function refine(m: MeshData, groups: Set<number>, longest: number) {
  const { positions: p, normals: n, uvs, joints, weights } = m
  const pos = Array.from(p),
    nor = Array.from(n),
    uv = Array.from(uvs),
    jo = Array.from(joints!),
    we = Array.from(weights!)
  const deltas = m.morphs?.deltas.map((d) => Array.from(d))
  const made = new Map<string, number>()
  const mid = (a: number, b: number) => {
    const key = a < b ? a + ' ' + b : b + ' ' + a
    const old = made.get(key)
    if (old !== undefined) return old
    const i = pos.length / 3
    for (let k = 0; k < 3; k++) {
      pos.push((pos[a * 3 + k] + pos[b * 3 + k]) / 2)
      nor.push((nor[a * 3 + k] + nor[b * 3 + k]) / 2)
      deltas?.forEach((d) => d.push((d[a * 3 + k] + d[b * 3 + k]) / 2))
    }
    for (let k = 0; k < 2; k++) uv.push((uv[a * 2 + k] + uv[b * 2 + k]) / 2)
    const mix = new Map<number, number>()
    for (const v of [a, b])
      for (let k = 0; k < 4; k++) mix.set(jo[v * 4 + k], (mix.get(jo[v * 4 + k]) ?? 0) + we[v * 4 + k] / 2)
    const top = [...mix].sort((x, y) => y[1] - x[1]).slice(0, 4)
    const sum = top.reduce((s, x) => s + x[1], 0)
    for (let k = 0; k < 4; k++) {
      jo.push(top[k]?.[0] ?? 0)
      we.push((top[k]?.[1] ?? 0) / sum)
    }
    made.set(key, i)
    return i
  }
  const length = (a: number, b: number) =>
    Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2])
  m.groups.forEach((g, k) => {
    if (!groups.has(k)) return
    let mean = 0
    for (let i = 0; i < g.indices.length; i += 3) mean += length(g.indices[i], g.indices[i + 1])
    if (mean / (g.indices.length / 3) < longest) return
    const out: number[] = []
    for (let i = 0; i < g.indices.length; i += 3) {
      const [a, b, c] = g.indices.subarray(i, i + 3)
      const x = mid(a, b),
        y = mid(b, c),
        z = mid(c, a)
      out.push(a, x, z, x, b, y, z, y, c, x, y, z)
    }
    g.indices = Uint32Array.from(out)
  })
  m.positions = Float32Array.from(pos)
  m.normals = Float32Array.from(nor)
  m.uvs = Float32Array.from(uv)
  m.joints = Uint16Array.from(jo)
  m.weights = Float32Array.from(we)
  if (m.morphs) m.morphs.deltas = deltas!.map((d) => Float32Array.from(d))
}

/** Widen the pattern: a shirt falls straight from the chest instead of
 * following the waist, trousers fall straight from the thigh. */
function recut(c: Character, verts: number[], cut: Cut, upper: boolean) {
  const m = c.mesh,
    p = m.positions
  const bones = c.rig!.bones
  const strongest = (i: number) => {
    let best = 0
    for (let k = 1; k < 4; k++) if (m.weights![i * 4 + k] > m.weights![i * 4 + best]) best = k
    return bones[m.joints![i * 4 + best]].name
  }
  const head = (name: string) => bones.find((b) => b.name === name)!.head
  const names = new Map(verts.map((i) => [i, strongest(i)]))
  if (upper) {
    const torso = verts.filter((i) => /Hips|Spine|UpLeg/.test(names.get(i)!))
    const chest = head('Spine2')[1] + 0.06
    const bin = (y: number) => Math.round((chest - y) / 0.02)
    const rows: { w: number; front: number; back: number }[] = []
    for (const i of torso) {
      const k = bin(p[i * 3 + 1])
      if (k < 0) continue
      const row = (rows[k] ??= { w: 0, front: -1, back: 1 })
      row.w = Math.max(row.w, Math.abs(p[i * 3]))
      row.front = Math.max(row.front, p[i * 3 + 2])
      row.back = Math.min(row.back, p[i * 3 + 2])
    }
    const at = (k: number) => rows[k] ?? rows[k - 1] ?? rows[k + 1] ?? rows[0]
    const top = at(0)
    const depth = (r: typeof top) => (r.front - r.back) / 2
    for (const i of torso) {
      const y = p[i * 3 + 1],
        k = bin(y)
      if (k < 0) continue
      const near = [k - 2, k - 1, k, k + 1, k + 2].filter((n) => n >= 0 && n < rows.length).map(at)
      const w = near.reduce((s, r) => s + r.w, 0) / near.length,
        d = near.reduce((s, r) => s + depth(r), 0) / near.length
      const z = near.reduce((s, r) => s + r.front + r.back, 0) / 2 / near.length
      const ease = smooth(chest - y, 0, 0.14)
      const sx = Math.max(1, (cut.box * top.w) / w),
        sz = Math.max(1, (cut.box * 0.97 * depth(top)) / d)
      p[i * 3] *= 1 + (sx - 1) * ease
      p[i * 3 + 2] = z + (p[i * 3 + 2] - z) * (1 + (sz - 1) * ease)
    }
  }
  if (!upper && verts.length) {
    // Trousers fall over the shoe, not into a boot.
    const low = verts.reduce((s, i) => Math.min(s, p[i * 3 + 1]), 9),
      floor = 0.035
    for (const i of verts) {
      const side = p[i * 3] > 0 ? 'Left' : 'Right'
      const knee = head(side + 'Leg'),
        ankle = head(side + 'Foot')
      const y = p[i * 3 + 1]
      if (y > knee[1] || low < floor) continue
      const to = floor + ((y - low) * (knee[1] - floor)) / (knee[1] - low)
      const slope = (to - y) / (ankle[1] - knee[1])
      p[i * 3 + 1] = to
      p[i * 3] += (ankle[0] - knee[0]) * slope
      p[i * 3 + 2] += (ankle[2] - knee[2]) * slope
    }
  }
  const limbs = upper
    ? [['Arm', 'ForeArm', 'Hand', cut.sleeve, cut.cuff] as const]
    : [['UpLeg', 'Leg', 'Foot', cut.leg, cut.hem] as const]
  for (const side of ['Left', 'Right'])
    for (const [a, b, e, wide, end] of limbs) {
      const joints = [head(side + a), head(side + b), head(side + e)]
      const on = verts.filter((i) => [side + a, side + b, side + e].includes(names.get(i)!))
      const along = (i: number) => {
        const q = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]
        let best = { t: 0, r: 9, c: joints[0] as readonly number[] }
        for (let s = 0; s < 2; s++) {
          const u = joints[s],
            v = joints[s + 1]
          const d = v.map((x, k) => x - u[k])
          const l = d.reduce((x, y) => x + y * y, 0)
          const raw = d.reduce((x, y, k) => x + y * (q[k] - u[k]), 0) / l
          const t = Math.max(0, s ? Math.min(1.2, raw) : Math.min(1, raw))
          const centre = u.map((x, k) => x + d[k] * t)
          const r = Math.hypot(...q.map((x, k) => x - centre[k]))
          if (r < best.r) best = { t: s + t, r, c: centre }
        }
        return best
      }
      const spots = on.map(along)
      const sums = Array.from({ length: 24 }, () => [0, 0])
      for (const { t, r } of spots) {
        const s = sums[Math.min(23, Math.floor(t * 10))]
        s[0] += r
        s[1]++
      }
      const mean = (t: number) => {
        const k = Math.min(23, Math.floor(t * 10))
        const near = [k - 1, k, k + 1].map((n) => sums[n]).filter((s) => s && s[1])
        return near.reduce((s, x) => s + x[0], 0) / near.reduce((s, x) => s + x[1], 0)
      }
      const girth = mean(0.45)
      on.forEach((i, n) => {
        const { t, c: centre } = spots[n]
        let want = girth * (t < 1 ? wide : wide + (end - wide) * (t - 1))
        if (!upper) want = Math.max(want, 0.074 * smooth(t, 1.4, 1.75))
        const s = 1 + (Math.max(1, want / mean(t)) - 1) * smooth(t, 0.15, 0.6)
        for (let k = 0; k < 3; k++) p[i * 3 + k] = centre[k] + (p[i * 3 + k] - centre[k]) * s
      })
    }
}

/** Take the slow drift out of a simulated sheet and leave its creases. */
function pressShape(out: Float32Array, ids: number[], tris: number[], from: Float32Array, keep: number) {
  const local = new Map(ids.map((i, k) => [i, k]))
  const near = ids.map(() => new Set<number>())
  for (let i = 0; i < tris.length; i += 3) {
    const [a, b, c] = tris.slice(i, i + 3).map((t) => local.get(t)!)
    near[a].add(b).add(c)
    near[b].add(a).add(c)
    near[c].add(a).add(b)
  }
  const moved = out.map((v, i) => v - from[ids[Math.floor(i / 3)] * 3 + (i % 3)])
  let drift = moved.slice()
  for (let pass = 0; pass < 24; pass++)
    drift = drift.map((v, i) => {
      const ring = near[Math.floor(i / 3)]
      let sum = v
      for (const j of ring) sum += drift[j * 3 + (i % 3)]
      return sum / (ring.size + 1)
    })
  ids.forEach((i, k) => {
    const d = [0, 1, 2].map((q) => moved[k * 3 + q] - keep * drift[k * 3 + q])
    // Sleeves crease freely. On the chest several layers lie a few
    // millimetres apart, and a deeper fold would push one through the next.
    const free = smooth(Math.abs(from[i * 3]), 0.18, 0.27)
    const most = Math.min(0.12 + 0.88 * free, (0.0025 + 0.0155 * free) / (Math.hypot(...d) || 1))
    for (let q = 0; q < 3; q++) out[k * 3 + q] = from[i * 3 + q] + d[q] * most
  })
}

/** A hem rests on the shoe. The game stands people on their lowest point,
 * so a trouser leg below the sole would lift the wearer off the ground. */
function offGround(m: MeshData, verts: number[]) {
  const soles = m.groups.filter((g) => /Shoes|Boots/.test(m.materials[g.material].name))
  const height = (ids: ArrayLike<number>) => Array.from(ids, (i) => m.positions[i * 3 + 1])
  const sole = Math.min(...soles.flatMap((g) => height(g.indices)))
  const low = Math.min(...height(verts)),
    rest = sole + 0.008,
    top = sole + 0.07
  if (!(low < rest)) return
  for (const i of new Set(verts)) {
    const y = m.positions[i * 3 + 1]
    if (y < top) m.positions[i * 3 + 1] = rest + ((y - low) * (top - rest)) / (top - low)
  }
}

/** The seam between the legs follows both thighs. A single vertex that stays
 * with the pelvis goes through the bench when the wearer sits down. */
function gusset(c: Character, verts: number[]) {
  const { positions, joints, weights } = c.mesh
  const [hip, ...thighs] = ['Hips', 'LeftUpLeg', 'RightUpLeg'].map((name) =>
    c.rig!.bones.findIndex((b) => b.name === name)
  )
  const middle = verts.filter((i) => Math.abs(positions[i * 3]) < 0.011 && joints![i * 4] === hip)
  const low = Math.min(...middle.map((i) => positions[i * 3 + 1]))
  for (const i of middle) {
    let pelvis = 0
    for (let k = i * 4; k < i * 4 + 4; k++) if (joints![k] === hip) pelvis += weights![k]
    if (positions[i * 3 + 1] > low + 0.018 || pelvis < 0.62) continue
    joints!.set([hip, ...thighs, 0], i * 4)
    weights!.set([0.5, 0.25, 0.25, 0], i * 4)
  }
  // Slack cloth behind the thighs is sat on. Press it in a little.
  for (const i of new Set(verts)) {
    const y = Math.abs(positions[i * 3 + 1] - low - 0.05)
    positions[i * 3 + 2] += 0.004 * (1 - smooth(y, 0.03, 0.07)) * smooth(-positions[i * 3 + 2], 0.12, 0.15)
  }
}

export async function drape(c: Character, body: MeshData, cut: Cut): Promise<Follow> {
  const m = c.mesh
  const cloth = new Set<number>()
  m.groups.forEach((g, i) => {
    const name = m.materials[g.material].name
    if (garment.test(name) && !trim.test(name) && g.indices.length > 900) cloth.add(i)
  })
  refine(m, cloth, 0.017)
  // Weld by position. Buttons, belts and pocket flaps are small islands.
  type Island = { group: number; verts: number[]; tris: number[]; lo: number; hi: number }
  const islands: Island[] = []
  for (const k of cloth) {
    const { indices } = m.groups[k]
    const ids = new Map<string, number>(),
      parent = new Map<number, number>()
    const weld = (i: number) => {
      const key = [0, 1, 2].map((d) => Math.round(m.positions[i * 3 + d] * 2e4)).join()
      if (!ids.has(key)) ids.set(key, i)
      return ids.get(key)!
    }
    const find = (i: number): number => {
      const up = parent.get(i) ?? i
      if (up === i) return i
      const root = find(up)
      parent.set(i, root)
      return root
    }
    const welded = Array.from(indices, weld)
    for (let i = 0; i < welded.length; i += 3) {
      parent.set(find(welded[i]), find(welded[i + 1]))
      parent.set(find(welded[i + 1]), find(welded[i + 2]))
    }
    const own = new Map<number, Island>()
    welded.forEach((i, n) => {
      const root = find(i)
      let island = own.get(root)
      if (!island) own.set(root, (island = { group: k, verts: [], tris: [], lo: 9, hi: -9 }))
      island.tris.push(i)
      island.verts.push(indices[n])
      island.lo = Math.min(island.lo, m.positions[i * 3 + 1])
      island.hi = Math.max(island.hi, m.positions[i * 3 + 1])
    })
    for (const island of own.values()) {
      island.verts = [...new Set(island.verts)]
      islands.push(island)
    }
  }
  const sheets = islands.filter((s) => s.tris.length > 2400 && s.hi - s.lo > 0.25)
  const waist = c.height * 0.56
  const upper = (s: Island) => s.hi > waist + 0.12
  // Trousers first, then shirts, then whatever is worn over them.
  sheets.sort((a, b) => Number(upper(a)) - Number(upper(b)) || a.group - b.group)
  const before = Float32Array.from(m.positions)
  for (const up of [false, true])
    recut(
      c,
      sheets.filter((s) => upper(s) === up).flatMap((s) => s.verts),
      cut,
      up
    )
  const dir = await mkdtemp(join(tmpdir(), 'drape-'))
  const jobs = await Promise.all(
    sheets.map(async (s, n) => {
      const ids = [...new Set(s.tris)]
      const local = new Map(ids.map((i, k) => [i, k]))
      await writeFile(
        join(dir, n + '.p'),
        Float32Array.from(ids.flatMap((i) => [...m.positions.subarray(i * 3, i * 3 + 3)]))
      )
      await writeFile(
        join(dir, n + '.i'),
        Uint32Array.from(s.tris, (i) => local.get(i)!)
      )
      return { ids, upper: upper(s) }
    })
  )
  // The nude body the clothes hang on, on the same pair of eyes.
  const eyes = (x: MeshData) => {
    const g = x.groups.find((q) => x.materials[q.material].name === 'Eyes')!
    return Math.max(...Array.from(g.indices, (i) => x.positions[i * 3 + 1]))
  }
  const lift = eyes(m) - eyes(body)
  const skin = body.groups.find((g) => body.materials[g.material].name === 'Skin')!
  await writeFile(
    join(dir, 'body.p'),
    body.positions.map((v, i) => (i % 3 === 1 ? v + lift : v))
  )
  await writeFile(join(dir, 'body.i'), skin.indices)
  await writeFile(join(dir, 'job.json'), JSON.stringify({ sheets: jobs.map((j) => ({ upper: j.upper })), cut }))
  const python = process.env.BLENDER
  if (!python) throw new Error('Set BLENDER to a Python with bpy')
  const run = spawnSync(python, [join(import.meta.dirname, 'drape.py'), dir], { encoding: 'utf8' })
  if (run.status !== 0) throw new Error(run.stderr + run.stdout)
  console.log(
    c.params.name,
    run.stdout
      .split('\n')
      .filter((l) => l.startsWith('sheet'))
      .join(' | ')
  )
  // Put the folds back on both sides of every UV seam.
  const place = new Map<string, number>()
  const spot = (a: ArrayLike<number>, i: number) => [0, 1, 2].map((d) => Math.round(a[i * 3 + d] * 2e4)).join()
  const cutPositions = Float32Array.from(m.positions)
  for (const [n, s] of sheets.entries()) {
    const file = await readFile(join(dir, n + '.o'))
    const out = new Float32Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))
    place.clear()
    jobs[n].ids.forEach((i, k) => place.set(spot(cutPositions, i), k))
    if (cut.keep && upper(s)) pressShape(out, jobs[n].ids, s.tris, cutPositions, cut.keep)
    for (const i of s.verts) {
      const k = place.get(spot(cutPositions, i))
      if (k === undefined) continue
      for (let d = 0; d < 3; d++) m.positions[i * 3 + d] = out[k * 3 + d]
    }
  }
  await rm(dir, { recursive: true })
  const legs = sheets.filter((s) => !upper(s)).flatMap((s) => s.verts)
  offGround(m, legs)
  gusset(c, legs)
  const moved = [...new Set(sheets.flatMap((s) => s.verts))]
  const follow = follower(before, m.positions, moved)
  const free = new Set(moved)
  m.groups.forEach((g) => {
    const name = m.materials[g.material].name
    if (
      /Skin|Mouth|Eyes|Hair|Beard|Buzz|Eyebrows|Shoes|Teeth|Tongue|Gloves|Cap|hat|glasses|Aviators|Watch|watch|Gold/.test(
        name
      )
    )
      return
    for (const i of new Set(g.indices)) {
      if (free.has(i)) continue
      free.add(i)
      const p = m.positions
      const d = follow(before[i * 3], before[i * 3 + 1], before[i * 3 + 2])
      for (let k = 0; k < 3; k++) p[i * 3 + k] += d[k]
    }
  })
  relight(m, [...cloth])
  return follow
}

/** Give every open edge of the cloth a rounded lip and a facing, so sleeves,
 * hems and collars have a thickness. Returns the new vertices. */
export function hems(m: MeshData) {
  const grow = grower(m)
  const lips: number[] = []
  for (const g of m.groups) {
    const name = m.materials[g.material].name
    if (!garment.test(name) || trim.test(name) || g.indices.length < 900) continue
    const { indices } = g
    const key = (i: number) => [0, 1, 2].map((d) => Math.round(m.positions[i * 3 + d] * 2e4)).join()
    const seen = new Map<string, { a: number; b: number; c: number; n: number }>()
    for (let i = 0; i < indices.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const a = indices[i + k],
          b = indices[i + ((k + 1) % 3)],
          c = indices[i + ((k + 2) % 3)]
        const id = [key(a), key(b)].sort().join('|')
        const old = seen.get(id)
        if (old) old.n++
        else seen.set(id, { a, b, c, n: 1 })
      }
    const open = [...seen.values()].filter((e) => e.n === 1)
    // Into the garment, away from the edge.
    const inward = new Map<string, number[]>()
    for (const { a, b, c } of open)
      for (const i of [a, b]) {
        const d = [0, 1, 2].map(
          (k) => m.positions[c * 3 + k] - (m.positions[a * 3 + k] + m.positions[b * 3 + k]) / 2
        )
        const l = Math.hypot(...d) || 1
        const s = inward.get(key(i)) ?? [0, 0, 0]
        inward.set(
          key(i),
          s.map((x, k) => x + d[k] / l)
        )
      }
    const rows = new Map<number, number[]>()
    const row = (i: number) => {
      const old = rows.get(i)
      if (old) return old
      const s = inward.get(key(i))!,
        l = Math.hypot(...s) || 1
      const n = [0, 1, 2].map((k) => m.normals[i * 3 + k])
      const made = [
        [0.0012, -0.0015, -1],
        [0.005, -0.0045, -1],
        [0.022, -0.0035, -1],
      ].map(([along, out, flip]) =>
        grow.copy(
          i,
          [0, 1, 2].map((k) => m.positions[i * 3 + k] + (s[k] / l) * along + n[k] * out),
          along < 0.002 ? s.map((x) => -x / l) : n.map((x) => x * flip)
        )
      )
      lips.push(i, made[0], made[1])
      rows.set(i, made)
      return made
    }
    const extra: number[] = []
    for (const { a, b } of open) {
      const u = [a, ...row(a)],
        v = [b, ...row(b)]
      for (let k = 0; k < 3; k++) extra.push(v[k], u[k], u[k + 1], v[k], u[k + 1], v[k + 1])
    }
    g.indices = Uint32Array.from([...indices, ...extra])
  }
  grow.done()
  return lips
}

/** Append copies of vertices with every attribute they carry. */
function grower(m: MeshData) {
  const pos = Array.from(m.positions),
    nor = Array.from(m.normals),
    uv = Array.from(m.uvs),
    jo = Array.from(m.joints!),
    we = Array.from(m.weights!)
  const deltas = m.morphs?.deltas.map((d) => Array.from(d))
  return {
    copy(i: number, at?: number[], normal?: number[]) {
      for (let k = 0; k < 3; k++) {
        pos.push(at ? at[k] : pos[i * 3 + k])
        nor.push(normal ? normal[k] : nor[i * 3 + k])
        deltas?.forEach((d) => d.push(d[i * 3 + k]))
      }
      uv.push(uv[i * 2], uv[i * 2 + 1])
      for (let k = 0; k < 4; k++) {
        jo.push(jo[i * 4 + k])
        we.push(we[i * 4 + k])
      }
      return pos.length / 3 - 1
    },
    done() {
      m.positions = Float32Array.from(pos)
      m.normals = Float32Array.from(nor)
      m.uvs = Float32Array.from(uv)
      m.joints = Uint16Array.from(jo)
      m.weights = Float32Array.from(we)
      if (m.morphs) m.morphs.deltas = deltas!.map((d) => Float32Array.from(d))
    },
  }
}

/** Move the triangles of the face to a material of their own. */
export function portrait(m: MeshData) {
  const k = m.groups.findIndex((g) => m.materials[g.material].name === 'Skin')
  const g = m.groups[k],
    grow = grower(m)
  const inside = (i: number) => {
    const u = (m.uvs[i * 2] - face.u) / face.w,
      v = (m.uvs[i * 2 + 1] - face.v) / face.h
    return u > 0.01 && u < 0.995 && v > 0.01 && v < 0.99
  }
  const rest: number[] = [],
    front: number[] = []
  const twins = new Map<number, number>()
  const twin = (i: number) => {
    if (!twins.has(i)) twins.set(i, grow.copy(i))
    return twins.get(i)!
  }
  for (let i = 0; i < g.indices.length; i += 3) {
    const t = Array.from(g.indices.subarray(i, i + 3))
    if (t.every(inside)) front.push(...t.map(twin))
    else rest.push(...t)
  }
  grow.done()
  const material = m.materials.length
  m.materials.push({ ...m.materials[g.material], map: m.materials[g.material].map + '#face' })
  g.indices = Uint32Array.from(rest)
  m.groups.push({ ...g, material, indices: Uint32Array.from(front) })
}

/** Displacement of the nearest cloth, fading out 5 cm away from it. */
function follower(from: Float32Array, to: Float32Array, verts: number[]): Follow {
  const cell = 0.03
  const grid = new Map<string, number[]>()
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`
  for (const i of verts) {
    const k = key(...([0, 1, 2].map((d) => Math.floor(from[i * 3 + d] / cell)) as [number, number, number]))
    const list = grid.get(k)
    if (list) list.push(i)
    else grid.set(k, [i])
  }
  return (x, y, z) => {
    const [a, b, c] = [x, y, z].map((v) => Math.floor(v / cell))
    const sum = [0, 0, 0]
    let weight = 0,
      nearest = 1
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++)
        for (let k = c - 1; k <= c + 1; k++)
          for (const v of grid.get(key(i, j, k)) ?? []) {
            const d = Math.hypot(from[v * 3] - x, from[v * 3 + 1] - y, from[v * 3 + 2] - z)
            nearest = Math.min(nearest, d)
            const w = 1 / (d ** 4 + 1e-9)
            for (let q = 0; q < 3; q++) sum[q] += w * (to[v * 3 + q] - from[v * 3 + q])
            weight += w
          }
    const fade = weight ? (1 - smooth(nearest, 0.02, 0.05)) / weight : 0
    return [sum[0] * fade, sum[1] * fade, sum[2] * fade]
  }
}

/** Smooth normals across the UV seams of the draped cloth. */
function relight(m: MeshData, groups: number[]) {
  const p = m.positions,
    sums = new Map<string, [number, number, number]>()
  const key = (i: number) => [0, 1, 2].map((d) => Math.round(p[i * 3 + d] * 2e4)).join()
  const verts = new Set<number>()
  for (const g of groups) {
    const { indices } = m.groups[g]
    for (let i = 0; i < indices.length; i += 3) {
      const t = [indices[i], indices[i + 1], indices[i + 2]]
      const e = (a: number, b: number) => [0, 1, 2].map((d) => p[b * 3 + d] - p[a * 3 + d])
      const u = e(t[0], t[1]),
        v = e(t[0], t[2])
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      for (const i of t) {
        verts.add(i)
        const k = key(i)
        const s = sums.get(k) ?? [0, 0, 0]
        for (let d = 0; d < 3; d++) s[d] += n[d]
        sums.set(k, s)
      }
    }
  }
  for (const i of verts) {
    const s = sums.get(key(i))!
    const l = Math.hypot(...s) || 1
    for (let d = 0; d < 3; d++) m.normals[i * 3 + d] = s[d] / l
  }
}
