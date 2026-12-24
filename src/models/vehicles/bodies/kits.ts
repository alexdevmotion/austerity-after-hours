import { Aro10, Dacia1310, DaciaRally, Estafette } from '../../../fleet.ts'
import { Cielo, Lastun, Logan, M3, R5, Sport, Trabant, Turbo, Vfts, Volga, W124 } from '../profiles.ts'
import type { P } from '../../forms.ts'
import { beachRack } from '../holiday.ts'
import { militiaBlue, policeKit } from '../cruiser.ts'
import { roofRack } from '../expedition.ts'
import { black, iron, smooth, type Coach } from '../fabrication.ts'
import { parts } from '../parts.ts'
import { familyRack } from '../prize.ts'
import { rallyEquipment } from '../rally.ts'
import { along, down, onEnd, onLid, onSide, type Range, type Stage } from './stage.ts'

export type Edition = 'patrol' | 'prize'
const flanks = [
  [-1, 'left', parts.doorLeft, parts.doorRearLeft],
  [1, 'right', parts.doorRight, parts.doorRearRight],
] as const
const ivory = 0xefe4c8,
  white = 0xfff6df,
  tricolour = [0x213f85, 0xf5c547, 0xbf4737],
  works = { blue: 0x153994, red: 0xe82024, light: 0x248ad3, silver: 0x596273 }

const mid = ([a, b]: Range) => (a + b) / 2,
  long = ([a, b]: Range) => b - a
/** Front door, and the rear door or the quarter behind it. */
function doors(k: Stage, front: number, back: number) {
  const { card } = k
  const a: Range = k.panel(front)?.z ?? [card.sockets.hinge_l?.[2] ?? -0.8, 0.1]
  const b: Range = k.panel(back)?.z ?? [a[1], Math.min(a[1] + 0.8, card.hub.rear[2] - 0.2)]
  return { a, b }
}
/** Height of the sill and of the shoulder under the windows. */
const waist = (k: Stage) => {
  const y = k.panel(parts.doorLeft)?.y
  const top = (k.card.screen?.foot[0] ?? 0.95) - 0.07
  return { sill: Math.min(y?.[0] ?? 0.32, top - 0.4), top }
}
/** Roof loads were drawn for a roof and a boot of other heights. */
function onRoof(k: Stage, drawn: number, z = 0.13) {
  const roof = k.height(0.02, z)
  const dy = (Number.isFinite(roof) ? roof : k.card.size[1]) - drawn
  return (x: number, y: number, z: number): P => [x, y + dy, z]
}
/** An aerial on the left or right rear wing. */
function aerial(k: Stage, x: number, tip: P) {
  const z = (k.card.back?.foot[1] ?? 1.4) + 0.14,
    y = k.height(x, z)
  if (!Number.isFinite(y)) return
  k.fit((f) => {
    f.rod(black, [x, y - 0.01, z], [x, y + 0.055, z], 0.02, 7, 0.19)
    f.rod(iron, [x, y + 0.054, z], [x + tip[0], y + tip[1], z + tip[2]], 0.004, 6, 0.26, 0.002)
  })
}

function rescue(k: Stage) {
  const { card } = k,
    { back } = card
  const violet = 0x5a3558
  const { a } = doors(k, parts.doorLeft, parts.doorRearLeft),
    rear = k.panel(parts.doorRearLeft)?.z[1] ?? 1.05
  // The right front wing and the left rear quarter came off a violet car.
  k.paint((x, y, z, part) =>
    part !== parts.body
      ? -1
      : Math.min(0.9 - y, Math.max(Math.min(x - 0.6, a[0] - z), Math.min(-0.6 - x, z - rear)))
  )
  for (const lid of [parts.bonnet, parts.boot]) {
    const e = k.panel(lid)
    if (!e) continue
    k.coat('top', violet, down([-0.46, -0.29], e.z))
    k.coat('top', ivory, down([-0.262, -0.23], e.z))
  }
  for (const [s, side] of flanks) {
    k.coat(side, violet, { map: (_x, y, z) => [(z - a[0]) / (0.2 + (y - 0.37) * 0.45), (y - 0.37) / 0.4] })
    k.sign(side, 'LIBER', onSide(s, a[0] + 0.56, 0.62, 0.368, 0.116))
    tricolour.forEach((c, i) =>
      k.coat(side, c, along([a[0] + 0.47 + i * 0.059, a[0] + 0.529 + i * 0.059], 0.489, 0.52))
    )
  }
  if (back)
    k.sign(
      'rear',
      'FĂRĂ FRICĂ',
      onEnd(true, -back.low + 0.27, back.foot[0] + (back.head[0] - back.foot[0]) * 0.24, 0.34, 0.066),
      'glass'
    )
  k.fit(roofRack, onRoof(k, 1.448))
  aerial(k, 0.6, [0.054, 1.03, 0.276])
}

