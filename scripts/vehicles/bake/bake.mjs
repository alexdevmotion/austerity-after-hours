// node --experimental-transform-types scripts/vehicles/bake/bake.mjs NAME... [--stale] [--masters DIR] [--out DIR]
// Turn body masters into the two GLBs and the card the game loads. See README.md.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join as path } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Color, Vector3 } from 'three'
import { masterMaterials } from '../../../src/models/vehicles/coats.ts'
import { parts } from '../../../src/models/vehicles/parts.ts'
import { readScene, writeCar } from './glb.mjs'
import { occlusion } from './occlusion.mjs'
import { Soup, compact, flags, join, outer, pick, reduce, relit, squeeze } from './mesh.mjs'
import { turned } from './turned.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const workshop = process.env.WORKSHOP ?? '.vehicles'
const args = process.argv.slice(2)
const option = (name, fallback) => {
  const i = args.indexOf('--' + name)
  return i < 0 ? fallback : args.splice(i, 2)[1]
}
const home = path(here, '../../../src/models/vehicles/bodies')
const masters = option('masters', workshop + '/masters'),
  out = option('out', home)
const lazy = args.includes('--stale')
if (lazy) args.splice(args.indexOf('--stale'), 1)
mkdirSync(out, { recursive: true })

const owner = {
  body: parts.body,
  bonnet: parts.bonnet,
  boot: parts.boot,
  bumper_f: parts.bumperFront,
  bumper_r: parts.bumperRear,
  bumper_r_l: parts.bumperRear,
  bumper_r_r: parts.bumperRear,
  door_l: parts.doorLeft,
  door_r: parts.doorRight,
  door_rl: parts.doorRearLeft,
  door_rr: parts.doorRearRight,
  glass_front: parts.windscreen,
  glass_rear: parts.rearWindow,
  glass_l: parts.glassLeft,
  glass_r: parts.glassRight,
  glass_side_l: parts.glassLeft,
  glass_side_r: parts.glassRight,
  lamp_fl: parts.headlampLeft,
  lamp_fr: parts.headlampRight,
  lamp_rl: parts.tailLeft,
  lamp_rr: parts.tailRight,
  mirror_l: parts.mirrorLeft,
  mirror_r: parts.mirrorRight,
  grille: parts.grille,
  bay: parts.bay,
  interior: parts.interior,
  under: parts.under,
  top_up: parts.top,
  top_down: parts.top,
  extras: parts.body,
}
// The cabin keeps the colours its maker chose. Everything outside is tuned with the shader.
const chosen = ['cloth', 'vinyl', 'dash', 'carpet', 'canvas', 'wood']
const coat = (name) => {
  const i = masterMaterials.indexOf(name)
  if (i < 0) throw Error('Unknown material ' + name)
  return i
}
const round = (x, n = 4) => +x.toFixed(n) || 0
const each = (mesh) => Array.from({ length: mesh.index.length / 3 }, (_, t) => t)
const centre = (mesh, t, k) =>
  (mesh.position[mesh.index[t * 3] * 3 + k] +
    mesh.position[mesh.index[t * 3 + 1] * 3 + k] +
    mesh.position[mesh.index[t * 3 + 2] * 3 + k]) /
  3

function extent(meshes) {
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity]
  for (const { position } of meshes)
    for (let i = 0; i < position.length; i++) {
      low[i % 3] = Math.min(low[i % 3], position[i])
      high[i % 3] = Math.max(high[i % 3], position[i])
    }
  return { low, high }
}

/** Loose pieces of a mesh, by shared positions. */
function pieces(mesh) {
  const n = mesh.position.length / 3,
    parent = Uint32Array.from({ length: n }, (_, i) => i)
  const find = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  const seen = new Map()
  for (let i = 0; i < n; i++) {
    const key = [0, 1, 2].map((k) => Math.round(mesh.position[i * 3 + k] * 2000)).join()
    if (seen.has(key)) parent[find(i)] = find(seen.get(key))
    else seen.set(key, i)
  }
  for (let t = 0; t < mesh.index.length; t += 3) {
    parent[find(mesh.index[t])] = find(mesh.index[t + 1])
    parent[find(mesh.index[t + 1])] = find(mesh.index[t + 2])
  }
  const groups = new Map()
  for (const t of each(mesh)) {
    const root = find(mesh.index[t * 3])
    if (!groups.has(root)) groups.set(root, [])
    groups.get(root).push(t)
  }
  return [...groups.values()]
}

