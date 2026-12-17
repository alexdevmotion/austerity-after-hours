import { Aro10, Dacia1100, Estafette, Maluch, Moskvich, Tourist } from '../../fleet.ts'
import type { P } from '../forms.ts'
import type { Markings } from './markings.ts'
import {
  amber,
  black,
  chrome,
  headlight,
  iron,
  mix,
  rubber,
  taillight,
  tau,
  trim,
  tube,
  type Coach,
} from './fabrication.ts'
import { tooling } from './period-fascias.ts'
import type { Profile } from './profiles.ts'

type Tools = ReturnType<typeof tooling>
const bone = 0xe9e5d0,
  ruby = 0xac1813,
  steel = 0x7d8079
const signs = [-1, 1]

/** A grained reflector behind a separate retaining ring. The shader handles
 * head and brake light output independently of the unlit flutes. */
function lamp(t: Tools, x: number, y: number, w: number, h: number, d: number, c = bone, fit = chrome) {
  const { block, f, hi, point } = t
  const head = c === bone,
    coat = head ? headlight : c === ruby ? taillight : 2.25
  const edge = Math.min(0.022, h * 0.13)
  block(fit, x, y, w + 2 * edge, h + 2 * edge, d - 0.005, fit === chrome ? trim : 0.13, edge * 1.35)
  block(c, x, y, w, h, d, coat, edge, 0.015)
  if (!hi) return
  const count = Math.ceil(w / 0.017)
  for (let i = 1; i < count; i++) {
    const at = x + w * (i / count - 0.5)
    f.grid(
      head ? 0xbeb9a3 : c === ruby ? 0x741715 : 0xb34913,
      1,
      1,
      (u, v) => point(at + u * 0.0024, y + (v - 0.5) * (h - edge * 1.9), d + 0.001),
      coat
    )
  }
  f.grid(
    head ? 0xffffe0 : c === ruby ? 0xe54528 : 0xffb032,
    2,
    1,
    (u, v) => point(x + (u - 0.5) * (w - 0.011), y + h * 0.256 + v * h * 0.085, d + 0.0016),
    coat
  )
}

function hornGuards(t: Tools, x: number, y: number) {
  for (const sign of signs) {
    t.block(chrome, x * sign, y, 0.061, 0.182, 0.13, trim, 0.014)
    t.block(rubber, x * sign, y + 0.004, 0.045, 0.177, 0.145, 0.074, 0.016, 0.029)
  }
}

function pitesti(t: Tools) {
  const { f, p, front, block, bright, point, round, badge, bumper, stripe, plate } = t
  const line = bumper(chrome, front ? 0.349 : 0.369, 0.082, p.wide + 0.018, 0.115, 0.261, trim, 0.005)
  stripe(line, steel, 0.245, 0.12, 0.435)
  hornGuards(t, 0.36, front ? 0.365 : 0.385)
  if (front) {
    // Smooth rear-engined nose, with a folded chrome eyebrow below the V.
    for (const s of signs) {
      bright(s * 0.532, 0.588, 0.084, 0.062)
      round(chrome, s * 0.54, 0.445, 0.035, 0.042, trim)
      round(0xf4d597, s * 0.54, 0.445, 0.029, 0.051, 2.4)
      tube(
        f,
        chrome,
        [point(0, 0.577, 0.036), point(s * 0.217, 0.585, 0.033), point(s * 0.361, 0.602, 0.029)],
        0.009,
        trim
      )
      block(steel, s * 0.214, 0.637, 0.319, 0.031, 0.021, trim)
      if (t.hi)
        for (let i = 0; i < 5; i++)
          block(iron, s * (0.1 + i * 0.056), 0.636, 0.028, 0.011, 0.025, 0.205, 0.002, 0.004)
    }
    block(chrome, 0, 0.618, 0.126, 0.071, 0.047, trim, 0.008)
    badge('U.A.P.', 0, 0.618, 0.119, 0.058, 0.049)
    plate(0.362, 0.128)
  } else {
    for (const s of signs) {
      block(chrome, s * 0.494, 0.598, 0.256, 0.097, 0.041, trim, 0.022)
      lamp(t, s * 0.461, 0.599, 0.158, 0.069, 0.052, ruby, black)
      lamp(t, s * 0.579, 0.599, 0.058, 0.067, 0.051, amber, iron)
      round(ruby, s * 0.596, 0.466, 0.024, 0.026, taillight)
    }
    block(black, 0, 0.671, 0.283, 0.052, 0.017, 0.081)
    badge('DACIA   1100', 0, 0.671, 0.274, 0.046, 0.019)
    plate(0.51, 0.033)
  }
}

