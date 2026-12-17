import { Forms, type P } from '../forms.ts'
import type { Season } from './index.ts'

const peak = 0x141924,
  black = 0x1e222b,
  silver = 0xd4d8cf,
  steel = 0x85909b,
  crimson = 0x97263c,
  ivory = 0xe7e6d9

// The fittings on these caps are reduced to a cockade, grain leaves and
// coloured enamel. At street distance the bright rim is only a pixel wide.
function cockade(f: Forms, y: number, z: number, far: boolean, campaign: boolean) {
  const edge = campaign ? 0xe4c081 : silver
  const oval = (c: number, rx: number, ry: number, d: number) => {
    const n = far ? 6 : 14
    f.panel(
      c,
      Array.from({ length: n }, (_, i): P => {
        const a = (i * Math.PI * 2) / n
        return [Math.sin(a) * rx, y + Math.cos(a) * ry, z + d]
      }),
      0.44
    )
  }
  oval(black, 0.018, 0.021, 0)
  oval(edge, 0.017, 0.02, 0.0007)
  oval(crimson, 0.012, 0.014, 0.0016)
  if (far) return
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const a = 0.43 + i * 0.42,
        x = s * Math.sin(a) * 0.018,
        b = y - Math.cos(a) * 0.018
      f.panel(
        i % 2 ? edge : steel,
        [
          [x, b, z + 0.0017],
          [x + s * 0.003, b + 0.007, z + 0.002],
          [x + s * 0.007, b + 0.01, z + 0.002],
          [x + s * 0.004, b + 0.002, z + 0.002],
        ],
        0.45
      )
    }
  }
  if (campaign)
    f.panel(
      edge,
      [
        [0, y + 0.01, z + 0.003],
        [-0.008, y, z + 0.003],
        [0, y - 0.01, z + 0.003],
        [0.008, y, z + 0.003],
      ],
      0.45
    )
  else {
    oval(0x608296, 0.008, 0.01, 0.0024)
    oval(0xf4c467, 0.004, 0.004, 0.0032)
    for (const s of [-1, 0, 1])
      f.box([0x344c9b, 0xf1cf6b, 0xcc3f36][s + 1], 0.005 * s, y - 0.014, z + 0.003, 0.005, 0.004, 0.001, 0.23)
  }
}

function cap(f: Forms, duty: number, period: boolean, far: boolean) {
  const n = far ? 8 : 20,
    traffic = duty === 2
  const band = period ? crimson : traffic ? 0x284058 : 0x87283b
  const crown = traffic ? ivory : period ? [0x657583, 0x596a76, 0, 0x586776][duty] : 0x2a415e
  const lift = [0.009, 0.003, 0.006, 0.001][duty]
  const cut = (i: number, j: number): P => {
    const a = (2 * Math.PI * i) / n,
      s = Math.sin(a),
      c = Math.cos(a)
    const w = [0.088, 0.105, 0.116, 0.113, 0.099, 0.063, 0.001][j]
    const d = [0.121, 0.13, 0.142, 0.139, 0.128, 0.081, 0.001][j]
    const h = [0.102, 0.115, 0.134, 0.139, 0.148, 0.161, 0.169][j]
    const slope = [0.005, 0.011, 0.021, 0.022, 0.021, 0.013, 0][j]
    return [c * w, slope * s + h + lift + 0.004 * c * (duty - 1), s * d + 0.014]
  }
  f.loft(
    band,
    0,
    [
      [0.061, 0.086, 0.113, 0.014, 0.66],
      [0.094, 0.088, 0.117, 0.014],
      [0.115 + lift, 0.092, 0.122, 0.014],
    ],
    n
  )
  if (far) f.patch(crown, n, 3, (i, j) => cut(i, [0, 2, 5, 6][j]))
  else f.patch(crown, n, 6, cut, 0, (_, j) => [0.39, 0.61, 0.92, 0.89, 1, 0.97, 0.88][j])
  if (!far) f.patch(period ? crimson : 0x445774, n, 1, (i, j) => cut(i, j + 2), 0.12)
  // Patent-leather peak and the rolled edge. The centre sweeps down while
  // both ends tuck behind the fittings above the temples.
  const bill = (i: number, j: number): P => {
    const a = (i / n - 0.5) * Math.PI * 1.03,
      t = Math.cos(a),
      q = Math.sin(a)
    return [
      0.082 * q * (1 + j * 0.047),
      0.069 + (0.006 - j * 0.027) * t + 0.003 * q,
      0.034 + (0.075 + j * 0.076) * t,
    ]
  }
  f.patch(peak, n, 1, bill, 0.44, (_, j) => (j ? 0.96 : 0.44))
  f.patch(
    0x363942,
    n,
    1,
    (i, j) => {
      const [x, y, z] = bill(i, 1)
      return [x, y - j * 0.004, z]
    },
    0.37
  )
  if (!far) {
    for (const [dy, c] of [
      [0.078, black],
      [0.082, period ? silver : steel],
      [0.086, period ? steel : black],
    ]) {
      f.patch(
        c,
        n,
        1,
        (i, j) => {
          const a = (i / n - 0.5) * Math.PI * 0.98
          return [0.09 * Math.sin(a), dy + j * 0.004 - 0.003 * Math.cos(a), 0.02 + 0.115 * Math.cos(a)]
        },
        0.31
      )
    }
    for (const s of [-1, 1]) f.ball(silver, s * 0.089, 0.083, 0.026, 0.004, 0.009, 0.009, 6, 0.45)
  }
  cockade(f, 0.108 + lift * 0.5, 0.144, far, !period)
}

