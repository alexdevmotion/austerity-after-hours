import { Color } from 'three'
import { Forms, type P } from './forms.ts'
import type { Resident } from './residents.ts'
import { officeHair } from './office.ts'
import { stationCap } from './peco.ts'
import { pinnedHair } from './elders.ts'

const tau = Math.PI * 2
const brass = 0xc99747
const ink = 0x26212a
const linen = 0xf0ead8

/** Caps came in the greys and browns of the mill, with a hint of dye. */
const wool = (accent: number) => new Color(accent).lerp(new Color(0x3d3833), 0.72).getHex()

/** The brim is curved in both directions. The side edges roll around
 * the head instead of cutting through the temples when the wearer nods. */
function visor(f: Forms, y: number, width: number, length: number, paint: number, shine = 0.24) {
  const rim = (i: number, outer: boolean): P => {
    const t = i / 7
    return [
      width * t,
      y + 0.009 * (1 - t * t) - (outer ? 0.012 : 0),
      0.046 + (outer ? length * Math.sqrt(1 - t * t) : 0.049 * (1 - t * t)),
    ]
  }
  for (let i = -7; i < 7; i++) {
    f.panel(paint, [rim(i, false), rim(i, true), rim(i + 1, true), rim(i + 1, false)], shine)
    f.rod(paint, rim(i, true), rim(i + 1, true), 0.0028, 5, shine)
  }
}

export function hardHat(f: Forms, paint: number) {
  const band = 0x59351d
  f.loft(
    band,
    0,
    [
      [0.052, 0.096, 0.111],
      [0.062, 0.097, 0.117],
    ],
    20
  )
  f.loft(
    paint,
    0,
    [
      [0.056, 0.112, 0.131, 0, 0.56],
      [0.062, 0.113, 0.132],
      [0.066, 0.102, 0.122],
      [0.093, 0.1, 0.116],
      [0.123, 0.093, 0.107],
      [0.151, 0.074, 0.086],
      [0.171, 0.049, 0.057],
      [0.183, 0.015, 0.017],
    ],
    20,
    1,
    0.21
  )
  visor(f, 0.062, 0.101, 0.137, paint)
  for (const s of [-1, 0, 1]) {
    const x = s * 0.042,
      r = s ? 0.89 : 1
    let prev: P = [x, 0.07, -0.117 * r]
    for (let i = 1; i <= 12; i++) {
      const t = (i * Math.PI) / 12
      const next: P = [x, 0.07 + Math.sin(t) * 0.114 * r, -0.117 * Math.cos(t) * r]
      f.rod(paint, prev, next, s ? 0.006 : 0.01, 6, 0.18)
      prev = next
    }
    if (!s) continue
    for (let j = 0; j < 3; j++)
      f.box(band, s * (0.1 - j * j * 0.001), 0.084, -0.017 * j, 0.004, 0.013, 0.009, 0.17)
    f.box(paint, s * 0.102, 0.067, 0, 0.011, 0.017, 0.049, 0.15)
    f.rod(0x958575, [s * 0.106, 0.066, 0.011], [s * 0.11, 0.066, 0.011], 0.004, 7, 0.72)
  }
  // An enamel lozenge with a pressed three-bar mark.
  f.rod(0x554331, [0, 0.097, 0.107], [0, 0.101, 0.127], 0.023, 12, 0.35)
  f.rod(linen, [0, 0.101, 0.126], [0, 0.1015, 0.128], 0.02, 12, 0.24)
  for (let i = -1; i <= 1; i++)
    f.box(0x334156, i * 0.007, 0.1015, 0.129, 0.004, 0.021 - Math.abs(i) * 0.007, 0.003)
}

