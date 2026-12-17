import { exteriorBlades, passengerPattern } from './blades.ts'
import { wingMirror } from './mirrors.ts'
import type { Profile } from './profiles.ts'
import type { P } from '../forms.ts'
import {
  Coach,
  amber,
  black,
  chrome,
  glass,
  headlight,
  iron,
  ivory,
  mix,
  paint,
  rubber,
  smooth,
  taillight,
  tau,
  trim,
  tube,
  violet,
  windowFinish,
  yellow,
  type Surface,
} from './fabrication.ts'
import { roofRack } from './expedition.ts'
import { familyRack } from './prize.ts'
import { rallyStripe, rallyLid, rallyBanner, rallyEquipment } from './rally.ts'
import { beachRack } from './holiday.ts'
import { policeKit, policePanel, stationWhite, militiaBlue } from './cruiser.ts'
import { commuter, interior, wheel } from './runningGear.ts'
import { Markings } from './markings.ts'
import { cruiserPlate, prizePlate } from '../../plates.ts'
import { Dacia1310, DaciaRally } from '../../fleet.ts'
import { tooling } from './period-fascias.ts'
import { txFace, txTail, txLouvres } from './dacia1310.ts'

const end = 2.063
const frontAxle = -1.273,
  rearAxle = 1.245
const belt = (z: number) =>
  0.856 + 0.019 * z - 0.087 * smooth((-z - 0.934) / 1.32) - 0.106 * smooth((z - 1.024) / 1.119)
const half = (z: number, y: number) => {
  const t = (y - 0.285) / (belt(z) - 0.285)
  return (
    0.821 -
    0.044 * (1 - smooth(t / 0.37)) -
    0.062 * smooth((t - 0.59) / 0.434) -
    0.079 * smooth((Math.abs(z) - 1.81) / 0.26) +
    0.005 * Math.sin(t * 5)
  )
}
const sample = (n: number, fn: (u: number) => P) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
const doorStart = -0.856,
  doorEnd = 0.092,
  rearEnd = 0.84

export type Edition = 'patrol' | 'prize'

