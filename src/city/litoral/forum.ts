import { type Batch, surface, type Vec } from '../batch.ts'
import { art } from './paint.ts'
import { azure, bed, blue, cocoa, coral, navy, sand, table, tar, white } from './props.ts'
import { lathe, turn } from './shape.ts'
import type { Place } from './index.ts'

const x = 1014,
  z = 1052,
  front = Math.PI / 2
const alabaster = 0xfceed8,
  shadow = 0x594e46,
  peach = 0xd6a381
const stride = 2.812,
  first = 5.711

function frame(g: Batch) {
  g.frame(x, z, front)
  g.surface = surface.canvas
}

// The hotel is two offset slabs. The sea-facing one loses a room at each
// of the upper four levels. The open mezzanine continues below both.
function upper(g: Batch, b: Batch) {
  frame(g)
  frame(b)
  for (const s of [-1, 1]) {
    const center = s < 0 ? -2.874 : 3.376
    const frontZ = center + 6.46,
      rear = center - 6.46
    const total = s === 1 ? 8 : 7
    for (let n = 0; n < total; n++) {
      const bays = (s === 1 ? 7 : 8) - Math.max(0, n - (s === 1 ? 4 : 2))
      const half = bays * 1.632
      const u = s * (half + 0.479),
        y = first + n * stride
      const top = y + stride
      const w = 2 * half
      g.box(u, y + 1.548, center, w, 2.788, 12.636, shadow)
      g.box(u, y + 0.112, center, w + 2.238, 0.305, 16.912, alabaster, true)
      g.box(u, y + 0.416, frontZ + 1.709, w + 2.194, 0.665, 0.149, alabaster)
      g.box(u, y + 0.84, frontZ + 1.694, w + 2.122, 0.185, 0.125, 0xcbbb9e, true)
      g.box(u, y + 0.419, rear - 1.719, w + 2.194, 0.648, 0.162, alabaster)
      g.box(u + s * (half + 1.011), y + 0.481, center, 0.184, 0.727, 16.882, alabaster)
      g.box(u - s * (half + 1.022), y + 0.451, center, 0.16, 0.71, 16.871, alabaster)
      for (let j = 0; j < bays; j++) {
        const a = u + (j - (bays - 1) * 0.5) * 3.264,
          seed = (j * 31 + n * 13 + 2 * s + 43) % 17
        const pane = seed < 5 ? 1 : seed < 12 ? 0 : 2
        g.panel(a, y + 1.461, frontZ - 0.122, 3.151, 2.461, art.glass(pane), 0xdeceb1)
        g.panel(a, y + 1.466, rear + 0.111, 3.119, 2.473, art.glass((pane + 1) % 3), 0xc4bda9)
        b.box(a - 1.568, y + 1.451, frontZ + 0.356, 0.098, 2.735, 1.395, 0xdac6a7)
        b.box(a - 1.568, y + 1.46, rear - 0.101, 0.115, 2.691, 0.465, sand)
        b.box(a, y + 1.121, frontZ + 1.728, 3.266, 0.061, 0.092, 0x775948, true)
        b.box(a - 1.489, y + 0.937, frontZ + 1.729, 0.052, 0.553, 0.06, 0x584735)
        if (seed === 4 || seed === 7) {
          b.surface = surface.fabric
          b.panel(a + 0.47, y + 0.764, frontZ + 1.805, 0.881, 0.868, art.towel(seed % 2), white)
          b.surface = surface.canvas
        }
      }
      const end = u + s * half
      for (const f of [-1, 1]) {
        const endX = f === 1 ? end : u - s * half
        g.box(endX, y + 1.574, center, 0.255, 2.656, 11.284, alabaster)
        b.box(endX + s * f * 0.159, y + 1.608, center, 0.085, 2.519, 0.83, peach)
      }
      if (n === total - 1) {
        g.box(u, top, center, w + 2.377, 0.454, 16.897, alabaster, true)
        g.box(u, top + 0.443, center, w + 0.531, 0.482, 15.863, 0xddcdb4)
      } else {
        const setback = n >= (s === 1 ? 4 : 2)
        if (setback) g.box(end - s * 0.891, top + 0.237, center, 3.941, 0.654, 15.846, 0xf7ebd8, true)
      }
    }
  }
  g.box(0, 16.668, 0, 2.41, 26.326, 13.255, alabaster, true)
  g.box(0, 18.272, 6.943, 2.534, 23.434, 0.968, alabaster, true)
  g.box(0, 18.422, 7.44, 1.74, 22.882, 0.144, 0xb0836c, true)
  for (let n = 0; n < 8; n++) {
    const y = first + n * stride
    g.panel(0, y + 1.604, 7.529, 1.428, 1.86, art.glass(2))
    g.box(0, y + 2.398, 7.657, 1.988, 0.147, 0.479, alabaster, true)
  }
  g.box(3.82, 29.692, 1.958, 8.886, 2.967, 9.41, alabaster)
  g.box(3.82, 31.143, 1.958, 9.091, 0.232, 9.647, sand, true)
  g.box(2.49, 31.6, 2.17, 4.339, 0.789, 4.263, alabaster)
  // Freestanding cut letters on a pair of steel stringers.
  for (const s of [-1, 1]) {
    const a = 4.46,
      y = 29.655,
      l = s > 0 ? 11.197 : -5.366
    g.frame(x + l, z - a, s * front)
    for (const i of [-5.28, -2.62, 0, 2.62, 5.28]) g.box(i, y - 0.209, 0, 0.098, 2.986, 0.112, navy)
    for (const d of [-0.708, 0.688]) g.box(0, y + d, 0.007, 12.151, 0.079, 0.134, tar)
    g.panel(0.094, y - 0.075, 0.101, 13.413, 2.694, art.forum, 0x492422)
    g.panel(0, y, 0.19, 13.417, 2.693, art.forum)
  }
}

