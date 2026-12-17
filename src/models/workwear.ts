import { Forms, type P } from './forms.ts'
import type { Resident } from './residents.ts'
import { officeSuit } from './office.ts'
import { stationUniform } from './peco.ts'
import { elderDress } from './elders.ts'

const ecru = 0xf5eed8
const ink = 0x342b28
const brass = 0xb88a48
const walnut = 0x512d1a
const cream = 0xe6c79e

type Shoulder = (x: number, angle: number) => P

// The apron mostly fits the chest. Below the belt the hips take over
// and the front panel drapes free of the moving legs.
function apron(f: Forms, p: Resident, shoulder: Shoulder) {
  const shop = p.outfit === 'clerk'
  const { key } = p
  const broad = key === 'worker' || key === 'doru'
  const bulky = key === 'ema'
  const cloth = shop ? 0xf9f1dc : p.coat
  const piping = shop ? p.accent : 0x9ca5a7
  const chest = broad ? 0.196 : bulky ? 0.207 : 0.176
  const waist = broad ? 0.216 : bulky ? 0.172 : 0.165
  const pocketY = 0.085
  const bib: P[] = [
    [0.104, 0.2, chest - 0.017],
    [0.128, 0.128, chest - 0.002],
    [0.132, 0.071, chest],
    [0.138, 0, 0.011 + Math.max(chest, waist - 0.01)],
    [0.157, -0.064, waist],
  ]
  if (shop)
    bib.push(
      [0.19, -0.1, waist],
      [0.207, -0.235, waist - 0.009],
      [0.217, -0.371, waist + 0.006],
      [0.225, -0.53, waist + 0.049]
    )
  function cut(row: number, column: number): P {
    const [r, h, z] = bib[row],
      u = column / 7
    const wrinkle = Math.sin(u * 11 + row * 0.49) * 0.004 + (row >= 5 ? Math.sin(u * 19) * 0.008 : 0)
    return [
      r * u,
      h + Math.cos(u * 2.7) * 0.005,
      z - Math.pow(Math.abs(u), 2.65) * (row >= 5 ? 0.062 : 0.035) + wrinkle,
    ]
  }
  for (let i = 1; i < bib.length; i++) {
    for (let j = -7; j < 7; j++) {
      const glow = 0.92 + Math.cos(j * 2.9 + i * 0.38) * 0.055
      f.panel(cloth, [cut(i - 1, j), cut(i, j), cut(i, j + 1), cut(i - 1, j + 1)], 0, [
        glow,
        glow,
        glow + 0.026,
        glow + 0.026,
      ])
      if (i === 1 || i === bib.length - 1) {
        const row = i === 1 ? 0 : i
        f.rod(piping, cut(row, j), cut(row, j + 1), 0.003, 5)
      }
    }
    for (const s of [-7, 7]) f.rod(piping, cut(i - 1, s), cut(i, s), 0.0024, 4)
  }
  for (const s of [-1, 1]) {
    const x = 0.083 * s
    const join = (row: number, u: number) => cut(row, (7 * u) / bib[row][0])
    const edge = (dx: number): P[] => {
      // Join at the curved edge of the bib. No part of the strap should
      // stick through its front when the wearer turns towards a customer.
      const strip: P[] = [join(0, x + dx)]
      for (let j = 3; j <= 16; j++) strip.push(shoulder(s * 0.104 + dx, (j * Math.PI) / 16))
      strip.push([s * 0.094 + dx, -0.049, bulky ? -0.119 : broad ? -0.063 : -0.086])
      return strip
    }
    const a = edge(-0.018),
      b = edge(0.018)
    for (let j = 1; j < a.length; j++) {
      f.panel(cloth, [a[j], a[j - 1], b[j - 1], b[j]])
      f.rod(piping, a[j], a[j - 1], 0.0019, 4)
    }
    const top = join(0, x),
      bottom = join(1, x)
    f.ball(brass, x, 0.181, top[2] * 0.74 + bottom[2] * 0.26 + 0.003, 0.009, 0.009, 0.005, 7, 0.53)
  }
  const beltZ = broad ? 0.083 : bulky ? 0.036 : 0.047
  f.loft(
    shop ? p.accent : 0x293d54,
    0,
    [
      [-0.088, 0.185, waist - beltZ + 0.012, beltZ],
      [-0.079, 0.18, waist - beltZ + 0.012, beltZ],
      [-0.05, 0.177, waist - beltZ + 0.015, beltZ],
      [-0.044, 0.18, waist - beltZ + 0.013, beltZ],
    ],
    22,
    0.82
  )
  if (shop) {
    // Large pocket, embroidered border and name strip.
    f.panel(0xeee7d3, [
      [-0.086, -0.15, waist + 0.005],
      [-0.076, -0.273, waist + 0.004],
      [0.067, -0.273, waist + 0.006],
      [0.088, -0.15, waist + 0.004],
    ])
    f.rod(piping, [-0.085, -0.151, waist + 0.006], [0.086, -0.151, waist + 0.006], 0.004, 6)
    f.box(piping, 0.046, 0.128, chest + 0.003, 0.086, 0.034, 0.008)
    const z = chest + 0.008
    f.path(
      ecru,
      [
        [0.013, 0.118, z],
        [0.021, 0.138, z],
        [0.029, 0.118, z],
      ],
      0.0018
    )
    f.rod(ecru, [0.017, 0.125, z], [0.026, 0.125, z], 0.0016)
    f.box(ecru, 0.059, 0.131, z, 0.037, 0.004, 0.001)
    f.box(ecru, 0.054, 0.123, z, 0.028, 0.002, 0.001)
  } else {
    f.box(0x37536c, 0, pocketY, chest + 0.005, 0.162, 0.1, 0.018)
    f.box(0x54758b, 0, pocketY + 0.04, chest + 0.012, 0.161, 0.018, 0.011)
    f.path(
      piping,
      [
        [-0.076, 0.123, chest + 0.015],
        [-0.076, 0.042, chest + 0.015],
        [0, 0.032, chest + 0.015],
        [0.076, 0.042, chest + 0.015],
        [0.076, 0.124, chest + 0.015],
      ],
      0.0017
    )
    for (let i = 0; i < 2; i++)
      f.rod(
        i ? p.accent : 0xd9b063,
        [0.037 + 0.016 * i, 0.115, chest + 0.013],
        [0.034 + 0.016 * i, 0.181 - 0.019 * i, chest + 0.006],
        0.005,
        7,
        0.14
      )
    // Worn enamel workshop pin.
    f.rod(brass, [-0.045, 0.083, chest + 0.012], [-0.045, 0.083, chest + 0.017], 0.025, 10, 0.54)
    f.rod(0x943628, [-0.045, 0.083, chest + 0.017], [-0.045, 0.083, chest + 0.019], 0.02, 10)
    f.rod(ecru, [-0.045, 0.083, chest + 0.019], [-0.045, 0.083, chest + 0.02], 0.011, 6)
  }
}