/** A raised waist, dished boot lid and a curved rear quarter around the wheel arch. */
export function saloon(detailed: boolean, profile: Profile, edition?: Edition) {
  // The rescue 1300 and its civilian sibling use the same pressed body.
  const registration = profile.style
  const custom = registration === 0,
    patrol = edition === 'patrol',
    prize = edition === 'prize'
  const rally = registration === DaciaRally
  const tx = registration === Dacia1310 || rally
  const color = patrol ? stationWhite : prize ? 0xdf3020 : custom ? yellow : tx ? profile.color : 0x7bb5ab
  const height = 1.381,
    roofFront = -0.438,
    roofBack = 0.655
  const trimColor = chrome
  const f = new Coach(detailed),
    panes = new Coach(detailed),
    marks = new Markings()
  const bodySide = (s: number, z: number, y: number, offset = 0): P => [s * (half(z, y) + offset), y, z]
  const doors: Array<{ s: number; shell: Coach; glass: Coach; labels: Markings | null }> = []
  const sideShade = (_u: number, v: number) => 0.52 + 0.46 * smooth(v / 0.52) + 0.088 * smooth((v - 0.59) / 0.16)
  const outer = (
    f: Coach,
    c: number,
    n: number,
    rows: number,
    map: Surface,
    coat: number,
    shade: (u: number, v: number) => number
  ) => {
    if (patrol) policePanel(f, n, rows, map, shade)
    else f.grid(c, n, rows, map, coat, shade)
  }
  const glassShade = (_u: number, v: number) => 0.45 + 0.53 * Math.sin(Math.PI * v)
  f.box(0x171719, 0, 0.292, 0, 1.18, 0.117, 3.45)
  if (detailed) interior(f, height, roofFront, roofBack, { prize, tx: tx && !rally, rally })
  else commuter(f, registration - 1)
  for (const s of [-1, 1]) {
    const door = detailed ? new Coach() : f,
      wind = detailed ? new Coach() : panes,
      wrap = custom || ((patrol || rally) && detailed) ? new Markings() : null
    if (detailed) doors.push({ s, shell: door, glass: wind, labels: wrap })
    const frontPaint = custom && s > 0 ? violet : color
    const rearPaint = custom && s < 0 ? violet : color
    for (const axle of [frontAxle, tx ? profile.hub.rear : rearAxle]) {
      const front = axle < 0,
        coat = front ? frontPaint : rearPaint
      const start = front ? -end : rearEnd,
        stop = front ? doorStart : end
      const arches = detailed ? 22 : patrol || rally ? 14 : 8
      const sweep = (n: number, curve: (u: number) => [number, number]) => {
        outer(
          f,
          coat,
          n,
          detailed ? 10 : 4,
          (u, v) => {
            const [z, low] = curve(u),
              y = mix(low, belt(z), v)
            return bodySide(s, z, y)
          },
          paint,
          sideShade
        )
      }
      const a = axle - 0.363,
        b = axle + 0.363
      sweep(detailed ? 7 : rally ? 5 : 2, (u) => [mix(start, a, u), 0.295])
      sweep(arches, (u) => [axle - 0.363 * Math.cos(Math.PI * u), 0.295 + 0.373 * Math.sin(Math.PI * u)])
      sweep(detailed ? 7 : rally ? 5 : 2, (u) => [mix(b, stop, u), 0.295])
      if (rally) rallyStripe(f, marks, s, start, stop, bodySide)
      const arch = sample(arches, (u) =>
        bodySide(s, axle - 0.363 * Math.cos(Math.PI * u), 0.295 + 0.373 * Math.sin(Math.PI * u), 0.005)
      )
      tube(f, patrol ? militiaBlue : coat, arch, detailed ? 0.015 : 0.012, 0.22, detailed ? 7 : 4)
      f.grid(
        0x151514,
        arches,
        1,
        (u, v) => {
          const [x, y, z] = arch[Math.round(u * arches)]
          return [x - s * (0.009 + 0.21 * v), y - 0.01, z]
        },
        0
      )
      const flapZ = axle + 0.361
      if (detailed || rally) f.box(rally ? 0xc92215 : rubber, s * 0.719, 0.209, flapZ, 0.182, 0.238, 0.027)
      if (detailed) {
        f.box(0x49443a, s * 0.718, 0.291, flapZ + 0.017, 0.167, 0.029, 0.008, 0.12)
        for (const dx of [-0.055, 0.055])
          f.rod(
            chrome,
            [s * 0.72 + dx, 0.287, flapZ + 0.021],
            [s * 0.72 + dx, 0.287, flapZ + 0.028],
            0.006,
            5,
            trim
          )
      } else
        wheel(
          f,
          s,
          0.733,
          0.31,
          axle,
          0.309,
          false,
          true,
          rally ? 'acr' : tx ? '1310' : 'classic',
          patrol ? 20 : 12
        )
    }
    const sideWindow = (z0: number, z1: number, t0: number, t1: number, u: number, v: number): P => {
      const z = mix(z0, z1, u)
      return [
        s * mix(half(z, belt(z)) - 0.014, 0.588, v),
        mix(belt(z) + 0.014, height - 0.012, v),
        mix(z, mix(t0, t1, u), v),
      ]
    }
    for (const front of [true, false]) {
      const shell = front ? door : f,
        windowMesh = front ? wind : panes
      const z0 = front ? doorStart : doorEnd,
        z1 = front ? doorEnd : rearEnd,
        t0 = front ? roofFront : 0.119,
        t1 = front ? 0.119 : 0.601
      const doorPanel: Surface = (u, v) => {
        const z = mix(z0, z1, u),
          y = mix(0.313, belt(z), v)
        return bodySide(s, z, y)
      }
      outer(shell, color, detailed ? 12 : patrol ? 6 : 3, detailed ? 12 : 5, doorPanel, paint, sideShade)
      if (rally) rallyStripe(shell, front && wrap ? wrap : marks, s, z0, z1, bodySide)
      shell.grid(black, detailed ? 12 : 3, 1, (u, v) => [s * (0.68 + v * 0.097), 0.311, mix(z0, z1, u)])
      if (detailed) {
        for (const z of [z0, z1]) {
          shell.grid(
            0x57472b,
            1,
            7,
            (u, v) => {
              const y = mix(0.314, belt(z), v)
              return [s * mix(0.68, half(z, y), u), y, z]
            },
            0.12
          )
        }
        shell.grid(
          0x302a23,
          4,
          4,
          (u, v) => [
            s * (0.683 - 0.013 * Math.sin(v * Math.PI)),
            mix(0.314, belt(mix(z0, z1, u)), v),
            mix(z0, z1, u),
          ],
          0.08,
          sideShade
        )
        shell.box(0x47392d, s * 0.665, 0.555, (z0 + z1) * 0.5, 0.054, 0.21, (z1 - z0) * 0.854, 0.033)
        shell.box(black, s * 0.627, 0.656, (z0 + z1) * 0.5, 0.081, 0.059, 0.327, 0.07)
        shell.rod(chrome, [s * 0.656, 0.768, z1 - 0.284], [s * 0.657, 0.759, z1 - 0.157], 0.013, 7, trim)
        shell.rod(iron, [s * 0.644, 0.562, z0 + 0.196], [s * 0.632, 0.633, z0 + 0.269], 0.011, 6, trim)
        shell.ball(black, s * 0.618, 0.647, z0 + 0.272, 0.023, 0.021, 0.022)
        shell.grid(black, 8, 1, (u, v) => {
          const z = mix(z0, z1, u)
          return [s * mix(0.679, half(z, belt(z)), v), belt(z), z]
        })
      }
      const seam = (u: number) =>
        tube(
          shell,
          0x241e15,
          sample(detailed ? 9 : 4, (v) => {
            const [x, y, z] = doorPanel(u, v)
            return [x + s * 0.001, y, z]
          }),
          0.0045,
          0.04,
          4
        )
      seam(0)
      if (!front) seam(1)
      const pane: Surface = (u, v) => sideWindow(z0, z1, t0, t1, u, v)
      windowMesh.grid(glass, detailed ? 8 : 2, detailed ? 5 : 2, pane, windowFinish, glassShade)
      const frame = [pane(0, 0), pane(0, 1), pane(1, 1), pane(1, 0), pane(0, 0)]
      for (let i = 1; i < frame.length; i++)
        shell.rod(black, frame[i - 1], frame[i], i === 3 ? 0.022 : 0.014, detailed ? 7 : 4, 0.13)
      if (detailed) {
        for (let i = 1; i < frame.length; i++) {
          const [a, b] = [frame[i - 1], frame[i]]
          shell.rod(chrome, [a[0] + s * 0.012, a[1], a[2]], [b[0] + s * 0.012, b[1], b[2]], 0.005, 5, 0.59)
        }
        if (!front) shell.rod(black, pane(0.878, 0), pane(0.885, 1), 0.012, 5, 0.21)
      }
      shell.rod(color, pane(0, 1), pane(1, 1), 0.023, 7, 0.24)
      shell.rod(color, pane(1, 0), pane(1, 1), 0.025, 7, 0.26)
      const handle = z1 - 0.172,
        hy = belt(handle) - 0.061,
        hx = s * half(handle, hy)
      shell.box(0x26221b, hx, hy, handle, 0.016, 0.034, 0.186)
      shell.rod(
        trimColor,
        [hx + s * 0.018, hy + 0.004, handle - 0.081],
        [hx + s * 0.017, hy + 0.004, handle + 0.079],
        0.014,
        7,
        trim
      )
      if (detailed) {
        shell.ball(chrome, hx + s * 0.019, hy, handle + 0.088, 0.017, 0.022, 0.021, 7, trim)
        shell.rod(black, [hx + s * 0.029, hy, handle + 0.092], [hx + s * 0.038, hy, handle + 0.092], 0.007, 5, 0.2)
      }
      tube(
        shell,
        trimColor,
        sample(detailed ? 12 : 3, (u) => bodySide(s, mix(z0, z1, u), 0.355, 0.006)),
        0.013,
        0.48,
        5
      )
      tube(
        shell,
        black,
        sample(detailed ? 8 : 2, (u) => bodySide(s, mix(z0, z1, u), 0.343, 0.006)),
        0.012,
        0.03,
        4
      )
    }
    if (patrol) {
      const front = wrap ?? marks
      front.print(
        'MILIȚIA',
        (u, v) => bodySide(s, mix(-0.812, -0.272, s < 0 ? u : 1 - u), 0.674 + 0.129 * v, 0.012),
        9,
        4
      )
      marks.print(
        'BUCUREȘTI  •  06',
        (u, v) => bodySide(s, mix(0.219, 0.728, s < 0 ? u : 1 - u), 0.487 + 0.073 * v, 0.014),
        8,
        2
      )
      const y = 0.75,
        z = -1.071
      for (const [color, r, out] of [
        [0xd5a64f, 0.051, 0.011],
        [militiaBlue, 0.044, 0.014],
        [0xa93d2d, 0.029, 0.017],
      ]) {
        f.rod(color, bodySide(s, z, y, out - 0.005), bodySide(s, z, y, out), r, 10, 0.281)
      }
    }
    if (custom && wrap) {
      // A replacement rear quarter and a hand-lettered rescue door.
      door.grid(
        violet,
        6,
        7,
        (u, v) => bodySide(s, mix(-0.824, -0.613 + v * 0.186, u), mix(0.391, 0.776, v), 0.0035),
        0.18
      )
      wrap.print('LIBER', (u, v) =>
        bodySide(s, mix(-0.469, -0.101, s === -1 ? u : 1 - u), 0.536 + 0.116 * v, 0.005)
      )
      for (let j = 0; j < 3; j++) {
        const c = [0x304a86, 0xeebb47, 0xad3930][j]
        door.grid(c, 2, 1, (u, v) => bodySide(s, -0.399 + (j + u) * 0.059, 0.489 + 0.031 * v, 0.004), 0.13)
      }
      f.grid(rearPaint, 8, 5, (u, v) => bodySide(s, 0.92 + 0.139 * u, 0.717 + 0.071 * v, 0.004), 0.21)
      tube(f, 0x332b22, [bodySide(s, 0.938, 0.731, 0.005), bodySide(s, 1.058, 0.731, 0.005)], 0.004, 0, 4)
    }
    f.grid(0x282728, 12, 2, (u, v) => [s * 0.703, 0.251 + 0.069 * v, mix(doorStart, rearEnd, u)], 0.027)
    tube(
      f,
      patrol ? militiaBlue : color,
      sample(detailed ? 14 : 4, (u) => [s * 0.78, 0.29, mix(doorStart, rearEnd, u)]),
      0.022,
      0.12
    )
    wingMirror(door, profile, s)
    if (detailed || patrol) {
      f.rod(0x383128, [s * 0.715, 0.352, 0.105], [s * 0.585, height, 0.122], 0.023, 7)
      f.rod(color, [s * 0.753, 0.859, doorStart - 0.008], [s * 0.591, height, roofFront], 0.027, 8, 0.27)
    }
    {
      const pillar: Surface = (u, v) => [
        s * (mix(mix(0.758, 0.66, u), mix(0.595, 0.551, u), v) + 0.036 * Math.sin(v * Math.PI)),
        mix(mix(belt(0.84), belt(1.281) + 0.012, u), height, v),
        mix(mix(0.834, 1.275, u), mix(0.592, roofBack, u), v),
      ]
      f.grid(color, detailed ? 7 : 2, detailed ? 6 : 2, pillar, 0.25)
      f.grid(
        color,
        detailed ? 6 : 2,
        2,
        (u, v) => {
          const z = mix(0.836, 1.277, u)
          return [s * mix(half(z, belt(z)), mix(0.759, 0.66, u), v), belt(z) + v * 0.014 * u, z]
        },
        0.22
      )
      if (tx) txLouvres(f, s, pillar)
      else if (detailed) {
        for (let j = 0; j < 4; j++) {
          const slot = (u: number): P => {
            const [x, y, z] = pillar(u, 0.24 + j * 0.083)
            return [x + s * 0.004, y, z]
          }
          f.rod(black, slot(0.36), slot(0.64), 0.007, 5)
        }
      }
    }
  }
  // Roll the roof over the header rails rather than closing it with a flat slab.
  const roof: Surface = (u, v) => {
    const x = 2 * u - 1,
      z = 2 * v - 1
    return [
      0.613 * x,
      height + 0.067 - 0.043 * x ** 4 - 0.026 * z ** 4,
      mix(roofFront, roofBack, v) + 0.031 * z * (1 - x * x),
    ]
  }
  f.grid(color, detailed ? 18 : 6, detailed ? 14 : 5, roof, 0.33)
  if (rally) rallyLid(f, marks, roof, 'roof')
  for (const s of [-1, 1]) {
    f.rod(color, [s * 0.607, height, 0.11], [s * 0.608, height, roofBack], 0.022, 7, 0.24)
    f.rod(trimColor, [s * 0.616, height + 0.014, roofFront], [s * 0.616, height + 0.014, roofBack], 0.008, 5, trim)
  }
  for (const sign of [-1, 1]) {
    const nose = sign < 0
    const a = nose ? -0.879 : 1.275,
      b = nose ? roofFront : roofBack
    const width = nose ? 0.746 : 0.669
    const section: Surface = (u, v) => {
      const x = u * 2 - 1,
        bulge = 1 - x * x
      return [
        x * mix(width, nose ? 0.592 : 0.555, v),
        mix(belt(a) + 0.012 + 0.019 * bulge, height + 0.034 * bulge, v),
        mix(a + sign * bulge * (nose ? 0.059 : 0.041), b + sign * bulge * 0.036, v) +
          sign * 0.021 * Math.sin(v * Math.PI) * bulge,
      ]
    }
    if (rally && nose) rallyBanner(f, marks, section)
    panes.grid(glass, detailed ? 13 : 5, detailed ? 7 : 3, section, windowFinish, glassShade)
    for (const edge of [0, 1]) {
      tube(
        f,
        black,
        sample(detailed ? 16 : 6, (t) => section(t, edge)),
        0.019,
        0.13
      )
      tube(
        f,
        color,
        sample(detailed ? 10 : 4, (t) => {
          const [x, y, z] = section(t, edge)
          return [x, y + (edge === 0 ? -0.015 : 0.004), z + sign * (edge === 0 ? 0.01 : -0.017)]
        }),
        0.018,
        0.21
      )
      tube(
        f,
        black,
        sample(detailed ? 8 : 3, (t) => section(edge, t)),
        0.018,
        0.11,
        5
      )
    }
    if (!nose && (detailed || patrol)) {
      for (let j = 1; j <= 7; j++)
        tube(
          f,
          0x6e5132,
          sample(10, (u) => {
            const [x, y, z] = section(0.035 + u * 0.93, 0.117 * j)
            return [x, y, z + 0.003]
          }),
          0.0016,
          0.09,
          4
        )
      if (custom)
        marks.print('FĂRĂ FRICĂ', (u, v) => {
          const [x, y, z] = section(0.047 + 0.241 * u, 0.14 + 0.151 * v)
          return [x, y + 0.003, z + 0.007]
        })
    }
    if (nose) exteriorBlades(f, registration, section, passengerPattern(profile, false))
    const lid: Surface = (u, v) => {
      const x = u * 2 - 1
      const z = mix(a, end * sign, v)
      return [x * half(z, belt(z)), belt(z) + (0.023 + 0.009 * Math.sin(v * Math.PI)) * (1 - x ** 4), z]
    }
    f.grid(color, detailed ? 19 : 6, detailed ? 14 : 5, lid, 0.284)
    if (rally) rallyLid(f, marks, lid, nose ? 'bonnet' : 'boot')
    for (const edge of [0.055, 0.945]) {
      tube(
        f,
        0x33271d,
        sample(detailed ? 14 : 5, (u) => lid(edge, u)),
        0.004,
        0.127,
        4
      )
    }
    if (custom) {
      for (const [u0, u1, c] of [
        [0.169, 0.291, violet],
        [0.305, 0.329, ivory],
      ]) {
        f.grid(
          c,
          3,
          14,
          (u, v) => {
            const [x, y, z] = lid(mix(u0, u1, u), v)
            return [x, y + 0.002, z]
          },
          0.21
        )
      }
      if (nose)
        for (let i = 0; i < 8; i++) {
          const x = 0.344 + i * 0.026
          f.rod(iron, [x, 0.869, -1.044], [x, 0.863, -1.127], 0.005, 4, 0.28)
        }
    }
  }
  if (custom) {
    roofRack(f, marks)
    f.rod(black, [0.61, 0.841, 1.453], [0.61, 0.906, 1.453], 0.021, 7, 0.19)
    f.rod(iron, [0.61, 0.905, 1.453], [0.664, 1.935, 1.729], 0.004, 6, trim, 0.002)
    f.ball(black, 0.664, 1.935, 1.729, 0.009, 0.009, 0.009)
  }
  if (prize) familyRack(f)
  if (tx && !rally) beachRack(f, marks)
  if (rally) rallyEquipment(f, marks)
  if (patrol) policeKit(f, marks)
  face(f, marks, profile, patrol ? militiaBlue : color, patrol ? cruiserPlate : prize ? prizePlate : registration)
  return { f, panes, marks, doors }
}