function roomService(b: Batch) {
  // The cash book, room tags, Bakelite phone and spring bell sit on the
  // counter lip, visible to a guest approaching from the sea.
  b.surface = surface.canvas
  lathe(
    b,
    0.614,
    2.246,
    [
      [1.088, 0.114],
      [1.113, 0.116],
      [1.114, 0.089],
      [1.171, 0.072],
      [1.193, 0.046],
      [1.197, 0],
    ],
    0xd29b48,
    12
  )
  lathe(
    b,
    0.614,
    2.246,
    [
      [1.191, 0.012],
      [1.214, 0.014],
      [1.217, 0.028],
      [1.227, 0.026],
      [1.227, 0],
    ],
    tar,
    7
  )
  const phone = 0x284344
  b.box(-0.987, 1.129, 2.162, 0.446, 0.09, 0.289, phone)
  b.box(-0.987, 1.182, 2.073, 0.414, 0.106, 0.114, phone)
  for (const s of [-1, 1]) {
    b.box(-0.987 + s * 0.167, 1.228, 2.071, 0.102, 0.107, 0.158, tar)
    b.strut([-0.987 + s * 0.172, 1.284, 2.064], [-0.987, 1.303, 2.064], 0.032, tar)
  }
  lathe(
    b,
    -0.987,
    2.216,
    [
      [1.173, 0.082],
      [1.185, 0.08],
      [1.185, 0],
    ],
    sand,
    14
  )
  for (let i = 0; i < 10; i++) {
    const a = (turn * i) / 11
    b.box(-0.987 + 0.059 * Math.cos(a), 1.187, 2.216 + 0.059 * Math.sin(a), 0.019, 0.005, 0.019, tar)
  }
  for (let i = 0; i < 8; i++) {
    const x = -1.195 - i * 0.033,
      y = 1.179 - 0.024 * (i % 2)
    b.strut([x, y, 2.079], [x - 0.033, y + (i % 2 ? 0.024 : -0.024), 2.079], 0.009, tar)
  }
  for (const s of [-1, 1]) {
    const x = -0.12 + s * 0.137
    b.box(x, 1.108, 2.112, 0.275, 0.047, 0.35, 0xf5dfb8)
    for (let i = 0; i < 8; i++) b.box(x, 1.133, 2.005 + 0.03 * i, 0.206, 0.002, 0.003, i === 0 ? coral : navy)
  }
  b.strut([0.139, 1.144, 2.062], [0.193, 1.144, 2.293], 0.009, navy)
  b.box(0, 1.212, -1.087, 3.988, 0.654, 0.252, 0x56372a)
  for (const y of [0.943, 1.231, 1.514]) b.box(0, y, -0.941, 3.978, 0.036, 0.115, 0xf7de97)
  for (let i = -6; i <= 6; i++) {
    b.box(0.307 * i, 1.222, -0.936, 0.028, 0.561, 0.087, 0xefbf76)
    if (i === 6 || i === -2 || i === 2) continue
    for (const j of [0, 1]) {
      const x = 0.307 * i + 0.158,
        y = 1.062 + j * 0.304
      if ((i + j) % 3) b.box(x, y, -0.921, 0.225, 0.151, 0.041, j ? white : 0xbacdc1)
      else b.box(x, y, -0.91, 0.083, 0.162, 0.065, 0xc88641)
    }
  }
  // Travellers have put two strapped cases on the upholstered seats.
  for (const s of [-1, 1]) {
    const u = s * 3.747,
      c = s > 0 ? 0xc36838 : 0x344c65
    b.box(u, 1.026, 4.533, 0.846, 0.471, 0.314, c, true)
    for (const h of [-1, 1]) {
      b.box(u + h * 0.249, 1.026, 4.533, 0.073, 0.484, 0.337, 0xe6b574)
      b.box(u + h * 0.104, 1.297, 4.526, 0.031, 0.079, 0.049, tar)
      b.box(u + h * 0.104, 1.113, 4.699, 0.049, 0.043, 0.039, sand)
    }
    b.box(u, 1.331, 4.526, 0.229, 0.027, 0.049, cocoa)
  }
}

