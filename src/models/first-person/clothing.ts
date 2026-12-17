import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms, type Band, type P } from '../forms.ts'
import { calf } from '../munte/boots.ts'
import { cuff as ribbing, denim, knit, rust } from '../munte/nylon.ts'
import type { Wardrobe } from '../unirea.ts'
import { winterCuff } from '../winter/cuff.ts'
import { binding, flannel, graphite, tweed } from '../winter/wool.ts'
import { bronze, forearm } from '../summer/wrists.ts'

export type Outfit = Wardrobe | 'ring'
const cream = 0xf5dfb9
const tailoring: Record<Wardrobe, [number, number, number]> = {
  munte: [rust, ribbing, denim],
  vacanta: [0x136b78, 0xffefcb, 0x27405e],
  palton: [graphite, binding, flannel],
  courier: [0x283642, 0x24303a, 0x314453],
  cojoc: [0xab7143, 0xf0cd91, 0x4c4845],
  salopeta: [0x345d8b, 0x24496e, 0x2a4669],
  trening: [0x166c76, 0x103850, 0x164254],
  tribuna: [0x481e2a, 0x681b32, 0x34445b],
}

function taped(f: Forms) {
  // Ilie's forearms are bare below the tape when wearing a singlet.
  f.loft(
    0xb67856,
    0,
    [
      [-0.56, 0.065, 0.065],
      [-0.31, 0.062, 0.058],
      [-0.236, 0.058, 0.055],
      [-0.16, 0.045, 0.045],
      [-0.11, 0.037, 0.04],
      [-0.066, 0.034, 0.033],
    ],
    20,
    1,
    -0.28
  )
  const blue = 0x1558b8
  f.loft(
    blue,
    0,
    [
      [-0.13, 0.052, 0.054, 0, 0.7],
      [-0.12, 0.065, 0.067],
      [-0.109, 0.068, 0.07],
      [-0.034, 0.061, 0.063],
      [-0.008, 0.061, 0.058],
      [0.015, 0.051, 0.046, 0, 0.79],
    ],
    24,
    0.86,
    0.27
  )
  for (const [y, h] of [
    [-0.116, 0.009],
    [-0.09, 0.033],
    [-0.045, 0.007],
  ]) {
    const r = 0.061 - y * 0.077
    f.loft(
      cream,
      0,
      [
        [y, r, r + 0.002],
        [y + 0.002, r + 0.001, r + 0.003],
        [y + h, r - 0.077 * h, r - 0.077 * h + 0.002],
      ],
      24,
      0.86,
      -0.77
    )
  }
  for (const i of [-1, 1]) {
    const x = i * 0.016
    f.path(
      0x293259,
      [
        [0, -0.074, 0.07],
        [x, -0.074, 0.067],
        [x, -0.068, 0.067],
        [0, -0.068, 0.07],
      ],
      0.0018
    )
  }
}

