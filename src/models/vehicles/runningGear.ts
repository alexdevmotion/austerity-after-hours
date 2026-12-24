import { Coach, black, rubber, chrome, iron, trim, tau, tube } from './fabrication.ts'
import type { P } from '../forms.ts'
import { competitionWheel, sportRims, type SportRim } from './sport-rims.ts'
import { Sport } from './profiles.ts'
import { Dacia1100 } from '../../fleet.ts'
import { classicHub, classicRims, type ClassicRim } from './classic-rims.ts'
import { familySeat, savingsCharm } from './prize.ts'
import { seaCharm, sunhat } from './holiday.ts'
import { rallyCabin } from './rally.ts'

export type Rim =
  | 'classic'
  | 'work'
  | 'disc'
  | 'sport'
  | 'petal'
  | 'compact'
  | 'duroplast'
  | 'state'
  | 'service'
  | 'mini'
  | SportRim
  | ClassicRim
export const rimFor = (style: number): Rim =>
  style >= Dacia1100
    ? classicRims[style - Dacia1100]
    : style >= Sport
      ? sportRims[style - Sport]
      : style === 11
        ? 'mini'
        : style === 12
          ? 'duroplast'
          : style === 13
            ? 'service'
            : style === 14
              ? 'state'
              : style === 1 || style === 6
                ? 'work'
                : style === 2
                  ? 'disc'
                  : style === 3
                    ? 'petal'
                    : style === 4
                      ? 'sport'
                      : style === 7
                        ? 'compact'
                        : 'classic'

