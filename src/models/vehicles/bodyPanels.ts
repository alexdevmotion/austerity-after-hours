import { wingMirror } from './mirrors.ts'
import { Aro10, Maluch, Moskvich, Tourist } from '../../fleet.ts'
import { classicBand, classicPillar, hardtop, pullHandle } from './classic-trim.ts'
import type { P } from '../forms.ts'
import {
  Coach,
  black,
  iron,
  chrome,
  trim,
  paint,
  ivory,
  glass,
  windowFinish,
  mix,
  smooth,
  tube,
  type Surface,
} from './fabrication.ts'
import { Markings } from './markings.ts'
import { ivoryRoof, periodLivery, quarterTrim, replacement } from './period.ts'
import { competitionArch, competitionLivery, fillerDoor, sportsPillar, sportsSill } from './sport-panels.ts'
import {
  Break,
  Club,
  Nova,
  Cielo,
  Liberta,
  Papuc,
  Tico,
  Lastun,
  Trabant,
  Logan,
  Volga,
  M3,
  W124,
  R5,
  Vfts,
  Turbo,
  type Profile,
} from './profiles.ts'
import { rimFor, wheel } from './runningGear.ts'

export const sample = (n: number, point: (u: number) => P) => Array.from({ length: n + 1 }, (_, i) => point(i / n))
const shade = (_u: number, v: number) => 0.57 + 0.43 * smooth(v / 0.55) + 0.056 * smooth((v - 0.64) / 0.2)
const glassShade = (_u: number, v: number) => 0.53 + 0.47 * Math.sin(v * Math.PI)
type Door = { s: number; shell: Coach; glass: Coach; labels: Markings | null }

// The edge used by the windscreen, side glass, doors and roof gutter.
export function edge(p: Profile, s: number, z: number, top: number, v: number): P {
  return [
    s * mix(p.half(z, p.belt(z)) - 0.005, p.roofHalf - 0.012, v),
    mix(p.belt(z) + 0.008, p.eave - 0.004, v),
    mix(z, top, v),
  ]
}

function arch(p: Profile, f: Coach, s: number, z: number, start: number, stop: number) {
  const { style, side, arch: r, sill, belt, color, hub, radius } = p,
    hi = f.detailed
  const hard =
    style === Club ||
    style === Nova ||
    style === Tico ||
    style === Lastun ||
    style === Trabant ||
    style === Vfts ||
    style === R5 ||
    style === M3 ||
    style === Aro10 ||
    style === Maluch
  const sweep = (n: number, profile: (u: number) => [number, number]) => {
    f.grid(
      color,
      n,
      hi ? 9 : 4,
      (u, v) => {
        const [a, y] = profile(u)
        return side(s, a, mix(y, belt(a), v))
      },
      paint,
      shade
    )
  }
  const arc = (u: number): [number, number] => {
    const a = u * Math.PI
    return [
      z - r * Math.cos(a),
      sill +
        (radius * 2 + (p.fit ? 0.037 : 0.064) - sill) *
          Math.max(0, Math.sin(a)) **
            (style === Trabant
              ? 0.39
              : style === Lastun && z > 0
                ? 0.29
                : style === Aro10
                  ? 0.36
                  : hard
                    ? 0.68
                    : 1),
    ]
  }
  const n = hi ? 19 : 8
  sweep(hi ? 6 : 3, (u) => [mix(start, z - r, u), sill])
  sweep(n, arc)
  sweep(hi ? 7 : 3, (u) => [mix(z + r, stop, u), sill])
  const skirt = (u: number, out: number): P => {
    const [a, y] = arc(u)
    return side(s, a, y, out)
  }
  tube(
    f,
    style === Club ? 0x514f48 : color,
    sample(n, (u) => skirt(u, 0.003)),
    hard ? 0.014 : 0.012,
    0.18,
    hi ? 7 : 4
  )
  f.grid(0x171719, n, 1, (u, v) => skirt(u, -v * 0.22), 0.023)
  f.grid(
    0x161719,
    n,
    1,
    (u, v) => {
      const [x, y, a] = skirt(u, -0.19)
      return [x, mix(sill, y, v), a]
    },
    0.018
  )
  if (p.fit) competitionArch(p, f, s, z, arc)
  if (p.fit ? style === Vfts : hi || p.pickup || p.club) {
    const flap = z + r + 0.005
    f.box(0x1e1f20, s * hub.x, 0.215, flap, 0.189, 0.236, 0.026, 0.02)
    if (hi) {
      f.box(iron, s * hub.x, 0.285, flap + 0.014, 0.163, 0.028, 0.007, 0.16)
      for (const x of [-0.045, 0.045])
        f.rod(chrome, [s * hub.x + x, 0.284, flap + 0.017], [s * hub.x + x, 0.284, flap + 0.026], 0.0055, 6, trim)
    }
  }
  if (style === Logan || style === Volga || style === Aro10 || style === Moskvich) {
    const lip: Surface = (u, v) => {
      const [a, y] = arc(u)
      const t = (a - z) / r
      const z1 = a + t * 0.075 * v,
        h = y + Math.max(0, Math.sin(u * Math.PI)) * 0.091 * v
      return side(s, z1, h, 0.005 + 0.022 * Math.sin(v * Math.PI))
    }
    f.grid(color, hi ? 19 : 8, hi ? 4 : 2, lip, 0.217)
    if (style === Volga)
      tube(
        f,
        chrome,
        sample(n, (u) => lip(u, 0.084)),
        0.006,
        trim,
        5
      )
  }
  if (!hi) wheel(f, s, hub.x, radius, z, radius, false, true, rimFor(style))
}

