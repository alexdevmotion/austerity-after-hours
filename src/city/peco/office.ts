import { peco } from '../../peco-site.ts'
import { Batch, surface, type Vec } from '../batch.ts'
import { turned } from '../estuary.ts'
import { art, blue, cream, ink, ivory, lead, plate, red, steel, type Paint } from './paint.ts'

// The service opening faces the pumps. Leave the space directly behind
// the sill clear for the cashier and the path in front open on both sides.
const origin = peco.cashier
const front = origin.z + 0.8
const half = 5.67,
  depth = 6.51
function frame(site: Paint, dx = 0, dz = 0, a = 0) {
  for (const g of [site.shell, site.details, site.print]) g.frame(origin.x + dx, front + dz, a)
}

function name(site: Paint) {
  const { shell: g, print: p, details: b } = site
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    g.box(3.127 * s, 4.103, 0, 2.489, 0.919, 0.137, red, true)
    plate(p, s < 0 ? art.petrol : art.oil, 3.127 * s, 4.103, 0.078, 2.433, 0.853)
    g.box(s * 3.48, 3.678, 0, 0.052, 0.927, 0.058, lead)
  }
  g.box(0, 3.699, 0, 8.739, 0.065, 0.066, lead)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.939
    g.box(x, 4.181, 0, 0.913, 1.083, 0.169, blue, true)
    plate(p, art.letter(i), x, 4.181, 0.097, 0.883, 1.053)
    b.box(x, 3.74, 0, 0.046, 0.83, 0.056, ink)
  }
}

// A repeating range of spare parts, tins and engine oil. A single row
// has been pushed forward on a shelf that is almost out of stock.
function display(site: Paint, width: number) {
  const { shell: g, details: b, print: p } = site
  g.surface = surface.canvas
  g.box(0, 1.438, 0, width, 2.85, 0.159, 0x96402c)
  g.box(0, 0.381, 0.269, width, 0.74, 0.58, cream)
  b.surface = surface.canvas
  for (const s of [-1, 1]) {
    b.box(s * width * 0.244, 0.392, 0.579, width * 0.458, 0.657, 0.042, ivory)
    b.box(s * 0.17, 0.577, 0.613, 0.061, 0.061, 0.036, ink)
  }
  for (let j = 0; j < 4; j++) {
    const y = 0.753 + j * 0.492
    g.box(0, y, 0.291, width, 0.051, 0.589, ink, true)
    const n = j === 3 ? 6 : 9
    for (let i = 0; i < n; i++) {
      if ((j === 0 && i > 4) || (j === 2 && (i === 6 || i === 7))) continue
      const x = ((i - (n - 1) * 0.5) * width) / (n + 0.25)
      const h = y + 0.031
      if (j === 3) {
        b.box(x, h + 0.177, 0.34, 0.357, 0.35, 0.386, 0xce7e34)
        plate(p, art.parts, x, h + 0.177, 0.542, 0.34, 0.314, 0xe5a05c)
      } else if (j === 1) {
        b.box(x, h + 0.129, 0.376, 0.221, 0.257, 0.231, blue)
        b.box(x, h + 0.272, 0.376, 0.229, 0.035, 0.238, steel)
        plate(p, art.can, x, h + 0.126, 0.5, 0.219, 0.254, 0xe4cba7)
      } else {
        const color = j === 0 ? 0xc4882e : 0x758275
        turned(
          b,
          x,
          0.414,
          [
            [h, 0.102],
            [h + 0.262, 0.101],
            [h + 0.307, 0.062],
            [h + 0.336, 0.049],
            [h + 0.374, 0.049, cream],
            [h + 0.374, 0, cream],
          ],
          color,
          6
        )
        b.panel(x, h + 0.158, 0.517, 0.118, 0.074, undefined, 0xe8c580)
      }
    }
  }
}

