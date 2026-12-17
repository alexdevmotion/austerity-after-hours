import type { BufferGeometry } from 'three'
import type { P } from '../forms.ts'
import { ilie } from '../summer/style.ts'
import { vehicleFor } from '../../fleet.ts'
import { Coach, mix, tau } from './fabrication.ts'

/** Append the driver last so that a change of clothes can update just the
 * tail of this batch. Both outfits share indices. Only build a second set of
 * attributes if this same car is driven in the other outfit. */
export function driverLegs(f: Coach, style: number) {
  const work = lowerBody(style, false)
  f.include(work)
  let holiday: BufferGeometry | undefined
  let worn = false
  return (geometry: BufferGeometry, summer: boolean) => {
    if (summer === worn) return
    worn = summer
    const source = summer ? (holiday ??= lowerBody(style, true)) : work
    for (const key of ['position', 'color', 'normal']) {
      const field = geometry.getAttribute(key)
      const next = source.getAttribute(key).array
      const start = field.array.length - next.length
      field.array.set(next, start)
      if ('addUpdateRange' in field) field.addUpdateRange(start, next.length)
      field.needsUpdate = true
    }
  }
}

function lowerBody(style: number, summer: boolean) {
  const f = new Coach()
  const { seatX, seatY, seatZ, heavy } = vehicleFor({ style })
  const x = -seatX,
    y = seatY,
    z = seatZ
  const denim = 0x293033,
    thread = summer ? 0xfaf5e9 : 0x544e42,
    leather = summer ? 0xfff0d7 : 0x46362f
  const floor = heavy ? 0.087 : 0.365
  for (const s of [-1, 1]) {
    const hip = s * 0.095,
      foot = s * (heavy ? 0.155 : 0.142),
      knee = s * (heavy ? 0.147 : 0.138)
    const heel = heavy ? -0.464 : s < 0 ? -0.491 : -0.523
    const cap = heavy ? 0.548 : 0.596
    const cuff = floor + 0.135
    // Each ring defines its centre, width and thickness. The surface turns
    // gradually over the patella so the thigh and shin share their silhouette.
    const rings = summer
      ? [
          [foot, floor + 0.081, heel, 0.04, 0.041, 0.61],
          [foot, floor + 0.144, heel + 0.021, 0.046, 0.048, 0.77],
          [foot, floor + 0.151, heel + 0.025, 0.047, 0.049, 0.89],
          [foot, floor + 0.159, heel + 0.029, 0.047, 0.049, 0.88],
          [foot, floor + 0.166, heel + 0.033, 0.048, 0.05, 0.87],
          [foot, floor + 0.175, heel + 0.039, 0.048, 0.05, 0.82],
          [foot, mix(floor + 0.175, cap, 0.31), mix(heel + 0.039, -0.379, 0.44), 0.052, 0.054, 0.72],
          [knee, cap - 0.025, -0.377, 0.058, 0.056, 0.79],
          [knee, cap - 0.004, -0.345, 0.062, 0.062, 0.96],
          [knee, cap, -0.318, 0.064, 0.067, 1.03],
          [knee, cap - 0.003, -0.288, 0.061, 0.069, 0.95],
          [knee, cap - 0.006, -0.256, 0.066, 0.07, 0.91],
          [mix(knee, hip, 0.21), cap - 0.013, -0.222, 0.074, 0.073, 0.83],
          [mix(knee, hip, 0.26), cap - 0.013, -0.218, 0.083, 0.081, 0.94],
          [mix(knee, hip, 0.33), cap - 0.014, -0.209, 0.083, 0.081, 0.91],
          [mix(knee, hip, 0.38), cap - 0.015, -0.202, 0.084, 0.082, 0.86],
          [mix(knee, hip, 0.65), cap - 0.026, -0.128, 0.089, 0.086, 0.78],
          [hip, 0.534, 0.077, 0.096, 0.084, 0.56],
        ]
      : [
          [foot, cuff, heel, 0.053, 0.054, 0.51],
          [foot, cuff + 0.018, heel + 0.009, 0.063, 0.062, 0.76],
          [foot, cuff + 0.026, heel + 0.013, 0.055, 0.059, 0.42],
          [foot, cuff + 0.034, heel + 0.018, 0.062, 0.064, 0.85],
          [foot, mix(cuff, cap, 0.51), mix(heel, -0.375, 0.53), 0.063, 0.064, 0.61],
          [knee, cap - 0.045, -0.382, 0.069, 0.069, 0.79],
          [knee, cap - 0.016, -0.352, 0.068, 0.071, 0.96],
          [knee, cap, -0.322, 0.071, 0.074, 1.11],
          [knee, cap + 0.002, -0.302, 0.074, 0.073, 1.02],
          [knee, cap - 0.001, -0.278, 0.071, 0.067, 0.78],
          [knee, cap - 0.007, -0.262, 0.073, 0.072, 0.91],
          [knee, cap - 0.008, -0.243, 0.076, 0.067, 0.74],
          [mix(knee, hip, 0.25), cap - 0.013, -0.225, 0.078, 0.073, 0.97],
          [mix(knee, hip, 0.46), cap - 0.017, -0.186, 0.083, 0.073, 0.88],
          [mix(knee, hip, 0.76), cap - 0.024, -0.124, 0.087, 0.078, 0.81],
          [hip, 0.541, -0.067, 0.096, 0.083, 0.68],
          [hip, 0.538, 0.033, 0.098, 0.091, 0.53],
          [hip, 0.534, 0.077, 0.09, 0.078, 0.47],
        ]
    const point = (i: number, a: number, extra = 0): P => {
      const [rx, ry, rz, w, h] = rings[i]
      const prev = rings[Math.max(i - 1, 0)],
        next = rings[Math.min(i + 1, rings.length - 1)]
      const tilt = Math.atan2(next[1] - prev[1], next[2] - prev[2])
      const ca = Math.cos(a),
        sa = Math.sin(a)
      const fold = summer ? i === 15 : i > 8 && i < 14
      const crease = fold ? 0.009 * Math.sin(2 * a + i * 0.3) : 0
      return [
        x + rx + (w + extra) * ca,
        y + ry + (h + extra) * sa * Math.cos(tilt),
        z + rz - (h + extra) * sa * Math.sin(tilt) + crease,
      ]
    }
    // The ankle bands, bare shin and striped shorts share the same ring
    // positions at each seam, but keep a hard colour transition.
    const stripes = [
      ilie.top,
      ilie.accent,
      ilie.top,
      ilie.edge,
      ilie.top,
      ilie.complexion,
      ilie.pants,
      ilie.edge,
      ilie.accent,
      ilie.pants,
    ]
    let from = 0
    for (const [j, to] of [1, 2, 3, 4, 5, 12, 13, 14, 15, 17].entries()) {
      const row = (v: number) => from + Math.round(v * (to - from))
      f.grid(
        summer ? stripes[j] : denim,
        7,
        to - from,
        (u, v) => point(row(v), tau * (u * 0.58 - 0.04)),
        0.005,
        (u, v) => rings[row(v)][5] * (0.82 + 0.18 * Math.sin(Math.PI * u))
      )
      from = to
    }
    const last = rings.length - 1
    f.grid(
      summer ? ilie.edge : thread,
      1,
      last,
      (u, v) => {
        const angle = (s < 0 ? 2.54 : 0.602) + u * 0.026
        if (!summer) return point(Math.round(v * last), angle, 0.0011)
        const n = mix(15, last, v),
          a = point(Math.floor(n), angle, 0.0011),
          b = point(Math.ceil(n), angle, 0.0011)
        const t = n % 1
        return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
      },
      0.005
    )
    const bx = x + foot,
      by = y + floor,
      bz = z + heel
    f.loft(
      summer ? 0x885d39 : 0x201e1c,
      bx,
      [
        [by, 0.056, 0.136, bz - 0.057],
        [by + 0.021, 0.06, 0.142, bz - 0.057],
      ],
      7,
      0.56,
      0.014
    )
    const lift = summer ? 0.64 : 1
    f.loft(
      leather,
      bx,
      [
        [by + 0.018, 0.061, 0.14, bz - 0.057, 0.61],
        [by + 0.053, 0.061, 0.135, bz - 0.053, 0.71],
        [by + 0.078 * (summer ? 0.86 : 1), 0.057, 0.091, bz - 0.021, 0.9],
        [by + 0.126 * lift, 0.054, 0.072, bz, 0.94],
        [by + 0.163 * lift, summer ? 0.049 : 0.059, 0.068, bz, 0.76],
      ],
      7,
      0.67,
      0.026
    )
    for (let i = 0; i < 4; i++)
      f.grid(
        thread,
        1,
        1,
        (u, v) => [
          bx - 0.028 + u * 0.054,
          by + (summer ? 0.067 + i * 0.006 : 0.07 + i * 0.013) + u * 0.01 + v * 0.003,
          bz - 0.119 + i * 0.014 + u * 0.016,
        ],
        0.013
      )
  }
  return f.finalize()
}
