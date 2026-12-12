import type { P } from '../forms.ts'
import { Coach, black, chrome, iron, mix, paint, smooth, tau, trim, tube, type Surface } from './fabrication.ts'
import { Lastun, Trabant, Logan, Volga, type Profile } from './profiles.ts'
import type { Markings } from './markings.ts'

export const municipal = 0x184488,
  ivoryRoof = 0xe6ddc8,
  replacement = 0x50898c
const velvet = 0x641d23,
  gold = 0xd4ac57

/** The blue stripe is built in sections. Its logos and the donor door's
 * scrapes must follow the metal through a full swing and any side impact. */
export function periodLivery(
  p: Profile,
  f: Coach,
  labels: Markings | null,
  s: number,
  z0: number,
  z1: number,
  door: boolean
) {
  const { style, side } = p,
    hi = f.detailed
  const orient = (u: number) => (s < 0 ? u : 1 - u)
  const stripe = (color: number, y: number, h: number, finish: number, out = 0.009) => {
    f.grid(
      color,
      hi ? 8 : 3,
      2,
      (u, v) => side(s, mix(z0, z1, u), y + h * v, out + 0.003 * Math.sin(v * Math.PI)),
      finish
    )
  }
  if (style === Lastun) {
    stripe(0x413b32, 0.452, 0.009, 0.089)
    if (s < 0 && door) {
      // A replacement panel with exposed primer along the door hem.
      for (let i = 0; i < 8; i++) {
        const a = z0 + 0.031 + i * 0.118
        f.grid(
          i % 3 === 0 ? 0x8c4c34 : 0x9a957f,
          5,
          1,
          (u, v) =>
            side(
              s,
              a + 0.089 * u,
              0.281 + 0.012 * Math.sin(5.3 * i + u * 3) + v * 0.008 * (1 - Math.abs(2 * u - 1)),
              0.008
            ),
          0.047
        )
      }
      if (hi) {
        for (const z of [z0 + 0.028, z1 - 0.028])
          for (let i = 0; i < 4; i++) {
            const h = 0.312 + i * 0.106
            f.rod(iron, side(s, z, h, 0.006), side(s, z, h, 0.013), 0.0064, 5, 0.36)
          }
      }
    }
    if (!door && z0 > 0 && z1 - z0 > 0.16)
      labels?.print('500 cc', (u, v) => side(s, mix(z0 + 0.014, z1 - 0.01, orient(u)), 0.604 + v * 0.046, 0.016))
  } else if (style === Trabant) {
    stripe(0x598a81, 0.679, 0.035, 0.231)
    stripe(chrome, 0.697, 0.011, 0.44, 0.017)
    if (door) {
      stripe(0x8ca49a, 0.282, 0.023, 0.24)
      if (hi) stripe(chrome, 0.293, 0.008, trim, 0.014)
    }
  } else if (style === Volga) {
    stripe(chrome, 0.739, 0.018, trim)
    stripe(iron, 0.727, 0.008, 0.21)
    stripe(chrome, 0.316, 0.035, trim)
    if (door && z0 < 0) {
      const h = 0.637,
        z = z1 - 0.234
      f.rod(gold, side(s, z, h, 0.003), side(s, z, h, 0.014), 0.049, hi ? 20 : 10, 0.452)
      f.rod(velvet, side(s, z, h, 0.013), side(s, z, h, 0.017), 0.042, hi ? 18 : 8, 0.12)
      for (let i = 0; i < 5; i++) {
        const a = (tau * i) / 5
        f.panel(
          gold,
          [
            side(s, z, h, 0.02),
            side(s, z + 0.013 * Math.sin(a - 0.65), h + 0.013 * Math.cos(a - 0.65), 0.02),
            side(s, z + 0.034 * Math.sin(a), h + 0.034 * Math.cos(a), 0.02),
            side(s, z + 0.013 * Math.sin(a + 0.65), h + 0.013 * Math.cos(a + 0.65), 0.02),
          ],
          0.49
        )
      }
    }
  } else if (style === Logan) {
    stripe(municipal, 0.39, 0.148, 0.237)
    stripe(0x3474ac, 0.544, 0.019, 0.212)
    stripe(0xf0c040, 0.402, 0.015, 0.201, 0.015)
    if (door) {
      if (z0 < 0) {
        labels?.print(
          'PRIMĂRIA|SECTORULUI 6',
          (u, v) => side(s, mix(z0 + 0.203, z1 - 0.177, orient(u)), 0.576 + 0.222 * v, 0.014),
          hi ? 12 : 6,
          hi ? 5 : 3
        )
        labels?.print(
          'GHIȘEUL MOBIL',
          (u, v) => side(s, mix(z0 + 0.116, z1 - 0.121, orient(u)), 0.422 + 0.11 * v, 0.017),
          hi ? 10 : 4,
          2
        )
      } else {
        labels?.print(
          'DOSARE CU ȘINĂ',
          (u, v) => side(s, mix(z0 + 0.088, z1 - 0.079, orient(u)), 0.427 + 0.097 * v, 0.018),
          hi ? 9 : 4,
          2
        )
        const z = z0 + (z1 - z0) * 0.44
        const stripe = [0x213f85, 0xf5c547, 0xbf4737]
        for (let i = 0; i < 3; i++)
          f.grid(
            stripe[i],
            2,
            2,
            (u, v) => side(s, z - 0.137 + (i + u) * 0.089, 0.619 + 0.155 * v + 0.023 * u, 0.013),
            0.232
          )
      }
    }
  }
}