function offices(site: Paint) {
  const { shell: g, details: b, print: p } = site
  frame(site)
  // The cashier is a physical resident. Three walls enclose a real
  // recess between the window sill and the partition behind the desk.
  for (const s of [-1, 1]) g.solid((s * (half + 1.04)) / 2, -depth * 0.5, half - 1.04, depth + 0.07, 3.664)
  g.solid(0, -(depth + 2.49) / 2, 2.08, depth - 2.49, 3.664)
  g.pool(0, -depth * 0.5, half * 2.7, depth * 2.19)
  g.surface = surface.render
  g.box(0, -0.024, -depth * 0.5, half * 2, 0.066, depth, 0x806753)
  // Recesses back from the window make the interior visible behind
  // the mullions. Keep the floor at street height beneath the clerk.
  g.box(0, 1.649, -depth + 0.064, half * 2, 3.287, 0.148, 0xba7c52)
  g.box(-half + 0.057, 1.649, -depth * 0.5, 0.123, 3.287, depth, 0xc68453)
  g.surface = surface.canvas
  g.box(0, 1.585, -2.564, 3.26, 3.165, 0.146, 0xdfb57b)
  for (const s of [-1, 1]) g.box(s * 1.595, 1.732, -1.754, 0.095, 3, 0.761, 0xa7724b)
  g.box(0, 0.419, -0.046, half * 2, 0.834, 0.11, 0x8c3626)
  g.box(half - 0.051, 0.419, -depth * 0.5, 0.117, 0.834, depth, 0xa82e26)
  g.surface = surface.metal
  for (const s of [-1, 1]) g.box(half * s, 1.678, -depth + 0.121, 0.16, 3.34, 0.189, steel)
  g.surface = surface.canvas
  for (let j = 0; j <= 6; j++) {
    if (j === 3) continue // Leave the cashier's opening clear.
    const x = ((j - 3) * half) / 3
    g.box(x, 1.723, -0.023, 0.102, 3.34, 0.146, ink)
    if (j === 0 || j === 6) continue
    for (const s of [-1, 1]) b.box(x + 0.051 * s, 1.71, 0.045, 0.014, 3.09, 0.011, steel)
  }
  for (let j = 1; j <= 3; j++) g.box(half, 1.68, (-j * depth) / 4, 0.103, 3.32, 0.121, ink)
  for (const [h, l] of [
    [0.85, 0.091],
    [2.43, 0.123],
    [2.958, 0.113],
  ]) {
    g.box(0, h, 0, half * 2, l, 0.137, ink, true)
    g.box(half, h, -depth * 0.5, 0.142, l, depth, ink, true)
  }
  for (const s of [-1, 1]) {
    g.box(s * 3.334, 2.708, 0, 4.626, 0.44, 0.066, 0x902b19)
    for (let i = 0; i < 2; i++) {
      const x = s * (2.03 + 1.865 * i)
      plate(p, i === 0 ? art.oil : art.spare, x, 2.706, 0.065, 1.72, 0.38, 0xe5b184)
    }
    g.box(s * 1.049, 1.61, 0.031, 0.071, 1.579, 0.119, ink)
  }
  for (let i = 0; i < 3; i++) {
    const x = ((i + 0.5) * depth) / 3
    b.box(half + 0.074, 2.357, -x, 0.063, 0.723, 0.062, lead)
  }
  g.box(0, 2.697, 0, 1.994, 0.483, 0.088, blue)
  plate(p, art.cashier, 0, 2.684, 0.072, 1.925, 0.391)
  // Broad overhanging slab on tapered supports. The west wall also
  // identifies the office to a driver coming in from the service street.
  g.box(0, 3.219, -2.817, 12.896, 0.484, 8.851, ivory, true)
  g.box(0, 3.013, -2.817, 12.932, 0.061, 8.958, 0x984336, true)
  g.box(0, 3.479, -2.817, 12.996, 0.088, 8.971, lead, true)
  g.overhang(0, 3.23, -2.817, 13, 0.622, 8.967)
  for (const s of [-1, 1]) {
    const x = s * 5.844
    g.solid(x, 0.709, 0.446, 0.719, 3.12)
    g.surface = surface.render
    g.box(x, 1.503, 0.704, 0.378, 3.006, 0.6, ivory)
    g.quad(
      [x - 0.191, 0.022, 0.986],
      [x - 0.191, 2.937, 0.986],
      [x - 0.191, 2.937, 1.501],
      [x - 0.191, 0.022, 1.061],
      0xdfcfaf
    )
    g.surface = surface.canvas
    g.box(x, 0.217, 0.71, 0.452, 0.436, 0.671, 0x6d655a)
    g.box(x, 1.62, 1.01, 0.198, 2.357, 0.019, red)
  }
  g.surface = surface.light
  for (const u of [-3.881, 0, 3.881]) {
    g.box(u, 2.905, 0.703, 1.773, 0.07, 0.131, 0xffdb94, true)
    g.box(u, 2.89, -1.94, 1.86, 0.09, 0.237, 0xffdea6, true)
    g.pool(u, 1.156, 5.63, 4.117, 0xefaf6a)
    site.bulbs.add(g.point(u, 2.84, 0.766), 0xffd49d)
  }
  g.box(0, 3.017, 1.668, 12.822, 0.038, 0.051, 0xff4b19)
  g.box(6.47, 3.017, -2.812, 0.053, 0.041, 8.92, 0xff4b19)
  frame(site, 0, 0.818)
  name(site)
  frame(site, 5.847, -3.04, Math.PI / 2)
  g.box(0, 3.92, 0, 4.23, 0.846, 0.141, blue, true)
  for (const x of [-1.57, 1.57]) g.box(x, 3.669, 0, 0.058, 0.54, 0.064, lead)
  plate(p, art.peco, 0, 3.922, 0.079, 4.116, 0.764)
  frame(site, -half - 0.027, -depth / 2, -Math.PI / 2)
  g.box(0, 1.961, 0.068, 4.267, 1.453, 0.098, 0xa53319)
  plate(p, art.peco, 0, 1.969, 0.126, 4.12, 1.295)
  frame(site, 0, -depth, Math.PI)
  g.box(-2.575, 1.073, 0.012, 1.252, 2.143, 0.15, 0x38515b)
  b.box(-2.207, 1.016, 0.134, 0.072, 0.326, 0.065, steel)
  plate(p, art.door, -2.575, 1.67, 0.104, 0.891, 0.256)
}

