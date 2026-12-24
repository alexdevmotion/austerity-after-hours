import * as T from 'three'

const { smoothstep: smooth, clamp } = T.MathUtils
const { abs, exp, hypot, max, sign, sin, cos } = Math
const soft = (n: number, s: number) => exp(-((n / s) ** 2))
const v = new T.Vector3(),
  w = new T.Vector3()

export const boneFrame = (m: T.SkinnedMesh, name: string) =>
  m.skeleton.boneInverses[m.skeleton.bones.findIndex((b) => b.name === name)].clone()
/** Swatches of the baked costume, told apart by their second UV set. */
const isSkin = (part: number) => part > 0.27 && part < 0.36
const isHair = (part: number) => part > 0.075 && part < 0.149

/** What the morph targets of the shared body do. */
export const morphs = { count: 0, fistLeft: 1, fistRight: 2, jaw: 3 } as const

/** The long face at Ambras in the head's own frame: high bridge, heavy lids,
 * a full lower lip. `count` is the same skull five centuries on. */
function visage(p: T.Vector3, count: number) {
  const x = abs(p.x),
    s = sign(p.x),
    { y, z } = p
  const face = smooth(z, 0, 0.05)
  const front = smooth(z, 0.05, 0.085)
  const bone = soft(x - 0.053, 0.016) * soft(y - 0.01, 0.014) * face
  const hollow = soft(x - 0.046, 0.017) * soft(y + 0.027, 0.023) * face
  const jaw = smooth(-y, 0.025, 0.09) * face
  p.x +=
    s * ((0.002 + 0.0025 * count) * bone - (0.0025 + 0.0075 * count) * hollow) -
    p.x * (0.09 + 0.07 * count) * jaw -
    // Narrow wings and a narrow bridge.
    p.x * 0.16 * soft(x, 0.02) * soft(y - 0.004, 0.02) * smooth(z, 0.08, 0.1)
  const chin = soft(x, 0.026) * soft(y + 0.066, 0.02) * face
  const tip = soft(x, 0.012) * soft(y - 0.0, 0.011) * smooth(z, 0.088, 0.102)
  const bridge = soft(x, 0.0095) * soft(y - 0.02, 0.0125) * front
  const lip = soft(x, 0.017) * soft(y + 0.0425, 0.0045) * front
  const brow = soft(x - 0.03, 0.022) * soft(y - 0.056, 0.01) * face
  const eye = x - 0.0295
  // The corners of a mouth that has stopped smiling but not been told yet.
  const corner = soft(x - 0.0215, 0.0075) * soft(y + 0.0425, 0.0075) * front
  const knit = soft(x - 0.013, 0.0095) * soft(y - 0.0515, 0.007) * face
  p.y += (0.0029 + 0.0016 * count) * corner
  p.y -=
    0.0032 * knit +
    0.0055 * tip +
    0.009 * smooth(-y, 0.012, 0.06) * face +
    0.006 * chin -
    // Large eyes, the upper lid well open.
    (0.0011 - 0.0002 * count) * soft(eye, 0.0125) * soft(y - 0.0452, 0.0042) * front +
    0.0011 * soft(eye, 0.012) * soft(y - 0.031, 0.0036) * front
  p.z +=
    0.0024 * knit +
    0.0068 * bridge +
    0.0034 * tip +
    (0.004 + 0.002 * count) * chin +
    (0.0026 + 0.0012 * count) * brow +
    (0.0022 - 0.0016 * count) * lip -
    (0.0018 + 0.0048 * count) * hollow -
    0.0014 * soft(x - 0.013, 0.006) * soft(y - 0.034, 0.008) * front
  // Ears to a point, slightly.
  if (x > 0.068 && y > 0.018 && y < 0.07 && abs(z) < 0.04) p.y += 0.013 * count * smooth(y, 0.03, 0.055)
}
/** Lower the jaw about the ears, the lip line staying put above. */
function speak(p: T.Vector3) {
  const k = smooth(-p.y, 0.0365, 0.0385) * smooth(p.z, 0.015, 0.07) * smooth(-p.y, -0.2, 0.05)
  const a = 0.13 * k * (1 - smooth(-p.y, 0.075, 0.11))
  const dy = p.y + 0.004,
    dz = p.z - 0.004
  p.y = -0.004 + dy * cos(a) - dz * sin(a)
  p.z = 0.004 + dz * cos(a) + dy * sin(a)
}

