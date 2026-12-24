import * as T from 'three'
import { Forms, type P } from '../forms.ts'
import { fabric } from '../wardrobe.ts'

const { smoothstep: smooth } = T.MathUtils
const { sin, cos, abs, PI } = Math

/** The porter's cap: garnet cloth, a gold band and a peak. */
export function porterCap(weave: T.Texture) {
  const f = new Forms()
  const cloth = 0x4d1015,
    gold = 0x8f6d31
  const ring = (r: number, y: number, squash = 1.14) =>
    Array.from({ length: 29 }, (_, i): P => {
      const a = (i / 28) * PI * 2
      return [r * sin(a), y - 0.012 * cos(a), r * squash * cos(a)]
    })
  const hoop = (c: number, a: P[], b: P[], shine: number) =>
    f.patch(
      c,
      28,
      1,
      (i, j) => (j ? b[i] : a[i]),
      shine,
      (_, j) => 0.86 + 0.14 * j
    )
  hoop(cloth, ring(0.0915, 0), ring(0.093, 0.014), -2.7)
  hoop(gold, ring(0.0945, 0.013), ring(0.095, 0.034), 0.42)
  hoop(cloth, ring(0.0932, 0.033), ring(0.099, 0.062), -2.7)
  hoop(cloth, ring(0.099, 0.062), ring(0.094, 0.071), -2.7)
  hoop(cloth, ring(0.094, 0.071), ring(0.002, 0.073), -2.7)
  hoop(gold, ring(0.1002, 0.059), ring(0.1002, 0.064), 0.42)
  // Patent leather peak, chin strap and two buttons.
  f.patch(
    0x0a0a0c,
    14,
    4,
    (i, j) => {
      const a = (i / 14 - 0.5) * 2 * 1.05,
        out = j / 4
      const r = 0.094 + 0.047 * out * cos(a * 1.25) ** 0.7
      return [r * sin(a), 0.001 - 0.031 * out ** 1.4 * cos(a * 1.25) - 0.012 * cos(a), r * 1.14 * cos(a)]
    },
    0.3
  )
  f.path(
    gold,
    Array.from({ length: 13 }, (_, i): P => {
      const a = (i / 12 - 0.5) * 2 * 1.2
      return [0.0975 * sin(a), 0.004 - 0.012 * cos(a), 0.0975 * 1.14 * cos(a)]
    }),
    0.0024,
    0.42
  )
  for (const s of [-1, 1]) f.ball(gold, s * 0.0925, 0.0, 0.041, 0.006, 0.006, 0.006, 8, 0.5)
  // Crossed keys: the hotel guild's badge.
  f.rod(gold, [-0.011, 0.031, 0.1085], [0.011, 0.055, 0.112], 0.0022, 6, 0.5)
  f.rod(gold, [0.011, 0.031, 0.1085], [-0.011, 0.055, 0.112], 0.0022, 6, 0.5)
  for (const s of [-1, 1]) f.ball(gold, s * 0.0105, 0.056, 0.112, 0.0046, 0.0046, 0.002, 8, 0.5)
  const mesh = new T.Mesh(f.geometry(), fabric(weave))
  mesh.name = 'Șapcă de portar'
  mesh.castShadow = true
  return mesh
}
/** The standing collar and the white tie, in metres in the actor's frame
 * at rest: ahead is +Z. */
export function collar(weave: T.Texture) {
  const group = new T.Group()
  const n = 24,
    rise = 5
  const shape = (i: number, j: number, off: number): P => {
    const a = (i / n - 0.5) * 2 * 2.32,
      t = j / rise
    const lift = 0.205 - 0.055 * abs(sin(a * 0.68)) ** 2 * 1.2
    const flare = 0.092 + 0.074 * t ** 1.35 * (0.75 + 0.35 * abs(sin(a))) + off
    return [
      flare * 1.12 * sin(a),
      1.487 + lift * t - 0.05 * smooth(abs(a), 1.1, 2.32),
      -0.02 - flare * cos(a) * 0.96,
    ]
  }
  for (const [colour, off, shine] of [
    [0x0c0b0d, 0.004, -2.7],
    [0x54070b, 0, 0.12],
  ] as const) {
    const f = new Forms()
    f.patch(
      colour,
      n,
      rise,
      (i, j) => shape(i, j, off),
      shine,
      (_, j) => 0.7 + (0.4 * j) / rise
    )
    const mesh = new T.Mesh(f.geometry(), fabric(weave))
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  // White tie, and the clasp and chain that hold the cape.
  const tie = new Forms()
  const front = 0.098
  for (const s of [-1, 1]) {
    tie.panel(
      0xe4ddcc,
      [
        [s * 0.005, 1.457, front + 0.006],
        [s * 0.048, 1.476, front - 0.004],
        [s * 0.051, 1.438, front - 0.004],
        [s * 0.005, 1.447, front + 0.006],
      ],
      0.04
    )
    tie.panel(
      0xb9b2a2,
      [
        [s * 0.012, 1.452, front + 0.001],
        [s * 0.044, 1.462, front - 0.007],
        [s * 0.042, 1.43, front - 0.007],
      ],
      0.04
    )
  }
  tie.ball(0xd8d0be, 0, 1.452, front + 0.006, 0.009, 0.011, 0.006, 8, 0.04)
  for (const s of [-1, 1]) tie.ball(0x8f6d31, s * 0.098, 1.452, front - 0.028, 0.013, 0.013, 0.006, 10, 0.5)
  tie.path(
    0x8f6d31,
    [
      [-0.095, 1.45, front - 0.022],
      [-0.05, 1.428, front + 0.0],
      [0, 1.42, front + 0.008],
      [0.05, 1.428, front + 0.0],
      [0.095, 1.45, front - 0.022],
    ],
    0.0026,
    0.5
  )
  const trim = new T.Mesh(tie.geometry(), fabric(weave))
  trim.castShadow = true
  group.add(trim)
  return group
}