function militia(k: Stage) {
  const { hub } = k.card
  k.paint((_x, y, z) => 0.661 - 0.072 * Math.max(0, Math.abs(z) - 1.47) - y)
  for (const [s, side, front, rear] of flanks) {
    const { a, b } = doors(k, front, rear)
    k.sign(side, 'MILIȚIA', onSide(s, mid(a) + 0.02, 0.742, 0.54, 0.124))
    k.sign(side, 'BUCUREȘTI  •  06', onSide(s, mid(b) - 0.06, 0.523, 0.509, 0.073))
    const z = Math.min(hub.front[2] + 0.42, a[0] - 0.09)
    for (const [i, [color, r]] of [
      [0xd5a64f, 0.051],
      [militiaBlue, 0.044],
      [0xa93d2d, 0.029],
    ].entries())
      k.coat(side, color, { ...onSide(s, z, 0.765, r * 2, r * 2), round: true, lift: 0.003 + i * 0.0015 })
  }
  const boot = k.panel(parts.boot)
  if (boot) k.sign('top', 'MILIȚIA', onLid(true, 0.38, boot.z[1] - 0.13, 0.344, 0.1))
  const lifted = onRoof(k, 1.448, -0.094)
  // The fittings behind the cab stand on the boot lid instead.
  k.fit(
    (f) => policeKit(f, { flat() {} } as never),
    (x, y, z) =>
      z > 1.3 ? [x, y + 0.03, z + Math.max(0, (k.card.back?.foot[1] ?? 1.3) + 0.13 - 1.394)] : lifted(x, y, z)
  )
}

/** The dealer's stripes: sill to shoulder, narrowest over the doors. */
function rally(k: Stage) {
  const { ends, screen, back } = k.card
  const bands = [
    [0x164797, 0, 0.585],
    [0xffb723, 0.585, 0.716],
    [0xe63220, 0.716, 1],
  ]
  const edge = (z: number): Range => {
    const rise = smooth((z - 0.081) / 1.099),
      front = smooth((-z - 0.51) / 0.627)
    return [
      0.392 + 0.309 * Math.max(rise, front) - 0.038 * smooth((z - 1.5) / 0.55),
      0.632 +
        0.182 * rise +
        0.099 * front +
        0.054 * front * smooth((z + 2.013) / 0.48) -
        0.052 * smooth((z - 1.65) / 0.41),
    ]
  }
  for (const [s, side, front, rear] of flanks) {
    const { a, b } = doors(k, front, rear)
    for (const [color, lo, hi] of bands)
      k.coat(side, color, {
        grain: k.fine ? 0.14 : 0.3,
        map: (_x, y, z) => {
          const [from, to] = edge(z)
          return [(z - ends[0]) / (ends[1] - ends[0]), ((y - from) / (to - from) - lo) / (hi - lo)]
        },
      })
    k.sign(side, '23', { ...onSide(s, mid(a), 0.595, 0.43, 0.436), round: true })
    k.sign(side, 'A.C.R.', onSide(s, b[0] + 0.24, 0.746, 0.37, 0.098))
    k.sign(side, 'ARGEȘ', onSide(s, b[0] + 0.5, 0.431, 0.235, 0.061))
  }
  const all: Range = [ends[0], ends[1]]
  for (const [color, lo, hi] of bands) k.coat('top', color, down([0.154 + 0.32 * lo, 0.154 + 0.32 * hi], all))
  k.coat('top', 0x164797, down([0.108, 0.131], all))
  if (screen && back)
    k.sign('top', '23', { ...onLid(true, -0.211, (screen.head[1] + back.head[1]) / 2, 0.55, 0.49), round: true })
  const bonnet = k.panel(parts.bonnet)?.z,
    boot = k.panel(parts.boot)?.z
  if (bonnet) k.sign('top', 'RALIUL FĂGĂRAȘULUI', onLid(false, -0.251, mid(bonnet), 0.516, 0.17))
  if (boot) k.sign('top', 'ECHIPAJ  •  23', onLid(true, -0.224, mid(boot), 0.455, 0.09))
  banner(k, 'D A C I A    •    A.C.R.', 0x164797)
  // Lamps stand on the bumper. The sump guard climbs to the front apron, and
  // the hooks, the fog lamp and the pipe hang from the bumpers.
  const nose = ends[0] + 2.12,
    tail = ends[1] - 2.19
  k.fit(rallyEquipment, (x, y, z) => {
    if (z < -1.3 && y < 0.4) return [x, y - (0.11 * (z + 1.3)) / 0.86, nose + 0.07 - 1.3 + (z + 1.3) * 0.86]
    if (z < -1.6) return [x, y, z + nose]
    if (z > 1.6) return y < 0.45 ? [x, y + 0.09, z + tail - 0.04] : [x, y, z + tail + 0.052]
    return [x, y, z]
  })
}

