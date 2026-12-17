import { inside, shelters } from '../../../carpati/places.ts'
import { terraces } from '../../../carpati/terrain.ts'
import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { lathe, slab, turn } from '../../../city/litoral/shape.ts'
import { art } from './art.ts'
import { anchor, firewood, gable, triangle } from './architecture.ts'
import { churn } from './atelier.ts'
import { haystack, paling } from './fields.ts'
import { bone, iron, lamp, oak, sign, slate, zinc } from './fixtures.ts'
import type { Lot } from './lots.ts'

const t = terraces.village
const timber = 0x5d3721,
  paint = 0x3e5e4d

/** A mortised hay cart. Both wheel pairs have an iron band, a timber
 * felloe and ten spokes running to the nave, held by a zinc lynchpin. */
function wheel(g: Batch, f: Batch, x: number, z: number, r: number, s: number) {
  const y = r + 0.029
  function point(i: number, d: number, u: number): Vec {
    const a = (turn * i) / 20
    return [x + s * u, y + Math.sin(a) * d, z + Math.cos(a) * d]
  }
  g.surface = surface.wood
  for (let i = 0; i < 20; i++) {
    g.quad(point(i, r, -0.044), point(i + 1, r, -0.044), point(i + 1, r, 0.044), point(i, r, 0.044), iron)
    for (const dir of [-1, 1])
      g.quad(
        point(i, r, 0.044 * dir),
        point(i + 1, r, 0.044 * dir),
        point(i + 1, r - 0.067, 0.044 * dir),
        point(i, r - 0.067, 0.044 * dir),
        0xa36132
      )
    if (i % 2 === 0) g.strut([x, y, z], point(i, r - 0.047, 0), 0.026, 0x85441e)
    f.quad(
      point(i, r - 0.067, 0.044),
      point(i + 1, r - 0.067, 0.044),
      point(i + 1, r - 0.067, -0.044),
      point(i, r - 0.067, -0.044),
      timber
    )
  }
  g.box(x, y, z, 0.218, 0.173, 0.172, 0xa1602b, true)
  f.box(x + s * 0.128, y, z, 0.062, 0.105, 0.109, iron, true)
  f.box(x + s * 0.139, y, z, 0.021, 0.185, 0.021, zinc)
  g.pool(x, z, 0.773, 0.967)
}

function cart(g: Batch, f: Batch, r: Batch) {
  g.surface = surface.wood
  g.box(0, 0.718, 0, 1.346, 0.157, 3.126, timber, true)
  for (const s of [-1, 1]) {
    g.box(s * 0.491, 0.598, 0, 0.118, 0.128, 3.184, 0x8c4c21, true)
    g.box(0, 0.767, s * 1.472, 1.636, 0.094, 0.164, 0xb36a31, true)
    for (const d of [-1, 1]) {
      const z = 1.073 * d,
        radius = d > 0 ? 0.459 : 0.572
      wheel(g, f, s * 0.858, z, radius, s)
      if (s > 0) g.box(0, radius + 0.029, z, 1.783, 0.109, 0.115, iron, true)
    }
    for (let i = 0; i < 5; i++) {
      const z = -1.52 + i * 0.759
      g.strut([s * 0.601, 0.681, z], [s * 0.904, 1.574, z], 0.05, timber)
      f.box(s * 0.831, 1.329, z, 0.077, 0.113, 0.139, iron)
    }
    for (const i of [0, 1, 2]) {
      g.box(s * (0.718 + i * 0.068), 0.923 + 0.208 * i, 0, 0.082, 0.16, 3.227, i === 1 ? paint : 0x9a5a31, true)
      g.box(0, 0.891 + i * 0.139, s * 1.474, 1.331 + i * 0.073, 0.116, 0.087, oak, true)
    }
    g.strut([s * 0.559, 0.589, 0.419], [s * 0.789, 0.162, 4.632], 0.053, 0x996037)
    f.strut([s * 0.757, 0.192, 4.321], [s * 0.789, 0.162, 4.658], 0.062, iron)
  }
  g.box(0, 1.233, 1.055, 1.652, 0.131, 0.481, timber, true)
  g.box(0, 1.408, 0.811, 1.617, 0.28, 0.072, 0x9b5931, true)
  for (const x of [-0.365, 0.04, 0.418]) {
    churn(r, x, -1.082, 0.796, 0.82)
    churn(r, x, -0.62, 0.796, 0.748)
  }
  g.solid(0, 0, 1.872, 3.238, 1.493, 'wood')
  for (const s of [-1, 1]) g.solid(s * 0.704, 3.11, 0.144, 3.066, 0.51, 'wood')
  g.pool(0, 0.066, 3.653, 4.872)
}