const digits = [
  // Across the palm, fan, knuckle, joints, and how much each likes to curl.
  { z: 0.033, fan: 0.1, knuckle: 0.112, reach: 1, curl: 0.62 },
  { z: 0.009, fan: 0, knuckle: 0.112, reach: 1.12, curl: 0.85 },
  { z: -0.013, fan: -0.2, knuckle: 0.108, reach: 1.02, curl: 1.05 },
  { z: -0.034, fan: -0.55, knuckle: 0.1, reach: 0.78, curl: 1.3 },
]
/** Close a hand. It lies along +Y with its thumb at +Z, `palm` is the sign of
 * the side it closes on. */
function close(p: T.Vector3, palm: number, fist: number) {
  let x = p.x * palm,
    { y, z } = p
  // Thumb and fingers lie 7 mm apart on either side of 0.087 in this measure.
  // Lower down, the web between them gives.
  const free = smooth(y, 0.05, 0.075)
  const thumb = smooth(z + 1.2 * x, 0.062 + 0.021 * free, 0.091) * smooth(y, 0.028, 0.05)
  if (thumb > 0.01) {
    // Opposed across the fingers, then folded over them.
    const a = thumb * (0.16 + 0.75 * fist),
      b = thumb * (0.05 + 0.62 * fist)
    const dx = x - 0.012,
      dz = z - 0.03
    x = 0.012 + dx * cos(a) + dz * sin(a)
    z = 0.03 + dz * cos(a) - dx * sin(a)
    const dy = y - 0.046,
      ez = z - 0.03
    z = 0.03 + ez * cos(b) - dy * sin(b)
    y = 0.046 + dy * cos(b) + ez * sin(b)
    return p.set(x * palm, y, z)
  }
  let best = digits[0],
    gap = Infinity
  for (const d of digits) {
    const along = max(0, y - d.knuckle)
    const g = abs(z - d.z - d.fan * along)
    if (g < gap) {
      gap = g
      best = d
    }
  }
  const { knuckle, reach, fan, curl } = best
  const beyond = y - knuckle
  if (beyond < -0.012) return p
  z -= fan * max(0, beyond) * (0.62 + 0.3 * fist)
  const bends = [0.13 * curl, 0.2 * curl, 0.12 * curl].map((a, i) => a + ([1.12, 1.42, 0.8][i] - a) * fist)
  const joints = [0, 0.034 * reach, 0.058 * reach]
  for (let j = 2; j >= 0; j--) {
    const at = knuckle + joints[j]
    // The baked fingers already lean a little towards the palm.
    const axis = 0.004 + 0.32 * max(0, at - knuckle) - 0.003
    const a = bends[j] * smooth(y, at - 0.007, at + 0.007)
    const dx = x - axis,
      dy = y - at
    x = axis + dx * cos(a) + dy * sin(a)
    y = at + dy * cos(a) - dx * sin(a)
  }
  return p.set(x * palm, y, z)
}

type Column = { get: (i: number, k: number) => number; size: number; out: number[] }
/** Split long edges of the face along the curve of its normals, so that a
 * sculpted cheek is round. Every face that shares an edge splits it alike. */
