import { coast } from '../../litoral.ts'
import { type Batch, surface, type Vec } from '../batch.ts'
import { art } from './paint.ts'
import { azure, bed, blue, coral, navy, sand, table, tar, white } from './props.ts'
import { reel, turntable } from './reception.ts'
import { slab, turn } from './shape.ts'

const ruby = 0xf54336,
  ice = 0x5bddf4,
  lemon = 0xffac27
const colours = [ruby, lemon, ice, 0xff5569]

function booth(g: Batch, b: Batch) {
  g.surface = b.surface = surface.canvas
  g.box(0, 1.632, -13.034, 11.563, 3.226, 0.27, navy)
  g.box(0, 0.582, -9.41, 7.408, 1.049, 0.683, 0x293841)
  g.box(0, 1.118, -9.41, 7.654, 0.111, 0.966, 0xb28762, true)
  g.solid(0, -9.405, 7.644, 0.958, 1.171)
  g.solid(0, -13.034, 11.554, 0.282, 3.278)
  g.box(0, 3.168, -11.002, 10.06, 0.233, 4.193, blue, true)
  g.overhang(0, 3.168, -11.002, 10.06, 0.233, 4.193)
  g.panel(0, 0.629, -9.053, 4.294, 0.835, art.ring)
  g.panel(0, 1.927, -12.848, 3.908, 0.793, art.radio)
  for (const s of [-1, 1]) {
    const x = s * 5.415
    g.box(x, 1.54, -11.073, 1.198, 3.098, 4.139, navy)
    g.solid(x, -11.079, 1.194, 4.164, 3.364)
    for (let i = 0; i < 3; i++) {
      const y = 0.562 + i * 1.013
      const a = s * (5.414 + taper(i))
      g.box(a, y, -8.99, 1.042, 0.998, 0.855, tar, true)
      g.panel(a, y, -8.541, 0.963, 0.955, art.grille)
    }
    for (const z of [-8.932, -9.984]) g.box(s * 4.144, 1.578, z, 0.153, 3.148, 0.146, coral)
    turntable(b, 1.187 * s, 1.239, -9.324)
    b.box(2.772 * s, 1.582, -9.745, 0.969, 0.809, 0.302, 0x695a4c, true)
    for (const j of [-1, 1]) reel(b, 2.77 * s + j * 0.219, 1.737, -9.572)
    b.box(2.773 * s, 1.391, -9.551, 0.813, 0.174, 0.095, tar)
    b.panel(3.606 * s, 1.771, -12.837, 1.19, 2.18, art.poster(s > 0 ? 2 : 1))
  }
  function taper(i: number) {
    return (2 - i) * 0.077
  }
  b.box(0, 1.252, -9.424, 1.111, 0.165, 0.49, 0x57524c, true)
  for (let i = -4; i <= 4; i++)
    b.box(i * 0.106, 1.318, -9.347 + 0.097 * Math.cos(i * 1.97), 0.051, 0.071, 0.104, i === 0 ? coral : white)
  b.box(0, 1.663, -9.425, 0.034, 0.627, 0.041, tar)
  b.strut([0, 1.964, -9.425], [0.36, 1.828, -9.669], 0.031, tar)
  b.strut([0.324, 1.853, -9.642], [0.431, 1.802, -9.763], 0.073, 0xb5b0a7)
}

function rings(g: Batch) {
  // Concentric enamel bands, open to the sky. Each lamp faces the floor,
  // leaving the narrow dark reveals and braces visible in backlight.
  const point = (r: number, i: number, z: number): Vec => [
    Math.cos((i * Math.PI) / 28) * r,
    1.236 + Math.sin((i * Math.PI) / 28) * r,
    z,
  ]
  for (let k = 0; k < 4; k++) {
    const r = 7.141 - 0.454 * k
    const z = -11.023 + 0.113 * k
    for (let j = 0; j < 28; j++) {
      g.surface = surface.canvas
      g.quad(point(r, j, z), point(r, j + 1, z), point(r - 0.203, j + 1, z), point(r - 0.203, j, z), navy)
      g.quad(point(r, j, z), point(r, j, -11.447), point(r, j + 1, -11.447), point(r, j + 1, z), tar)
      g.surface = surface.light
      g.quad(
        point(r - 0.051, j, z + 0.02),
        point(r - 0.051, j + 1, z + 0.02),
        point(r - 0.153, j + 1, z + 0.02),
        point(r - 0.153, j, z + 0.02),
        colours[k]
      )
    }
  }
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    g.box(s * 6.353, 0.667, -11.118, 1.72, 1.334, 1.373, blue)
    g.solid(s * 6.353, -11.118, 1.728, 1.38, 4)
    for (const r of [0, 1, 2])
      g.strut([s * (3.52 + r), 3.094, -11.059], [s * (3.52 + r), 6.951 - 0.774 * r, -11.042], 0.043, tar)
  }
  g.box(0, 4.442, -10.141, 8.35, 1.716, 0.256, 0x26263b, true)
  g.panel(0, 4.453, -9.986, 8.164, 1.611, art.ring)
  g.overhang(0, 5.712, -10.718, 10.6, 4.501, 1.052)
}