function bale(g: Batch, x: number, y: number, z: number, w: number, h: number, d: number) {
  g.surface = surface.canvas
  g.box(x, y + h / 2, z, w, h, d, 0xa68c52, true)
  g.panel(x, y + h / 2, z + d * 0.5 + 0.004, w, h, art.straw, 0xe7d9a1)
  g.surface = surface.wood
  for (const s of [-1, 1]) g.box(x + s * w * 0.289, y + h / 2, z, 0.031, h + 0.013, d + 0.018, 0x80502c, true)
}

function hayloft(lot: Lot) {
  const p = shelters.barn,
    colour = 0x76472b
  lot(
    'Cîrțișoara / șură',
    p,
    t.y,
    (g, f, r) => {
      g.surface = surface.render
      slab(g, 0, 0.023, -6.433, 15.439, 13.119, 0xa18b69)
      g.pool(0, -6.191, 22.657, 19.396)
      gable(g, f, 0, 5.336, -6.188, 16.765, 15.748, 5.584, 0xc99b85, 0x4c3321, true)
      triangle(g, 0, 5.432, 0.062, 15.521, 5.224, 0x6a4328)
      triangle(g, 0, 5.432, -13.111, 15.521, 5.224, 0x744d2e)
      g.surface = surface.vertical
      g.box(0, 2.788, -12.982, 15.491, 5.539, 0.213, colour)
      g.solid(0, -12.982, 15.491, 0.213, 6.043, 'wood')
      g.box(0, 5.192, -0.124, 15.422, 0.573, 0.259, colour)
      g.overhang(0, 5.219, -6.049, 16.266, 0.536, 15.332)
      for (const s of [-1, 1]) {
        const a = s * 7.632
        g.surface = surface.boarding
        g.box(a, 2.738, -6.518, 0.283, 5.463, 13.024, 0x764329)
        g.solid(a, -6.518, 0.311, 13.021, 5.533, 'wood')
        g.surface = surface.vertical
        g.box(s * 5.306, 2.644, -0.144, 4.701, 5.312, 0.247, colour)
        g.solid(s * 5.306, -0.144, 4.701, 0.271, 5.349, 'wood')
        for (const x of [3.022 * s, 7.596 * s]) {
          anchor(g, x, 0.095, 5.191, 0.247, timber)
          g.strut([x, 3.918, 0.116], [x - s * 1.023, 4.894, 0.116], 0.091, timber)
        }
        for (const z of [-3.149, -6.273, -9.41, -12.714]) {
          g.box(s * 7.357, 2.768, z, 0.241, 5.529, 0.243, timber)
          g.box(s * 3.188, 2.276, z, 0.217, 4.55, 0.243, timber)
          g.solid(s * 3.188, z, 0.211, 0.242, 4.587, 'wood')
          g.strut([s * 3.188, 3.291, z], [s * 4.449, 4.313, z], 0.085, timber)
        }
        g.surface = surface.wood
        g.box(s * 5.209, 4.483, -6.48, 4.553, 0.211, 12.639, timber, true)
        g.box(s * 5.409, 2.203, 0.163, 4.057, 0.154, 0.153, timber, true)
        for (const dir of [-1, 1]) {
          g.strut([s * 3.211, dir < 0 ? 0.206 : 4.372, 0.118], [s * 7.415, 2.201, 0.118], 0.084, timber)
          g.box(s * 3.232, 3.831 + dir * 0.461, 0.231, 0.361, 0.081, 0.074, iron)
        }
        f.surface = surface.canvas
        f.box(s * 4.46, 3.556, 0.168, 1.116, 1.333, 0.117, 0x2d251e)
        for (const i of [-1, 0, 1]) f.box(s * 4.46 + 0.263 * i, 3.556, 0.249, 0.056, 1.439, 0.069, timber)
        f.box(s * 4.46, 3.566, 0.266, 1.114, 0.061, 0.092, timber)
        for (let j = 0; j < 3; j++) {
          for (let i = 0; i < 3 - j; i++) {
            const x = s * (4.037 + 1.316 * (i + 0.116 * j))
            bale(f, x, 0.052 + j * 0.618, -9.64, 1.307, 0.615, 1.358)
            if (j === 0) g.solid(x, -9.64, 1.291, 1.343, (3 - i) * 0.627, 'wood')
          }
        }
        g.strut([s * 7.349, 5.681, 0.147], [0, 10.579, 0.147], 0.131, 0x4b2e1e)
        g.strut([s * 2.174, 5.669, 0.146], [0, 9.757, 0.146], 0.117, 0x4b2e1e)
      }
      g.surface = surface.wood
      g.box(0, 4.904, 0.141, 15.543, 0.279, 0.417, timber, true)
      g.box(0, 5.361, 0.12, 15.672, 0.22, 0.337, timber, true)
      g.box(0, 6.985, 0.126, 3.661, 2.992, 0.176, 0x2d241d)
      g.box(0, 5.441, 0.482, 4.441, 0.192, 1.231, oak, true)
      for (const s of [-1, 1]) {
        g.box(s * 1.947, 6.963, 0.207, 0.196, 3.126, 0.285, timber)
        g.box(s * 3.008, 6.734, 0.211, 1.927, 2.409, 0.141, 0x98633e, true)
        g.strut([s * 2.175, 5.836, 0.303], [s * 3.826, 7.56, 0.303], 0.086, timber)
        for (const y of [5.826, 7.638]) g.box(s * 3.032, y, 0.294, 1.851, 0.139, 0.111, timber, true)
        bale(g, s * 0.876, 5.559, 0.45, 1.734, 0.763, 0.647)
      }
      bale(g, -0.441, 6.339, 0.479, 1.614, 0.758, 0.537)
      sign(g, 0, 4.923, 0.374, 3.427, 0.812, art.farm, timber)
      for (const z of [-2.471, -6.192, -10.511]) {
        g.box(0, 4.462, z, 15.37, 0.193, 0.144, timber, true)
        lamp(f, 0, 4.374, z, 0.719)
      }
      firewood(g, -4.618, 0.689, 2.613, 1.459)
      for (const x of [4.23, 4.917, 5.578]) churn(f, x, 0.716, 0.03, 1.333)
      g.solid(4.899, 0.716, 1.842, 0.562, 1.112, 'iron')
      // A removable ladder leans against the open loft. Keep the centre bay
      // and both side aisles open beneath the crossbeams.
      for (const s of [-1, 1])
        g.strut([6.949 + s * 0.321, 0.053, 2.235], [6.949 + s * 0.321, 5.769, 0.219], 0.053, oak)
      for (let i = 0; i < 16; i++) {
        const y = 0.274 + i * 0.332
        g.box(6.947, y, 2.254 - y * 0.354, 0.726, 0.062, 0.076, oak, true)
      }
      g.solid(6.943, 1.296, 0.764, 1.967, 3.893, 'wood')
      // Tools and the stacked winter feed on the cool side of the barn.
      for (let i = 0; i < 6; i++) {
        const x = -5.883 + i * 0.531
        f.strut([x, 0.07, -3.275], [x + 0.179, 2.004, -3.121], 0.038, 0xa26832)
        f.box(x + 0.186, 1.972, -3.113, 0.366, 0.079, 0.077, iron)
        for (const dx of [-0.168, -0.061, 0.062, 0.161])
          r.strut([x + dx + 0.188, 1.961, -3.12], [x + dx + 0.209, 2.255, -3.114], 0.014, slate)
      }
      g.box(-5.319, 1.45, -3.042, 4.252, 0.146, 0.131, oak)
      g.solid(-5.319, -3.122, 4.252, 0.391, 2.126, 'wood')
      sign(f, -5.173, 1.469, -2.945, 2.044, 0.461, art.noSmoking)
      for (let i = 0; i < 3; i++) {
        bale(g, 4.224 + i * 1.053, 0.042, -4.151, 1.039, 0.687, 1.202)
        if (i < 2) bale(g, 4.831 + i * 1.058, 0.749, -4.151, 1.039, 0.681, 1.143)
      }
      g.solid(5.217, -4.151, 3.148, 1.204, 1.486, 'wood')
    },
    83,
    543,
    35
  )
}