function foyer(g: Batch, b: Batch) {
  frame(g)
  frame(b)
  const Y = 5.389
  g.box(0, Y, 0, 58.448, 0.517, 24.313, alabaster, true)
  g.overhang(0, Y, 0, 58.448, 0.522, 24.313)
  g.box(-1.3, 2.07, -5.64, 50.198, 4.139, 8.662, 0xe2c5a1)
  g.solid(-1.3, -5.64, 50.198, 8.662, Y)
  for (const s of [-1, 1]) {
    const u = s * 14.63
    g.box(u, 1.882, 2.454, 18.331, 3.741, 8.621, navy)
    g.solid(u, 2.454, 18.331, 8.62, Y)
    for (let i = 0; i < 6; i++)
      g.panel(u + (i - 2.5) * 2.97, 1.873, 6.798, 2.867, 3.279, art.glass(i === 1 ? 3 : 2))
    for (const c of [-24.813, -19.126, -13.02, -7.588, 7.588, 13.02, 19.126, 24.813]) {
      const zz = s * 9.926
      g.box(c, 2.682, zz, 0.687, 5.364, 0.885, alabaster)
      g.box(c, 0.21, zz, 0.977, 0.421, 1.141, peach)
      g.solid(c, zz, 0.761, 0.916, 5.376)
      g.pool(c, zz, 2.65, 2.48)
      b.box(c + s * 0.371, 2.55, zz, 0.079, 4.197, 0.371, 0xd3be9f)
    }
    for (let i = 0; i < 2; i++) {
      const p = u + (i - 0.5) * 8.68
      bed(g, p, 11.809, 6.264, 1.332)
    }
    for (let i = 0; i < 9; i++) {
      const p = 3.051 * (i + 0.73) * s
      g.panel(p, 1.96, -10.003, 2.977, 3.375, art.glass(i === 4 ? 3 : 2))
    }
    b.box(s * 4.947, 1.972, 3.301, 0.111, 3.921, 8.11, cocoa)
    b.box(s * 4.833, 2.036, 3.435, 0.121, 3.879, 0.306, sand)
    g.solid(s * 4.933, 3.301, 0.176, 8.11, 4.21)
  }
  g.box(0, 4.134, -0.91, 52.345, 0.999, 19.523, alabaster, true)
  g.overhang(0, 4.05, -0.91, 51.439, 1.166, 19.51)
  for (let i = -9; i <= 9; i++) g.panel(i * 2.634, 4.642, 8.869, 2.514, 0.752, art.glass(2))
  g.box(0, 3.871, 11.713, 11.12, 0.374, 7.35, white, true)
  g.overhang(0, 3.871, 11.706, 11.12, 0.374, 7.35)
  g.box(0, 3.96, 15.39, 5.82, 0.972, 0.256, coral, true)
  g.panel(0, 3.942, 15.537, 5.692, 0.875, art.hotel)
  for (const s of [-1, 1]) {
    g.box(s * 4.92, 1.902, 14.4, 0.31, 3.811, 0.394, white)
    g.solid(s * 4.92, 14.4, 0.31, 0.394, 3.811)
    b.panel(s * 3.23, 1.834, -1.272, 1.711, 2.262, art.poster(s > 0 ? 0 : 2))
    b.box(s * 3.768, 0.418, 4.416, 1.32, 0.741, 0.874, peach, true)
    b.box(s * 3.768, 0.851, 4.013, 1.321, 0.412, 0.214, coral)
    g.solid(s * 3.768, 4.416, 1.32, 0.874, 0.94)
  }
  g.box(0, 0.523, 2.112, 4.856, 1.017, 0.749, cocoa)
  g.box(0, 1.041, 2.112, 5.011, 0.092, 0.872, white, true)
  g.solid(0, 2.112, 4.999, 0.862, 1.09)
  b.box(0, 1.96, -1.254, 4.238, 1.756, 0.178, 0x513524)
  b.panel(0, 2.029, -1.158, 3.938, 0.893, art.forum)
  roomService(b)
  for (let i = -6; i <= 6; i++) b.box(i * 0.347, 0.558, 2.506, 0.094, 0.934, 0.049, peach)
  for (const i of [-1, 1]) {
    b.box(i * 1.887, 1.123, 2.142, 0.475, 0.083, 0.339, i < 0 ? blue : coral)
    b.box(i * 1.887, 1.164, 2.13, 0.449, 0.042, 0.32, white)
    b.surface = surface.light
    b.box(i * 1.82, 3.586, 6.166, 0.149, 0.076, 4.82, 0xffdb9c, true)
    b.surface = surface.canvas
  }
  for (const s of [-1, 1]) {
    g.frame(x, z + 27.815 * s, s === 1 ? 0 : Math.PI)
    for (let i = -3; i <= 3; i++) g.panel(i * 2.254, 1.846, 0, 2.226, 3.075, art.glass(i === 0 ? 3 : 2))
    g.solid(0, 0, 15.91, 0.163, 3.41)
    g.box(0, 3.524, 0, 17.355, 0.345, 1.711, alabaster, true)
  }
}

