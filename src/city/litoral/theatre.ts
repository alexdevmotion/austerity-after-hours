import { type Batch, surface, type Vec } from '../batch.ts'
import { art } from './paint.ts'
import { azure, bed, blue, cocoa, coral, navy, pennants, sand, tar, white, yellow } from './props.ts'
import { slab } from './shape.ts'

const z = 1034,
  x = 900

function stage(g: Batch, b: Batch) {
  g.frame(x, z)
  b.frame(x, z)
  g.surface = b.surface = surface.canvas
  for (let i = 0; i < 21; i++) {
    const u = (i - 10) * 0.845
    slab(g, u, 0.05, 0, 0.837, 8.489, [0xb17449, 0x966441, 0xb27b51][i % 3])
  }
  g.box(0, 3.892, -4.711, 18.181, 7.743, 0.814, navy)
  g.solid(0, -4.711, 18.181, 0.814, 7.743)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const u = s * (6.693 + i * 0.534),
        y = 3.56 - i * 0.216
      g.box(u, y, -3.993 + i * 0.713, 0.731, 2 * y, 0.755, i % 2 ? white : peach)
      g.solid(u, -3.993 + i * 0.713, 0.727, 0.756, 2 * y)
    }
    const u = s * 8.112
    g.box(u, 1.874, 2.139, 1.24, 3.75, 1.227, tar)
    g.solid(u, 2.139, 1.24, 1.227, 3.75)
    for (let j = 0; j < 3; j++) g.panel(u, 0.646 + 1.178 * j, 2.768, 1.136, 1.116, art.grille)
    g.box(s * 11.111, 2.341, -2.631, 4.173, 4.671, 8.729, 0xf4ddaf)
    g.solid(s * 11.111, -2.631, 4.173, 8.729, 4.671)
    g.box(s * 11.111, 4.705, -2.637, 5.376, 0.288, 9.996, white, true)
    g.panel(s * 11.365, 1.447, 1.751, 1.701, 2.799, art.glass(3))
    b.panel(s * 9.772, 1.758, 1.756, 1.086, 1.954, art.poster(s > 0 ? 1 : 2))
  }
  // An acoustic shell of pleated reinforced-concrete fans, open to the
  // beach breeze. Raised folds end in alternating ivory and coral reveals.
  function p(i: number, edge: number, lift: number): Vec {
    const a = -1 + i / 8
    return [
      a * (edge ? 11.066 : 8.868),
      (edge ? 7.46 : 6.938) + (i % 2 ? 0.619 : 0) - 1.21 * a * a + lift,
      edge ? 6.28 - 2.67 * a * a : -5.164,
    ]
  }
  for (let i = 0; i < 16; i++) {
    g.quad(p(i, 1, 0), p(i + 1, 1, 0), p(i + 1, 0, 0), p(i, 0, 0), i % 2 ? white : peach)
    g.quad(p(i, 1, -0.221), p(i + 1, 1, -0.221), p(i + 1, 1, 0), p(i, 1, 0), i % 2 ? 0xb75937 : white)
  }
  g.overhang(0, 6.968, 0.47, 21.339, 1.724, 10.608)
  g.box(0, 6.557, 4.219, 12.112, 0.15, 0.142, tar, true)
  for (let i = -5; i <= 5; i++) {
    const a = i * 1.081
    g.box(a, 6.239, 4.219, 0.52, 0.553, 0.656, tar, true)
    g.surface = surface.light
    g.box(a, 6.058, 4.239, 0.409, 0.284, 0.737, [0xffd183, 0xe97538, 0x51b9cf][(i + 6) % 3], true)
    g.surface = surface.canvas
  }
  // Hand-set mosaic of the sea, a low sun and sails on the back wall.
  const behind = -4.287
  g.panel(0, 3.24, behind, 11.878, 6.235, art.stage, blue)
  for (let j = 0; j < 18; j++) {
    const pt = (i: number): Vec => [
      2.26 + Math.cos((i * Math.PI) / 9) * 1.527,
      3.718 + Math.sin((i * Math.PI) / 9) * 1.527,
      behind + 0.014,
    ]
    const c: Vec = [2.26, 3.718, behind + 0.014]
    g.quad(c, c, pt(j), pt(j + 1), j < 9 ? yellow : coral, art.stage)
  }
  for (let i = 0; i < 4; i++) {
    const y = 1.008 + i * 0.385
    g.panel(0, y, -4.217, 11.695, 0.214, art.stage, i % 2 ? azure : 0xd9d3a6)
  }
  for (const i of [-1, 0, 1]) {
    const u = i * 2.83 - 1.621,
      y = i === 0 ? 5.622 : 4.15
    const sail: Vec = [u, y, -4.187]
    g.quad([u - 1.351, 2.264, -4.187], [u, 2.264, -4.187], sail, sail, white, art.stage)
    g.quad(
      [u + 0.128, 2.266, -4.179],
      [u + 0.904, 2.266, -4.179],
      [u + 0.128, y - 0.638, -4.179],
      [u + 0.128, y - 0.638, -4.179],
      i === 0 ? coral : sand,
      art.stage
    )
    g.quad(
      [u - 0.974, 1.834, -4.162],
      [u + 0.641, 1.834, -4.162],
      [u + 1.159, 2.112, -4.162],
      [u - 1.502, 2.112, -4.162],
      ink,
      art.stage
    )
  }
  for (let j = 0; j < 9; j++) b.box(0, 0.558 + 0.609 * j, -4.102, 11.781, 0.017, 0.024, 0x594e48)
  for (let j = -9; j <= 9; j++) b.box(j * 0.616, 3.198, -4.109, 0.011, 5.825, 0.022, 0x2d515a)
  g.frame(x, z - 5.144, Math.PI)
  g.panel(0, 3.875, 0.024, 13.787, 2.782, art.theatre)
}

