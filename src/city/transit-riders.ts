import { Batch, surface, type Vec } from './batch.ts'
import { turned } from './estuary.ts'

// The passengers sit behind tinted glass. Heads, shoulders and coats
// have distinct silhouettes, including a scarf, cap or folded paper.
export function rider(g: Batch, x: number, y: number, z: number, seed: number, reading = false) {
  const wool = [0x644641, 0x444841, 0x313b4c, 0x535447, 0x99473c, 0x4f565e, 0x724633, 0x785643][seed % 8]
  const hair = [0x4e3124, 0x342628, 0x948274, 0x683e29][seed % 4]
  const scarf = [0xb2874e, 0x933f24, 0x6a7283, 0x535e5a][seed % 4]
  const face = [0xeabd90, 0xcd986d, 0xc68056, 0xefbf96, 0xb77956][seed % 5]
  const h = y + 0.743 + (seed % 3) * 0.037
  const forward = (seed % 3) * 0.035 - 0.098
  const lean = ((seed % 4) - 1.5) * 0.021
  g.surface = surface.canvas
  turned(
    g,
    x,
    z,
    [
      [y - 0.07, 0.165],
      [y + 0.21, 0.218],
      [h - 0.247, 0.23],
      [h - 0.176, 0.127],
      [h - 0.11, 0.113, scarf],
    ],
    wool,
    8
  )
  const u = x + lean,
    v = z + forward
  turned(
    g,
    u,
    v,
    [
      [h - 0.137, 0.074],
      [h - 0.042, 0.128],
      [h + 0.113, 0.112],
      [h + 0.154, 0.083, hair],
      [h + 0.16, 0.017, hair],
    ],
    face,
    8
  )
  g.box(u, h + 0.026, v + 0.076, 0.211, 0.204, 0.149, hair)
  g.box(u, h - 0.037, v - 0.112, 0.036, 0.067, 0.039, face)
  for (const s of [-1, 1]) {
    const hand: Vec = [x + s * 0.173, y + 0.31, z - 0.351]
    const elbow: Vec = [x + s * 0.249, y + 0.16, z - 0.097]
    g.strut([x + 0.175 * s, h - 0.267, z], elbow, 0.083, wool)
    g.strut(elbow, hand, 0.067, wool)
    g.box(hand[0], hand[1], hand[2], 0.085, 0.087, 0.11, face)
    g.box(u + s * 0.052, h + 0.016, v - 0.119, 0.029, 0.018, 0.02, hair)
    g.box(x + 0.109 * s, y - 0.01, z - 0.18, 0.154, 0.19, 0.46, 0x3e3735)
    g.box(x + 0.111 * s, y - 0.219, z - 0.36, 0.137, 0.46, 0.171, 0x383538)
    g.box(x + 0.111 * s, y - 0.445, z - 0.417, 0.17, 0.14, 0.278, 0x231e21)
    if (!reading) continue
    g.quad(
      [x, y + 0.2, z - 0.411],
      [x + s * 0.217, y + 0.213, z - 0.351],
      [x + s * 0.221, y + 0.57, z - 0.431],
      [x, y + 0.581, z - 0.485],
      0xd7caac
    )
    for (let i = 0; i < 5; i++) {
      const d = z - 0.477 + i * 0.0145,
        b = y + 0.543 - i * 0.067
      g.strut([x + s * 0.015, b, d - 0.007], [x + s * 0.207, b, d + 0.046], 0.013, i ? 0x8e8072 : 0x933c31)
    }
  }
  if (seed % 3 === 0) {
    turned(
      g,
      u,
      v,
      [
        [h + 0.07, 0.142],
        [h + 0.15, 0.137],
        [h + 0.21, 0.083],
        [h + 0.23, 0.031],
      ],
      scarf,
      9
    )
    g.box(u, h + 0.073, v - 0.11, 0.256, 0.028, 0.138, scarf)
  } else if (seed % 2 === 0) {
    g.box(u, h + 0.142, v, 0.254, 0.175, 0.239, hair)
    for (const s of [-1, 1]) g.box(u + 0.111 * s, h + 0.004, v + 0.02, 0.063, 0.274, 0.164, hair)
  }
}
