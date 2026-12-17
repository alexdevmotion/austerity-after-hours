import type { Band, Forms, P } from '../forms.ts'
import type { Resident } from '../residents.ts'

type Cut = NonNullable<Resident['winter']>

const cloth = {
  padded: [0x555946, 0x353934, 0x91472f],
  navy: [0x303f54, 0x252731, 0x814333],
  shearling: [0x865131, 0xd1ae7c, 0x444738],
}

function cap(f: Forms, cut: Cut) {
  const [, trim, accent] = cloth[cut]
  const fur = cut === 'navy'
  const color = fur ? 0x443832 : accent
  // The old work helmet and sports visor have been cut away on both LODs.
  if (cut === 'padded')
    f.patch(
      0x5b463b,
      18,
      2,
      (i, j) => {
        const a = (i - 9) * 0.245
        const base = -0.014 + 0.052 * Math.exp(-((Math.abs(a) - 1.54) ** 2) / 0.088)
        return [(0.078 + 0.004 * j) * Math.sin(a), base + 0.044 * j, 0.005 - (0.092 + 0.009 * j) * Math.cos(a)]
      },
      -3,
      (_, j) => 0.76 + 0.11 * j
    )
  f.loft(
    color,
    0,
    [
      [0.041, 0.087, 0.104, 0.004, 0.73],
      [0.058, 0.094, 0.116, 0.005, 0.92],
      [0.09, 0.102, 0.127, 0.005],
      [0.125, 0.099, 0.12, 0.001],
      [0.158, fur ? 0.094 : 0.083, fur ? 0.114 : 0.096, -0.004],
      [fur ? 0.186 : 0.177, fur ? 0.085 : 0.047, fur ? 0.098 : 0.063, -0.012, 1.08, -0.006],
      [fur ? 0.169 : 0.181, 0.026, 0.037, -0.015, 0.71, -0.007],
    ],
    18,
    0.95,
    fur ? -3 : -1
  )
  if (fur) return
  const fold = cut === 'padded' ? 0x743822 : trim
  f.loft(
    fold,
    0,
    [
      [0.04, 0.088, 0.109, 0.006, 0.63],
      [0.049, 0.097, 0.117, 0.006, 0.88],
      [0.077, 0.103, 0.126, 0.006],
      [0.088, 0.099, 0.12, 0.006, 1.11],
    ],
    20,
    1,
    cut === 'padded' ? -1 : -3
  )
  if (cut === 'padded') {
    f.loft(
      0xd0995a,
      0,
      [
        [0.063, 0.101, 0.123, 0.006],
        [0.07, 0.103, 0.126, 0.006],
      ],
      20,
      1,
      -1
    )
  } else {
    for (const s of [-1, 1])
      f.loft(
        color,
        s * 0.084,
        [
          [-0.011, 0.008, 0.024, -0.002, 0.7],
          [0.004, 0.013, 0.054, -0.009],
          [0.066, 0.018, 0.062, -0.01],
        ],
        10,
        0.7,
        -1
      )
  }
}

function sleeves(f: Forms, cut: Cut) {
  const [coat, trim] = cloth[cut]
  const padded = cut === 'padded'
  const broad = padded ? 0.004 : 0
  const bands: Band[] = [
    [-0.083, 0.028, 0.045],
    [-0.051, 0.059, 0.074],
    [-0.005, 0.081, 0.099, 0.002],
    [0.059, 0.081, 0.098, -0.003],
    [0.112, 0.069, 0.077, 0, 0.92],
    [0.148, 0.071, 0.078, 0.001],
    [0.219, 0.06, 0.065],
    [0.243, 0.059, 0.064, 0, 0.8],
    [0.282, 0.064, 0.067],
    [0.307, 0.058, 0.06, 0, 0.89],
    [0.351, 0.061, 0.064],
    [0.427, 0.052, 0.054, 0, 0.88],
    [0.454, 0.044, 0.048, 0, 0.79],
  ]
  for (const band of bands) {
    band[1] += broad
    band[2] += broad
  }
  f.loft(coat, 0, bands, 12, 0.94, -1)
  f.loft(
    trim,
    0,
    [
      [0.408, 0.052, 0.057, 0, 0.76],
      [0.419, 0.057, 0.061],
      [0.454, 0.055, 0.057],
      [0.464, 0.046, 0.048, 0, 0.79],
      [0.468, 0.034, 0.036, 0, 0.63],
    ],
    12,
    0.91,
    cut === 'shearling' ? -3 : -1
  )
}