function jacket(f: Forms, id: Wardrobe) {
  const [color, cuff] = tailoring[id]
  const wool = id === 'cojoc',
    sport = id === 'trening' || id === 'tribuna'
  const winter = id === 'palton'
  const extra = wool ? 0.009 : winter ? 0.004 : 0
  const rows: Band[] = [
    [-0.56, 0.079, 0.077],
    [-0.36, 0.083, 0.08],
    [-0.289, 0.078, 0.073, 0.002],
    [-0.243, 0.07, 0.07, 0, 0.79, -0.004],
    [-0.222, 0.079, 0.072, 0.005],
    [-0.194, 0.076, 0.073, 0, 0.94, 0.006],
    [-0.174, 0.068, 0.06, -0.002, 0.7],
    [-0.155, 0.075, 0.069, 0.004, 1.08, -0.003],
    [-0.135, 0.069, 0.067, 0.002],
    [-0.118, 0.06, 0.058, 0, 0.67, 0.003],
    [-0.11, 0.065, 0.066, 0, 0.93, 0.002],
    [-0.098, 0.063, 0.065],
    [-0.084, 0.055, 0.053, 0, 0.78],
    [-0.075, 0.046, 0.048, 0, 0.61],
  ]
  for (const row of rows) {
    row[1] += extra
    row[2] += extra
  }
  f.loft(color, 0, rows, 24, 1, winter ? tweed : id === 'munte' ? 0.175 : -0.84)
  // Two raised seams travel over the gathered sleeve rather than bridging
  // its folds. The sports jacket uses contrasting woven piping.
  for (const n of [0, 1]) {
    const a = 1.09 + n * 0.148
    const seam = rows
      .slice(0, -1)
      .map((b): P => [(b[5] ?? 0) + Math.cos(a) * b[1], b[0], (b[3] ?? 0) + Math.sin(a) * b[2]])
    f.path(sport ? cream : cuff, seam, sport ? 0.0035 : 0.0016, -0.54)
  }
  if (winter) return winterCuff(f, 0)
  if (id === 'munte') return knit(f, -0.03)
  const r = wool ? 0.066 : 0.057
  f.loft(
    cuff,
    0,
    [
      [-0.097, r - 0.006, r - 0.006, 0, 0.6],
      [-0.091, r, r],
      [-0.084, r + 0.001, r + 0.001],
      [-0.034, r - 0.004, r - 0.006],
      [-0.024, r - 0.007, r - 0.01],
      [-0.021, r - 0.014, r - 0.019, 0, 0.67],
    ],
    24,
    1,
    wool ? -3 : -1
  )
  if (sport) {
    f.loft(
      cream,
      0,
      [
        [-0.066, r + 0.001, r + 0.001],
        [-0.052, r, r],
      ],
      24,
      1,
      -1
    )
  } else if (!wool) {
    for (const y of [-0.082, -0.034]) {
      f.loft(
        color,
        0,
        [
          [y, r + (y < -0.05 ? 0.001 : -0.003), r + (y < -0.05 ? 0.001 : -0.005)],
          [y + 0.003, r + (y < -0.05 ? 0.001 : -0.003), r + (y < -0.05 ? 0.001 : -0.005)],
        ],
        24,
        1,
        -1
      )
    }
    const tab = id === 'courier' ? 0x604336 : 0x345d8b
    const at = (a: number, y: number): P => [
      Math.cos(a) * (0.059 - (y + 0.082) * 0.056),
      y,
      Math.sin(a) * (0.059 - (y + 0.082) * 0.081),
    ]
    for (let i = 0; i < 13; i++) {
      const a = i * 0.131 + 0.11,
        b = a + 0.131
      f.panel(tab, [at(a, -0.075), at(a, -0.045), at(b, -0.045), at(b, -0.075)], 0.14)
      f.rod(0xa88564, at(a, -0.07), at(a + 0.076, -0.07), 0.00065, 5)
    }
    f.ball(0x382e28, 0.017, -0.059, 0.055, 0.0084, 0.0084, 0.004, 12, 0.21)
    f.ball(0xc0955d, 0.017, -0.059, 0.057, 0.0065, 0.0065, 0.0037, 12, 0.61)
    f.ball(0x885d35, 0.017, -0.059, 0.0605, 0.0037, 0.0037, 0.0015, 10, 0.39)
  }
}

export function sleeve(id: Outfit) {
  if (id === 'vacanta') return forearm(false)
  const f = new Forms()
  if (id === 'ring') taped(f)
  else jacket(f, id)
  return f.geometry()
}

