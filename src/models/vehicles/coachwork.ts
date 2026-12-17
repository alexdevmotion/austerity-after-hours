import { exteriorBlades, passengerPattern } from './blades.ts'
import type { P } from '../forms.ts'
import { Aro10, Estafette, Maluch } from '../../fleet.ts'
import { estafette } from './estafette.ts'
import { classicDeck, classicDetails, hardtop } from './classic-trim.ts'
import {
  Coach,
  black,
  iron,
  chrome,
  smooth,
  paint,
  glass,
  windowFinish,
  mix,
  tube,
  type Surface,
} from './fabrication.ts'
import { Markings } from './markings.ts'
import { hoodDetails, ivoryRoof, municipalCar, stateCar } from './period.ts'
import { sportsDeck, sportsCab } from './sport-panels.ts'
import {
  Break,
  Nova,
  Liberta,
  Lastun,
  Logan,
  Volga,
  Trabant,
  R5,
  Turbo,
  Sport,
  Vfts,
  type Profile,
} from './profiles.ts'
import { sample, sides, edge } from './bodyPanels.ts'
import { commuter, interior } from './runningGear.ts'
import { ends } from './fascias.ts'

export function seats(p: Profile, f: Coach) {
  const seat = p.size
  const dx = seat.seatX / 0.37,
    dy = seat.seatY + 0.02,
    dz = seat.seatZ + 0.1
  const room = new Coach(f.detailed)
  if (f.detailed)
    interior(room, p.eave - dy, p.header - dz, p.back - dz, {
      taxi: p.taxi,
      single: p.pickup || p.style === R5 || p.style === Turbo,
      lining: false,
    })
  else commuter(room, p.style - 1)
  // Keep the seat and steering column fixed while tucking the dashboard
  // under the windscreen, including the much shorter Tico and Lăstun.
  const cowl = Math.min(1, (-p.frontGlass + dz - 0.398) / 0.758)
  const fitFront = (z: number) => z + dz + Math.max(0, -z - 0.36) * (1 - cowl)
  if (p.classic) {
    // Fit the rear bench, parcel shelf and estate load floor to the bottom
    // of this body's rear window. Keep the driver's seat at its hard point.
    const cargoEnd = p.back - dz > 1 ? 1.912 : 1.343
    const rear = Math.min(1, (p.glass - dz - 0.057 - 0.32) / (cargoEnd - 0.32))
    const drop = Math.max(0, (0.931 + dy - p.belt(p.glass) + 0.015) / 0.57)
    f.include(
      room,
      (x, y, z) => [
        x * dx,
        y + dy - Math.max(0, y - 0.36) * drop * smooth((z - 0.35) / 0.31),
        fitFront(z) - Math.max(0, z - 0.32) * (1 - rear),
      ],
      f.detailed ? undefined : 'commuter'
    )
  } else
    f.include(room, (x, y, z) => [
      x * dx,
      y + dy,
      fitFront(z) -
        (p.style === Lastun
          ? Math.max(0, z - 0.273) * 0.487
          : p.style === Trabant
            ? Math.max(0, z - 0.45) * 0.26
            : p.small
              ? Math.max(0, z - 0.36) * 0.24
              : 0),
    ])
}

function cabin(p: Profile, f: Coach) {
  seats(p, f)
  f.box(0x171719, 0, p.sill + 0.011, 0, p.wide * 1.41, 0.112, 2 * p.end - 0.195)
  if (p.pickup) {
    // Steel cab bulkhead and curved corners behind the two front seats.
    f.grid(
      0x292a29,
      6,
      3,
      (u, v) => [(p.wide - 0.061) * (u * 2 - 1), mix(p.sill, p.belt(p.glass), v), p.glass - 0.025],
      0.075
    )
    f.grid(
      p.color,
      7,
      3,
      (u, v) => [(p.wide - 0.053) * (u * 2 - 1), mix(0.465, p.belt(p.glass), v), p.glass],
      paint
    )
  }
}

