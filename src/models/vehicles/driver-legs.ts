import type { P } from '../forms.ts'
import { vehicles } from '../../fleet.ts'
import { Coach, mix, tau } from './fabrication.ts'

/** One continuous, folded work-trouser surface from boot cuff over the knee.
 * These are in chassis coordinates, batched into the driver's cabin only. */
export function driverLegs(f: Coach, style: number) {
  const { seatX, seatY, seatZ, heavy } = vehicles[style]
  const x = -seatX,
    y = seatY,
    z = seatZ
  const denim = 0x293033,
    thread = 0x544e42,
    leather = 0x46362f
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
    const rings = [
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
      const crease = i > 8 && i < 14 ? 0.009 * Math.sin(2 * a + i * 0.3) : 0
      return [
        x + rx + (w + extra) * ca,
        y + ry + (h + extra) * sa * Math.cos(tilt),
        z + rz - (h + extra) * sa * Math.sin(tilt) + crease,
      ]
    }
    // The back of the trousers is against the seat and below the eye line.
    const last = rings.length - 1
    f.grid(
      denim,
      7,
      last,
      (u, v) => point(Math.round(v * last), tau * (u * 0.58 - 0.04)),
      0.005,
      (u, v) => rings[Math.round(v * last)][5] * (0.82 + 0.18 * Math.sin(Math.PI * u))
    )
    f.grid(
      thread,
      1,
      last,
      (u, v) => point(Math.round(v * last), (s < 0 ? 2.54 : 0.602) + u * 0.026, 0.0011),
      0.005
    )
    const bx = x + foot,
      by = y + floor,
      bz = z + heel
    f.loft(
      0x201e1c,
      bx,
      [
        [by, 0.056, 0.136, bz - 0.057],
        [by + 0.021, 0.06, 0.142, bz - 0.057],
      ],
      7,
      0.56,
      0.014
    )
    f.loft(
      leather,
      bx,
      [
        [by + 0.018, 0.061, 0.14, bz - 0.057, 0.61],
        [by + 0.053, 0.061, 0.135, bz - 0.053, 0.71],
        [by + 0.078, 0.057, 0.091, bz - 0.021, 0.9],
        [by + 0.126, 0.054, 0.072, bz, 0.94],
        [by + 0.163, 0.059, 0.068, bz, 0.76],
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
          by + 0.07 + i * 0.013 + u * 0.01 + v * 0.003,
          bz - 0.119 + i * 0.014 + u * 0.016,
        ],
        0.013
      )
  }
}
