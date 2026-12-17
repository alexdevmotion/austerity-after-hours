import { coast } from '../../litoral.ts'
import { type Batch, surface, type Vec } from '../batch.ts'
import { art } from './paint.ts'
import { azure, bed, blue, cocoa, coral, navy, pennants, sand, tar, white, yellow } from './props.ts'
import { lathe, slab, turn } from './shape.ts'

function tickets(g: Batch, b: Batch) {
  g.surface = surface.canvas
  g.box(0, 0.487, -1.099, 3.68, 0.948, 0.576, azure)
  g.box(0, 0.994, -1.099, 3.883, 0.108, 0.82, cocoa, true)
  g.solid(0, -1.099, 3.829, 0.819, 1.047)
  g.panel(0, 0.608, -0.803, 2.36, 0.397, art.tickets)
  b.surface = surface.wood
  for (const x of [-1.69, 1.69]) b.box(x, 0.503, -0.786, 0.103, 0.89, 0.053, white)
  for (const y of [0.143, 0.886]) b.box(0, y, -0.789, 3.403, 0.064, 0.043, white)
  for (let i = 0; i < 3; i++) {
    const x = -1.24 + i * 0.394
    b.box(x, 1.068, -1.124, 0.303, 0.041, 0.271, [coral, blue, navy][i])
    b.box(x, 1.094, -1.122, 0.288, 0.013, 0.254, white)
    for (let j = 0; j < 4; j++) slab(b, x, 1.102, -1.19 + j * 0.043, 0.217, 0.007, 0x786458)
    b.strut([x + 0.065, 1.114, -1.202], [x + 0.142, 1.114, -1.014], 0.014, yellow)
  }
  b.box(0.958, 1.153, -1.221, 0.365, 0.216, 0.239, 0x7d8171)
  b.box(0.958, 1.236, -1.114, 0.35, 0.069, 0.042, tar)
  for (let j = 0; j < 5; j++) b.box(0.83 + j * 0.063, 1.252, -1.079, 0.046, 0.039, 0.037, 0xd4b26b)
  b.box(1.47, 1.125, -1.232, 0.189, 0.151, 0.184, white)
  for (let i = 0; i < 5; i++)
    b.strut(
      [1.456, 1.186, -1.23],
      [1.379 + 0.047 * i, 1.316 + 0.039 * (i % 3), -1.207],
      0.011,
      i % 2 ? coral : blue
    )
  g.box(0, 1.403, -4.142, 3.914, 1.933, 0.247, cocoa)
  g.box(0, 1.407, -3.993, 3.737, 1.785, 0.086, 0x432d24)
  for (let i = 0; i < 5; i++) b.box(0, 0.571 + 0.424 * i, -3.898, 3.796, 0.047, 0.143, sand)
  for (let i = 0; i < 11; i++) {
    const x = -1.783 + 0.357 * i
    b.box(x, 1.42, -3.894, 0.039, 1.726, 0.128, sand)
    if (i === 10) continue
    for (let j = 0; j < 4; j++) {
      if ((j + 3 * i) % 7 === 0) continue
      const u = x + 0.164,
        y = 0.738 + j * 0.428
      b.box(u, y, -3.842, 0.211, 0.152, 0.04, 0xd6ac60)
      b.box(u, y + 0.041, -3.814, 0.042, 0.113, 0.017, 0x523621)
      b.box(u, y - 0.074, -3.819, 0.278, 0.047, 0.014, white)
    }
  }
}