/** Short sheepskin over the long winter coat, with paired frogs,
 * a turned wool edge and a narrow band of lozenge embroidery. */
function sheepskin(f: Forms, p: Resident) {
  const ochre = 0xbc8e5e
  f.loft(
    ochre,
    0,
    [
      [-0.196, 0.204, 0.162, 0.103, 0.56],
      [-0.178, 0.205, 0.166, 0.1],
      [-0.091, 0.194, 0.165, 0.09],
      [-0.01, 0.19, 0.166, 0.076],
      [0.121, 0.202, 0.162, 0.051],
      [0.206, 0.215, 0.148, 0.033],
      [0.252, 0.183, 0.13, 0.013],
      [0.297, 0.141, 0.112, 0.015],
      [0.307, 0.114, 0.101, 0.015, 0.79],
    ],
    22,
    0.85,
    -1
  )
  f.loft(
    ecru,
    0,
    [
      [-0.197, 0.212, 0.168, 0.104],
      [-0.187, 0.212, 0.174, 0.101],
      [-0.16, 0.209, 0.173, 0.101],
    ],
    24,
    0.85,
    -3
  )
  f.loft(
    cream,
    0,
    [
      [0.238, 0.166, 0.138, 0.021],
      [0.272, 0.178, 0.141, 0.023],
      [0.302, 0.156, 0.134, 0.018],
      [0.319, 0.127, 0.113, 0.01],
    ],
    22,
    0.95,
    -3
  )
  const front = (y: number) => 0.248 - 0.14 * y - 1.18 * Math.max(0, y) ** 2
  for (const s of [-1, 1]) {
    const line = (x: number, y: number): P => [s * x, y, front(y) - x * x * 1.35]
    const strip = Array.from({ length: 14 }, (_, j) => line(0.021, -0.168 + j * 0.032))
    f.path(ecru, strip, 0.016, -3)
    f.path(
      p.accent,
      strip.map(([x, y, z]) => [x + s * 0.027, y, z - 0.002]),
      0.0044
    )
    for (let i = 0; i < 8; i++) {
      const y = -0.137 + i * 0.044
      const top = line(0.068, y + 0.017),
        right = line(0.08, y),
        bottom = line(0.068, y - 0.017),
        left = line(0.056, y)
      f.path(i % 2 ? p.accent : walnut, [top, right, bottom, left, top], 0.003)
      f.ball(cream, ...line(0.068, y), 0.004, 0.006, 0.003, 5)
    }
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.171 - i * 0.097,
      z = front(y) + 0.016
    f.rod(ink, [-0.036, y, z], [0.036, y, z], 0.005, 6)
    f.rod(walnut, [0.018, y - 0.014, z + 0.002], [0.018, y + 0.014, z + 0.002], 0.006, 6, 0.16)
  }
}