export function wheel(
  f: Coach,
  s: number,
  offset: number,
  y: number,
  z: number,
  r: number,
  detail = false,
  motorized = false,
  rim: Rim = 'classic',
  radialSegments = 12
) {
  const size = r / 0.31
  if (sportRims.includes(rim as SportRim))
    return competitionWheel(f, rim as SportRim, s, offset, y, z, size, detail, motorized)
  const crown =
    rim === 'mini'
      ? 0xb3ada0
      : rim === 'service'
        ? 0xa6acaf
        : rim === 'work'
          ? 0x777467
          : rim === 'disc'
            ? 0xc7c8b7
            : rim === 'sport'
              ? 0xb0a899
              : rim === 'compact'
                ? 0xe1e0cf
                : 0xaaa79d
  const vents =
    rim === 'mini'
      ? 6
      : rim === 'service'
        ? 8
        : rim === 'petal'
          ? 3
          : rim === 'sport'
            ? 5
            : rim === 'compact'
              ? 8
              : rim === 'work'
                ? 10
                : rim === 'disc'
                  ? 4
                  : 12
  // Negative finishes flag batched traffic wheels for axle motion in the shader.
  const whirl = (c: number, profile: number[][], finish = 0, segs = detail ? 28 : radialSegments) => {
    f.grid(
      c,
      segs,
      profile.length - 1,
      (u, v) => {
        const [x, rad] = profile[Math.round(v * (profile.length - 1))]
        return [s * (offset + x * size), y + size * rad * Math.cos(u * tau), z + size * rad * Math.sin(u * tau)]
      },
      motorized ? -2 - finish : finish
    )
  }
  function hubcap() {
    if (classicRims.includes(rim as ClassicRim)) {
      classicHub(f, rim as ClassicRim, s, offset, y, z, size, detail, motorized, whirl)
      return true
    }
    if (rim !== 'duroplast' && rim !== 'state') return false
    const official = rim === 'state'
    const capRadius = official ? 0.129 : 0.117
    // Chalk-white sidewall and the large domed, pressed-steel centre.
    if (official)
      whirl(
        0xdacdb1,
        [
          [0.101, 0.269],
          [0.103, 0.241],
          [0.1, 0.221],
        ],
        0.092
      )
    whirl(
      official ? 0x686967 : 0xc9d2c7,
      [
        [0.091, 0.195],
        [0.098, 0.193],
        [0.103, 0.179],
        [0.089, 0.168],
        [0.087, 0.101],
        [0.084, 0],
      ],
      0.266
    )
    whirl(
      iron,
      [
        [0.09, capRadius + 0.018],
        [0.095, capRadius + 0.007],
        [0.095, 0],
      ],
      0.136
    )
    whirl(
      chrome,
      [
        [0.093, capRadius + 0.006],
        [0.112, capRadius],
        [0.124, capRadius * 0.841],
        [0.133, capRadius * 0.617],
        [0.136, 0],
      ],
      trim
    )
    if (official) {
      whirl(
        black,
        [
          [0.131, 0.089],
          [0.135, 0.083],
          [0.129, 0.077],
        ],
        0.21
      )
      whirl(
        0x686967,
        [
          [0.137, 0.045],
          [0.142, 0.042],
          [0.143, 0],
        ],
        0.42
      )
      whirl(
        0x822421,
        [
          [0.143, 0.029],
          [0.145, 0.025],
          [0.145, 0],
        ],
        0.187
      )
    } else if (detail) {
      whirl(
        iron,
        [
          [0.13, 0.061],
          [0.136, 0.056],
          [0.133, 0.054],
        ],
        0.264
      )
    }
    return true
  }
  if (!detail) {
    whirl(rubber, [
      [-0.085, 0],
      [-0.086, 0.278],
      [-0.068, 0.309],
      [0.068, 0.309],
      [0.09, 0.278],
      [0.091, 0.192],
    ])
    if (hubcap()) return
    whirl(
      rim === 'classic' ? chrome : crown,
      [
        [0.089, 0.192],
        [0.096, 0.18],
        [0.075, 0.165],
        [0.077, 0],
      ],
      trim
    )
    whirl(
      rim === 'classic' ? iron : crown,
      [
        [0.079, 0.152],
        [0.086, 0.074],
        [0.083, 0],
      ],
      0.04
    )
    whirl(
      chrome,
      [
        [0.087, 0.078],
        [0.104, 0.053],
        [0.103, 0],
      ],
      trim
    )
    if (motorized)
      for (let i = 0; i < (rim === 'classic' ? 6 : vents); i++) {
        const a = (i * tau) / (rim === 'classic' ? 6 : vents)
        f.grid(
          0x151716,
          5,
          1,
          (u, v) => {
            const angle = a + (rim === 'petal' ? 0.385 : 0.196) * Math.sin(tau * u) * v,
              rad = (0.122 + (rim === 'sport' ? 0.034 : 0.017) * Math.cos(tau * u) * v) * size
            return [s * (offset + 0.086 * size), y + rad * Math.cos(angle), z + rad * Math.sin(angle)]
          },
          -2
        )
      }
    return
  }
  whirl(black, [
    [-0.09, 0],
    [-0.09, 0.209],
    [-0.098, 0.25],
    [-0.084, 0.294],
    [-0.073, 0.304],
    [0.073, 0.304],
    [0.091, 0.293],
    [0.098, 0.272],
    [0.1, 0.234],
    [0.094, 0.202],
    [0.093, 0.186],
  ])
  for (const a of [-0.062, -0.023, 0.016, 0.055]) {
    f.grid(
      0x252928,
      68,
      2,
      (u, v) => {
        const x = a + v * 0.035,
          ang = u * tau + Math.abs(x) * 1.3,
          rad = (Math.round(u * 68) % 2 ? 0.305 : 0.311) - 0.006 * (x / 0.091) ** 2
        return [s * (offset + x), y + rad * Math.cos(ang), z + rad * Math.sin(ang)]
      },
      0
    )
  }
  for (const rad of [0.211, 0.217, 0.279, 0.284])
    whirl(0x343834, [
      [0.097, rad - 0.002],
      [0.1, rad],
      [0.097, rad + 0.002],
    ])
  if (hubcap()) return
  if (rim !== 'classic') {
    // Dish, steel bucket, bolt circle and pressed vents. Blanked winter rims
    // and the cast taxi spokes read differently even with the wheels turning.
    whirl(
      0x484742,
      [
        [0.089, 0.196],
        [0.093, 0.186],
        [0.079, 0.176],
        [0.07, 0.136],
        [0.064, 0],
      ],
      0.12
    )
    whirl(
      crown,
      [
        [0.089, 0.198],
        [0.105, 0.192],
        [0.104, 0.183],
        [0.094, 0.177],
        [0.095, 0.148],
        [0.101, 0.104],
        [0.105, 0.052],
        [0.107, 0],
      ],
      0.51
    )
    whirl(
      0x686966,
      [
        [0.106, 0.186],
        [0.109, 0.182],
        [0.106, 0.178],
      ],
      trim
    )
    const petal = rim === 'petal',
      sport = rim === 'sport',
      work = rim === 'work'
    const spoke = petal || sport || rim === 'service'
    for (let i = 0; i < vents; i++) {
      const a = (i * tau) / vents
      const angle =
        rim === 'service'
          ? 0.278
          : rim === 'mini'
            ? 0.225
            : petal
              ? 0.62
              : sport
                ? 0.389
                : rim === 'disc'
                  ? 0.296
                  : 0.185
      const width = rim === 'mini' ? 0.011 : spoke ? 0.041 : rim === 'disc' ? 0.012 : 0.018
      f.grid(
        0x232528,
        spoke ? 15 : 9,
        1,
        (u, v) => {
          const arc = a + angle * Math.sin(tau * u) * v
          const rad = (spoke ? 0.129 : 0.148) + width * Math.cos(tau * u) * v
          return [s * (spoke ? 0.108 : 0.101), rad * Math.cos(arc), rad * Math.sin(arc)]
        },
        0.04
      )
      if (spoke) {
        const n = a + Math.PI / vents
        f.rod(
          crown,
          [s * 0.104, 0.067 * Math.cos(n), 0.067 * Math.sin(n)],
          [s * 0.101, 0.165 * Math.cos(n), 0.165 * Math.sin(n)],
          rim === 'service' ? 0.017 : 0.0265,
          7,
          0.54,
          rim === 'service' ? 0.011 : 0.017
        )
      }
    }
    const cap = rim === 'mini' ? 0.032 : work ? 0.061 : rim === 'disc' ? 0.052 : 0.047
    whirl(
      work ? 0x47473f : 0x89887f,
      [
        [0.104, cap + 0.018],
        [0.117, cap + 0.009],
        [0.117, cap],
        [0.118, 0],
      ],
      0.35
    )
    whirl(
      work || rim === 'mini' ? 0x282926 : crown,
      [
        [0.118, cap],
        [work ? 0.139 : 0.123, cap * 0.74],
        [work ? 0.139 : 0.124, 0],
      ],
      0.51
    )
    const bolts = rim === 'disc' || rim === 'mini' ? 3 : work ? 5 : 4
    for (let i = 0; i < bolts; i++) {
      const n = (i * tau) / bolts + 0.22,
        y = 0.077 * Math.sin(n),
        z = 0.077 * Math.cos(n)
      f.rod(black, [s * 0.102, y, z], [s * 0.118, y, z], 0.0145, 8, 0.1)
      f.rod(iron, [s * 0.113, y, z], [s * 0.123, y, z], 0.0105, 6, 0.47)
    }
    return
  }
  whirl(
    iron,
    [
      [0.092, 0.194],
      [0.097, 0.187],
      [0.081, 0.161],
      [0.079, 0.138],
      [0.081, 0],
    ],
    0.14
  )
  whirl(
    0xb1aaa0,
    [
      [0.098, 0.195],
      [0.104, 0.186],
      [0.096, 0.171],
      [0.081, 0.163],
      [0.079, 0.148],
      [0.087, 0.132],
      [0.098, 0.114],
      [0.099, 0],
    ],
    trim
  )
  whirl(
    chrome,
    [
      [0.096, 0.115],
      [0.106, 0.102],
      [0.115, 0.078],
      [0.118, 0.04],
      [0.119, 0],
    ],
    0.62
  )
  whirl(black, [
    [0.118, 0.04],
    [0.12, 0.038],
    [0.121, 0],
  ])
  whirl(
    chrome,
    [
      [0.122, 0.027],
      [0.125, 0.023],
      [0.126, 0],
    ],
    trim
  )
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    f.grid(
      0x0e1010,
      8,
      1,
      (u, v) => {
        const angle = a + 0.171 * v * Math.cos(u * tau),
          rad = 0.148 + 0.011 * v * Math.sin(u * tau)
        return [s * (offset + 0.089), y + rad * Math.cos(angle), z + rad * Math.sin(angle)]
      },
      0
    )
    if (i % 3 === 0) {
      const by = y + 0.084 * Math.cos(a),
        bz = z + 0.084 * Math.sin(a)
      f.rod(iron, [s * (offset + 0.108), by, bz], [s * (offset + 0.118), by, bz], 0.014, 6, 0.52)
      f.rod(black, [s * (offset + 0.118), by, bz], [s * (offset + 0.119), by, bz], 0.006, 6)
    }
  }
}