function refine(g: T.BufferGeometry, faces: number[], limit: number, on: (i: number) => boolean) {
  const { position } = g.attributes
  const columns: Record<string, Column> = {}
  for (const [name, a] of Object.entries(g.attributes) as [string, T.BufferAttribute][])
    columns[name] = {
      size: a.itemSize,
      out: Array.from({ length: a.count * a.itemSize }, (_, n) =>
        a.getComponent((n / a.itemSize) | 0, n % a.itemSize)
      ),
      get: (i, k) => columns[name].out[i * a.itemSize + k],
    }
  const at = (i: number, out: T.Vector3) => out.fromArray(columns.position.out, i * 3)
  const face = (i: number, out: T.Vector3) => out.fromArray(columns.normal.out, i * 3)
  const seen = new Map<string, number>()
  const a = new T.Vector3(),
    b = new T.Vector3(),
    na = new T.Vector3(),
    nb = new T.Vector3(),
    d = new T.Vector3()
  let count = position.count
  function middle(i: number, j: number) {
    const key = i < j ? i + ':' + j : j + ':' + i
    const known = seen.get(key)
    if (known !== undefined) return known
    at(i, a)
    at(j, b)
    face(i, na)
    face(j, nb)
    d.subVectors(b, a)
    for (const [name, c] of Object.entries(columns)) {
      if (name === 'skinIndex' || name === 'skinWeight') continue
      for (let k = 0; k < c.size; k++) c.out.push((c.get(i, k) + c.get(j, k)) / 2)
    }
    if (na.dot(nb) > 0.3) {
      const p = columns.position.out
      const ka = d.dot(na) / 8,
        kb = d.dot(nb) / 8
      p[count * 3] += nb.x * kb - na.x * ka
      p[count * 3 + 1] += nb.y * kb - na.y * ka
      p[count * 3 + 2] += nb.z * kb - na.z * ka
    }
    // Two sets of bones become one, the four strongest kept.
    const pull = new Map<number, number>()
    for (const n of [i, j])
      for (let k = 0; k < 4; k++) {
        const bone = columns.skinIndex.get(n, k)
        pull.set(bone, (pull.get(bone) ?? 0) + columns.skinWeight.get(n, k) / 2)
      }
    const four = [...pull].sort((x, y) => y[1] - x[1]).slice(0, 4)
    const sum = four.reduce((n, [, k]) => n + k, 0) || 1
    for (let k = 0; k < 4; k++) {
      columns.skinIndex.out.push(four[k]?.[0] ?? 0)
      columns.skinWeight.out.push((four[k]?.[1] ?? 0) / sum)
    }
    seen.set(key, count)
    return count++
  }
  const long = (i: number, j: number) => on(i) && on(j) && at(i, a).distanceTo(at(j, b)) > limit
  const out: number[] = []
  for (let n = 0; n < faces.length; n += 3) {
    let tri = [faces[n], faces[n + 1], faces[n + 2]]
    const cut = [long(tri[0], tri[1]), long(tri[1], tri[2]), long(tri[2], tri[0])]
    const total = Number(cut[0]) + Number(cut[1]) + Number(cut[2])
    if (!total) {
      out.push(...tri)
      continue
    }
    // Turn it so that the first edge is split and, of two, the last is not.
    while (!cut[0] || (total === 2 && cut[2])) {
      tri = [tri[1], tri[2], tri[0]]
      cut.push(cut.shift()!)
    }
    const [i, j, k] = tri
    const p = middle(i, j)
    if (total === 1) out.push(i, p, k, p, j, k)
    else {
      const q = middle(j, k)
      if (total === 2) out.push(p, j, q, i, p, q, i, q, k)
      else {
        const r = middle(k, i)
        out.push(i, p, r, p, j, q, r, q, k, p, q, r)
      }
    }
  }
  // Leave behind whatever no face uses: the bag, the baked brows.
  const place = new Map<number, number>()
  for (const i of out) if (!place.has(i)) place.set(i, place.size)
  const kept = [...place.keys()]
  for (const c of Object.values(columns)) c.out = kept.flatMap((i) => c.out.slice(i * c.size, (i + 1) * c.size))
  const fine = new T.BufferGeometry()
  for (const [name, c] of Object.entries(columns))
    fine.setAttribute(
      name,
      name === 'skinIndex'
        ? new T.Uint16BufferAttribute(c.out, 4)
        : new T.BufferAttribute(new Float32Array(c.out), c.size)
    )
  fine.setIndex(out.map((i) => place.get(i)!))
  return fine
}

const key = (x: number, y: number, z: number) =>
  Math.round(x * 2e4) * 73856093 + Math.round(y * 2e4) * 19349663 + Math.round(z * 2e4) * 83492791
/** Area-weighted normals, welded across texture seams. Vertices that `moved`
 * does not name keep the ones they came with. */
