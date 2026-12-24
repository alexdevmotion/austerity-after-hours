import { surface, type Vec } from '../../city/batch.ts'
import {
  type Craft,
  type Update,
  enamel,
  lit,
  cream,
  rust,
  charcoal,
  pine,
  blue,
  scarlet,
  gold,
  cabinet,
  tube,
  lathe,
  ellipsoid,
  halfPi,
  turn,
  neon,
  slab,
  tiles,
  sash,
} from './craft.ts'
import { till } from './market.ts'
import { vapour } from './vapour.ts'
import { dessertCounter, terrace } from './sweetshop.ts'
import { makeSpanner } from '../../models/spanner.ts'

const copper = 0xad733c,
  black = 0x1d3039,
  silver = 0xaea994
const plaster = 0xb9a783,
  umber = 0x6a4838,
  cabernet = 0x8e3545

/** Vasile folds the day's bundle in the centre of a glazed steel kiosk.
 * The display case is built a sheet at a time around the serving hatch. */
function chiosc(g: Craft) {
  const x = -1.52,
    z = -9.61
  g.surface = enamel
  g.mass(x, -12.07, 8.48, 3.54, 0.35, blue, 'metal')
  g.mass(x, z, 8.48, 1.08, 0.563, blue, 'metal')
  g.box(x, 1.031, z + 0.18, 8.66, 0.111, 0.749, 0x979580, true)
  for (const s of [-1, 1]) {
    const xx = x + s * 4.062
    g.mass(xx, -10.65, 0.308, 3.44, 2.658, blue, 'metal')
    g.mass(x + s * 2.589, z + 0.041, 2.92, 2.96, 0.171, black, 'metal')
    g.box(x + s * 2.561, 2.053, z + 0.167, 2.823, 1.839, 0.17, 0x385666)
    for (let i = 0; i < 5; i++) {
      const ux = x + s * 2.554 + (i - 2) * 0.533
      for (let j = 0; j < 3; j++) {
        const y = 1.415 + 0.57 * j
        const n = (i + 5 * j + (s > 0 ? 5 : 1)) % 8
        g.signs.gazette(g, n, ux, y, z + 0.277, 0.492, 0.546)
      }
    }
    for (let j = 0; j <= 3; j++) g.box(x + s * 2.554, 1.128 + 0.568 * j, z + 0.29, 2.761, 0.047, 0.063, copper)
    for (const dx of [-1.4, 0, 1.4]) g.box(x + s * 2.554 + dx, 2.041, z + 0.321, 0.061, 1.888, 0.071, silver)
    g.streetGlass.panel(x + s * 2.554, 2.001, z + 0.363, 2.824, 1.78, undefined, 0xacd4de)
    g.box(x + s * 1.081, 1.954, z + 0.186, 0.134, 2.11, 0.228, blue, true)
    g.box(x + s * 0.893, 1.951, z + 0.113, 0.22, 1.733, 0.036, 0x426576)
    for (let k = 0; k < 4; k++) {
      const px = x + s * (1.448 + k * 0.717)
      for (let j = 0; j < 5; j++) g.box(px + 0.01 * j, 0.36 + j * 0.116, z + 0.3, 0.63, 0.079, 0.077, blue)
    }
    g.station(xx, -10.79, s * halfPi)
    g.box(0, 1.952, 0.164, 2.16, 1.941, 0.058, cream)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        g.signs.gazette(g, (i + j * 3) % 8, -0.753 + 0.5 * i, 1.39 + 0.567 * j, 0.197, 0.482, 0.552)
    g.reset()
    g.surface = enamel
  }
  g.box(x, 1.912, -11.86, 7.785, 1.62, 0.126, umber)
  for (let i = 0; i < 5; i++) {
    const u = x + (i - 2) * 1.528
    g.panel(u, 1.942, -11.793, 1.486, 1.562, undefined, 0x35646a)
    g.box(u, 1.781, -11.671, 1.517, 0.059, 0.342, 0x947754)
    for (let k = 0; k < 2; k++) {
      g.signs.gazette(g, i + k + 2, u + (k - 0.5) * 0.564, 2.139, -11.634, 0.534, 0.646)
      const h = 0.025 * (k * 3 + 1)
      for (let j = 0; j < 3; j++)
        g.box(
          u + (k - 0.5) * 0.609,
          1.324 + h + j * 0.059,
          -11.613,
          0.554,
          0.061,
          0.434,
          j % 2 ? 0xc1b48e : 0xd9d3ba
        )
    }
  }
  g.surface = enamel
  for (let i = 0; i < 6; i++) {
    g.box(x + 0.549 - i * 0.012, 1.139 + i * 0.017, z + 0.277, 0.567, 0.016, 0.41, i % 3 ? 0xd7cfba : cream)
    g.box(x - 0.559 + i * 0.004, 1.154 + i * 0.027, z + 0.247, 0.63, 0.024, 0.52, i % 3 ? 0xe9d691 : cream)
  }
  g.signs.gazette(g, 0, x - 0.602, 1.523, z + 0.28, 0.504, 0.576)
  g.signs.gazette(g, 2, x + 0.585, 1.479, z + 0.26, 0.403, 0.513)
  g.signs.ticket(g, 'BILETE I.T.B.', x, 0.775, z + 0.314, 0.94, 0.327)
  g.sign(19, x, 3.056, z + 0.26, 5.08, 0.503, blue)
  g.box(x, 3.53, -10.66, 9.12, 0.315, 3.67, blue, true)
  slab(g, x, 3.69, -10.48, 9.243, 0.137, 4.27, 0xd5cfb4)
  g.sign(18, x, 4.041, -8.437, 8.44, 0.817, blue)
  neon(g, x, 3.471, -8.817, 6.91, 0xf6e2b2)
  g.pool(x, -8.92, 9.58, 4.114, 0x85764d)
  g.pool(x, -10.622, 10.22, 5.82)
  for (const s of [-1, 1]) {
    g.box(x + s * 3.721, 3.96, -8.87, 0.08, 1.241, 0.08, black, true)
    g.strut([x + s * 3.721, 4.37, -8.916], [x + s * 3.721, 3.81, -10.11], 0.042, black)
  }
  // Papers stacked in alternating bundles, held by a strip of twine.
  for (let k = 0; k < 3; k++) {
    const xx = x - 5.111 + (k % 2) * 0.12,
      z = -9.66 - k * 0.55
    const n = 1 + Math.floor(g.random() * 3)
    for (let j = 0; j < n; j++) {
      const u = xx + j * 0.037,
        h = j * 0.303
      g.box(u, h + 0.151, z, 0.874, 0.3, 0.494, 0xd0bfa5)
      for (let l = 0; l < 7; l++) g.box(u, h + 0.042 + l * 0.039, z + 0.248, 0.871, 0.007, 0.01, 0x786357)
      for (const s of [-1, 1]) {
        g.box(u + s * 0.211, h + 0.153, z, 0.018, 0.315, 0.511, umber)
        g.box(u, h + 0.152, z + s * 0.147, 0.9, 0.311, 0.019, umber)
      }
    }
    g.solid(xx, z, 0.86, 0.452, 0.31 * n, 'wood')
  }
}

