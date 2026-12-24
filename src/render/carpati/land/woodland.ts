import { contact } from './contact.ts'
import * as T from 'three'
import {
  nearestPass,
  passAt,
  passDepth,
  passLength,
  terraces,
  trailStop,
  tunnel,
} from '../../../carpati/terrain.ts'
import { bedrock, hash, noise, padDistance } from '../../../carpati/terrain/field.ts'
import { smooth } from '../../../carpati/terrain/shore.ts'
import { firs } from './spruce.ts'
import { clump, shard } from './scree.ts'
import type { Palette } from './paint.ts'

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

/** Each plant or rock is a run of ten numbers: position, scale, yaw, tint and
 * the x and z of the ground's normal where it should lie along the slope. */
type Grove = { pines: number[]; blocks: number[]; grasses: number[] }
const stride = 10
type Level = { mesh: T.InstancedMesh; range: number; far: T.BufferGeometry; near?: T.BufferGeometry }

function* places() {
  const cells = new Map<number, Grove>()
  function cell(x: number, z: number) {
    const n = Math.floor(-x / 234) + 16 * Math.floor(-z / 234)
    let q = cells.get(n)
    if (!q) cells.set(n, (q = { pines: [], blocks: [], grasses: [] }))
    return q
  }
  // Irregular groves thin out on bare scree and in the wet valley floors.
  // The final few metres on each approach are denser to give the road a
  // soft verge and a natural rhythm of sun and shade.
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
      const steep = smooth(0.41, 1.15, Math.abs(dx) + Math.abs(dz))
      const f = (1 - smooth(104, 188, y + 22 * grow + 9 * density)) * (1 - steep)
      if (f > 0.008 && grow < 0.12 + 1.32 * density + 0.63 * f - 1.11 * (1 - f) && y > 1 && d > 14) {
        const height = (12.9 + 6.9 * place + 2.6 * hash(i + 55, j + 1)) * (0.42 + 0.58 * f)
        const w = height * (0.387 + 0.103 * hash(i - 42, j + 201))
        if (d > w * 0.6 + 10.2) {
          const color = hash(i + 753, j - 78)
          cell(x, z).pines.push(
            x,
            y - Math.min(2.8, 0.12 * height),
            z,
            w,
            height,
            w,
            Math.PI * hash(j, i * 3),
            color,
            0,
            0
          )
        }
      } else if (y > 4 && grow > 0.76 - 0.17 * smooth(110, 262, y) + density * 0.49 - 0.13 * steep) {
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
        cell(x, z).blocks.push(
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
  for (let s = 231; s < passLength - 225; s += 3.14) {
    if (s > tunnel.start - 62 && s < tunnel.end + 62) continue
    for (const d of [-1, 1]) {
      const v = hash(Math.floor(s), 75 * d)
      if (v < -0.28) continue
      const r = 10.14 + (v + 0.28) * 3.54
      const p = passAt(s + hash(Math.floor(s), d * 13) * 0.94, d * r)
      if (!free(p.x, p.z, 0.55)) continue
      const h = bedrock(p.x, p.z, nearestPass(p.x, p.z))
      if (Math.abs(p.y - h) > 1.86) continue
      const k = hash(d * 212, Math.floor(s))
      const y = 0.7 + 0.41 * k
      if (k < -0.601) {
        const f = hash(Math.floor(s), d * 811) * 0.46 + 0.76
        cell(p.x, p.z).blocks.push(p.x, h - f * 0.31, p.z, f * 1.3, f * 0.93, f * 0.61, p.yaw, k, 0, 0)
      } else {
        cell(p.x, p.z).grasses.push(p.x, h - 0.025, p.z, 1.76, y, 1.36, p.yaw + 2.8 * k, v, 0, 0)
      }
    }
  }
  return cells
}
/** Plants a few rows at a time. The last step returns the update. */
export function* woodland(root: T.Group, palette: Palette) {
  const ao = contact(768, -610, -610, -1870)
  const spruce = firs(),
    farRock = shard(false),
    nearRock = shard(true),
    flowers = clump()
  const stalk = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const tree = new T.Object3D(),
    color = new T.Color(),
    up = new T.Vector3(0, 1, 0),
    normal = new T.Vector3(),
    lean = new T.Quaternion()
  const groups: Level[] = []
  function plant(
    species: string,
    entries: number[],
    material: T.Material,
    range: number,
    far: T.BufferGeometry,
    near?: T.BufferGeometry
  ) {
    if (!entries.length) return
    const mesh = new T.InstancedMesh(far, material, entries.length / stride)
    mesh.name = species
    for (let j = 0; j < entries.length; j += stride) {
      tree.position.fromArray(entries, j)
      tree.scale.fromArray(entries, j + 3)
      if (material !== stalk) {
        const canopy = material === spruce.material
        ao.mark(entries[j], entries[j + 2], (canopy ? 1.43 : 1.04) * entries[j + 3] + 2.1, canopy ? 138 : 109)
      }
      const rake = material === palette.mica ? 0.39 : 0.018
      tree.rotation.set(rake * hash(j, 3), entries[j + 6], rake * hash(j, 4), 'YXZ')
      const nx = entries[j + 8],
        nz = entries[j + 9]
      if (nx || nz) tree.quaternion.premultiply(lean.setFromUnitVectors(up, normal.set(nx, 1, nz).normalize()))
      tree.updateMatrix()
      const k = entries[j + 7]
      const c =
        material === spruce.material
          ? color.setRGB(1.09 + k * 0.38, 1.12 + k * 0.124, 1.04 - k * 0.23)
          : color.setRGB(0.86 + 0.26 * k, 0.87 + 0.23 * k, 0.85 + 0.15 * k)
      mesh.setMatrixAt(j / stride, tree.matrix)
      mesh.setColorAt(j / stride, c)
    }
    mesh.computeBoundingBox()
    mesh.boundingSphere = mesh.boundingBox!.getBoundingSphere(new T.Sphere())
    mesh.receiveShadow = true
    root.add(mesh)
    groups.push({ mesh, range, far, near })
  }
  yield
  let plots = 0
  for (const plot of (yield* places()).values()) {
    if (plots++ % 24 === 0) yield
    plant('Pădure / molid', plot.pines, spruce.material, 1260, spruce.far, spruce.near)
    plant('Grohotiș', plot.blocks, palette.mica, 621, farRock, nearRock)
    plant('Pajiște', plot.grasses, stalk, 126, flowers)
  }
  ao.tex.needsUpdate = true
  palette.common.shade.value = ao.tex
  return (camera: T.PerspectiveCamera, quality: number) => {
    const k = quality === 0 ? 0.68 : 1
    for (const { mesh, range, near, far } of groups) {
      const d = mesh.boundingBox!.distanceToPoint(camera.position)
      mesh.visible = d < range * k
      if (!mesh.visible) continue
      mesh.castShadow = d < 59 && range > 150
      mesh.geometry = near && d < 48 * k ? near : far
    }
  }
}
