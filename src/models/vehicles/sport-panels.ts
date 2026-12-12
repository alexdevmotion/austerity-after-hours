import type { P } from '../forms.ts'
import { Coach, black, chrome, iron, paint, mix, smooth, tau, trim, tube, type Surface } from './fabrication.ts'
import { Sport, Vfts, R5, W124, M3, Turbo, type Profile } from './profiles.ts'
import type { Markings } from './markings.ts'

const white = 0xfff6df,
  blue = 0x153994,
  red = 0xe82024,
  light = 0x248ad3,
  silver = 0x596273

/** Keep stickers and paint on the same curved panel as the door handle.
 * A separate decal batch is allocated only for doors that carry lettering. */
export function competitionLivery(
  p: Profile,
  f: Coach,
  labels: Markings | null,
  s: number,
  a: number,
  b: number,
  door: boolean
) {
  const { style, side, sill, belt } = p
  const n = f.detailed ? 11 : 5
  const orient = (u: number) => (s < 0 ? u : 1 - u)
  const stripe = (c: number, y: number, h: number, out = 0.01, coat = 0.222) => {
    f.grid(c, n, 3, (u, v) => side(s, mix(a, b, u), y + v * h, out + Math.sin(v * Math.PI) * 0.004), coat)
  }
  const lettering = (name: string, z: number, y: number, w: number, h: number, out = 0.023) => {
    labels?.print(
      name,
      (u, v) => side(s, z + w * (orient(u) - 0.5), y + h * (v - 0.5), out),
      n,
      f.detailed ? 6 : 3
    )
  }
  const front = door && a < 0
  if (style === Sport) {
    stripe(white, 0.294, 0.092)
    stripe(white, 0.398, 0.015)
    if (front) {
      const z = a + 0.568
      for (const [color, r, d] of [
        [0x982025, 0.268, 0.016],
        [white, 0.254, 0.021],
      ]) {
        f.grid(
          color,
          f.detailed ? 36 : 20,
          5,
          (u, v) => side(s, z + r * v * Math.cos(u * tau), 0.536 + r * v * Math.sin(u * tau), d),
          0.186
        )
      }
      lettering('89', z, 0.556, 0.331, 0.268, 0.03)
      lettering('U.A.P.  •  PITEȘTI', z, 0.385, 0.286, 0.048, 0.032)
      for (const [i, c] of [blue, 0xf5c62a, red].entries()) {
        f.grid(c, 2, 2, (u, v) => side(s, a + 0.072 + (i + u) * 0.042, 0.664 + v * 0.079, 0.013), paint)
      }
    }
  } else if (style === Vfts) {
    stripe(blue, sill + 0.021, 0.114)
    stripe(white, sill + 0.136, 0.021)
    if (front) {
      const z = (a + b) * 0.5
      f.grid(white, n, 5, (u, v) => side(s, z + (u - 0.5) * 0.546, 0.298 + 0.452 * v, 0.016), 0.203)
      lettering('05', z, 0.491, 0.419, 0.292, 0.027)
      lettering('RALIUL PRIETENIEI', z, 0.694, 0.516, 0.078, 0.031)
    } else if (door) {
      // Three swept fields on the rear doors flow into the flared wheel boxes.
      for (const [i, c] of [white, red, blue].entries()) {
        f.grid(
          c,
          4,
          7,
          (u, v) => side(s, mix(a, b, (i + u) * 0.165 + 0.024 + v * 0.453), 0.372 + 0.452 * v, 0.017),
          0.234
        )
      }
      lettering('VFTS', a + 0.276, 0.71, 0.263, 0.092, 0.026)
    }
  } else if (style === R5) {
    stripe(black, sill + 0.021, 0.102)
    stripe(red, sill + 0.125, 0.042)
    if (front) {
      lettering('turbo', a + 0.606, 0.467, 0.845, 0.186)
      lettering('RENAULT   5', a + 0.807, 0.619, 0.426, 0.061)
      f.grid(black, 3, 5, (u, v) => side(s, b - 0.122 + u * 0.098, 0.661 + 0.115 * v, 0.022), 0.079)
    }
  } else if (style === W124) {
    stripe(silver, sill, 0.303, 0.011, 0.251)
    stripe(black, sill + 0.29, 0.026, 0.018, 0.066)
    stripe(chrome, sill + 0.31, 0.014, 0.021, trim)
    stripe(iron, sill + 0.033, 0.013, 0.015, 0.183)
    if (front) {
      stripe(chrome, 0.805, 0.009, 0.009, trim)
      f.rod(
        chrome,
        side(s, b - 0.236, belt(b) - 0.067, 0.034),
        side(s, b - 0.105, belt(b) - 0.064, 0.035),
        0.0055,
        6,
        trim
      )
    }
  } else if (style === M3) {
    stripe(black, 0.462, 0.054, 0.011, 0.059)
    stripe(red, 0.489, 0.007, 0.023)
    stripe(0x23252b, sill + 0.017, 0.031, 0.014, 0.072)
    if (front) {
      for (const [i, c] of [light, blue, red].entries()) {
        f.grid(
          c,
          4,
          9,
          (u, v) => side(s, a + 0.045 + (i + u) * 0.127 + v * 0.483, 0.225 + 0.563 * v, 0.029),
          0.251
        )
      }
      lettering('M3', b - 0.189, 0.351, 0.18, 0.09)
      lettering('TRANZIȚIA  S.R.L.', a + 0.774, 0.578, 0.534, 0.076, 0.039)
    }
  } else {
    stripe(black, sill + 0.014, 0.069, 0.016, 0.074)
    stripe(black, sill + 0.124, 0.063, 0.009, 0.068)
    if (front) lettering('TURBO   3.3', a + 0.528, sill + 0.157, 0.442, 0.055, 0.02)
    if (!door && a === p.doorEnd) {
      // The black stone guard follows the leading edge of each rear haunch.
      f.grid(
        black,
        n,
        7,
        (u, v) =>
          side(s, mix(b - 0.197 - 0.135 * (1 - v), b, u), sill + 0.099 + 0.421 * v - 0.061 * (1 - u) ** 3, 0.028),
        0.043
      )
    }
  }
}