/** Outline of a pane: the middle of its lower and upper edge and the half widths there. */
function pane(meshes) {
  const points = []
  for (const { position } of meshes)
    for (let i = 0; i < position.length; i += 3) points.push([position[i], position[i + 1], position[i + 2]])
  if (!points.length) return
  const ys = points.map((p) => p[1]),
    low = Math.min(...ys),
    high = Math.max(...ys)
  const middle = points.filter((p) => Math.abs(p[0]) < 0.2)
  const near = (y, set) => set.reduce((a, b) => (Math.abs(a[1] - y) < Math.abs(b[1] - y) ? a : b))
  const foot = middle.length ? middle.reduce((a, b) => (a[1] < b[1] ? a : b)) : near(low, points),
    head = middle.length ? middle.reduce((a, b) => (a[1] > b[1] ? a : b)) : near(high, points)
  const span = high - low
  const half = (a, b) =>
    Math.max(...points.filter((p) => p[1] >= low + a * span && p[1] <= low + b * span).map((p) => Math.abs(p[0])))
  const corner = points.reduce((a, b) => (Math.abs(b[0]) - b[1] * 0.4 > Math.abs(a[0]) - a[1] * 0.4 ? b : a))
  return {
    foot: [round(foot[1]), round(foot[2])],
    head: [round(head[1]), round(head[2])],
    low: round(half(0, 0.3)),
    high: round(half(0.82, 1)),
    corner: corner.map((x) => round(x)),
  }
}

/** The flat face of a door mirror that looks backwards. Some makers left it
 * in the chrome of its shell, so that a chrome face serves when no other does. */
function mirrorFace(meshes) {
  const glass = meshes.filter((m) => m.material !== 'chrome')
  return flatBack(glass, 0.7) ?? flatBack(meshes, 0.96)
}

function flatBack(meshes, least) {
  const faces = []
  for (const { position, index } of meshes)
    for (let t = 0; t < index.length; t += 3) {
      const p = [0, 1, 2].map((c) => [0, 1, 2].map((k) => position[index[t + c] * 3 + k]))
      const a = p[1].map((x, k) => x - p[0][k]),
        b = p[2].map((x, k) => x - p[0][k])
      const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
      const area = Math.hypot(...n)
      if (n[2] >= area * least) faces.push({ p, n, area, z: (p[0][2] + p[1][2] + p[2][2]) / 3 })
    }
  // The plane that holds most of the area, not a rim or a stalk beside it.
  const near = (z) => faces.filter((f) => Math.abs(f.z - z) < (least > 0.9 ? 0.005 : 0.05))
  const sum = (list) => list.reduce((s, f) => s + f.area, 0)
  const best = faces.reduce((top, f) => (sum(near(f.z)) > sum(top) ? near(f.z) : top), [])
  const area = sum(best)
  if (area < 0.004) return
  const { low, high } = extent([{ position: best.flatMap((f) => f.p.flat()) }])
  const n = [0, 1, 2].map((k) => best.reduce((s, f) => s + f.n[k], 0)),
    l = Math.hypot(...n)
  return {
    at: low.map((x, k) => round((x + high[k]) / 2)),
    size: [round((high[0] - low[0]) / 2), round((high[1] - low[1]) / 2)],
    out: n.map((x) => round(x / l, 3)),
  }
}

/** Two arms lying on the glass, inside its outline. Returns the triangles of each. */
function findWipers(body, screen) {
  if (!screen.length) return []
  const { low, high } = extent(screen),
    glass = screen[0]
  const arms = []
  for (const mesh of body) {
    if (!['black', 'steel', 'rubber', 'chrome'].includes(mesh.material)) continue
    for (const piece of pieces(mesh)) {
      const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
      for (const t of piece)
        for (let c = 0; c < 3; c++)
          for (let k = 0; k < 3; k++) {
            const x = mesh.position[mesh.index[t * 3 + c] * 3 + k]
            box[k] = Math.min(box[k], x)
            box[k + 3] = Math.max(box[k + 3], x)
          }
      const wide = box[3] - box[0],
        tall = box[4] - box[1]
      const inside =
        box[0] > low[0] - 0.03 &&
        box[3] < high[0] + 0.03 &&
        box[1] > low[1] - 0.09 &&
        box[4] < high[1] - 0.02 &&
        box[2] > low[2] - 0.14 &&
        box[5] < high[2]
      if (!inside || wide > (high[0] - low[0]) * 0.72 || tall > (high[1] - low[1]) * 0.8) continue
      // Off the glass it is a grille slot or a washer jet.
      let gap = 0
      const mid = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2]
      let nearest = Infinity
      for (let i = 0; i < glass.position.length; i += 3)
        nearest = Math.min(nearest, Math.hypot(...mid.map((m, k) => glass.position[i + k] - m)))
      gap = nearest
      if (gap > 0.2 || (wide < 0.05 && tall < 0.05)) continue
      arms.push({ mesh, piece, x: mid[0], wide, tall })
    }
  }
  return arms
}