function building(g: Craft) {
  // A cream curtain wall spanning the pre-war café and the modern savings office.
  g.surface = surface.stucco
  g.mass(0, -26.44, 65.48, 5.49, 9.717, 0x938776)
  slab(g, 0, 5.043, -17.968, 66.1, 0.393, 17.52, plaster)
  g.box(0, 17.03, -21.54, 65.41, 23.91, 18.79, 0xb19e81, true)
  g.box(0, 29.24, -21.78, 66.82, 0.552, 20.56, 0xc0ad8e, true)
  g.box(-8.81, 30.36, -23.93, 34.41, 1.76, 9.51, 0x8f826e)
  g.overhang(0, 17.11, -21.54, 65.39, 24.04, 18.79)
  for (let k = 0; k < 8; k++) {
    const y = 5.273 + k * 2.96
    g.surface = enamel
    for (let j = 0; j < 21; j++) {
      const x = (j - 10) * 3.086
      const decorative = j < 6 || j > 14,
        litRoom = g.random() < 0.196
      if (decorative) {
        g.surface = surface.stucco
        g.box(x, y + 1.5, -12.04, 2.97, 2.934, 0.18, j % 2 ? plaster : 0xb39c7c)
        sash(g, x, y + 1.557, -11.888, 1.98, 1.679, litRoom)
      } else {
        const w = 2.783
        g.surface = enamel
        g.box(x, y + 0.101, -11.426, 3.093, 0.218, 1.69, plaster, true)
        g.box(x, y + 1.525, -12.11, 3.081, 2.736, 0.19, umber)
        g.windows.add(g, x, y + 1.431, -11.983, w, 2.31, litRoom)
        g.box(x + 0.269, y + 1.481, -11.932, 0.08, 2.339, 0.065, silver)
        g.box(x, y + 2.042, -11.932, w, 0.046, 0.054, silver)
        g.box(x - 1.397, y + 1.426, -11.461, 0.172, 2.861, 1.286, 0x79695d, true)
        for (let l = 0; l < 11; l++) g.box(x + (l - 5) * 0.266, y + 0.695, -10.716, 0.029, 1.089, 0.032, 0x343834)
        g.box(x, y + 1.248, -10.716, 3.084, 0.072, 0.089, 0x413b32)
        if ((j + 2 * k) % 3 === 1) {
          g.box(x - 0.571, y + 0.981, -10.79, 1.19, 0.376, 0.27, 0xad6d43)
          for (let l = -2; l <= 2; l++) {
            g.box(x - 0.57 + l * 0.219, y + 1.16 + g.random() * 0.156, -10.81, 0.259, 0.26, 0.31, 0x3e613e)
            if (l % 2 === 0) g.box(x - 0.57 + l * 0.219, y + 1.398, -10.805, 0.092, 0.147, 0.117, scarlet)
          }
        }
      }
      g.windows.add(g, x, y + 1.64, -30.971, -1.844, 1.651, litRoom)
    }
    for (const x of [-23.08, 23.08]) {
      g.surface = surface.concrete
      g.box(x, y + 0.166, -11.811, 18.96, 0.252, 0.78, 0xd7c9a5, true)
    }
  }
  for (const s of [-1, 1]) {
    g.station(32.75 * s, -21.6, s * halfPi)
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 8; j++) {
        const x = i * 4.216,
          y = 6.839 + 2.966 * j
        g.windows.add(g, x, y, 0.019, 1.986, 1.74, g.random() < 0.13)
        g.box(x, y, 0.04, 0.068, 1.74, 0.049, cream)
      }
    g.box(8.994, 16.91, 0.067, 0.088, 23.32, 0.19, ironGrey)
  }
  g.reset()
  for (let i = -3; i <= 3; i++) {
    const x = i * 10.207
    g.box(x, 29.811, -19, 0.09, 4.32, 0.088, charcoal)
    g.box(x, 31.87, -19, 2.121, 0.122, 0.091, charcoal)
    for (let k = -2; k <= 2; k++) g.box(x + 0.467 * k, 31.924, -19, 0.061, 0.063, 1.121 - 0.168 * k, charcoal)
  }
  // The colonnade takes the weight of the office floors.
  g.surface = surface.marble
  for (const x of [-32.58, -7.96, 2.183, 12.737, 32.58]) {
    g.mass(x, -16.331, 0.479, 5.02, 10.613, plaster)
    g.mass(x, -9.61, 0.64, 5.04, 0.64, 0xd6c6a9)
    g.box(x, 0.822, -9.61, 0.668, 1.61, 0.669, 0x766050)
    g.box(x, 4.474, -9.61, 1.023, 0.688, 0.978, 0xa48d76, true)
    g.pool(x, -9.58, 1.889, 1.821)
  }
  // Thin alley and large theatre bills behind the press kiosk.
  g.mass(-2.87, -18.68, 9.73, 5.05, 5.778, pine)
  for (let i = 0; i < 4; i++) g.poster(i % 2 ? 'theatre' : 'bucuresti', -6.28 + i * 2.247, 2.29, -15.689, 1.769)
  g.reset()
}