export function competitionArch(
  p: Profile,
  f: Coach,
  s: number,
  at: number,
  arc: (u: number) => [number, number]
) {
  const { style, side, color } = p
  const n = f.detailed ? 24 : 11
  const square = style === Vfts || style === M3 || style === R5
  const lip: Surface = (u, v) => {
    const [z, y] = arc(u)
    const a = Math.sin(u * Math.PI)
    const h = (style === R5 ? 0.133 : square ? 0.096 : 0.056) * a * v
    const l = (((style === Vfts ? 0.072 : 0.041) * (z - at)) / p.arch) * v
    const flare = square ? 0.019 : 0.011
    return side(s, z + l, y + h, flare * (1 - v) + 0.006 + 0.009 * Math.sin(v * Math.PI))
  }
  f.grid(color, n, f.detailed ? 5 : 3, lip, 0.228)
  if (style === Sport || style === Vfts) {
    for (let i = 1; i < 8; i++) {
      const [x, y, z] = lip(i / 8, 0.423)
      f.rod(iron, [x, y, z], [x + s * 0.009, y, z], 0.0067, f.detailed ? 6 : 4, 0.44)
    }
  }
  if (style === M3 || style === Vfts || style === R5) {
    f.grid(
      color,
      n,
      2,
      (u, v) => {
        const z = at + (u - 0.5) * 0.784
        const y = Math.min(style === Vfts ? 0.761 : style === R5 ? 0.767 : 0.773, p.belt(z) - 0.011)
        return side(s, z, mix(y - 0.039, y + 0.009, v), 0.026 * (1 - v) * Math.sin(Math.PI * u))
      },
      0.236
    )
  }
}

export function sportsSill(p: Profile, f: Coach, s: number) {
  const { style, sill, doorStart, hub, arch } = p
  const a = hub.front + arch,
    b = hub.rear - arch
  const skirt: Surface = (u, v) => {
    const z = mix(a, b, u)
    const x = p.half(z, sill + 0.07) + 0.023
    const toe = (1 - smooth(u * 7) + smooth((u - 0.83) * 6)) * 0.021
    return [s * (x - toe * (1 - v) + 0.014 * Math.sin(Math.PI * v)), sill - 0.064 + v * 0.076, z]
  }
  f.grid(
    style === W124 ? silver : style === Turbo ? black : p.color,
    f.detailed ? 19 : 8,
    4,
    skirt,
    style === Turbo ? 0.068 : 0.237
  )
  f.grid(
    0x25282b,
    12,
    1,
    (u, v) => {
      const [x, y, z] = skirt(u, 0)
      return [x - s * 0.185 * v, y + v * 0.062, z]
    },
    0.041
  )
  const inner = p.wide - 0.122 - (p.fit?.flare ?? 0) * 0.47
  f.grid(
    iron,
    8,
    1,
    (u, v) => [s * (inner - v * 0.112), sill - 0.031 + v * 0.052, mix(doorStart, p.rearEnd, u)],
    0.12
  )
}

