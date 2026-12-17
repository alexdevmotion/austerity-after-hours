import { inside, villageFronts } from '../../../carpati/places.ts'
import { terraces } from '../../../carpati/terrain.ts'
import type { Tile } from '../../../city/atlas.ts'
import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { lathe, slab } from '../../../city/litoral/shape.ts'
import type { Pose } from '../../../world.ts'
import { art } from './art.ts'
import { chimney, firewood, gable, planter, shutters, triangle } from './architecture.ts'
import { churn } from './atelier.ts'
import { bench, boardPost, lampPost } from './forecourts.ts'
import { blue, bone, dark, iron, lamp, masonry, oak, red, sign, slate, window } from './fixtures.ts'
import { jar } from './comforts.ts'
import { hatch } from './hatches.ts'
import type { Lot } from './lots.ts'

const t = terraces.village,
  ivory = 0xefe3c1,
  sage = 0x355345

// Narrow gable ends and tall carriage gates enclose each family courtyard.
// Plaster, shutter colours and the position of the shopfront vary along the lane.
function gate(g: Batch, f: Batch, x: number, z: number, w: number, paint: number) {
  g.surface = surface.render
  for (const s of [-1, 1]) {
    const a = x + s * (w * 0.5 - 0.273)
    g.box(a, 1.539, z, 0.549, 3.073, 0.623, 0xc0ad83)
    g.box(a, 0.201, z, 0.584, 0.406, 0.66, slate)
    g.box(a, 3.079, z, 0.713, 0.221, 0.728, ivory, true)
    g.box(a, 3.211, z, 0.863, 0.118, 0.794, red, true)
    g.surface = surface.vertical
    const l = w * 0.5 - 0.583
    g.box(x + s * l * 0.5, 1.227, z, l, 2.371, 0.139, paint)
    g.box(x + s * 0.063, 1.274, z + 0.099, 0.111, 2.52, 0.083, oak)
    for (const y of [0.328, 2.047]) f.box(x + s * l * 0.5, y, z + 0.118, l - 0.106, 0.114, 0.092, dark)
    f.strut([x + s * 0.141, 2.057, z + 0.125], [x + s * (l - 0.117), 0.371, z + 0.125], 0.066, oak)
    for (let i = 0; i < 8; i++) {
      const dx = x + (s * (i + 0.58) * l) / 8
      f.box(dx, 2.623, z, 0.114, 0.512, 0.123, paint)
    }
    g.surface = surface.render
  }
  g.surface = surface.wood
  g.box(x, 2.944, z, w - 0.484, 0.221, 0.368, oak, true)
  gable(g, f, x, 2.923, z, w + 0.406, 1.241, 0.596, 0xffe6c6, dark, true)
  g.solid(x, z, w, 0.601, 3.29, 'wood')
  g.pool(x, z, w + 1.551, 2.386)
  f.surface = surface.canvas
  f.box(x + 0.341, 1.196, z + 0.129, 0.113, 0.277, 0.082, iron)
  f.box(x + 0.431, 1.259, z + 0.202, 0.254, 0.038, 0.049, slate, true)
}