/** Across a shut line both panels must reflect the same thing. */
function shareEdges(soup) {
  const cell = 0.007,
    grid = new Map(),
    n = soup.position.length / 3
  const paint = [coat('paint'), coat('paint2')]
  const key = (x, y, z) => x + ',' + y + ',' + z
  const at = (i, k) => soup.position[i * 3 + k],
    dir = (i, k) => soup.normal[i * 3 + k]
  for (let i = 0; i < n; i++) {
    if (!paint.includes(soup.kit[i * 4])) continue
    const id = key(...[0, 1, 2].map((k) => Math.floor(at(i, k) / cell)))
    if (!grid.has(id)) grid.set(id, [])
    grid.get(id).push(i)
  }
  const next = soup.normal.slice()
  for (let i = 0; i < n; i++) {
    if (!paint.includes(soup.kit[i * 4])) continue
    const c = [0, 1, 2].map((k) => Math.floor(at(i, k) / cell))
    const sum = [dir(i, 0), dir(i, 1), dir(i, 2)]
    let met = false
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++)
        for (let d = -1; d < 2; d++)
          for (const j of grid.get(key(c[0] + a, c[1] + b, c[2] + d)) ?? []) {
            if (soup.kit[j * 4 + 2] === soup.kit[i * 4 + 2]) continue
            const gap = Math.hypot(at(i, 0) - at(j, 0), at(i, 1) - at(j, 1), at(i, 2) - at(j, 2))
            const same = dir(i, 0) * dir(j, 0) + dir(i, 1) * dir(j, 1) + dir(i, 2) * dir(j, 2)
            if (gap > cell || same < 0.86) continue
            met = true
            for (let k = 0; k < 3; k++) sum[k] += dir(j, k)
          }
    if (!met) continue
    const l = Math.hypot(...sum)
    for (let k = 0; k < 3; k++) next[i * 3 + k] = sum[k] / l
  }
  soup.normal = next
}

const toned = (open) => Math.round(255 * Math.min(1, 0.06 + 0.98 * open))
function shade(mesh, solid, options) {
  const open = occlusion(solid, mesh.position, mesh.normal, options)
  for (let i = 0; i < open.length; i++) mesh.kit[i * 4 + 1] = toned(open[i])
  return mesh
}

/** Shading of a skin. A corner often lies buried under a seal or a rail and
 * would blacken the whole panel, so it takes the mean of what the triangles
 * around it see. Measures only the vertices in `only`, when given. */
function shadeSkin(mesh, solid, only) {
  const { position, normal, index, kit } = mesh
  const spots = [
    [[1 / 3, 1 / 3, 1 / 3]],
    [
      [0.66, 0.17, 0.17],
      [0.17, 0.66, 0.17],
      [0.17, 0.17, 0.66],
    ],
  ]
  const at = [],
    out = [],
    from = []
  for (let t = 0; t < index.length; t += 3) {
    const id = [index[t], index[t + 1], index[t + 2]]
    if (only && !only.has(id[0])) continue
    const p = id.map((i) => position.subarray(i * 3, i * 3 + 3)),
      n = id.map((i) => normal.subarray(i * 3, i * 3 + 3))
    const a = [0, 1, 2].map((k) => p[1][k] - p[0][k]),
      b = [0, 1, 2].map((k) => p[2][k] - p[0][k])
    const area = Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2
    for (const w of spots[area > 2e-4 ? 1 : 0]) {
      const mix = (v, k) => w[0] * v[0][k] + w[1] * v[1][k] + w[2] * v[2][k]
      const m = [0, 1, 2].map((k) => mix(n, k)),
        l = Math.hypot(...m) || 1
      for (let k = 0; k < 3; k++) {
        at.push(mix(p, k))
        out.push(m[k] / l)
      }
      from.push({ id, w, area: Math.max(area, 1e-9) })
    }
  }
  const open = occlusion(solid, Float32Array.from(at), Float32Array.from(out), { rays: 32 })
  const sum = new Float64Array(position.length / 3),
    all = new Float64Array(position.length / 3)
  from.forEach(({ id, w, area }, j) => {
    for (let k = 0; k < 3; k++) {
      const share = area * w[k] * w[k]
      sum[id[k]] += share * open[j]
      all[id[k]] += share
    }
  })
  for (let i = 0; i < all.length; i++) if (all[i]) kit[i * 4 + 1] = toned(sum[i] / all[i])
  return mesh
}