function shade(
  position: ArrayLike<number>,
  index: ArrayLike<number>,
  was: Float32Array,
  moved: (i: number) => boolean
) {
  const sums = new Map<number, number[]>()
  const name = (i: number) => key(position[i * 3], position[i * 3 + 1], position[i * 3 + 2])
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  for (let i = 0; i < index.length; i += 3) {
    if (!moved(index[i])) continue
    a.fromArray(position as number[], index[i] * 3)
    b.fromArray(position as number[], index[i + 1] * 3).sub(a)
    c.fromArray(position as number[], index[i + 2] * 3).sub(a)
    b.cross(c)
    for (let k = 0; k < 3; k++) {
      const n = name(index[i + k])
      const sum = sums.get(n)
      if (sum) {
        sum[0] += b.x
        sum[1] += b.y
        sum[2] += b.z
      } else sums.set(n, [b.x, b.y, b.z])
    }
  }
  const out = new Float32Array(was.length)
  for (let i = 0; i < was.length / 3; i++) {
    const sum = moved(i) ? sums.get(name(i)) : undefined
    if (sum) a.fromArray(sum)
    if (!sum || a.lengthSq() === 0) a.fromArray(was, i * 3)
    a.normalize().toArray(out, i * 3)
  }
  return out
}

/** Dress trousers with a pressed crease, cut in the bones' own frames. */
function trousers(mesh: T.SkinnedMesh, g: T.BufferGeometry, out: Float32Array) {
  const { uv1, skinIndex, skinWeight } = g.attributes
  const { bones, boneInverses } = mesh.skeleton
  const place = (n: number) => new T.Vector3().setFromMatrixPosition(boneInverses[n].clone().invert())
  const legs = new Map<number, { into: T.Matrix4; back: T.Matrix4; long: number; shin: boolean }>()
  for (const side of ['Left', 'Right'])
    for (const [name, next] of [
      ['UpLeg', 'Leg'],
      ['Leg', 'Foot'],
    ]) {
      const n = bones.findIndex((b) => b.name === side + name),
        end = bones.findIndex((b) => b.name === side + next)
      const into = boneInverses[n].clone()
      legs.set(n, {
        into,
        back: into.clone().invert(),
        long: place(n).distanceTo(place(end)),
        shin: name === 'Leg',
      })
    }
  const moved = new Set<number>()
  for (let i = 0; i < uv1.count; i++) {
    if (uv1.getX(i) < 0.9 || uv1.getY(i) > 0.5) continue
    let best = 0
    for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best)) best = k
    const leg = legs.get(skinIndex.getComponent(i, best))
    if (!leg) continue
    v.fromArray(out, i * 3).applyMatrix4(leg.into)
    const t = abs(v.y) / leg.long
    if (leg.shin ? t > 0.9 : t < 0.12) continue
    const r = hypot(v.x, v.z) || 1e-4
    const loose = leg.shin ? 0.079 + 0.008 * t : 0.094 - 0.015 * smooth(t, 0.2, 1)
    const crease = 1 + 0.07 * abs(v.z / r) ** 10
    const ease = leg.shin ? 1 : smooth(t, 0.12, 0.4)
    const k = 1 + (max(1, (loose * crease) / r) - 1) * 0.9 * ease
    v.x *= k
    v.z *= k
    v.applyMatrix4(leg.back).toArray(out, i * 3)
    moved.add(i)
  }
  return moved
}
/** The clerk's jacket cut again by a better tailor: a waist, narrow hips and
 * square shoulders. */