export function quarterTrim(p: Profile, f: Coach, s: number, pillar: Surface) {
  const hi = f.detailed
  if (p.style === Trabant || p.style === Volga) {
    for (let i = 0; i < (p.style === Trabant ? 3 : 6); i++) {
      const lo = 0.15 + i * 0.092
      f.rod(0x242729, pillar(0.292, lo), pillar(0.728, lo + 0.021), 0.009, hi ? 6 : 4, 0.113)
      if (hi) f.rod(chrome, pillar(0.28, lo + 0.015), pillar(0.741, lo + 0.036), 0.0035, 5, 0.43)
    }
  } else if (p.style === Lastun) {
    // Wide black ribbed hatch vent behind the quarter light.
    f.grid(
      black,
      3,
      4,
      (u, v) => {
        const [x, y, z] = pillar(0.15 + 0.686 * u, 0.097 + 0.38 * v)
        return [x + 0.008 * s, y, z]
      },
      0.083
    )
    for (let j = 0; j < 6; j++) {
      const a = 0.132 + j * 0.06
      const edge = (u: number): P => {
        const [x, y, z] = pillar(u, a)
        return [x + s * 0.018, y, z]
      }
      f.rod(iron, edge(0.193), edge(0.794), 0.005, 4, 0.082)
    }
  }
}

/** Pleated curtains and an enamel pennant for the protocol car. */
export function stateCar(p: Profile, f: Coach) {
  const fine = f.detailed
  for (const s of [-1, 1]) {
    const curtain: Surface = (u, v) => {
      const ruffle = 0.011 * Math.sin(u * 12 * tau)
      return [
        s * (mix(p.wide - 0.122, p.roofHalf - 0.049, v) + ruffle),
        mix(0.876, p.eave - 0.021, v),
        mix(0.168, 1.08 - 0.42 * v, u),
      ]
    }
    f.grid(velvet, fine ? 37 : 16, 5, curtain, 0.032, (u, v) => 0.58 + 0.32 * Math.cos(u * 12 * tau) + 0.2 * v)
    for (const v of [0.049, 0.915]) f.rod(gold, curtain(0.02, v), curtain(0.976, v), 0.006, 5, 0.249)
    const rear: Surface = (u, v) => {
      const tuck = 0.16 + 0.18 * smooth(Math.abs(v - 0.39) * 2)
      return [
        s * (mix(0.785, 0.666, v) - u * tuck),
        mix(0.91, p.eave - 0.017, v),
        mix(1.405, 0.78, v) + 0.016 * Math.sin(u * 7 * tau),
      ]
    }
    f.grid(velvet, fine ? 24 : 12, 7, rear, 0.023, (u, v) => 0.63 + 0.29 * Math.cos(u * 7 * tau) + v * 0.16)
    f.rod(gold, rear(0.02, 0.38), rear(0.983, 0.38), 0.011, 6, 0.47)
  }
  // Passenger front fender, kept clear of the driver's line of sight.
  const x = 0.704,
    z = -1.935,
    h = p.belt(z)
  f.rod(chrome, [x, h - 0.02, z], [x, h + 0.349, z], 0.0058, 7, 0.55)
  f.ball(gold, x, h + 0.352, z, 0.011, 0.012, 0.011, 7, 0.342)
  f.rod(iron, [x, h - 0.016, z], [x, h + 0.042, z], 0.021, 8, 0.35, 0.011)
  const flag: Surface = (u, v) => [
    x + 0.028 * Math.sin(7 * u) * u + 0.036 * u,
    h + 0.171 + 0.158 * v - 0.015 * u,
    z + 0.261 * u,
  ]
  f.grid(0xa12621, 9, 3, flag, 0.083)
  for (const i of [0, 1]) f.grid(gold, 9, 1, (u, v) => flag(u, i * 0.94 + v * 0.063), 0.38)
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5
    const point = (a: number, l: number): P => {
      const [x, y, z] = flag(0.264 + Math.sin(a) * 0.176 * l, 0.5 + Math.cos(a) * 0.292 * l)
      return [x - 0.003, y, z]
    }
    f.panel(gold, [point(a, 0), point(a - 0.63, 0.47), point(a, 1), point(a + 0.63, 0.47)], 0.35)
  }
}