/** A panel exported inside out lies in the dark on its front and in the light
 * on its back. Turn such pieces round. Returns how many triangles were turned. */
function turnOut(mesh, solid) {
  const n = mesh.position.length / 3,
    parent = Uint32Array.from({ length: n }, (_, i) => i)
  const find = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  for (let t = 0; t < mesh.index.length; t += 3) {
    parent[find(mesh.index[t])] = find(mesh.index[t + 1])
    parent[find(mesh.index[t + 1])] = find(mesh.index[t + 2])
  }
  const painted = [coat('paint'), coat('paint2')]
  const groups = new Map()
  for (let i = 0; i < n; i++) {
    if (!painted.includes(mesh.kit[i * 4])) continue
    const root = find(i)
    if (!groups.has(root)) groups.set(root, [])
    groups.get(root).push(i)
  }
  const wrong = new Set()
  for (const [root, list] of groups) {
    const mean = list.reduce((a, i) => a + mesh.kit[i * 4 + 1], 0) / list.length / 255
    if (list.length < 6 || mean > 0.45) continue
    const probe = list.filter((_, i) => i % Math.ceil(list.length / 40) === 0)
    const at = Float32Array.from(probe.flatMap((i) => [...mesh.position.subarray(i * 3, i * 3 + 3)])),
      back = Float32Array.from(probe.flatMap((i) => [...mesh.normal.subarray(i * 3, i * 3 + 3)].map((x) => -x)))
    const open = occlusion(solid, at, back, {})
    if (open.reduce((a, x) => a + x, 0) / open.length > mean + 0.22) wrong.add(root)
  }
  if (!wrong.size) return 0
  let turned = 0
  const list = []
  for (let i = 0; i < n; i++)
    if (wrong.has(find(i))) {
      for (let k = 0; k < 3; k++) mesh.normal[i * 3 + k] *= -1
      list.push(i)
    }
  for (let t = 0; t < mesh.index.length; t += 3)
    if (wrong.has(find(mesh.index[t]))) {
      ;[mesh.index[t + 1], mesh.index[t + 2]] = [mesh.index[t + 2], mesh.index[t + 1]]
      turned++
    }
  shadeSkin(mesh, solid, new Set(list))
  return turned
}

/** Order the index as fixed, hood down, hood up, so that a range picks the hood. */
function byHood(mesh) {
  const sets = [[], [], []]
  for (let t = 0; t < mesh.index.length; t += 3) {
    const f = mesh.kit[mesh.index[t] * 4 + 3]
    sets[f & flags.hoodDown ? 1 : f & flags.hoodUp ? 2 : 0].push(...mesh.index.subarray(t, t + 3))
  }
  return { fixed: sets[0].length, down: sets[1].length, up: sets[2].length }
}

function empty(matrix) {
  const e = matrix.elements,
    x = new Vector3(e[0], e[1], e[2]).normalize(),
    y = new Vector3(e[4], e[5], e[6]).normalize(),
    z = new Vector3(e[8], e[9], e[10]).normalize()
  // A plate or badge on the centre line faces straight ahead or back.
  if (Math.abs(e[12]) < 0.01 && Math.abs(z.x) < 0.2 && Math.abs(y.x) < 0.2) {
    z.setX(0).normalize()
    y.setX(0).normalize()
  }
  return {
    at: [e[12], e[13], e[14]].map((v) => round(v)),
    out: z.toArray().map((v) => round(v, 3)),
    up: y.toArray().map((v) => round(v, 3)),
    x,
  }
}