function mailbag(f: Forms, p: Resident, hip: number) {
  const m = p.key === 'anton'
  const belt: P[] = [
    [-0.115, 0.173, m ? 0.192 : 0.142],
    [-0.119, m ? 0.272 : 0.245, m ? 0.133 : 0.092],
    [-0.119, m ? 0.342 : 0.294, 0.073],
    [-0.118, m ? 0.356 : 0.306, 0.013],
    [-0.116, m ? 0.336 : 0.294, -0.052],
    [-0.071, 0.224, m ? -0.118 : -0.092],
    [0.087, 0.068, m ? -0.109 : -0.086],
    [0.23, -0.124, -0.06],
  ]
  const front: P[] = [
    belt[0],
    [-0.086, 0.12, m ? 0.208 : 0.159],
    [-0.032, 0.064, m ? 0.224 : 0.171],
    [0.022, 0.02, m ? 0.236 : 0.17],
    [0.092, -0.032, m ? 0.234 : 0.161],
    [0.179, -0.117, m ? 0.205 : 0.129],
    [0.236, -0.156, m ? 0.15 : 0.108],
  ]
  for (const strap of [belt, front]) {
    const edge = (j: number, dx: number): P => [strap[j][0] + dx, strap[j][1], strap[j][2]]
    for (let j = 1; j < strap.length; j++) {
      f.panel(walnut, [edge(j, -0.022), edge(j - 1, -0.022), edge(j - 1, 0.022), edge(j, 0.022)], 0.07)
      for (const x of [-0.022, 0.022]) f.rod(0x94613c, edge(j - 1, x), edge(j, x), 0.002, 5)
    }
  }
  f.joint = hip
  const x = 0.25
  const hide = p.accent
  f.loft(
    walnut,
    x,
    [
      [-0.244, 0.056, 0.196, 0, 0.68],
      [-0.228, 0.072, 0.206],
      [-0.024, 0.065, 0.204],
      [0.013, 0.066, 0.201],
    ],
    18,
    0.21,
    0.094
  )
  for (const s of [-1, 1]) {
    const z = s * 0.199
    f.box(ink, x, -0.093, z, 0.024, 0.194, 0.027)
    f.box(brass, x, -0.052, z, 0.046, 0.039, 0.019, 0.55)
  }
  // Papers seen from the front and back of the open satchel.
  f.box(0xb29e7b, x, 0.003, -0.045, 0.057, 0.105, 0.264)
  f.box(ecru, x + 0.012, 0.017, -0.034, 0.036, 0.128, 0.246)
  f.rod(0xdcd1aa, [x, -0.026, 0.12], [x + 0.018, 0.172, 0.14], 0.031, 10)
  f.rod(0x934032, [x + 0.009, 0.082, 0.131], [x + 0.01, 0.11, 0.134], 0.032, 10)
  f.loft(
    hide,
    x + 0.071,
    [
      [-0.139, 0.009, 0.152, 0, 0.38],
      [-0.122, 0.015, 0.184],
      [-0.003, 0.015, 0.193],
      [0.016, 0.014, 0.19],
    ],
    16,
    0.4,
    0.08
  )
  f.path(
    cream,
    [
      [x + 0.086, -0.006, -0.173],
      [x + 0.086, -0.113, -0.168],
      [x + 0.086, -0.129, 0],
      [x + 0.086, -0.113, 0.168],
      [x + 0.086, -0.006, 0.173],
    ],
    0.0016
  )
  for (const z of [-0.122, 0.122]) {
    f.box(walnut, x + 0.09, -0.112, z, 0.008, 0.157, 0.039, 0.094)
    f.box(brass, x + 0.097, -0.141, z, 0.009, 0.037, 0.045, 0.68)
    f.box(ink, x + 0.101, -0.141, z, 0.004, 0.022, 0.031)
    f.box(brass, x + 0.103, -0.141, z, 0.004, 0.024, 0.004, 0.52)
  }
}

