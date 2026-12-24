import * as T from 'three'
import {
  arch,
  nearestPass,
  passAt,
  passDepth,
  passLength,
  terraces,
  trailStop,
  tunnel,
} from '../../../carpati/terrain.ts'
import { bedrock, elevation, hash, noise, padDistance, viaducts } from '../../../carpati/terrain/field.ts'
import { smooth } from '../../../carpati/terrain/shore.ts'
import { plantForest, undergrowth, type Cover, type Plant, type Species } from '../../flora/index.ts'
import { saplings } from '../cabins/forecourts.ts'
import { wideReach } from '../../air-shadow.ts'
import { contact } from './contact.ts'
import { outcrop, roadside } from './crags.ts'
import { trailDistance } from './meadow.ts'
import type { Palette } from './paint.ts'
import { shard } from './scree.ts'

const stops = Object.values(terraces).map((t) => ({ ...t, cos: Math.cos(t.yaw), sin: Math.sin(t.yaw) }))
function free(x: number, z: number, r: number) {
  if (passDepth(x, z) > -r - 2) return false
  if (x > -1467 && x < -1413 && z > -1003 && z < -953) return false
  if (Math.abs(x + 1064) < 29 && Math.abs(z + 2149) < 70) return false
  if (x > -1154 && x < -1067 && z < -2208 && z > -2238) return false
  if (x > -1154 && x < -1064 && Math.abs((x + 1064) * 0.85 - z - 2157) < 14) return false
  if (x > -1160 && x < -1028 && z > -2270 && z < -2170 && x + 1064 > -48 + 0.61 * (z + 2194)) return false
  if (Math.abs(x - trailStop.x) < 19 && z < -1765 && z > -1828) return false
  const t = (-(x + 1240) * 420 + (z + 2214) * 322) / (420 ** 2 + 322 ** 2)
  if (t > -0.04 && t < 1.04 && Math.abs((x + 1240) * 322 + (z + 2214) * 420) < (r + 7) * 529.22) return false
  for (const p of stops)
    if (Math.abs(x - p.x) < 166 && Math.abs(z - p.z) < 166 && padDistance(x, z, p) < r + 3.4) return false
  return true
}

/** Each rock is a run of ten numbers: position, scale, yaw, tint and the x
 * and z of the ground's normal where it should lie along the slope. */
const stride = 10
type Level = {
  mesh: T.InstancedMesh
  range: number
  far: T.BufferGeometry
  near?: T.BufferGeometry
  close: number
}

/** Beech and maple climb to about 120 metres, spruce and fir go on alone. */
function species(y: number, pick: number): Species {
  const high = smooth(48, 128, y + 26 * (pick - 0.5))
  const broad: Species[] = ['beech', 'beech', 'beech', 'maple', 'birch', 'beech', 'oak', 'maple', 'birch']
  if (pick * 1.02 < 0.74 * (1 - high)) return broad[Math.floor(pick * 977) % broad.length]
  return (pick * 613) % 1 < 0.3 ? 'fir' : 'spruce'
}
const unit = (a: number, b: number) => 0.5 + 0.5 * hash(a, b)