// Ribbed plastic sills, rubbing strips and the taxi checker are cut at door seams.
function trimStrip(
  p: Profile,
  f: Coach,
  s: number,
  z0: number,
  z1: number,
  door: boolean,
  labels: Markings | null = null
) {
  if (z1 - z0 < 0.01) return
  const { style, side, belt, sill } = p,
    hi = f.detailed
  const band = (y: number, h: number, c: number, coat = 0.09, out = 0.006) => {
    f.grid(
      c,
      hi ? 7 : 2,
      2,
      (u, v) => side(s, mix(z0, z1, u), y + v * h, out + 0.007 * Math.sin(Math.PI * v)),
      coat
    )
  }
  if (p.classic) classicBand(p, f, s, z0, z1)
  else if (p.fit) competitionLivery(p, f, labels, s, z0, z1, door)
  else if (style >= Lastun) periodLivery(p, f, labels, s, z0, z1, door)
  else if (style === Club) {
    band(sill + 0.007, 0.178, 0x444846, 0.075)
    for (let i = 0; i < 5; i++) band(sill + 0.022 + 0.031 * i, 0.012, 0x67665f, 0.2, 0.018)
  } else if (style === Break) {
    band(0.332, 0.018, chrome, trim)
  } else if (style === Papuc) {
    band(0.384, 0.028, 0x3c3933)
  } else if (style === Liberta) {
    band(0.296, 0.155, 0x303134)
    band(0.44, 0.015, 0x8c8781, 0.42, 0.015)
  } else if (style === Tico) {
    band(0.472, 0.043, 0x202021)
    band(0.504, 0.009, 0x74746b, 0.42, 0.015)
  } else {
    band(0.474, 0.063, style === Nova ? 0x222326 : 0x373432)
    band(0.512, 0.012, 0xb6b8ad, 0.51, 0.015)
  }
  if (!door) return
  if (p.taxi) {
    const tiles = Math.round((z1 - z0) * 17)
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < tiles; i++)
        f.grid(
          (j + i) % 2 ? ivory : black,
          1,
          1,
          (u, v) => side(s, mix(z0, z1, (i + u) / tiles), 0.604 + 0.051 * (j + v), 0.006),
          0.115
        )
  }
  const pos = z1 - (p.club ? 0.212 : 0.165),
    y = belt(pos) - 0.074,
    x = side(s, pos, y)[0]
  if (style === Break || style === Volga || style === Trabant || pullHandle(style)) {
    f.rod(chrome, [x + s * 0.017, y, pos - 0.069], [x + s * 0.017, y, pos + 0.079], 0.0145, 6, trim)
    f.box(black, x + s * 0.002, y, pos, 0.022, 0.031, 0.17, 0.08)
  } else {
    f.ball(0x201e1e, x + s * 0.003, y, pos, 0.019, 0.042, 0.083, hi ? 10 : 5, 0.075)
    f.box(0x3c3b39, x + s * 0.021, y + 0.01, pos, 0.014, 0.026, 0.136, 0.14)
  }
  if (hi) {
    f.rod(chrome, [x, y - 0.008, pos + 0.099], [x + s * 0.018, y - 0.008, pos + 0.099], 0.014, 7, trim)
    f.box(black, x + s * 0.021, y - 0.008, pos + 0.099, 0.005, 0.014, 0.003)
  }
}