function cargo(t: Tools) {
  const { p, f, front, point, block, bright, badge, bumper, stripe, plate, hi } = t
  const line = bumper(chrome, 0.331, 0.094, p.wide - 0.007, 0.121, 0.245, trim)
  stripe(line, black, 0.49, 0.28, 0.072)
  if (front) {
    // The intake is wider at the bottom. Independent bright ribs wrap
    // out towards the two lamp pods on the curved stamped apron.
    const inset = (u: number, v: number, depth: number): P =>
      point((2 * u - 1) * mix(0.471, 0.376, v), 0.429 + v * 0.328, depth + 0.021 * Math.sin(Math.PI * u))
    f.grid(black, hi ? 16 : 6, 5, (u, v) => inset(u, v, 0.017), 0.046)
    for (let j = 0; j <= 6; j++) {
      const row = j / 6
      f.grid(chrome, hi ? 18 : 6, 1, (u, v) => inset(u, row + (v - 0.5) * 0.043, 0.043), trim)
    }
    for (let i = 0; i <= 6; i++) f.grid(steel, 1, 4, (u, v) => inset(i / 6 + 0.009 * (u - 0.5), v, 0.038), 0.349)
    for (const s of signs) {
      bright(s * 0.594, 0.688, 0.091, 0.078)
      block(iron, s * 0.717, 0.501, 0.132, 0.194, 0.042, 0.091, 0.027)
      lamp(t, s * 0.717, 0.553, 0.108, 0.06, 0.057, amber, black)
      lamp(t, s * 0.717, 0.465, 0.108, 0.077, 0.056, 0xe9dfbd, black)
      for (let j = 0; j < 6; j++) {
        const y = 0.855 + j * 0.022,
          x = 0.196 - j * 0.006
        block(iron, s * x, y, 0.173 - 0.009 * j, 0.012, 0.024, 0.103, 0.004)
        f.box(p.color, s * x, y + 0.008, t.Z(0.026), 0.18 - 0.009 * j, 0.007, 0.01, 0.24)
      }
    }
    block(chrome, 0, 0.917, 0.104, 0.097, 0.034, trim, 0.017)
    badge('D 6', 0, 0.917, 0.091, 0.067, 0.036)
    plate(0.331, 0.129)
  } else {
    for (const s of signs) {
      block(black, s * 0.682, 0.603, 0.111, 0.256, 0.045, 0.1, 0.044)
      lamp(t, s * 0.682, 0.656, 0.082, 0.102, 0.058, amber, black)
      lamp(t, s * 0.682, 0.54, 0.082, 0.1, 0.059, ruby, black)
      for (const y of [0.529, 0.937]) {
        block(iron, s * 0.518, y, 0.111, 0.029, 0.047, 0.287)
        block(chrome, s * 0.56, y, 0.019, 0.062, 0.052, trim, 0.007)
      }
    }
    block(chrome, 0.1, 1.006, 0.166, 0.025, 0.052, trim)
    badge('POȘTA   ROMÂNĂ', 0, 0.531, 0.854, 0.123, 0.017)
    badge('CARTARE   •   06', 0.264, 0.749, 0.349, 0.061, 0.018)
    plate(0.753, 0.021, -0.27, 0.417)
  }
}