const ironGrey = 0x525455
function vitrine(g: Craft, l: number, r: number, z: number, colour: number) {
  const width = r - l,
    x = (r + l) / 2
  g.surface = enamel
  g.mass(x, z, width, 0.531, 0.39, colour)
  g.solid(x, z, width, 0.159, 3.83, 'glass')
  g.box(x, 0.566, z, width, 0.084, 0.504, silver, true)
  g.box(x, 3.79, z, width, 0.776, 0.31, colour, true)
  const count = Math.ceil(width / 2.5),
    w = width / count
  for (let i = 0; i < count; i++) {
    const u = l + w * (i + 0.5)
    g.streetGlass.panel(u, 2.046, z + 0.003, w - 0.06, 2.912, undefined, 0x82c9dc)
    g.box(u + w * 0.5, 2.2, z, 0.085, 3.368, 0.173, colour)
    g.box(u, 2.879, z, w, 0.071, 0.103, colour)
  }
}
function entry(g: Craft, x: number, z: number, colour: number) {
  for (const s of [-1, 1]) {
    const t = x + 1.698 * s
    g.mass(t, z, 0.165, 3.661, 0.289, colour, 'metal')
    g.box(t, 1.433, z + 0.629, 0.09, 2.866, 0.067, colour, true)
    g.box(t, 1.431, z + 0.353, 0.044, 2.86, 0.484, silver, true)
    g.box(t, 1.412, z + 1.022, 0.088, 2.86, 0.066, colour, true)
    for (const y of [0.093, 0.803, 2.847]) g.box(t, y, z + 0.55, 0.094, 0.1, 1.105, colour, true)
    g.box(t - s * 0.059, 1.22, z + 0.957, 0.058, 0.573, 0.071, gold, true)
    g.solid(t, z + 0.49, 0.076, 1.112, 2.853, 'glass')
  }
  g.box(x, 3.131, z, 3.43, 0.494, 0.241, colour, true)
  g.overhang(x, 3.285, z, 3.5, 0.861, 0.241)
  g.sign(2, x, 3.081, z + 0.164, 2.279, 0.412, colour)
}