function liner(p: Profile, f: Coach, s: number, z0: number, z1: number) {
  const { sill, belt, half, wide } = p
  const inner = wide - 0.122 - (p.fit?.flare ?? 0) * 0.63
  const tan =
    p.style === Volga
      ? 0x682b21
      : p.style === Trabant
        ? 0x6d715f
        : p.style === Lastun
          ? 0x483e33
          : p.pickup
            ? 0x3d413c
            : p.club
              ? 0x5c4232
              : p.taxi
                ? 0x4a4031
                : 0x353639
  for (const z of [z0, z1])
    f.grid(
      tan,
      1,
      7,
      (u, v) => {
        const y = mix(sill, belt(z), v)
        return [s * mix(inner, half(z, y), u), y, z]
      },
      0.1
    )
  for (const top of [true, false])
    f.grid(
      black,
      6,
      1,
      (u, v) => {
        const z = mix(z0, z1, u),
          y = top ? belt(z) : sill
        return [s * mix(inner, half(z, y), v), y, z]
      },
      0.06
    )
  f.grid(
    0x222222,
    4,
    4,
    (u, v) => {
      const z = mix(z0, z1, u)
      return [s * (inner - 0.016 * Math.sin(Math.PI * v)), mix(sill, belt(z), v), z]
    },
    0.1,
    shade
  )
  const center = (z0 + z1) * 0.5
  f.box(tan, s * (inner - 0.019), 0.548, center, 0.044, 0.232, 0.87 * (z1 - z0), 0.09)
  if (p.style === Trabant || p.style === Volga) {
    for (let i = 0; i < 8; i++) {
      const dz = (z1 - z0) * (0.083 * i - 0.293)
      f.rod(
        0x28251f,
        [s * (inner - 0.041), 0.452, center + dz],
        [s * (inner - 0.041), 0.628, center + dz],
        0.0035,
        4,
        0.074
      )
    }
    f.box(chrome, s * (inner - 0.042), 0.697, center, 0.008, 0.008, 0.88 * (z1 - z0), 0.44)
  }
  f.box(black, s * (inner - 0.051), 0.644, center, 0.078, 0.059, 0.322, 0.07)
  f.rod(chrome, [s * (inner - 0.036), 0.752, z1 - 0.281], [s * (inner - 0.037), 0.759, z1 - 0.158], 0.011, 7, trim)
  f.rod(iron, [s * (inner - 0.049), 0.563, z0 + 0.212], [s * (inner - 0.058), 0.639, z0 + 0.283], 0.012, 7, 0.35)
  f.ball(black, s * (inner - 0.078), 0.641, z0 + 0.286, 0.027, 0.02, 0.02)
}