function* places() {
  const plants = saplings()
  const blocks = new Map<number, number[]>()
  function cell(x: number, z: number) {
    const n = Math.floor(-x / 234) + 16 * Math.floor(-z / 234)
    let q = blocks.get(n)
    if (!q) blocks.set(n, (q = []))
    return q
  }
  const tree = (kind: Species, x: number, y: number, z: number, height: number, i: number, j: number) => {
    // The season has only begun to turn, birch and maple first.
    const early = kind === 'maple' || kind === 'birch' || kind === 'dogwood' ? 0.2 : 0
    const turn = Math.max(0, 0.13 + early + 0.42 * noise(x * 0.021, z * 0.021) + 0.24 * hash(i + 9, j - 41))
    plants.push({ species: kind, x, y, z, height, yaw: Math.PI * hash(j, i * 3), turn: Math.min(0.85, turn) })
  }
  // Irregular groves thin out on bare scree and in the wet valley floors.
  for (let i = 0; i < 229; i++) {
    if (i % 12 === 11) yield
    for (let j = 0; j < 229; j++) {
      const x = -614 - (i + hash(i, j) * 0.464) * 8.15,
        z = -614 - (j + hash(j, i + 77) * 0.457) * 8.15
      const grow = hash(i + 44, j + 123),
        place = hash(j, i * 31 + 301)
      const density = noise(x * 0.014, z * 0.014) * 0.77 + noise(x * 0.043, z * 0.053) * 0.33
      if (!free(x, z, 2.7)) continue
      const p = nearestPass(x, z)
      const d = p.distance
      if (d < 12.5 || (p.s > tunnel.start - 8 && p.s < tunnel.end + 8 && d < 26)) continue
      const y = bedrock(x, z, p)
      const incline = (y > 25 || d > 17) && (grow > -0.32 || y > 95)
      const dx = incline ? (bedrock(x + 3.1, z, p) - y) / 3.1 : 0,
        dz = incline ? (bedrock(x, z + 3.1, p) - y) / 3.1 : 0
      const steep = smooth(0.62, 1.35, Math.abs(dx) + Math.abs(dz))
      const f = (1 - smooth(108, 196, y + 22 * grow + 9 * density)) * (1 - steep)
      if (f > 0.008 && grow < 0.34 + 1.32 * density + 0.63 * f - 1.11 * (1 - f) && y > 1 && d > 13) {
        const height = (12.9 + 6.9 * place + 2.6 * hash(i + 55, j + 1)) * (0.42 + 0.58 * f)
        if (d > height * 0.25 + 9.6) {
          tree(species(y, unit(i + 753, j - 78)), x, y - 0.12, z, height, i, j)
          continue
        }
      }
      if (y > 4 && grow > 0.76 - 0.17 * smooth(110, 262, y) + density * 0.49 - 0.13 * steep) {
        // Large blocks roll to the foot of a cliff. Only small stones find a ledge.
        if (steep > 0.55 && place > -0.3) continue
        const mountain = smooth(103, 248, y)
        const cap = (0.45 + 0.53 * place) ** 2
        let size = (0.92 + cap * (1.48 + 3.1 * mountain)) * (0.92 - 0.34 * density)
        if (d < 25) size *= 0.41
        size = Math.min(size, (d - 10) * 0.397)
        if (size < 0.71 || (size > 1.3 && !free(x, z, size * 1.72))) continue
        const wide = size * (1.32 + 0.51 * hash(j, i)),
          h = size * (0.62 + 0.27 * mountain + 0.33 * grow)
        const yaw = Math.atan2(dx, dz) + hash(i, j + 21) * 0.87
        cell(x, z).push(
          x,
          y - h * (0.12 + steep * 0.2),
          z,
          wide,
          h,
          size * 0.92,
          yaw,
          hash(i + 222, j - 310),
          -dx,
          -dz
        )
      }
    }
  }
  yield
  // The hedge of the forest: hazel, dogwood, bramble and young spruce in
  // drifts behind the ditch, with openings that leave the slope in view.
  let row = 0
  for (let s = 231; s < passLength - 225; s += 2.3) {
    if (++row % 400 === 0) yield
    if (s > tunnel.start - 62 && s < tunnel.end + 62) continue
    if ([arch, ...viaducts].some((t) => s > t.start - 14 && s < t.end + 14)) continue
    for (const side of [-1, 1]) {
      const k = Math.round(s * 10)
      const drift = noise(s * 0.034, side * 5 + 40) + 0.45 * hash(k, side * 13)
      const r = 11.2 + 8.5 * unit(k, 75 * side)
      const p = passAt(s + hash(k, side * 13) * 1.1, side * r)
      if (!free(p.x, p.z, 0.7)) continue
      const near = nearestPass(p.x, p.z)
      const y = bedrock(p.x, p.z, near)
      const lift = (y - p.y) / (r - 8.7)
      if (near.distance < r - 0.3 || Math.abs(lift) > 1.1) continue
      const low = 1 - smooth(92, 176, y + 12 * hash(k, 5))
      const pick = unit(k, side * 811)
      if (drift < 0.02 + 0.85 * (1 - low)) continue
      const [kind, tall]: [Species, number] =
        low < 0.35 || pick > 0.88
          ? ['spruce', 2.2 + 3.4 * unit(k, 17)]
          : pick < 0.3
            ? ['hazel', 2.2 + 1.7 * unit(k, 17)]
            : pick < 0.5
              ? ['dogwood', 1.3 + 1.1 * unit(k, 17)]
              : pick < 0.72
                ? ['bramble', 0.7 + 0.5 * unit(k, 17)]
                : ['fern', 0.7 + 0.45 * unit(k, 17)]
      if (r < 10.6 + tall * 0.42) continue
      tree(kind, p.x, y - 0.06, p.z, tall, k, side)
    }
  }
  yield
  // Young trees crowd to the light of the road wherever the forest reaches it.
  for (let s = 233; s < passLength - 230; s += 4.4) {
    if (++row % 300 === 0) yield
    if (s > tunnel.start - 70 && s < tunnel.end + 70) continue
    if ([arch, ...viaducts].some((t) => s > t.start - 22 && s < t.end + 22)) continue
    for (const side of [-1, 1]) {
      const k = Math.round(s * 10),
        lot = unit(k, side * 37)
      if (noise(s * 0.013, side * 6 + 11) + 0.35 * hash(k, side * 29) < -0.12) continue
      const height = 5 + 8.5 * unit(k, side * 53)
      const r = 11.4 + height * 0.26 + 13 * lot
      const p = passAt(s + 1.6 * hash(k, side * 43), side * r)
      if (!free(p.x, p.z, 2.4)) continue
      const near = nearestPass(p.x, p.z)
      const y = bedrock(p.x, p.z, near)
      if (near.distance < r - 0.6 || Math.abs(y - p.y) > (r - 8.7) * 0.95) continue
      if (unit(k, side * 61) < smooth(72, 150, y)) continue
      tree(species(y, unit(k, side * 67)), p.x, y - 0.12, p.z, height, k, side)
    }
  }
  return { plants, blocks }
}

