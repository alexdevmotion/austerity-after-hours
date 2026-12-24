import * as T from 'three'
import { arch, nearestPass, passAt, passLength, tunnel } from '../../../carpati/terrain.ts'
import { bedrock, hash, noise, viaducts } from '../../../carpati/terrain/field.ts'
import { smooth } from '../../../carpati/terrain/shore.ts'

/** A shoulder of bedded schist: a block broken along random planes, then
 * stepped where the softer beds have weathered back. About two units wide
 * and one and a half high, with its foot well below the origin. */
export function outcrop(variant: number, fine: boolean) {
  const g = new T.IcosahedronGeometry(1, fine ? 7 : 3)
  // Welding the facets lets the light run over the breaks without a seam.
  const raw = g.getAttribute('position')
  const seen = new Map<string, number>()
  const points: T.Vector3[] = [],
    index: number[] = []
  for (let i = 0; i < raw.count; i++) {
    const p = new T.Vector3().fromBufferAttribute(raw, i)
    const key = p
      .toArray()
      .map((v) => Math.round(v * 4096))
      .join()
    let k = seen.get(key)
    if (k === undefined) {
      seen.set(key, (k = points.length))
      points.push(p)
    }
    index.push(k)
  }
  const planes = Array.from({ length: 17 }, (_, k) => {
    const n = new T.Vector3(
      hash(k, variant * 7 + 3),
      hash(k + 40, variant * 7 + 5) * 0.62 + 0.12,
      hash(k + 80, variant * 7 + 9)
    ).normalize()
    return { n, far: 0.62 + 0.3 * (0.5 + 0.5 * hash(k + 120, variant)) }
  })
  const bed = new T.Vector3(0.3 + 0.12 * variant, 0.93, -0.2).normalize()
  const position = new Float32Array(points.length * 3),
    color = new Float32Array(points.length * 3)
  points.forEach((d, i) => {
    let reach = 1.12
    for (const { n, far } of planes) {
      const face = d.dot(n)
      if (face > 0.05) reach = Math.min(reach, far / face)
    }
    const p = d.clone().multiplyScalar(reach)
    p.x *= 1.22
    p.y *= 0.98
    // Hard beds stand out as ribs, soft ones are undercut.
    const at = p.dot(bed) * 5.4 + noise(p.x * 1.7 + variant * 9, p.z * 1.7) * 1.1
    const step = at - Math.floor(at)
    const rib = smooth(0, 0.22, step) - smooth(0.7, 1, step)
    const hard = 0.5 + 0.5 * hash(Math.floor(at) + 31, variant)
    const crumble = noise(p.x * 4.1 + 7, p.y * 4.1 + p.z * 3.7 + variant * 5)
    p.multiplyScalar(1 + (0.05 + 0.1 * hard) * (rib - 0.6) + 0.035 * crumble)
    p.toArray(position, i * 3)
    const light = (0.42 + 0.58 * smooth(-0.35, 0.35, p.y)) * (0.74 + 0.3 * rib)
    color.fill(light, i * 3, i * 3 + 3)
  })
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.BufferAttribute(position, 3))
  out.setAttribute('color', new T.BufferAttribute(color, 3))
  out.setIndex(index)
  out.computeVertexNormals()
  out.computeBoundingSphere()
  g.dispose()
  return out
}

export interface Crag {
  variant: number
  x: number
  y: number
  z: number
  size: number
  height: number
  yaw: number
  /** Downhill lean, towards the road. */
  pitch: number
}
const spans = [tunnel, arch, ...viaducts]
/** Rock ribs along the cuts of the road, always behind the ditch. */
export function* roadside(free: (x: number, z: number, r: number) => boolean) {
  const found: Crag[] = []
  let done = 0
  for (let s = 240; s < passLength - 240; s += 4.7) {
    if (++done % 160 === 0) yield found
    if (spans.some((t) => s > t.start - 34 && s < t.end + 34)) continue
    for (const side of [-1, 1]) {
      const seed = hash(Math.round(s * 10), side * 71)
      const run = 0.5 + 0.5 * noise(s * 0.021, side * 9)
      const p = passAt(s, side * 12)
      const near = passAt(s, side * 13),
        back = passAt(s, side * 21)
      const y0 = bedrock(near.x, near.z, nearestPass(near.x, near.z)),
        y1 = bedrock(back.x, back.z, nearestPass(back.x, back.z))
      const cut = (y1 - y0) / 8
      // Only where the hill is cut, in runs with grass between them.
      if (cut < 0.42 || seed * 0.35 + run + 0.35 * smooth(0.5, 1.4, cut) < 0.62) continue
      const size =
        (1.5 + 2.4 * smooth(0.4, 1.5, cut)) * (0.72 + 0.4 * (0.5 + 0.5 * hash(Math.round(s * 7), side + 3)))
      const off = 11.1 + size * 0.96 + 1.6 * (0.5 + 0.5 * hash(Math.round(s * 5), side + 9))
      const c = passAt(s, side * off)
      if (!free(c.x, c.z, size * 1.15) || nearestPass(c.x, c.z).distance < off - 0.4) continue
      const y = bedrock(c.x, c.z, nearestPass(c.x, c.z))
      found.push({
        variant: Math.floor((0.5 + 0.5 * seed) * 2.999),
        x: c.x,
        y: y - size * 0.1,
        z: c.z,
        size,
        height: size * (0.85 + 0.45 * smooth(0.5, 1.6, cut) + 0.16 * seed),
        yaw: p.yaw + Math.PI / 2 + seed * 0.7,
        pitch: 0.16 * seed,
      })
    }
  }
  return found
}
