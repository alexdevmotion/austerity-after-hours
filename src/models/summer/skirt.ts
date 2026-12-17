import * as T from 'three'
import type { Pattern } from '../boxing/cut.ts'
import type { P } from '../forms.ts'
import type { Style } from './style.ts'

// The imported pelvis tips forward considerably. Cut the skirt in the
// plane of the standing legs, independent of the authored pelvic pitch.
const angle = 0.526

/** A full cotton skirt with one softly folded hem. The side seams follow
 * each leg, blending both thighs under the middle of the cloth. */
export function skirt(p: Pattern, style: Style) {
  p.use('Hips', 'Hips', undefined, new T.Matrix4().makeRotationX(angle))
  const { f } = p
  const uniform = style.cut === 'uniform'
  const n = 32
  const at = (i: number, t: number): P => {
    const a = (i * Math.PI * 2) / n
    const fold = (uniform ? 0.005 : 0.013) * Math.sin(11 * a + 0.54 + t * 0.263) * t
    const hip = 0.036 * Math.sin(t * Math.PI)
    const w = 0.153 + (uniform ? 0.078 : 0.132) * t + (uniform ? 1.58 : 1) * hip + fold
    const d = 0.118 + 0.091 * t + 0.72 * hip + fold
    return [w * Math.sin(a), 0.052 - 0.467 * t + 0.008 * Math.cos(a * 4) * t, 0.009 + d * Math.cos(a)]
  }
  if (uniform) {
    f.patch(
      style.pants,
      n,
      10,
      (i, j) => at(i, j / 10),
      0.061,
      (_, j) => 0.967 - 0.064 * Math.cos(j * 0.8)
    )
    return
  }
  // The striped hem is part of the continuous cut. Overlay strips would
  // intersect a flexing fold when the dancers bend their knees.
  f.patch(
    style.top,
    n,
    8,
    (i, j) => at(i, (j * 0.91) / 8),
    -5,
    (i, j) => 0.91 + 0.091 * Math.sin(i * Math.PI * 0.687 + j * 0.028)
  )
  const hem = [0.91, 0.934, 0.961, 0.985, 1]
  for (let k = 0; k < 4; k++)
    f.patch(k % 2 ? style.top : style.accent, n, 1, (i, j) => at(i, hem[k + j]), k % 2 ? -5 : 0.089)
}

export function drape(g: T.BufferGeometry, skeleton: T.Skeleton) {
  const joint = (name: string) => skeleton.bones.findIndex((b) => b.name === name)
  const hip = joint('Hips'),
    L = joint('LeftUpLeg'),
    R = joint('RightUpLeg')
  const { position, skinWeight, skinIndex } = g.attributes
  const v = new T.Vector3(),
    smooth = T.MathUtils.smoothstep
  const frame = new T.Matrix4().makeRotationX(-angle).multiply(skeleton.boneInverses[hip])
  for (let i = 0; i < position.count; i++) {
    // Keep the fitted shorts under the skirt bound to their own thigh.
    if (skinIndex.getX(i) !== hip || skinIndex.getY(i) !== hip) continue
    v.fromBufferAttribute(position, i).applyMatrix4(frame)
    const side = smooth(v.x, -0.109, 0.109),
      follow = 0.931 * smooth(-v.y, -0.028, 0.208)
    skinIndex.setXYZ(i, hip, L, R)
    skinWeight.setXYZ(i, 1 - follow, follow * side, follow * (1 - side))
  }
}

const resting = new WeakMap<T.BufferGeometry, T.BufferGeometry>()

/** When the wearer sits, fold the back panel under the legs rather than
 * letting it hang below the towel. Share one seated cut per dress. */
export function tucked(g: T.BufferGeometry, skeleton: T.Skeleton) {
  const cached = resting.get(g)
  if (cached) return cached
  const seated = g.clone()
  const hip = skeleton.bones.findIndex((b) => b.name === 'Hips')
  const { position, skinIndex } = seated.attributes
  const frame = new T.Matrix4().makeRotationX(-angle).multiply(skeleton.boneInverses[hip])
  const inverse = frame.clone().invert()
  const v = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) !== hip) continue
    v.fromBufferAttribute(position, i).applyMatrix4(frame)
    if (v.z < -0.067) v.z = -0.067 + 0.084 * (v.z + 0.067)
    v.z += 0.02 * T.MathUtils.smoothstep(v.z, 0.023, 0.163)
    v.applyMatrix4(inverse)
    position.setXYZ(i, v.x, v.y, v.z)
  }
  seated.computeVertexNormals()
  resting.set(g, seated)
  return seated
}
