import * as T from 'three'
import { Forms, type P } from '../forms.ts'
import { brass } from './nylon.ts'

const tucked = new WeakMap<T.BufferGeometry, T.BufferGeometry>()

/** The trouser leg sits inside the boot. Keep the existing sole, eyelets,
 * planted-foot samples and flex over the toe. Only the shin fit changes. */
export function highBoots(body: T.BufferGeometry) {
  const cached = tucked.get(body)
  if (cached) return cached
  const g = new T.BufferGeometry()
  for (const [name, attr] of Object.entries(body.attributes)) g.setAttribute(name, attr)
  g.setIndex(body.index)
  g.morphAttributes = body.morphAttributes
  g.morphTargetsRelative = body.morphTargetsRelative
  const { position, uv1 } = body.attributes
  const p = new T.Int16BufferAttribute(new Int16Array(position.count * 3), 3, true)
  for (let i = 0; i < position.count; i++) {
    let x = position.getX(i),
      z = position.getZ(i)
    const y = position.getY(i)
    if (y < -0.51 && (uv1.getY(i) === 2 || Math.abs(uv1.getX(i) - 0.31) < 0.012)) {
      const front = 1 - 0.45 * T.MathUtils.smoothstep(-y, 0.537, 0.684)
      const shin = Math.sign(x) * (0.162 - 0.089 * (y + 0.35))
      x = shin + (x - shin) * front
      z = -0.047 + (z + 0.047) * front
    }
    p.setXYZ(i, x, y, z)
  }
  g.setAttribute('position', p)
  tucked.set(body, g)
  return g
}

export function calf(f: Forms, s: number) {
  const leather = 0x392923,
    welt = 0x291e1a
  const center = (y: number) => s * (0.163 - 0.09 * (y + 0.35))
  const row = (y: number, rx: number, rz: number, light = 1): [number, number, number, number, number, number] => [
    y,
    rx,
    rz,
    -0.046,
    light,
    center(y),
  ]
  // A ribbed wool fold over the edge of the trouser cuff.
  f.loft(
    0xa19779,
    0,
    [
      row(-0.689, 0.06, 0.062, 0.5),
      row(-0.658, 0.06, 0.069),
      row(-0.637, 0.064, 0.071, 1.05),
      row(-0.63, 0.061, 0.071, 0.73),
      row(-0.619, 0.063, 0.071),
      row(-0.611, 0.058, 0.068),
    ],
    18,
    0.94,
    -1
  )
  f.loft(0x655a44, 0, [row(-0.65, 0.064, 0.072), row(-0.645, 0.065, 0.072)], 18, 0.94, -1)
  f.loft(
    leather,
    0,
    [
      row(-0.864, 0.047, 0.052, 0.77),
      row(-0.845, 0.055, 0.07),
      row(-0.81, 0.056, 0.073, 0.92),
      row(-0.786, 0.055, 0.069, 0.76),
      row(-0.77, 0.059, 0.073),
      row(-0.754, 0.056, 0.071, 0.85),
      row(-0.734, 0.054, 0.068, 0.88),
      row(-0.684, 0.057, 0.071),
      row(-0.669, 0.056, 0.07, 0.87),
    ],
    18,
    0.92,
    0.28
  )
  f.loft(
    welt,
    0,
    [
      row(-0.691, 0.058, 0.072, 0.67),
      row(-0.685, 0.062, 0.074),
      row(-0.665, 0.062, 0.075),
      row(-0.659, 0.057, 0.069),
    ],
    18,
    0.93,
    0.21
  )
  function lace(i: number, h: number, lift = 0): P {
    const y = -0.798 + 0.023 * h
    return [center(y) + i * 0.025, y, 0.026 - 0.007 * i * i + lift]
  }
  f.patch(0x321f19, 2, 6, (i, j) => lace(i - 1, j, 0.001), 0.16)
  for (const k of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const hole = lace(k, i, 0.003)
      f.rod(brass, hole, lace(k, i, 0.009), 0.0042, 6, 0.45)
      f.path(0x583926, [lace(k, i, 0.009), lace(0, i + 0.5, 0.009), lace(-k, i + 1, 0.008)], 0.0024)
    }
    const start = lace(0, 5, 0.008)
    f.path(0x573429, [start, lace(k, 5.58, 0.015), lace(k, 5.91, 0.013), start, lace(k, 4.14, 0.017)], 0.0024)
  }
  // Double welt and a rolled pull loop on the back of the heel.
  f.loft(
    0x281f1b,
    0,
    [row(-0.816, 0.057, 0.073), row(-0.809, 0.059, 0.075), row(-0.803, 0.058, 0.074)],
    18,
    0.92,
    0.17
  )
  f.patch(
    0x725542,
    3,
    6,
    (i, j) => {
      const y = -0.703 + j * 0.01
      return [
        center(y) + (i - 1.5) * 0.006,
        y,
        -0.119 - 0.003 * Math.sin((i * Math.PI) / 3) + 0.008 * (j === 6 ? 1 : 0),
      ]
    },
    0.27
  )
  for (const sign of [-1, 1]) {
    const seam = [0.059, 0.057, 0.061, 0.058, 0.056, 0.059, 0.059].map((r, i): P => {
      const y = -0.808 + i * 0.02
      return [center(y) + sign * r, y, -0.055 + 0.013 * Math.sin(i * 0.68)]
    })
    f.path(0x614738, seam, 0.0027, 0.21)
  }
}
