import type { P } from '../forms.ts'
import { Coach, black, chrome, iron, tau, tube } from './fabrication.ts'
import { Lastun, Trabant, Logan, Volga } from './profiles.ts'
import type { instruments } from './instruments.ts'

const key = 0x1c1d1d,
  bone = 0xddcdb3,
  wood = 0x722e1c,
  aluminum = 0x92968f

/** The steering rim is shared with the glove rig. The hub, horn bar and
 * trademark are molded in that same rotating frame. */
export function periodWheel(f: Coach, style: number) {
  const formal = style === Volga,
    east = style === Trabant
  for (const s of [-1, 1]) {
    const c = formal ? 0x221f1c : style === Logan ? 0x393d42 : 0x303133
    const h = formal ? 0.026 : east ? 0.044 : 0.036
    const w = style === Logan ? 0.032 : formal ? 0.014 : 0.016
    f.panel(
      c,
      [
        [s * 0.012, 0, 0.005],
        [s * 0.011, -0.041, 0.003],
        [s * 0.164, h - w * 1.41, 0.006],
        [s * 0.162, h, 0.006],
      ],
      0.063
    )
    f.panel(
      key,
      [
        [s * 0.014, -0.044, -0.016],
        [s * 0.012, -0.041, 0.003],
        [s * 0.164, h - w * 1.41, 0.006],
        [s * 0.164, h - w * 1.49, -0.014],
      ],
      0.063
    )
    f.rod(c, [s * 0.011, -0.007, 0.001], [s * 0.161, h - w * 0.719, -0.004], w * 0.814, 10, 0.077, w * 0.722)
    if (formal) {
      f.rod(chrome, [s * 0.027, 0.001, 0.01], [s * 0.158, h - 0.003, 0.01], 0.0053, 9, 0.67)
      f.rod(chrome, [s * 0.027, -0.022, 0.01], [s * 0.158, h - 0.017, 0.01], 0.0032, 8, 0.64)
      f.rod(chrome, [s * 0.038, -0.012, 0.011], [s * 0.137, -0.006, 0.013], 0.0038, 8, 0.62)
      f.rod(chrome, [s * 0.137, -0.006, 0.013], [s * 0.149, h - 0.012, 0.009], 0.0024, 7, 0.62)
    } else if (style === Lastun) {
      for (let j = 0; j < 4; j++)
        f.box(0x161716, s * (0.064 + 0.007 * j), -0.001 + 0.002 * j, 0.009, 0.003, 0.021, 0.005, 0.041)
    }
  }
  if (formal || east) {
    f.rod(key, [0, 0, -0.041], [0, 0, 0.012], 0.044, 24, 0.123, 0.039)
    f.rod(formal ? chrome : iron, [0, 0, 0.012], [0, 0, 0.017], 0.038, 24, 0.548, 0.036)
    f.rod(key, [0, 0, 0.017], [0, 0, 0.023], 0.033, 24, 0.131, 0.029)
    if (east) {
      const shape: P[] = [
        [0.017, 0.009, 0.025],
        [0, 0.016, 0.025],
        [-0.016, 0.01, 0.025],
        [-0.006, 0.002, 0.025],
        [0.012, 0, 0.025],
        [0.015, -0.008, 0.025],
        [0.003, -0.015, 0.025],
        [-0.014, -0.011, 0.025],
      ]
      tube(f, bone, shape, 0.0018, 0.442, 6)
    } else {
      f.rod(0x882220, [0, 0, 0.023], [0, 0, 0.025], 0.022, 16, 0.21)
      for (let i = 0; i < 5; i++) {
        const point = (a: number, r: number): P => [Math.sin(a) * r, Math.cos(a) * r, 0.026]
        const a = (tau * i) / 5
        f.panel(
          0xd0a14f,
          [[0, 0, 0.026], point(a - 0.625, 0.0078), point(a, 0.0185), point(a + 0.625, 0.0078)],
          0.463
        )
      }
    }
  } else {
    const logan = style === Logan
    if (logan) {
      f.rod(0x393d42, [0, -0.026, 0.004], [0, -0.164, -0.004], 0.041, 12, 0.045, 0.02)
      f.bezel(0x383c41, 0, -0.013, -0.039, 0.165, 0.112, 0.065, 0.044, 0.048)
    } else {
      f.bezel(0x46433e, 0, -0.003, -0.029, 0.107, 0.081, 0.047, 0.009, 0.048)
      f.bezel(0x2d2b29, 0, -0.003, 0.016, 0.096, 0.073, 0.006, 0.003, 0.044)
      for (let i = 0; i < 6; i++) f.box(0x4c4945, -0.032 + 0.013 * i, -0.028, 0.023, 0.004, 0.004, 0.002, 0.054)
    }
    const z = logan ? 0.029 : 0.024
    for (const [color, r, d] of [
      [aluminum, 1, z],
      [logan ? 0x203a52 : key, 0.81, z + 0.001],
    ]) {
      const outline: P[] = [
        [-0.019 * r, 0.015 * r, d],
        [0.019 * r, 0.015 * r, d],
        [0.015 * r, -0.008 * r, d],
        [0, -0.018 * r, d],
        [-0.015 * r, -0.008 * r, d],
      ]
      f.panel(color, outline, 0.32)
    }
    f.rod(bone, [-0.009, 0.005, z + 0.002], [0.009, 0.005, z + 0.002], 0.0016, 5, 0.336)
    if (!logan) {
      tube(
        f,
        bone,
        [
          [-0.009, 0.001, z + 0.002],
          [0, -0.004, z + 0.002],
          [0.009, 0.001, z + 0.002],
        ],
        0.0014,
        0.347,
        5
      )
    } else {
      // Raised facets on the early blue bonnet shield.
      f.panel(
        0x325974,
        [
          [-0.014, 0.001, z + 0.002],
          [0.014, 0.001, z + 0.002],
          [0, -0.013, z + 0.002],
        ],
        0.247
      )
      f.panel(
        0x1e3557,
        [
          [0, 0.001, z + 0.003],
          [0.014, 0.001, z + 0.003],
          [0, -0.013, z + 0.003],
        ],
        0.24
      )
    }
  }
}