/** One licence line per body in the notices, from the makers' credit files. */
async function credit(names) {
  const recipes = path(masters, '../recipes'),
    notices = path(here, '../../../public/NOTICES.txt')
  if (!existsSync(recipes) || out !== home) return
  const makers = {}
  for (const file of readdirSync(recipes).filter((f) => /^credits_.*\.json$/.test(f)))
    for (const c of [JSON.parse(readFileSync(path(recipes, file), 'utf8'))].flat())
      (makers[c.master] ??= []).push(c)
  const start = 'Vehicle bodies',
    end = '(end of vehicle bodies)'
  const text = readFileSync(notices, 'utf8')
  const old = new Map()
  const had = text.includes(start) ? text.slice(text.indexOf(start), text.indexOf(end)) : ''
  for (const block of had.split('\n\n').slice(1)) old.set(block.split(':')[0], block)
  const blocks = names.sort().map((name) => {
    const list = makers[name]
    if (!list) {
      if (!old.has(name)) console.error(name + ': no credit found')
      return old.get(name) ?? `${name}: credit missing`
    }
    return list
      .map(({ title, author, url, licence, changes }) =>
        url
          ? `${name}: "${title}" by ${author}, ${licence}\n${url}\nChanges: ${changes}`
          : `${name}: original work for this game`
      )
      .join('\n')
  })
  const chapter = `${start}\nThe licence of each source and what was changed. CC BY 4.0: https://creativecommons.org/licenses/by/4.0/\n\n${blocks.join('\n\n')}\n\n${end}`
  writeFileSync(notices, had ? text.replace(had + end, () => chapter) : text.trimEnd() + '\n\n' + chapter + '\n')
}

/** Tells whether a triangle hangs in the cabin, high up behind the middle of the windscreen. */
function behindGlass(glass) {
  const line = []
  for (const { position: p } of glass)
    for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i]) < 0.12) line.push([p[i + 1], p[i + 2]])
  if (line.length < 2) return () => false
  const head = line.reduce((a, b) => (b[0] > a[0] ? b : a)),
    foot = line.reduce((a, b) => (b[0] < a[0] ? b : a))
  const slope = (head[1] - foot[1]) / Math.max(0.05, head[0] - foot[0])
  return (m, t) => {
    const x = centre(m, t, 0),
      y = centre(m, t, 1),
      z = centre(m, t, 2)
    const depth = z - (head[1] + slope * (y - head[0]))
    return Math.abs(x) < 0.19 && y > head[0] - 0.22 && y < head[0] - 0.012 && depth > 0.022 && depth < 0.26
  }
}

