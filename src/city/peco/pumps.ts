import { peco } from '../../peco-site.ts'
import { Batch, surface, type Vec } from '../batch.ts'
import { art, blue, cream, ink, ivory, lead, orange, plate, red, steel, type Paint, yellow } from './paint.ts'

const ironGrey = 0x383a3c

// Both service islands are outside the six metre clear strip. Their
// chamfered plinths carry the pumps and the four roof struts together.
function island(g: Batch) {
  g.solid(0, 0, 6.51, 1.35, 0.19)
  g.solid(0, 0, 1.03, 0.77, 1.92, 'metal')
  g.pool(0, 0, 8.7, 2.52)
  g.surface = surface.render
  const rim: [number, number][] = [
    [-3.32, -0.32],
    [-3.01, -0.675],
    [3.01, -0.675],
    [3.32, -0.32],
    [3.32, 0.32],
    [3.01, 0.675],
    [-3.01, 0.675],
    [-3.32, 0.32],
  ]
  for (let i = 0; i < rim.length; i++) {
    const [x, z] = rim[i],
      [u, v] = rim[(i + 1) % rim.length]
    g.quad([x, 0, z], [u, 0, v], [u, 0.181, v], [x, 0.181, z], i % 2 ? 0x56514b : 0xc2b59b)
    g.quad([x, 0.181, z], [u, 0.181, v], [0, 0.181, 0], [0, 0.181, 0], 0xb8ab96)
  }
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    const x = 2.28 * s
    g.solid(x, 0, 0.305, 0.315, 4.93, 'metal')
    g.box(x, 0.533, 0, 0.45, 0.711, 0.44, 0x293f4b)
    g.box(x, 2.67, 0, 0.293, 4.853, 0.305, 0x2d5872)
    g.box(x, 0.885, 0, 0.319, 0.192, 0.317, yellow)
    g.box(x, 3.98, 0, 0.316, 0.171, 0.318, cream)
    g.box(x, 4.646, 0, 0.36, 0.33, 0.36, blue)
    g.strut([x, 3.96, 0], [x - 0.74 * s, 4.71, 0], 0.065, steel)
    g.strut([x, 3.96, 0], [x + 0.74 * s, 4.71, 0], 0.065, steel)
  }
}

// A heavy rubber loop stands clear of the cabinet. Two additional strips
// give the hose a continuous silhouette both in profile and from the seat.
function hose(g: Batch, start: Vec, control1: Vec, control2: Vec, end: Vec) {
  let prev = start
  for (let i = 1; i <= 16; i++) {
    const t = i / 16,
      u = 1 - t
    const next = start.map(
      (v, k) => v * u * u * u + 3 * u * u * t * control1[k] + 3 * u * t * t * control2[k] + t * t * t * end[k]
    ) as Vec
    g.strut(prev, next, 0.023, 0x171719)
    prev = next
  }
}