function pickupBed(p: Profile, f: Coach, marks: Markings) {
  const { end: z, color, wide: w } = p,
    a = p.glass + 0.021,
    hi = f.detailed
  const steel = 0x5e594a,
    rub = 0x353330
  f.box(rub, 0, 0.605, (z + a) / 2, 2 * w - 0.262, 0.096, z - a, 0.06)
  // Corrugated tray with exposed steel channels, wheel boxes and tie-downs.
  for (let i = -6; i <= 6; i++) {
    f.box(i % 3 === 0 ? 0x6d6a5b : steel, i * 0.103, 0.663, (a + z) / 2, 0.098, 0.039, z - a, 0.15)
    f.box(0xa39473, i * 0.103 - 0.044, 0.686, (a + z) / 2, 0.009, 0.009, z - a, 0.22)
  }
  for (const s of [-1, 1]) {
    f.grid(
      steel,
      hi ? 17 : 6,
      3,
      (u, v) => {
        const t = mix(a, z, u),
          y = mix(0.629, 0.993, v)
        return [s * (p.half(t, y) - 0.114), y, t]
      },
      0.19
    )
    f.grid(
      color,
      hi ? 16 : 6,
      1,
      (u, v) => {
        const t = mix(a, z, u),
          outer = p.half(t, p.belt(t))
        return [s * mix(outer - 0.113, outer, v), 0.991, t]
      },
      0.22
    )
    f.box(color, s * (w - 0.08), 1.004, (z + a) / 2, 0.099, 0.034, z - a, 0.28)
    f.box(rub, s * (w - 0.083), 1.026, (z + a) / 2, 0.081, 0.013, z - a, 0.085)
    f.box(0x6d6857, s * (w - 0.184), 0.713, p.hub.rear, 0.244, 0.092, 0.725, 0.19)
    for (let i = 0; i < 4; i++) {
      const t = mix(a + 0.096, z - 0.091, i / 3)
      f.box(iron, s * (p.half(t, 0.904) - 0.129), 0.832, t, 0.041, 0.291, 0.041, 0.35)
      f.rod(iron, p.side(s, t, 0.931, -0.01), p.side(s, t, 0.931, 0.035), 0.012, 5, 0.31)
      f.rod(chrome, p.side(s, t, 0.931, 0.035), p.side(s, t + 0.069, 0.931, 0.035), 0.012, 6, 0.45)
      f.rod(iron, p.side(s, t + 0.069, 0.931, 0.034), p.side(s, t + 0.069, 0.931, -0.013), 0.012, 5, 0.31)
    }
    const frame = s * (w - 0.138)
    f.rod(rub, [frame, 0.659, a + 0.081], [frame, 1.539, a + 0.039], 0.036, hi ? 9 : 5, 0.093)
    f.rod(steel, [frame, 0.657, a + 0.639], [frame, 1.117, a + 0.065], 0.029, hi ? 9 : 5, 0.22)
    f.box(steel, frame, 0.681, a + 0.083, 0.131, 0.054, 0.148, 0.23)
    f.grid(
      0x464740,
      hi ? 17 : 5,
      1,
      (u, v) => p.side(s, mix(a + 0.013, z - 0.063, u), 0.879 + 0.024 * v, 0.005),
      0.09
    )
    marks.print(
      'ATELIERE  •  SECTOR 6',
      (u, v) => p.side(s, mix(0.224, 0.99, s < 0 ? u : 1 - u), 0.71 + 0.12 * v, 0.013),
      hi ? 8 : 4,
      2
    )
  }
  for (let j = 0; j < 4; j++) {
    const y = 1.054 + j * 0.162
    f.rod(rub, [-w + 0.138, y, a + 0.045], [w - 0.138, y, a + 0.045], j === 3 ? 0.036 : 0.015, hi ? 8 : 5, 0.18)
  }
  for (const x of [-0.559, 0.559]) f.rod(rub, [x, 0.966, a + 0.051], [x, 1.541, a + 0.051], 0.017, 6, 0.23)
  f.box(color, 0, 0.813, z - 0.063, 2 * w - 0.346, 0.341, 0.096, 0.23)
  f.box(rub, 0, 1.014, z - 0.039, 2 * w - 0.164, 0.031, 0.066, 0.15)
  // Loops of dusty work rope on the steel deck.
  if (hi) {
    for (let i = 0; i < 5; i++) {
      tube(
        f,
        i === 0 ? 0x6f5842 : 0x9f8259,
        sample(29, (u) => {
          const angle = u * 2 * Math.PI
          return [
            -0.285 + 0.193 * Math.cos(angle) + 0.013 * i,
            0.694 + 0.017 * i + 0.014 * Math.sin(angle * 3 + i),
            1.686 + 0.246 * Math.sin(angle),
          ]
        }),
        0.0094,
        0.081,
        5
      )
    }
    tube(
      f,
      0xb79b6a,
      [
        [-0.073, 0.717, 1.684],
        [0.029, 0.694, 1.736],
        [0.246, 0.689, 1.635],
        [0.447, 0.688, 1.724],
      ],
      0.009,
      0.12
    )
  }
}