function agency(g: Craft) {
  g.surface = surface.render
  g.mass(7.494, -18.95, 9.89, 5, 4.79, 0x446366)
  g.surface = enamel
  g.box(7.53, 1.97, -16.495, 9.854, 3.828, 0.076, 0x9ca893)
  g.box(7.53, 1.063, -16.412, 9.819, 1.985, 0.082, umber)
  tiles(g, 7.372, -13.331, 10.104, 6.342, 12, 8, 0xcbcab3, 0x688080)
  for (const x of [3.76, 11.44]) {
    g.mass(x, -13.48, 2.48, 4.741, 0.397, 0x536d66)
    g.poster('bank', x, 2.12, -13.224, 1.786)
  }
  cabinet(g, 7.636, -13.26, 5.33, 1.087, 0.672, blue)
  for (let i = -5; i <= 5; i++) {
    const u = 7.691 + i * 0.433
    if (i === 0 || i === 1) continue
    g.box(u, 2.311, -13.041, 0.039, 2.431, 0.074, silver)
  }
  for (const y of [2.136, 2.383, 3.433]) g.box(7.535, y, -13.049, 5.134, 0.034, 0.045, silver)
  g.glass.panel(7.78, 2.625, -13.045, 1.124, 0.92, undefined, 0x7dbbd1)
  g.sign(24, 7.82, 2.598, -12.928, 2.927, 0.495)
  g.box(7.414, 3.827, -13.238, 9.967, 1.449, 0.53, blue, true)
  g.sign(23, 7.521, 3.879, -12.958, 4.631, 1.389, blue)
  g.signs.ticket(g, 'AGENȚIA  Nr. 24', 7.54, 0.808, -12.862, 1.472, 0.387)
  neon(g, 7.592, 4.716, -11.653, 7.832, 0xb9e8ff)
  g.pool(7.73, -10.62, 8.49, 6.24, 0x517780)
  for (let i = 0; i < 6; i++)
    g.box(6.294 + 0.04 * i, 1.138 + i * 0.025, -13.192, 0.372, 0.026, 0.29, i % 2 ? 0x345981 : cream)
  till(g, 9.455, 1.149, -13.279)
  // Brass date stamp, blotter, a tower of savings books and a tray for coins.
  g.surface = enamel
  g.box(7.77, 1.119, -13.21, 1.07, 0.024, 0.529, 0x2d605a)
  g.box(7.697, 1.144, -13.225, 0.347, 0.024, 0.275, cream)
  for (let i = 0; i < 6; i++) g.box(7.74, 1.158, -13.324 + i * 0.032, 0.182, 0.003, 0.008, blue)
  g.box(7.659, 1.158, -13.135, 0.112, 0.003, 0.033, rust)
  g.box(8.156, 1.162, -13.123, 0.192, 0.045, 0.147, 0x382224)
  lathe(
    g,
    8.156,
    1.184,
    -13.123,
    [
      [0.068, 0.003],
      [0.034, 0.063],
      [0.033, 0.135],
      [0.068, 0.154],
      [0.065, 0.199],
      [0.029, 0.218],
    ],
    0x834951,
    10
  )
  tube(g, 7.171, 1.119, -13.186, 0.153, 0.029, copper)
  for (let i = 0; i < 6; i++)
    tube(g, 7.171 + 0.081 * Math.sin(i), 1.152, -13.186 + 0.083 * Math.cos(i), 0.031, 0.014, cream)
  for (const s of [-1, 1]) {
    const x = 7.633 + s * 2.347
    g.box(x, 1.415, -16.124, 2.871, 2.797, 0.453, umber)
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 5; j++) {
        const u = x + i * 0.921,
          y = 0.326 + j * 0.539
        g.box(u, y, -15.86, 0.883, 0.495, 0.14, 0x7d695b)
        g.box(u, y + 0.053, -15.781, 0.318, 0.142, 0.03, copper)
        g.box(u, y + 0.063, -15.765, 0.275, 0.096, 0.019, cream)
        g.box(u, y - 0.092, -15.749, 0.213, 0.035, 0.065, black)
      }
  }
  g.poster('bank', 7.634, 1.671, -16.31, 1.161)
  // Clock above the back office.
  g.surface = enamel
  g.box(7.646, 3.161, -16.23, 1.09, 1.09, 0.14, blue, true)
  g.panel(7.646, 3.161, -16.151, 0.96, 0.96, undefined, cream)
  for (let i = 0; i < 12; i++) {
    const a = (turn * i) / 6
    g.box(7.646 + Math.sin(a) * 0.394, 3.161 + Math.cos(a) * 0.394, -16.134, 0.045, 0.045, 0.022, charcoal)
  }
  g.strut([7.646, 3.161, -16.094], [7.34, 3.31, -16.094], 0.036, charcoal)
  g.strut([7.646, 3.161, -16.085], [7.918, 3.482, -16.085], 0.018, scarlet)
}