function trough(g: Batch, f: Batch, x: number, z: number) {
  g.surface = surface.wood
  for (const s of [-1, 1]) {
    g.box(x + s * 1.566, 0.343, z, 0.139, 0.486, 0.926, timber, true)
    g.box(x, 0.394, z + s * 0.371, 3.041, 0.36, 0.146, oak, true)
    g.box(x + s * 1.147, 0.143, z, 0.19, 0.228, 1.001, 0x867969)
  }
  g.surface = surface.canvas
  slab(g, x, 0.482, z, 3.041, 0.635, 0x546d6b)
  f.surface = surface.metal
  f.box(x - 1.11, 0.471, z - 0.452, 0.151, 0.958, 0.146, iron)
  f.box(x - 1.11, 0.907, z - 0.154, 0.144, 0.123, 0.594, zinc)
  f.box(x - 1.11, 0.841, z + 0.116, 0.142, 0.137, 0.134, iron)
  g.solid(x, z, 3.263, 0.909, 0.621, 'wood')
  g.pool(x, z, 4.66, 1.764)
}

function pulley(g: Batch, f: Batch, x: number, z: number) {
  g.surface = surface.brick
  lathe(
    g,
    x,
    z,
    [
      [0.031, 1.237],
      [0.857, 1.182],
      [0.97, 1.249],
    ],
    0x947858,
    12
  )
  g.surface = surface.render
  lathe(
    g,
    x,
    z,
    [
      [0.953, 1.307],
      [1.127, 1.307],
      [1.164, 1.24],
      [1.169, 0.742],
      [0.971, 0.726],
    ],
    0x928875,
    12
  )
  lathe(
    g,
    x,
    z,
    [
      [0.922, 0.734],
      [0.925, 0],
    ],
    0x1d1c17,
    12
  )
  g.surface = surface.wood
  for (const s of [-1, 1]) {
    g.box(x + s * 1.116, 2.089, z, 0.164, 2.137, 0.162, timber)
    g.strut([x + s * 1.116, 2.184, z], [x + s * 0.547, 3.114, z], 0.081, timber)
  }
  g.box(x, 1.956, z, 2.701, 0.222, 0.214, oak, true)
  g.box(x + 1.438, 1.752, z, 0.106, 0.477, 0.094, iron, true)
  g.box(x + 1.625, 1.553, z, 0.448, 0.081, 0.084, timber, true)
  f.surface = surface.canvas
  for (let i = 0; i < 14; i++) f.box(x - 0.357 + i * 0.044, 1.955, z, 0.033, 0.25, 0.249, 0xc2a064, true)
  f.box(x + 0.218, 1.419, z + 0.134, 0.028, 1.081, 0.031, 0xbd9861)
  gable(g, f, x, 3.096, z, 3.411, 2.546, 1.126, 0xffdca9, timber, true)
  g.solid(x, z, 2.211, 2.233, 1.874, 'concrete')
  g.pool(x, z, 4.636, 4.272)
  sign(f, x - 1.115, 1.581, z + 0.181, 1.198, 0.25, art.water)
  lathe(
    f,
    x + 0.198,
    z + 1.04,
    [
      [1.17, 0.146],
      [1.487, 0.217],
      [1.526, 0.22],
      [1.526, 0.194],
      [1.269, 0.159],
      [1.269, 0],
    ],
    zinc,
    9
  )
  for (const s of [-1, 1])
    f.strut([x + 0.198 + s * 0.193, 1.449, z + 1.046], [x + 0.198, 1.752, z + 1.046], 0.013, iron)
}