export function steeringWheel() {
  const f = new Coach(),
    rim: P[] = []
  for (let i = 0; i <= 36; i++) rim.push([0.163 * Math.cos((tau * i) / 36), 0.163 * Math.sin((tau * i) / 36), 0])
  tube(f, 0x231e19, rim, 0.016, 0.11)
  for (const i of [0, 18, 27]) f.rod(iron, [0, 0, 0], rim[i], 0.016, 6, 0.31)
  f.ball(black, 0, 0, 0.009, 0.046, 0.044, 0.024)
  f.rod(chrome, [0, 0, 0.031], [0, 0, 0.033], 0.014, 8, trim)
  return f.finalize()
}

export function interior(
  f: Coach,
  height: number,
  header: number,
  rear: number,
  {
    taxi,
    single,
    lining = true,
    prize,
    tx,
    rally,
  }: { taxi?: boolean; single?: boolean; lining?: boolean; prize?: boolean; tx?: boolean; rally?: boolean }
) {
  const wagon = rear > 1,
    sport = height < 1.32
  const tan = tx ? 0x607a85 : wagon ? 0x474d45 : sport ? 0x333536 : taxi ? 0x423e31 : 0x594637,
    brown = tx ? 0x2d4556 : wagon ? 0x2b322c : sport ? 0x242728 : 0x332b24,
    vinyl = 0x262525
  f.box(0x171718, 0, 0.305, single ? -0.361 : -0.02, 1.238, 0.066, single ? 1.516 : 2.24)
  f.box(black, 0, 0.47, -0.91, 1.45, 0.15, 0.4)
  if (!single) f.box(black, 0, 0.474, 1.02, 1.49, 0.44, 0.44)
  const dash = new Coach()
  dash.box(0x24262a, 0, 0.697, -0.756, 1.414, 0.204, 0.31)
  dash.box(0x3d3932, 0, 0.827, -0.839, 1.427, 0.057, 0.363)
  dash.box(black, -0.361, 0.838, -0.715, 0.435, 0.141, 0.227)
  for (const x of [-0.433, -0.292]) {
    dash.rod(iron, [x, 0.83, -0.623], [x, 0.83, -0.597], 0.064, 18, trim)
    dash.rod(black, [x, 0.83, -0.597], [x, 0.83, -0.593], 0.059, 18)
    dash.rod(0xdd7e35, [x, 0.83, -0.59], [x - 0.025, 0.861, -0.59], 0.003, 5, 1.6)
  }
  dash.rod(black, [-0.37, 0.777, -0.7], [-0.37, 0.873, -0.471], 0.044, 10)
  f.box(0x121314, 0, 0.421, -0.024, 0.164, 0.195, 1.27)
  f.rod(iron, [0, 0.443, -0.442], [0, 0.673, -0.391], 0.011, 6, 0.56)
  f.ball(0x222019, 0, 0.681, -0.388, 0.031, 0.034, 0.03)
  // Keep the mirror just under the header, even on the short windscreen.
  const y = height - 0.107,
    z = header - 0.042
  dash.rod(black, [0, y + 0.12, z + 0.069], [0, y, z], 0.014, 6, 0.12)
  dash.box(black, 0, y, z, 0.236, 0.078, 0.038)
  dash.box(0x83837b, 0, y + 0.001, z + 0.024, 0.216, 0.063, 0.01, trim)
  if (prize || tx) {
    const charm = new Coach()
    if (tx) seaCharm(charm)
    else savingsCharm(charm)
    dash.include(charm, (a, b, c) => [a, y - 0.037 + b, z + 0.013 + c])
  } else if (rally) {
    dash.bezel(0x201e18, 0.157, 0.806, -0.626, 0.235, 0.213, 0.082, 0.017)
    dash.box(0xe2d2ae, 0.157, 0.811, -0.539, 0.205, 0.186, 0.014, 0.026)
    for (let i = 0; i < 5; i++) dash.box(0x556683, 0.157, 0.855 - 0.024 * i, -0.53, 0.176, 0.003, 0.004, 0.067)
    dash.rod(chrome, [-0.067, 0.893, -0.603], [-0.067, 0.893, -0.541], 0.058, 16, trim)
    dash.rod(0x262525, [-0.067, 0.893, -0.541], [-0.067, 0.893, -0.535], 0.054, 16, 0.049)
  } else {
    dash.rod(0xbaa17b, [0, y - 0.007, z + 0.029], [0.007, y - 0.128, z + 0.017], 0.0025, 4)
    dash.panel(0x677645, [
      [0.008, y - 0.119, z + 0.016],
      [-0.041, y - 0.212, z + 0.018],
      [0.047, y - 0.213, z + 0.018],
    ])
  }
  if (taxi) {
    dash.box(black, 0.086, 0.906, -0.753, 0.203, 0.107, 0.116, 0.08)
    dash.box(0x182223, 0.086, 0.912, -0.692, 0.167, 0.062, 0.015, 0.1)
    for (let i = 0; i < 5; i++) dash.box(0xf8962d, 0.024 + 0.031 * i, 0.908, -0.682, 0.019, 0.027, 0.004, 1.53)
    dash.rod(iron, [0.163, 0.856, -0.725], [0.228, 0.607, -0.606], 0.008, 5, 0.24)
  }
  f.include(dash, (x, y, z) => [x, y, z], 'dashboard')
  if (rally) return rallyCabin(f)
  for (const s of [-1, 1]) {
    const x = s * 0.367
    f.box(vinyl, x, 0.391, -0.111, 0.498, 0.121, 0.485)
    f.loft(
      brown,
      x,
      [
        [0.42, 0.258, 0.262, -0.109],
        [0.493, 0.253, 0.251, -0.103],
        [0.506, 0.213, 0.233, -0.11],
      ],
      16,
      0.33
    )
    f.loft(
      tan,
      x,
      [
        [0.483, 0.241, 0.077, 0.081],
        [0.673, 0.241, 0.07, 0.111],
        [0.894, 0.226, 0.069, 0.178],
        [0.963, 0.203, 0.064, 0.186],
        [0.98, 0.171, 0.058, 0.191],
      ],
      16,
      0.38
    )
    if (prize) familySeat(f, x)
    else
      for (let i = 0; i < 6; i++) {
        // Half sunk into the front of the backrest above, which bends at 0.673.
        const y = 0.599 + i * 0.054
        const z = 0.041 + (y - 0.673) * (y < 0.673 ? 0.195 : 0.308) + 0.002
        f.rod(brown, [x - 0.15, y, z], [x + 0.15, y, z], 0.005, 5)
      }
    for (const delta of [-0.081, 0.081])
      f.rod(chrome, [x + delta, 0.934, 0.174], [x + delta, 1.056, 0.198], 0.009, 6, trim)
    if (!prize)
      f.loft(
        brown,
        x,
        [
          [1.015, 0.13, 0.055, 0.195],
          [1.046, 0.151, 0.059, 0.199],
          [1.158, 0.147, 0.058, 0.208],
          [1.177, 0.107, 0.041, 0.219],
        ],
        16,
        0.48
      )
    if (!single) f.grid(0x201c1a, 10, 7, (u, v) => [s * 0.617, 0.375 + 0.471 * v, 0.111 + 0.741 * u], 0)
    if (!prize) f.rod(0x221f1b, [s * 0.649, 1.179, 0.122], [s * 0.238, 0.524, 0.043], 0.015, 5)
  }
  if (single) return
  f.box(tan, 0, 0.508, 0.776, 1.32, 0.194, 0.509)
  f.loft(
    brown,
    0,
    [
      [0.558, 0.659, 0.084, 0.815],
      [0.88, 0.653, 0.062, 0.972],
      [0.92, 0.603, 0.048, 0.978],
    ],
    18,
    0.35
  )
  f.box(0x302a25, 0, 0.878, 1.118, 1.289, 0.046, 0.45)
  for (const s of [-1, 1]) {
    f.rod(0x131516, [s * 0.416, 0.889, 1.154], [s * 0.416, 0.906, 1.154], 0.111, 16, 0.08)
    for (let i = -3; i <= 3; i++)
      f.rod(iron, [s * 0.416 + i * 0.021, 0.907, 1.079], [s * 0.416 + i * 0.021, 0.908, 1.224], 0.003, 4)
  }
  if (tx) sunhat(f)
  if (wagon) {
    f.box(0x312f29, 0, 0.761, 1.509, 1.318, 0.067, 0.806, 0.08)
    for (let i = -5; i <= 5; i++) f.box(iron, i * 0.099, 0.798, 1.56, 0.014, 0.009, 0.656, 0.25)
    for (const s of [-1, 1]) f.box(vinyl, s * 0.66, 0.702, 1.48, 0.104, 0.294, 0.837)
  }
  if (lining && !sport) f.box(0x312c29, 0, height - 0.01, (header + rear) / 2, 1.019, 0.025, rear - header - 0.176)
}

