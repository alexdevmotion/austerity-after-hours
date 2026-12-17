import { peco, pecoLane } from '../../peco-site.ts'
import { Batch, surface, type Vec } from '../batch.ts'
import { turned } from '../estuary.ts'
import { art, blue, cream, ink, ivory, lead, orange, plate, red, steel, type Paint, yellow } from './paint.ts'

// Two cords leading back from the mast, as in the PECO night photographs.
// The loose lower corners catch the same gusts as curtains and street flags.
function pennants(b: Batch, start: Vec, end: Vec, sag: number) {
  b.frame(0, 0)
  const count = Math.round(Math.hypot(start[0] - end[0], start[2] - end[2]) / 0.79)
  const point = (i: number): Vec => {
    const t = i / count
    return [
      start[0] + (end[0] - start[0]) * t,
      start[1] + (end[1] - start[1]) * t - sag * (4 * t * (1 - t)),
      start[2] + (end[2] - start[2]) * t,
    ]
  }
  const colors = [0xe46c42, 0xd8ad52, 0xebd2a4, 0x417197, 0xd8492e, 0xefb636]
  for (let i = 0; i < count; i++) {
    b.surface = surface.canvas
    b.strut(point(i), point(i + 1), 0.016, lead)
    if (i === 0 || i === count - 1 || i === 9) continue
    b.surface = surface.fabric
    const [x, y, z] = point(i + 0.5)
    const tip: Vec = [x + 0.123, y - 0.43 + 0.061 * Math.cos(i * 3.49), z + 0.117 * Math.sin(i * 1.72)]
    b.quad(tip, tip, point(i + 0.783), point(i + 0.217), colors[i % colors.length])
  }
}

// White enamel light boxes around an open ring, with a red illuminated
// direction arrow visible to drivers arriving from the works.
function mast({ shell: g, print: p, details: b, bulbs }: Paint) {
  const x = -650.6,
    z = 369.65,
    yaw = 2.19,
    y = 6.53
  g.frame(x, z, yaw)
  g.solid(0, 0, 1.13, 1.13, 4.77)
  g.overhang(0, 7.37, 0, 5.08, 6.14, 0.65)
  g.pool(0, 0, 3, 3)
  g.box(0, 0.348, 0, 1.13, 0.696, 1.13, 0x897b6c)
  g.surface = surface.canvas
  g.box(0, 2.76, 0, 0.736, 4.28, 0.512, blue)
  g.box(0, 7.01, 0, 0.29, 6.16, 0.258, lead)
  const r = 2.074,
    w = 0.299
  function pt(i: number, radius: number, depth: number): Vec {
    const t = (i * Math.PI) / 16
    return [Math.cos(t) * radius, y + Math.sin(t) * radius, depth]
  }
  for (let i = 0; i < 32; i++) {
    for (const radius of [r, r - w]) {
      g.surface = surface.canvas
      g.quad(
        pt(i, radius, 0.174),
        pt(i + 1, radius, 0.174),
        pt(i + 1, radius, -0.174),
        pt(i, radius, -0.174),
        steel
      )
    }
    for (const s of [-1, 1]) {
      g.surface = surface.light
      g.quad(
        pt(i, r, s * 0.174),
        pt(i + 1, r, s * 0.174),
        pt(i + 1, r - w, s * 0.174),
        pt(i, r - w, s * 0.174),
        0xffcf82
      )
    }
  }
  g.surface = surface.canvas
  g.box(0, y, -0.208, 4.82, 0.38, 0.106, red, true)
  for (const s of [-1, 1]) {
    const face = yaw + (s < 0 ? Math.PI : 0)
    b.frame(x, z, face)
    p.frame(x, z, face)
    b.surface = surface.canvas
    for (let i = -1; i <= 1; i++) b.box(i * 0.242, 2.634, 0.258, 0.114, 3.876, 0.031, cream)
    b.surface = surface.light
    for (const h of [-0.123, 0, 0.123]) {
      b.box(0, y + h, 0.211, 4.65, 0.071, 0.04, 0xff3514)
    }
    const tip = 2.991 * s
    g.frame(x, z, face)
    g.surface = surface.light
    g.quad(
      [2.31 * s, y - 0.516, 0.215],
      [tip, y, 0.215],
      [2.31 * s, y + 0.516, 0.215],
      [2.31 * s, y - 0.516, 0.215],
      0xff3819
    )
    g.surface = surface.canvas
    for (let i = 0; i < 4; i++) {
      const v = y + 1.93 - i * 1.287
      g.box(0, v, 0.193, 0.862, 0.875, 0.248, blue, true)
      plate(p, art.letter(i), 0, v, 0.33, 0.79, 0.799)
    }
    for (const u of [9.25, 10.06]) {
      const half = u < 10 ? 1.008 : 1.234
      g.quad([-half, u, 0.153], [0, u + 0.411, 0.153], [half, u, 0.153], [0, u - 0.411, 0.153], 0x104f88)
      g.surface = surface.light
      g.quad([-half * 0.89, u, 0.17], [0, u + 0.348, 0.17], [half * 0.89, u, 0.17], [0, u - 0.348, 0.17], 0xffdb88)
      g.surface = surface.canvas
      plate(p, art.peco, 0, u, 0.18, half * 0.967, 0.354)
    }
    bulbs.add(g.point(0.89, y + 0.003, 0.285), 0xff3f18)
    bulbs.add(g.point(0, 9.276, 0.216), 0xffca7a)
  }
  pennants(b, [x, 10.06, z], [peco.cashier.x + 5.847, 4.322, peco.cashier.z - 0.17], 0.65)
  pennants(b, [x, 4.52, z], [peco.pump.x + 6.6, 5.32, peco.pump.z + 5.84], 0.64)
  // The pump manufacturer's sunburst sits on a framed plinth by the exit.
  for (const [x, z, a] of [
    [-650.52, 351.76, 1.064],
    [-690.15, 365.37, -1.44],
  ]) {
    g.frame(x, z, a)
    g.solid(0, 0, 2.45, 0.42, 2.49, 'metal')
    g.pool(0, 0, 4.4, 1.3)
    g.surface = surface.metal
    for (const s of [-1, 1]) g.box(s * 0.743, 0.484, 0, 0.119, 0.968, 0.112, steel)
    g.surface = surface.canvas
    g.box(0, 1.596, 0, 2.46, 1.988, 0.267, yellow, true)
    for (const s of [-1, 1]) {
      g.box(0, 1.596, 0.132 * s, 2.216, 1.787, 0.039, 0xf1dfb8)
      p.frame(x, z, a + (s < 0 ? Math.PI : 0))
      plate(p, art.logo, 0, 1.607, 0.158, 2.145, 1.693)
    }
  }
}