function merchandise(g: Batch, f: Batch, r: Batch, x: number, y: number, w: number, food: boolean) {
  // The recessed display is intentionally sparse. Shoppers can see the few
  // packages left on a paper-lined shelf between the roller shutter guides.
  g.surface = surface.wood
  g.box(x, y, 0.115, w + 0.163, 1.781, 0.217, sage)
  g.surface = surface.canvas
  g.panel(x, y, 0.233, w, 1.64, art.curtain, 0x896a55)
  for (const s of [-1, 1]) g.box(x + s * (w * 0.5 + 0.054), y, 0.366, 0.12, 1.774, 0.487, sage, true)
  for (const d of [-0.784, -0.258, 0.671])
    g.box(x, y + d, 0.424, w + 0.181, 0.083, 0.462, d > 0 ? sage : ivory, true)
  g.box(x, y + 0.802, 0.433, w + 0.258, 0.203, 0.552, sage, true)
  g.box(x, y, 0.624, 0.047, 1.667, 0.061, sage)
  g.solid(x, 0.312, w + 0.159, 0.664, 2.856, 'wood')
  if (food) {
    for (let i = 0; i < 4; i++) jar(r, x + 0.321 + i * 0.212, y - 0.217, 0.432, i % 2 ? red : blue, 0.348)
    for (let i = 0; i < 5; i++) {
      f.box(x - w * 0.38 + i * 0.204, y - 0.562, 0.401, 0.161, 0.368, 0.197, 0xe9cb85)
      f.box(x - w * 0.38 + i * 0.204, y - 0.522, 0.504, 0.158, 0.094, 0.011, red)
    }
    churn(f, x - w * 0.318, 0.398, y - 0.214, 0.79)
  } else {
    for (let i = 0; i < 4; i++) {
      f.box(
        x + ((i % 2) - 0.53) * 0.445,
        y - 0.664 + 0.171 * Math.floor(i / 2),
        0.402,
        0.396,
        0.161,
        0.236,
        i % 3 ? 0xb9884e : 0xe9d3a6
      )
      f.box(x + ((i % 2) - 0.53) * 0.445, y - 0.675 + 0.171 * Math.floor(i / 2), 0.527, 0.053, 0.155, 0.018, ivory)
    }
    f.panel(x + 0.553, y + 0.191, 0.291, 0.463, 0.674, art.rally)
    f.panel(x - 0.608, y + 0.148, 0.291, 0.456, 0.665, art.ski)
  }
}

function home(lot: Lot, id: number, p: Pose, w: number, depth: number, wall: number, paint: number, shop?: Tile) {
  const h = shop ? 4.387 : 3.759 + 0.13 * (id % 3),
    rise = w * (id % 2 ? 0.449 : 0.514),
    e = w / 2
  const side = id <= 3 ? 1 : -1
  const counter = shop === art.bakery ? 'bread' : shop === art.post ? 'post' : undefined
  lot(
    'Cîrțișoara / casa ' + id,
    p,
    t.y,
    (g, f, r) => {
      if (counter) hatch(g, f, r, counter, w, depth, wall, h)
      else {
        g.surface = surface.canvas
        g.box(0, h * 0.5, -depth / 2, w, h, depth, wall)
        g.solid(0, -depth / 2, w, depth, h + rise, 'concrete')
        masonry(g, 0, 0.427, 0.012, w, 0.83, 0.797)
        g.box(0, 0.902, 0.066, w + 0.088, 0.164, 0.18, 0xc3b490, true)
      }
      g.pool(0, -depth / 2, w + 5.838, depth + 6.116)
      const timber = id % 3 === 0
      triangle(g, 0, h - 0.021, 0.011, w, rise, timber ? 0x8c5632 : wall)
      triangle(g, 0, h - 0.021, -depth - 0.014, w, rise, timber ? 0x70462c : wall)
      if (!timber) {
        g.surface = surface.canvas
        const peak: Vec = [0, h + rise - 0.013, 0.025]
        g.quad([-e, h - 0.03, 0.025], [e, h - 0.03, 0.025], peak, peak, wall)
      }
      gable(
        g,
        f,
        0,
        h - 0.222,
        -depth * 0.5,
        w + 1.024,
        depth + 1.331,
        rise + 0.509,
        [0xf8d7b4, 0xd18c66, 0xeebab2, 0xedc4a4, 0xc69b92, 0xffe4c2][id % 6],
        0x51362b,
        true
      )
      chimney(g, f, side * e * 0.594, -depth * 0.686, h + rise * 0.74, 0.668, id % 2 ? 0xa35d39 : 0x9c4931)
      for (const s of [-1, 1]) {
        g.surface = surface.canvas
        g.box(s * (e - 0.167), h / 2 + 0.319, 0.063, 0.331, h - 0.644, 0.164, ivory)
        for (let j = 0; j < 4; j++) f.box(s * (e - 0.23), 1.171 + 0.587 * j, 0.139, 0.463, 0.132, 0.066, ivory)
        g.strut(
          [s * (e - 0.238), h + 0.052, 0.123],
          [0, h + rise - 0.153, 0.123],
          0.064,
          timber ? 0x5c3624 : ivory
        )
        const u = s * 0.689
        if (id % 2 === 0) window(f, u, h + 1.039, 0.109, 0.852, 1.027, paint, s > 0)
        else {
          g.box(u, h + 1.197, 0.115, 0.401, 0.816, 0.15, ivory)
          g.panel(u, h + 1.197, 0.194, 0.276, 0.696, art.louvres)
        }
        const block = inside(p, e * s, depth / 2, s * Math.PI * 0.5)
        f.frame(block.x, block.z, block.yaw)
        masonry(f, 0, 0.402, 0.021, depth, 0.791, 0.827)
        for (const j of [-1, 0, 1]) window(f, j * depth * 0.31, 2.239, 0.068, 1.152, 1.622, paint, j === s, 2)
        f.frame(p.x, p.z, p.yaw)
      }
      for (const y of [h - 0.187, h - 0.362]) g.box(0, y, 0.126, w + 0.197, 0.126, 0.284, ivory, true)
      if (shop) {
        const size = w * 0.276
        for (const s of [-1, 1])
          if (!counter || s !== side) merchandise(g, f, r, s * w * 0.277, 1.903, size, shop === art.bakery)
        g.surface = surface.vertical
        g.box(0, 1.377, 0.129, 1.687, 2.688, 0.187, paint)
        g.surface = surface.canvas
        g.panel(0, 1.804, 0.231, 1.298, 1.318, art.glass(false))
        g.box(0, 1.829, 0.269, 0.046, 1.318, 0.081, bone)
        g.box(0.571, 0.978, 0.286, 0.247, 0.037, 0.089, iron)
        g.box(0, 0.142, 0.494, 2.013, 0.231, 1.141, slate)
        g.solid(0, 0.58, 1.979, 0.93, 0.251, 'concrete')
        sign(g, 0, 3.398, 0.214, w * 0.669, 1.089, shop)
        sign(f, -0.347, 1.428, 0.344, 0.622, 0.154, art.time)
        for (const s of [-1, 1]) {
          f.box(s * 1.126, 2.782, 0.316, 0.078, 0.073, 0.662, iron)
          lamp(f, s * 1.126, 2.752, 0.605, 0.083, 0.639)
        }
      } else {
        for (const s of [-1, 1]) {
          const u = s * w * 0.234
          window(g, u, 2.137, 0.128, 1.397, 1.659, paint, id % 2 === 0 || s === 1)
          if (id % 3 !== 0) shutters(f, u, 2.127, 0.147, 1.425, 1.648, paint)
          else f.box(u, 3.134, 0.183, 1.976, 0.148, 0.247, ivory, true)
          if (id % 2 || s === 1) planter(f, u, 1.182, 0.377, 1.541)
        }
        if (id % 2 === 0) bench(g, f, -0.111, 0.946, 2.224)
        if (id % 3 === 0) firewood(g, 2.451, 0.763, 2.052, 0.953)
      }
      if (id !== 7) gate(g, f, side * (e + 3.163), -0.184, 6.311, id % 2 ? paint : 0x7d4a2d)
    },
    74,
    509,
    44
  )
}