/** Measurements are local to the upper spine. Each layer deforms with the
 * same skeleton as the imported outfit, including the shoulder slope. */
export function workwear(
  f: Forms,
  p: Resident,
  hip: number,
  neck: number,
  shoulder: () => Shoulder,
  seated = false
) {
  if (p.outfit === 'peco') return stationUniform(f, p.coat)
  if (p.outfit === 'office') return officeSuit(f, p, neck)
  if (p.elder) elderDress(f, p, seated ? hip : undefined)
  if (p.outfit === 'factory' || p.outfit === 'clerk') apron(f, p, shoulder())
  else if (p.outfit === 'farmer') sheepskin(f, p)
  else if (p.outfit === 'postman' && !seated) mailbag(f, p, hip)
  // The shirt stays closed when the wearer looks down over a counter.
  // Follow the neck, leaving the jacket itself on the chest.
  if (p.outfit === 'clerk' || p.key === 'ana' || p.key === 'anton') {
    const shop = p.outfit === 'clerk'
    const chest = f.joint
    const cloth = shop
      ? ecru
      : p.outfit === 'farmer'
        ? cream
        : p.elder === 'apartment'
          ? 0xc99867
          : p.elder
            ? 0x49302b
            : p.coat
    f.joint = neck
    f.loft(
      cloth,
      0,
      [
        [-0.003, 0.094, 0.092, 0.032, 0.66],
        [0.004, 0.093, 0.091, 0.031, 0.89],
        [0.024, 0.082, 0.082, 0.028],
        [0.042, 0.072, 0.064, 0.023],
        [0.048, 0.063, 0.059, 0.02, 0.91],
        [0.045, 0.057, 0.055, 0.017, 0.74],
      ],
      24,
      0.92,
      shop ? 0 : -1
    )
    if (shop) {
      f.loft(
        p.accent,
        0,
        [
          [0.031, 0.079, 0.074, 0.028],
          [0.036, 0.077, 0.071, 0.027],
        ],
        24,
        0.92
      )
      f.joint = chest
      for (const s of [-1, 1]) {
        // The V drapes over the bodice, below the moving roll neck.
        const h = p.key === 'ema' ? 0.04 : 0
        const lapel: P[] = [
          [0.005 * s, 0.256, 0.123 + h],
          [0.062 * s, 0.266, 0.108 + h],
          [0.062 * s, 0.212, 0.112 + h],
          [0.018 * s, 0.227, 0.122 + h],
        ]
        f.panel(
          ecru,
          [[0.002 * s, 0.289, 0.083 + h], [0.053 * s, 0.283, 0.074 + h], lapel[1], lapel[0]],
          0,
          [0.89, 0.94, 0.98, 1]
        )
        f.panel(ecru, lapel)
        f.rod(p.accent, lapel[2], lapel[3], 0.002, 5)
      }
    }
  }
}