/** Face-on steel rim with a separate tire wall, painted hub and vents.
 * Repeating the curved tread in the same batch costs no per-wheel draw. */
function wheel(g: Craft, x: number, y: number, z: number, r: number) {
  function band(ra: number, za: number, rb: number, zb: number, shade: number) {
    const p = (a: number, R: number, Z: number): Vec => [
      x + Math.cos(a) * R * r,
      y + Math.sin(a) * R * r,
      z + Z * r,
    ]
    for (let i = 0; i < 20; i++) {
      const a = (i * turn) / 10,
        b = a + turn / 10
      g.quad(p(a, ra, za), p(b, ra, za), p(b, rb, zb), p(a, rb, zb), shade, undefined, 0.8 + 0.19 * Math.sin(a))
    }
  }
  g.surface = enamel
  band(1, -0.28, 1, 0.28, 0x1d1b1b)
  band(1, 0.28, 0.929, 0.347, 0x313233)
  band(0.929, 0.347, 0.637, 0.36, 0x151619)
  band(0.637, 0.36, 0.549, 0.301, 0x222525)
  band(0.549, 0.301, 0.479, 0.341, 0xaaa79c)
  band(0.479, 0.341, 0.373, 0.206, 0x7d847f)
  band(0.373, 0.206, 0.193, 0.31, 0xb5b8b2)
  band(0.193, 0.31, 0, 0.389, 0x769590)
  for (let j = 0; j < 7; j++) {
    const a = (turn * 2 * j) / 7
    g.panel(
      x + Math.sin(a) * r * 0.367,
      y + Math.cos(a) * r * 0.372,
      z + 0.271 * r,
      0.058,
      0.043,
      undefined,
      black
    )
  }
  for (let i = 0; i < 20; i++) {
    const a = (i * turn) / 10
    g.strut(
      [x + Math.cos(a) * r, y + Math.sin(a) * r, z - 0.24 * r],
      [x + Math.cos(a + 0.045) * r, y + Math.sin(a + 0.045) * r, z + 0.21 * r],
      0.014,
      0x373733
    )
  }
}
function shelves(g: Craft, x: number, z: number, count: number) {
  g.surface = enamel
  const w = count * 1.04
  g.mass(x, z, w, 3.319, 0.448, ironGrey, 'metal')
  for (let j = 0; j < 3; j++) {
    const y = 0.296 + j * 0.916
    g.box(x, y, z + 0.313, w, 0.082, 0.658, cream, true)
    g.box(x, y, z + 0.671, w, 0.138, 0.053, j % 2 ? rust : blue)
    for (let i = 0; i < count; i++) {
      const xx = x + (i - 0.5 * count + 0.5) * 1.03
      if (j === 0) wheel(g, xx, y + 0.434, z + 0.423, 0.386)
      if (j === 1 && i % 4 !== 1) {
        const c = i % 2 ? pine : scarlet
        for (let l = -1; l <= 1; l++) {
          const u = xx + l * 0.288
          g.box(u, y + 0.317, z + 0.417, 0.256, 0.532, 0.298, c, true)
          g.box(u + 0.065, y + 0.603, z + 0.405, 0.085, 0.081, 0.099, black, true)
          g.panel(u, y + 0.344, z + 0.574, 0.23, 0.198, undefined, cream)
          g.panel(u, y + 0.344, z + 0.58, 0.14, 0.08, undefined, c)
        }
      }
      if (j === 2) {
        const depth = 0.12 + g.random() * 0.42
        g.box(xx, y + 0.074 + depth / 2, z + 0.417, 0.894, depth, 0.352, i % 2 ? 0xa58055 : 0xb4936c, true)
        g.panel(xx, y + 0.15, z + 0.601, 0.269, 0.109, undefined, 0xe7d2a4)
        g.panel(xx, y + 0.15, z + 0.608, 0.176, 0.063, undefined, 0x895329)
      }
    }
  }
}