function muscel(t: Tools) {
  const { p, f, front, block, point, bright, badge, bumper, stripe, plate, hi } = t
  const bar = bumper(0xe4ddca, 0.446, 0.123, p.wide + 0.004, 0.116, 0.235, 0.206)
  stripe(bar, iron, 0.218, 0.089, 0.18)
  for (const s of signs) {
    block(black, s * 0.544, 0.434, 0.089, 0.158, 0.142, 0.081, 0.021)
    if (hi) block(iron, s * 0.465, 0.374, 0.092, 0.056, 0.082, 0.183)
  }
  if (front) {
    block(black, 0, 0.728, 1.438, 0.286, 0.039, 0.122, 0.014)
    for (let i = -8; i <= 8; i++) block(0x3e4242, i * 0.043, 0.723, 0.013, 0.192, 0.055, 0.111, 0.003, 0.021)
    for (let j = 0; j < 4; j++) block(iron, 0, 0.636 + j * 0.061, 0.755, 0.014, 0.063, 0.186, 0.003, 0.029)
    for (const s of signs) {
      block(0x303334, s * 0.514, 0.73, 0.223, 0.225, 0.065, 0.194)
      bright(s * 0.513, 0.732, 0.083, 0.079)
      lamp(t, s * 0.682, 0.729, 0.066, 0.187, 0.063, amber, black)
    }
    badge('A R O', 0, 0.728, 0.201, 0.077, 0.068)
    plate(0.449, 0.126)
  } else {
    for (const s of signs) {
      block(black, s * 0.62, 0.724, 0.113, 0.291, 0.026, 0.091, 0.01)
      for (const [i, c] of [ruby, 0xeae3bc, amber].entries())
        lamp(t, s * 0.619, 0.63 + 0.092 * i, 0.091, 0.073, 0.042, c, black)
      f.rod(black, point(s * 0.509, 0.531, 0.008), point(s * 0.509, 0.951, 0.008), 0.006, 5)
    }
    badge('10.4', -0.335, 0.888, 0.144, 0.061, 0.02)
    // The covered spare sits on the upper tailgate. It occupies the recess
    // above the bumper and stays inside the same collision envelope.
    const at = 0.167,
      y = 0.912
    t.round(rubber, at, y, 0.31, 0.126, 0.031, 0.313, -0.024)
    t.round(0x22262b, at, y, 0.313, 0.146, 0.082, 0.293, 0.126)
    f.grid(
      0xc9c9b9,
      hi ? 42 : 19,
      1,
      (u, v) =>
        point(at + (0.27 + v * 0.008) * Math.cos(tau * u), y + (0.27 + v * 0.008) * Math.sin(tau * u), 0.149),
      0.111
    )
    badge('4 × 4', at, y, 0.427, 0.159, 0.151)
    badge('A R O', at, y + 0.146, 0.225, 0.081, 0.15)
    plate(0.701, 0.031, -0.342, 0.373)
  }
}

function polski(t: Tools) {
  const { p, front, badge, block, bumper, stripe, plate } = t
  const line = bumper(chrome, 0.281, 0.069, p.wide + 0.008, 0.108, 0.223, trim, 0.006)
  stripe(line, iron, 0.38, 0.122, 0.331)
  if (front) {
    for (const s of signs) {
      lamp(t, s * 0.456, 0.532, 0.162, 0.132, 0.032, bone, black)
      lamp(t, s * 0.453, 0.378, 0.129, 0.052, 0.038, amber, chrome)
    }
    badge('POLSKI FIAT', 0, 0.564, 0.182, 0.043, 0.017)
    plate(0.278, 0.119, 0, 0.441)
  } else {
    for (const s of signs) {
      block(black, s * 0.506, 0.513, 0.156, 0.26, 0.042, 0.09, 0.021)
      lamp(t, s * 0.506, 0.562, 0.124, 0.107, 0.054, ruby, black)
      lamp(t, s * 0.506, 0.444, 0.124, 0.072, 0.054, amber, black)
      for (let i = 0; i < 5; i++) block(iron, s * 0.354, 0.389 + i * 0.042, 0.128, 0.015, 0.024, 0.093)
    }
    badge('126 p', -0.278, 0.639, 0.171, 0.046)
    badge('650 E', 0.277, 0.639, 0.139, 0.041)
    plate(0.501, 0.039, 0, 0.46)
  }
}

function eisenach(t: Tools) {
  const { p, front, block, badge, bumper, stripe, plate, point, f } = t
  const line = bumper(0x262727, 0.348, 0.139, p.wide, 0.121, 0.22, 0.126)
  stripe(line, steel, 0.805, 0.049, 0.39)
  if (front) {
    block(black, 0, 0.59, 1.385, 0.217, 0.019, 0.051, 0.039)
    for (let j = 0; j < 6; j++) block(chrome, 0, 0.508 + 0.034 * j, 0.804, 0.018, 0.041, 0.372, 0.003, 0.024)
    badge('Wartburg', -0.174, 0.582, 0.263, 0.055, 0.046)
    for (const s of signs) {
      lamp(t, s * 0.544, 0.591, 0.227, 0.149, 0.052, bone, chrome)
      lamp(t, s * 0.581, 0.251, 0.134, 0.061, 0.057, 0xf5dfbd, black)
    }
    plate(0.353, 0.128)
  } else {
    for (const s of signs) {
      f.rod(black, point(s * 0.551, 0.755, 0.005), point(s * 0.551, 0.432, 0.005), 0.005, 5)
      block(black, s * 0.645, 0.598, 0.143, 0.286, 0.031, 0.099, 0.025)
      lamp(t, s * 0.645, 0.684, 0.111, 0.074, 0.042, amber, black)
      lamp(t, s * 0.645, 0.567, 0.111, 0.116, 0.043, ruby, black)
    }
    badge('Wartburg', -0.369, 0.711, 0.245, 0.06)
    badge('353 W', 0.387, 0.71, 0.139, 0.049)
    block(chrome, 0, 0.714, 0.206, 0.033, 0.061, trim)
    badge('TOURIST', 0.389, 0.638, 0.196, 0.046)
    plate(0.561, 0.027)
  }
}

