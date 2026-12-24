import * as T from 'three'
import { hash, noise } from '../../../carpati/terrain/field.ts'
import { smooth } from '../../../carpati/terrain/shore.ts'

// The outer ridge is seen almost edge-on. Spend triangles along the
// skyline instead of sampling one tall peak at each corner of a broad grid.
// Each line runs from a glacial shoulder up to a sharp, broken crest and
// drops behind it. The saddle opens a view of the second, higher divide.
const front = [
  [0, 0],
  [0.09, 0.21],
  [0.22, 0.39],
  [0.37, 0.49],
  [0.51, 0.59],
  [0.63, 0.65],
  [0.74, 0.77],
  [0.835, 0.85],
  [0.9, 0.916],
  [0.96, 0.97],
  [1, 1],
  [1.145, 0.54],
  [1.38, 0.006],
]
const rear = [
  [0, 0.03],
  [0.22, 0.36],
  [0.54, 0.59],
  [0.715, 0.736],
  [0.83, 0.846],
  [0.923, 0.921],
  [0.965, 0.977],
  [1, 1],
  [1.16, 0.43],
  [1.41, 0.006],
]

function horizon(side: number) {
  const pos: number[] = []
  const faces: number[] = []
  const east = side === 2
  for (const high of [false, true]) {
    const lines = high ? rear : front
    const n = east ? 158 : high ? 416 : 521
    const base = pos.length / 3,
      seed = (high ? 17 : 6) + side * 21
    const profile = (x: number, k: number) => noise(x, seed + k)
    const cut = (x: number, k: number) => 1 - 2 * Math.abs(profile(x, k))
    for (let i = 0; i <= n; i++) {
      const along = east ? 1645 + (1757 * i) / n : -1080 + (4880 * i) / n
      const u = along + 23 * profile(along * 0.006, 0) + 3.6 * hash(i, seed)
      const blade = cut(u * 0.0034, 2),
        crack = cut(u * 0.0088, 3)
      const spur = profile(u * 0.0016, 1)
      // Long shoulders carry small teeth. A lone sharp peak would read as a cone.
      const val = high ? 474 + 104 * spur + 62 * blade : 262 + 96 * spur + 44 * blade
      const height =
        (val + 17 * crack + 8 * cut(u * 0.021, 6) + 5 * profile(u * 0.051, 8) + 2 * hash(i, seed + 7)) *
        (east ? 0.77 * smooth(1646, 1904, along) : smooth(-1080, 129, along))
      const cliff = 1 - smooth(-350, 426, along)
      const toe = (high ? 2788 : 2501) - (east ? 0 : 381 * cliff)
      const depth = (high ? 524 : 324) + 71 * profile(u * 0.0045, 10) + 34 * crack + 27 * profile(u * 0.008, 13)
      for (let j = 0; j < lines.length; j++) {
        const [run, lift] = lines[j]
        const mid = Math.sin(Math.PI * Math.min(1, run))
        const layer = run * depth
        const rubble = mid * (6 * noise(u * 0.037, layer * 0.03) + 4 * hash(i, seed * j))
        // Spurs run down between gullies and widen towards the valley.
        const rib = cut((u + layer * 0.35) * 0.0094, 12) + 0.5 * cut((u - layer * 0.22) * 0.023, 14)
        const drift = mid * (34 * profile(along * 0.002, 9) + 7 * profile(along * 0.011, 7))
        const q = along + drift + mid * hash(i, j) * 2.65
        const b = toe + layer + mid * (17 * rib + 14 * crack)
        const y = height * (lift + mid * (0.105 * rib - 0.05 + 0.034 * crack)) + rubble - 5
        const x = east ? b - 3057 : side ? -b : -q
        const z = side ? -q : -b
        const s = base + i * lines.length + j
        if (i && j) {
          const c = s - lines.length
          if (side === 1) faces.push(c - 1, s, c, c - 1, s - 1, s)
          else faces.push(c - 1, c, s, c - 1, s, s - 1)
        }
        pos.push(x, y, z)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}
export function divide(group: T.Group, material: T.Material) {
  for (let side = 0; side < 3; side++) {
    const ridge = new T.Mesh(horizon(side), material)
    ridge.name = 'Făgăraș / creasta din zare'
    group.add(ridge)
  }
}