async function bake(name) {
  const started = performance.now()
  const { meshes, empties } = readScene(readFileSync(path(masters, name + '.glb')))
  const of = (...names) => meshes.filter((m) => names.includes(m.name))
  const notes = []
  const wheels = of('wheel_f'),
    duals = of('wheel_r')
  const fixed = meshes.filter((m) => !m.name.startsWith('wheel'))
  for (const m of fixed) if (!(m.name in owner)) throw Error(name + ': unknown mesh ' + m.name)
  const socket = Object.fromEntries(Object.entries(empties).map(([k, m]) => [k, empty(m)]))
  const front = socket.axle_f.at,
    rear = socket.axle_r.at
  const helm = socket.helm.at

  // Parts and flags, decided per triangle so that no triangle straddles two.
  const opaque = new Soup(),
    clear = new Soup(),
    leaves = { l: new Soup(), r: new Soup() },
    panes = { l: new Soup(), r: new Soup() }
  const wipers = findWipers(of('body', 'extras', 'glass_front'), of('glass_front'))
  const swept = new Map()
  for (const { mesh, piece } of wipers) for (const t of piece) swept.set(mesh.name + mesh.material + t, true)
  const instrument = helm[2] + 0.12
  const hung = behindGlass(of('glass_front'))
  for (const m of fixed) {
    const part = owner[m.name],
      glass = m.material === 'glass'
    const hood = m.name === 'top_up' ? flags.hoodUp : m.name === 'top_down' ? flags.hoodDown : 0
    const hinge = m.name.endsWith('_l') || m.name.endsWith('_r') ? socket['hinge_' + m.name.at(-1)]?.at : undefined
    const onDoor =
      /^(door|glass)_[lr]$/.test(m.name) ||
      (/^mirror_/.test(m.name) && hinge && extent([m]).high[2] > hinge[2] - 0.12)
    const target = onDoor ? (glass ? panes : leaves)[m.name.at(-1)] : glass ? clear : opaque
    const groups = new Map()
    for (const t of each(m)) {
      if (swept.has(m.name + m.material + t)) continue
      let flag = hood
      // The dashboard gives way to the instrumented one when Ilie sits behind it.
      if (
        part === parts.interior &&
        centre(m, t, 2) < instrument &&
        centre(m, t, 1) > 0.5 &&
        !['carpet', 'cloth'].includes(m.material)
      )
        flag |= flags.cabin
      // So does the rear-view mirror, whichever mesh it was modelled in.
      else if (!hood && !['paint', 'paint2', 'glass'].includes(m.material) && hung(m, t)) flag |= flags.cabin
      if (!groups.has(flag)) groups.set(flag, [])
      groups.get(flag).push(t)
    }
    for (const [flag, list] of groups) target.add(m, list, [coat(m.material), part, flag])
  }
  // Share normals over every shut line at once, doors included.
  const sizes = [opaque, leaves.l, leaves.r].map((s) => s.normal.length)
  const whole = new Soup()
  for (const s of [opaque, leaves.l, leaves.r]) {
    for (const x of s.position) whole.position.push(x)
    for (const x of s.normal) whole.normal.push(x)
    for (const x of s.kit) whole.kit.push(x)
  }
  // Some exports split the normals of a smooth panel at every edge, which doubles the file.
  const total = (key) => meshes.reduce((n, m) => n + m[key].length / 3, 0)
  const split = total('position') > 1.12 * total('index')
  if (split) whole.calm()
  shareEdges(whole)
  let from = 0
  for (const [i, s] of [opaque, leaves.l, leaves.r].entries())
    s.normal = whole.normal.slice(from, (from += sizes[i]))

  // One wheel, and copies of it on the four hubs to cast shade.
  const tyre = new Soup()
  for (const m of wheels) tyre.add(m, each(m), [coat(m.material), parts.body, 0])
  const twin = new Soup()
  for (const m of duals) twin.add(m, each(m), [coat(m.material), parts.body, 0])
  const place = (mesh, [x, y, z], s) => {
    const copy = { ...mesh, position: mesh.position.slice(), normal: mesh.normal.slice(), kit: mesh.kit.slice() }
    for (let i = 0; i < copy.position.length; i += 3) {
      copy.position[i] = x * s + s * mesh.position[i]
      copy.position[i + 1] = y + mesh.position[i + 1]
      copy.position[i + 2] = z + s * mesh.position[i + 2]
      copy.normal[i] = s * mesh.normal[i]
      copy.normal[i + 2] = s * mesh.normal[i + 2]
    }
    for (let i = 3; i < copy.kit.length; i += 4) copy.kit[i] |= flags.wheel
    return copy
  }
  if (split) for (const s of [tyre, twin, clear, panes.l, panes.r]) s.calm()
  const single = tyre.weld(),
    dual = duals.length ? twin.weld() : single
  const axles = [[front, single], [rear, dual], ...(socket.axle_r2 ? [[socket.axle_r2.at, dual]] : [])]
  const mounted = (front, rear = front) =>
    axles.flatMap(([at], i) => [-1, 1].map((s) => place(i ? rear : front, [Math.abs(at[0]), at[1], at[2]], s)))

  const near = {
    body: opaque.weld(),
    glass: clear.weld(),
    door_l: leaves.l.weld(),
    door_r: leaves.r.weld(),
    pane_l: panes.l.weld(),
    pane_r: panes.r.weld(),
    wheel_f: single,
    ...(duals.length ? { wheel_r: dual } : {}),
  }
  // The masters are dense where nobody looks. Bound the loss to 5 mm.
  const wheelBudget = 1700,
    fine = { error: 0.005, sharp: 0.22 }
  for (const key of ['wheel_f', 'wheel_r'])
    if (near[key]) near[key] = squeeze(near[key], wheelBudget, { error: 0.0015, sharp: 0.2, loose: true })
  const skins = ['body', 'glass', 'door_l', 'door_r', 'pane_l', 'pane_r']
  const dense = skins.reduce((n, key) => n + near[key].index.length / 3, 0)
  const keep = Math.min(1, ((split ? 33000 : 39000) - (4 + (socket.axle_r2 ? 2 : 0)) * wheelBudget) / dense)
  for (const key of skins) near[key] = squeeze(near[key], Math.floor((near[key].index.length / 3) * keep), fine)
  const roofless = (mesh) => pick(mesh, (i) => !(mesh.kit[i * 4 + 3] & flags.hoodUp))
  const solid = join(roofless(near.body), near.door_l, near.door_r, ...mounted(single, dual))
  for (const key of ['body', 'glass', 'door_l', 'door_r', 'pane_l', 'pane_r'])
    if (near[key].index.length) {
      shadeSkin(near[key], solid)
      const inverted = turnOut(near[key], solid)
      if (inverted) notes.push(`${inverted} triangles of ${key} were inside out`)
    }
  // A wheel turns, so only its own hollows may darken it.
  for (const mesh of [near.wheel_f, near.wheel_r].filter(Boolean))
    shade(mesh, mesh, { ground: 0, range: 0.25, rays: 48 })

  // --- street and far levels
  const kindOf = (mesh, i) => mesh.kit[i * 4 + 2]
  const closed = join(near.body, near.door_l, near.door_r)
  const inner = [parts.interior, parts.bay, parts.under]
  const shell = pick(closed, (i) => !inner.includes(kindOf(closed, i)) && closed.kit[i * 4] !== coat('reflector'))
  const cabin = pick(closed, (i) => kindOf(closed, i) === parts.interior)
  const floor = pick(closed, (i) => kindOf(closed, i) === parts.under || kindOf(closed, i) === parts.bay)
  const lathe = (mesh, triangles, more) => compact(turned(mesh, { triangles, ...more }))
  const small = (mesh, n) => squeeze(mesh, n, { error: 0.03, sharp: 0.03, loose: true })
  const street = join(
    squeeze(shell, 5200, { error: 0.03, sharp: 0.12 }),
    small(cabin, 520),
    small(floor, 260),
    ...mounted(lathe(near.wheel_f, 380), duals.length ? lathe(near.wheel_r, 440) : lathe(near.wheel_f, 380))
  )
  const panesAll = join(near.glass, near.pane_l, near.pane_r)
  const streetGlass = squeeze(panesAll, 320, { error: 0.03, sharp: 0.1 })
  // Holes show more than corners from afar, so keep the error small first.
  const skin = outer(shell),
    rough = reduce(skin, 760, { error: 0.12, sharp: 0.02, loose: true, prune: 0.2 })
  const far = join(
    relit(
      rough.index.length < 2200 * 3
        ? rough
        : reduce(skin, 760, { error: 0.2, sharp: 0.01, loose: true, prune: 0.3 })
    ),
    squeeze(floor, 24, { error: 0.4, sharp: 0.01, loose: true, prune: 0.2 }),
    squeeze(panesAll, 90, { error: 0.2, sharp: 0.01, loose: true }),
    ...mounted(
      lathe(near.wheel_f, 60, { segments: 10, coats: 2 }),
      lathe(near.wheel_r ?? near.wheel_f, 60, { segments: 10, coats: 2 })
    )
  )
  const list = (set) =>
    Object.entries(set)
      .filter(([, m]) => m.index.length)
      .map(([name, m]) => {
        const hood = byHood(m)
        return { name, ...m, hood }
      })
  // The compressor reorders triangles, so a hood that changes becomes its own node.
  const parted = (set) =>
    list(set).flatMap(({ hood, ...m }) => {
      if (!hood.down && !hood.up) return [m]
      const bits = flags.hoodDown | flags.hoodUp
      return [
        ['', 0],
        ['_down', flags.hoodDown],
        ['_up', flags.hoodUp],
      ]
        .map(([tail, bit]) => ({ ...pick(m, (i) => (m.kit[i * 4 + 3] & bits) === bit), name: m.name + tail }))
        .filter((m) => m.index.length)
    })
  const files = {
    [name + '.glb']: await writeCar(parted(near)),
    [name + '.street.glb']: await writeCar(parted({ street, glass: streetGlass, far })),
  }
  let bytes = 0
  for (const [file, data] of Object.entries(files)) {
    writeFileSync(path(out, file), data)
    bytes += data.length
  }

  // --- the card
  const bound = extent(fixed.filter((m) => !['mirror_l', 'mirror_r', 'extras', 'top_up'].includes(m.name)))
  const lamp = (key, ...materials) => {
    const set = of(key).filter((m) => materials.includes(m.material))
    if (!set.length) return
    const { low, high } = extent(set)
    return {
      at: low.map((x, k) => round((x + high[k]) / 2)),
      size: [round(high[0] - low[0]), round(high[1] - low[1])],
    }
  }
  const mirrors = {}
  for (const s of ['l', 'r']) {
    const face = of('mirror_' + s).filter((m) => ['reflector', 'glass', 'chrome'].includes(m.material))
    const flat = mirrorFace(face)
    if (flat) mirrors[s] = flat
  }
  const tones = {}
  for (const m of fixed)
    if (chosen.includes(m.material)) tones[m.material] = '#' + new Color(...m.color).getHexString()
  const count = (set) => Object.values(set).reduce((n, m) => n + m.index.length / 3, 0)
  const card = {
    size: [
      round(bound.high[0] - bound.low[0], 3),
      round(bound.high[1], 3),
      round(bound.high[2] - bound.low[2], 3),
    ],
    ends: [round(bound.low[2]), round(bound.high[2])],
    hub: {
      front: [round(Math.abs(front[0])), round(front[1]), round(front[2])],
      rear: [round(Math.abs(rear[0])), round(rear[1]), round(rear[2])],
      ...(socket.axle_r2 ? { rear2: round(socket.axle_r2.at[2]) } : {}),
    },
    wheel: round(extent([single]).high[1]),
    sockets: Object.fromEntries(
      Object.entries(socket)
        .filter(([k]) => !k.startsWith('axle'))
        .map(([k, { at, out, up }]) => [
          k,
          /^(badge|plate|script|hub_badge)/.test(k) ? [...at, ...out, ...up] : at,
        ])
    ),
    lamps: {
      frontLeft: lamp('lamp_fl', 'lens_head'),
      frontRight: lamp('lamp_fr', 'lens_head'),
      rearLeft: lamp('lamp_rl', 'lens_tail'),
      rearRight: lamp('lamp_rr', 'lens_tail'),
    },
    screen: pane(of('glass_front').filter((m) => m.material === 'glass')),
    back: pane(of('glass_rear').filter((m) => m.material === 'glass')),
    side: pane(of('glass_l').filter((m) => m.material === 'glass')),
    ...(mirrors.l || mirrors.r ? { mirrors } : {}),
    tones,
    hood: of('top_up').length > 0 && of('top_down').length > 0,
    triangles: {
      near:
        count(Object.fromEntries(skins.map((key) => [key, near[key]]))) +
        2 * count({ wheel: near.wheel_f }) +
        2 * (axles.length - 1) * count({ wheel: near.wheel_r ?? near.wheel_f }),
      street: count({ street, streetGlass }),
      far: count({ far }),
    },
    bytes: { near: files[name + '.glb'].length, street: files[name + '.street.glb'].length },
  }
  cards[name] = card
  if (wipers.length)
    notes.push(
      'wipers ' + wipers.map((w) => `${w.x.toFixed(2)}:${w.wide.toFixed(2)}x${w.tall.toFixed(2)}`).join(' ')
    )
  else notes.push('no wipers found')
  console.log(
    `${name}: near ${card.triangles.near}, street ${card.triangles.street}, far ${card.triangles.far} triangles; ` +
      `${(card.bytes.near / 1024).toFixed(0)} + ${(card.bytes.street / 1024).toFixed(0)} kB; ${((performance.now() - started) / 1000).toFixed(1)} s; ${notes.join('; ')}`
  )
  return bytes
}

