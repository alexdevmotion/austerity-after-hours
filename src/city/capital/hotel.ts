import { Batch, surface, type Vec } from '../batch.ts'
import { turned } from '../estuary.ts'
import { type Pose } from '../../world.ts'
import { face, lettering, bronzeTrim, bone, slate } from './masonry.ts'
import { crownStrip } from './skin.ts'

const tau = Math.PI * 2
const gold = 0xefbc6a,
  ochre = 0xba8743,
  coal = 0x342d2a,
  red = 0x892930

// The fins curve inwards between the three raised stair towers. Position
// each metal letter on a tangent and carry that profile into the distant mesh.
export const hotelHalfWidth = 20.24
const setback = 4.18
export function hotelDepth(x: number) {
  return hotelHalfWidth / Math.sqrt(3) - setback * (1 - (x / hotelHalfWidth) ** 2)
}

export function crown(g: Batch, origin: Pose, near: boolean) {
  face(g, origin)
  const span = 27.8
  if (!near) {
    const p = (j: number, y: number): Vec => {
      const x = span * (j / 8 - 0.5)
      return [x, y, hotelDepth(x) + 2.19]
    }
    g.surface = surface.light
    for (let i = 0; i < 8; i++) {
      g.quad(p(i, 81.06), p(i + 1, 81.06), p(i + 1, 86.69), p(i, 86.69), 0xffead0, crownStrip(i))
    }
    g.surface = surface.canvas
    return
  }
  for (const [text, h, y] of [
    ['INTERCONTINENTAL', 1.81, 85.17],
    ['BUCUREȘTI', 2.08, 82.44],
  ] as const) {
    for (let i = 0; i < text.length; i++) {
      const x = ((i - (text.length - 1) / 2) * 8.23 * h) / 9
      const turn = -Math.atan((2 * setback * x) / (hotelHalfWidth * hotelHalfWidth))
      face(g, origin, x, hotelDepth(x) + 2.19, turn)
      g.box(0, y, -0.395, 0.079, h * 0.87, 0.74, slate)
      g.box(0, y - 0.33, -0.184, h * 0.92, 0.082, 0.107, bronzeTrim)
      g.box(0, y + 0.34, -0.184, h * 0.92, 0.079, 0.107, bronzeTrim)
      lettering(g, text[i], 0, y, 0, h, gold, true)
    }
  }
}

export function cartouche(g: Batch, near: boolean) {
  const panel = (a: number, r: number, z: number): Vec => [Math.sin(a) * r, 85.16 + 1.12 * Math.cos(a) * r, z]
  const n = near ? 36 : 12
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n,
      b = (tau * (i + 1)) / n
    const l = near && i % 3 === 1 ? 2.104 : 1.824,
      k = near && (i + 1) % 3 === 1 ? 2.104 : 1.824
    g.quad(panel(a, l, 24.22), panel(b, k, 24.22), panel(b, 1.52, 24.44), panel(a, 1.52, 24.44), ochre)
    g.quad(panel(a, 1.52, 24.44), panel(b, 1.52, 24.44), panel(a, 0, 24.45), panel(a, 0, 24.45), slate)
  }
  lettering(g, 'I', 0, 85.16, 24.49, 1.72, gold, true)
}

function suitcase(g: Batch, x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
  g.surface = surface.canvas
  g.box(x, y + h * 0.5, z, w, h, d, tint)
  g.box(x, y + h * 0.72, z, w + 0.016, 0.031, d + 0.021, coal)
  for (const s of [-1, 1]) {
    g.box(x + w * s * 0.314, y + h * 0.51, z, 0.039, h + 0.012, d + 0.036, 0xc99a60)
    g.box(x + w * s * 0.314, y + h * 0.646, z + d * 0.52, 0.056, 0.067, 0.028, ochre)
    g.box(x + s * 0.112, y + h + 0.053, z, 0.033, 0.099, 0.042, coal)
  }
  g.box(x, y + h + 0.094, z, 0.253, 0.043, 0.043, coal)
}