function street(lot: Lot) {
  lot(
    'Cîrțișoara / uliță',
    t,
    t.y,
    (g, f) => {
      boardPost(g, -11.451, -13.962, art.village, 5.47, 1.102)
      // At the village end of the course a short club pennant is tied to
      // the existing signpost. The full timing banner spans the highway.
      const pole = -11.451 + 5.47 * 0.379
      g.box(pole, 3.742, -13.962, 0.069, 1.941, 0.07, iron)
      g.box(pole, 4.717, -13.962, 0.119, 0.121, 0.121, ivory, true)
      const [u, v, w, d] = art.finish
      const pennant = (s: number, h: number): Vec => [
        pole + s * 2.914,
        4.572 - s * 0.384 + h,
        -13.961 + 0.15 * Math.sin(s * 9.34),
      ]
      g.surface = surface.fabric
      for (let j = 0; j < 12; j++) {
        const a = j / 12,
          b = (j + 1) / 12
        g.quad(pennant(a, -0.716), pennant(b, -0.716), pennant(b, 0), pennant(a, 0), 0xffffff, [
          u + (w - 5) * a,
          v,
          (w - 5) / 12 + 5,
          d,
        ])
      }
      for (const y of [0, -0.38]) {
        g.quad(pennant(1, y - 0.344), pennant(1.142, y - 0.093), pennant(1.142, y - 0.093), pennant(1, y), blue)
      }
      g.surface = surface.canvas
      // Each line terminates on porcelain insulators atop the street lamps.
      const poles = [-63.28, -35.102, -13.608, 13.416, 34.431, 62.272]
      for (const [i, x] of poles.entries()) {
        const z = -24.397,
          h = 8.334
        lampPost(g, f, x, z, h - 0.702)
        g.surface = surface.wood
        g.box(x, h - 0.537, z, 0.183, 1.14, 0.186, 0x684b32)
        g.box(x, h - 0.15, z, 0.169, 0.146, 1.511, 0x745235)
        for (const s of [-1, 0, 1]) {
          const at = z + s * 0.599
          f.surface = surface.canvas
          lathe(
            f,
            x,
            at,
            [
              [h - 0.108, 0.048],
              [h + 0.082, 0.104],
              [h + 0.127, 0.068],
              [h + 0.263, 0.048],
              [h + 0.283, 0],
            ],
            bone,
            6
          )
          if (i === 0) continue
          const a = poles[i - 1]
          const wire = (u: number): Vec => [
            a + (x - a) * u,
            h + 0.175 - 4 * u * (1 - u) * (0.817 + s * 0.104),
            at - 0.174 * Math.sin(u * Math.PI),
          ]
          g.surface = surface.cable
          for (let j = 0; j < 9; j++) g.strut(wire(j / 9), wire((j + 1) / 9), 0.012, iron)
        }
      }
      for (const x of [11.238, 13.433]) slab(f, x, 0.029, -38, 0.344, 14.957, 0x96836a)
    },
    72,
    262
  )
}