function cabinet({ shell: g, details: b, print: p, bulbs }: Paint, s: number) {
  const x = peco.pump.x,
    z = peco.pump.z + 3.7 * s
  const a = s < 0 ? 0 : Math.PI
  g.frame(x, z, a)
  b.frame(x, z, a)
  p.frame(x, z, a)
  island(g)
  const paint = s < 0 ? orange : 0xc54d22
  g.surface = surface.canvas
  g.box(0, 0.27, 0, 1.05, 0.174, 0.755, lead)
  g.box(0, 1.102, 0, 0.94, 1.536, 0.657, paint)
  g.box(0, 1.895, 0, 0.893, 0.091, 0.616, paint)
  for (const side of [-1, 1]) {
    const angle = a + (side < 0 ? Math.PI : 0)
    g.frame(x, z, angle)
    b.frame(x, z, angle)
    p.frame(x, z, angle)
    g.box(0, 0.754, 0.335, 0.778, 0.79, 0.05, ivory)
    g.box(0, 1.492, 0.335, 0.79, 0.629, 0.053, ironGrey)
    g.box(0, 1.183, 0.34, 0.889, 0.095, 0.086, ink)
    b.surface = surface.canvas
    for (const f of [-1, 1]) b.box(f * 0.407, 1.092, 0.342, 0.032, 1.474, 0.062, steel)
    b.box(0, 1.859, 0.33, 0.833, 0.041, 0.093, cream)
    b.box(0, 0.425, 0.367, 0.622, 0.017, 0.013, lead)
    b.box(0.252, 0.916, 0.368, 0.057, 0.044, 0.023, ink)
    b.box(0.258, 0.919, 0.381, 0.012, 0.014, 0.006, steel)
    plate(p, art.logo, 0, 0.804, 0.37, 0.467, 0.329)
    plate(p, art.dial, 0, 1.513, 0.368, 0.725, 0.562)
    if (side > 0) {
      // A folded metal lip separates the instrument glass from the enamel.
      for (const f of [-1, 1]) {
        b.box(f * 0.373, 1.513, 0.37, 0.017, 0.594, 0.021, 0xc3b89f)
        b.box(0, 1.513 + f * 0.289, 0.37, 0.733, 0.016, 0.021, 0xd4cab5)
        for (const q of [-1, 1]) {
          b.box(f * 0.373, 1.513 + q * 0.272, 0.381, 0.012, 0.012, 0.005, lead)
          b.box(f * 0.373, 1.513 + q * 0.272, 0.384, 0.009, 0.003, 0.002, ink)
        }
      }
    }
    for (const u of [-0.26, -0.13, 0, 0.13, 0.26]) b.box(u, 0.537, 0.366, 0.09, 0.019, 0.012, ink)
    if (side > 0) g.box(0, 2.779, 0, 1.866, 0.366, 0.523, blue, true)
    plate(p, s < 0 ? art.grade : art.diesel, 0, 2.779, 0.269, 1.803, 0.295)
  }
  g.frame(x, z, a)
  b.frame(x, z, a)
  p.frame(x, z, a)
  // Low enamel light box over the grade marking, as on the island
  // dispensers, with the shutoff lever docked on the cabinet's right.
  for (const w of [-0.293, 0.293]) g.box(w, 2.238, 0, 0.057, 0.73, 0.079, steel)
  g.surface = surface.light
  g.box(0, 2.582, 0, 1.701, 0.041, 0.392, 0xffd694, true)
  bulbs.add([x, 2.558, z], 0xfed18c)
  g.surface = surface.metal
  g.box(0.491, 1.305, 0.025, 0.055, 0.46, 0.213, ink)
  g.box(0.526, 1.101, 0.031, 0.079, 0.084, 0.173, lead)
  b.box(0.584, 1.273, 0.081, 0.078, 0.28, 0.122, 0x373738)
  b.strut([0.678, 1.249, 0.097], [0.727, 1.451, 0.082], 0.029, ink)
  b.strut([0.727, 1.451, 0.082], [0.587, 1.46, 0.079], 0.033, ink)
  b.strut([0.627, 1.42, 0.085], [0.491, 1.54, 0.013], 0.027, 0xadb5b1)
  b.strut([0.586, 1.176, 0.059], [0.65, 1.003, 0.061], 0.044, steel)
  hose(b, [0.651, 1.032, 0.065], [0.926, 0.267, 0.25], [1.025, 0.203, 0.402], [1.328, 0.202, 0.361])
  hose(b, [1.328, 0.202, 0.361], [1.655, 0.208, 0.346], [1.718, 0.544, 0.193], [0.465, 0.485, 0.127])
  g.box(-0.497, 1.422, 0.144, 0.082, 0.084, 0.086, steel)
  g.strut([-0.52, 1.427, 0.161], [-0.536, 1.269, 0.111], 0.023, ink)
  g.box(-0.54, 1.263, 0.113, 0.115, 0.049, 0.043, ink)
}