function pane(
  p: Profile,
  f: Coach,
  wind: Coach,
  s: number,
  z0: number,
  z1: number,
  t0: number,
  t1: number,
  quarter = false
) {
  const { style, modern } = p
  const color =
    style === Aro10 && quarter
      ? hardtop
      : style === Trabant
        ? ivoryRoof
        : style === Lastun && s < 0 && z0 < 0
          ? replacement
          : p.color
  const hi = f.detailed
  const point: Surface = (u, v) => edge(p, s, mix(z0, z1, u), mix(t0, t1, u), v)
  wind.grid(glass, hi ? 7 : 3, hi ? 5 : 2, point, windowFinish, glassShade)
  const frame = [point(0, 0), point(0, 1), point(1, 1), point(1, 0), point(0, 0)]
  const mould = (c: number, a: P, b: P, r: number, n: number, finish: number) => {
    if (style <= Lastun) return f.rod(c, a, b, r, n, finish)
    tube(
      f,
      c,
      sample(hi ? 7 : 4, (u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]),
      r,
      finish,
      n
    )
  }
  for (let i = 1; i < frame.length; i++) {
    const [a, b] = [frame[i - 1], frame[i]]
    mould(black, a, b, i === 3 ? 0.021 : 0.015, hi ? 7 : 4, 0.13)
    if (hi && (style === Break || style === Liberta || style === Volga || style === Trabant || pullHandle(style)))
      mould(chrome, [a[0] + s * 0.012, a[1], a[2]], [b[0] + s * 0.012, b[1], b[2]], 0.0048, 4, trim)
  }
  mould(color, point(0, 1), point(1, 1), 0.023, hi ? 7 : 4, 0.24)
  mould(
    modern && !p.pickup ? 0x222525 : color,
    point(1, 0),
    point(1, 1),
    quarter ? 0.034 : 0.024,
    hi ? 7 : 4,
    0.26
  )
  if (!quarter && z0 > 0 && (style === Tico || style === Nova || style === Break))
    f.rod(black, point(0.773, 0), point(0.829, 1), 0.012, 5, 0.13)
  if (!quarter && z0 < 0 && (style === Trabant || style === Volga || style === Maluch || pullHandle(style))) {
    const a = point(style === Trabant ? 0.107 : 0.092, 0),
      b = point(0.018, 1)
    mould(chrome, a, b, 0.012, 6, 0.49)
    if (hi) f.rod(iron, point(0.079, 0.23), point(0.113, 0.256), 0.012, 6, 0.44)
  }
  if (!quarter && z0 < 0 && p.pickup) f.rod(black, point(0.264, 0), point(0.084, 1), 0.012, 5, 0.15)
}