/** A mid-engine intake is a three-sided funnel cut into the rear wing.
 * The dark mouth looks forward and the ribs are visible from the side. */
function scoop(p: Profile, f: Coach, s: number) {
  const a = p.doorEnd + 0.009,
    b = p.hub.rear - p.arch + 0.01
  const map: Surface = (u, v) => {
    const z = mix(a + 0.125 * (1 - v), b + 0.12 * v, u)
    const y = 0.296 + v * (0.483 + 0.031 * u)
    return [s * (p.wide + 0.013 - 0.074 * Math.pow(1 - u, 3) + 0.022 * Math.sin(v * Math.PI)), y, z]
  }
  for (const [i, k] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]) {
    f.grid(
      k === 0 && i === 0 ? black : p.color,
      9,
      3,
      (u, v) => {
        const [x, y, z] = k ? map(u, i) : map(i, u)
        return [mix(x, p.side(s, z, y)[0] - s * 0.011, v), y, z]
      },
      k === 0 && i === 0 ? 0.065 : paint
    )
  }
  f.grid(p.color, 9, 7, map, paint)
  const face: Surface = (u, v) => {
    const [x, y, z] = map(0.055 + u * 0.477, 0.056 + v * 0.868)
    return [x + s * 0.016, y, z]
  }
  f.grid(black, 5, 4, face, 0.045)
  for (let i = 1; i <= 5; i++) {
    const v = i / 6
    f.grid(
      iron,
      6,
      2,
      (u, t) => {
        const [x, y, z] = face(u, v + t * 0.023)
        return [x + s * (0.004 + t * 0.011), y, z]
      },
      0.163
    )
  }
}

export function sportsPillar(p: Profile, f: Coach, s: number, pillar: Surface) {
  if (p.style === R5) {
    scoop(p, f, s)
    const panel: Surface = (u, v) => {
      const [x, y, z] = pillar(0.078 + 0.805 * u, 0.088 + 0.603 * v)
      return [x + s * 0.015, y, z]
    }
    f.grid(black, 6, 5, panel, 0.067)
    for (let i = 1; i < 7; i++) f.rod(iron, panel(0.054, i / 7), panel(0.954, i / 7), 0.007, 5, 0.196)
  }
  if (p.style === Sport || p.style === Vfts) {
    for (let i = 0; i < 4; i++) {
      f.rod(black, pillar(0.247, 0.153 + i * 0.063), pillar(0.744, 0.179 + i * 0.063), 0.0073, 5, 0.096)
    }
  }
  if (p.style === M3) {
    // A black return at the bottom of the C-pillar creates the dogleg.
    f.grid(
      black,
      5,
      3,
      (u, v) => {
        const [x, y, z] = pillar(u * 0.154 * (1 - v), v * 0.279)
        return [x + s * 0.011, y, z]
      },
      0.073
    )
  }
}

/** Project the filler door onto the varying curvature of the quarter panel.
 * A flat cap through a wide-body flare sticks out at one end. */
export function fillerDoor(p: Profile, f: Coach, s: number) {
  const z = p.style === Turbo ? p.hub.front + 0.241 : p.hub.rear + 0.269
  const y = p.style === Turbo ? 0.662 : 0.735
  const n = f.detailed ? 20 : 10
  for (const [color, r, out] of [
    [black, 0.062, 0.016],
    [p.color, 0.055, 0.02],
  ]) {
    f.grid(
      color,
      n,
      3,
      (u, v) => {
        const t = u * tau
        return p.side(s, z + r * v * Math.cos(t), y + r * v * Math.sin(t), out)
      },
      color === black ? 0.067 : paint
    )
  }
}