function line(g: Batch, f: Batch, x: number, z: number) {
  g.surface = surface.wood
  const w = 8.965
  for (const s of [-1, 1]) anchor(g, x + (s * w) / 2, z, 2.662, 0.123, 0x865b36)
  const cable = (t: number): Vec => [
    x + w * (t - 0.5),
    2.627 - 0.29 * 4 * t * (1 - t),
    z + 0.168 * Math.sin(t * 7.366),
  ]
  for (let i = 0; i < 20; i++) g.strut(cable(i / 20), cable((i + 1) / 20), 0.015, bone)
  for (let j = 0; j < 6; j++) {
    const u = 0.037 + j * 0.159,
      w = 0.123,
      tile = j === 2 ? art.rug : j === 4 ? art.curtain : undefined
    const color = [0xe9e0ca, 0x596f7d, 0xffffff, 0xc8d4cd, 0xffedcd, 0xaa6649][j]
    const len = 0.956 + 0.229 * Math.cos(3.017 * j)
    const cloth = (t: number, stretch: number): Vec => {
      const [x, y, z] = cable(t)
      return [x - 0.052 * stretch, y - len * stretch, z + 0.149 * Math.cos(t * 63.5) * stretch]
    }
    g.surface = surface.fabric
    g.quad(cloth(u, 1), cloth(u + w, 1), cloth(u + w, 0), cloth(u, 0), color, tile)
    for (const s of [0.007, 0.115]) {
      const [a, b, c] = cable(u + s)
      f.box(a, b, c, 0.051, 0.157, 0.058, oak, true)
    }
  }
}