function moscow(t: Tools) {
  const { front, p, badge, block, bumper, stripe, plate, point, f } = t
  const line = bumper(chrome, 0.373, 0.09, p.wide + 0.013, 0.119, 0.272, trim, 0.009)
  stripe(line, steel, 0.32, 0.099, 0.398)
  if (front) {
    hornGuards(t, 0.397, 0.37)
    block(black, 0, 0.633, 1.357, 0.234, 0.032, 0.063, 0.034)
    for (let i = -3; i <= 3; i++) block(chrome, 0, 0.634 + i * 0.029, 0.769, 0.01, 0.049, trim, 0.003, 0.02)
    for (const s of signs) {
      lamp(t, s * 0.509, 0.638, 0.204, 0.131, 0.067, bone, chrome)
      lamp(t, s * 0.664, 0.632, 0.042, 0.145, 0.048, amber, chrome)
      block(chrome, s * 0.263, 0.632, 0.009, 0.197, 0.051, trim)
    }
    block(chrome, 0, 0.64, 0.117, 0.125, 0.072, trim, 0.016)
    badge('АЗЛК', 0, 0.641, 0.105, 0.089, 0.074)
    plate(0.354, 0.118)
  } else {
    for (const s of signs) {
      lamp(t, s * 0.486, 0.574, 0.289, 0.078, 0.044, ruby, chrome)
      lamp(t, s * 0.377, 0.573, 0.047, 0.069, 0.048, 0xe3debd, steel)
      // Amber triangles cap the surviving fins of the older 408 pressing.
      const lens: P[] = [
        point(s * 0.625, 0.653, 0.048),
        point(s * 0.694, 0.752, 0.031),
        point(s * 0.704, 0.651, 0.048),
      ]
      f.panel(amber, lens, 2.24)
      tube(f, chrome, [...lens, lens[0]], 0.008, trim)
    }
    badge('Москвич', -0.315, 0.71, 0.259, 0.053)
    badge('412 ИЭ', 0.383, 0.71, 0.139, 0.048)
    plate(0.551, 0.034)
  }
}

function skoda120(t: Tools) {
  const { p, front, block, badge, bumper, stripe, plate, round } = t
  const bar = bumper(0x262729, 0.352, 0.147, p.wide + 0.022, 0.113, 0.263, 0.105)
  stripe(bar, 0x151619, 0.24, 0.128, 0.052)
  if (front) {
    block(black, 0, 0.607, 1.379, 0.203, 0.032, 0.056, 0.022)
    for (let i = 0; i < 7; i++) block(0x404446, 0, 0.531 + i * 0.025, 0.784, 0.01, 0.056, 0.142, 0.003, 0.026)
    for (const s of signs) {
      lamp(t, s * 0.527, 0.609, 0.198, 0.127, 0.055, bone, black)
      lamp(t, s * 0.503, 0.351, 0.175, 0.051, 0.123, amber, black)
    }
    round(chrome, 0, 0.609, 0.054, 0.068, trim)
    round(0x283834, 0, 0.609, 0.049, 0.071, 0.298)
    badge('Š K O D A', 0, 0.608, 0.085, 0.032, 0.073)
    plate(0.357, 0.126)
  } else {
    block(black, 0, 0.614, 1.42, 0.199, 0.024, 0.086, 0.014)
    for (const s of signs) {
      for (const [i, c] of [0xe8dec2, ruby, ruby, amber].entries())
        lamp(t, s * (0.388 + i * 0.087), 0.615, 0.077, 0.124, 0.045, c, black)
      block(chrome, s * 0.402, 0.763, 0.211, 0.051, 0.016, trim)
    }
    badge('Š K O D A', -0.402, 0.762, 0.204, 0.045, 0.019)
    badge('120 L', 0.402, 0.762, 0.201, 0.045, 0.019)
    badge('CS', -0.514, 0.461, 0.129, 0.064, 0.046)
    plate(0.609, 0.049)
  }
}

export function classicFascia(p: Profile, f: Coach, marks: Markings, s: number) {
  const kit = tooling(p, f, marks, s)
  switch (p.style) {
    case Dacia1100:
      return pitesti(kit)
    case Estafette:
      return cargo(kit)
    case Aro10:
      return muscel(kit)
    case Maluch:
      return polski(kit)
    case Tourist:
      return eisenach(kit)
    case Moskvich:
      return moscow(kit)
    default:
      return skoda120(kit)
  }
}