const height = (z: number) => 4.453 + Math.abs(z) * 0.106
function canopy({ shell: g, details: b, print: p, bulbs }: Paint) {
  const { x, z } = peco.pump
  const end = 6.6,
    wing = 5.84
  g.frame(x, z)
  b.frame(x, z)
  g.pool(0, 0, 20, 19)
  g.overhang(0, 4.917, 0, end * 2, 1.05, wing * 2)
  // Folded, outward-rising eaves with a recessed gutter over the lane.
  // This retains the light silhouette from across the boulevard.
  for (const s of [-1, 1]) {
    const edge = s * wing,
      y = height(edge),
      ridge = height(0)
    g.surface = surface.canvas
    g.quad([-end, ridge, 0], [end, ridge, 0], [end, y, edge], [-end, y, edge], 0xb6aba0)
    g.quad([-end, ridge + 0.32, 0], [end, ridge + 0.32, 0], [end, y + 0.32, edge], [-end, y + 0.32, edge], lead)
    g.box(0, y + 0.151, edge, end * 2 + 0.16, 0.376, 0.146, red, true)
    g.box(0, y - 0.067, edge, end * 2 + 0.22, 0.118, 0.227, cream, true)
    g.box(0, y + 0.367, edge, end * 2 + 0.21, 0.088, 0.205, steel, true)
    g.surface = surface.light
    g.box(0, y + 0.204, edge + s * 0.08, end * 2 + 0.126, 0.061, 0.042, 0xff5322)
    for (const q of [-1, 1]) {
      const x = end * q
      g.surface = surface.canvas
      g.quad([x, ridge, 0], [x, y, edge], [x, y + 0.32, edge], [x, ridge + 0.32, 0], 0xe73c20)
      for (const lift of [0, 0.342]) g.strut([x, ridge + lift, 0], [x, y + lift, edge], 0.049, cream)
      g.surface = surface.light
      g.strut([x + q * 0.022, ridge + 0.221, 0], [x + q * 0.022, y + 0.221, edge], 0.038, 0xff5523)
      b.surface = surface.metal
      b.box(q * 2.28, 4.393, s * 1.94, 0.253, 0.254, 4.209, ivory, true)
      b.strut([q * 2.28, 4.356, s * 2.7], [q * 2.28, y - 0.071, edge], 0.087, lead)
    }
    b.surface = surface.canvas
    for (let i = 1; i < 14; i++) {
      const v = (s * wing * i) / 14
      b.box(0, height(v) - 0.018, v, 2 * end - 0.174, 0.037, 0.035, 0x817968, true)
    }
    // Ceramic lights run down each side of the roof crease.
    for (const u of [-4.25, 0, 4.25]) {
      const v = 1.69 * s
      g.surface = surface.canvas
      g.box(u, 4.36, v, 2.588, 0.129, 0.444, 0x41494b, true)
      g.box(u, 4.492, v, 0.081, 0.271, 0.156, lead)
      g.surface = surface.light
      for (const d of [-1, 1]) g.box(u, 4.281, v + 0.104 * d, 2.404, 0.072, 0.089, 0xffe6b4, true)
      bulbs.add([x + u, 4.237, z + v], 0xffe4bc)
    }
    // Suspended lettering faces both the driver and the service street.
    const facing = (s * Math.PI) / 2
    g.frame(x, z, facing)
    p.frame(x, z, facing)
    g.surface = surface.canvas
    g.box(0, 5.067, end - 0.067, 4.28, 0.988, 0.35, blue, true)
    for (const q of [-1, 1]) g.box(2.16 * q, 5.067, end - 0.067, 0.076, 0.988, 0.38, red, true)
    plate(p, art.peco, 0, 5.067, end + 0.124, 4.148, 0.873)
    g.frame(x, z)
  }
  g.surface = surface.canvas
  g.box(0, 4.346, 0, 13.07, 0.229, 0.291, 0x55595a, true)
  g.surface = surface.render
}

export function pumps(site: Paint) {
  for (const s of [-1, 1]) cabinet(site, s)
  canopy(site)
}
