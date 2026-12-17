import { Aro10, Dacia1100, Dacia1310, Estafette, Maluch, Moskvich, Tourist, Skoda, vehicles } from '../../fleet.ts'
import { black, chrome, iron, ivory, tau, trim, tube, type Coach } from './fabrication.ts'
import type { instruments } from './instruments.ts'

const tobacco = 0x613c27,
  alloy = 0xb6b1a3,
  tan = 0xa98d62,
  green = 0x354941
const wheelTint = (id: number) =>
  id === Tourist ? ivory : id === Moskvich ? 0x4c3021 : id === Dacia1100 ? 0x263230 : 0x202327
export function classicWheel(f: Coach, style: number) {
  const cream = style === Tourist
  const vintage = cream || style === Moskvich || style === Dacia1100
  const utility = style === Estafette || style === Aro10
  const color = wheelTint(style)
  const thickness = vintage ? 0.012 : 0.015
  f.grid(
    color,
    76,
    10,
    (u, v) => {
      const a = tau * u,
        b = tau * v,
        r = 0.163 + thickness * Math.cos(b)
      return [r * Math.cos(a), r * Math.sin(a), thickness * Math.sin(b)]
    },
    vintage ? 0.206 : 0.082,
    (u, v) => 0.966 + 0.034 * Math.cos(21 * u + 15 * v)
  )
  const spoke =
    style === Aro10
      ? [-0.24, Math.PI + 0.24, -Math.PI / 2]
      : style === Maluch
        ? [0, Math.PI]
        : style === Estafette
          ? [-0.41, Math.PI + 0.41]
          : [-0.133, Math.PI + 0.133]
  for (const a of spoke) {
    const c = Math.cos(a),
      s = Math.sin(a)
    const broad = style === Aro10 || style === Skoda || style === Dacia1310
    const width = broad ? 0.044 : vintage ? 0.018 : 0.029
    f.grid(
      color,
      9,
      10,
      (u, v) => {
        const x = 0.018 + u * 0.145,
          y = width * (1 - u * 0.588) * Math.cos(tau * v)
        return [x * c - y * s, x * s + y * c, 0.011 * Math.sin(tau * v) - 0.011 * (1 - u)]
      },
      vintage ? 0.235 : 0.081
    )
    if (vintage || style === Maluch) {
      f.rod(chrome, [0.043 * c, 0.043 * s, -0.001], [0.144 * c, 0.144 * s, 0.011], 0.0045, 7, trim)
      if (style === Maluch)
        for (let i = 0; i < 4; i++) {
          const d = 0.067 + i * 0.019
          f.rod(black, [d * c, d * s, 0], [d * c, d * s, 0.012], 0.0048, 7)
        }
    }
  }
  if (style === Moskvich || style === Dacia1100) {
    // Half-ring horn release on the early cars.
    f.grid(
      chrome,
      49,
      6,
      (u, v) => {
        const a = Math.PI + u * Math.PI,
          r = 0.103 + 0.0039 * Math.cos(tau * v)
        return [r * Math.cos(a), r * Math.sin(a) - 0.012, 0.014 + 0.0039 * Math.sin(tau * v)]
      },
      trim
    )
  }
  if (style === Dacia1310) {
    // Moulded two-spoke wheel with a soft centre pad and an inset enamel shield.
    f.bezel(black, 0, 0, -0.035, 0.146, 0.074, 0.056, 0.018, 0.055)
    f.bezel(0x2d3034, 0, 0, 0.019, 0.129, 0.063, 0.006, 0.014, 0.081)
    for (const [k, d, colour] of [
      [1, 0.0254, 0xcac7b7],
      [0.853, 0.0258, 0x193046],
    ]) {
      f.panel(
        colour,
        [
          [-0.015 * k, 0.019 * k, d],
          [0.015 * k, 0.019 * k, d],
          [0.013 * k, -0.008 * k, d],
          [0, -0.021 * k, d],
          [-0.013 * k, -0.008 * k, d],
        ],
        0.139
      )
    }
    f.box(alloy, 0, 0.01, 0.0262, 0.022, 0.004, 0.0007, 0.229)
    tube(
      f,
      0xd4b26e,
      [
        [-0.007, 0.002, 0.0265],
        [0, -0.009, 0.0265],
        [0.006, 0.003, 0.0265],
      ],
      0.0014,
      0.275,
      6
    )
    return
  }
  if (utility || style === Skoda) {
    f.bezel(black, 0, 0, -0.038, utility ? 0.105 : 0.152, 0.073, 0.059, 0.023, 0.069)
    f.bezel(iron, 0, 0, 0.018, 0.063, 0.027, 0.006, 0.006, 0.135)
    for (let i = 0; i < 3; i++) f.box(alloy, (i - 1) * 0.014, 0, 0.025, 0.009, 0.007, 0.002, 0.196)
  } else {
    f.rod(color, [0, 0, -0.035], [0, 0, 0.013], 0.04, 30, 0.13)
    f.rod(chrome, [0, 0, 0.012], [0, 0, 0.018], 0.035, 30, trim)
    f.rod(style === Moskvich || style === Maluch ? 0x7d2316 : green, [0, 0, 0.017], [0, 0, 0.02], 0.031, 30, 0.184)
    if (style === Dacia1100) {
      tube(
        f,
        ivory,
        [
          [-0.015, 0.011, 0.022],
          [0.015, 0.011, 0.022],
          [0.013, -0.005, 0.022],
          [0, -0.016, 0.022],
          [-0.013, -0.005, 0.022],
          [-0.015, 0.011, 0.022],
        ],
        0.0015,
        0.296
      )
    } else
      for (let j = 0; j < 4; j++) {
        const m = (j - 1.5) * 0.007
        f.rod(cream ? tan : ivory, [m - 0.004, -0.009, 0.021], [m + 0.004, 0.009, 0.021], 0.0015, 5, 0.315)
      }
  }
}