function arrow(g: Batch, offset: number, size: number) {
  const { x, z, yaw } = pecoLane(offset)
  g.frame(x, z, yaw)
  const pt = (u: number, v: number): Vec => [u * size, 0.016, v * size]
  const white = 0xe6dcbf
  g.quad(pt(-0.23, -0.27), pt(0.23, -0.27), pt(0.23, 1.59), pt(-0.23, 1.59), white)
  g.quad(pt(-0.932, -0.27), pt(0, -1.61), pt(0.932, -0.27), pt(-0.932, -0.27), white)
}

function parking({ shell: g, print: p, details: b }: Paint) {
  const { x, z, yaw } = peco.parking
  b.frame(x, z, yaw)
  b.surface = surface.canvas
  for (const u of [-1, 1]) b.box(u * 1.925, 0.009, 0, 0.127, 0.013, 6.012, cream)
  b.box(0, 0.009, -2.974, 3.726, 0.013, 0.126, cream)
  const a = 1.242,
    px = x - 4.21,
    pz = z - 1.42
  g.frame(px, pz, a)
  p.frame(px, pz, a)
  g.surface = surface.canvas
  g.solid(0, 0, 0.185, 0.185, 2.29, 'metal')
  g.box(0, 1.04, 0, 0.071, 2.08, 0.071, steel)
  g.box(0, 2.172, 0, 0.601, 0.803, 0.087, blue, true)
  plate(p, art.sign, 0, 2.172, 0.052, 0.56, 0.779)
}