function tailored(g: T.BufferGeometry, out: Float32Array) {
  const { uv1, normal } = g.attributes
  const moved: number[] = []
  // From the belly to the front of the thighs, for cloth that hangs there.
  let belly = 0,
    thigh = 0
  for (let i = 0; i < uv1.count; i++) {
    if (uv1.getX(i) < 0.5) continue
    v.fromArray(out, i * 3)
    if (abs(v.x) < 0.05 && abs(v.y - 0.05) < 0.03) belly = max(belly, v.z)
    if (abs(v.x) < 0.14 && abs(v.y + 0.27) < 0.03) thigh = max(thigh, v.z)
  }
  for (let i = 0; i < uv1.count; i++) {
    if (uv1.getX(i) < 0.5) continue
    v.fromArray(out, i * 3)
    const x = abs(v.x)
    if (normal.getZ(i) > 0 && x < 0.15 && v.y < 0.06) {
      const front = belly + (thigh - belly) * clamp((0.05 - v.y) / 0.32, 0, 1) - 2.6 * x * x
      const fill = (1 - smooth(-v.y, 0.13, 0.25)) * smooth(-v.y, -0.05, 0.02)
      v.z += (max(v.z, front - 0.012) - v.z) * fill
      if (v.z > front + 0.003) v.z += (front + 0.003 - v.z) * fill * 0.8
    }
    if (x > 0.3 || v.y < -0.4) continue
    const waist = 0.17 * soft(v.y - 0.13, 0.17) + 0.13 * soft(v.y + 0.05, 0.13)
    const flat = 0.2 * soft(v.y - 0.12, 0.18) + 0.1 * soft(v.y + 0.05, 0.12)
    const torso = 1 - smooth(x, 0.2, 0.26) * smooth(v.y, 0.2, 0.32)
    v.x *= 1 - waist * torso
    v.z = -0.02 + (v.z + 0.02) * (1 - flat * torso)
    v.y += 0.011 * soft(x - 0.175, 0.05) * smooth(v.y, 0.47, 0.56)
    v.toArray(out, i * 3)
    moved.push(i)
  }
  return moved
}
/** Sink the baked hairstyle into a smooth scalp for the locks to lie on. */
function crop(hair: number[], out: Float32Array, skull: T.Matrix4, back: T.Matrix4) {
  const centre = w.set(0, 0.056, -0.002)
  const rays = hair.map((i) => {
    const d = new T.Vector3()
      .fromArray(out, i * 3)
      .applyMatrix4(skull)
      .sub(centre)
    const r = d.length()
    return { i, d: d.divideScalar(r), r }
  })
  for (const { i, d } of rays) {
    let sum = 0,
      n = 0
    for (const o of rays) {
      const k = d.dot(o.d)
      if (k < 0.86) continue
      const q = (k - 0.86) ** 2
      sum += o.r * q
      n += q
    }
    v.copy(d)
      .multiplyScalar(sum / n - 0.0035)
      .add(centre)
      .applyMatrix4(back)
      .toArray(out, i * 3)
  }
}

/** The baked eyes are lumpy. Turn each into a ball that catches the light. */
function balls(eyes: number[], out: Float32Array, skull: T.Matrix4, back: T.Matrix4) {
  for (const side of [-1, 1]) {
    const box = new T.Box3()
    const mine = eyes.filter((i) => sign(v.fromArray(out, i * 3).applyMatrix4(skull).x) === side)
    for (const i of mine) box.expandByPoint(v.fromArray(out, i * 3).applyMatrix4(skull))
    const centre = box.getCenter(new T.Vector3()),
      r = (box.max.x - box.min.x) / 2
    centre.z = box.max.z - r
    for (const i of mine)
      v.fromArray(out, i * 3)
        .applyMatrix4(skull)
        .sub(centre)
        .setLength(r * 0.985)
        .add(centre)
        .applyMatrix4(back)
        .toArray(out, i * 3)
  }
}

const made = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
/** The commuter's body without his bag, with a voivode's head and hands that
 * close. Both men wear it: `morphs.count` is all that tells the faces apart. */
