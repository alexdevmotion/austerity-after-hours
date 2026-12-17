import { MathUtils } from 'three'
import type { Forms, P } from '../forms.ts'
import { at } from './cut.ts'

const claret = 0x9b273a
const merlot = 0x711f33
const thread = 0xbe6d54

/** A loop at the nape, the tucked end under the lapels and the loose end
 * crossing the left shoulder. Ribs narrow as the wool stretches round it. */
export function scarf(f: Forms) {
  const n = 96
  for (const fold of [0, 1]) {
    const rows = fold
      ? [
          [0.661, 0.093, 0.122],
          [0.682, 0.113, 0.139],
          [0.699, 0.118, 0.141],
          [0.714, 0.111, 0.135],
          [0.724, 0.093, 0.119],
          [0.72, 0.061, 0.071],
        ]
      : [
          [0.61, 0.095, 0.135],
          [0.633, 0.123, 0.15],
          [0.653, 0.13, 0.159],
          [0.67, 0.134, 0.161],
          [0.688, 0.123, 0.145],
          [0.699, 0.09, 0.121],
        ]
    const place = (i: number, j: number): P => {
      const a = (2 * Math.PI * i) / n
      const x = Math.sin(a),
        z = Math.cos(a)
      const [y, rx, rz] = rows[j]
      const rib = i % 2 ? 0.0017 : 0
      const slope = (fold ? 0.014 : -0.021) * x + 0.029 * (1 - z)
      return [
        x * (rx + rib) + 0.003 * fold,
        y + slope + 0.004 * Math.sin(3 * a + fold),
        -0.019 + z * (rz + rib) + 0.007 * Math.sin(a + 0.4 * j),
      ]
    }
    f.patch(
      fold ? claret : merlot,
      n,
      rows.length - 1,
      place,
      -1,
      (i, j) => [0.62, 0.87, 1.04, 1.11, 1, 0.75][j] * (i % 2 ? 0.99 : 0.83)
    )
  }

  const bib = (i: number, j: number): P => {
    const t = j / 9
    const edge = (i - 11) / 11
    const x = edge * (0.002 + 0.108 * t) + 0.003 * Math.sin(t * 5)
    const y = 0.39 + 0.278 * t + 0.007 * edge * t
    return at(x, y, 1, 0.007 + 0.014 * Math.sin(t * Math.PI) - 0.005 * edge * edge + (i % 2 ? 0.001 : 0))
  }
  f.patch(merlot, 22, 9, bib, -1, (i, j) => (0.72 + j * 0.029) * (i % 2 ? 1 : 0.72))
}

export function looseEnd(f: Forms) {
  const path = [
    [0.743, -0.047, -0.128, 0.51],
    [0.758, -0.053, -0.159, 0.57],
    [0.755, -0.062, -0.186, 0.63],
    [0.718, -0.07, -0.209, 0.72],
    [0.653, -0.084, -0.215, 0.84],
    [0.597, -0.096, -0.251, 0.97],
    [0.531, -0.104, -0.26, 1],
    [0.454, -0.108, -0.262, 1],
    [0.416, -0.112, -0.26, 1],
    [0.398, -0.111, -0.26, 1],
    [0.392, -0.11, -0.26, 1],
    [0.383, -0.108, -0.26, 1],
    [0.377, -0.107, -0.26, 1],
    [0.367, -0.106, -0.26, 1],
  ]
  const w = 24
  const p = (i: number, j: number, extrude = 0): P => {
    const [y, x, z, gather] = path[j]
    const edge = i / (w / 2) - 1
    const fold = 0.007 * Math.sin(edge * 4.4 - j * 0.24) + 0.004 * edge * edge
    const lift = 0.006 * Math.cos(i * 0.32)
    return [
      x + edge * 0.057 * gather,
      y + edge * 0.014 + lift,
      z + fold - 0.02 * edge - 0.0011 * (i % 2) + extrude,
    ]
  }
  f.patch(
    claret,
    w,
    path.length - 1,
    p,
    -1,
    (i, j) => (0.84 + 0.172 * (i % 2)) * (0.79 + 0.2 * MathUtils.smoothstep(j, 1, 4))
  )
  for (const i of [0, w]) {
    f.patch(merlot, 1, path.length - 1, (k, j) => p(i, j, 0.007 * k), -1)
    f.path(
      merlot,
      path.map((_, j) => p(i, j)),
      0.0025,
      -1
    )
  }
  for (const j of [9, 11]) f.patch(thread, w, 1, (i, k) => p(i, j + k, -0.00066), -1)
  for (let i = 0; i <= w; i += 2) {
    const [x, y, z] = p(i, path.length - 1)
    const dy = 0.023 + 0.005 * Math.cos(i * 1.35)
    f.rod(
      i % 4 ? claret : merlot,
      [x, y, z],
      [x + 0.003 * Math.cos(i), y - dy, z - 0.009 + 0.005 * Math.sin(i)],
      0.0032,
      5,
      -1,
      0.0018
    )
  }
}