function linework({ details: b }: Paint) {
  b.surface = surface.canvas
  for (const m of [-27.42, -22.73, 6.534, 15.46, 21.3]) arrow(b, m, 0.917)
  const { x, z } = peco.pump
  b.frame(x, z)
  for (const s of [-1, 1]) {
    b.box(3.2, 0.009, 2.39 * s, 39.6, 0.013, 0.134, ivory)
    for (let j = 0; j < 4; j++) {
      const u = j * 6
      b.box(u, 0.009, 1.939 * s, 0.17, 0.011, 0.781, yellow)
      b.box(u, 0.011, 2.328 * s, 0.781, 0.011, 0.12, yellow)
    }
  }
  b.box(-2.611, 0.009, 0, 0.211, 0.013, 4.613, ivory)
  // Border the separate slip into the parking spot.
  for (let i = 0; i < 4; i++) b.box(18.23 + i * 1.875, 0.008, -5.918, 0.859, 0.009, 0.12, cream)
}

function direction(site: Paint, x: number, z: number, a: number, entry: boolean) {
  const { shell: g, print: p } = site
  g.frame(x, z, a)
  p.frame(x, z, a)
  g.solid(0, 0, 0.755, 0.151, 0.93, 'metal')
  g.surface = surface.metal
  for (const s of [-1, 1]) g.box(s * 0.28, 0.327, 0, 0.051, 0.654, 0.07, steel)
  g.surface = surface.canvas
  g.box(0, 0.723, 0, 1.206, 0.534, 0.142, blue, true)
  plate(p, entry ? art.entry : art.exit, 0, 0.723, 0.078, 1.16, 0.487)
}

function border({ shell: g, details: b, bulbs }: Paint) {
  for (const x of [-653, -660, -667, -674, -681, -688]) {
    const z = 370.9
    g.frame(x, z)
    g.surface = surface.render
    g.solid(0, 0, 6.991, 0.93, 0.33)
    g.pool(0, 0, 10, 2.163)
    g.box(0, 0.159, 0, 7, 0.318, 0.941, 0x8d8171)
    g.box(0, 0.316, 0, 6.855, 0.055, 0.809, 0x59422a)
    b.frame(x, z)
    b.surface = surface.canvas
    // Low winter boxwood, with ochre tips and exposed soil beneath.
    for (let j = 0; j < 13; j++) {
      const u = (j - 6) * 0.51,
        twist = Math.sin(x + j * 19)
      const y = 0.562 + 0.079 * twist
      turned(
        b,
        u,
        twist * 0.062,
        [
          [0.274, 0.229],
          [y, 0.379],
          [y + 0.21, 0.302],
          [y + 0.255, 0],
        ],
        j % 3 === 0 ? 0x887433 : 0x5d6134,
        5
      )
    }
  }
  for (const x of [-652.5, -664, -678, -690]) {
    const z = 370.2
    g.frame(x, z)
    g.surface = surface.canvas
    g.solid(0, 0, 0.416, 0.331, 1.047, 'metal')
    g.box(0, 0.532, 0, 0.408, 1.064, 0.324, blue)
    g.surface = surface.light
    g.box(0, 0.568, 0, 0.432, 0.87, 0.337, 0xf8c07c)
    g.pool(0, -0.7, 3.56, 4.21, 0xc77223)
    bulbs.add([x, 0.62, z - 0.19], 0xffbf6b)
  }
  // Neck-high chain posts in the planted verge leave the queue open.
  for (let i = 0; i < 6; i++) {
    const x = -657 - i * 5.31,
      z = 366.91
    g.frame(x, z)
    g.surface = surface.canvas
    g.solid(0, 0, 0.221, 0.221, 1.109, 'metal')
    turned(
      g,
      0,
      0,
      [
        [0, 0.121],
        [0.134, 0.115, ink],
        [0.158, 0.071, ink],
        [0.49, 0.071],
        [0.721, 0.071, red],
        [0.97, 0.071],
        [1.046, 0.102, orange],
        [1.138, 0, red],
      ],
      ivory,
      7
    )
    if (i === 5) continue
    g.solid(-2.655, 0, 5.31, 0.064, 0.874, 'metal')
    b.frame(x, z)
    const sag = (j: number): Vec => [(-5.31 * j) / 10, 0.896 - 0.293 * Math.sin((Math.PI * j) / 10), 0]
    for (let j = 0; j < 10; j++) b.strut(sag(j), sag(j + 1), 0.012, lead)
  }
}

export function apron(site: Paint) {
  mast(site)
  direction(site, -649.97, 365.716, 1.724, true)
  direction(site, -693.287, 355.82, 1.18, false)
  parking(site)
  linework(site)
  border(site)
}