function curtains(g: Batch, x: number, z: number, side: number) {
  g.surface = surface.canvas
  const point = (i: number, j: number): Vec => {
    const h = [0.9, 1.512, 2.403][j],
      w = [0.659, 0.209, 0.945][j]
    return [x + (side * w * i) / 10, h + 0.038 * Math.sin((i * Math.PI) / 4), z + (i % 2 ? 0.054 : -0.054)]
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 10; i++) {
      g.quad(point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1), i % 2 ? 0xa4894a : 0xdfbe73)
    }
  g.box(x + 0.118 * side, 1.507, z + 0.112, 0.256, 0.043, 0.039, 0xb94129)
}

function flower(g: Batch, x: number, y: number, z: number) {
  g.surface = surface.canvas
  turned(
    g,
    x,
    z,
    [
      [y, 0.083],
      [y + 0.149, 0.121],
      [y + 0.171, 0.129, cream],
      [y + 0.172, 0, 0x362a1f],
    ],
    0xc06c3d,
    7
  )
  for (let i = 0; i < 8; i++) {
    const u = x + Math.sin(i * 2.45) * 0.13,
      v = z + Math.cos(i * 2.45) * 0.113
    const h = y + 0.254 + 0.028 * (i % 4)
    g.strut([x, y + 0.158, z], [u, h, v], 0.018, 0x374e26)
    const leaf: Vec = [x, y + 0.222, z]
    const tip: Vec = [u + (u - x) * 0.48, h - 0.051, v + (v - z) * 0.48]
    const vein: Vec = [u, h - 0.03, v]
    for (const s of [-1, 1]) {
      g.quad(
        leaf,
        [u - (v - z) * s * 0.48, h - 0.049, v + (u - x) * s * 0.48],
        tip,
        vein,
        s < 0 ? 0x526434 : 0x74884a
      )
    }
    if (i <= 2) continue
    // Radial petals with a shallow fold and a warm central eye.
    for (let k = 0; k < 5; k++) {
      const t = i + (Math.PI * 2 * k) / 5,
        a = Math.cos(t),
        b = Math.sin(t)
      const petal = (d: number, q: number, r: number): Vec => [u + a * d - b * q, h + 0.02 + b * d + a * q, v + r]
      g.quad(
        petal(0, 0, 0.012),
        petal(0.027, -0.023, 0.015),
        petal(0.05, 0, -0.006),
        petal(0.028, 0.021, 0.009),
        k % 2 ? 0xa51215 : 0xea3025
      )
    }
    g.panel(u, h + 0.02, v + 0.016, 0.012, 0.014, undefined, 0xea9b36)
  }
}