export function figure(mesh: T.SkinnedMesh) {
  const known = made.get(mesh.geometry)
  if (known) return known
  const source = mesh.geometry
  const { bones } = mesh.skeleton
  const skull = boneFrame(mesh, 'Head'),
    back = skull.clone().invert()
  const { uv1, skinIndex, position } = source.attributes as Record<string, T.BufferAttribute>
  const trunk = new Set(['Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'Neck'])
  const inHead = (i: number, a: T.BufferAttribute = position) => v.fromBufferAttribute(a, i).applyMatrix4(skull)
  const bag = (i: number) =>
    uv1.getX(i) > 0.4 && uv1.getY(i) < 0.5 && (uv1.getX(i) < 0.5 || trunk.has(bones[skinIndex.getX(i)].name))
  /** The brows are grown again, hair by hair. */
  const brow = (i: number) => isHair(uv1.getX(i)) && inHead(i).z > 0.045 && v.y < 0.075 && v.y > 0.03
  let kept: number[] = []
  const index = source.index!
  for (let i = 0; i < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (!tri.some(bag) && !tri.some(brow)) kept.push(...tri)
  }
  let g = source
  for (const limit of [0.0135, 0.0095]) {
    const { position, uv1 } = g.attributes as Record<string, T.BufferAttribute>
    const near = (i: number) =>
      isSkin(uv1.getX(i)) && inHead(i, position).z > -0.01 && abs(v.x) < 0.2 && v.y > -0.1
    g = refine(g, kept, limit, near)
    kept = Array.from(g.index!.array)
  }
  const part = g.attributes.uv1
  const out = g.attributes.position.array as Float32Array
  const count = part.count
  const soles = trousers(mesh, g, out)
  const coat = tailored(g, out)
  const hair: number[] = []
  const eyes: number[] = []
  const heads: number[] = [],
    hands: [number[], number[]] = [[], []]
  const palms = (['LeftHand', 'RightHand'] as const).map((n) => {
    const into = boneFrame(mesh, n)
    return { into, back: into.clone().invert() }
  })
  for (let i = 0; i < count; i++) {
    const p = part.getX(i)
    if (p >= 0.4) continue
    v.fromArray(out, i * 3).applyMatrix4(skull)
    if (p < 0.06) eyes.push(i)
    if (abs(v.x) > 0.2) hands[v.x > 0 ? 0 : 1].push(i)
    else if (v.y > -0.16) {
      heads.push(i)
      if (isHair(p) && !(v.z > 0.045 && v.y < 0.075 && v.y > 0.03)) hair.push(i)
    }
  }
  crop(hair, out, skull, back)
  balls(eyes, out, skull, back)
  const moving = new Uint8Array(count)
  for (const i of [...heads, ...hands[0], ...hands[1], ...soles, ...coat]) moving[i] = 1
  const faces = heads.filter((i) => part.getX(i) > 0.06)
  const reshape = (
    list: number[],
    into: T.Matrix4,
    home: T.Matrix4,
    to: (p: T.Vector3) => unknown,
    from = out
  ) => {
    const next = from.slice()
    for (const i of list) {
      v.fromArray(from, i * 3).applyMatrix4(into)
      to(v)
      v.applyMatrix4(home).toArray(next, i * 3)
    }
    return next
  }
  const raw = out.slice()
  let base = reshape(faces, skull, back, (p) => visage(p, 0))
  hands.forEach((list, h) => {
    base = reshape(list, palms[h].into, palms[h].back, (p) => close(p, h ? -1 : 1, 0), base)
  })
  const was = g.attributes.normal.array as Float32Array
  const all = Array.from(g.index!.array)
  const normals = shade(base, all, was, (i) => !!moving[i])
  // Each target is a difference from the base, in shape and in light.
  const targets = [
    reshape(faces, skull, back, (p) => visage(p, 1), raw),
    ...hands.map((list, h) => reshape(list, palms[h].into, palms[h].back, (p) => close(p, h ? -1 : 1, 1), raw)),
    reshape(faces, skull, back, speak, base),
  ].map((shape, n) => {
    const own = new Uint8Array(count)
    for (const i of n === 1 || n === 2 ? hands[n - 1] : faces) own[i] = 1
    const lit = shade(shape, all, normals, (i) => !!own[i])
    for (let i = 0; i < count; i++)
      for (let k = i * 3; k < i * 3 + 3; k++) {
        shape[k] = own[i] ? shape[k] - base[k] : 0
        lit[k] = own[i] ? lit[k] - normals[k] : 0
      }
    return { shape, lit }
  })
  g.setAttribute('position', new T.BufferAttribute(base, 3))
  g.setAttribute('normal', new T.BufferAttribute(normals, 3))
  g.morphTargetsRelative = true
  g.morphAttributes.position = targets.map((t) => new T.BufferAttribute(t.shape, 3))
  g.morphAttributes.normal = targets.map((t) => new T.BufferAttribute(t.lit, 3))
  made.set(source, g)
  return g
}
