import { columnStops } from '../../metro-stops.ts'
import { Batch, type Vec } from '../batch.ts'
import { finish, iron, nickel, brass, light, type Lining } from './palette.ts'

function roof(g: Batch, l: Lining) {
  g.surface = finish.louvres
  g.box(0, l.height + 0.103, -8.5, 16.31, 0.206, 97, l.upper, true)
  for (const s of [-1, 1]) g.box(s * 5.396, l.height + 0.103, 48.5, 5.51, 0.206, 17, l.upper, true)
}

function rectPier(g: Batch, l: Lining, z: number) {
  g.surface = finish.marble
  g.box(0, l.height / 2, z, 1.08, l.height, 1.194, l.column)
  g.surface = finish.granite
  g.box(0, 0.097, z, 1.139, 0.194, 1.259, l.base)
  g.box(0, l.height - 0.143, z, 1.183, 0.296, 1.284, l.column, true)
  g.surface = finish.metal
  g.box(0, 0.207, z, 1.124, 0.024, 1.214, l.trim)
}

function strip(g: Batch, x: number, y: number, from: number, to: number, colour: number) {
  const n = Math.ceil((to - from) / 4)
  const d = (to - from) / n
  g.surface = finish.metal
  g.box(x, y + 0.059, (to + from) * 0.5, 0.394, 0.161, to - from, iron, true)
  g.surface = finish.light
  for (let i = 0; i < n; i++) g.box(x, y - 0.05, from + (i + 0.5) * d, 0.274, 0.072, d - 0.134, colour, true)
}

function unirii(g: Batch, l: Lining) {
  roof(g, l)
  for (const z of columnStops) rectPier(g, l, z)
  const y = l.height - 0.14
  // Recessed fluorescent grids are set in a continuous dark ceiling.
  g.surface = finish.metal
  for (let i = -14; i <= 10; i++) g.box(0, y, i * 4, 15.96, 0.233, 0.208, 0x353934, true)
  for (const s of [-1, 1]) {
    for (const x of [1.046, 3.719, 5.616]) g.box(x * s, y, -8.5, 0.132, 0.214, 97, iron, true)
    strip(g, s * 6.811, l.height - 0.157, -57, 57, l.bulb)
    for (let i = -14; i < 10; i++) {
      const z = 4 * i + 2
      const x = s * 2.39
      g.surface = finish.enamel
      g.box(x, y + 0.013, z, 1.665, 0.278, 1.52, 0x202426, true)
      g.surface = finish.light
      g.quad(
        [x - 0.753, y - 0.139, z - 0.643],
        [x + 0.753, y - 0.139, z - 0.643],
        [x + 0.753, y - 0.139, z + 0.643],
        [x - 0.753, y - 0.139, z + 0.643],
        l.bulb
      )
      g.surface = finish.metal
      for (let j = -2; j <= 2; j++) {
        const d = z + j * 0.216
        g.quad(
          [x - 0.77, y - 0.168, d - 0.028],
          [x + 0.77, y - 0.168, d - 0.028],
          [x + 0.77, y - 0.168, d + 0.028],
          [x - 0.77, y - 0.168, d + 0.028],
          iron
        )
      }
      g.box(x, y - 0.162, z, 0.066, 0.073, 1.317, iron, true)
    }
  }
}

function arcade(g: Batch, from: number, to: number, l: Lining) {
  const centre = 0.5 * (from + to)
  const reach = 0.5 * (to - from) - 0.591
  const p = (j: number, x: number, buttress = 0): Vec => [
    x,
    1.842 + (1.126 + buttress) * Math.sin((j * Math.PI) / 14),
    centre + (reach + buttress) * Math.cos((j * Math.PI) / 14),
  ]
  for (let i = 0; i < 14; i++) {
    g.surface = finish.marble
    for (const s of [-1, 1]) {
      const x = s * 0.529
      const a = p(i, x),
        b = p(i + 1, x)
      g.quad(a, b, [x, l.height, b[2]], [x, l.height, a[2]], l.column)
      const u = x + s * 0.037
      g.quad(p(i, u), p(i + 1, u), p(i + 1, u, 0.144), p(i, u, 0.144), i % 2 ? 0xc0ad8e : 0xd9ccb1)
    }
    g.quad(p(i, -0.535), p(i + 1, -0.535), p(i + 1, 0.535), p(i, 0.535), 0xb6a48b)
  }
}