export function reception(g: Batch, b: Batch) {
  for (const q of [g, b]) q.frame(coast.desk.x, coast.desk.z)
  g.surface = surface.canvas
  slab(g, 0, 0.051, -1.112, 17.598, 9.832, 0xe3d1ae)
  for (const s of [-1, 1]) {
    const x = s * 5.372
    g.box(x, 1.652, -3.38, 4.48, 3.294, 5.245, white)
    g.solid(x, -3.38, 4.48, 5.245, 3.294)
    g.box(s * 3.114, 1.662, -3.388, 0.136, 3.32, 5.209, blue)
    g.box(x, 0.516, -0.731, 4.557, 0.955, 0.111, azure)
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 1.424
      g.panel(u, 1.886, -0.683, 1.413, 1.789, art.glass(j === s ? 2 : 0))
      b.box(u, 1.017, -0.606, 1.457, 0.114, 0.32, white)
    }
    const ledge = 6.881 * s
    g.strut([ledge - s * 0.22, 0.148, 2.039], [ledge + s * 0.6, 3.36, 2.039], 0.129, white)
    g.strut([ledge - s * 0.22, 0.148, 2.039], [ledge - s * 0.94, 3.36, 2.039], 0.129, white)
    g.box(ledge - s * 0.21, 0.201, 2.039, 0.587, 0.39, 0.62, blue)
    g.solid(ledge, 2.039, 0.71, 0.647, 3.34)
    for (const u of [-2.167, 2.167]) {
      const sign = x + u * 0.64
      b.box(sign, 1.527, -0.546, 0.878, 1.499, 0.093, navy)
      b.panel(sign, 1.527, -0.491, 0.771, 1.38, art.poster((s < 0 ? 0 : 2) + (u < 0 ? 0 : 1)))
    }
    bed(g, x, 0.097, 3.79, 0.843)
    g.box(s * 2.849, 1.669, -3.513, 0.336, 3.337, 4.694, 0xe8c288)
    g.solid(s * 2.849, -3.513, 0.336, 4.694, 3.337)
    g.panel(s * 2.424, 1.884, -4.532, 0.662, 1.356, art.poster(s > 0 ? 3 : 1))
    b.box(s * 2.41, 2.709, -1.483, 0.049, 1.205, 0.045, 0x4b4346)
    b.box(s * 2.41, 2.181, -1.483, 0.513, 0.117, 0.496, 0xffd692, true)
  }
  g.box(0, 1.653, -5.482, 6.17, 3.302, 1.029, sand)
  g.solid(0, -5.482, 6.284, 1.029, 3.302)
  g.box(0, 1.546, -4.566, 4.294, 3.078, 0.522, blue)
  g.solid(0, -4.483, 4.3, 0.86, 3.076)
  g.box(0, 3.334, -1.691, 16.71, 0.288, 9.715, white, true)
  g.overhang(0, 3.405, -1.697, 16.71, 0.478, 9.715)
  g.box(0, 3.431, 3.194, 16.764, 0.274, 0.144, azure, true)
  for (let j = -4; j <= 4; j++) {
    const x = j * 1.854
    for (const s of [-1, 1]) {
      const u = x + s * 0.928
      g.quad([x, 3.536, 3.246], [u, 4.138, 3.246], [u, 3.844, -6.609], [x, 3.545, -6.609], white)
      g.quad(
        [x, 3.536, 3.246],
        [u, 4.138, 3.246],
        [u, 3.522, 3.246],
        [x, 3.522, 3.246],
        s > 0 ? 0x278e9e : 0xf09946
      )
    }
  }
  g.box(0, 3.983, 3.341, 6.37, 1.387, 0.223, navy, true)
  g.panel(0, 3.983, 3.468, 6.183, 1.245, art.btt)
  for (const x of [-2.698, 2.698]) {
    b.box(x, 4.791, 3.327, 0.097, 2.495, 0.102, navy)
    b.strut([x, 5.878, 3.327], [x, 3.62, 1.464], 0.046, navy)
  }
  g.panel(0, 5.326, 3.43, 7.77, 1.228, art.coast)
  g.panel(0, 2.794, -4.291, 3.555, 0.58, art.coast)
  b.surface = surface.light
  for (const z of [-2.014, 0.834]) b.box(0, 3.113, z, 2.442, 0.052, 0.091, 0xfaf2d4, true)
  b.surface = surface.canvas
  for (const s of [-1, 1]) {
    const x = 8.147 * s
    g.box(x, 2.486, 2.934, 0.104, 4.972, 0.101, navy)
    g.solid(x, 2.934, 0.17, 0.17, 4.972)
    pennants(b, [x, 4.972, 2.934], [s * 2.638, 5.896, 3.327], 0.943)
  }
  tickets(g, b)
  for (const s of [-1, 1]) {
    g.frame(coast.desk.x + s * 7.634, coast.desk.z - 3.298, (s * Math.PI) / 2)
    for (const x of [-1.373, 1.373]) g.panel(x, 1.726, 0.014, 1.598, 2.302, art.glass(x * s > 0 ? 3 : 0))
  }
  g.frame(coast.desk.x, coast.desk.z - 6.02, Math.PI)
  for (let i = -4; i <= 4; i++) g.panel(i * 1.62, 1.815, 0.019, 1.46, 1.683, art.glass(i === -2 ? 3 : 0))
}

export function turntable(g: Batch, x: number, y: number, z: number) {
  g.box(x, y, z, 0.72, 0.125, 0.605, 0x4a4240, true)
  const q = (u: number, v: number): Vec => [x + u, y + 0.066, z + v]
  g.quad(q(-0.279, 0.273), q(0.279, 0.273), q(0.279, -0.273), q(-0.279, -0.273), white, art.deck)
  g.strut([x + 0.216, y + 0.091, z - 0.127], [x + 0.107, y + 0.09, z + 0.06], 0.014, 0xdccbb4)
  lathe(
    g,
    x,
    z,
    [
      [y + 0.068, 0.021],
      [y + 0.1, 0.021],
      [y + 0.101, 0],
    ],
    tar,
    7
  )
}

