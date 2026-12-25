import * as T from 'three'
import { arch, nearestPass, passDepth, trailStop, tunnel } from '../../../carpati/terrain.ts'
import { elevation, hash, noise, padDistance, viaducts } from '../../../carpati/terrain/field.ts'
import { smooth } from '../../../carpati/terrain/shore.ts'
import { plantForest, undergrowth, type Cover } from '../../flora/index.ts'
import { crags, grove, hedge, rows, stops, youngTrees, type Crag } from '../../../carpati/planting.ts'
import { saplings } from '../cabins/forecourts.ts'
import { wideReach } from '../../air-shadow.ts'
import { contact } from './contact.ts'
import { outcrop } from './crags.ts'
import { trailDistance } from './meadow.ts'
import type { Palette } from './paint.ts'
import { shard } from './scree.ts'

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

function* places() {
  const plants = saplings()
  const blocks = new Map<number, number[]>()
  // Irregular groves thin out on bare scree and in the wet valley floors.
  for (let i = 0; i < rows; i++) {
    if (i % 12 === 11) yield
    for (let j = 0; j < rows; j++) {
      const p = grove(i, j)
      if (!p) continue
      if (!Array.isArray(p)) {
        plants.push(p)
        continue
      }
      const n = Math.floor(-p[0] / 234) + 16 * Math.floor(-p[2] / 234)
      const q = blocks.get(n)
      if (q) q.push(...p)
      else blocks.set(n, p)
    }
  }
  yield
  yield* hedge(plants)
  yield
  plants.push(...youngTrees())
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

/** How far a block lies down on its slope. Flat on it, it would lean out over the drop. */
const settled = 0.45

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
      if (nx || nz)
        pose.quaternion.premultiply(
          lean.setFromUnitVectors(up, normal.set(nx * settled, 1, nz * settled).normalize())
        )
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
  const cut = crags()
  const shapes = [0, 1, 2].map((v) => ({ near: outcrop(v, true), far: outcrop(v, false) }))
  yield
  const reefs = new Map<string, Crag[]>()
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
