import { Coach, black, iron, chrome, trim, tube, mix, tau } from './fabrication.ts'
import { axle, green, cream, gold, type Shell } from './aro-kit.ts'
import type { P } from '../forms.ts'

/** Sidewalls and the pressed steel dish use one radial profile. Traffic wheels
 * are part of the body batch, with negative finish for the axle shader. */
export function tyre(f: Coach, s: number, z: number, articulated: boolean) {
  const radius = axle.y,
    x = articulated ? 0 : axle.x,
    y = articulated ? 0 : radius
  const finish = (c: number) => (articulated ? c : -2 - c)
  const n = f.detailed ? 26 : 12
  const vertex = (a: number, w: number, r: number): P => [s * (x + w), y + Math.cos(a) * r, z + Math.sin(a) * r]
  const turn = (color: number, profile: number[][], shine = 0) => {
    f.grid(
      color,
      n,
      profile.length - 1,
      (u, v) => {
        const [w, r] = profile[Math.round(v * (profile.length - 1))]
        return vertex(u * tau, w, r)
      },
      finish(shine)
    )
  }
  turn(0x1e211f, [
    [-0.109, 0],
    [-0.109, 0.303],
    [-0.097, 0.354],
    [-0.082, 0.368],
    [0.082, 0.368],
    [0.103, 0.353],
    [0.114, 0.307],
    [0.108, 0.245],
    [0.097, 0.212],
  ])
  // Offset blocks in the mud tyre shoulder. A sparse representation keeps
  // the silhouette legible without rebuilding the complete tread on a cab swap.
  const count = f.detailed ? 36 : 20
  for (const sign of [-1, 1]) {
    f.grid(
      0x2d2e28,
      count * 2,
      2,
      (u, v) => {
        const up = Math.round(u * count * 2) % 2
        return vertex(
          tau * u + sign * (v * 0.039 + 0.034),
          sign * (v * 0.101 - 0.002),
          radius - (up ? 0.0 : 0.014) - (v === 1 ? 0.014 : 0)
        )
      },
      finish(0.008)
    )
  }
  turn(
    0x30322d,
    [
      [0.108, 0.244],
      [0.119, 0.228],
      [0.113, 0.205],
      [0.082, 0.179],
      [0.089, 0],
    ],
    0.045
  )
  turn(
    0xd0c8ab,
    [
      [0.113, 0.223],
      [0.122, 0.215],
      [0.121, 0.205],
      [0.104, 0.198],
      [0.088, 0.162],
      [0.128, 0.117],
      [0.13, 0],
    ],
    0.28
  )
  turn(
    iron,
    [
      [0.133, 0.084],
      [0.143, 0.077],
      [0.143, 0],
    ],
    0.32
  )
  turn(
    0x292a27,
    [
      [0.143, 0.063],
      [0.15, 0.053],
      [0.151, 0],
    ],
    0.078
  )
  if (f.detailed) {
    turn(
      chrome,
      [
        [0.149, 0.045],
        [0.155, 0.044],
        [0.155, 0.038],
        [0.149, 0.033],
      ],
      0.48
    )
    turn(
      0x902d1d,
      [
        [0.154, 0.031],
        [0.155, 0],
      ],
      0.12
    )
    turn(
      0x373932,
      [
        [0.106, 0.266],
        [0.116, 0.27],
        [0.114, 0.278],
      ],
      0.031
    )
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    f.grid(
      black,
      f.detailed ? 12 : 6,
      1,
      (u, v) => {
        const rad = 0.157 + v * 0.025 * Math.cos(u * tau)
        return vertex(
          a + v * 0.24 * Math.sin(u * tau),
          0.096 + Math.abs(0.162 - rad) * (rad > 0.162 ? 0.45 : 0.9),
          rad
        )
      },
      finish(0.02)
    )
    if (f.detailed) {
      f.rod(iron, vertex(a + 0.63, 0.128, 0.102), vertex(a + 0.63, 0.137, 0.102), 0.0145, 8, trim)
      f.rod(cream, vertex(a + 0.63, 0.136, 0.102), vertex(a + 0.63, 0.148, 0.102), 0.0095, 6, trim)
    }
  }
}