function motorShop(g: Craft) {
  const z = -11.76
  g.surface = enamel
  tiles(g, 22.64, -16.518, 19.732, 10.122, 19, 10, 0x9b9580, 0x736e5c)
  g.box(22.73, 1.035, -21.516, 19.618, 2.088, 0.129, 0x476367)
  vitrine(g, 12.875, 17.796, z, blue)
  vitrine(g, 21.17, 26.317, z, blue)
  vitrine(g, 29.748, 32.57, z, blue)
  entry(g, 19.512, z, blue)
  entry(g, 28.024, z, blue)
  g.sign(20, 19.456, 4.104, -11.372, 12.737, 1.263, blue)
  g.sign(22, 29.166, 4.105, -11.372, 6.279, 1.263, blue)
  for (const u of [16.4, 22.84, 29.9]) {
    neon(g, u, 4.716, -14.219, 5.48, 0xbfe5ef)
    neon(g, u, 4.716, -19.126, 5.13, 0xffdba5)
    g.pool(u, -10.956, 7.36, 5.44, 0x697f89)
  }
  for (const x of [19.42, 28]) {
    g.sign(x < 20 ? 21 : 22, x, 2.86, -16.094, 5.5, 0.72)
    for (const s of [-1, 1]) g.box(x + s * 1.87, 3.918, -16.113, 0.047, 1.859, 0.053, ironGrey)
  }
  for (let j = 0; j < 3; j++) {
    const x = 13.681 + j * 1.46
    g.surface = enamel
    g.mass(x, -12.523, 1.201, 0.129, 1.063, blue, 'metal')
    wheel(g, x, 0.728, -12.407, 0.513)
    wheel(g, x, 1.824, -12.407, 0.513)
  }
  g.poster('bucuresti', 23.521, 1.874, -11.585, 1.594)
  g.poster('quality', 30.991, 1.828, -11.58, 1.56)
  cabinet(g, 19.285, -16.437, 10.928, 1.014, 0.912, blue)
  cabinet(g, 28.696, -16.437, 6.842, 1.014, 0.912, rust)
  g.signs.ticket(g, 'PIESE DE SCHIMB', 19.54, 0.801, -15.908, 1.743, 0.311)
  g.signs.ticket(g, 'RECEPȚIE', 27.971, 0.774, -15.908, 1.32, 0.391)
  till(g, 26.55, 1.06, -16.451)
  till(g, 20.86, 1.06, -16.451)
  // The customer sees the same forged jaws and sliding rack as in hand.
  g.box(18.91, 1.063, -16.311, 0.502, 0.058, 0.248, blue, true)
  g.box(18.91, 1.31, -16.363, 0.478, 0.45, 0.055, 0x293d41, true)
  g.panel(18.91, 1.308, -16.331, 0.44, 0.417, undefined, 0xe5c887)
  const tool = makeSpanner()
  tool.position.set(18.845, 1.207, -16.306)
  tool.rotation.z = -0.505
  g.local.add(tool)
  g.signs.ticket(g, '54 LEI', 18.887, 1.125, -16.164, 0.286, 0.091)
  for (let i = 0; i < 5; i++) {
    const x = 15.155 + i * 0.61
    g.surface = enamel
    g.box(x, 1.266, -16.404, 0.553, 0.403, 0.48, 0x323838, true)
    g.box(x, 1.426, -16.404, 0.58, 0.108, 0.504, i % 2 ? blue : rust, true)
    for (const s of [-1, 1]) tube(g, x + s * 0.212, 1.475, -16.289, 0.046, 0.048, s < 0 ? redCopper : 0x5c6971, 8)
    g.panel(x, 1.274, -16.159, 0.35, 0.152, undefined, cream)
    g.panel(x, 1.28, -16.152, 0.152, 0.073, undefined, 0x964133)
  }
  for (let j = 0; j < 6; j++)
    g.box(29.48 + j * 0.022, 1.053 + j * 0.026, -16.179, 0.76, 0.026, 0.351, j % 2 ? 0xc0ad66 : cream)
  shelves(g, 19.21, -21.192, 11)
  g.box(28.688, 1.957, -21.361, 5.77, 3.164, 0.174, charcoal)
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 4; j++) {
      const u = 26.291 + i * 0.472,
        y = 1.053 + j * 0.631
      g.panel(u, y, -21.26, 0.39, 0.555, undefined, 0x8e704f)
      g.panel(u, y + 0.159, -21.251, 0.261, 0.127, undefined, cream)
      if ((i + j) % 3) {
        g.box(u, y, -21.142, 0.077, 0.124, 0.168, black)
        g.box(u, y - 0.107, -21.079, 0.054, 0.14, 0.019, copper)
        g.box(u + 0.024, y - 0.145, -21.07, 0.098, 0.039, 0.037, copper)
      }
    }
  g.signs.ticket(g, 'PROGRAM  8 – 18', 28.756, 3.826, -21.063, 3.631, 0.601)
}

