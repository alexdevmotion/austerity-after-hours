import { surface, type Vec } from '../../city/batch.ts'
import {
  type Craft,
  enamel,
  steel,
  lit,
  cream,
  charcoal,
  pine,
  scarlet,
  gold,
  cabinet,
  lathe,
  tube,
  ellipsoid,
} from './craft.ts'
import { till } from './market.ts'

const porcelain = 0xf2eddc,
  cherry = 0x9d2939,
  caramel = 0xc68142,
  darkChocolate = 0x47241d
const chrome = 0xb6b9b1,
  pistachio = 0x93b3a5

/** The top of the case is at elbow height. Stack the edible details in
 * layers so they remain recognizable from the conversation camera. */
export function cafeCup(g: Craft, x: number, y: number, z: number) {
  g.surface = enamel
  lathe(
    g,
    x,
    y,
    z,
    [
      [0.068, 0.001],
      [0.117, 0.021],
      [0.115, 0.027],
      [0.058, 0.01],
    ],
    porcelain,
    12
  )
  lathe(
    g,
    x,
    y + 0.01,
    z,
    [
      [0.033, 0],
      [0.041, 0.012],
      [0.056, 0.089],
      [0.05, 0.092],
    ],
    porcelain,
    11
  )
  tube(g, x, y + 0.098, z, 0.049, 0.004, darkChocolate, 11)
  for (const s of [-1, 1])
    g.strut([x + 0.043, y + 0.059 + 0.026 * s, z], [x + 0.084, y + 0.061 + s * 0.012, z], 0.011, porcelain)
  g.strut([x + 0.084, y + 0.048, z], [x + 0.084, y + 0.073, z], 0.011, porcelain)
  g.box(x - 0.078, y + 0.028, z, 0.009, 0.009, 0.159, chrome)
}

function pastry(g: Craft, kind: number, x: number, y: number, z: number) {
  g.surface = enamel
  if (kind === 0) {
    // Amandină. Dark fondant, sponge, a swirl and a shard of chocolate.
    g.box(x, y + 0.046, z, 0.148, 0.085, 0.13, 0x793922)
    g.box(x, y + 0.045, z, 0.149, 0.019, 0.132, darkChocolate)
    g.box(x, y + 0.097, z, 0.154, 0.021, 0.141, 0x482325)
    lathe(
      g,
      x,
      y + 0.11,
      z,
      [
        [0.039, 0],
        [0.036, 0.016],
        [0.025, 0.024],
        [0.027, 0.031],
        [0.01, 0.036],
      ],
      0xba7142,
      7
    )
    g.strut([x - 0.051, y + 0.113, z], [x + 0.01, y + 0.18, z], 0.016, darkChocolate)
  } else if (kind === 1) {
    lathe(
      g,
      x,
      y,
      z,
      [
        [0.054, 0.002],
        [0.072, 0.061],
        [0.066, 0.068],
        [0.073, 0.107],
        [0.046, 0.124],
      ],
      caramel,
      8
    )
    tube(g, x, y + 0.06, z, 0.073, 0.034, porcelain, 8)
    tube(g, x, y + 0.114, z, 0.052, 0.012, cherry, 7)
  } else {
    ellipsoid(g, x, y + 0.055, z, 0.183, 0.092, 0.084, caramel, 7, 3)
    g.box(x, y + 0.053, z, 0.161, 0.019, 0.083, porcelain)
    ellipsoid(g, x, y + 0.095, z, 0.159, 0.035, 0.075, darkChocolate, 7, 3)
  }
}

function coffeeMachine(g: Craft, x: number, z: number) {
  g.surface = steel
  g.box(x, 1.227, z, 0.848, 0.219, 0.565, pine, true)
  g.box(x, 1.527, z - 0.136, 0.775, 0.49, 0.224, chrome, true)
  g.box(x, 1.676, z - 0.026, 0.883, 0.201, 0.441, pine, true)
  for (const a of [-1, 1]) {
    const u = x + a * 0.206
    tube(g, u, 1.5, z + 0.142, 0.071, 0.138, chrome)
    g.strut([u, 1.561, z + 0.18], [u + a * 0.117, 1.551, z + 0.35], 0.031, charcoal)
    cafeCup(g, u, 1.337, z + 0.107)
    g.box(u, 1.69, z + 0.197, 0.152, 0.073, 0.042, cream)
    g.panel(u, 1.69, z + 0.223, 0.097, 0.046, undefined, scarlet)
  }
  g.surface = steel
  for (let i = 0; i < 8; i++) g.box(x + (i - 3.5) * 0.084, 1.337, z + 0.098, 0.032, 0.011, 0.331, chrome)
  for (let i = 0; i < 4; i++) tube(g, x + (i - 1.5) * 0.156, 1.78, z, 0.06, 0.113, porcelain)
}