export function sides(p: Profile, f: Coach, windows: Coach, marks: Markings) {
  const {
    style,
    doorStart,
    doorEnd,
    rearEnd,
    hub,
    arch: r,
    color,
    side,
    belt,
    header,
    back,
    glass,
    sill,
    end,
    pickup,
    club,
    small,
    wide,
  } = p
  const doors: Door[] = []
  const hi = f.detailed
  for (const s of [-1, 1]) {
    const door = hi ? new Coach() : f,
      wind = hi ? new Coach() : windows
    const labels = p.taxi || style === Logan || (p.fit && style !== W124) ? (hi ? new Markings() : marks) : null
    if (hi) doors.push({ s, shell: door, glass: wind, labels })
    const after = pickup || p.twoDoor ? doorEnd : rearEnd
    arch(p, f, s, hub.front, -end, doorStart)
    arch(p, f, s, hub.rear, after, end)
    if (style === Volga || style === Trabant) {
      for (const z of [hub.front, hub.rear]) {
        const y = style === Volga ? 0.739 : 0.697
        const stripe = style === Volga ? 0.017 : 0.011
        // Carry the shoulder molding across the top of each arch.
        f.grid(
          style === Volga ? iron : 0x598a81,
          hi ? 14 : 6,
          2,
          (u, v) =>
            side(
              s,
              z + r * (2 * u - 1),
              y - (style === Volga ? 0.011 : 0.018) + v * (style === Volga ? 0.014 : 0.035),
              0.016
            ),
          0.214
        )
        f.grid(chrome, hi ? 14 : 6, 1, (u, v) => side(s, z + r * (2 * u - 1), y + stripe * v, 0.021), trim)
      }
    }
    if (!pickup) trimStrip(p, f, s, after, hub.rear - r, false, marks)
    if (!pickup) trimStrip(p, f, s, hub.rear + r, end - (p.modern ? 0.273 : 0.118), false)
    trimStrip(p, f, s, -end + (p.modern ? 0.273 : 0.118), hub.front - r, false)
    trimStrip(p, f, s, hub.front + r, doorStart, false)
    const bPillar =
      doorEnd +
      (p.fit && p.twoDoor ? -0.055 : style === Lastun ? -0.037 : style === Trabant ? -0.007 : club ? 0.046 : 0.022)
    const rearTop =
      p.classic?.rearTop ??
      (style === W124
        ? 0.59
        : style === Vfts
          ? 0.622
          : style === Logan
            ? 0.474
            : style === Volga
              ? 0.621
              : style === Break
                ? 0.691
                : style === Cielo
                  ? 0.527
                  : style === Liberta
                    ? 0.529
                    : small
                      ? 0.82
                      : back - 0.11)
    for (const front of [true, false]) {
      if (!front && (pickup || p.twoDoor)) continue
      const shell = front ? door : f,
        windowMesh = front ? wind : windows
      const z0 = front ? doorStart : doorEnd,
        z1 = front ? doorEnd : rearEnd
      const panel: Surface = (u, v) => {
        const z = mix(z0, z1, u)
        return side(s, z, mix(sill, belt(z), v))
      }
      shell.grid(
        style === Lastun && s < 0 && front ? replacement : color,
        hi ? 11 : 4,
        hi ? 12 : 5,
        panel,
        paint,
        shade
      )
      if (hi) liner(p, shell, s, z0, z1)
      for (const z of [z0, z1])
        tube(
          shell,
          0x231e1a,
          sample(hi ? 8 : 4, (v) => side(s, z, mix(sill, belt(z), v), 0.002)),
          0.005,
          0.044,
          4
        )
      trimStrip(p, shell, s, z0, z1, true, front ? labels : marks)
      pane(p, shell, windowMesh, s, z0, z1, front ? header : bPillar, front ? bPillar : rearTop)
      if (front) {
        wingMirror(shell, p, s)
        if (p.taxi && labels)
          labels.print('BUCUREȘTI  •  9677', (u, v) =>
            side(s, mix(z0 + 0.212, z1 - 0.226, s < 0 ? u : 1 - u), 0.546 + 0.049 * v, 0.01)
          )
      }
    }
    const aBottom = edge(p, s, p.frontGlass, header, 0),
      aTop = edge(p, s, p.frontGlass, header, 1)
    const roofPaint = style === Aro10 ? hardtop : style === Trabant ? ivoryRoof : color
    if (style > Lastun)
      tube(
        f,
        roofPaint,
        sample(hi ? 8 : 5, (v) => edge(p, s, p.frontGlass, header, v)),
        0.032,
        0.24,
        hi ? 8 : 5
      )
    else f.rod(roofPaint, aBottom, aTop, 0.032, hi ? 8 : 5, 0.24)
    f.rod(
      black,
      [s * (wide - 0.122), sill, doorEnd + 0.012],
      edge(p, s, doorEnd, bPillar, 1),
      0.026,
      hi ? 6 : 4,
      0.1
    )
    const z0 = after,
      t0 = p.twoDoor || pickup ? bPillar : rearTop
    let finalBottom = z0,
      finalTop = t0
    if (!pickup && style !== Nova && style !== Logan && p.classic?.quarterGlass !== 0) {
      const field =
        p.classic?.quarterGlass ??
        (style === Turbo
          ? 0.687
          : style === R5
            ? 0.708
            : style === M3
              ? 0.617
              : style === Vfts
                ? 0.307
                : style === W124
                  ? 0.39
                  : style === Trabant
                    ? 0.827
                    : style === Lastun
                      ? 0.788
                      : style === Volga
                        ? 0.334
                        : style === Break
                          ? 0.915
                          : club
                            ? 0.762
                            : small
                              ? 0.579
                              : style === Cielo
                                ? 0.706
                                : 0.665)
      finalBottom = mix(z0, glass, field)
      finalTop = p.classic
        ? mix(t0, back, style === Tourist ? 0.899 : style === Aro10 ? 0.868 : 0.694)
        : p.fit
          ? mix(t0, back, p.twoDoor ? 0.761 : 0.428)
          : style === Trabant
            ? mix(t0, back, 0.809)
            : style === Lastun
              ? mix(t0, back, 0.635)
              : style === Volga
                ? mix(t0, back, 0.401)
                : style === Cielo
                  ? t0 + 0.04
                  : mix(t0, back, style === Break ? 0.868 : small ? 0.53 : club ? 0.733 : 0.519)
      pane(p, f, windows, s, z0, finalBottom, t0, finalTop, true)
    }
    const pillar: Surface = (u, v) => edge(p, s, mix(finalBottom, glass, u), mix(finalTop, back, u), v)
    f.grid(pickup ? color : style === Cielo ? 0x2d3031 : roofPaint, hi ? 6 : 3, hi ? 5 : 2, pillar, 0.256)
    if (p.classic) classicPillar(p, f, s, pillar)
    else if (p.fit) sportsPillar(p, f, s, pillar)
    else if (style >= Lastun) quarterTrim(p, f, s, pillar)
    if (pickup)
      for (let j = 0; j < 4; j++)
        f.rod(black, pillar(0.22, 0.31 + 0.077 * j), pillar(0.728, 0.31 + 0.077 * j), 0.008, 5)
    if (style > Lastun)
      tube(
        f,
        roofPaint,
        sample(hi ? 8 : 5, (v) => edge(p, s, glass, back, v)),
        0.032,
        0.21,
        hi ? 7 : 4
      )
    else f.rod(roofPaint, edge(p, s, glass, back, 0), edge(p, s, glass, back, 1), 0.032, hi ? 7 : 4, 0.21)
    if (p.fit) sportsSill(p, f, s)
    else {
      f.rod(
        color,
        [s * (wide - 0.047), sill, doorStart],
        [s * (wide - 0.047), sill, rearEnd],
        0.022,
        hi ? 7 : 4,
        0.18
      )
      f.grid(
        black,
        4,
        1,
        (u, v) => [s * (wide - 0.114), sill - 0.033 + 0.065 * v, mix(doorStart, rearEnd, u)],
        0.03
      )
      f.grid(
        iron,
        hi ? 10 : 4,
        1,
        (u, v) => [s * mix(wide - 0.047, wide - 0.248, v), sill - 0.017 + 0.052 * v, mix(doorStart, rearEnd, u)],
        0.12
      )
    }
    f.grid(
      color,
      1,
      1,
      (u, v) => side(s, mix(p.frontGlass, doorStart, u), belt(p.frontGlass) - 0.008 + 0.015 * v),
      0.246
    )
    if (p.fit && s === -1 && style !== R5) fillerDoor(p, f, s)
    else if (!p.fit && !p.classic && s === -1 && style !== Trabant) {
      const z = hub.rear + (style === Lastun ? -0.044 : small ? -0.059 : pickup ? 0.396 : 0.262)
      const y = pickup ? 0.773 : small ? 0.688 : 0.743
      f.rod(black, side(s, z, y, -0.008), side(s, z, y, 0.013), 0.067, hi ? 14 : 7, 0.12)
      f.rod(pickup ? 0x39362f : color, side(s, z, y, 0.013), side(s, z, y, 0.019), 0.059, hi ? 14 : 7, 0.24)
    }
    if (!p.classic && !pickup && style !== Break && style !== Trabant && style !== Lastun && style !== Turbo) {
      const z = hub.front + 0.181
      f.ball(0xdd7a16, s * (p.half(z, 0.719) + 0.006), 0.719, z, 0.012, 0.02, 0.044, hi ? 7 : 5, 2.4)
    }
  }
  return doors
}