export function periodCluster(f: Coach, style: number, x: number, y: number, z: number, vinyl: number) {
  if (style === Trabant) {
    // East German single speedometer cowl plus a smaller add-on rev gauge.
    f.rod(key, [x, y, z - 0.084], [x, y, z + 0.004], 0.084, 36, 0.069, 0.077)
    f.rod(black, [x + 0.128, y - 0.018, z - 0.047], [x + 0.128, y - 0.018, z + 0.002], 0.056, 23, 0.093, 0.047)
    f.bezel(0x424143, x - 0.119, y - 0.008, z - 0.103, 0.095, 0.113, 0.108, 0.013, 0.067)
    for (let i = 0; i < 4; i++) {
      const a = x - 0.15 + 0.021 * i
      f.bezel(key, a, y - 0.005, z + 0.003, 0.02, 0.039, 0.013, 0.003, 0.053)
      f.bezel(
        [0xd69443, 0x35655c, 0xcc863c, 0xb73228][i],
        a,
        y - 0.005,
        z + 0.015,
        0.017,
        0.031,
        0.009,
        0.003,
        0.117
      )
      f.box(bone, a, y + 0.005, z + 0.024, 0.009, 0.002, 0.002)
    }
  } else if (style === Volga) {
    f.bezel(wood, x, y - 0.009, z - 0.113, 0.454, 0.164, 0.113, 0.017, 0.052)
    f.bezel(chrome, x, y - 0.006, z - 0.001, 0.436, 0.148, 0.004, 0.011, 0.448)
    f.bezel(0x1b201d, x, y - 0.006, z + 0.002, 0.428, 0.14, 0.003, 0.01, 0.044)
    f.bezel(black, x, y + 0.071, z - 0.134, 0.476, 0.017, 0.162, 0.006, 0.081)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const px = x + s * 0.178,
          py = y + 0.032 - i * 0.029
        f.rod(0x777972, [px, py, z + 0.004], [px, py, z + 0.009], 0.011, 12, 0.304)
        f.rod([0x543231, 0x384437, 0x413b2b][i], [px, py, z + 0.009], [px, py, z + 0.011], 0.008, 12, 0.155)
      }
  } else if (style === Logan) {
    f.bezel(vinyl, x, y - 0.009, z - 0.119, 0.391, 0.181, 0.116, 0.077, 0.053)
    f.bezel(0x222528, x, y - 0.01, z - 0.007, 0.375, 0.157, 0.011, 0.072, 0.041)
    f.grid(
      vinyl,
      28,
      2,
      (u, v) => {
        const a = Math.PI * u
        return [x + 0.207 * Math.cos(a), y - 0.027 + 0.122 * Math.sin(a) - 0.009 * v, z - 0.12 + 0.168 * v]
      },
      0.055
    )
    f.grid(
      0x1e2224,
      28,
      1,
      (u, v) => {
        const a = Math.PI * u
        return [x + (0.207 - 0.012 * v) * Math.cos(a), y - 0.036 + (0.122 - 0.013 * v) * Math.sin(a), z + 0.048]
      },
      0.043
    )
  } else {
    f.bezel(vinyl, x, y - 0.014, z - 0.127, 0.364, 0.164, 0.124, 0.013, 0.038)
    f.bezel(0x827b70, x, y - 0.009, z - 0.006, 0.351, 0.143, 0.01, 0.006, 0.146)
    f.bezel(key, x, y - 0.009, z + 0.002, 0.345, 0.136, 0.003, 0.004, 0.032)
    f.bezel(vinyl, x, y + 0.064, z - 0.058, 0.362, 0.024, 0.094, 0.007, 0.059)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        f.bezel(
          i === 1 && s < 0 ? 0x8c3324 : black,
          x + s * 0.153,
          y + 0.034 - i * 0.038,
          z + 0.005,
          0.022,
          0.031,
          0.018,
          0.004,
          0.053
        )
      }
  }
}