/** A sun strip across the head of the windscreen. */
function banner(k: Stage, label: string, color: number) {
  const { screen } = k.card
  if (!screen) return
  const h = screen.head[0] - screen.foot[0],
    y0 = screen.head[0] - 0.16 * h
  k.coat('front', color, { map: (_x, y) => [0.5, (y - y0) / 0.2], lift: 0.006 }, 'glass')
  k.sign(
    'front',
    label,
    { ...onEnd(false, 0, y0 + 0.075 * h, screen.high * 1.5, 0.115 * h), lift: 0.009 },
    'glass'
  )
}

const stripes = (k: Stage, color: number, y0: number, h: number) => {
  for (const [, side] of flanks) k.coat(side, color, along([k.card.ends[0], k.card.ends[1]], y0, y0 + h))
}
const slashes = (k: Stage, colors: number[], start: number, w: number, y0: number, y1: number, lean: number) => {
  for (const [, side] of flanks)
    colors.forEach((c, i) =>
      k.coat(side, c, { ...along([start + i * w, start + (i + 1) * w], y0, y1, -lean), lift: 0.004 })
    )
}
const lengthwise = (k: Stage, color: number, x: number, w: number, skew = 0, panels: number[] = [1, 2]) => {
  for (const part of panels) {
    const e = k.panel(part)
    if (e) k.coat('top', color, down([x, x + w], e.z, skew))
  }
}