// The two campaign scutieri have rigid bowls with rubber neck guards,
// press studs, chin straps and a hinged edge above the line of sight.
function shell(f: Forms, duty: number, far: boolean) {
  const n = far ? 8 : 20,
    c = duty === 1 ? ivory : 0x334965
  f.loft(
    c,
    0,
    [
      [0.068, 0.104, 0.133, 0.012, 0.74],
      [0.106, 0.108, 0.13, 0.012],
      [0.147, 0.091, 0.114, 0.008],
      [0.173, 0.062, 0.084, 0.006],
      [0.184, 0.031, 0.047, 0],
      [0.187, 0.003, 0.004],
    ],
    n,
    0.93,
    0.2
  )
  f.patch(
    c,
    n,
    3,
    (i, j) => {
      const a = (2 * Math.PI * i) / n,
        s = Math.sin(a),
        t = (1 - j / 3) * (1 - taper(s, 0.25, 0.85))
      return [
        Math.cos(a) * (0.105 - 0.012 * t),
        0.079 - 0.105 * t - 0.009 * (1 - j / 3),
        0.014 + s * (0.135 - 0.02 * t) - 0.014 * t,
      ]
    },
    0.19,
    (_, j) => 0.61 + 0.113 * j
  )
  f.patch(
    peak,
    n,
    1,
    (i, j) => {
      const a = (2 * Math.PI * i) / n,
        s = Math.sin(a),
        t = 1 - taper(s, 0.25, 0.85)
      return [
        Math.cos(a) * (0.106 - 0.012 * t),
        0.07 - 0.105 * t + j * 0.007,
        0.014 + s * (0.136 - 0.02 * t) - 0.014 * t,
      ]
    },
    0.13
  )
  for (const s of [-1, 1]) {
    const band: P[] = [
      [0.101, 0.054, 0.036],
      [0.091, 0.02, 0.055],
      [0.082, -0.014, 0.066],
      [0.069, -0.041, 0.071],
      [0.049, -0.074, 0.074],
      [0.034, -0.084, 0.068],
      [0, -0.091, 0.059],
    ]
    f.patch(
      black,
      1,
      band.length - 1,
      (i, j) => {
        const [x, y, z] = band[j]
        return [x * s, y, z + (i - 0.5) * 0.016]
      },
      0.15,
      (_, j) => 0.96 - 0.055 * j
    )
    if (far) continue
    f.rod(black, [s * 0.101, 0.065, 0.044], [s * 0.111, 0.065, 0.044], 0.018, 9, 0.21)
    f.rod(steel, [s * 0.11, 0.065, 0.044], [s * 0.114, 0.065, 0.044], 0.008, 8, 0.39)
    f.rod(steel, [s * 0.071, -0.041, 0.061], [s * 0.071, -0.041, 0.081], 0.003, 5, 0.3)
    f.box(peak, s * 0.099, 0.009, 0.032, 0.011, 0.034, 0.029)
  }
  f.patch(
    0x27323e,
    n,
    1,
    (i, j) => {
      const a = (i / n - 0.5) * Math.PI
      return [0.111 * Math.sin(a), 0.064 + 0.008 * j + 0.012 * Math.cos(a), 0.042 + 0.12 * Math.cos(a)]
    },
    0.32
  )
  if (!far) {
    f.patch(
      0x7694a7,
      n,
      1,
      (i, j) => {
        const a = (i / n - 0.5) * Math.PI
        return [0.111 * Math.sin(a), 0.072 + 0.003 * j + 0.012 * Math.cos(a), 0.042 + 0.12 * Math.cos(a)]
      },
      0.46
    )
    if (duty === 3)
      f.patch(
        ivory,
        n,
        1,
        (i, j) => {
          const a = (2 * Math.PI * i) / n
          return [0.109 * Math.sin(a), 0.081 + 0.011 * j, 0.012 + 0.135 * Math.cos(a)]
        },
        0.23
      )
  }
  cockade(f, 0.12, 0.144, far, true)
}

