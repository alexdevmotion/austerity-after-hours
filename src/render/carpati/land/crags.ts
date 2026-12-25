import * as T from 'three'
import { hash, noise } from '../../../carpati/terrain/field.ts'
import { smooth } from '../../../carpati/terrain/shore.ts'

/** How many times its own height an outcrop goes into the hill. */
const foot = 2.6

/** A shoulder of bedded schist: a block broken along random planes, then
 * stepped where the softer beds have weathered back. About two units wide
 * and one and a half high. Below the origin it does not close like a ball but
 * goes on down as a pillar: on a steep cut the downhill side is all foot. */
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
    // Below ground the same planes go on and lean back into the hill, so the
    // foot is broader than the head and its edges do not fall in one line.
    const sunk = d.y < 0 ? -d.y : 0
    if (sunk) d = new T.Vector3(d.x || 1e-6, 0, d.z).normalize()
    let reach = 1.12 + 0.26 * sunk
    for (const { n, far } of planes) {
      const face = d.dot(n)
      if (face > 0.05) reach = Math.min(reach, (far + 0.45 * Math.abs(n.y) * sunk * foot) / face)
    }
    const p = d.clone().multiplyScalar(reach)
    p.x *= 1.22
    p.y *= 0.98
    if (sunk) p.multiplyScalar(Math.sqrt(1 - sunk ** 6)).setY(-sunk * foot)
    // Hard beds stand out as ribs, soft ones are undercut.
    const at = p.dot(bed) * 5.4 + noise(p.x * 1.7 + variant * 9, p.z * 1.7) * 1.1
    const step = at - Math.floor(at)
    const rib = smooth(0, 0.22, step) - smooth(0.7, 1, step)
    const hard = 0.5 + 0.5 * hash(Math.floor(at) + 31, variant)
    const crumble = noise(p.x * 4.1 + 7, p.y * 4.1 + p.z * 3.7 + variant * 5)
    p.multiplyScalar(1 + (0.05 + 0.1 * hard) * (rib - 0.6) + 0.035 * crumble)
    p.toArray(position, i * 3)
    const light = (0.66 + 0.34 * smooth(-1.1, 0.35, p.y)) * (0.74 + 0.3 * rib)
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