export function reel(g: Batch, x: number, y: number, z: number) {
  for (let j = 0; j < 12; j++) {
    const p = (k: number, r: number): Vec => [
      x + Math.cos((k * turn) / 12) * r,
      y + Math.sin((k * turn) / 12) * r,
      z,
    ]
    const c: Vec = [x, y, z]
    g.quad(c, c, p(j, 0.174), p(j + 1, 0.174), j % 4 === 0 ? 0x454046 : 0xd9cfaf)
    g.quad(p(j, 0.146), p(j, 0.174), p(j + 1, 0.174), p(j + 1, 0.146), 0xebe6d3)
  }
  g.box(x, y, z + 0.01, 0.048, 0.048, 0.036, tar)
}

export function studio(g: Batch, b: Batch) {
  for (const q of [g, b]) q.frame(coast.radio.x, coast.radio.z)
  g.surface = b.surface = surface.canvas
  g.box(0, 1.531, -4.284, 4.38, 3.067, 0.183, blue)
  g.solid(0, -4.284, 4.38, 0.194, 3.067)
  g.box(0, 0.563, -1.072, 4.384, 1.077, 0.469, coral)
  g.box(0, 1.097, -1.072, 4.579, 0.113, 0.719, sand, true)
  g.solid(0, -1.072, 4.552, 0.721, 1.167)
  g.box(0, 3.066, -1.835, 5.512, 0.264, 5.657, white, true)
  g.overhang(0, 3.066, -1.835, 5.512, 0.264, 5.657)
  g.box(0, 3.206, -1.835, 5.629, 0.102, 5.774, azure, true)
  g.box(0, 3.513, 0.964, 5.461, 1.169, 0.18, navy, true)
  g.panel(0, 3.515, 1.066, 5.35, 1.074, art.radio)
  g.panel(0, 0.584, -0.83, 1.542, 0.406, art.studio)
  for (let i = -7; i <= 7; i++) if (Math.abs(i) > 3) b.box(i * 0.279, 0.566, -0.821, 0.042, 0.963, 0.028, 0xdfa759)
  for (const s of [-1, 1]) {
    const x = s * 2.096
    g.box(x, 0.522, -2.631, 0.181, 1.039, 3.176, azure)
    g.solid(x, -2.631, 0.186, 3.204, 2.98)
    for (const z of [-1.092, -2.611, -4.191]) g.box(x, 1.948, z, 0.103, 2.036, 0.14, white)
    g.box(x, 2.58, -2.686, 0.103, 0.09, 3.353, white)
    g.box(x, 1.042, -2.666, 0.249, 0.107, 3.182, white)
    b.box(s * 1.682, 1.684, -3.839, 0.732, 2.017, 0.612, tar)
    for (const y of [1.32, 2.128]) b.panel(s * 1.682, y, -3.518, 0.623, 0.622, art.grille)
    turntable(b, s * 1.479, 1.19, -1.032)
  }
  b.box(0, 1.837, -3.998, 2.334, 1.271, 0.277, 0xc6bda8)
  for (const x of [-0.583, 0.583]) {
    b.box(x, 1.872, -3.828, 1.04, 1.113, 0.134, 0x36343c)
    for (const s of [-1, 1]) reel(b, x + 0.226 * s, 2.093, -3.741)
    b.box(x, 1.69, -3.712, 0.722, 0.124, 0.05, sand)
    for (let i = -2; i <= 2; i++) b.box(x + i * 0.138, 1.479, -3.719, 0.093, 0.076, 0.031, i === 2 ? coral : white)
  }
  b.box(-0.535, 1.176, -1.062, 0.843, 0.07, 0.513, tar, true)
  for (let j = 0; j < 7; j++) {
    const x = -0.86 + j * 0.111
    b.box(x, 1.223, -1.092, 0.014, 0.026, 0.29, white)
    b.box(x, 1.237, -1.133 + 0.078 * Math.sin(j), 0.073, 0.045, 0.054, j === 6 ? coral : yellow)
  }
  b.strut([0.724, 1.157, -1.12], [0.735, 1.408, -1.126], 0.021, tar)
  b.strut([0.735, 1.408, -1.126], [0.316, 1.518, -1.335], 0.023, tar)
  b.strut([0.386, 1.514, -1.317], [0.231, 1.56, -1.418], 0.059, 0xbfb8aa)
  for (let j = 0; j < 3; j++) b.box(0.336 + 0.037 * j, 1.531, -1.329 + 0.019 * j, 0.018, 0.112, 0.104, 0x454044)
  b.panel(0, 2.687, -4.102, 1.363, 0.352, art.studio)
  // The station fed a wired relay, with a ceramic insulator under the roof.
  g.box(1.917, 3.719, -3.624, 0.098, 1.197, 0.098, tar)
  g.box(1.917, 4.195, -3.624, 0.173, 0.147, 0.162, white)
  b.surface = surface.cable
  b.strut([1.917, 4.192, -3.624], [4.104, 3.913, -0.354], 0.021, tar)
  b.strut([4.104, 3.913, -0.354], [8, 4.171, 6], 0.021, tar)
  b.surface = surface.canvas
  g.frame(coast.radio.x, coast.radio.z - 4.39, Math.PI)
  g.panel(0, 1.78, 0, 3.775, 0.792, art.radio)
}
