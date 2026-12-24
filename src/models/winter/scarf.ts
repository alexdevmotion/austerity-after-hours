import { MathUtils } from 'three'
import type { Forms, P } from '../forms.ts'
import { at } from './cut.ts'

const claret = 0x9b273a
const merlot = 0x711f33
const thread = 0xbe6d54

/** The turns round the neck, the tucked end under the lapels and the loose
 * end crossing the left shoulder. */
export function scarf(f: Forms) {
  const n = 56
  // Four turns of a flat strip of knitting. Each lies a finger's width over
  // the last, sinks where the neck pulls it in and bunches at the throat.
  const turns = [
    { y: 0.628, r: 0.121, deep: 0.148, tall: 0.05, tilt: -0.026, tint: merlot, at: 0.4 },
    { y: 0.655, r: 0.112, deep: 0.138, tall: 0.048, tilt: 0.02, tint: claret, at: 1.9 },
    { y: 0.683, r: 0.101, deep: 0.126, tall: 0.046, tilt: -0.012, tint: merlot, at: 3.6 },
    { y: 0.706, r: 0.088, deep: 0.112, tall: 0.04, tilt: 0.014, tint: claret, at: 5 },
  ]
  const across = 7
  for (const turn of turns) {
    const place = (i: number, j: number): P => {
      const a = (2 * Math.PI * i) / n
      const x = Math.sin(a),
        z = Math.cos(a)
      const t = j / across,
        roll = Math.sin(t * Math.PI)
      // Two soft creases wander along the strip.
      const crease =
        Math.exp(-(((t - 0.42 - 0.13 * Math.sin(2 * a + turn.at)) / 0.09) ** 2)) +
        0.7 * Math.exp(-(((t - 0.72 - 0.1 * Math.sin(3 * a - turn.at)) / 0.07) ** 2))
      const bunch = 0.003 * Math.sin(7 * a + 5 * t + turn.at) * Math.max(0, z)
      const out = 0.017 * roll ** 0.6 - 0.0065 * crease + bunch
      return [
        x * (turn.r + out),
        turn.y + turn.tall * (t - 0.5) + turn.tilt * x + 0.03 * (1 - z) + 0.004 * Math.sin(3 * a + turn.at),
        -0.019 + z * (turn.deep + out),
      ]
    }
    f.patch(
      turn.tint,
      n,
      across,
      place,
      -1,
      (_, j) => 0.51 + 0.46 * Math.sin((Math.PI * (j + 0.6)) / (across + 1.2)) ** 0.5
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
