import * as T from 'three'
import { boundingSphere, vertexNormals } from '../../mesh-math.ts'
import { divide } from './divide.ts'
import { lakes } from './water.ts'
import { nearestPass, terraces } from '../../../carpati/terrain.ts'
import { bedrock, elevation, padDistance } from '../../../carpati/terrain/field.ts'
import type { Palette } from './paint.ts'

const cell = 110
const aprons = Object.values(terraces).map((p) => ({ ...p, cos: Math.cos(p.yaw), sin: Math.sin(p.yaw) }))
function patch(u: number, v: number, step: number, atlas?: Uint8Array, size = 1) {
  const N = (size * cell) / step,
    n = N + 1
  const count = n * n
  const vertices = new Float32Array((count + 8 * n) * 3)
  const faces: number[] = []
  const put = (i: number, x: number, y: number, z: number) => {
    vertices[i * 3] = x
    vertices[i * 3 + 1] = y
    vertices[i * 3 + 2] = z
  }
  function seam(i: number, j: number, n1: number, n2: number) {
    faces.push(i, j, n2, i, n2, n1)
  }
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const k = i + n * j,
        x = -u - i * step,
        z = -v - j * step,
        p = nearestPass(x, z)
      let h = bedrock(x, z, p)
      // Below the pavement the earth is excavated. At lower detail levels
      // widen that cavity to prevent a diagonal face from piercing the road.
      if (p.distance < 8 + step * 0.77) h = Math.min(h, p.y - (step <= 2.5 ? 0.046 : 0.12 + step * 0.056))
      for (const t of aprons) {
        if (Math.abs(x - t.x) > 168 || Math.abs(z - t.z) > 168) continue
        const d = padDistance(x, z, t)
        if (d < 0.67 * step) h = Math.min(h, t.y - (d > 1.3 || step <= 2.5 ? 0.048 : step * 0.09))
      }
      put(k, x, h, z)
      if (atlas) atlas[(-x - 610) / 10 + 188 * ((-z - 610) / 10)] = Math.max(0, Math.min(255, Math.round(h / 2)))
      if (i && j) {
        const a = k - 1 - n,
          b = k - n,
          c = k - 1
        if (Math.abs(vertices[a * 3 + 1] - h) < Math.abs(vertices[b * 3 + 1] - vertices[c * 3 + 1]))
          faces.push(a, c, k, a, k, b)
        else faces.push(a, c, b, c, k, b)
      }
    }
  // Skirts bridge unequal tessellation while a closer strip is streamed.
  for (let e = 0; e < 4; e++) {
    const first = [0, N, count - 1, count - n][e],
      stride = [1, n, -1, -n][e]
    for (let i = 0; i < n; i++) {
      const k = first + i * stride,
        b = count + e * n + i
      put(b, vertices[3 * k], vertices[3 * k + 1] - Math.min(26, step * 2.7), vertices[3 * k + 2])
      const top = b + 4 * n
      put(top, vertices[3 * k], vertices[3 * k + 1], vertices[3 * k + 2])
      if (i) seam(top - 1, top, b - 1, b)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(vertices, 3))
  g.setIndex(faces)
  vertexNormals(g)
  boundingSphere(g)
  return g
}

/** Lays the ground a row at a time. The last step returns the update for streaming detail. */
export function* mountains(root: T.Group, palette: Palette) {
  divide(root, palette.horizon)
  yield
  const tiles: {
    x: number
    z: number
    mesh: T.Mesh
    u: number
    v: number
    level: number
    gi: T.BufferGeometry[]
  }[] = []
  const atlas = new Uint8Array(188 * 188)
  const farGroups: T.Mesh[] = []
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const u = 610 + i * cell * 2,
        v = 610 + j * cell * 2
      const base = patch(u, v, 20, undefined, 2)
      const mesh = new T.Mesh(base, palette.land)
      mesh.name = 'Făgăraș / versant ' + i + '·' + j
      farGroups.push(mesh)
      root.add(mesh)
      if (j % 4 === 3) yield
    }
  for (let k = 0; k < 17; k++) {
    for (let l = 0; l < 17; l++) {
      const u = 610 + k * cell,
        v = 610 + l * cell
      const base = patch(u, v, 10, atlas),
        mesh = new T.Mesh(base, palette.land)
      mesh.name = 'Făgăraș / ' + k + '·' + l
      mesh.receiveShadow = true
      root.add(mesh)
      tiles.push({ mesh, x: -u - cell * 0.5, z: -v - cell * 0.5, u, v, level: 0, gi: [base] })
    }
    yield
  }
  lakes(root, palette, atlas)
  yield
  let px = Infinity,
    pz = Infinity,
    last = -1,
    tail = 0
  return function update(camera: T.PerspectiveCamera, quality: number) {
    const { x, z } = camera.position
    if (!tail && Math.abs(px - x) + Math.abs(pz - z) < 9.5 && last === quality) return
    const first = !Number.isFinite(px)
    px = x
    pz = z
    last = quality
    tail = 0
    let budget = first ? 24 : 5
    const fine = quality === 0 ? 118 : 160,
      middle = quality === 0 ? 267 : 389
    const far = quality === 0 ? 1550 : 2100
    const transition = quality === 0 ? 494 : 681
    // The road uses the exact strip above. On an open footpath refine
    // just the patch at eye level, without rebuilding a walking mesh per step.
    const hiking =
      quality > 0 &&
      Math.abs(camera.position.y - elevation(x, z)) < 8 &&
      nearestPass(x, z).distance > 8.5 &&
      !aprons.some((p) => padDistance(x, z, p) < 1)
    for (const g of farGroups) {
      const m = g.geometry.boundingSphere!.center
      const d = (m.x - x) ** 2 + (m.z - z) ** 2
      g.visible = d >= transition * transition && d < (far + 76) ** 2
    }
    for (const t of tiles) {
      const d = (t.x - x) ** 2 + (t.z - z) ** 2
      const a = Math.floor((t.u - 610) / (cell * 2)),
        b = Math.floor((t.v - 610) / (cell * 2))
      t.mesh.visible = d < far * far && !(a < 8 && b < 8 && farGroups[8 * a + b].visible)
      const feet = hiking && Math.max(Math.abs(t.x - x), Math.abs(t.z - z)) < cell * 0.5 + 7
      const wanted = feet ? 3 : d < fine * fine ? 2 : d < middle * middle ? 1 : 0
      if (wanted === t.level) continue
      if (!t.gi[wanted]) {
        if (d > 112 ** 2 && budget <= 0) {
          tail++
          continue
        }
        t.gi[wanted] = patch(t.u, t.v, wanted === 3 ? 1.25 : wanted === 2 ? 2.5 : 5)
        budget--
      }
      t.mesh.geometry = t.gi[wanted]
      t.level = wanted
      // A complete circuit should never leave hundreds of unused high-res
      // tiles resident. Keep only the coarse mesh of a retired patch.
      if (!wanted) {
        for (const g of t.gi.slice(1)) g?.dispose()
        t.gi.length = 1
      }
    }
  }
}
