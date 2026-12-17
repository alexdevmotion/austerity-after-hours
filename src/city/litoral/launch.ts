import { coast } from '../../litoral.ts'
import { type Batch, surface, type Vec } from '../batch.ts'
import { art } from './paint.ts'
import { lathe } from './shape.ts'
import { azure, blue, buoy, cocoa, coral, navy, pennants, sand, white, yellow } from './props.ts'

// Both counters face the shore path to the west. Space behind the ledge
// stays open for a standing attendant and the side access to their station.
function counter(g: Batch, b: Batch, v: number) {
  g.surface = surface.wood
  g.box(0, 0.468, v, 2.351, 0.907, 0.572, azure)
  g.solid(0, v, 2.395, 0.652, 1.027)
  g.pool(0, v, 3, 1.107)
  g.surface = b.surface = surface.canvas
  g.box(0, 0.954, v, 2.502, 0.105, 0.718, white, true)
  g.box(0, 0.938, v + 0.361, 2.507, 0.082, 0.031, coral)
  g.panel(0, 0.687, v + 0.295, 2.173, 0.293, art.excursions)
  for (const s of [-1, 1]) {
    g.box(s * 1.142, 0.498, v + 0.293, 0.065, 0.818, 0.043, white)
    for (let j = 0; j < 3; j++) b.box(s * 1.146, 0.146 + j * 0.072, v + 0.317, 0.069, 0.037, 0.021, coral)
  }
  // Three swimming badges in a blue display box, beside the booklets.
  b.box(0.323, 1.076, v - 0.033, 0.369, 0.136, 0.212, navy)
  b.panel(0.323, 1.078, v + 0.079, 0.338, 0.065, art.swimming)
  for (const x of [0.211, 0.323, 0.435]) {
    lathe(
      b,
      x,
      v - 0.033,
      [
        [1.143, 0.047],
        [1.159, 0.047],
        [1.159, 0.035],
      ],
      yellow,
      8
    )
    lathe(
      b,
      x,
      v - 0.033,
      [
        [1.159, 0.035],
        [1.159, 0],
      ],
      azure,
      8
    )
    for (const z of [-0.012, 0.012]) b.box(x, 1.161, v - 0.033 + z, 0.047, 0.003, 0.008, white)
  }
  // Carbon copy tickets, a stack of swimming course booklets, a blue biro.
  b.box(-0.791, 1.051, v - 0.02, 0.301, 0.083, 0.176, 0xd54732)
  b.quad(
    [-0.946, 1.095, v + 0.073],
    [-0.642, 1.095, v + 0.073],
    [-0.642, 1.095, v - 0.106],
    [-0.946, 1.095, v - 0.106],
    white,
    art.carnet
  )
  b.box(-0.367, 1.018, v - 0.067, 0.277, 0.021, 0.387, 0x684433)
  b.box(-0.368, 1.032, v - 0.061, 0.248, 0.01, 0.342, 0xffddb4)
  for (let n = 0; n < 6; n++) b.box(-0.372, 1.038, v - 0.15 + n * 0.036, 0.191, 0.002, 0.003, 0x957664)
  b.strut([-0.511, 1.049, v - 0.194], [-0.404, 1.048, v - 0.061], 0.007, blue)
  for (let n = 0; n < 3; n++) {
    const x = 0.614 + n * 0.121
    b.box(x, 1.041, v - 0.028, 0.104, 0.067, 0.202, [yellow, 0x69bec2, 0xf09177][n])
    b.box(x, 1.076, v + 0.014, 0.102, 0.008, 0.052, 0xffefd7)
  }
}

export function lakeLaunch(g: Batch, b: Batch) {
  counter(g, b, 5.25)
  g.panel(0, 2.342, 3.456, 2.196, 0.407, art.regatta)
  g.panel(2.455, 0.683, 4.971, 1.981, 0.322, art.swimming)
  g.panel(-2.455, 0.683, 4.971, 1.981, 0.322, art.btt)
  b.panel(-2.455, 1.831, 3.438, 0.601, 1.115, art.poster(3))
  b.box(2.455, 2.079, 3.514, 0.088, 0.149, 0.153, cocoa)
  buoy(b, 2.455, 1.712, 3.534, 0.432, true)
}

// Two tapered sculls in a wall rack, their blades dipped in club colours.
function sculls(b: Batch, x: number, z: number) {
  for (const s of [-1, 1]) {
    const p = (y: number, r: number): Vec => [x + s * (0.144 + 0.093 * (y - 1.6)) + r, y, z]
    b.strut(p(0.182, 0), p(1.751, 0), 0.029, cocoa)
    b.strut(p(0.19, 0), p(0.453, 0), 0.034, sand)
    const profile = [
      [1.66, 0.047],
      [1.832, 0.098],
      [2.208, 0.113],
      [2.289, 0.111],
      [2.462, 0.103],
    ]
    for (let i = 1; i < profile.length; i++) {
      const [a, u] = profile[i - 1],
        [c, v] = profile[i]
      b.quad(p(a, -u), p(a, u), p(c, v), p(c, -v), [0, white, white, coral, blue][i])
    }
  }
  for (const y of [0.191, 1.581]) b.box(x, y, z + 0.045, 0.623, 0.059, 0.129, 0x985737)
}

