import * as T from 'three'
import { Locks, scalp } from '../locks.ts'

const { smoothstep: smooth, lerp } = T.MathUtils
const along = 6

/** Loose, wind-dried curls over Ilie's cropped hair. Every lock follows the
 * scalp away from the crown, lifts, and turns up at the tip. Locks below a
 * hat's brim come first, so headgear only has to shorten the draw range. */
export function curls(body: T.SkinnedMesh, weave: T.Texture) {
  const centre = new T.Vector3(0, 0.056, -0.002)
  const radius = scalp(body, centre)
  let seed = 19891
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const crown = new T.Vector3(0.12, 0.83, -0.5).normalize()
  const root = new T.Vector3(),
    flow = new T.Vector3(),
    side = new T.Vector3(),
    dir = new T.Vector3()
  const roots: { d: T.Vector3; r: number }[] = []
  const golden = Math.PI * (3 - Math.sqrt(5))
  const count = 480
  for (let i = 0; i < count; i++) {
    const y = 1 - 1.52 * ((i + 0.5) / count)
    const a = i * golden + 0.35 * (rand() - 0.5)
    const s = Math.sqrt(Math.max(0, 1 - y * y))
    const d = new T.Vector3(s * Math.sin(a), y, s * Math.cos(a))
    const r = radius(d)
    if (r) roots.push({ d, r })
  }
  roots.sort((a, b) => a.d.y - b.d.y)
  const locks = new Locks(centre)
  const dark = new T.Color(0x2a1c14),
    grey = new T.Color(0x857a6d),
    tint = new T.Color()
  let brim = 0
  for (const { d, r } of roots) {
    root.copy(d)
    const top = smooth(d.y, 0.25, 0.8),
      front = smooth(d.z, 0.25, 0.75),
      nape = 1 - smooth(d.y, -0.35, 0.12)
    // Hair falls away from the crown. The fringe is swept to his left.
    flow.copy(root).addScaledVector(crown, -root.dot(crown) - 0.18)
    flow.x += (0.85 + 0.4 * rand()) * front + 0.4 * (rand() - 0.5)
    flow.y += 0.62 * front * (1 - top) - 0.24 * (1 - front) * (1 - top)
    flow.z += 0.3 * (rand() - 0.5)
    flow.addScaledVector(root, -flow.dot(root)).normalize()
    side.crossVectors(root, flow)
    let length = (0.034 + 0.026 * rand()) * (1 + 0.24 * top - 0.2 * nape)
    // Stop just past the hairline. A curl may brush the forehead or the
    // collar, but the eyes and ears stay clear.
    const spare = 0.004 + (0.011 + 0.012 * nape) * rand()
    for (let reach = 0.004; reach < length; reach += 0.004) {
      dir
        .copy(root)
        .multiplyScalar(Math.cos(reach / r))
        .addScaledVector(flow, Math.sin(reach / r))
      if (radius(dir)) continue
      length = reach < 0.01 && front > 0.4 ? 0 : Math.min(length, Math.max(0.014, reach + spare))
      break
    }
    if (!length) continue
    const lift = (0.006 + 0.013 * rand()) * (0.5 + 0.8 * top + 0.35 * front)
    const swing = (rand() - 0.5) * 0.02
    const wave = (0.004 + 0.004 * rand()) * (rand() < 0.5 ? -1 : 1)
    const phase = rand() * 1.6
    const flick = (0.005 + 0.013 * rand()) * (0.8 + 0.5 * nape)
    const half = (0.0056 + 0.0048 * rand()) * (1 + 0.22 * top)
    const temple = smooth(Math.abs(d.x), 0.66, 0.86) * smooth(d.z, -0.12, 0.25) * (1 - smooth(d.y, 0.3, 0.55))
    tint.copy(dark).lerp(grey, rand() < 0.75 * temple ? 0.14 + 0.22 * rand() : 0.05 * rand())
    const shade = 0.78 + 0.44 * rand()
    const path = Array.from({ length: along + 1 }, (_, j) => {
      const s = j / along
      const turn = (length * s) / r
      dir
        .copy(root)
        .multiplyScalar(Math.cos(turn))
        .addScaledVector(flow, Math.sin(turn))
        .addScaledVector(side, (swing * s + wave * Math.sin(s * 5.1 + phase) * Math.min(1, s * 3)) / r)
        .normalize()
      const ground = radius(dir) || r
      const height = -0.003 + lift * Math.sin(Math.min(1, s * 1.18) * Math.PI * 0.86) + flick * s ** 4
      return dir.multiplyScalar(lerp(r, ground, Math.min(1, s * 2)) + height).clone()
    })
    const taper = (s: number) => (0.42 + 0.58 * smooth(s, 0, 0.3)) * Math.sqrt(Math.max(0.006, 1 - s ** 2.6))
    locks.add({ path, half, taper, tint, shade, phase })
    if (d.y < 0.3) brim = locks.length
  }
  const total = locks.length
  const { mesh, sway } = locks.build('Ilie · curls', weave)
  return {
    mesh,
    sway,
    /** Tuck everything above the brim under a cap or helmet. */
    cover(hat: boolean) {
      mesh.geometry.setDrawRange(0, hat ? brim : total)
    },
  }
}