const taper = (x: number, l: number, r: number) => Math.max(0, Math.min(1, (x - l) / (r - l)))

function fur(f: Forms, far: boolean) {
  const n = far ? 8 : 18,
    wool = 0x454954
  f.loft(
    0x677381,
    0,
    [
      [0.06, 0.095, 0.113, 0.012],
      [0.161, 0.096, 0.105, 0],
      [0.178, 0.073, 0.087, 0],
      [0.186, 0.004, 0.004],
    ],
    n,
    0.76
  )
  f.patch(
    wool,
    n,
    4,
    (i, j) => {
      const a = (Math.PI * 2 * i) / n,
        s = Math.sin(a)
      const d = [0.115, 0.126, 0.13, 0.129, 0.116][j]
      return [
        Math.cos(a) * (d - 0.022),
        [0.015, 0.026, 0.062, 0.104, 0.113][j] +
          0.05 * taper(s, 0.26, 0.92) * (1 - j * 0.2) +
          0.002 * Math.sin(a * 7 + j),
        0.005 + s * d,
      ]
    },
    -3,
    (i, j) => 0.56 + 0.105 * j + 0.059 * Math.cos(i * 13.4 + j)
  )
  f.patch(
    0x4c525d,
    far ? 4 : 10,
    3,
    (i, j) => {
      const t = (i / (far ? 4 : 10)) * 2 - 1
      return [
        0.087 * t,
        0.064 + 0.03 * j + 0.009 * (1 - t * t) - 0.008 * Math.pow(t, 6),
        0.136 - 0.048 * t * t + 0.004 * Math.sin(j),
      ]
    },
    -3,
    (i, j) => 0.76 + 0.056 * j + 0.07 * Math.sin(13 * i)
  )
  if (!far) for (const s of [-1, 1]) f.rod(0x545e68, [s * 0.087, 0.143, -0.016], [s * 0.004, 0.185, -0.018], 0.004)
  cockade(f, 0.111, 0.142, far, false)
}

// Strands on the scalp are sparse under the stock cap. Continue the hairline
// around the ears, with a short wedge of hair beside each temple.
function barber(f: Forms, hair: number, far: boolean) {
  const n = far ? 8 : 18
  const hairline = (i: number, j: number): P => {
    const a = (i * Math.PI * 2) / n,
      s = Math.sin(a),
      t = taper(s, 0.05, 0.92)
    const radius = [0.95, 1, 1.008, 0.83, 0.49][j]
    const h = [-0.016 + 0.113 * t, 0.043 + 0.063 * t, 0.086 + 0.034 * t, 0.128 + 0.019 * t, 0.152 + 0.002 * t][j]
    return [Math.cos(a) * radius * 0.082, h, 0.011 + s * radius * 0.11]
  }
  if (far) f.patch(hair, n, 2, (i, j) => hairline(i, j * 2), -3)
  else f.patch(hair, n, 4, hairline, -3, (i, j) => 0.67 + 0.067 * j + 0.056 * Math.cos(i * 2.7))
  for (const s of [-1, 1]) {
    f.panel(
      hair,
      [
        [0.077 * s, 0.062, 0.063],
        [0.076 * s, 0.015, 0.05],
        [0.075 * s, 0.012, 0.032],
        [0.074 * s, 0.075, 0.016],
      ],
      -3
    )
  }
}

export function headwear(f: Forms, duty: number, season: Season, far: boolean, hair: number) {
  barber(f, hair, far)
  if (duty % 2 && season === 'winter') fur(f, far)
  else if (duty % 2 && season === 'campaign') shell(f, duty, far)
  else cap(f, duty, season !== 'campaign', far)
}