/** The stepped belfry and rounded apse stand behind the house plots. */
function streza(lot: Lot) {
  const p = villageFronts.church
  lot(
    'Cîrțișoara / Streza',
    p,
    t.y,
    (g, f) => {
      g.surface = surface.canvas
      g.box(0, 3.264, -9.173, 9.321, 6.557, 12.911, ivory)
      g.solid(0, -9.173, 9.321, 12.911, 7.665, 'concrete')
      g.pool(0, -10.567, 17.135, 28.165)
      lathe(
        g,
        0,
        -15.218,
        [
          [0.049, 4.073],
          [6.278, 4.073],
          [6.393, 4.313],
        ],
        ivory,
        14
      )
      lathe(
        g,
        0,
        -15.218,
        [
          [6.393, 4.644],
          [9.541, 0.03],
        ],
        0x89553a,
        14
      )
      g.solid(0, -16.515, 7.138, 5.8, 7.357, 'concrete')
      gable(g, f, 0, 6.487, -9.153, 10.197, 13.892, 3.692, 0xc38876, oak, true)
      triangle(g, 0, 6.411, -2.729, 9.343, 3.596, 0xa98353)
      for (const s of [-1, 1]) {
        const flank = inside(p, s * 4.662, 9.174, (s * Math.PI) / 2)
        for (const b of [g, f]) b.frame(flank.x, flank.z, flank.yaw)
        masonry(g, 0, 0.617, 0.022, 12.853, 1.221, 0.912)
        for (const x of [-4.028, 0, 4.028]) {
          window(g, x, 3.589, 0.126, 1.286, 2.781, 0x916a45, false, 3)
          f.box(x, 5.176, 0.176, 1.897, 0.165, 0.29, 0xbc9551, true)
          for (const y of [-1, 1]) g.box(x + y * 1.641, 3.201, 0.191, 0.444, 6.294, 0.346, 0xbc995f)
        }
        for (const b of [g, f]) b.frame(p.x, p.z, p.yaw)
      }
      const belfry = inside(p, 0, 2.531)
      const frame = 0xccab6e,
        roof = 0x436a5e
      g.surface = surface.canvas
      g.box(0, 6.726, -2.531, 5.267, 13.36, 5.227, ivory)
      g.solid(0, -2.531, 5.267, 5.227, 16.413)
      for (const angle of [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5]) {
        for (const b of [g, f]) b.frame(belfry.x, belfry.z, belfry.yaw + angle)
        g.surface = surface.canvas
        for (const s of [-1, 1]) {
          g.box(s * 2.347, 6.795, 2.656, 0.461, 13.313, 0.323, frame)
          g.box(s * 1.247, 11.233, 2.675, 0.198, 3.372, 0.192, frame)
          if (angle === 0) g.box(s * 1.377, 1.656, 2.677, 0.213, 3.244, 0.294, frame)
        }
        g.box(0, 11.113, 2.679, 1.736, 2.536, 0.113, 0x422f28)
        g.panel(0, 11.113, 2.741, 1.594, 2.382, art.louvres)
        for (let j = 0; j < 8; j++) {
          const point = (k: number, r: number): Vec => [
            r * Math.cos((k * Math.PI) / 8),
            12.307 + r * Math.sin((k * Math.PI) / 8),
            2.774,
          ]
          g.quad(point(j, 0.836), point(j, 1.044), point(j + 1, 1.044), point(j + 1, 0.836), frame)
          const center: Vec = [0, 12.307, 2.741]
          g.quad(point(j, 0.836), point(j + 1, 0.836), center, center, 0x3e382e)
        }
        if (angle === 0) {
          masonry(g, 0, 0.491, 2.645, 5.214, 0.981, 0.87)
          g.surface = surface.vertical
          g.box(0, 1.584, 2.67, 2.152, 3.101, 0.307, 0x5a351d)
          g.box(0, 1.565, 2.841, 0.097, 3.067, 0.099, oak)
          for (const x of [-0.157, 0.157]) f.box(x, 1.113, 2.917, 0.049, 0.289, 0.059, 0xb18a42)
          g.box(0, 5.334, 2.738, 0.168, 1.971, 0.179, frame)
          g.box(0, 5.499, 2.751, 1.351, 0.176, 0.173, frame)
        }
      }
      g.frame(belfry.x, belfry.z, belfry.yaw)
      g.surface = surface.canvas
      for (const y of [7.073, 7.449, 9.307, 13.449]) g.box(0, y, 0, 5.893, 0.263, 5.867, frame, true)
      // An octagonal belled spire flares at the cornice before narrowing
      // into the upper lantern and its two-bar cross.
      lathe(
        g,
        0,
        0,
        [
          [13.483, 4.137],
          [13.897, 3.161],
          [14.656, 2.208],
          [15.294, 1.912],
          [15.902, 2.192],
          [16.51, 2.321],
          [17.182, 1.94],
          [17.722, 1.08],
          [18.125, 0.677],
          [18.445, 0.59],
        ],
        roof,
        8
      )
      lathe(
        g,
        0,
        0,
        [
          [18.384, 0.95],
          [18.856, 0.636],
          [20.41, 0.148],
          [20.596, 0.145],
        ],
        0x345248,
        8
      )
      lathe(
        g,
        0,
        0,
        [
          [20.44, 0.124],
          [20.754, 0.344],
          [21.018, 0.179],
          [21.098, 0.089],
        ],
        0xb8944f,
        8
      )
      g.box(0, 21.981, 0, 0.127, 2.261, 0.116, 0x8e6e38)
      g.box(0, 22.276, 0, 1.615, 0.127, 0.097, 0x8e6e38)
      g.box(0, 22.783, 0, 0.936, 0.107, 0.099, 0x8e6e38)
    },
    96,
    932
  )
}

export function village(lot: Lot) {
  street(lot)
  home(lot, 1, inside(t, -57.857, 27.298, 0.034), 8.489, 13.911, 0xa4b9b4, sage)
  home(lot, 2, villageFronts.bread, 9.634, 13.117, 0xe9c795, 0x644831, art.bakery)
  home(lot, 3, inside(t, -24.677, 28.163, 0.044), 8.551, 12.144, 0xc99c83, 0x4a5340)
  home(lot, 4, inside(t, 22.531, 28.752, -0.073), 9.148, 13.941, 0xe7d9b7, 0x594734)
  home(lot, 5, inside(t, 39.07, 28.264, 0.031), 10.741, 13.114, 0xb7bd9b, 0x604633, art.villageShop)
  home(lot, 6, villageFronts.post, 9.145, 13.843, 0xefdfbc, blue, art.post)
  home(lot, 7, inside(t, 48.957, 63.414, -0.419), 9.673, 15.179, 0xc89b7c, sage)
  streza(lot)
}