const liveries: Record<number, (k: Stage) => void> = {
  0: rescue,
  [DaciaRally]: rally,
  [Dacia1310]: (k) => k.fit(beachRack, onRoof(k, 1.448)),
  [Cielo](k) {
    // It works as a taxi.
    const { top, sill } = waist(k)
    const y0 = sill + (top - sill) * 0.46
    const dark = 0x17181a,
      n = 26,
      a = k.panel(parts.doorLeft)?.z[0] ?? -0.8,
      b = k.panel(parts.doorRearLeft)?.z[1] ?? 1
    for (const [s, side, front] of flanks) {
      for (let i = 0; i < n; i++) {
        const w = (b - a) / n
        k.coat(side, dark, along([a + i * w, a + (i + 1) * w], y0 + (i % 2) * 0.035, y0 + 0.035 + (i % 2) * 0.035))
      }
      const door = k.panel(front)
      if (door) k.sign(side, 'BUCUREȘTI  •  9677', onSide(s, mid(door.z), y0 - 0.05, long(door.z) - 0.42, 0.056))
    }
    k.fit(
      (f, marks) => {
        const y = 0.012,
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
          marks.print('TAXI', (u, v) => [
            s * (u - 0.5) * 0.352,
            y + 0.017 + 0.109 * v,
            z + s * (0.097 - 0.015 * v),
          ])
      },
      onRoof(k, 0, 0.05)
    )
  },
  [Lastun](k) {
    // The left door was found on another car.
    const door = k.panel(parts.doorLeft)
    k.paint((_x, _y, _z, part) => (part === parts.doorLeft ? 1 : -1))
    if (door)
      for (let i = 0; i < 6; i++) {
        const z = door.z[0] + 0.05 + (i * (long(door.z) - 0.1)) / 6
        k.coat('left', i % 3 ? 0x9a957f : 0x8c4c34, along([z, z + 0.09], door.y[0] + 0.02, door.y[0] + 0.034))
      }
    k.sign('rear', 'ÎMPINGE, TOVARĂȘE!', onEnd(true, 0, 0.72, 0.46, 0.096))
  },
  [Trabant](k) {
    const { top, sill } = waist(k)
    const roof = k.card.screen?.head[0] ?? 1.3
    k.paint((_x, y, _z, part) => (part === parts.body ? y - roof + 0.005 : -1))
    stripes(k, 0x598a81, sill + (top - sill) * 0.62, 0.035)
    k.sign('rear', 'ATENȚIE!  CARTON UD', onEnd(true, 0.02, 0.6, 0.44, 0.066))
    k.sign('rear', 'DDR', onEnd(true, 0.42, 0.7, 0.15, 0.074))
  },
  [Logan](k) {
    const { top, sill } = waist(k),
      y = sill + 0.07
    stripes(k, 0x184488, y, 0.148)
    stripes(k, 0x3474ac, y + 0.154, 0.019)
    for (const [s, side, front, rear] of flanks) {
      const { a, b } = doors(k, front, rear)
      k.coat(side, 0xf0c040, { ...along([k.card.ends[0], k.card.ends[1]], y + 0.012, y + 0.027), lift: 0.005 })
      k.sign(side, 'PRIMĂRIA|SECTORULUI 6', onSide(s, mid(a), y + 0.29, Math.min(0.6, long(a) - 0.3), 0.18))
      k.sign(side, 'GHIȘEUL MOBIL', { ...onSide(s, mid(a), y + 0.086, long(a) - 0.24, 0.1), lift: 0.008 })
      k.sign(side, 'DOSARE CU ȘINĂ', { ...onSide(s, mid(b), y + 0.086, long(b) - 0.26, 0.09), lift: 0.008 })
      tricolour.forEach((c, i) =>
        k.coat(side, c, along([mid(b) - 0.13 + i * 0.087, mid(b) - 0.043 + i * 0.087], top - 0.17, top - 0.05))
      )
    }
    const bonnet = k.panel(parts.bonnet)?.z
    if (bonnet) for (const x of [-0.38, 0.27]) k.coat('top', 0x184488, down([x, x + 0.11], bonnet))
    k.sign('rear', 'REVENIȚI IERI', onEnd(true, 0, 0.86, 0.52, 0.11))
    k.sign('top', '06', onLid(true, 0.34, 0.18, 0.392, 0.38))
  },
  [Volga](k) {
    for (const [s, side, front] of flanks) {
      const door = k.panel(front)
      if (!door) continue
      const at = (r: number) => ({ ...onSide(s, door.z[1] - 0.234, 0.67, r * 2, r * 2), round: true })
      k.coat(side, 0xd4ac57, at(0.049))
      k.coat(side, 0x641d23, { ...at(0.042), lift: 0.005 })
      k.coat(side, 0xd4ac57, { ...at(0.017), lift: 0.007 })
    }
    k.sign('rear', 'MAI EGAL', onEnd(true, 0.42, 0.79, 0.244, 0.065))
  },
  // The forest district's ARO 244.
  15(k) {
    for (const [s, side, front, rear] of flanks) {
      const { a, b } = doors(k, front, rear)
      k.sign(side, 'door', onSide(s, mid(a), 0.87, Math.min(0.62, long(a) - 0.1), 0.27))
      k.sign(side, 'serial', onSide(s, mid(b), 0.93, Math.min(0.457, long(b) - 0.12), 0.093))
    }
    k.sign('rear', 'corner', onEnd(true, -0.5, 1.05, 0.122, 0.122))
    const { back } = k.card
    // The middle pane of three.
    if (back) k.sign('rear', 'notice', onEnd(true, 0, back.head[0] - 0.09, back.high * 1.02, 0.075), 'glass')
  },
  [Sport](k) {
    const { sill } = waist(k)
    stripes(k, white, sill - 0.02, 0.092)
    stripes(k, white, sill + 0.084, 0.015)
    lengthwise(k, white, -0.29, 0.165)
    lengthwise(k, white, 0.125, 0.165)
    for (const [s, side, front] of flanks) {
      const door = k.panel(front)
      if (!door) continue
      const z = mid(door.z)
      for (const [color, r, lift] of [
        [0x982025, 0.246, 0.004],
        [white, 0.232, 0.006],
      ])
        k.coat(side, color, { ...onSide(s, z, 0.61, r * 2, r * 2), round: true, lift })
      k.sign(side, '89', { ...onSide(s, z, 0.63, 0.3, 0.24), lift: 0.009 })
      k.sign(side, 'U.A.P.  •  PITEȘTI', { ...onSide(s, z, 0.47, 0.262, 0.044), lift: 0.009 })
      ;[works.blue, 0xf5c62a, works.red].forEach((c, i) =>
        k.coat(side, c, along([door.z[0] + 0.05 + i * 0.042, door.z[0] + 0.092 + i * 0.042], 0.72, 0.8))
      )
    }
    k.sign('rear', 'CINCINAL ÎN 4 TREPTE', onEnd(true, -0.33, 0.84, 0.35, 0.043))
    banner(k, 'U.A.P.  •  PITEȘTI', 0xa41f21)
  },
  [Vfts](k) {
    const { sill } = waist(k)
    stripes(k, works.blue, sill + 0.02, 0.114)
    stripes(k, white, sill + 0.134, 0.021)
    lengthwise(k, works.blue, -0.27, 0.21, 0.2)
    lengthwise(k, works.red, -0.05, 0.107, 0.2)
    lengthwise(k, white, 0.066, 0.029, 0.2)
    for (const [s, side, front, rear] of flanks) {
      const { a, b } = doors(k, front, rear)
      k.sign(side, '05', { ...onSide(s, mid(a), 0.55, 0.419, 0.292), lift: 0.007 })
      k.sign(side, 'RALIUL PRIETENIEI', { ...onSide(s, mid(a), 0.74, 0.516, 0.078), lift: 0.007 })
      k.sign(side, 'VFTS', { ...onSide(s, mid(b), 0.77, 0.263, 0.086), lift: 0.007 })
      ;[white, works.red, works.blue].forEach((c, i) =>
        k.coat(side, c, {
          ...along([b[0] + 0.02 + i * 0.12, b[0] + 0.14 + i * 0.12], 0.42, 0.72, -0.7),
          lift: 0.004,
        })
      )
    }
    k.sign('rear', 'CAER  /  05', onEnd(true, -0.4, 0.84, 0.18, 0.043))
    banner(k, 'RALIUL PRIETENIEI', 0x153994)
  },
  [R5](k) {
    const { sill } = waist(k)
    stripes(k, black, sill, 0.102)
    stripes(k, works.red, sill + 0.106, 0.034)
    for (const [s, side, front] of flanks) {
      const door = k.panel(front)
      if (!door) continue
      k.sign(side, 'turbo', onSide(s, mid(door.z), 0.56, Math.min(0.82, long(door.z) - 0.12), 0.186))
      k.sign(side, 'RENAULT   5', onSide(s, mid(door.z) + 0.1, 0.71, 0.426, 0.061))
    }
    k.sign('rear', 'PLAN DEPĂȘIT', onEnd(true, 0.3, 0.76, 0.265, 0.042))
  },
  [W124](k) {
    const { sill } = waist(k)
    const e = k.panel(parts.doorLeft)
    k.paint((_x, y, _z, part) =>
      part === parts.bonnet || part === parts.boot ? -1 : (e ? sill + 0.26 : 0.55) - y
    )
    k.sign('rear', 'ACCES SPECIAL', onEnd(true, -0.42, 0.88, 0.26, 0.067))
  },
  [M3](k) {
    const a = k.panel(parts.doorLeft)?.z ?? ([-0.7, 0.4] as const)
    slashes(k, [works.light, works.blue, works.red], a[0] + 0.06, 0.12, 0.3, 0.79, 0.82)
    for (const [i, c] of [works.red, works.blue, works.light].entries())
      lengthwise(k, c, -0.52 + i * 0.075, 0.075, 0.42, [1])
    for (const [s, side] of flanks) {
      k.sign(side, 'M3', { ...onSide(s, a[1] - 0.17, 0.4, 0.17, 0.085), lift: 0.007 })
      k.sign(side, 'TRANZIȚIA  S.R.L.', { ...onSide(s, mid(a) + 0.16, 0.66, 0.5, 0.072), lift: 0.007 })
    }
  },
  [Turbo](k) {
    const { sill } = waist(k)
    stripes(k, black, sill, 0.05)
    for (const [s, side, front] of flanks) {
      const door = k.panel(front)
      if (door) k.sign(side, 'TURBO   3.3', onSide(s, mid(door.z), sill + 0.09, 0.442, 0.05))
    }
    k.sign('rear', 'CAP  •  COTROCENI', onEnd(true, 0.36, 0.72, 0.26, 0.055))
  },
  [Estafette](k) {
    const { size, ends } = k.card
    for (const [s, side, front] of flanks) {
      const door = k.panel(front)
      if (door) k.sign(side, 'P.T.T.R.', onSide(s, mid(door.z), 1.04, 0.414, 0.095))
      const z = ends[1] - 1.42
      k.sign(side, 'POȘTA   ROMÂNĂ', onSide(s, z, size[1] * 0.77, 1.631, 0.286))
      k.sign(side, 'CARTARE   •   06', onSide(s, z + 0.42, size[1] * 0.5, 0.633, 0.102))
    }
    k.sign('rear', 'POȘTA   ROMÂNĂ', onEnd(true, 0, 0.98, 0.72, 0.104))
  },
  [Aro10](k) {
    const roof = k.card.screen?.head[0] ?? 1.5
    k.paint((_x, y, _z, part) => (part === parts.body ? y - roof + 0.01 : -1))
  },
  // The site's tipper and the bread lorry.
  9(k) {
    lorry(k, 'ȘANTIER  •  06', '26.280')
    const gate = k.panel(parts.boot)
    if (gate) {
      const z = gate.z[1] + 0.02
      k.fit((f) => f.box(black, 0, gate.y[0] + 0.3, z - 0.012, 1.28, 0.19, 0.024, 0.008))
      if (k.detail !== 'far')
        k.prints.hull.print('PĂSTRAȚI  DISTANȚA', (u, v) => [
          (u - 0.5) * 1.192,
          gate.y[0] + 0.2325 + 0.135 * v,
          z + 0.004,
        ])
    }
    // Between the ribs of the tipper.
    for (const [s, side] of flanks)
      for (let i = 0; i < 3; i++)
        k.sign(side, 'rust', onSide(s, 0.465 + i * 1.34, 1.72 + 0.1 * (i % 2), 0.46, 0.42))
  },
  10(k) {
    lorry(k, 'I.C.R.A.', '8.135 F')
    const { size, ends } = k.card
    for (const [s, side] of flanks)
      k.sign(side, 'PÂINE', { ...onSide(s, ends[1] - 1.9, size[1] * 0.72, 2, 0.62), lift: 0.02 }, 'canvas')
    k.sign('rear', 'I.C.R.A.', onEnd(true, 0, 1.45, 0.632, 0.164))
  },
}
function lorry(k: Stage, owner: string, model: string) {
  for (const [s, side, front] of flanks) {
    const door = k.panel(front)
    if (!door) continue
    k.sign(side, owner, onSide(s, mid(door.z), door.y[0] + 0.42, Math.min(0.564, long(door.z) - 0.2), 0.138))
    k.sign(side, model, onSide(s, door.z[1] - 0.22, door.y[0] + 0.26, 0.218, 0.059))
  }
}

/** Everything a style wears over its paint: livery, stickers and roof load. */
export function dressUp(k: Stage, style: number, edition?: Edition) {
  if (edition === 'patrol') militia(k)
  else if (edition === 'prize') k.fit((f: Coach) => familyRack(f), onRoof(k, 1.448))
  else liveries[style]?.(k)
}
