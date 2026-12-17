import { Aro10, Dacia1100, Maluch, Moskvich, Skoda, Tourist } from '../../fleet.ts'
import type { P } from '../forms.ts'
import {
  amber,
  black,
  chrome,
  iron,
  ivory,
  mix,
  rubber,
  trim,
  tube,
  type Surface,
  type Coach,
} from './fabrication.ts'
import type { Markings } from './markings.ts'
import type { Profile } from './profiles.ts'

const oxblood = 0x7d3020
export const hardtop = 0xe7dcbf
export const pullHandle = (id: number) => id === Dacia1100 || id === Tourist || id === Moskvich

/** The belt is stamped across the moving and fixed panels separately. */
export function classicBand(p: Profile, f: Coach, s: number, a: number, b: number) {
  const { style, side } = p
  if (b - a < 0.003) return
  const y = p.classic!.hip
  const band = (c: number, at: number, h: number, e: number, finish: number) =>
    f.grid(
      c,
      f.detailed ? 9 : 4,
      2,
      (u, v) => side(s, mix(a, b, u), at + (v - 0.5) * h, e + Math.sin(v * Math.PI) * 0.004),
      finish
    )
  if (style === Aro10) {
    band(0x302a25, 0.493, 0.097, 0.009, 0.096)
    band(0xd29554, 0.57, 0.029, 0.011, 0.219)
    band(0xf4d785, 0.6, 0.01, 0.012, 0.217)
    band(iron, y, 0.025, 0.007, 0.12)
  } else if (style === Skoda || style === Maluch) {
    if (style === Skoda) band(0x2d3031, 0.507, 0.063, 0.011, 0.081)
    band(p.color, y, 0.014, 0.009, 0.249)
    band(iron, p.sill + 0.026, 0.032, 0.005, 0.204)
  } else if (style === Tourist) {
    band(0x2e362d, y, 0.04, 0.006, 0.114)
    band(0xe4c6a9, y + 0.009, 0.008, 0.009, 0.316)
  } else {
    band(style === Dacia1100 ? p.color : iron, y, 0.024, 0.007, 0.233)
    band(chrome, y + 0.007, 0.009, 0.013, trim)
    band(0x929087, p.sill + 0.031, 0.014, 0.008, trim)
  }
}

export function classicPillar(p: Profile, f: Coach, s: number, pillar: Surface) {
  const point = (u: number, v: number, extra: number): P => {
    const [x, y, z] = pillar(u, v)
    return [x + s * extra, y, z]
  }
  if (p.style === Maluch || p.style === Skoda) {
    const fiat = p.style === Maluch
    const base = fiat ? 0.129 : 0.111,
      top = fiat ? 0.41 : 0.599
    f.grid(black, 4, 3, (u, v) => point(0.135 + 0.598 * u, mix(base, top, v), 0.008), 0.08)
    const n = fiat ? 5 : 9
    for (let i = 0; i < n; i++)
      f.grid(
        0x444642,
        3,
        1,
        (u, v) => point(0.16 + u * 0.568, mix(base, top, (i + 0.22 + v * 0.466) / n), 0.013),
        0.143
      )
  } else if (p.style === Aro10 || p.style === Tourist) {
    const c = p.style === Aro10 ? rubber : chrome
    const z = p.style === Aro10 ? 0.274 : 0.621
    f.rod(c, point(z, 0.071, 0.015), point(z, 0.951, 0.015), 0.007, 5, 0.384)
  }
}