/** One boot rises into frame only on the street finishing kick. */
export function boot(id: Wardrobe) {
  const pants = tailoring[id][2]
  const alpine = id === 'munte'
  const winter = id === 'palton' || alpine
  const summer = id === 'vacanta'
  const f = new Forms()
  if (summer) {
    f.loft(
      bronze,
      0,
      [
        [-0.72, 0.094, 0.084],
        [-0.41, 0.082, 0.08],
        [-0.321, 0.066, 0.071],
        [-0.22, 0.058, 0.056],
        [-0.155, 0.048, 0.045],
      ],
      22,
      0.96,
      -0.27
    )
    f.loft(
      0xffefd7,
      0,
      [
        [-0.209, 0.059, 0.058, 0, 0.852],
        [-0.201, 0.06, 0.059],
        [-0.083, 0.054, 0.052],
        [-0.04, 0.056, 0.054],
      ],
      20,
      0.96,
      -0.79
    )
    for (const [y, tone] of [
      [-0.196, 0x0d7884],
      [-0.181, 0xf27636],
    ]) {
      f.loft(
        tone,
        0,
        [
          [y, 0.061, 0.06],
          [y + 0.008, 0.061, 0.06],
        ],
        20,
        0.96,
        -0.78
      )
    }
  } else if (alpine) {
    f.loft(
      pants,
      0,
      [
        [-0.72, 0.094, 0.084],
        [-0.41, 0.101, 0.093],
        [-0.34, 0.089, 0.086],
        [-0.295, 0.069, 0.07, 0, 0.77],
        [-0.274, 0.079, 0.073, 0, 1.06],
        [-0.252, 0.068, 0.071, 0, 0.8],
        [-0.225, 0.054, 0.06],
      ],
      22,
      1,
      -0.83
    )
  } else
    f.loft(
      pants,
      0,
      [
        [-0.72, 0.094, 0.084],
        [-0.41, 0.107, 0.095],
        [-0.34, 0.1, 0.09],
        [-0.2, 0.073, 0.073],
        [-0.138, 0.076, 0.074, 0, 0.84],
        [-0.118, 0.069, 0.066],
        [-0.094, 0.075, 0.071, 0, 0.83],
        [-0.073, 0.072, 0.069],
        [-0.047, 0.06, 0.06, 0, 0.75],
      ],
      24,
      1,
      -0.83
    )
  f.loft(
    summer ? 0xf8ecd4 : winter ? 0x302320 : 0x53392d,
    0,
    [
      [-0.083, 0.058, 0.059],
      [-0.047, 0.059, 0.059],
      [-0.01, 0.062, 0.062],
      [0.04, 0.061, 0.064],
    ],
    18,
    0.86,
    0.188
  )
  const leather: Band[] = [
    [-0.055, 0.046, 0.04],
    [-0.018, 0.063, 0.065],
    [0.015, 0.063, 0.073],
    [0.049, 0.056, 0.063],
    [0.105, 0.056, 0.044, 0.014],
    [0.174, 0.059, 0.04, 0.019],
    [0.216, 0.05, 0.033, 0.026],
    [0.231, 0.028, 0.021, 0.032],
  ]
  if (winter) for (const row of leather) row[4] = row[0] > 0.2 ? 1.44 : 0.91
  f.loft(summer ? 0xffefd7 : winter ? 0x3b2b24 : 0x644332, 0, leather, 20, 0.78, summer ? 0.09 : 0.28, true)
  f.loft(
    summer ? 0x865c3a : 0x271e22,
    0,
    leather.map(([z, r]) => [z, r + 0.003, 0.014, 0.063]),
    20,
    0.68,
    0.06,
    true
  )
  // The toe curves both across and along the boot. Stitches and laces
  // follow that surface all the way over the raised tongue.
  function upper(z: number, x: number, offset = 0.003): P {
    const j = leather.findIndex((row) => row[0] >= z)
    const a = leather[j - 1],
      b = leather[j],
      mix = (z - a[0]) / (b[0] - a[0])
    const at = (i: number) => (a[i] ?? 0) * (1 - mix) + (b[i] ?? 0) * mix
    const rise = Math.pow(1 - Math.pow(Math.abs(x) / at(1), 2 / 0.78), 0.39)
    return [x, at(3) - at(2) * rise - offset, z]
  }
  for (const s of [-1, 1]) {
    const band = Array.from({ length: 6 }, (_, i) => upper(0.046 + 0.016 * i, 0.033 * s, 0.002))
    f.path(summer ? 0x0d7884 : 0x392824, band, 0.0035, 0.18)
    for (let i = 0; i < 5; i++) {
      const z = 0.052 + 0.016 * i
      const eyelet = upper(z, 0.029 * s, 0.004)
      f.ball(0x997045, ...eyelet, 0.005, 0.0028, 0.0048, 6, 0.47)
      f.path(
        summer ? 0xfff8ee : 0x271c1a,
        [eyelet, upper(z + 0.006, 0, 0.005), upper(z + 0.014, -0.029 * s, 0.004)],
        0.0024
      )
    }
  }
  const cap = Array.from({ length: 13 }, (_, i) =>
    upper(0.147 + 0.004 * Math.sin((i * Math.PI) / 12), 0.009 * (i - 6), 0.0014)
  )
  f.path(summer ? 0xddcbb4 : 0x372624, cap, 0.0019, 0.19)
  f.path(
    0xb1845a,
    cap.map(([x, y, z]) => [x, y - 0.0005, z + 0.004]),
    0.00112
  )

  if (alpine) {
    // The kick pivots at the ankle, with the shin extending towards -Y.
    const gaiter = new Forms()
    calf(gaiter, 0)
    return mergeGeometries([f.geometry(), gaiter.geometry().rotateZ(Math.PI).translate(0, -0.85, 0.046)])
  }
  return f.geometry()
}