function greenhouse(p: Profile, f: Coach, panes: Coach, marks: Markings) {
  const {
    style,
    back,
    header,
    roofHalf,
    frontGlass,
    glass: rear,
    color,
    eave,
    modern,
    pickup,
    end,
    belt,
    half,
  } = p
  const hi = f.detailed
  const roofPaint = style === Aro10 ? hardtop : style === Trabant ? ivoryRoof : style === Sport ? 0xfff6df : color
  const roof: Surface = (u, v) => {
    const x = u * 2 - 1,
      z = v * 2 - 1
    const radius = 1 - x ** 4
    if (style === Trabant) {
      const curve = Math.sqrt(Math.max(0, 1 - x ** 4))
      return [
        x * roofHalf,
        eave + 0.015 + (0.051 + 0.027 * (1 - z * z)) * curve,
        mix(header, back, v) + 0.031 * z * curve,
      ]
    }
    if (style === Lastun)
      return [
        x * roofHalf,
        eave + 0.013 + 0.031 * radius + 0.009 * (1 - z * z),
        mix(header, back, v) + 0.018 * z * radius,
      ]
    return [
      x * roofHalf,
      eave + 0.019 + 0.041 * radius + 0.009 * (1 - z ** 4) + 0.007 * (1 - z * z) * radius,
      mix(header, back, v) + 0.031 * z * (1 - x * x),
    ]
  }
  f.grid(roofPaint, hi ? 17 : 7, hi ? 13 : 5, roof, 0.33)
  for (const s of [-1, 1]) {
    const x = s * roofHalf
    const gutter = (u: number): P => [x, eave + 0.011, mix(header, back, u)]
    tube(f, roofPaint, sample(hi ? 15 : 7, gutter), 0.023, 0.25, hi ? 8 : 5)
    tube(
      f,
      style === Break || style === Trabant || style === Volga ? chrome : black,
      sample(hi ? 15 : 7, (u) => [x + s * 0.019, eave + 0.009, mix(header, back, u)]),
      0.006,
      0.36,
      5
    )
    f.grid(
      roofPaint,
      hi ? 15 : 7,
      1,
      (u, v) => [x - s * 0.006 * v, eave - 0.013 + 0.044 * v, mix(header, back, u)],
      0.227
    )
  }
  if (style === Break) {
    for (const s of [-1, 1]) {
      const x = s * 0.48
      tube(
        f,
        black,
        [
          [x, eave + 0.036, header + 0.148],
          [x, eave + 0.109, header + 0.261],
          [x, eave + 0.109, back - 0.168],
          [x, eave + 0.036, back - 0.066],
        ],
        0.021,
        0.18
      )
      f.rod(iron, [x, eave + 0.116, header + 0.252], [x, eave + 0.116, back - 0.153], 0.009, 6, 0.389)
    }
    for (const z of [-0.105, 1.2]) f.rod(iron, [-0.5, eave + 0.119, z], [0.5, eave + 0.119, z], 0.016, 6, 0.31)
  } else if (p.taxi) {
    const y = eave + 0.08,
      z = 0.05
    f.box(black, 0, y, z, 0.484, 0.039, 0.187, 0.066)
    f.loft(
      0xffc42c,
      0,
      [
        [y + 0.01, 0.23, 0.09, z],
        [y + 0.133, 0.19, 0.075, z],
        [y + 0.148, 0.171, 0.067, z],
      ],
      10,
      0.256,
      1.52
    )
    for (const s of [-1, 1])
      marks.print('TAXI', (u, v) => [s * (u - 0.5) * 0.352, y + 0.017 + 0.109 * v, z + s * (0.097 - 0.015 * v)])
  }
  if (style === Nova || p.club || (p.small && style !== Maluch) || style === Liberta) {
    const [x, y, z] = roof(0.5, 0.137)
    f.ball(black, x, y, z, 0.027, 0.02, 0.026, 7)
    f.rod(iron, [x, y, z], [x + 0.013, y + 0.297, z + 0.377], 0.0042, 6, 0.35, 0.002)
  }

  for (const s of [-1, 1]) {
    const nose = s === -1,
      a = nose ? frontGlass : rear,
      b = nose ? header : back
    const section: Surface = (u, v) => {
      const x = 2 * u - 1,
        bulge = 1 - x * x
      const [width, y, z] = edge(p, 1, a, b, v)
      return [x * width, y + bulge * mix(0.019, 0.046, v), z + s * bulge * (0.029 + 0.019 * Math.sin(v * Math.PI))]
    }
    panes.grid(glass, hi ? 13 : 6, hi ? 7 : 4, section, windowFinish)
    if (nose && (style === Sport || style === Vfts)) {
      const ribbon: Surface = (u, v) => {
        const [x, y, z] = section(0.028 + 0.944 * u, 0.852 + 0.132 * v)
        return [x, y + 0.003, z - 0.007]
      }
      f.grid(style === Sport ? 0xa41f21 : 0x153994, hi ? 19 : 8, 2, ribbon, 0.109)
      marks.print(
        style === Sport ? 'U.A.P.  •  PITEȘTI' : 'RALIUL PRIETENIEI',
        (u, v) => {
          const [x, y, z] = ribbon(0.829 - 0.658 * u, 0.022 + 0.942 * v)
          return [x, y + 0.006, z - 0.004]
        },
        hi ? 15 : 7,
        2
      )
    }
    // Close the rolled seam at the top and the rubber gland at the bottom.
    f.grid(
      roofPaint,
      hi ? 17 : 7,
      1,
      (u, v) => {
        const [x, y, z] = section(u, 1)
        const [rx, ry, rz] = roof(u, nose ? 0 : 1)
        return [mix(x, rx, v), mix(y, ry, v), mix(z, rz, v)]
      },
      0.24
    )
    f.grid(
      black,
      hi ? 15 : 7,
      1,
      (u, v) => {
        const [x, y, z] = section(u, 0)
        return [mix(x, half(a, belt(a)) * (u * 2 - 1), v), mix(y, belt(a), v), mix(z, a, v)]
      },
      0.07
    )
    for (const side of [0, 1]) {
      tube(
        f,
        black,
        sample(hi ? 13 : 6, (u) => section(u, side)),
        0.021,
        0.077
      )
      tube(
        f,
        color,
        sample(hi ? 14 : 7, (u) => {
          const [x, y, z] = section(u, side)
          return [x, y + (side === 1 ? 0.01 : -0.016), z + s * (side === 1 ? -0.012 : 0.006)]
        }),
        0.018,
        0.233
      )
      tube(
        f,
        black,
        sample(hi ? 7 : 3, (v) => section(side, v)),
        0.018,
        0.11,
        5
      )
    }
    if (hi && !nose && !pickup)
      for (let k = 1; k <= 7; k++)
        tube(
          f,
          0x714b31,
          sample(9, (u) => {
            const [x, y, z] = section(0.035 + u * 0.93, k * 0.117)
            return [x, y + 0.001, z + 0.003]
          }),
          0.0016,
          0.076,
          4
        )
    if (nose) exteriorBlades(f, style, section, passengerPattern(p, p.club || style === Lastun))
    else if (!pickup && !p.taxi && style < Lastun) {
      const wiper = (u: number, v: number): P => {
        const [x, y, z] = section(u, v)
        return [x, y + 0.008, z + s * 0.012]
      }
      f.rod(iron, wiper(0.51, 0.005), wiper(0.523, 0.123), 0.011, hi ? 6 : 4, 0.22)
      tube(
        f,
        black,
        sample(hi ? 7 : 3, (u) => wiper(0.312 + 0.392 * u, 0.073 + 0.088 * u)),
        0.008,
        0.076,
        5
      )
      if (hi) f.rod(black, wiper(0.51, 0.006), wiper(0.51, 0.047), 0.021, 7, 0.16)
    }
    if (!nose && pickup) continue
    const lid: Surface = (u, v) => {
      const x = 2 * u - 1,
        z = mix(a, s * end, v),
        base = belt(z)
      const raised = 0.024 + 0.015 * Math.sin(v * Math.PI)
      if (style === Turbo && nose) return [x * half(z, base), p.frontDeck(x, v), z]
      const crease = nose && modern ? 0.014 * Math.exp(-((Math.abs(x) - 0.707) ** 2) / 0.005) : 0
      return [x * half(z, base), base + (1 - x ** 4) * raised + crease, z]
    }
    f.grid(color, hi ? 20 : 9, hi ? 13 : 5, lid, 0.284)
    if (p.classic) classicDeck(p, f, lid, nose)
    else if (p.fit) sportsDeck(p, f, lid, nose)
    else if (style >= Lastun) hoodDetails(p, f, lid, nose)
    for (const line of [0.063, 0.937])
      tube(
        f,
        0x33231f,
        sample(hi ? 13 : 5, (u) => lid(line, u)),
        0.004,
        0.095,
        4
      )
    if (nose && hi && !p.classic) {
      const first = p.club ? 0.588 : 0.229
      for (let i = 0; i < (p.club ? 20 : 14); i++) {
        const u = first + i * 0.011
        f.rod(iron, lid(u, 0.073), lid(u, 0.137), 0.0045, 5, 0.2)
      }
    }
    if (!nose && style === Nova) {
      // The distinctive pedestal-mounted R523 hatch spoiler.
      for (const x of [-0.547, 0.547])
        f.box(0x303436, x, belt(zAt(0.66)) + 0.065, zAt(0.66), 0.063, 0.138, 0.222, 0.12)
      f.grid(
        0x292d2e,
        hi ? 18 : 7,
        6,
        (u, v) => {
          const x = u * 2 - 1,
            a = 2 * Math.PI * v
          return [
            0.729 * x,
            belt(zAt(0.66)) + 0.134 + 0.027 * Math.sin(a) - 0.039 * x ** 6,
            zAt(0.66) + 0.102 * Math.cos(a) - 0.087 * x ** 8,
          ]
        },
        0.24
      )
    }
    function zAt(u: number) {
      return mix(a, s * end, u)
    }
  }
}

export function coachwork(p: Profile, detailed: boolean) {
  if (p.style === Estafette) return estafette(p, detailed)
  const f = new Coach(detailed),
    panes = new Coach(detailed),
    marks = new Markings()
  cabin(p, f)
  const doors = sides(p, f, panes, marks)
  greenhouse(p, f, panes, marks)
  if (p.pickup) pickupBed(p, f, marks)
  if (p.style === Logan) municipalCar(p, f, marks)
  if (p.style === Volga) stateCar(p, f)
  if (p.fit) sportsCab(p, f, marks)
  if (p.classic) classicDetails(p, f, marks)
  ends(p, f, marks)
  return { f, panes, marks, doors }
}