function yard(lot: Lot) {
  lot(
    'Cîrțișoara / ocol',
    t,
    t.y,
    (g, f) => {
      // The hurdles surround the sheep. Visitors can see the animals without
      // the car or the protagonist passing through their animated bodies.
      for (const d of [45.259, 60.889]) paling(g, -28.16, -d, 17.356)
      for (const x of [-36.838, -19.482]) {
        const p = inside(t, x, 53.074, Math.PI * 0.5)
        g.frame(p.x, p.z, p.yaw)
        paling(g, 0, 0, 15.63)
      }
      g.frame(t.x, t.z, t.yaw)
      trough(g, f, -30.172, -59.138)
      haystack(g, f, -34.177, -57.738, 0.871)
      haystack(g, f, -12.941, -73.164, 1.119)
      haystack(g, f, -9.625, -69.475, 0.848)
      haystack(g, f, 16.83, -55.97, 0.735)
      haystack(g, f, 31.681, -58.553, 1.109)
      haystack(g, f, 37.551, -74.115, 0.958)
      pulley(g, f, 5.217, -52.122)
      line(g, f, 46.269, -43.629)
      line(g, f, -47.178, -43.881)
      paling(g, -53.376, -61.679, 23.036, true)
      paling(g, 2.11, -60.236, 18.339)
      paling(g, 44.063, -53.135, 18.422)
      paling(g, -44.616, -62.236, 2.675)
      for (const [x, d, w] of [
        [-43.133, 52.393, 17.057],
        [11.959, 74.922, 27.886],
        [-7.96, 74.761, 28.28],
        [58.452, 49.031, 9.949],
      ]) {
        const p = inside(t, x, d, Math.PI / 2)
        g.frame(p.x, p.z, p.yaw)
        paling(g, 0, 0, w)
      }
    },
    83,
    378
  )
}

export function farm(lot: Lot) {
  hayloft(lot)
  yard(lot)
  lot('Cîrțișoara / căruță', inside(t, 8.982, 24.806, -0.635), t.y, cart, 61, 243, 38)
}