const slope = new Map<number, number>()
/** Rise per metre, sampled once for every three metres of ground. */
function steepness(x: number, z: number) {
  const i = Math.floor(-x / 3),
    j = Math.floor(-z / 3),
    id = i * 4096 + j
  let v = slope.get(id)
  if (v === undefined) {
    const u = -(i + 0.5) * 3,
      w = -(j + 0.5) * 3
    const h = elevation(u, w)
    v = Math.hypot(elevation(u + 1.5, w) - h, elevation(u, w + 1.5) - h) / 1.5
    if (slope.size > 24000) slope.clear()
    slope.set(id, v)
  }
  return v
}
const carpet: Cover = { grass: 0, fern: 0, leaves: 0, turn: 0 }
/** What grows between the road and the rock. */
function cover(shadeAt: (x: number, z: number) => number) {
  return (x: number, z: number): Cover | undefined => {
    if (x > -616 || z > -616 || passDepth(x, z) > -0.7) return
    const p = nearestPass(x, z)
    const ragged = 0.5 * noise(x * 0.9, z * 0.9) + 0.5 * noise(x * 0.13, z * 0.13)
    if (p.distance < 8.35 + 0.7 * ragged) return
    if (p.distance < 12)
      for (const t of [arch, tunnel, ...viaducts]) if (p.s > t.start - 5 && p.s < t.end + 5) return
    for (const t of stops)
      if (Math.abs(x - t.x) < 90 && Math.abs(z - t.z) < 90 && padDistance(x, z, t) < 2.2) return
    if (Math.abs(x + 1785) < 40 && Math.abs(z + 1798) < 40) {
      if (trailDistance(x, z) < 1.55 + 0.4 * ragged || Math.hypot(x - trailStop.x, z - trailStop.z) < 3.5) return
    }
    const steep = steepness(x, z)
    if (steep > 1.25 || (steep > 0.72 && ragged < 0.1)) return
    const high = smooth(110, 260, p.distance < 60 ? p.y : elevation(x, z))
    const under = Math.min(1, shadeAt(x, z) * 2.4) * (1 - high)
    const verge = 1 - smooth(9, 15, p.distance)
    const patch = 0.5 + 0.5 * noise(x * 0.07 + 5, z * 0.07)
    carpet.grass = Math.min(
      1,
      (0.34 + 0.4 * patch + 0.45 * verge) * (1 - 0.62 * under) * (1 - 0.42 * high * (1 - verge))
    )
    carpet.fern = (1 - high) * (0.16 * verge * patch + 0.5 * under * patch)
    carpet.leaves = (1 - high) * (0.12 + 0.75 * under)
    carpet.turn = Math.max(0, 0.16 + 0.4 * high + 0.5 * (patch - 0.45) + 0.12 * verge)
    return carpet
  }
}