/** Lightly worn simulated wood under the windscreen, and the round outlets
 * of the plastic dashboards. The permit sits against the glovebox. */
export function periodTrim(
  f: Coach,
  print: ReturnType<typeof instruments>,
  style: number,
  reach: number,
  shelf: number,
  z: number
) {
  const logan = style === Logan,
    volga = style === Volga,
    mini = style === Lastun
  function radialVent(a: number, b: number, r: number) {
    f.rod(logan ? aluminum : iron, [a, b, z + 0.019], [a, b, z + 0.041], r + 0.008, 20, logan ? 0.302 : 0.173)
    f.rod(key, [a, b, z + 0.04], [a, b, z + 0.044], r + 0.005, 20, 0.059)
    f.rod(0x141718, [a, b, z + 0.044], [a, b, z + 0.045], r, 20, 0.04)
    for (let j = -2; j <= 2; j++) {
      const width = Math.sqrt(1 - (j * 0.363) ** 2) * r
      f.rod(
        0x404040,
        [a - width, b + j * r * 0.358, z + 0.046],
        [a + width, b + j * r * 0.358, z + 0.046],
        0.0019,
        4,
        0.084
      )
    }
    f.box(0x868880, a - 0.006, b, z + 0.049, 0.015, 0.006, 0.005, 0.166)
  }
  if (logan || mini) {
    for (const s of [-1, 1]) {
      radialVent(s * (mini ? 0.045 : 0.054), shelf + 0.007, mini ? 0.031 : 0.039)
      if (logan) radialVent(s * (reach - 0.066), shelf - 0.036, 0.038)
    }
  }
  if (volga) {
    f.grid(
      wood,
      63,
      13,
      (u, v) => [0.139 + u * (reach - 0.191), shelf - 0.069 + 0.091 * v, z + 0.021],
      0.162,
      (u, v) => 0.71 + 0.123 * Math.sin(u * 19 + v * 49) + 0.106 * Math.sin(v * 89 + 2.6 * Math.sin(u * 8))
    )
    for (const h of [-0.069, 0.023])
      f.rod(chrome, [0.135, shelf + h, z + 0.024], [reach - 0.053, shelf + h, z + 0.024], 0.0032, 6, 0.46)
    radialVent(reach - 0.067, shelf - 0.026, 0.037)
    radialVent(-reach + 0.067, shelf - 0.026, 0.037)
    f.rod(0xbaa57f, [0.433, shelf - 0.03, z + 0.022], [0.433, shelf - 0.03, z + 0.031], 0.014, 15, 0.41)
  } else if (style === Trabant) {
    f.bezel(0x776b54, 0.361, shelf - 0.106, z + 0.004, 0.423, 0.1, 0.036, 0.007, 0.13)
    for (let i = 0; i < 12; i++) {
      const b = shelf - 0.14 + 0.006 * i
      f.box(i % 2 ? 0x8c7351 : 0x6f5842, 0.362, b, z + 0.04, 0.399, 0.002, 0.003, 0.072)
    }
    f.rod(chrome, [0.169, shelf - 0.056, z + 0.044], [0.569, shelf - 0.056, z + 0.044], 0.0035, 6, 0.427)
    f.bezel(black, 0.36, shelf - 0.091, z + 0.041, 0.057, 0.019, 0.009, 0.004, 0.062)
    for (let i = 0; i < 4; i++) {
      const a = -0.072 + 0.05 * i
      f.bezel(
        [0x215351, 0x8f722a, 0x706544, 0x953c2d][i],
        a,
        shelf + 0.001,
        z + 0.034,
        0.038,
        0.033,
        0.014,
        0.006,
        0.131
      )
      f.box(bone, a, shelf + 0.009, z + 0.049, 0.011, 0.003, 0.002)
    }
  }
  const x = logan ? 0.231 : 0.217
  const y = shelf + (logan ? 0.043 : mini ? 0.004 : volga ? -0.018 : -0.01)
  if (logan) {
    // The municipal messenger has brought an entire file, complete with tabs.
    f.bezel(0x69634d, x, y - 0.033, z - 0.027, 0.212, 0.109, 0.029, 0.006, 0.027)
    for (let i = 0; i < 3; i++)
      f.box([0x91352c, 0xc09331, 0x205d84][i], x + 0.089, y + 0.033 - i * 0.017, z + 0.012, 0.052, 0.013, 0.005)
  }
  const depth = volga ? 0.027 : logan ? 0.021 : 0.024
  f.bezel(0x4d483e, x, y, z + depth - 0.008, 0.193, 0.068, 0.008, 0.003, 0.053)
  print.decal('pass', x, y, z + depth + 0.002, 0.187, 0.062)
  for (const s of [-1, 1]) f.box(0x9a8b71, x + 0.081 * s, y + 0.03, z + depth + 0.004, 0.018, 0.013, 0.001, 0.081)
}
