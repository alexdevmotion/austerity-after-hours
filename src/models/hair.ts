import * as T from 'three'
import type { Forms, P } from './forms.ts'

/** A tapered lock follows the curve of the skull. The same six samples
 * shape the highlight along its crown and the shadow under its edges. */
export function sweep(f: Forms, points: P[], width: number, height: number, tint: number) {
  const curl = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const up = new T.Vector3(),
    across = new T.Vector3()
  let prev: P[] = []
  for (let i = 0; i <= 12; i++) {
    const t = i / 12,
      centre = curl.getPoint(t),
      axis = curl.getTangent(t)
    const r = 0.024 + 0.976 * Math.sqrt(Math.sin(t * Math.PI))
    up.set(centre.x, centre.y - 0.041, centre.z - 0.012).normalize()
    across.crossVectors(axis, up).normalize()
    up.crossVectors(across, axis)
    const row = Array.from({ length: 6 }, (_, j) => {
      const a = (j - 2.5) * 0.4
      return centre
        .clone()
        .addScaledVector(across, width * r * a)
        .addScaledVector(up, height * r * (1 - 1.19 * a * a))
        .toArray()
    })
    if (i)
      for (let j = 1; j < row.length; j++) {
        const shade = [0.67, 0.88, 1, 0.96, 0.83, 0.62]
        f.panel(tint, [prev[j - 1], prev[j], row[j], row[j - 1]], 0.033, [
          shade[j - 1],
          shade[j],
          shade[j],
          shade[j - 1],
        ])
      }
    prev = row
  }
}