function coupons(site: Paint) {
  const { shell: g, details: b, print: p } = site
  frame(site)
  g.surface = surface.canvas
  g.box(0, 0.915, 0, 2.04, 0.184, 0.146, red)
  g.box(0, 1.009, 0.122, 2.272, 0.055, 0.523, 0x926035)
  b.surface = surface.canvas
  b.box(0, 1.003, 0.386, 2.294, 0.047, 0.039, 0xc7ab73)
  g.solid(0, 0.065, 2.27, 0.542, 1.03)
  b.box(-1.463, 1.717, 0.025, 0.707, 0.892, 0.112, 0xa78562)
  b.box(1.468, 2.155, 0.046, 0.73, 0.194, 0.044, 0x651e15)
  plate(p, art.instructions, -1.463, 1.717, 0.084, 0.701, 0.881)
  plate(p, art.price, 0, 0.584, 0.081, 1.784, 0.373)
  plate(p, art.calendar, 0.615, 1.949, -2.476, 0.511, 0.643, 0xded4af)
  plate(p, art.motor, -0.63, 2.141, -2.477, 0.942, 0.24, 0xf5dfbd)
  plate(p, art.noSmoking, 1.468, 2.155, 0.072, 0.722, 0.185)
  // Mechanical ticket stamp, folded ledger, coin return and chits on
  // the counter. Only the outer ends are occupied by props.
  b.box(-0.726, 1.094, 0.047, 0.38, 0.119, 0.296, 0x3e5c4d)
  b.box(-0.735, 1.188, 0.023, 0.217, 0.146, 0.219, 0x2d3938)
  b.box(-0.735, 1.241, 0.106, 0.227, 0.034, 0.141, steel)
  b.strut([-0.794, 1.274, 0.036], [-0.64, 1.368, 0.113], 0.025, ink)
  b.box(-0.611, 1.38, 0.114, 0.117, 0.039, 0.037, red)
  b.box(-0.334, 1.087, 0.13, 0.289, 0.098, 0.172, 0xc0ad87)
  for (let i = 0; i < 5; i++) b.box(-0.334, 1.05 + i * 0.018, 0.217, 0.289, 0.005, 0.003, 0xe6d6ae)
  b.box(-0.447, 1.09, 0.131, 0.011, 0.109, 0.177, 0x646e6a)
  p.quad(
    [-0.484, 1.14, 0.216],
    [-0.189, 1.14, 0.216],
    [-0.189, 1.14, 0.043],
    [-0.484, 1.14, 0.043],
    0xffffff,
    art.coupon
  )
  b.box(0.463, 1.051, 0.105, 0.311, 0.031, 0.269, 0x6e3d25)
  b.box(0.463, 1.076, 0.105, 0.302, 0.026, 0.26, cream)
  for (let i = 0; i < 6; i++) b.box(0.46, 1.091, -0.008 + i * 0.036, 0.237, 0.002, 0.003, lead)
  b.box(0.392, 1.091, 0.102, 0.003, 0.002, 0.25, 0xad6c58)
  b.strut([0.382, 1.096, 0.219], [0.528, 1.096, 0.084], 0.005, 0x223e69)
  b.strut([0.528, 1.096, 0.084], [0.548, 1.096, 0.065], 0.005, steel)
  b.box(0.103, 1.047, 0.119, 0.201, 0.019, 0.162, 0x495551)
  for (const s of [-1, 1]) {
    b.box(0.103 + s * 0.095, 1.065, 0.119, 0.013, 0.028, 0.162, steel)
    b.box(0.103, 1.065, 0.119 + s * 0.075, 0.194, 0.028, 0.013, steel)
  }
  for (const [x, z, r] of [
    [0.088, 0.097, 0.022],
    [0.145, 0.128, 0.021],
    [0.055, 0.15, 0.018],
  ]) {
    turned(
      b,
      x,
      z,
      [
        [1.057, r],
        [1.061, r],
        [1.062, 0, 0xddc179],
      ],
      0xb79a57,
      9
    )
  }
  flower(b, 0.861, 1.037, 0.101)
  for (const s of [-1, 1]) {
    curtains(b, 5.576 * s, -0.171, -s)
    flower(b, s * 3.362, 0.896, -0.159)
    b.box(s * 3.343, 0.864, -0.168, 1.028, 0.051, 0.345, ink)
    frame(site, 0, 0)
    plate(p, art.logo, 4.274 * s, 1.794, 0.054, 0.555, 0.437)
  }
}

export function office(site: Paint) {
  offices(site)
  frame(site, 3.551, -3.76)
  display(site, 2.924)
  frame(site, -3.637, -3.49)
  display(site, 2.924)
  frame(site, 1.575, -4.88, Math.PI / 2)
  display(site, 2.782)
  coupons(site)
}