function cofetarie(g: Craft) {
  const z = -11.76,
    x = -20.338
  g.surface = surface.render
  g.box(x, 1.392, -21.521, 24.341, 2.787, 0.152, cabernet)
  tiles(g, x, -16.572, 24.263, 10.01, 32, 14, 0xd1ae8d, 0xabb3a1)
  vitrine(g, -32.594, -22.308, z, cabernet)
  entry(g, -20.603, z, cabernet)
  vitrine(g, -18.919, -8.129, z, cabernet)
  g.sign(16, -23.767, 4.237, -11.372, 16.546, 1.218, cabernet)
  g.sign(17, -11.79, 4.237, -11.372, 7.058, 1.217, pine)
  for (const x of [-30.938, -23.466, -17.638, -10.464]) {
    g.poster(x < -29 || x > -14 ? 'cake' : 'soda', x, 1.841, -11.612, 1.371)
    neon(g, x, 4.572, -11.161, 4.71, x < -21 ? 0xffc7c1 : 0x9de5d1)
    g.pool(x, -10.624, 6.24, 6.83, 0xc17a7b)
  }
  for (let i = 0; i < 5; i++) {
    const x = -29.74 + i * 4.74
    g.surface = enamel
    for (const z of [-14.04, -18.91]) {
      g.box(x, 4.257, z, 0.043, 1.202, 0.042, charcoal, true)
      lathe(
        g,
        x,
        3.673,
        z,
        [
          [0.45, 0],
          [0.386, 0.28],
          [0.23, 0.368],
          [0.061, 0.446],
        ],
        i % 2 ? pine : cabernet,
        13
      )
      g.surface = lit
      ellipsoid(g, x, 3.709, z, 0.461, 0.422, 0.46, 0xffcb8b)
      g.surface = enamel
    }
    const p = -29.55 + i * 4.738
    g.box(p, 1.85, -21.273, 4.32, 2.964, 0.193, umber)
    g.panel(p, 1.937, -21.155, 4.06, 2.568, undefined, 0x46635c)
    g.poster(i % 2 ? 'cake' : 'soda', p, 2, -21.098, 1.681)
  }
  for (let i = 0; i < 3; i++) g.sign(26 + i, -24.94 + i * 4.818, 3.601, -20.973, 4.678, 0.81, pine)
  dessertCounter(g)
  terrace(g)
}

export function promenade(g: Craft): Update {
  building(g)
  chiosc(g)
  agency(g)
  motorShop(g)
  cofetarie(g)
  g.reset()
  const steam = vapour(g.local, [
    {
      source: [-16.376, 1.69, -17.521],
      wind: [0.21, 1.068, -0.184],
      size: 0.425,
      colour: 0xe5daca,
      alpha: 0.28,
      seconds: 1.518,
      count: 13,
    },
    {
      source: [-19.71, 1.18, -17.178],
      wind: [0.06, 0.512, -0.067],
      size: 0.233,
      colour: 0xf7dfbf,
      alpha: 0.216,
      seconds: 1.017,
      count: 7,
    },
  ])
  return (sim) => {
    if (g.root.visible) steam(sim.time)
  }
}

const redCopper = 0x9f4e3a