function cap(f: Forms, postal: boolean, colour: number, female: boolean) {
  const h = female ? 0.069 : 0.076
  const body = postal ? 0x243650 : colour
  f.loft(
    ink,
    0,
    [
      [h - 0.012, 0.096, 0.113],
      [h + 0.02, 0.098, 0.124],
    ],
    20
  )
  f.loft(
    body,
    0,
    postal
      ? [
          [h - 0.004, 0.097, 0.124, 0, 0.79],
          [h + 0.036, 0.099, 0.125],
          [h + 0.072, 0.117, 0.151, 0.008],
          [h + 0.092, 0.116, 0.144, 0.012],
          [h + 0.111, 0.076, 0.089, 0.011],
          [h + 0.114, 0.035, 0.039, 0.009],
        ]
      : [
          [h - 0.005, 0.09, 0.11, 0, 0.67],
          [h + 0.009, 0.103, 0.128, 0.011],
          [h + 0.026, 0.109, 0.138, 0.016],
          [h + 0.077, 0.093, 0.105, 0.002, 1.05, 0.009],
          [h + 0.099, 0.056, 0.063, -0.002, 1.03, 0.012],
          [h + 0.106, 0.014, 0.015, -0.002, 1, 0.012],
        ],
    24,
    1,
    postal ? 0 : -1
  )
  visor(f, h, 0.086, postal ? 0.141 : 0.127, postal ? 0x211c1a : body, postal ? 0.48 : 0.04)
  if (!postal) {
    f.ball(ink, 0.012, h + 0.106, 0, 0.009, 0.006, 0.009)
    f.path(
      0x4f4239,
      [
        [0, h + 0.023, 0.155],
        [0, h + 0.079, 0.107],
        [0.012, h + 0.107, 0],
        [0.002, h + 0.079, -0.102],
        [0, h + 0.025, -0.121],
      ],
      0.0018
    )
    return
  }
  for (const s of [-1, 1]) {
    f.path(
      brass,
      [
        [s * 0.097, h + 0.025, 0.02],
        [s * 0.09, h + 0.024, 0.056],
        [s * 0.069, h + 0.02, 0.094],
        [s * 0.041, h + 0.018, 0.118],
        [0, h + 0.014, 0.127],
      ],
      0.0036,
      0.58
    )
    f.ball(brass, s * 0.097, h + 0.025, 0.02, 0.006, 0.008, 0.008, 8, 0.72)
  }
  f.rod(0x452a26, [0, h + 0.054, 0.119], [0, h + 0.064, 0.148], 0.025, 12)
  // Small brass post horn, coiled beside the flared bell.
  for (let i = 0; i < 10; i++) {
    const point = (n: number): P => [
      Math.cos((tau * n) / 10) * 0.01,
      h + 0.06 + Math.sin((tau * n) / 10) * 0.01,
      0.15,
    ]
    f.rod(brass, point(i), point(i + 1), 0.002, 4, 0.64)
  }
  f.rod(brass, [-0.017, h + 0.063, 0.15], [0.017, h + 0.07, 0.15], 0.0018, 6, 0.68, 0.0066)
}

function spectacles(f: Forms, female: boolean) {
  const y = female ? 0.032 : 0.041,
    z = female ? 0.105 : 0.118
  for (const s of [-1, 1]) {
    const frame = (i: number): P => [
      s * (0.035 + 0.027 * Math.cos((tau * i) / 14)),
      y + 0.022 * Math.sin((tau * i) / 14),
      z - 0.007 * Math.cos((tau * i) / 14),
    ]
    for (let i = 0; i < 14; i++) f.rod(ink, frame(i), frame(i + 1), 0.0022, 5, 0.25)
    f.path(
      ink,
      [
        [s * 0.06, y + 0.009, z - 0.005],
        [s * 0.078, y + 0.009, 0.072],
        [s * 0.087, y, 0.004],
      ],
      0.002
    )
    f.rod(brass, [s * 0.008, y + 0.004, z + 0.007], [0, y + 0.007, z + 0.008], 0.0017, 6, 0.61)
  }
}

/** A printed headscarf. The knot and two unequal corners sit below the
 * jaw and follow the head even when the shoulders turn the other way. */
function batic(f: Forms, colour: number, mature = false) {
  const print = mature ? -5 : -2
  f.loft(
    colour,
    0,
    [
      [0.067, 0.101, 0.123, 0.004],
      [0.11, 0.097, 0.118],
      [0.144, 0.076, 0.087],
      [0.163, 0.05, 0.057],
      [0.173, 0.015, 0.019],
    ],
    20,
    1,
    print
  )
  const knot: P = mature ? [0.004, -0.091, 0.074] : [0.009, -0.105, 0.093]
  for (const s of [-1, 1]) {
    const edge: P[] = [
      [0, 0.069, 0.128],
      [s * 0.048, 0.058, 0.119],
      [s * 0.077, 0.032, 0.089],
      [s * 0.083, -0.013, 0.07],
      [s * 0.065, -0.066, 0.068],
      knot,
    ]
    if (mature) {
      edge[0] = [0, 0.063, 0.117]
      edge[1] = [s * 0.044, 0.057, 0.105]
      edge[2] = [s * 0.067, 0.033, 0.08]
      edge[3] = [s * 0.07, -0.016, 0.058]
      edge[4] = [s * 0.049, -0.059, 0.061]
      for (let i = 1; i < edge.length; i++) {
        const inner = ([x, y, z]: P): P => [x * 0.926, y - 0.003, z - 0.029]
        f.panel(colour, [edge[i - 1], edge[i], inner(edge[i]), inner(edge[i - 1])], -1, [0.72, 0.53, 0.44, 0.69])
      }
    }
    const seam: P[] = [
      [0, 0.145, 0.089],
      [s * 0.086, 0.122, 0.057],
      [s * 0.105, 0.06, 0.025],
      [s * 0.107, -0.011, 0.006],
      [s * 0.105, -0.071, 0.013],
      [s * 0.077, -0.115, 0.044],
    ]
    if (mature) {
      seam[2] = [s * 0.094, 0.049, 0.041]
      seam[3] = [s * 0.094, -0.01, 0.021]
      seam[4] = [s * 0.082, -0.068, 0.022]
      seam[5] = [s * 0.052, -0.095, 0.045]
    }
    const back: P[] = [
      [0, 0.173, -0.018],
      [s * 0.076, 0.116, -0.08],
      [s * 0.088, 0.059, -0.093],
      [s * 0.078, -0.012, -0.108],
      [s * 0.065, -0.084, -0.121],
      [s * 0.028, -0.142, -0.128],
    ]
    const fold: P[] = [
      [0, 0.173, -0.018],
      [0, 0.124, -0.116],
      [0, 0.061, -0.133],
      [0, -0.013, -0.135],
      [0, -0.089, -0.143],
      [0, -0.159, -0.139],
    ]
    for (let i = 1; i < edge.length; i++) {
      f.panel(colour, [edge[i - 1], edge[i], seam[i], seam[i - 1]], print, [1, 0.88, 0.92, 1])
      f.panel(colour, [seam[i - 1], seam[i], back[i], back[i - 1]], print, [1, 0.77, 0.9, 1])
      f.panel(colour, [back[i - 1], back[i], fold[i], fold[i - 1]], print, [0.87, 1, 0.75, 0.91])
    }
    f.path(0xf1ce92, edge, 0.002)
    f.panel(
      colour,
      [knot, [s * 0.016, -0.097, 0.093], [s * 0.043, -0.139, 0.111], [s * 0.027, -0.157 + 0.013 * s, 0.104]],
      -2
    )
  }
  f.ball(colour, ...knot, 0.023, 0.016, 0.018)
}