function coat(f: Forms, cut: Cut) {
  const [wool, trim] = cloth[cut]
  const padded = cut === 'padded',
    lined = cut === 'shearling'
  const hem = lined ? -0.219 : padded ? -0.285 : -0.252
  const base: Band[] = [
    [hem, 0.209, 0.154, 0.082, 0.66],
    [hem + 0.015, 0.215, 0.159, 0.082],
    [-0.177, 0.209, 0.164, 0.079],
    [-0.077, 0.193, 0.157, 0.068],
    [0.027, 0.19, 0.16, 0.054],
    [0.126, 0.204, 0.166, 0.035],
    [0.18, 0.214, 0.171, 0.025],
    [0.233, 0.221, 0.16, 0.023],
    [0.279, 0.208, 0.152, 0.025],
    [0.311, 0.17, 0.138, 0.019],
    [0.339, 0.106, 0.102, 0.017, 0.74],
  ]
  const rows: Band[] = []
  for (const [j, row] of base.entries()) {
    if (padded && j >= 2 && j <= 7) {
      const [y, x, z, c] = base[j - 1]
      rows.push([(y + row[0]) / 2, (x + row[1]) * 0.5 + 0.009, (z + row[2]) * 0.5 + 0.006, c, 1.05])
      row[4] = 0.64
    }
    rows.push(row)
  }
  f.loft(wool, 0, rows, 18, 0.84, lined ? 0.08 : -1)
  // Follow the inflated rows on the jacket, including the offset of the
  // lower spine, so the placket and toggles stay against the wool.
  function point(x: number, i: number, h = 0.005): P {
    const [y, w, d, z] = rows[i]
    return [x, y, z! + h + d * (1 - (Math.abs(x) / w) ** 2.38) ** 0.42]
  }
  const last = rows.length - 2
  f.patch(
    lined ? trim : padded ? 0x414538 : 0x212b3c,
    1,
    last,
    (i, j) => point((i - 0.5) * (lined ? 0.036 : 0.024), j),
    lined ? -3 : -1
  )
  for (const s of [-1, 1]) {
    const pocketRow = padded ? 3 : 2
    const a = point(s * 0.095, pocketRow, 0.012),
      b = point(s * 0.155, pocketRow + (padded ? 3 : 1), 0.01)
    f.panel(
      trim,
      [a, b, [b[0] + s * 0.016, b[1] - 0.01, b[2] - 0.008], [a[0] + s * 0.016, a[1] - 0.01, a[2] - 0.005]],
      lined ? -3 : -1
    )
    if (cut === 'navy' || s === 1)
      for (let i = 2; i < last; i += padded ? 3 : 2) {
        const [x, y, z] = point(cut === 'navy' ? s * 0.057 : 0, i, 0.008)
        f.rod(cut === 'navy' ? 0x9b7549 : 0x453526, [x, y, z - 0.004], [x, y, z + 0.004], 0.011, 7, 0.28)
      }
  }
  if (lined)
    f.loft(
      trim,
      0,
      [
        [hem - 0.006, 0.209, 0.156, 0.082],
        [hem + 0.005, 0.218, 0.164, 0.082],
        [hem + 0.03, 0.217, 0.166, 0.082],
      ],
      18,
      0.84,
      -3
    )
}

export function winterShopper(f: Forms, cut: Cut, joint: (name: string) => number) {
  cap(f, cut)
  f.joint = joint('Spine2')
  coat(f, cut)
  for (const side of ['Left', 'Right']) {
    f.joint = joint(side + 'Arm')
    sleeves(f, cut)
  }
  f.joint = joint('Neck')
  const [, trim, accent] = cloth[cut]
  f.loft(
    cut === 'navy' ? accent : trim,
    0,
    [
      [-0.062, 0.104, 0.109, 0.027, 0.69],
      [-0.043, 0.136, 0.14, 0.026],
      [-0.018, 0.13, 0.129, 0.025],
      [-0.004, 0.113, 0.119, 0.021, 0.78],
      [0.011, 0.121, 0.121, 0.022],
      [0.024, 0.097, 0.092, 0.02],
      [0.022, 0.05, 0.058, 0.017, 0.67],
    ],
    16,
    0.89,
    cut === 'shearling' ? -3 : -1
  )
}
