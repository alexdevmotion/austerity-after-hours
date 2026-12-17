import * as T from 'three'
import { elevation } from '../../../carpati/terrain.ts'
import { Batch, type Vec } from '../../../city/batch.ts'
import type { Enamel } from './enamel.ts'
import type { Palette } from './paint.ts'

// The road approaches this bank from the south and the west. The open
// silhouette and the folded lightning ribbon read from both directions.
export const monument = { x: -1432, z: -992, yaw: -0.694, w: 4.7, d: 3.1, height: 2.33, kind: 'concrete' }
export function electricity(root: T.Group, palette: Palette, labels: Enamel) {
  const { x, z, yaw, w, d } = monument
  const level = elevation(x, z)
  const stairs = new Batch().frame(x, z, yaw)
  for (let i = 0; i < 4; i++) stairs.box(0, level - 0.96 + i * 0.19, 0, w - i * 0.15, 2.38, d - i * 0.13, 0x928e84)
  stairs.box(0, level + 1.43, 0, 4, 0.93, 2.54, 0x86867b, true)
  stairs.box(0, level + 2.01, 0, 4.42, 0.27, 2.81, 0xcac1ab, true)
  stairs.box(0, level + 2.27, 0, 4.03, 0.22, 2.27, 0x535956, true)
  stairs.box(0, level + 1.414, 1.282, 3.54, 0.687, 0.051, 0x443938)
  labels.add(...stairs.point(0, level + 1.447, 1.316), yaw, 3.35, 0.517, 'ELECTRICITATEA', '#ded0a0', '#3d433f')
  for (const d of [-1, 1])
    for (const h of [1.176, 1.673]) stairs.box(1.698 * d, level + h, 1.313, 0.057, 0.061, 0.038, 0xd4ac70)
  stairs.emit(root, palette.stone, 'Vidraru / soclu')
  const skin = new Batch().frame(x, z, yaw)
  skin.altitude = level + 2.38
  const steel = 0x9ca5a3,
    polish = 0xc2c5bd,
    patina = 0x526266
  // Each profile is a plane through one piece of folded sheet metal. The
  // asymmetry of the shoulders carries the line from one hand to the other.
  type Profile = [x: number, y: number, z: number, radius: number, depth: number]
  function loft(rows: Profile[], tint: number, sides = 8) {
    function p(row: Profile, i: number): Vec {
      const [a, h, b, w, d] = row,
        t = ((i + 0.5) * Math.PI * 2) / sides
      return [a + w * Math.cos(t), h, b + d * Math.sin(t)]
    }
    for (let j = 1; j < rows.length; j++) {
      const a = rows[j - 1],
        b = rows[j]
      for (let i = 0; i < sides; i++) {
        const shade = 0.96 + 0.12 * Math.sin(i * 3.1 + j) + 0.08 * Math.sin(i * 0.97)
        skin.quad(p(a, i + 1), p(a, i), p(b, i), p(b, i + 1), tint, undefined, shade)
      }
    }
    for (const a of [rows[0], rows[rows.length - 1]])
      for (let i = 0; i < sides; i++) {
        const c: Vec = [a[0], a[1], a[2]]
        skin.quad(c, p(a, i), p(a, i + 1), c, tint)
      }
  }
  function beam(a: Vec, b: Vec, r: number, t: number, tint: number) {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b)
    const dir = v.clone().sub(u).normalize()
    const n = new T.Vector3(-dir.y, dir.x, 0).normalize(),
      k = new T.Vector3().crossVectors(dir, n)
    function q(origin: T.Vector3, w: number, i: number): Vec {
      const angle = (Math.PI * i) / 3
      return origin
        .clone()
        .addScaledVector(n, w * Math.cos(angle))
        .addScaledVector(k, w * 0.85 * Math.sin(angle))
        .toArray()
    }
    for (let i = 0; i < 6; i++)
      skin.quad(q(u, r, i), q(u, r, i + 1), q(v, t, i + 1), q(v, t, i), tint, undefined, 1 - 0.085 * (i % 3))
  }
  for (const s of [-1, 1]) {
    const f = s < 0 ? 0.29 : -0.27
    loft(
      [
        [s * 1.52, 0, f + 0.14, 0.333, 0.63],
        [s * 1.52, 0.194, f + 0.113, 0.341, 0.577],
        [s * 1.49, 0.38, f - 0.06, 0.246, 0.296],
      ],
      patina
    )
    loft(
      [
        [s * 1.49, 0.26, f - 0.06, 0.243, 0.243],
        [s * 1.32, 1.31, f - 0.139, 0.344, 0.32],
        [s * 1.18, 2.23, f + 0.031, 0.259, 0.303],
        [s * 0.79, 3.54, f * 0.41, 0.441, 0.48],
        [s * 0.5, 4.37, f * 0.34, 0.514, 0.492],
      ],
      steel
    )
    beam([s * 1.16, 2.26, f + 0.239], [s * 0.53, 4.1, f * 0.26 + 0.34], 0.093, 0.204, polish)
  }
  loft(
    [
      [0.02, 3.89, -0.035, 0.822, 0.52],
      [0.04, 4.43, -0.026, 1.021, 0.611],
      [-0.129, 5.02, -0.04, 0.726, 0.469],
      [-0.223, 5.53, -0.01, 0.961, 0.563],
      [-0.042, 6.35, 0.04, 1.264, 0.656],
      [0.14, 6.72, 0.071, 1.092, 0.529],
      [0.32, 6.96, 0.023, 0.49, 0.332],
    ],
    steel,
    10
  )
  loft(
    [
      [-0.034, 4.37, -0.026, 1.05, 0.637],
      [-0.056, 4.59, -0.014, 0.956, 0.6],
    ],
    patina
  )
  for (const s of [-1, 1]) {
    beam([s * 0.72 - 0.153, 5.64, 0.43], [s * 0.931 + 0.12, 6.64, 0.28], 0.133, 0.235, polish)
    beam([0.164, 6.3, 0.575], [s * 0.933, 6.6, 0.427], 0.15, 0.095, steel)
  }
  loft(
    [
      [0.232, 6.64, 0.02, 0.37, 0.354],
      [0.38, 7.248, 0, 0.285, 0.353],
      [0.419, 7.31, 0.048, 0.369, 0.434],
      [0.512, 7.961, -0.037, 0.424, 0.45],
      [0.431, 8.209, -0.054, 0.182, 0.284],
    ],
    polish,
    8
  )
  loft(
    [
      [0.537, 7.803, -0.105, 0.447, 0.444],
      [0.476, 8.082, -0.103, 0.412, 0.416],
      [0.424, 8.274, -0.074, 0.304, 0.341],
      [0.39, 8.386, -0.086, 0.1, 0.132],
    ],
    patina
  )
  beam([0.747, 7.874, 0.28], [0.799, 7.547, 0.431], 0.068, 0.084, steel)
  const left: Vec = [-3.74, 7.18, 0.06],
    right: Vec = [2.474, 9.43, 0.17]
  beam([-1.04, 6.39, 0.13], [-2.506, 6.11, 0.174], 0.449, 0.324, steel)
  beam([-2.481, 6.065, 0.164], left, 0.328, 0.177, polish)
  beam([1.13, 6.48, 0.06], [1.999, 7.946, -0.146], 0.421, 0.328, steel)
  beam([1.969, 7.9, -0.146], right, 0.298, 0.186, polish)
  for (const [a, b, c] of [left, right])
    loft(
      [
        [a, b - 0.225, c, 0.181, 0.17],
        [a, b, c, 0.265, 0.238],
        [a, b + 0.285, c, 0.165, 0.161],
      ],
      polish,
      6
    )
  const bolt: Vec[] = [
    [-6.49, 5.308, 0.143],
    left,
    [-1.85, 8.71, 0.172],
    [-2.38, 7.437, 0.181],
    [0.67, 9.23, 0.16],
    [0.09, 8.17, 0.169],
    right,
    [4.49, 10.471, 0.137],
    [3.711, 9.38, 0.157],
    [6.951, 11.91, 0.132],
  ]
  for (let i = 1; i < bolt.length; i++)
    beam(bolt[i - 1], bolt[i], i === 1 ? 0.018 : 0.195, i === bolt.length - 1 ? 0.013 : 0.196, 0xe5e7db)
  const metal = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.28,
    roughness: 0.394,
    side: T.DoubleSide,
  })
  skin.emit(root, metal, 'Vidraru / purtătorul fulgerului')
}