/** Plants a few rows at a time. The last step returns the update. */
export function* woodland(root: T.Group, palette: Palette) {
  const size = 768,
    width = 1870
  const ao = contact(size, -610, -610, -width)
  const farRock = shard(false),
    nearRock = shard(true)
  const pose = new T.Object3D(),
    color = new T.Color(),
    up = new T.Vector3(0, 1, 0),
    normal = new T.Vector3(),
    lean = new T.Quaternion()
  const groups: Level[] = []
  function settle(
    mesh: T.InstancedMesh,
    range: number,
    far: T.BufferGeometry,
    near?: T.BufferGeometry,
    close = 48
  ) {
    mesh.computeBoundingBox()
    mesh.boundingSphere = mesh.boundingBox!.getBoundingSphere(new T.Sphere())
    mesh.receiveShadow = true
    root.add(mesh)
    groups.push({ mesh, range, far, near, close })
  }
  function stones(entries: number[]) {
    if (!entries.length) return
    const mesh = new T.InstancedMesh(farRock, palette.mica, entries.length / stride)
    mesh.name = 'Grohotiș'
    for (let j = 0; j < entries.length; j += stride) {
      pose.position.fromArray(entries, j)
      pose.scale.fromArray(entries, j + 3)
      ao.mark(entries[j], entries[j + 2], 1.04 * entries[j + 3] + 2.1, 109)
      pose.rotation.set(0.39 * hash(j, 3), entries[j + 6], 0.39 * hash(j, 4), 'YXZ')
      const nx = entries[j + 8],
        nz = entries[j + 9]
      if (nx || nz) pose.quaternion.premultiply(lean.setFromUnitVectors(up, normal.set(nx, 1, nz).normalize()))
      pose.updateMatrix()
      const k = entries[j + 7]
      mesh.setMatrixAt(j / stride, pose.matrix)
      mesh.setColorAt(j / stride, color.setRGB(0.86 + 0.26 * k, 0.87 + 0.23 * k, 0.85 + 0.15 * k))
    }
    settle(mesh, 621, farRock, nearRock)
  }
  yield
  const { plants, blocks } = yield* places()
  let plots = 0
  for (const plot of blocks.values()) {
    if (plots++ % 24 === 0) yield
    stones(plot)
  }
  // Undergrowth is drawn where the ground is shaded, so trees come first.
  for (const p of plants) {
    const low = p.height < 5
    ao.mark(p.x, p.z, low ? p.height * 0.55 + 0.5 : 0.36 * p.height + 2.4, low ? 86 : 132)
  }
  yield
  const cut = yield* roadside(free)
  const shapes = [0, 1, 2].map((v) => ({ near: outcrop(v, true), far: outcrop(v, false) }))
  yield
  const reefs = new Map<string, typeof cut>()
  for (const c of cut) {
    // One shape for each stretch of the road: small groups, one draw each.
    const id = `${Math.floor(c.x / 72)} ${Math.floor(c.z / 72)}`
    const list = reefs.get(id)
    if (list) list.push(c)
    else reefs.set(id, [c])
  }
  for (const list of reefs.values()) {
    const { near, far } = shapes[list[0].variant]
    const mesh = new T.InstancedMesh(far, palette.mica, list.length)
    mesh.name = 'Stîncă la marginea drumului'
    list.forEach((c, i) => {
      pose.position.set(c.x, c.y, c.z)
      pose.scale.set(c.size, c.height, c.size * 0.92)
      pose.rotation.set(c.pitch, c.yaw, c.pitch * 0.6, 'YXZ')
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
      mesh.setColorAt(i, color.setScalar(0.95 + 0.12 * hash(i, 77)))
      ao.mark(c.x, c.z, c.size * 1.3 + 1, 96)
    })
    settle(mesh, 460, far, near, 30)
  }
  yield
  const forest = yield* plantForest(root, plants, 'Pădure')
  const { image } = ao.tex
  const shadeAt = (x: number, z: number) => {
    const i = Math.floor(((-x - 610) / width) * size),
      j = Math.floor(((-z - 610) / width) * size)
    return i < 0 || j < 0 || i >= size || j >= size ? 0 : (image.data as Uint8Array)[i + j * size] / 255
  }
  const meadow = undergrowth(root, elevation, cover(shadeAt))
  ao.tex.needsUpdate = true
  palette.common.shade.value = ao.tex
  return (camera: T.PerspectiveCamera, quality: number) => {
    forest.update(camera, quality)
    meadow.update(camera, quality)
    const k = quality === 0 ? 0.68 : 1
    for (const { mesh, range, near, far, close } of groups) {
      const d = mesh.boundingBox!.distanceToPoint(camera.position)
      mesh.visible = d < range * k
      if (!mesh.visible) continue
      mesh.castShadow = range > 150 && d < (wideReach[quality] || 59)
      mesh.geometry = near && d < close * k ? near : far
    }
  }
}