const book = path(out, 'manifest.ts')
/** Cards of cars that are not baked now stay as they are, also when another
 * bake finished in the meantime. */
async function publish(fresh) {
  const latch = path(out, '.lock')
  while (true)
    try {
      mkdirSync(latch)
      break
    } catch {
      await new Promise((go) => setTimeout(go, 100))
    }
  try {
    const old = existsSync(book) ? (await import(pathToFileURL(book).href + '?at=' + Date.now())).manifest : {}
    const cards = { ...old, ...fresh }
    const lines = Object.keys(cards)
      .sort()
      .map((name) => `  // prettier-ignore\n  ${JSON.stringify(name)}: ${JSON.stringify(cards[name])},\n`)
    writeFileSync(
      book,
      `// Written by scripts/vehicles/bake/bake.mjs. Do not edit.
import type { Card } from './card.ts'

export const manifest: Record<string, Card> = {
${lines.join('')}}
`
    )
    await credit(Object.keys(cards))
    const total = Object.values(cards).reduce((n, c) => n + c.bytes.near + c.bytes.street, 0)
    return `${lines.length} bodies, ${(total / 1048576).toFixed(2)} MB`
  } finally {
    rmdirSync(latch)
  }
}

const cards = {}
const names = args.length
  ? args
  : readdirSync(masters)
      .filter((f) => /^[a-z]\w*\.glb$/.test(f) && f !== 'test.glb')
      .map((f) => f.slice(0, -4))
const age = (file) => (existsSync(file) ? statSync(file).mtimeMs : 0)
for (const name of names) {
  if (lazy && age(path(out, name + '.street.glb')) > age(path(masters, name + '.glb'))) continue
  if (!existsSync(path(masters, name + '.glb'))) {
    console.error('No master ' + name)
    process.exitCode = 1
    continue
  }
  await bake(name)
  console.log(await publish({ [name]: cards[name] }))
}