export function sportsDeck(p: Profile, f: Coach, lid: Surface, nose: boolean) {
  const { style } = p
  const stripe = (c: number, a: number, w: number, skew = 0) => {
    f.grid(
      c,
      f.detailed ? 6 : 3,
      f.detailed ? 16 : 7,
      (u, v) => {
        const [x, y, z] = lid(a + w * u + v * skew, v)
        return [x, y + 0.005, z]
      },
      0.245
    )
  }
  if (style === Sport) {
    for (const a of [0.316, 0.568]) {
      stripe(white, a, 0.116)
      stripe(white, a + 0.125, 0.013)
    }
  }
  if (style === Vfts) {
    stripe(blue, 0.305, 0.156, -0.193)
    stripe(red, 0.466, 0.079, -0.193)
    stripe(white, 0.551, 0.021, -0.193)
  }
  if (style === M3 && nose) {
    for (const [i, c] of [red, blue, light].entries()) stripe(c, 0.122 + i * 0.056, 0.056, 0.315)
  }
  if (nose && (style === Vfts || style === Sport || style === M3)) {
    for (const a of [0.117, 0.883]) {
      const [x, y, z] = lid(a, 0.839)
      f.rod(chrome, [x, y, z], [x, y + 0.012, z], 0.032, 12, trim)
      f.rod(iron, [x, y + 0.013, z], [x, y + 0.025, z], 0.008, 6, 0.21)
      f.rod(chrome, [x - 0.013, y + 0.025, z + 0.002], [x + 0.027, y + 0.025, z + 0.016], 0.003, 5, trim)
    }
  }
  if (nose && (style === R5 || style === Vfts)) {
    for (const s of [-1, 1]) {
      const vent: Surface = (u, v) => {
        const [x, y, z] = lid(0.5 + s * (0.066 + u * 0.243), 0.155 + v * 0.295)
        return [x, y + 0.012, z]
      }
      f.grid(black, 8, 5, vent, 0.074)
      for (let j = 1; j <= 6; j++) {
        const a = j / 7
        f.grid(
          iron,
          7,
          2,
          (u, v) => {
            const [x, y, z] = vent(u, a + v * 0.057)
            return [x, y + v * 0.018, z]
          },
          0.201
        )
      }
    }
  }
  if (nose && style === Turbo) {
    const [x, y, z] = lid(0.5, 0.874)
    const crest = [
      [-0.032, -0.027],
      [-0.027, 0.016],
      [0, 0.039],
      [0.027, 0.016],
      [0.032, -0.027],
    ]
    for (const [c, size, h] of [
      [0xd1a048, 1, 0.008],
      [0x742f21, 0.692, 0.012],
    ]) {
      f.panel(
        c,
        crest.map(([u, v]): P => [x + u * size, y + h + v * 0.34, z + v * size]),
        0.41
      )
    }
  }
  if (nose) return
  if (style === M3 || style === Vfts || style === Sport) {
    const m = style === M3
    const w = m ? 0.731 : 0.648,
      z = p.end - 0.112,
      y = p.belt(z) + (m ? 0.205 : style === Vfts ? 0.108 : 0.085)
    const c = m ? p.color : black
    for (const s of [-1, 1]) {
      const x = s * (w - 0.039)
      f.loft(
        c,
        x,
        [
          [p.belt(z) - 0.029, 0.046, 0.141, z - 0.061],
          [y - 0.037, 0.024, 0.102, z - 0.007],
          [y + 0.021, 0.022, 0.105, z],
        ],
        8,
        0.323,
        0.207
      )
    }
    f.grid(
      c,
      f.detailed ? 24 : 10,
      8,
      (u, v) => {
        const t = 2 * u - 1
        return [
          t * w,
          y + 0.019 * Math.sin(v * tau) + Math.cos(v * tau) * 0.014 - 0.014 * t ** 6,
          z + 0.106 * Math.cos(v * tau) - 0.049 * t ** 6,
        ]
      },
      0.196
    )
    if (m) f.box(black, 0, y + 0.008, z + 0.086, w * 1.72, 0.016, 0.041, 0.072)
  }
  if (style === Turbo) whaleTail(p, f)
}