export function classicDeck(p: Profile, f: Coach, lid: Surface, nose: boolean) {
  const { style } = p
  const at = (u: number, v: number, h = 0.005): P => {
    const [x, y, z] = lid(u, v)
    return [x, y + h, z]
  }
  function vent(a: number, b: number, z: number, depth: number, n: number) {
    f.grid(black, f.detailed ? 18 : 6, 3, (u, v) => at(mix(a, b, u), z + v * depth), 0.056)
    for (let i = 0; i <= n; i++) {
      const u = mix(a, b, i / n)
      f.grid(p.color, 1, 3, (x, y) => at(u + (x - 0.5) * 0.006, z + y * depth, 0.012), 0.26)
    }
  }
  if (style === Dacia1100) {
    if (!nose) vent(0.119, 0.881, 0.566, 0.211, f.detailed ? 55 : 23)
    else
      for (const s of [-1, 1]) {
        // The centre fold widens towards the driver like the early R8.
        f.grid(
          p.color,
          4,
          15,
          (u, v) => at(0.5 + s * (0.39 - 0.31 * v) * u, v, 0.019 * (1 - u) * Math.sin(v * 2.7)),
          0.305
        )
        tube(
          f,
          p.color,
          [at(0.5 + 0.371 * s, 0.051), at(0.5 + 0.238 * s, 0.46), at(0.5 + 0.074 * s, 0.984)],
          0.009,
          0.279
        )
      }
  } else if (style === Moskvich) {
    if (nose) {
      f.rod(chrome, at(0.5, 0.051), at(0.5, 0.91, 0.027), 0.0075, 6, trim)
      for (const s of [-1, 1]) vent(0.445 + s * 0.147, 0.555 + s * 0.147, 0.031, 0.059, 9)
    } else
      for (const sign of [-1, 1]) {
        const fin = (u: number, v: number, t = 1) =>
          at(0.5 + sign * mix(0.362, 0.5, u), v, 0.06 * Math.sin(u * Math.PI) * v * t)
        f.grid(p.color, 6, 10, fin, 0.312)
        f.grid(p.color, 6, 2, (u, v) => fin(u, 1, v), 0.244)
        const points: Array<P> = []
        for (let j = 0; j <= 12; j++) points.push(at(0.5 + sign * 0.436, j / 12, 0.006 + (0.06 * j) / 12))
        tube(f, chrome, points, 0.006, trim, 5)
      }
  } else if (style === Maluch || style === Skoda) {
    if (nose) {
      if (style === Skoda) {
        vent(0.192, 0.36, 0.047, 0.069, f.detailed ? 15 : 7)
        vent(0.64, 0.808, 0.047, 0.069, f.detailed ? 15 : 7)
      }
    } else {
      const n = style === Skoda ? 6 : 5
      for (const s of [-1, 1])
        for (let i = 0; i < n; i++) {
          const a = 0.5 + s * 0.029,
            b = 0.5 + s * 0.399
          const v = 0.162 + i * (style === Skoda ? 0.085 : 0.109)
          f.grid(black, 7, 1, (u, x) => at(mix(a, b, u), v + x * 0.043, 0.005), 0.054)
          f.grid(p.color, 7, 1, (u, x) => at(mix(a, b, u), v + 0.046 + x * 0.018, 0.013 - 0.012 * x), 0.279)
        }
    }
  } else if (style === Aro10 && nose) {
    for (const s of [-1, 1]) {
      const z = 0.5 + s * 0.296
      vent(z - 0.059, z + 0.059, 0.071, 0.077, 9)
      f.rod(p.color, at(z, 0.187, 0.016), at(z, 0.92, 0.015), 0.014, 7, 0.255)
      const hinge = at(0.5 + s * 0.377, 0.069)
      f.box(iron, ...hinge, 0.053, 0.023, 0.113, 0.222)
    }
  } else if (style === Tourist && nose) {
    vent(0.255, 0.745, 0.067, 0.055, f.detailed ? 37 : 16)
  }
}