const ink = 0x304647,
  peach = 0xe6b697

function seating(g: Batch, b: Batch) {
  // Separate low tiers and generous cross aisles. Collisions follow the
  // ends of each bank so a visitor can walk the entire centre aisle.
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const r = 14.746 + i * 1.837
      const height = 0.385 + 0.207 * i
      for (let j = 0; j < 3; j++) {
        const a = s * (0.267 + j * 0.313)
        const u = x + r * Math.sin(a),
          v = z + r * Math.cos(a)
        g.frame(u, v, a)
        b.frame(u, v, a)
        const w = r * 0.261
        g.box(0, (height - 0.121) * 0.5, 0, w, height - 0.121, 1.29, peach)
        g.solid(0, 0, w, 1.24, height + 0.312)
        g.box(0, height - 0.051, 0, w + 0.071, 0.114, 0.619, i % 2 ? 0xa35b34 : 0xb76136, true)
        g.box(0, height + 0.289, 0.252, w, 0.293, 0.126, i % 2 ? 0xd27d49 : 0xc57942, true)
        for (const f of [-0.419, 0, 0.419])
          b.strut([w * f, height - 0.126, 0.246], [w * f, height + 0.258, 0.246], 0.031, tar)
        for (let k = 1; k < 7; k++)
          for (const dz of [-0.068, 0.068])
            b.panel((k / 7 - 0.5) * w, height + 0.286, 0.252 + dz, 0.023, 0.278, undefined, cocoa)
      }
    }
}

function floodlights(g: Batch, b: Batch) {
  for (const s of [-1, 1])
    for (const j of [0, 1]) {
      const u = s * (15.846 + j * 8.863),
        v = 4.493 + j * 16.176
      g.frame(x + u, z + v, -s * (j === 0 ? 1.783 : 2.324))
      b.frame(x + u, z + v, -s * (j === 0 ? 1.783 : 2.324))
      g.box(0, 6.196, 0, 1.094, 12.392, 1.056, white)
      g.solid(0, 0, 1.119, 1.069, 12.39)
      for (const y of [10.272, 12.274]) g.box(0, y, 1.069, 1.735, 0.223, 3.151, white, true)
      g.box(0, 11.171, 1.644, 1.453, 1.518, 1.075, 0x404040, true)
      b.surface = surface.light
      for (const a of [-1, 1])
        for (const c of [-1, 1]) b.box(a * 0.34, 11.168 + 0.365 * c, 2.192, 0.474, 0.49, 0.065, 0xe6cd96, true)
      b.surface = surface.canvas
    }
}

export function summerTheatre(g: Batch, b: Batch) {
  stage(g, b)
  seating(g, b)
  floodlights(g, b)
  g.frame(x, z)
  b.frame(x, z)
  // The garden entrance is a pair of white screen walls like those
  // framing the approach in the period photographs.
  for (const s of [-1, 1]) {
    g.box(s * 10.594, 2.479, 33.842, 12.07, 4.945, 1.081, white)
    g.solid(s * 10.594, 33.842, 12.07, 1.081, 4.945)
    g.box(s * 16.777, 2.41, 31.014, 0.745, 4.827, 6.792, peach)
    g.solid(s * 16.777, 31.014, 0.746, 6.805, 4.827)
    g.box(s * 10.594, 5.061, 33.842, 12.329, 0.248, 1.231, sand, true)
    if (s === -1) {
      g.panel(-10.59, 3.111, 34.41, 9.328, 1.867, art.theatre)
      g.box(-10.658, 1.155, 34.669, 4.738, 0.267, 0.91, coral, true)
      g.solid(-10.658, 34.67, 4.738, 0.893, 1.36)
    } else {
      for (let i = 0; i < 4; i++) g.panel(6.638 + i * 2.632, 2.639, 34.419, 1.578, 2.787, art.poster(i))
    }
    bed(g, s * 5.734, 35.916, 4.269, 1.407)
    b.box(s * 4.864, 5.519, 33.762, 0.079, 2.295, 0.081, navy)
  }
  pennants(b, [-4.846, 6.612, 33.757], [4.846, 6.612, 33.757], 1.47)
  for (let i = 0; i < 23; i++) slab(g, 0, 0.038, 33.697 + i * 1.622, 5.896, 1.561, i % 2 ? 0xbcb297 : 0xc7bba4)
}
