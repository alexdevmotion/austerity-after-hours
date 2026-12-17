import * as T from 'three'
import { Forms, type P } from '../forms.ts'

const copper = 0xd49b54,
  porcelain = 0xf8e2b4,
  shell = 0x263957,
  ink = 0x101725

/** The needle follows the active cell bank and the inductive recharge.
 * Its ivory dial, enamel case and brass rim echo the radio in Ilie's pack. */
export function dial(parent: T.Group, material: T.Material) {
  const f = new Forms()
  f.loft(
    ink,
    0,
    [
      [-0.119, 0.061, 0.06],
      [-0.104, 0.068, 0.069],
      [-0.025, 0.063, 0.057],
      [0.011, 0.052, 0.051],
    ],
    20,
    0.83,
    0.138
  )
  f.loft(
    shell,
    0,
    [
      [-0.105, 0.068, 0.062, 0.01],
      [-0.095, 0.071, 0.064, 0.012],
      [-0.038, 0.068, 0.058, 0.013],
      [-0.021, 0.064, 0.055, 0.01],
    ],
    24,
    0.74,
    0.36
  )
  const y = -0.066
  function bezel(c: number, start: number, r: number, end: number, s: number, finish: number) {
    f.loft(
      c,
      0,
      [
        [start, r, r, y],
        [end, s, s, y],
      ],
      32,
      1,
      finish,
      true
    )
  }
  bezel(ink, 0.063, 0.052, 0.077, 0.049, 0.33)
  bezel(copper, 0.076, 0.049, 0.081, 0.047, 0.71)
  bezel(ink, 0.081, 0.043, 0.083, 0.042, 0.19)
  bezel(porcelain, 0.083, 0.04, 0.084, 0.04, 0.07)
  // Silk-screened scale, hand-lettered identifier and the courier's tricolour.
  const at = (a: number, r: number, z = 0.0846): P => [Math.sin(a) * r, y + Math.cos(a) * r, z]
  for (let j = 0; j <= 32; j++) {
    const a = (j - 16) * 0.101
    const major = j % 4 === 0
    f.rod(
      j >= 26 ? 0xa3201e : ink,
      at(a, 0.0355),
      at(a, major ? 0.025 : j % 2 === 0 ? 0.029 : 0.0315),
      major ? 0.00105 : 0.00045,
      5
    )
    if (j)
      f.panel(j >= 27 ? 0xa3201e : 0x694730, [
        at(a, 0.036, 0.0844),
        at(a, 0.037, 0.0844),
        at(a - 0.102, 0.037, 0.0844),
        at(a - 0.102, 0.036, 0.0844),
      ])
  }
  const glyphs = [
    [
      [3, 5],
      [0, 5],
      [0, 0],
      [3, 0],
    ],
    [
      [0, 0],
      [1.5, 5],
      [3, 0],
      [2.5, 2],
      [0.5, 2],
    ],
    [
      [0, 0],
      [0, 5],
      [3, 0],
      [3, 5],
    ],
    [
      [0, 0],
      [1.5, 5],
      [3, 0],
      [2.5, 2],
      [0.5, 2],
    ],
    [
      [0, 5],
      [0, 0],
      [3, 0],
    ],
    [
      [3, 5],
      [0, 5],
      [0, 0],
      [3, 0],
      [3, 5],
    ],
  ]
  glyphs.forEach((g, i) =>
    f.path(
      ink,
      g.map(([x, v]) => [(i * 4.73 + x + (i === 5 ? 1 : 0) - 13.5) * 0.00121, y - 0.017 + v * 0.00127, 0.0846]),
      0.00053
    )
  )
  for (let i = 0; i < 3; i++)
    f.box([0x214c96, 0xf8bf4d, 0xa52323][i], (i - 1) * 0.006, y - 0.025, 0.0848, 0.006, 0.006, 0.001)
  for (const side of [-1, 1]) {
    const x = 0.031 * side
    f.ball(0x9a693c, x, y - 0.016, 0.084, 0.0026, 0.0026, 0.0012, 8, 0.4)
    f.rod(ink, [x - 0.0012, y - 0.017, 0.085], [x + 0.0012, y - 0.015, 0.085], 0.0004, 5)
    f.rod(ink, [x - 0.003, y - 0.006, 0.0846], [x + 0.003, y - 0.006, 0.0846], 0.00077, 5)
    if (side > 0) f.rod(ink, [x, y - 0.009, 0.0846], [x, y - 0.003, 0.0846], 0.00077, 5)
  }
  for (const side of [-1, 1]) {
    f.rod(copper, [side * 0.056, -0.103, 0.04], [side * 0.054, -0.02, 0.04], 0.005, 9, 0.65)
    f.rod(shell, [side * 0.055, -0.095, 0.04], [side * 0.053, -0.03, 0.04], 0.0078, 9, 0.26)
    for (let i = 0; i < 8; i++) {
      const off = -0.091 + 0.0079 * i
      f.rod(copper, [side * 0.054, off, 0.04], [side * 0.054, off + 0.003, 0.04], 0.008, 9, 0.47)
    }
  }
  const pointer = new Forms()
  pointer.rod(0xb72419, [0, -0.009, 0.086], [0, 0.033, 0.086], 0.0029, 8, 0.12, 0.0011)
  pointer.ball(ink, 0, 0, 0.086, 0.005, 0.005, 0.0028, 10, 0.2)
  pointer.ball(copper, 0, 0, 0.088, 0.0028, 0.0028, 0.0015, 10, 0.66)
  const body = new T.Mesh(f.geometry(), material)
  body.name = 'Canal 0 / cell gauge'
  const needle = new T.Mesh(pointer.geometry(), material)
  needle.position.y = y
  needle.name = 'Canal 0 / charge'
  body.add(needle)
  parent.add(body)
  return { body, needle }
}