function bonnet(f: Forms, colour: number) {
  f.loft(
    linen,
    0,
    [
      [0.058, 0.098, 0.124, 0, 0.73],
      [0.064, 0.1, 0.125],
      [0.118, 0.099, 0.126],
      [0.147, 0.093, 0.105, -0.009],
      [0.157, 0.076, 0.087, -0.015],
      [0.162, 0.051, 0.062, -0.01],
    ],
    20,
    0.9
  )
  f.loft(
    colour,
    0,
    [
      [0.059, 0.104, 0.131],
      [0.069, 0.104, 0.132],
    ],
    20,
    0.9
  )
  // Pressed front fold and a narrow woven edge.
  const sides: P[] = [
    [0, 0.064, 0.13],
    [0.056, 0.062, 0.113],
    [0.093, 0.057, 0.06],
    [0.101, 0.054, -0.006],
  ]
  for (let s of [-1, 1]) {
    const top = (j: number): P => [s * sides[j][0] * 1.05, 0.132 - j * 0.019, 0.005 + sides[j][2] * 1.04]
    const low = (j: number): P => [s * sides[j][0], sides[j][1] + 0.01, sides[j][2]]
    for (let j = 0; j < 3; j++) {
      f.panel(0xfff9ea, [top(j), top(j + 1), low(j + 1), low(j)], 0, [1.06, 1.03, 0.89, 0.91])
      f.rod(colour, top(j), top(j + 1), 0.0018, 5)
    }
  }
}

function lambskin(f: Forms) {
  const body = 0x332c29
  f.loft(
    body,
    0,
    [
      [0.065, 0.096, 0.119, 0, 0.62],
      [0.079, 0.102, 0.126],
      [0.097, 0.105, 0.127],
      [0.152, 0.101, 0.119, -0.007],
      [0.188, 0.087, 0.103, -0.008, 0.98, 0.008],
      [0.204, 0.065, 0.084, -0.012, 1.02, 0.01],
      [0.192, 0.052, 0.055, -0.02, 0.71, 0.009],
      [0.174, 0.026, 0.029, -0.02, 0.64, 0.006],
    ],
    24,
    0.95,
    -3
  )
  for (let i = 0; i < 26; i++) {
    const a = (tau * i) / 26
    f.ball(
      i % 3 ? 0x3c3430 : 0x463c36,
      Math.sin(a) * 0.095,
      0.083 + 0.003 * Math.sin(7 * a),
      Math.cos(a) * 0.119,
      0.014,
      0.019,
      0.012,
      5,
      -3
    )
  }
}

/** All coordinates here are local to the head bone, with +Z toward the nose. */
export function headwear(f: Forms, p: Resident) {
  const { outfit, key, coat, accent, variant } = p
  if (outfit === 'peco') {
    stationCap(f, accent)
    visor(f, 0.073, 0.101, 0.143, 0x152840)
    return
  }
  if (outfit === 'office') return officeHair(f, p)
  if (p.elder === 'apartment') return pinnedHair(f)
  if (p.elder) {
    batic(f, accent, true)
    if (p.elder === 'town') spectacles(f, true)
    return
  }
  if (outfit === 'factory') hardHat(f, accent)
  else if (outfit === 'clerk') bonnet(f, accent)
  else if (outfit === 'farmer') lambskin(f)
  else if (outfit === 'postman') cap(f, true, coat, key === 'ana')
  else if (key === 'ana' || (key === 'ema' && variant % 2 === 0)) batic(f, accent)
  else if (key === 'anton' || key === 'commuter') cap(f, false, wool(accent), false)
  if ((key === 'anton' && outfit !== 'farmer') || (key === 'ana' && outfit === 'clerk' && variant === 0))
    spectacles(f, key === 'ana')
}
