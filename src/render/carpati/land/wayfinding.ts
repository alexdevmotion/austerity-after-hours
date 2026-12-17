import * as T from 'three'
import { elevation, passAt, passLength, turnbacks } from '../../../carpati/terrain.ts'
import { Batch } from '../../../city/batch.ts'
import type { Enamel } from './enamel.ts'
import type { Palette } from './paint.ts'
import type { Detail } from './road.ts'

const red = 0xb53527,
  bone = 0xefe9d4,
  wood = 0x653f26
function marker(g: Batch, labels: Enamel, x: number, z: number, yaw: number, caption: string, side: number) {
  const y = elevation(x, z)
  g.frame(x, z, yaw)
  g.box(0, y + 1.41, 0, 0.203, 3.51, 0.18, wood, true)
  g.box(0, y + 0.34, 0, 0.251, 0.8, 0.211, 0x483a31)
  g.box(0, y + 3.16, 0, 0.281, 0.1, 0.237, 0x926a42)
  for (const s of [-1, 1]) {
    g.box(0.111 * s, y + 1.36, -0.012, 0.025, 0.91, 0.082, 0x3c3028)
    g.box(0, y + 1.52, s * 0.112, 0.224, 0.47, 0.05, bone)
    g.box(0, y + 1.52, s * 0.146, 0.108, 0.475, 0.027, red)
  }
  g.box(side * 0.48, y + 2.55, 0, 2.52, 0.493, 0.244, 0x9a7144, true)
  for (const h of [2.302, 2.777]) g.box(side * 0.48, y + h, 0.135, 2.54, 0.054, 0.084, 0x543d2f)
  g.box(side * 0.48, y + 2.539, -0.102, 2.45, 0.42, 0.099, 0x705238)
  for (const d of [-1, 1]) {
    g.quad(
      [side * 1.73, y + 2.3, d * 0.124],
      [side * 2.14, y + 2.54, d * 0.124],
      [side * 1.73, y + 2.794, d * 0.124],
      [side * 1.73, y + 2.794, d * 0.124],
      0x835933
    )
    const [u, h, v] = g.point(side * 0.48, y + 2.55, d * 0.158)
    labels.add(u, h, v, yaw + (d === 1 ? 0 : Math.PI), 2.27, 0.383, caption, '#f5e6bf', '#704e30')
    g.box(side * 1.82, y + 2.55, d * 0.169, 0.111, 0.117, 0.035, 0x413730)
  }
  for (const h of [2.819, 2.289]) g.box(0, y + h, 0.142, 0.077, 0.066, 0.059, 0x444239)
  g.box(0, y + 1.982, 0.023, 0.541, 0.492, 0.222, bone)
  g.box(0, y + 1.982, 0.147, 0.38, 0.119, 0.039, red)
  g.box(0, y + 1.982, 0.148, 0.118, 0.377, 0.039, red)
}
function stones(g: Batch, labels: Enamel) {
  for (let n = 1; n < passLength / 1000; n++) {
    const p = passAt(1000 * n, 9.43)
    const y = elevation(p.x, p.z)
    if (Math.abs(y - p.y) > 1.4) continue
    g.frame(p.x, p.z, p.yaw)
    g.box(0, y + 0.42, 0, 0.48, 1.14, 0.344, 0xe1decb)
    g.box(0, y + 1.044, 0, 0.484, 0.293, 0.361, red)
    g.box(0, y + 0.131, 0, 0.61, 0.35, 0.459, 0xa7a295)
    for (let j = 0; j < 4; j++) g.box(0, y + 1.207 + j * 0.045, 0, 0.47 - j * j * 0.024, 0.061, 0.356, red)
    for (const d of [-1, 1]) {
      const [a, b, c] = g.point(0, y + 0.637, d * 0.178)
      const [x, h, z] = g.point(0, y + 1.038, d * 0.184)
      const yaw = p.yaw + (d === 1 ? 0 : Math.PI)
      labels.add(a, b, c, yaw, 0.41, 0.319, String(n), '#303332', '#e4dfce')
      labels.add(x, h, z, yaw, 0.43, 0.224, '7C', '#f9f0d7', '#aa3228')
    }
  }
}
function turns(g: Batch) {
  for (const [i, t] of turnbacks.entries()) {
    const sign = i % 2 === 0 ? 1 : -1
    for (let k = 0; k < 8; k++) {
      const m = t.start + ((k + 0.5) / 8) * (t.end - t.start)
      const p = passAt(m, 9.51 * sign)
      const y = p.y
      const approach = k < 4 ? 1 : -1
      g.frame(p.x, p.z, p.yaw - (Math.PI * 0.5 - 0.59 * approach) * sign)
      g.box(0, y + 0.994, 0, 0.081, 2.28, 0.071, 0x696b62)
      g.box(0, y + 1.897, 0, 1.017, 0.94, 0.096, 0x545e58, true)
      g.box(0, y + 1.897, 0.061, 0.944, 0.883, 0.054, bone)
      for (const d of [-1, 1]) {
        const dir = approach * -sign
        g.quad(
          [-0.335 * dir, y + 1.897 + d * 0.409, 0.095],
          [-0.027 * dir, y + 1.897 + d * 0.409, 0.095],
          [0.384 * dir, y + 1.897, 0.095],
          [0.073 * dir, y + 1.897, 0.095],
          red
        )
      }
    }
  }
}
export function wayfinding(root: T.Group, palette: Palette, details: Detail[], labels: Enamel) {
  const signs = new Batch()
  marker(signs, labels, -1797, -1782, 2.52, 'CABANA  BÎLEA', -1)
  marker(signs, labels, -1772, -1815, Math.PI, 'LACUL  BÎLEA', 1)
  marker(signs, labels, -1121, -2231, -1.96, 'CASCADA', 1)
  stones(signs, labels)
  signs.emit(root, palette.stone, 'DN 7C / borne și poteci')
  const arrow = new Batch()
  turns(arrow)
  const mesh = arrow.emit(root, palette.stone, 'DN 7C / serpentine')
  details.push({ mesh, distance: 493 })
}