/** Copper windings and a phosphor ladder sit over the same casting used
 * in the exterior view. Its six panes show remaining charge. */
export function winding(parent: T.Group, material: T.Material) {
  const f = new Forms()
  const back = 0x20324b
  f.loft(
    back,
    0.061,
    [
      [-0.081, 0.018, 0.036],
      [-0.072, 0.031, 0.047],
      [-0.046, 0.036, 0.049],
      [0.059, 0.036, 0.048],
      [0.084, 0.032, 0.048],
      [0.105, 0.019, 0.038],
    ],
    24,
    0.48,
    0.39
  )
  for (const side of [-1, 1]) {
    const z = side * 0.048
    f.rod(ink, [0.065, -0.059, z], [0.065, 0.055, z], 0.014, 10, 0.21)
    f.rod(copper, [0.065, -0.052, z], [0.065, 0.046, z], 0.011, 12, 0.66)
    for (let i = 0; i < 12; i++) {
      const y = -0.046 + 0.0074 * i
      f.rod(0xbe7640, [0.065, y, z], [0.065, y + 0.0052, z], 0.015, 10, 0.65)
    }
    f.rod(copper, [0.082, -0.065, 0.04 * side], [0.082, 0.054, 0.041 * side], 0.0037, 8, 0.68)
    f.rod(0x18202d, [0.078, -0.061, 0.042 * side], [0.078, 0.047, 0.042 * side], 0.0042, 8, 0.31)
    for (const y of [-0.055, 0.052]) {
      f.rod(back, [0.065, y - 0.009, z], [0.065, y + 0.009, z], 0.018, 10, 0.4)
      f.rod(copper, [0.064, y - 0.002, z], [0.064, y + 0.002, z], 0.0187, 10, 0.61)
      f.rod(0x132035, [0.088, y, 0.032 * side], [0.096, y, 0.032 * side], 0.0053, 10, 0.39)
      f.rod(0xb7af97, [0.095, y, 0.032 * side], [0.097, y, 0.032 * side], 0.0038, 10, 0.7)
      f.rod(ink, [0.097, y - 0.0017, 0.032 * side], [0.097, y + 0.0017, 0.032 * side], 0.00067, 5)
    }
  }
  const display = new Forms()
  f.box(copper, 0.097, 0.004, 0, 0.005, 0.089, 0.055, 0.68)
  f.box(ink, 0.1, 0.004, 0, 0.004, 0.084, 0.051, 0.23)
  for (let j = 0; j < 6; j++) {
    const y = 0.035 - 0.0126 * j
    f.box(0x26374a, 0.102, y, 0, 0.002, 0.008, 0.042, 0.41)
    display.box(0x477481, 0.1036, y, 0, 0.0018, 0.0062, 0.032, 0.1 + 5)
    for (const s of [-1, 1]) f.box(0xdec493, 0.1026, y, s * 0.021, 0.001, 0.002, 0.004, 0.26)
  }
  const body = new T.Mesh(f.geometry(), material)
  body.name = 'Canal 0 / copper windings'
  const panes = new T.Mesh(display.geometry(), material)
  panes.name = 'Canal 0 / phosphor ladder'
  parent.add(body, panes)
  const perPane = panes.geometry.index!.count / 6
  return (charge: number) => panes.geometry.setDrawRange(0, perPane * Math.ceil(6 * charge - 0.015))
}