function romana(g: Batch, l: Lining) {
  roof(g, l)
  for (const [i, z] of columnStops.entries()) {
    rectPier(g, l, z)
    if (i) arcade(g, columnStops[i - 1], z, l)
    g.surface = finish.granite
    g.box(0, 1.843, z, 1.148, 0.123, 1.252, 0xbeae91, true)
    g.box(0, 3.173, z, 1.179, 0.092, 1.323, l.base, true)
  }
  g.surface = finish.metal
  for (const s of [-1, 1]) {
    g.box(s * 0.658, 3.337, -12, 0.261, 0.117, 73.63, 0x645343, true)
    strip(g, s * 3.351, l.height - 0.169, -57, 57, l.bulb)
    strip(g, s * 0.883, l.height - 0.156, -56.95, 39.86, l.bulb)
  }
}

/** Universitate opens into a second storey through a broad semicircular
 * cut in the ceiling. The gallery edge is visible from both approaches. */
function university(g: Batch, l: Lining) {
  const y = l.height
  const xLimit = 8.165
  g.surface = finish.louvres
  g.box(0, y + 0.105, -11.095, 2 * xLimit, 0.21, 91.81, l.upper, true)
  for (const z of columnStops) rectPier(g, l, z)
  for (const s of [-1, 1]) {
    strip(g, s * 3.451, y - 0.133, -56.9, 34.832, l.bulb)
    g.surface = finish.metal
    g.box(s * 1.448, y - 0.244, -11.084, 0.159, 0.487, 91.801, nickel, true)
    g.box(s * 1.446, y - 0.131, -11.084, 0.179, 0.116, 91.802, 0x723e31, true)
    for (const u of [4.74, 5.04, 5.67]) g.box(s * u, y - 0.059, -11.063, 0.052, 0.109, 91.79, 0x733727, true)
    for (let j = -7; j <= 4; j++) g.box(s * 4.338, y - 0.086, j * 8, 7.213, 0.201, 0.107, iron, true)
  }
  const front = 34.81
  const radius = 7.594
  const point = (i: number, r: number, h: number): Vec => [
    Math.sin((i * Math.PI) / 30) * r,
    h,
    front + radius - Math.cos((i * Math.PI) / 30) * r,
  ]
  for (let i = -15; i < 15; i++) {
    const s = i < 0 ? -1 : 1
    const a = point(i, radius, y),
      b = point(i + 1, radius, y)
    g.surface = finish.louvres
    g.quad(a, b, [s * xLimit, y, b[2]], [s * xLimit, y, a[2]], l.upper)
    const band = (r: number, h: number, v: number, t: number, colour: number) => {
      g.quad(point(i, r, h), point(i + 1, r, h), point(i + 1, v, t), point(i, v, t), colour)
    }
    g.surface = finish.topaz
    band(radius, 3.583, radius, 5.07, 0xf5ebd6)
    band(radius, 3.583, radius - 0.657, 3.583, 0xd1c9b9)
    band(radius - 0.657, 3.583, radius - 0.657, 5.067, 0xf8f2de)
    band(radius, 5.07, radius - 0.657, 5.067, 0xeee9d9)
    band(radius - 0.669, 3.723, radius - 0.669, 3.779, 0x993c2c)
    g.surface = finish.metal
    band(radius + 0.011, 3.595, radius + 0.011, 3.644, nickel)
    band(radius - 0.108, 5.066, radius - 0.184, 5.158, nickel)
    g.surface = finish.light
    band(radius - 0.108, 3.568, radius - 0.241, 3.568, l.bulb)
  }
  g.surface = finish.marble
  for (const s of [-1, 1]) {
    g.box(s * 7.289, 4.36, 49.691, 0.643, 1.551, 14.611, 0xefe9d7, true)
    g.box(s * 7.921, y + 0.067, 49.701, 0.742, 0.138, 14.621, 0xd9cdb6, true)
    g.box(s * 8.15, 7.481, 45.92, 0.24, 4.941, 22.189, 0xe9dfca)
  }
  g.box(0, 7.416, 57.024, 16.191, 5.023, 0.204, 0xe9dfca)
  g.box(0, 7.416, 34.78, 16.23, 5.013, 0.126, 0xd5c4af)
}

