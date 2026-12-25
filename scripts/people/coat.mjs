/** Hang Ilie's overcoat on him and keep the folds.
 *
 *   BLENDER=/path/to/python node scripts/people/coat.mjs coat.json src/models/people/surface/palton.bin
 *
 * coat.json is `JSON.stringify(studio.coat())` from scripts/people/studio.html,
 * taken with an empty palton.bin so the pattern is still flat. Name the folder
 * of an earlier run as a third argument to use its simulation again. */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const { shell, body, loose } = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const count = shell.p.length / 3
const earlier = process.argv[4]
const dir = earlier ?? mkdtempSync(join(tmpdir(), 'coat-'))
const at = (i) => shell.p.slice(i * 3, i * 3 + 3)
const smooth = (x, a, b) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** The two halves meet down the back and the front, the sleeves hang alone. */
const sheets = [loose.slice(0, 2), [loose[2]], [loose[3]]].map((ranges, n) => {
  const inside = (i) => ranges.some(([a, b]) => i >= a && i < b)
  const ids = new Map(),
    points = [],
    members = []
  const weld = (i) => {
    const key = at(i)
      .map((v) => Math.round(v * 5e3))
      .join()
    if (!ids.has(key)) {
      ids.set(key, members.length)
      members.push([])
      points.push(...at(i))
    }
    const k = ids.get(key)
    if (!members[k].includes(i)) members[k].push(i)
    return k
  }
  const tris = []
  for (let i = 0; i < shell.i.length; i += 3) {
    const t = shell.i.slice(i, i + 3)
    if (!t.every(inside)) continue
    const w = t.map(weld)
    if (new Set(w).size === 3) tris.push(...w)
  }
  // Yoke, collar and the buttoned front stay put. The sleeve hangs from the
  // seam at the shoulder and is held a little by the strap at the wrist.
  const side = Math.sign(points[0])
  let far = 0
  for (let i = 0; i < points.length; i += 3) far = Math.max(far, points[i] * side)
  const hold = members.map((_, k) => {
    const [x, y, z] = points.slice(k * 3, k * 3 + 3)
    if (n === 0) {
      const button =
        z > 0 && Math.abs(x) < 0.09
          ? Math.max(...[0.136, 0.278, 0.42].map((h) => 1 - smooth(Math.abs(y - h), 0.01, 0.03)))
          : 0
      const belt = z < 0 && Math.abs(x) < 0.17 ? 0.6 * (1 - smooth(Math.abs(y - 0.224), 0.01, 0.03)) : 0
      return Math.max(smooth(y, 0.56, 0.62), 0.7 * button, belt)
    }
    return Math.max(1 - smooth(x * side, 0.2, 0.26), 0.8 * smooth(x * side, far - 0.05, far - 0.02))
  })
  writeFileSync(join(dir, n + '.p'), Float32Array.from(points))
  writeFileSync(join(dir, n + '.i'), Uint32Array.from(tris))
  writeFileSync(join(dir, n + '.h'), Float32Array.from(hold))
  return { members, points, tris }
})
writeFileSync(join(dir, 'body.p'), Float32Array.from(body.p))
writeFileSync(join(dir, 'body.i'), Uint32Array.from(body.i))
writeFileSync(
  join(dir, 'job.json'),
  JSON.stringify({ sheets: sheets.map(() => ({ upper: true })), cut: { ease: 0.05, slack: 0, stiff: 2.4 } })
)
if (!earlier) {
  const script = join(dirname(fileURLToPath(import.meta.url)), 'drape.py')
  const run = spawnSync(process.env.BLENDER, [script, dir], { encoding: 'utf8' })
  if (run.status !== 0) throw new Error(run.stderr + run.stdout)
  const report = run.stdout.split('\n').filter((l) => l.startsWith('sheet'))
  console.log([dir, ...report].join('\n'))
}

const out = new Int16Array(count * 4)
const known = []
for (const [n, s] of sheets.entries()) {
  const raw = readFileSync(join(dir, n + '.o'))
  const to = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
  const near = s.members.map(() => new Set())
  const normal = new Float32Array(to.length)
  for (let i = 0; i < s.tris.length; i += 3) {
    const [a, b, c] = s.tris.slice(i, i + 3)
    near[a].add(b).add(c)
    near[b].add(a).add(c)
    near[c].add(a).add(b)
    const e = (p, q) => [0, 1, 2].map((k) => to[q * 3 + k] - to[p * 3 + k])
    const u = e(a, b),
      v = e(a, c)
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    for (const q of [a, b, c]) for (let k = 0; k < 3; k++) normal[q * 3 + k] += f[k]
  }
  // Two rings of neighbours tell a valley from a ridge.
  const cave = s.members.map((_, i) => {
    const ring = new Set([...near[i]].flatMap((j) => [...near[j]]))
    const l = Math.hypot(...normal.slice(i * 3, i * 3 + 3)) || 1
    let sum = 0
    for (const j of ring)
      for (let k = 0; k < 3; k++) sum += ((to[j * 3 + k] - to[i * 3 + k]) * normal[i * 3 + k]) / l
    return sum / ring.size
  })
  // Heavy wool keeps the shape it was pressed with, and a stride needs the
  // room in the skirt. Keep the creases but not the fall towards the body.
  const moved = to.map((v, i) => v - s.points[i])
  let drift = moved.slice()
  for (let pass = 0; pass < 16; pass++)
    drift = drift.map((v, i) => {
      const ring = near[Math.floor(i / 3)]
      let sum = v
      for (const j of ring) sum += drift[j * 3 + (i % 3)]
      return sum / (ring.size + 1)
    })
  s.members.forEach((list, k) => {
    const crease = [0, 1, 2].map((q) => 0.75 * (moved[k * 3 + q] - drift[k * 3 + q]))
    const most = Math.min(1, 0.011 / (Math.hypot(...crease) || 1))
    const d = crease.map((v) => v * most)
    const light = Math.min(1.14, Math.max(0.5, 1 - 70 * cave[k]))
    for (const i of list) out.set([...d.map((v) => Math.round(v * 1e5)), Math.round(light * 1e4)], i * 4)
    known.push([...s.points.slice(k * 3, k * 3 + 3), ...d])
  })
}
// Buttons, pockets, lapels and belt ride on the cloth beneath them. The cap,
// the cuffs and the scarf are not sewn to it.
const sewn = new Uint8Array(count)
for (const [a, b] of loose) sewn.fill(1, a, b)
for (let i = 0; i < count; i++) {
  if (sewn[i]) continue
  const p = at(i)
  let sum = [0, 0, 0],
    weight = 0,
    nearest = 1
  for (const k of known) {
    const d = Math.hypot(k[0] - p[0], k[1] - p[1], k[2] - p[2])
    if (d > 0.05) continue
    nearest = Math.min(nearest, d)
    const w = 1 / (d ** 4 + 1e-9)
    weight += w
    for (let q = 0; q < 3; q++) sum[q] += w * k[3 + q]
  }
  const fade = weight ? (1 - smooth(nearest, 0.025, 0.045)) / weight : 0
  out.set([...sum.map((v) => Math.round(v * fade * 1e5)), 1e4], i * 4)
}
writeFileSync(process.argv[3], out)
console.log(count, 'vertices', out.byteLength, 'bytes')
