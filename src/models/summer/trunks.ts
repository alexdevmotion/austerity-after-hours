import { MathUtils, Vector3 } from 'three'
import type { Pattern } from '../boxing/cut.ts'
import { legTrim } from '../boxing/limbs.ts'
import type { P } from '../forms.ts'

/** One continuous piece from half of the waistband to a leg opening.
 * Front and back turn into the same curved inseam on both legs. A `slim`
 * below 1 narrows the leg from the front, for running shorts. */
export function trunks(p: Pattern, side: string, striped: boolean, slim = 1) {
  const { f, colour: c } = p
  const hips = p.at('Spine2', 'Hips')
  const up = side + 'UpLeg',
    sign = side === 'Left' ? 1 : -1
  const drop = p.at(up, side + 'Leg').y * c.hem
  const toLeg = p.frame(up, 'Spine2'),
    fromLeg = p.frame('Spine2', up)
  const v = new Vector3()
  const { smoothstep: smooth, lerp } = MathUtils
  const female = p.name === 'Vera'
  const waist = c.width * (female ? 0.154 : 0.168) + 0.013
  const depth = c.body * (female ? 0.118 : 0.134) + 0.012
  const w = 0.109 * c.leg * slim,
    d = 0.119 * c.leg
  const frame = p.frame('Hips', 'Spine2')
  const follow = (pos: Vector3) => {
    const y = v.copy(pos).applyMatrix4(toLeg).y
    const hem = drop - 0.051
    return smooth(y, -0.008, hem) * Math.max(smooth(Math.abs(pos.x), 0, 0.072), smooth(y, 0.084, hem))
  }
  p.use('Hips', up, follow, frame)
  const power = (u: number) => Math.sign(u) * Math.abs(u) ** 0.866
  const seam = (u: number, t: number, lift = 0): P => {
    const a = u * Math.PI * 1.5
    const b = 2 * (a - Math.PI)
    const outside = u <= 2 / 3
    const x0 = outside ? waist * power(Math.sin(a)) : 0
    const base = hips.y + 0.064
    const y0 = outside ? base : base - 0.169 * Math.sin(b)
    const z0 = hips.z + (outside ? power(Math.cos(a)) : -Math.cos(b)) * depth
    const angle = (u - 1 / 3) * Math.PI * 2
    const x = -sign * (1.015 * w + lift) * power(Math.cos(angle))
    const z = 0.009 - (0.978 * d + lift) * power(Math.sin(angle))
    // End the blended section above the trim. The last two rows follow
    // the thigh exactly, so the two woven stripes never sink into a fold.
    const skirt = smooth(t, 0.72, 1)
    const mix = Math.min(1, t / 0.72)
    v.set(x * (0.979 - 0.004 * skirt), drop - 0.049 * (1 - skirt), z * (0.973 + 0.002 * skirt)).applyMatrix4(
      fromLeg
    )
    const fold = Math.sin(Math.PI * mix)
    const spread = (outside ? Math.sin(a) : 0) * fold
    const center = (outside ? Math.cos(a) : -Math.cos(b)) * fold
    return [
      lerp(sign * x0, v.x, mix) + sign * (0.019 * spread + lift * Math.sin(a) * (1 - mix)),
      lerp(y0, v.y, mix),
      lerp(z0, v.z, mix) + 0.012 * center,
    ]
  }
  f.patch(
    c.shorts,
    24,
    8,
    (i, j) => seam(i / 24, j / 8),
    0.112,
    (i, j) => 0.96 - 0.08 * Math.cos(j * 0.85) + 0.055 * Math.cos(i * 1.57 + j * 0.315)
  )
  if (striped) {
    for (const [col, half, lift] of [
      [c.trim, 0.027, 0.005],
      [c.accent, 0.009, 0.0065],
    ]) {
      f.patch(col, 2, 7, (i, j) => seam(1 / 3 + (i - 1) * half, 0.083 + (0.826 * j) / 7, lift), 0.092)
    }
  }
  p.use(up)
  legTrim(p, drop, w, d)
}