function whaleTail(p: Profile, f: Coach) {
  const z = p.end - 0.224
  f.loft(
    p.color,
    0,
    [
      [0.658, 0.537, 0.236, z - 0.131],
      [0.776, 0.62, 0.261, z - 0.074],
      [0.857, 0.662, 0.307, z - 0.055],
    ],
    28,
    0.427,
    0.219
  )
  f.loft(
    black,
    0,
    [
      [0.835, 0.647, 0.312, z - 0.046],
      [0.864, 0.694, 0.349, z - 0.032],
      [0.888, 0.711, 0.352, z - 0.032],
    ],
    32,
    0.443,
    0.086
  )
  // Lip rises behind the slotted intercooler cover and turns around both corners.
  const path = (u: number): P => {
    const a = (u - 0.5) * Math.PI * 1.264
    return [
      0.704 * Math.sign(a) * Math.abs(Math.sin(a)) ** 0.442,
      0.884 + 0.045 * Math.cos(a),
      z - 0.043 + 0.341 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.48,
    ]
  }
  tube(
    f,
    black,
    Array.from({ length: 31 }, (_, i) => path(i / 30)),
    0.028,
    0.071,
    f.detailed ? 9 : 5
  )
  f.box(0x101113, 0, 0.889, z - 0.095, 1.116, 0.035, 0.389, 0.058)
  for (let i = 0; i < 12; i++) {
    f.box(0x393a3b, 0, 0.911, z - 0.27 + i * 0.032, 1.079, 0.017, 0.018, 0.158)
  }
  for (let i = -1; i <= 1; i++) f.box(black, i * 0.45, 0.92, z - 0.095, 0.014, 0.008, 0.389, 0.064)
}

export function sportsCab(p: Profile, f: Coach, marks: Markings) {
  const { style, header, back, eave, roofHalf } = p
  const hi = f.detailed
  if (style === Sport || style === Vfts || style === R5 || style === M3) {
    const c = style === R5 ? red : style === Vfts ? blue : white
    const z = p.doorEnd + 0.071
    const w = roofHalf - 0.072
    const y = eave - 0.103
    for (const s of [-1, 1]) {
      f.rod(c, [s * w, 0.342, z], [s * w, y, z], 0.024, hi ? 8 : 5, 0.212)
      f.rod(c, [s * w, y, z], [s * 0.546, 0.451, p.glass - 0.196], 0.022, hi ? 8 : 5, 0.21)
      f.rod(c, [s * w, y, z], [-s * w, 0.437, z + 0.101], 0.017, hi ? 7 : 4, 0.214)
    }
    f.rod(c, [-w, y, z], [w, y, z], 0.022, hi ? 8 : 5, 0.207)
    if (hi) {
      for (const side of [-1, 1])
        for (const dir of [-1, 1]) {
          const x = side * p.size.seatX + dir * 0.103
          f.grid(
            style === Sport ? blue : red,
            2,
            3,
            (u, v) => [x + 0.039 * (u - 0.5), 1.004 + p.size.seatY - 0.393 * v, 0.215 + v * 0.537],
            0.079
          )
        }
    }
  }
  if (style === R5) {
    f.loft(
      0x35373b,
      0,
      [
        [0.28, 0.586, 0.571, 0.955],
        [0.706, 0.539, 0.528, 0.961],
        [0.783, 0.431, 0.467, 0.969],
      ],
      12,
      0.242,
      0.102
    )
    for (let j = 0; j < 10; j++) f.box(black, 0, 0.789, 0.616 + j * 0.076, 0.741, 0.017, 0.027, 0.079)
    f.grid(
      p.color,
      hi ? 20 : 8,
      6,
      (u, v) => {
        const a = 2 * u - 1
        return [
          a * 0.622,
          eave + 0.021 + 0.024 * Math.sin(v * tau) - 0.037 * a ** 4,
          back + 0.077 + 0.123 * Math.cos(v * tau) - 0.018 * a ** 4,
        ]
      },
      paint
    )
  }
  if (style === W124) {
    const x = 0.402,
      z = p.frontGlass + 0.089,
      y = p.belt(p.frontGlass) + 0.064
    f.bezel(0x302722, x, y, z, 0.307, 0.089, 0.017, 0.004, 0.127)
    marks.flat('ACCES SPECIAL', [x, y, z - 0.004], 0.297, 0.077, Math.PI)
    f.rod(iron, [0.654, 0.899, 1.769], [0.692, 1.484, 1.904], 0.006, 6, 0.376, 0.002)
  }
  if (style === Turbo) {
    const x = 0.279,
      y = 0.794,
      z = 0.997
    f.bezel(0x4f3724, x, y, z, 0.298, 0.075, 0.01, 0.007, 0.069)
    marks.flat('CAP  •  COTROCENI', [x, y, z + 0.014], 0.282, 0.06)
  }
  if (style === Vfts || style === Sport) {
    f.bezel(black, 0, eave + 0.073, header + 0.167, 0.059, 0.028, 0.057, 0.012, 0.129)
    f.rod(iron, [0, eave + 0.084, header + 0.186], [0.019, eave + 0.163, header + 0.592], 0.004, 5, 0.306, 0.0015)
  }
}