function roundPier(g: Batch, l: Lining, z: number) {
  const section = [
    [0, 0.564, l.base],
    [0.146, 0.564, l.base],
    [0.161, 0.542, brass],
    [1.566, 0.542, 0xcb9b38],
    [1.589, 0.542, brass],
    [l.height - 0.189, 0.542, l.column],
    [l.height - 0.112, 0.661, 0x62615a],
    [l.height, 0.661, iron],
  ]
  g.surface = finish.topaz
  for (let i = 1; i < section.length; i++) {
    const point = (j: number, k: number): Vec => [
      section[k][1] * Math.cos((j * Math.PI) / 9),
      section[k][0],
      z + section[k][1] * Math.sin((j * Math.PI) / 9),
    ]
    for (let j = 0; j < 18; j++)
      g.quad(point(j, i - 1), point(j + 1, i - 1), point(j + 1, i), point(j, i), section[i][2])
  }
}

function footbridge(g: Batch, z: number) {
  // The ochre balconies stop at the retaining walls. There is a gap
  // through the brass parapet to see the walkway lit from above.
  const pt = (i: number, s: number, h: number, w = 0): Vec => {
    const f = i / 11
    return [8.14 * f, h + 0.307 * (1 - f * f), z + s * (1.683 + f * f * 1.634 + w)]
  }
  for (let i = -11; i < 11; i++) {
    g.surface = finish.enamel
    g.quad(pt(i, -1, 3.047), pt(i + 1, -1, 3.047), pt(i + 1, 1, 3.047), pt(i, 1, 3.047), 0x897254)
    for (const s of [-1, 1]) {
      const strip = (a: number, b: number, w: number, d: number, tint: number) => {
        g.quad(pt(i, s, a, w), pt(i + 1, s, a, w), pt(i + 1, s, b, d), pt(i, s, b, d), tint)
      }
      g.surface = finish.topaz
      strip(3.043, 3.728, 0.003, 0.003, 0xe3ad45)
      strip(3.731, 3.784, 0.002, -0.128, 0xc79540)
      strip(3.958, 4.463, 0.002, 0.034, 0xe5b754)
      strip(3.773, 3.962, -0.179, -0.179, 0x64563d)
      g.surface = finish.brass
      strip(4.459, 4.514, 0.044, 0.044, brass)
      strip(3.773, 3.809, -0.121, -0.121, brass)
      if (i % 2 === 0) g.strut(pt(i, s, 3.741), pt(i, s, 3.997), 0.031, nickel)
      g.surface = finish.light
      strip(3.032, 3.032, -0.391, -0.24, light)
    }
  }
}

function lantern(g: Batch, x: number, z: number, y: number) {
  g.surface = finish.metal
  const point = (i: number, r: number): Vec => [
    x + Math.cos((i * Math.PI) / 8) * r,
    y - 0.113,
    z + Math.sin((i * Math.PI) / 8) * r,
  ]
  for (let i = 0; i < 16; i++)
    g.quad(point(i, 1.204), point(i + 1, 1.204), point(i + 1, 1.014), point(i, 1.014), nickel)
  g.box(x, y - 0.59, z, 0.036, 1.18, 0.042, iron, true)
  g.box(x, y - 1.621, z, 0.346, 1.118, 0.341, iron, true)
  g.surface = finish.light
  g.box(x, y - 1.629, z, 0.378, 1.022, 0.286, 0xe4f6ff)
  g.box(x, y - 1.629, z, 0.288, 1.022, 0.379, 0xe4f6ff)
  g.surface = finish.metal
  g.box(x, y - 2.177, z, 0.384, 0.069, 0.389, 0x545851, true)
}

function victoriei(g: Batch, l: Lining) {
  roof(g, l)
  for (const z of columnStops) roundPier(g, l, z)
  for (const z of [-16, 24]) footbridge(g, z)
  for (const s of [-1, 1]) {
    for (let i = -13; i <= 9; i += 2) {
      const z = i * 4
      lantern(g, s * 2.148, z, l.height)
      lantern(g, s * 5.923, z, l.height)
    }
    strip(g, s * 7.524, l.height - 0.196, -57, 57, l.bulb)
  }
}

export function galleries(g: Batch, l: Lining, index: number) {
  if (index === 0) unirii(g, l)
  else if (index === 1) university(g, l)
  else if (index === 2) romana(g, l)
  else victoriei(g, l)
}