/** Render the people in the rest of the fleet as a single low-detail batch.
 * The player car uses the same articulated actor that approaches and opens it. */
export function commuter(f: Coach, seed: number) {
  f.box(0x282522, 0, 0.751, -0.801, 1.396, 0.192, 0.268)
  for (const s of [-1, 1]) {
    f.box(0x312c29, s * 0.372, 0.764, 0.137, 0.431, 0.365, 0.148)
    f.box(0x2a2927, s * 0.372, 1.056, 0.182, 0.266, 0.167, 0.112)
  }
  occupant(f, seed)
}

/** The driver alone, for bodies that bring their own seats. */
export function occupant(f: Coach, seed: number) {
  const x = -0.369,
    jacket = [0x353639, 0x353631, 0x453731, 0x3e4343][seed % 4]
  const skin = [0xb17b5c, 0x895b44, 0xd19b73][seed % 3]
  const hair = [0x3c3128, 0x292321, 0x22221e, 0x706456][seed % 4]
  for (const s of [-1, 1]) f.rod(jacket, [x + s * 0.161, 0.934, -0.08], [x + s * 0.157, 0.838, -0.472], 0.07, 6)
  f.loft(
    jacket,
    x,
    [
      [0.662, 0.185, 0.134, -0.067],
      [0.943, 0.222, 0.145, -0.057],
      [1.028, 0.105, 0.114, -0.065],
    ],
    8
  )
  f.rod(skin, [x, 1.012, -0.06], [x, 1.121, -0.08], 0.072, 6)
  f.loft(
    skin,
    x,
    [
      [1.051, 0.071, 0.071, -0.116],
      [1.152, 0.092, 0.102, -0.078],
      [1.221, 0.084, 0.093, -0.064],
    ],
    9
  )
  f.loft(
    hair,
    x,
    [
      [1.128, 0.074, 0.054, -0.02],
      [1.207, 0.105, 0.112, -0.071],
      [1.263, 0.08, 0.092, -0.069],
      [1.291, 0.031, 0.023, -0.067],
    ],
    10
  )
}