function pavilion(g: Batch, b: Batch) {
  g.frame(1012, 1010, front)
  b.frame(1012, 1010, front)
  g.surface = b.surface = surface.canvas
  g.box(0, 1.726, -1.128, 20.321, 3.431, 20.417, navy)
  g.solid(0, -1.128, 20.321, 20.417, 3.431)
  g.box(0, 3.774, 0.517, 22.97, 0.863, 25.391, alabaster, true)
  g.box(0, 4.739, -1.189, 17.32, 1.136, 15.784, 0x917456)
  g.box(0, 5.287, -1.189, 17.423, 0.2, 16.06, alabaster, true)
  for (let i = -3; i <= 3; i++) g.panel(i * 2.803, 1.677, 9.12, 2.617, 2.904, art.glass(i === 0 ? 3 : 2))
  g.panel(6.408, 3.745, 13.223, 5.018, 0.697, art.cafe)
  for (const s of [-1, 1]) {
    for (const i of [2.432, 6.016, 9.853]) {
      g.box(s * i, 1.73, 12.471, 0.216, 3.48, 0.327, white)
      g.solid(s * i, 12.471, 0.226, 0.343, 3.42)
    }
    table(g, b, s * 6.112, 15.253, azure)
    bed(g, s * 9.851, 14.123, 3.763, 0.866)
  }
  // Coral-coloured return flights on the external terrace stair.
  g.frame(1026, 1011, front)
  g.box(0, 1.952, 0, 1.257, 3.865, 2.65, peach)
  g.solid(0, 0, 7.659, 2.685, 4.466)
  g.box(0, 3.731, -2.04, 3.833, 0.258, 3.371, peach, true)
  for (const s of [-1, 1]) {
    for (const outer of [true, false]) {
      const b = s < 0 ? 0 : 1.829,
        z0 = s * (outer ? 1.361 : 0.131)
      const side = (u: number, y: number): Vec => [s * u, y + b, z0]
      g.quad(side(-3.74, 0.061), side(-2.346, 0.061), side(-2.346, 1.304), side(-3.74, 1.304), peach)
      g.quad(side(-2.346, 0.061), side(0.718, 1.876), side(0.718, 3.119), side(-2.346, 1.304), peach)
      g.quad(side(0.718, 1.876), side(3.744, 1.876), side(3.744, 3.119), side(0.718, 3.119), peach)
      g.strut(side(-2.346, 1.304), side(0.718, 3.119), 0.035, white)
    }
    for (let i = 0; i < 10; i++)
      g.box(
        s * (-2.196 + i * 0.306),
        0.181 * (i + 1) + (s > 0 ? 1.829 : 0),
        s * 0.746,
        0.318,
        0.134,
        1.17,
        0xc6ad96,
        true
      )
    g.box(s * 2.136, 1.853 + (s > 0 ? 1.829 : 0), s * 0.746, 3.024, 0.152, 1.242, sand, true)
    g.box(s * 3.749, 2.511 + (s > 0 ? 1.829 : 0), s * 0.746, 0.061, 1.213, 1.222, peach, true)
  }
}

export function forum(place: Place) {
  place('Hotel Forum / terase', upper, 70, 417)
  place('Hotel Forum / mezanin', foyer, 54)
  place('Hotel Forum / terasa de vară', pavilion, 47)
}