export function runningBoard(f: Shell) {
  const dark = 0x282825
  // Ladder chassis, rear axle and the separate differential bowl behind the spare.
  f.box(0x292b27, 0, 0.427, -0.05, 1.227, 0.164, 3.825)
  for (const s of [-1, 1]) {
    f.box(dark, s * 0.464, 0.374, -0.049, 0.102, 0.136, 3.796)
    f.box(black, s * 0.79, 0.369, -0.088, 0.161, 0.064, 1.361)
    f.box(chrome, s * 0.837, 0.385, -0.088, 0.071, 0.036, 1.386, 0.31)
    if (f.detailed)
      for (let k = -2; k <= 2; k++) f.box(dark, s * 0.83, 0.402, -0.088 + k * 0.208, 0.081, 0.013, 0.142)
    for (const z of [axle.front, axle.rear]) {
      f.box(0x23221f, s * 0.744, 0.385, z + 0.438, 0.224, 0.394, 0.021)
      f.rod(iron, [s * 0.605, 0.31, z], [s * 0.501, 0.584, z + 0.231], 0.033, 7, 0.19)
      if (f.detailed) f.rod(chrome, [s * 0.595, 0.329, z], [s * 0.541, 0.492, z + 0.106], 0.021, 8, 0.35)
    }
    for (const dz of [0, 0.025]) {
      const arc: P[] = []
      for (let j = 0; j <= 5; j++) {
        const t = j / 5
        arc.push([s * 0.505, 0.309 + dz + 0.065 * (2 * t - 1) ** 2, axle.rear + 0.814 * (t - 0.5)])
      }
      tube(f, dark, arc, 0.022, 0.021, 5)
    }
  }
  for (const z of [axle.front, axle.rear]) {
    f.rod(iron, [-0.726, 0.361, z], [0.726, 0.361, z], 0.05, 8, 0.08)
    f.ball(dark, 0, 0.34, z, 0.15, 0.123, 0.122, 8, 0.12)
  }
  tube(
    f,
    0x514b3e,
    [
      [-0.38, 0.29, 1.302],
      [-0.53, 0.28, 1.622],
      [-0.53, 0.27, 1.996],
    ],
    0.041,
    0.41,
    9
  )
  f.rod(0x131413, [-0.53, 0.27, 1.993], [-0.53, 0.27, 2], 0.034, 9)
}

export function timberRack(f: Shell) {
  const steel = 0x2a2b27
  for (const z of [-0.157, 0.647, 1.441]) {
    f.box(steel, 0, 1.886, z, 1.598, 0.028, 0.048, 0.22)
    for (const s of [-1, 1]) {
      f.box(iron, s * 0.759, 1.835, z, 0.034, 0.105, 0.071, 0.13)
      f.rod(chrome, [s * 0.759, 1.852, z], [s * 0.787, 1.852, z], 0.013, 6, trim)
    }
  }
  for (const s of [-1, 1]) {
    const rail = s * 0.702
    tube(
      f,
      steel,
      [
        [rail, 1.882, -0.237],
        [rail, 1.946, -0.237],
        [rail, 1.973, -0.196],
        [rail, 1.973, 1.484],
        [rail, 1.949, 1.523],
        [rail, 1.883, 1.523],
      ],
      0.014,
      0.24,
      7
    )
    f.rod(steel, [rail, 1.889, 0.647], [rail, 1.977, 0.647], 0.014, 6, 0.22)
  }
  // A stack of freshly cut fence rails marked for the state timber monopoly.
  for (let i = 0; i < 6; i++) {
    const x = -0.545 + i * 0.129,
      z = 0.59 + 0.05 * Math.sin(i * 3.71),
      length = 1.986 + 0.183 * Math.cos(i * 3.42)
    const color = [0x806344, 0x6a4830, 0x9a7048][i % 3]
    f.box(color, x, 1.94, z, 0.125, 0.077, length, 0.011)
    const end = z + length * 0.5
    f.box(0xb79060, x, 1.94, end, 0.115, 0.069, 0.004)
    f.box(i % 2 ? 0xa73b25 : green, x, 1.938, end + 0.003, 0.018, 0.065, 0.003)
    if (f.detailed)
      for (let k = -1; k <= 1; k++) {
        const shift = 0.033 * k + 0.008 * Math.cos(i * 9 + k)
        f.grid(
          0x79502a,
          1,
          6,
          (u, v) => [x + shift + 0.002 * u + 0.004 * Math.sin(10 * v + i), 1.979, z + length * (v - 0.5) * 0.95],
          0.02
        )
      }
  }
  const bx = 0.432
  f.box(green, bx, 1.94, 0.591, 0.336, 0.081, 1.21, 0.11)
  f.box(0x3e5942, bx, 1.979, 0.591, 0.35, 0.015, 1.23, 0.16)
  for (let i = 0; i < 3; i++) f.box(0x4b6854, bx + 0.086 * (i - 1), 1.989, 0.592, 0.048, 0.009, 1.148, 0.09)
  for (const z of [0.114, 1.197]) {
    const web: P[] = [
      [-0.658, 1.872, z],
      [-0.635, 1.979, z],
      [-0.599, 1.984, z],
      [0.185, 1.984, z],
      [0.211, 1.879, z],
    ]
    f.grid(
      gold,
      web.length - 1,
      1,
      (u, v) => {
        const [x, y, a] = web[Math.round(u * (web.length - 1))]
        return [x, y, mix(a - 0.023, a + 0.023, v)]
      },
      0.035
    )
    f.box(0x4e3c28, -0.212, 1.984, z, 0.88, 0.009, 0.049, 0.11)
    f.box(gold, -0.212, 1.989, z, 0.88, 0.005, 0.033, 0.089)
    f.box(iron, -0.642, 1.936, z, 0.023, 0.04, 0.063, 0.17)
    f.box(cream, -0.655, 1.936, z, 0.009, 0.023, 0.053, 0.31)
  }
}