function boards(g: Batch) {
  g.surface = surface.canvas
  // Keep the entire mark on the same walking plane.
  slab(g, 0, 0.043, 0, 17.425, 16.547, 0x413b3e)
  const wh = 1.1
  for (let i = -7; i <= 7; i++)
    for (let j = -7; j <= 7; j++) {
      const c = (i + j) % 2 === 0 ? 0xc58560 : 0xe6b77d
      slab(g, i * wh, 0.052, j * wh, wh - 0.026, wh - 0.026, c)
    }
  // Two painted dance circles set into the board deck.
  for (let j = 0; j < 48; j++) {
    const p = (n: number, r: number): Vec => [r * Math.sin((n * turn) / 48), 0.061, r * Math.cos((n * turn) / 48)]
    for (const r of [4.25, 4.461, 6.874])
      g.quad(p(j, r), p(j + 1, r), p(j + 1, r + 0.079), p(j, r + 0.079), r > 6 ? navy : r < 4.4 ? white : 0xb53733)
  }
}
function pylons(g: Batch, b: Batch) {
  for (const s of [-1, 1]) {
    for (const j of [-1, 1]) {
      const x = 9.131 * s,
        z = j * 7.338
      g.box(x, 2.849, z, 0.306, 5.69, 0.319, 0xe4c491)
      g.solid(x, z, 0.429, 0.435, 5.718)
      g.box(x, 3.115, z, 0.372, 0.868, 0.368, coral)
      g.box(x, 5.446, z, 1.331, 0.162, 0.377, navy, true)
      for (let k = -1; k <= 1; k++) {
        g.box(x + k * 0.455, 5.235, z, 0.322, 0.292, 0.444, tar, true)
        g.surface = surface.light
        g.box(x + k * 0.455, 5.142, z - j * 0.217, 0.283, 0.158, 0.04, colours[(k + 3 + s) % 4], true)
        g.surface = surface.canvas
      }
    }
    for (let i = -1; i <= 1; i++) table(g, b, s * 11.795, i * 4.783, i === 0 ? azure : coral)
    bed(g, s * 9.144, 0, 0.892, 4.626)
  }
  for (const s of [-1, 1]) {
    const a = 9.14 * s
    function sag(i: number): Vec {
      const k = i / 20
      return [a * (1 - k) + s * 2.589 * k, 5.69 + 1.173 * k - 0.62 * Math.sin(Math.PI * k), 7.338 - 18.055 * k]
    }
    for (let i = 0; i < 20; i++) {
      const p = sag(i)
      g.strut(p, sag(i + 1), 0.023, tar)
      g.surface = surface.light
      g.box(p[0], p[1] - 0.067, p[2], 0.109, 0.145, 0.116, colours[i % 4], true)
      g.surface = surface.canvas
    }
    const p = sag(20)
    g.strut(p, [p[0], 7.269, -10.896], 0.067, navy)
  }
}

export function ring(g: Batch, b: Batch) {
  for (const q of [g, b]) q.frame(coast.dance.x, coast.dance.z)
  booth(g, b)
  rings(g)
  boards(g)
  pylons(g, b)
  for (const s of [-1, 1]) {
    g.frame(coast.dance.x + s * 13.384, coast.dance.z - 13.62)
    b.frame(coast.dance.x + s * 13.384, coast.dance.z - 13.62)
    g.box(0, 1.493, 0, 4.036, 2.971, 5.812, 0xcf704c)
    g.solid(0, 0, 4.064, 5.816, 2.987)
    g.box(0, 3.056, 0, 4.628, 0.243, 6.424, white, true)
    g.panel(0, 1.643, 2.924, 3.437, 1.684, art.glass(2))
    g.box(0, 0.773, 3.038, 3.834, 0.143, 0.546, white, true)
    g.panel(0, 0.401, 2.95, 2.29, 0.368, s < 0 ? art.drinks : art.ice)
    g.panel(0, 2.729, 2.926, 2.497, 0.442, art.ring)
    b.box(s * 1.196, 1.01, 2.949, 0.531, 0.315, 0.289, sand)
    for (let i = 0; i < 6; i++) b.box(-1.199 + i * 0.187, 0.993, 3.049, 0.132, 0.307, 0.137, i % 2 ? white : azure)
  }
}