export function municipalCar(p: Profile, f: Coach, marks: Markings) {
  // Radio antenna, fleet roof number and a slip behind the windscreen.
  const a = p.header + 0.088
  f.bezel(black, 0, p.eave + 0.054, a, 0.076, 0.036, 0.08, 0.019, 0.094)
  f.rod(0x282b2e, [0, p.eave + 0.068, a + 0.029], [0.019, p.eave + 0.164, a + 0.437], 0.0042, 5, 0.27, 0.0019)
  marks.print(
    '06',
    (u, v) => [
      0.145 + 0.392 * u,
      p.eave + 0.081 - 0.041 * ((0.145 + 0.392 * u) / p.roofHalf) ** 4,
      0.381 - 0.395 * v,
    ],
    8,
    5
  )
  const cardY = p.belt(p.frontGlass) + 0.077
  f.bezel(0x675133, 0.448, cardY, p.frontGlass + 0.12, 0.306, 0.079, 0.011, 0.008, 0.057)
  for (const s of [-1, 1])
    marks.flat(
      'PAUZĂ DE MASĂ',
      [0.448, cardY, p.frontGlass + 0.126 + s * 0.009],
      0.289,
      0.067,
      s < 0 ? Math.PI : 0
    )
}

export function hoodDetails(p: Profile, f: Coach, lid: Surface, nose: boolean) {
  const fine = f.detailed
  if (p.style === Logan && nose) {
    // The white bonnet runs between two blue stripes.
    for (const s of [-1, 1]) {
      const blue: Surface = (u, v) => {
        const [x, y, z] = lid(0.5 + s * (0.263 + 0.067 * u - 0.037 * v), v)
        return [x, y + 0.006, z]
      }
      f.grid(municipal, fine ? 5 : 2, fine ? 12 : 5, blue, 0.225)
    }
  }
  if (p.style === Volga && nose) {
    for (const k of [0.49, 0.51]) {
      tube(
        f,
        chrome,
        Array.from({ length: 10 }, (_, i) => lid(k, 0.1 + i * 0.094)),
        0.005,
        0.46,
        5
      )
    }
  }
  if (p.style !== Trabant) return
  // Raised nacelles and tail fins grow from the top of the wheel arches.
  for (const s of [-1, 1]) {
    const fin: Surface = (u, v) => {
      const t = nose ? v ** 0.723 : Math.pow(v, 0.7)
      const [x, y, z] = lid(0.5 + s * (0.306 + 0.194 * u), v)
      const crown = nose ? 0.139 : 0.081
      return [
        x,
        y + crown * Math.sin(Math.PI * u) ** 0.635 * t,
        z + (nose ? -0.024 : 0.05) * t * Math.sin(Math.PI * u),
      ]
    }
    f.grid(p.color, fine ? 11 : 6, fine ? 12 : 6, fin, paint)
    f.grid(
      p.color,
      fine ? 11 : 6,
      2,
      (u, v) => {
        const [x, y, z] = fin(u, 1)
        return [x, mix(p.belt(z) - 0.055, y, v), z]
      },
      0.247
    )
    if (nose) {
      // A forward-canted headlight bucket blends into the raised wing.
      f.grid(
        p.color,
        fine ? 18 : 9,
        3,
        (u, v) => {
          const a = u * Math.PI * 1.1 - 0.05
          const rad = 0.123 + 0.011 * v
          return [
            s * (0.55 + rad * Math.cos(a) - 0.018 * v),
            0.711 + Math.sin(a) * rad + 0.019 * v,
            -p.end - 0.027 + 0.29 * v,
          ]
        },
        paint
      )
    }
    if (!nose)
      tube(
        f,
        chrome,
        Array.from({ length: 9 }, (_, i) => fin(0.56, i / 8)),
        0.0045,
        0.53,
        5
      )
  }
}