function sifon(g: Craft, x: number, y: number, z: number, shade: number) {
  lathe(
    g,
    x,
    y,
    z,
    [
      [0.042, 0],
      [0.047, 0.048],
      [0.044, 0.18],
      [0.024, 0.214],
      [0.017, 0.291],
    ],
    shade,
    8
  )
  tube(g, x, y + 0.101, z, 0.0465, 0.076, scarlet, 8)
  tube(g, x, y + 0.292, z, 0.021, 0.013, chrome, 8)
  g.panel(x, y + 0.14, z + 0.048, 0.04, 0.019, undefined, cream)
}

export function dessertCounter(g: Craft) {
  const x = -20.51,
    z = -17.46
  cabinet(g, x, z, 17.63, 0.536, 0.833, cherry)
  g.solid(x, z, 17.63, 0.86, 1.078, 'glass')
  g.surface = steel
  for (let i = 0; i < 10; i++) {
    const u = x + (i - 4.5) * 1.751
    g.box(u - 0.853, 0.788, z + 0.4, 0.04, 0.563, 0.052, chrome)
    g.glass.panel(u, 0.793, z + 0.405, 1.671, 0.514, undefined, 0x8dd3ec)
    g.box(u, 0.56, z, 1.703, 0.043, 0.776, pistachio)
    g.box(u, 0.821, z, 1.697, 0.036, 0.79, chrome)
    g.surface = lit
    for (const y of [0.785, 1.022]) g.box(u, y, z + 0.314, 1.652, 0.019, 0.025, 0xffdb9c)
    g.surface = enamel
    const n = i < 3 ? 2 : i > 7 ? 1 : 0
    // Empty trays are deliberate, especially towards closing time.
    for (let k = 0; k < 2; k++) {
      const row = 0.588 + k * 0.253
      g.box(u, row, z, 1.591, 0.018, 0.699, porcelain)
      for (let j = 0; j < 7; j++) {
        if (i !== 4 && g.random() < 0.54) continue
        pastry(g, n, u + (j - 3) * 0.217, row + 0.011, z + 0.161 + (i % 2) * 0.04)
        if (i === 4 || g.random() < 0.3) pastry(g, n, u + (j - 3) * 0.217, row + 0.011, z - 0.086)
      }
    }
  }
  g.box(x, 1.063, z, 17.741, 0.063, 0.87, cream, true)
  g.box(x, 1.022, z + 0.435, 17.741, 0.028, 0.027, caramel)
  g.signs.ticket(g, 'CASA', -21.92, 1.279, z + 0.451, 0.59, 0.312)
  till(g, -21.91, 1.095, z)
  coffeeMachine(g, -16.37, z)
  cafeCup(g, -19.71, 1.095, -17.178)
  for (const u of [-20.349, -20.061]) {
    lathe(
      g,
      u,
      1.096,
      -17.31,
      [
        [0.078, 0.001],
        [0.142, 0.018],
        [0.121, 0.02],
      ],
      porcelain,
      12
    )
    pastry(g, u < -20.2 ? 0 : 1, u, 1.119, -17.31)
  }
  for (const x of [-14.45, -13.21, -25.114]) {
    for (let i = 0; i < 7; i++)
      sifon(
        g,
        x + ((i % 4) - 0.6) * 0.163,
        1.099,
        z - 0.099 + Math.floor(i / 4) * 0.23,
        i % 3 ? 0xee8124 : 0x679899
      )
  }
  for (const x of [-26.46, -14.5]) {
    cabinet(g, x, -20.61, 8.17, 0.92, 0.794, pine)
    for (let k = 0; k < 3; k++) {
      const y = 1.469 + k * 0.534
      g.box(x, y, -20.834, 7.596, 0.043, 0.451, caramel, true)
      for (let i = 0; i < 6; i++) {
        if (!k || (i + k) % 3 === 0) {
          for (let j = 0; j < 4; j++) {
            lathe(
              g,
              x + 1.211 * (i - 2.5),
              y + 0.026 + 0.018 * j,
              -20.835,
              [
                [0.096, 0],
                [0.147, 0.018],
              ],
              porcelain,
              8
            )
          }
        } else {
          for (let j = 0; j < 4; j++)
            sifon(g, x + 1.212 * (i - 2.5) + j * 0.16, y + 0.03, -20.818, x < -20 ? 0x4c7f84 : 0xee8d29)
        }
      }
    }
  }
}