function face(f: Coach, marks: Markings, profile: Profile, color: number, plate: number | string) {
  const detailed = f.detailed,
    custom = profile.style === 0
  for (const s of [-1, 1]) {
    const front = s < 0
    f.grid(
      color,
      detailed ? 26 : 8,
      detailed ? 12 : 5,
      (u, v) => {
        const x = u * 2 - 1,
          y = mix(0.295, belt(s * end) + 0.023 * (1 - x ** 4), v)
        return [half(s * end, y) * x, y, s * end]
      },
      0.22,
      (_u, v) => 0.44 + 0.56 * smooth(v / 0.66)
    )
    if (profile.style === Dacia1310 || profile.style === DaciaRally) {
      const fit = tooling(profile, f, marks, s)
      if (front) txFace(fit)
      else txTail(fit)
      continue
    }
    const strip = (y: number, offset: number, width = 0.707) =>
      sample(detailed ? 16 : 6, (u) => [width * (u * 2 - 1), y, s * (end + offset)])
    if (front) {
      f.bezel(black, 0, 0.603, -2.059, 1.467, 0.252, -0.027, 0.058, 0.07)
      const bars = detailed ? 9 : 5
      for (let j = 0; j < bars; j++) {
        tube(f, iron, strip(0.502 + (0.193 * j) / (bars - 1), 0.033, 0.422), 0.006, 0.39, 4)
      }
      f.bezel(0x989893, 0, 0.603, -2.091, 0.089, 0.129, -0.018, 0.021, 0.62)
      f.bezel(0x354849, 0, 0.61, -2.111, 0.063, 0.095, -0.004, 0.012, 0.22)
      f.panel(
        0xceb975,
        [
          [-0.022, 0.649, -2.117],
          [0, 0.575, -2.117],
          [0.021, 0.651, -2.117],
        ],
        0.26
      )
    } else {
      tube(f, chrome, strip(0.736, 0.014), 0.009, trim)
      tube(f, black, strip(0.72, 0.012), 0.006, 0.27, 4)
      f.grid(0x242320, 8, 4, (u, v) => [(u - 0.5) * 0.599, 0.586 + (v - 0.5) * 0.165, 2.085], 0.078)
      marks.print(plate, (u, v) => [(u - 0.5) * 0.53, 0.586 + (v - 0.5) * 0.121, 2.103], 8, 4)
      f.rod(iron, [0, 0.764, 2.056], [0, 0.764, 2.083], 0.021, 12, trim)
      marks.flat('DACIA   1300', [-0.441, 0.768, 2.069], 0.319, 0.046)
      if (custom) {
        for (let i = 0; i < 3; i++)
          f.box([0x324d88, 0xe3b83c, 0xa53827][i], 0.492 + i * 0.038, 0.759, 2.068, 0.038, 0.038, 0.009, 0.21)
      }
      if (detailed) {
        for (const x of [-0.238, 0.238]) {
          f.bezel(iron, x, 0.674, 2.069, 0.068, 0.025, 0.042, 0.007, trim, 2)
          f.box(0xe4cfa2, x, 0.662, 2.104, 0.056, 0.01, 0.015, 1.36)
        }
      }
      f.rod(iron, [-0.459, 0.234, 1.816], [-0.459, 0.217, 2.15], 0.044, detailed ? 14 : 7, 0.48)
      f.rod(0x0f1011, [-0.459, 0.218, 2.138], [-0.459, 0.216, 2.154], 0.036, detailed ? 14 : 7)
    }
    for (const side of [-1, 1]) {
      const x = side * 0.552
      if (front) {
        f.bezel(0xb6b8ad, x, 0.602, -2.08, 0.282, 0.206, -0.033, 0.043, 0.62)
        f.bezel(0x1d2121, x, 0.602, -2.106, 0.266, 0.192, -0.012, 0.037, 0.13)
        f.bezel(0xffe6c3, x, 0.605, -2.113, 0.244, 0.167, -0.019, 0.034, headlight)
        f.bezel(amber, side * 0.702, 0.605, -2.079, 0.054, 0.148, -0.035, 0.011, 2.3)
        if (detailed) {
          for (let j = 0; j < 14; j++)
            f.rod(
              0xffebb2,
              [x + (j - 6.5) * 0.015, 0.549, -2.135],
              [x + (j - 6.5) * 0.015, 0.665, -2.135],
              0.0021,
              4,
              1.55
            )
        }
        if (custom) {
          f.rod(0x242527, [x - 0.077, 0.535, -2.14], [x + 0.075, 0.667, -2.14], 0.008, 4, 0.09)
          f.rod(0x242527, [x + 0.077, 0.535, -2.14], [x - 0.075, 0.667, -2.14], 0.008, 4, 0.09)
        }
      } else {
        f.bezel(0x24221e, x, 0.618, 2.057, 0.342, 0.163, 0.039, 0.019, 0.08)
        f.bezel(0x918a7f, x, 0.618, 2.088, 0.326, 0.146, 0.014, 0.016, trim)
        f.bezel(0x9a1511, side * 0.521, 0.619, 2.1, 0.237, 0.128, 0.021, 0.018, taillight)
        f.bezel(0xe17116, side * 0.677, 0.619, 2.1, 0.062, 0.128, 0.018, 0.014, 2.3)
        if (detailed) {
          for (let j = 0; j < 3; j++)
            f.box(0xff4b2d, side * 0.52, 0.578 + j * 0.041, 2.122, 0.204, 0.004, 0.003, taillight)
          for (const d of [-0.106, 0.106])
            f.rod(iron, [x + d, 0.616, 2.119], [x + d, 0.616, 2.126], 0.005, 6, 0.47)
          f.bezel(0x690e0c, side * 0.627, 0.313, 2.066, 0.118, 0.049, 0.008, 0.01, 0.17)
        }
      }
    }
    // A continuous over-rider folds with the body even at grazing impacts.
    const bumper = (u: number, v: number): P => {
      const x = u * 2 - 1,
        bend = Math.abs(x) ** 13
      const a = v * tau
      return [
        0.832 * x + 0.038 * bend * Math.cos(a),
        0.404 + 0.048 * Math.sin(a),
        s * (2.127 - 0.214 * bend + 0.046 * Math.cos(a) * (1 - bend)),
      ]
    }
    f.grid(chrome, detailed ? 40 : 14, detailed ? 9 : 5, bumper, trim)
    for (const edge of [0, 1])
      f.panel(
        iron,
        sample(8, (v) => bumper(edge, v)),
        0.34
      )
    tube(
      f,
      rubber,
      sample(detailed ? 36 : 14, (u) => bumper(u, 0)),
      0.014,
      0.06,
      5
    )
    for (const side of [-1, 1]) {
      f.bezel(0x252629, side * 0.429, 0.409, s * 2.091, 0.068, 0.163, s * 0.11, 0.015, 0.07, detailed ? 3 : 1)
      if (detailed) {
        for (const d of [-0.038, 0.038])
          f.bezel(iron, side * 0.429 + d, 0.409, s * 2.091, 0.01, 0.148, s * 0.092, 0.004, 0.45, 2)
      }
    }
    if (front) {
      f.grid(black, 8, 4, (u, v) => [(u - 0.5) * 0.562, 0.394 + (v - 0.5) * 0.146, -2.185], 0.044)
      marks.print(plate, (u, v) => [(0.5 - u) * 0.524, 0.396 + (v - 0.5) * 0.116, -2.203], 8, 4)
      if (custom)
        for (const side of [-1, 1]) {
          f.bezel(black, side * 0.613, 0.337, -2.111, 0.171, 0.101, -0.063, 0.018, 0.13, 2)
          f.bezel(0xffba39, side * 0.613, 0.338, -2.173, 0.145, 0.081, -0.009, 0.013, 1.4, 2)
        }
    }
  }
}