function luggage(g: Batch, entry: Pose, x: number, z: number, turn: number) {
  face(g, entry, x, z, turn)
  g.solid(0, 0, 1.81, 0.848, 1.98, 'metal')
  g.pool(0.03, 0.13, 2.24, 1.52)
  g.surface = surface.canvas
  g.box(0, 0.222, 0, 1.72, 0.133, 0.791, ochre, true)
  g.box(0, 0.291, 0, 1.681, 0.057, 0.774, red)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const x = 0.769 * s,
        z = 0.324 * t
      g.box(x, 0.112, z, 0.17, 0.211, 0.098, coal)
      g.box(x, 0.139, z, 0.081, 0.177, 0.146, bronzeTrim)
      g.strut([x, 0.196, z], [x, 1.638, z], 0.024, ochre)
      const bend = (j: number): Vec => {
        const a = (Math.PI * 0.5 * j) / 6
        return [s * (0.372 + 0.397 * Math.cos(a)), 1.638 + 0.417 * Math.sin(a), z]
      }
      for (let j = 0; j < 6; j++) g.strut(bend(j), bend(j + 1), 0.027, gold)
      if (s > 0) g.strut([-0.372, 2.055, z], [0.372, 2.055, z], 0.025, gold)
    }
    for (const y of [0.758, 1.117]) g.box(s * 0.768, y, 0, 0.053, 0.054, 0.668, ochre)
  }
  suitcase(g, -0.27, 0.332, 0.078, 0.833, 0.467, 0.472, 0x85482b)
  suitcase(g, -0.192, 0.812, -0.063, 0.781, 0.358, 0.459, 0x4e5243)
  suitcase(g, 0.467, 0.333, 0.028, 0.474, 0.701, 0.458, 0x9c6636)
}

export function portico(g: Batch, entry: Pose) {
  for (const s of [-1, 1]) {
    luggage(g, entry, s * 12.06, s < 0 ? 27.11 : 31.54, s < 0 ? 0.29 : -0.16)
    face(g, entry, s * 7.82, 27.56)
    g.pool(0, 0, 2.01, 2.01)
    g.solid(0, 0, 0.94, 0.94, 1.62, 'concrete')
    g.surface = surface.canvas
    turned(
      g,
      0,
      0,
      [
        [0, 0.448],
        [0.139, 0.469],
        [0.187, 0.358],
        [0.718, 0.524],
        [0.789, 0.55],
        [0.813, 0.472],
        [0.813, 0, coal],
      ],
      bone
    )
    for (let i = 0; i < 27; i++) {
      const a = i * 2.39,
        y = 1.274 + 0.122 * (i % 6),
        r = 0.429 - (i % 6) * 0.04
      const p: Vec = [Math.sin(a) * r, y, Math.cos(a) * r]
      const q: Vec = [p[0] + Math.cos(a) * 0.151, p[1] - 0.342, p[2] - Math.sin(a) * 0.151]
      const b: Vec = [p[0] - Math.cos(a) * 0.151, p[1] - 0.342, p[2] + Math.sin(a) * 0.151]
      g.quad([0, 0.792, 0], q, p, b, i % 2 ? 0x365043 : 0x5e733f)
    }
    face(g, entry)
    for (let i = 0; i < 5; i++) {
      const z = 25.336 + i * 2.01
      g.box(s * 4.66, 0.018, z, 0.078, 0.029, 1.97, ochre)
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (4.84 + i * 0.178)
      g.box(x, 2.48, 24.42, 0.091, 4.96, 0.29, bronzeTrim)
    }
    for (let j = -1; j <= 1; j++) {
      const x = 4.16 * j + s * 0.27
      g.box(x, 1.526, 24.537, 0.057, 0.864, 0.051, gold)
      g.box(x, 1.163, 24.479, 0.064, 0.043, 0.163, ochre)
      g.box(x, 1.918, 24.479, 0.064, 0.043, 0.163, ochre)
    }
    // A row of warm globes under the drop-off canopy.
    for (const x of [3.15, 9.21, 15.46]) {
      g.box(x * s, 4.36, 27.11, 0.042, 0.776, 0.042, bronzeTrim)
      g.box(x * s, 3.98, 27.11, 0.316, 0.171, 0.293, ochre)
      g.surface = surface.light
      turned(
        g,
        x * s,
        27.11,
        [
          [3.41, 0.039],
          [3.484, 0.181],
          [3.67, 0.234],
          [3.849, 0.181],
          [3.91, 0.083],
        ],
        0xffcb71,
        8
      )
      g.surface = surface.canvas
    }
  }
  face(g, entry)
  g.box(0, 0.009, 29.3, 9.23, 0.022, 10.05, red)
  g.box(0, 0.026, 34.19, 9.27, 0.018, 0.087, ochre)
  for (const q of [-1, 1]) g.box(q * 4.36, 0.026, 29.3, 0.063, 0.017, 9.96, ochre)
}