export function classicCluster(f: Coach, id: number, x: number, y: number, z: number) {
  const vintage = id === Dacia1100 || id === Moskvich || id === Tourist
  const compact = id === Maluch
  const util = id === Aro10 || id === Estafette
  const shell = id === Tourist ? 0xe6daba : id === Moskvich ? tobacco : id === Dacia1100 ? green : 0x222529
  const r = vintage ? 0.014 : util ? 0.008 : 0.031
  f.bezel(shell, x, y - 0.006, z - 0.144, 0.411, 0.178, 0.143, r, 0.079)
  f.bezel(vintage ? alloy : iron, x, y - 0.005, z - 0.006, 0.369, 0.155, 0.008, r, 0.284)
  f.bezel(0x151719, x, y - 0.005, z + 0.001, 0.361, 0.147, 0.004, r, 0.061)
  f.bezel(shell, x, y + 0.072, z - 0.082, 0.399, 0.018, compact ? 0.11 : 0.123, 0.009, 0.06)
  if (compact) f.rod(black, [x, y, z - 0.065], [x, y, z + 0.009], 0.073, 26, 0.076)
  for (const side of [-1, 1]) {
    const a = x + side * 0.173
    for (const sign of [-1, 1])
      f.rod(chrome, [a, y + 0.054 * sign, z + 0.004], [a, y + 0.054 * sign, z + 0.007], 0.004, 8, 0.312)
    if (id === Aro10 || id === Skoda) {
      for (let i = 0; i < 3; i++)
        f.box(i === 2 ? 0xb04b24 : 0x315045, a, y + (i - 1) * 0.013, z + 0.008, 0.008, 0.007, 0.004, 0.095)
    }
  }
}

export function classicDash(
  f: Coach,
  print: ReturnType<typeof instruments>,
  style: number,
  reach: number,
  shelf: number,
  z: number
) {
  const color =
    style === Tourist
      ? 0xd5c8ae
      : style === Dacia1100
        ? green
        : style === Estafette
          ? 0x90682a
          : style === Moskvich
            ? tobacco
            : style === Aro10
              ? 0x3e4740
              : 0x282a2b
  const bright = style === Tourist || style === Dacia1100 || style === Moskvich
  const ear = shelf - 0.027
  f.bezel(color, 0, ear - 0.058, z + 0.001, 2 * reach - 0.02, 0.149, 0.009, 0.019, 0.086)
  const wheelX = -vehicles[style].seatX
  for (const s of [-1, 1]) {
    const left = wheelX + s * 0.205,
      right = s * (reach - 0.021)
    f.box(
      bright ? alloy : iron,
      (left + right) / 2,
      ear + 0.069,
      z + 0.014,
      Math.abs(right - left),
      0.007,
      0.009,
      0.352
    )
  }
  if (style === Moskvich) {
    // Mahogany veneer with a polished edge.
    for (let i = 0; i < 9; i++)
      f.grid(
        i % 3 === 0 ? 0x835337 : 0x74422a,
        16,
        1,
        (u, v) => [
          u * reach * 1.98 - reach,
          ear + 0.011 + 0.0055 * i + 0.0016 * v + 0.003 * Math.sin(16 * u + i * 0.2),
          z + 0.011,
        ],
        0.113
      )
  }
  if (style === Aro10 || style === Estafette) {
    for (const x of [0.174, 0.496]) f.box(black, x, ear + 0.021, z, 0.033, 0.036, 0.088, 0.049)
    f.rod(iron, [0.177, ear + 0.021, z + 0.047], [0.49, ear + 0.021, z + 0.047], 0.012, 9, 0.23)
    f.rod(black, [0.191, ear + 0.021, z + 0.047], [0.481, ear + 0.021, z + 0.047], 0.015, 9, 0.085)
  }
  for (const s of [-1, 1]) {
    const x = s * (reach - 0.047)
    f.bezel(iron, x, ear - 0.057, z + 0.008, 0.07, 0.101, 0.012, 0.014, 0.14)
    for (let j = 0; j < 6; j++) f.box(black, x, ear - 0.091 + j * 0.013, z + 0.024, 0.053, 0.007, 0.015, 0.062)
  }

  // Each car carries different paperwork. The sprung clip sits clear of the
  // clocks and wheel, at the base of the screen over the passenger shelf.
  const tx = style === Dacia1310
  const a = tx ? 0.018 : wheelX + 0.503,
    y = shelf + (tx ? 0.072 : 0.061),
    depth = z - (tx ? 0.057 : 0.094)
  f.bezel(0xdac6a0, a, y, depth, 0.166, 0.059, 0.005, 0.003, 0.037)
  print.decal('pass', a, y, depth + 0.006, 0.16, 0.055)
  for (const x of [a - 0.07, a + 0.07]) {
    f.box(0x25282a, x, y - (tx ? 0.035 : 0.03), depth, tx ? 0.018 : 0.024, tx ? 0.019 : 0.008, 0.038, 0.11)
    f.box(0x8c8267, x, y - (tx ? 0.03 : 0.023), depth + 0.008, 0.008, 0.021, 0.003, 0.19)
  }
}