export function seaLaunch(g: Batch, b: Batch) {
  const { seaDesk, sailor } = coast
  const x = (seaDesk.x + sailor.x) * 0.5
  for (const q of [g, b]) q.frame(x, seaDesk.z, seaDesk.yaw)
  counter(g, b, 0)
  g.pool(0, -0.741, 6.372, 4.217)
  // The side openings admit staff from the sand. The camera clears
  // both the pitched awning and the scalloped lower edge of the valance.
  g.surface = surface.wood
  g.box(0, 0.024, -0.533, 4.882, 0.048, 3.285, 0xad8156)
  g.surface = surface.vertical
  g.box(0, 1.394, -2.083, 4.481, 2.791, 0.159, blue)
  g.solid(0, -2.083, 4.481, 0.159, 2.791)
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    const u = s * 2.174
    for (const z of [-1.942, 0.186]) {
      g.box(u, 1.419, z, 0.157, 2.823, 0.153, white)
      if (z > 0) g.solid(u, z, 0.171, 0.171, 2.839)
    }
    g.box(u, 1.416, -1.602, 0.106, 2.618, 0.832, azure)
    g.solid(u, -1.6, 0.122, 0.907, 2.692)
    g.strut([u, 2.117, 0.18], [u, 2.737, 0.867], 0.073, white)
    for (let j = 0; j < 7; j++) b.box(u + s * 0.061, 0.36 + j * 0.299, -1.601, 0.051, 0.056, 0.806, white)
    g.box(s * 1.684, 1.374, 0.086, 0.854, 2.638, 0.063, s > 0 ? blue : coral)
    g.solid(s * 1.684, 0.086, 0.877, 0.192, 2.663)
    g.box(1.283 * s, 1.37, 0.147, 0.072, 2.651, 0.099, white)
    g.box(u, 2.71, -0.684, 0.133, 0.164, 3.329, blue, true)
    for (const y of [0.168, 2.585]) g.box(s * 1.69, y, 0.147, 0.929, 0.114, 0.092, white)
    g.panel(s * 1.643, 1.492, -1.983, 0.786, 1.598, art.poster(s > 0 ? 1 : 3))
  }
  g.panel(0, 1.36, -1.985, 2.178, 2.436, art.glass(2))
  g.box(0, 2.353, -1.907, 2.228, 0.435, 0.076, navy)
  g.panel(0, 2.353, -1.854, 2.176, 0.399, art.btt)
  g.panel(-1.707, 2.154, 0.128, 0.825, 0.245, art.lifeguard)
  b.box(-1.701, 1.777, 0.171, 0.066, 0.152, 0.162, cocoa)
  buoy(b, -1.701, 1.431, 0.224, 0.377, true)
  b.box(-1.692, 0.599, 0.218, 0.622, 0.468, 0.206, white)
  for (const t of [0, 1])
    b.panel(-1.692, 0.601, 0.332 + t * 0.002, t ? 0.081 : 0.311, t ? 0.311 : 0.081, undefined, coral)
  sculls(b, 1.703, 0.156)
  g.box(0, 2.831, -0.692, 5.363, 0.144, 3.54, white, true)
  g.overhang(0, 3.045, -0.581, 5.463, 0.926, 3.741)
  for (let i = 0; i < 15; i++) {
    const u = (i - 7) * 0.362,
      tint = i % 2 ? white : coral
    g.quad(
      [u - 0.181, 2.809, 1.172],
      [u + 0.181, 2.809, 1.172],
      [u + 0.181, 3.377, -2.45],
      [u - 0.181, 3.377, -2.45],
      tint
    )
    const hem: Vec = [u, 2.586, 1.172]
    g.panel(u, 2.742, 1.172, 0.362, 0.134, undefined, tint)
    g.quad(hem, hem, [u + 0.181, 2.675, 1.172], [u - 0.181, 2.675, 1.172], tint)
  }
  g.box(0, 3.291, -2.359, 5.427, 0.172, 0.177, coral, true)
  for (const s of [-1, 1]) {
    g.strut([s * 2.632, 2.839, -2.383], [s * 2.632, 3.252, -2.392], 0.056, white)
    g.strut([s * 2.697, 2.755, 1.159], [s * 2.697, 3.369, -2.436], 0.049, white)
    g.box(s * 2.169, 3.927, -1.947, 0.066, 2.757, 0.063, white)
  }
  g.box(0, 3.118, 1.215, 3.715, 0.763, 0.108, navy, true)
  g.panel(0, 3.118, 1.282, 3.64, 0.681, art.regatta)
  g.box(0, 2.714, 0.338, 1.492, 0.071, 0.153, navy)
  b.surface = surface.light
  b.box(0, 2.668, 0.335, 1.361, 0.042, 0.087, white, true)
  b.surface = surface.canvas
  pennants(g, [-2.169, 4.377, -1.947], [2.169, 4.377, -1.947], 0.361)
  g.surface = surface.fabric
  g.quad([-2.14, 4.497, -1.927], [-0.823, 4.406, -1.875], [-0.81, 5.15, -1.882], [-2.14, 5.259, -1.927], yellow)
  g.surface = surface.canvas
  // The trade name and life-saving service are also legible from a boat.
  g.frame(x + 2.17, seaDesk.z, sailor.yaw)
  g.box(0, 2.045, 0.007, 3.768, 1.006, 0.095, white, true)
  g.panel(0, 2.045, 0.071, 3.626, 0.872, art.lifeguard)
  g.box(0, 1.042, 0.007, 3.688, 0.579, 0.092, navy)
  g.panel(0, 1.042, 0.064, 3.631, 0.523, art.excursions)
  for (const s of [-1, 1]) g.box(2.145 * s, 1.435, -0.081, 0.077, 2.742, 0.135, white)
}
