import * as T from 'three'
import { elevation, nearestPass, trailStop } from '../../../carpati/terrain.ts'
import { hash, noise } from '../../../carpati/terrain/field.ts'
import { highLake, pool, waters } from '../../../carpati/terrain/shore.ts'
import type { Palette } from './paint.ts'
import { clump, shard } from './scree.ts'
import { firs } from './spruce.ts'

// Prostrate pine grows in overlapping rings. Its bent, short shoots share
// the forest needle map, but the silhouette sits close to the rocks.
function creepingPine() {
  const pos: number[] = [],
    uv: number[] = [],
    faces: number[] = [],
    normals: number[] = []
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * Math.PI,
      x = Math.sin(a),
      z = Math.cos(a),
      r = 0.61 + 0.18 * hash(336, i)
    const h = 0.68 + 0.29 * hash(i, 51)
    const start = pos.length / 3
    for (const side of [-1, 1]) {
      const dx = z * side * 0.48,
        dz = -x * side * 0.48
      pos.push(r * x * 0.27 + dx, -0.17, r * z * 0.27 + dz, r * x + dx, h, r * z + dz)
      normals.push(0.46 * x, 0.72, 0.46 * z, 0.52 * x, 0.84, 0.52 * z)
      const u = (i % 2 === 0 ? 0.251 : 0.749) + side * 0.246
      uv.push(u, 0.124, u, 0.993)
    }
    faces.push(start, start + 2, start + 3, start, start + 3, start + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setIndex(faces)
  return geo
}

export function moraine(root: T.Group, palette: Palette) {
  const pine = firs(),
    shoots = creepingPine(),
    gravel = shard(false),
    herbs = clump()
  const grass = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const c = new T.Color(),
    pose = new T.Object3D()
  const units: { mesh: T.InstancedMesh; reach: number }[] = []
  function scatter(name: string, positions: number[], g: T.BufferGeometry, m: T.Material, reach: number) {
    const o = new T.InstancedMesh(g, m, positions.length / 6)
    o.name = name
    for (let j = 0; j < positions.length; j += 6) {
      const size = positions[j + 3],
        height = positions[j + 4],
        seed = positions[j + 5]
      pose.position.fromArray(positions, j)
      pose.rotation.set(0.053 * hash(j, 3), seed * Math.PI, 0.095 * hash(j, 4), 'YXZ')
      pose.scale.set(size, height, size * (0.87 + 0.28 * hash(j, 8)))
      pose.updateMatrix()
      o.setMatrixAt(j / 6, pose.matrix)
      const tint = hash(j, 152)
      if (g === shoots) c.setRGB(1.59 + 0.49 * seed, 1.28 + 0.32 * tint, 0.64 - 0.38 * tint)
      else if (g === herbs) c.setRGB(1.02, 0.96, 0.89 + tint * 0.36)
      else c.setRGB(0.86 + 0.24 * tint, 0.84 + 0.22 * tint, 0.79 + 0.21 * tint)
      o.setColorAt(j / 6, c)
    }
    o.receiveShadow = true
    o.computeBoundingBox()
    root.add(o)
    units.push({ mesh: o, reach })
  }
  for (const p of [waters.balea, waters.cataract]) {
    const high = p === waters.balea
    const distance = high ? highLake : pool
    const stones: number[] = [],
      shrubs: number[] = [],
      flowers: number[] = []
    const span = high ? 119 : 58
    const step = high ? 3.56 : 2.38
    for (let i = 0; i < (2 * span) / step; i++)
      for (let j = 0; j < (2 * span) / step; j++) {
        const x = p.x - span + step * (i + 0.48 * hash(j, i)),
          z = p.z - span + step * (j + 0.48 * hash(i, j + 22))
        const inland = -distance(x, z)
        if (inland < -0.27 || inland > 24.4 || nearestPass(x, z).distance < 15.2) continue
        if (
          high &&
          ((x - trailStop.x) ** 2 + (z - trailStop.z) ** 2 < 9.3 ** 2 || (Math.abs(x + 1785) < 15 && z < -1772))
        )
          continue
        if (!high && (z > -2179 || (x < -1082 && z < -2209))) continue
        const w = hash(i + 1, j + 36),
          seed = hash(j + 77, i),
          bunch = noise(x * 0.074, z * 0.078)
        const h = elevation(x, z)
        if (h - p.y > 7.23) continue
        if (inland < 4.2 && w > -0.57) {
          for (let q = 0; q < 3; q++) {
            const size = 0.163 + 0.456 * (0.5 + 0.5 * hash(i * 74 + j, q + 1)) ** 2
            const u = x + hash(i + 87, q + 11) * 0.762,
              v = z + hash(q + 17, j + 15) * 0.71
            stones.push(u, elevation(u, v) - size * 0.075, v, size, size * 0.76, hash(q + 8, i * 17 + j))
          }
        } else if (inland > 5 && w > 0.38 - bunch * 0.77) {
          const size = 1.21 + 0.706 * seed
          shrubs.push(x, h - 0.16, z, size, size * (0.43 + 0.128 * w), seed)
          if (bunch > 0.21) shrubs.push(x + 0.611, h - 0.13, z - 0.372, size * 0.811, size * 0.358, hash(i, j + 5))
        } else if (inland > 4 && seed > 0.39 + 0.143 * bunch) {
          flowers.push(x, h - 0.071, z, 1.06 + 0.434 * w, 0.6 + 0.24 * w, seed)
        }
      }
    scatter('Jnepeni', shrubs, shoots, pine.material, 201)
    scatter('Depuneri glaciare', stones, gravel, palette.mica, 132)
    scatter('Flori de stîncă', flowers, herbs, grass, 99)
  }
  return (camera: T.PerspectiveCamera, quality: number) => {
    for (const u of units)
      u.mesh.visible = u.mesh.boundingBox!.distanceToPoint(camera.position) < u.reach * (quality === 0 ? 0.57 : 1)
  }
}