function luggage(p: Profile, f: Coach, labels: Markings) {
  const y = p.eave + 0.132
  const silver = 0x9c9b8a
  for (const s of [-1, 1]) {
    const x = s * 0.511
    tube(
      f,
      silver,
      [
        [s * 0.64, y - 0.129, -0.06],
        [x, y, -0.06],
        [x, y, 1.31],
        [s * 0.64, y - 0.129, 1.31],
      ],
      0.016,
      0.45
    )
    f.rod(silver, [x, y + 0.081, -0.04], [x, y + 0.081, 1.317], 0.015, 7, trim)
    for (const z of [-0.041, 0.625, 1.301]) f.rod(silver, [x, y, z], [x, y + 0.084, z], 0.009, 6, trim)
  }
  for (const z of [-0.039, 0.314, 0.678, 1.012, 1.304])
    f.rod(silver, [-0.514, y, z], [0.514, y, z], 0.014, 6, trim)
  // Two leather cases, stamped metal corners, a tartan blanket roll,
  // and a frayed tie-down rope carried on the return trip from the coast.
  for (const [i, z] of [0.026, 0.549].entries()) {
    const c = i ? 0x724728 : oxblood,
      x = i ? -0.097 : 0.061,
      w = i ? 0.737 : 0.803
    const a = y + 0.129
    f.bezel(c, x, a, z, w, 0.224, 0.47, 0.038, 0.145, 3)
    f.bezel(0x36271e, x, a, z + 0.227, w + 0.004, 0.229, 0.017, 0.018, 0.072, 2)
    for (const s of [-1, 1]) {
      const at = x + s * w * 0.321
      f.box(0x452a17, at, a, z + 0.234, 0.034, 0.237, 0.473, 0.065)
      f.box(0xc69b59, at, a + 0.031, z + 0.47, 0.045, 0.049, 0.012, 0.44)
      for (const v of [-1, 1])
        f.box(0xa1865f, x + s * (w / 2 - 0.025), a + v * 0.081, z + 0.47, 0.051, 0.052, 0.012, 0.385)
    }
    if (i === 1) labels.flat('MAMAIA   •   87', [x, a, z + 0.475], 0.215, 0.061)
  }
  const at = y + 0.126
  f.rod(0x3e5b64, [-0.374, at, 1.174], [0.378, at, 1.174], 0.109, 16, 0.047)
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const x = s * (0.183 + 0.031 * k)
      f.rod(k === 1 ? 0x85341d : ivory, [x, at, 1.174], [x + 0.015, at, 1.174], 0.111, 15, 0.037)
    }
    tube(
      f,
      0xb7955c,
      [
        [s * 0.506, y + 0.067, 1.306],
        [s * 0.27, y + 0.246, 1.176],
        [s * 0.073, y + 0.248, 0.625],
        [-s * 0.379, y + 0.248, 0.043],
        [-s * 0.511, y + 0.073, -0.033],
      ],
      0.008,
      0.065,
      5
    )
  }
}

export function classicDetails(p: Profile, f: Coach, marks: Markings) {
  const { style, hub, side } = p
  if (style === Tourist) luggage(p, f, marks)
  for (const s of [-1, 1]) {
    const y = p.classic!.hip
    if (pullHandle(style)) {
      for (const z of [hub.front, hub.rear]) classicBand(p, f, s, z - p.arch, z + p.arch)
    }
    if (style === Aro10) {
      for (const i of [0, 1]) {
        const a = p.doorStart - 0.024,
          b = 0.487 + i * 0.324
        f.box(iron, ...side(s, a, b, 0.016), 0.023, 0.052, 0.067, 0.149)
        f.box(chrome, ...side(s, a, b, 0.029), 0.018, 0.061, 0.012, trim)
      }
      f.box(black, ...side(s, 1.396, 0.83, 0.011), 0.024, 0.046, 0.137, 0.08)
      f.box(rubber, ...side(s, 0.681, 0.956, 0.022), 0.026, 0.047, 1.765, 0.06)
    }
    if (style !== Dacia1100 && style !== Moskvich) {
      const z = style === Tourist ? -1.837 : hub.front + 0.119
      const at = style === Tourist ? 0.591 : y
      f.box(black, ...side(s, z, at, 0.004), 0.024, 0.046, 0.098, 0.07)
      f.box(amber, ...side(s, z, at, 0.015), 0.019, 0.037, 0.086, 2.38)
    }
    if (s === -1 && style !== Dacia1100) {
      const a = style === Skoda ? 1.324 : hub.rear + (style === Maluch ? -0.241 : 0.211)
      const height = style === Aro10 ? 0.807 : style === Maluch ? 0.581 : style === Skoda ? 0.787 : 0.738
      f.rod(iron, side(s, a, height, -0.012), side(s, a, height, 0.013), 0.052, f.detailed ? 16 : 9, 0.19)
      f.rod(
        style === Skoda ? black : chrome,
        side(s, a, height, 0.013),
        side(s, a, height, 0.021),
        0.044,
        f.detailed ? 15 : 9,
        trim
      )
    }
  }
  // The downturned exhaust is visible under the bumper in chase view.
  const exitX = style === Moskvich || style === Aro10 ? 0.369 : -0.374
  f.rod(iron, [exitX, 0.234, p.end - 0.196], [exitX, 0.196, p.end + 0.092], 0.023, 9, 0.246)
  f.rod(black, [exitX, 0.196, p.end + 0.091], [exitX, 0.195, p.end + 0.097], 0.018, 8, 0.048)
}