function chair(g: Craft, x: number, z: number, a: number, colour: number) {
  g.station(x, z, a)
  g.surface = steel
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const seat: Vec = [i * 0.151, 0.456, j * 0.155]
      g.strut([i * 0.214, 0.01, j * 0.208], seat, 0.022, chrome)
      if (j < 0) g.strut(seat, [i * 0.19, 0.865, -0.23], 0.022, chrome)
    }
  g.surface = surface.fabric
  lathe(
    g,
    0,
    0.411,
    0,
    [
      [0.189, 0],
      [0.226, 0.022],
      [0.224, 0.073],
      [0.212, 0.08],
    ],
    colour,
    12
  )
  g.box(0, 0.801, -0.228, 0.437, 0.199, 0.055, colour, true)
  g.solid(0, 0, 0.427, 0.408, 0.832, 'metal')
  g.pool(0, 0, 0.94, 0.938)
  g.reset()
}
function coffeeTable(g: Craft, x: number, z: number, i: number) {
  g.surface = steel
  lathe(
    g,
    x,
    0.024,
    z,
    [
      [0.29, 0.001],
      [0.241, 0.045],
      [0.051, 0.117],
      [0.043, 0.644],
      [0.324, 0.686],
    ],
    chrome,
    10
  )
  g.surface = enamel
  tube(g, x, 0.704, z, 0.558, 0.061, porcelain, 16)
  tube(g, x, 0.742, z, 0.563, 0.014, gold, 16)
  g.solid(x, z, 0.994, 0.921, 0.76, 'metal')
  g.pool(x, z, 1.82, 1.62)
  if (i % 3 !== 0) cafeCup(g, x - 0.24, 0.768, z + 0.07)
  if (i % 3 !== 1) sifon(g, x + 0.272, 0.766, z + 0.042, 0xd66d2a)
  if (i % 3 === 0 || i === 1) {
    lathe(
      g,
      x,
      0.768,
      z,
      [
        [0.06, 0],
        [0.077, 0.089],
        [0.036, 0.156],
        [0.041, 0.211],
      ],
      pine,
      9
    )
    for (let k = -1; k <= 1; k++) {
      const h = 1.129 + (k % 2) * 0.083
      g.strut([x, 0.931, z], [x + 0.105 * k, h, z - 0.04 * k], 0.009, 0x365335)
      ellipsoid(g, x + 0.105 * k, h, z - 0.04 * k, 0.127, 0.106, 0.114, k ? cherry : 0xffae6a, 7, 4)
    }
  }
  for (let k = 0; k < 2; k++) {
    const a = 3.111 * k + i * 0.946 + 0.35
    chair(g, x - 0.928 * Math.sin(a), z - 0.928 * Math.cos(a), a, i % 2 ? pine : cherry)
  }
}
function shade(g: Craft, x: number, z: number) {
  g.surface = steel
  tube(g, x, 0.022, z, 0.037, 3.167, charcoal, 8)
  g.surface = surface.fabric
  const p = (angle: number, r: number, y: number): Vec => [x + r * Math.sin(angle), y, z + r * Math.cos(angle)]
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8,
      b = a + Math.PI / 8,
      tint = k % 2 ? cherry : 0xffddab
    g.quad(p(a, 2.117, 2.468), p(b, 2.117, 2.468), p(b, 0.044, 3.08), p(a, 0.044, 3.08), tint)
    g.quad(p(a, 2.117, 2.269), p(b, 2.117, 2.269), p(b, 2.117, 2.468), p(a, 2.117, 2.468), tint)
    if (k % 2 === 0) g.strut(p(a, 2.106, 2.445), p(a, 0.034, 2.925), 0.027, chrome)
  }
  g.pool(x, z, 4.81, 4.26)
  g.overhang(x, 2.753, z, 3.86, 0.75, 3.86)
}
export function terrace(g: Craft) {
  for (const [i, x] of [-29.25, -25.53, -15.08, -11.16].entries()) {
    coffeeTable(g, x, -14.158, i)
    coffeeTable(g, x, -6.43, i + 4)
    if (i === 0 || i === 2) shade(g, x + 0.309, -6.772)
  }
  for (const x of [-30.67, -25.6, -15.39, -10.96]) {
    g.surface = enamel
    g.mass(x, -3.195, 3.222, 0.521, 0.691, pistachio)
    g.box(x, 0.552, -3.195, 3.287, 0.118, 0.766, porcelain, true)
    g.box(x, 0.611, -3.195, 3.051, 0.037, 0.578, 0x4b2c26)
    for (let j = 0; j < 14; j++) {
      const u = x + (j - 6.5) * 0.212,
        z = -3.19 + Math.sin(j) * 0.141
      const h = 0.676 + g.random() * 0.216
      ellipsoid(g, u, h, z, 0.391, 0.386, 0.327, j % 2 ? 0x2d5647 : 0x425937, 6, 4)
      if (j % 3) ellipsoid(g, u, h + 0.172, z, 0.094, 0.113, 0.11, j % 2 ? scarlet : 0xf7a46d, 6, 3)
    }
    g.pool(x, -3.195, 4.03, 1.521)
  }
}
