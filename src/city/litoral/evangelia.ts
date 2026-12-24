import { toWorld } from '../../litoral/epava/frame.ts'
import { railings, shipStations as stations, wreckHull, wreckSide as side } from './hulls.ts'
import { type Batch, surface, type Vec } from '../batch.ts'
import { art } from './paint.ts'
import { lathe, turn } from './shape.ts'

const hull = 0xa5522d,
  dark = 0x392d29,
  iron = 0x673824,
  cream = 0xc9936c

function cargo(g: Batch) {
  g.surface = surface.metal
  for (const s of [-1, 1]) {
    for (let i = 1; i < stations.length; i++) {
      for (let r = 1; r < 5; r++)
        g.quad(
          side(i - 1, s, r - 1),
          side(i, s, r - 1),
          side(i, s, r),
          side(i - 1, s, r),
          [0, 0xc98e69, 0xcb9266, 0xe8996d, 0x91482f][r],
          art.scale((i + r) % 2),
          0.92 + (0.08 * ((i * 7) % 5)) / 4
        )
    }
  }
  for (const i of [0, stations.length - 1]) {
    for (let r = 1; r < 5; r++) g.quad(side(i, -1, r - 1), side(i, 1, r - 1), side(i, 1, r), side(i, -1, r), iron)
  }
  g.surface = surface.canvas
  for (let i = 1; i < stations.length; i++) {
    g.quad(side(i - 1, -1, 0), side(i - 1, 1, 0), side(i, 1, 0), side(i, -1, 0), iron)
    const a = side(i - 1, -1, 4),
      b = side(i, -1, 4),
      c = side(i, 1, 4),
      d = side(i - 1, 1, 4)
    g.quad(a, b, c, d, 0x995137)
    for (const [p, q] of [
      [a, b],
      [d, c],
    ]) {
      const rim = (v: Vec): Vec => [v[0], v[1] + (i > 16 ? 0.946 : 0.413), v[2]]
      g.quad(p, q, rim(q), rim(p), 0xb66c45, art.scale(1))
      g.strut(rim(p), rim(q), 0.08, dark)
    }
  }
  for (const [x, y, w] of [
    [-43, 6.56, 9.4],
    [-23.2, 6.39, 9.9],
    [16.4, 6.512, 9.84],
    [34.6, 6.92, 9.34],
    [51.22, 7.72, 9.09],
  ]) {
    g.box(x, y + 0.277, 0, w, 0.5, 9.45, 0x592f24)
    g.box(x, y + 0.555, 0, w - 0.6, 0.062, 8.54, 0x241e1b)
  }
  for (const s of [-1, 1]) {
    g.box(-5.09, 6.9, s * 7.78, 24.08, 1.53, 0.39, 0x924c38)
    g.box(-5.1, 8.122, s * 7.17, 25.24, 0.311, 2.06, cream, true)
    for (let i = 0; i <= 7; i++) {
      const x = -16.72 + i * 3.36
      g.box(x, 9.398, s * 7.21, 0.183, 2.614, 0.206, iron)
      g.box(x, 8.78, s * 7.21, 2.82, 0.81, 0.079, 0x6f3a29)
    }
  }
}

function wheelhouse(g: Batch) {
  // Windows along both wings of the bridge and an open boat deck.
  g.surface = surface.metal
  g.box(-5.604, 8.49, 0, 22.72, 4.54, 11.16, 0xa46e52)
  g.box(-5.1, 10.741, 0, 25.67, 0.348, 15.14, 0xbe8562, true)
  g.box(2.94, 12.153, 0, 7.449, 2.71, 12.56, 0xcf8e64)
  g.box(3.045, 13.61, 0, 8.82, 0.327, 15.794, 0xe1ad78, true)
  g.box(3.72, 14.31, 0, 6.341, 1.267, 12.947, 0xc79978)
  g.box(3.73, 16.79, 0, 8.05, 0.369, 14.32, 0xcda77f, true)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      g.box(0.394 + i * 1.67, 15.777, 6.398 * s, 0.178, 1.878, 0.222, iron)
      if (i < 4) g.box(1.256 + i * 1.66, 12.376, s * 6.297, 1.013, 1.135, 0.084, 0x281d1b)
    }
    for (let i = 0; i <= 8; i++) g.box(6.853, 15.725, s * (i * 0.814 + 0.019), 0.19, 1.834, 0.138, 0xba876b)
    for (const x of [-14.04, -6.18]) {
      g.strut([x, 10.8, s * 6.14], [x + 0.024, 13.851, s * 7.607], 0.118, iron)
      g.strut([x + 0.024, 13.851, s * 7.607], [x, 14.718, s * 6.924], 0.107, iron)
    }
    for (let i = 0; i < 5; i++) g.box(-14.307 + i * 2.04, 9.738, s * 5.583, 1.27, 0.877, 0.185, dark)
    g.box(-11.48, 11.69, s * 5.37, 10.12, 0.242, 0.117, iron)
  }
  g.box(-10.74, 11.92, 0, 12.8, 2.316, 7.237, 0xb17b53)
  // Raked funnel with a dark iron lip, plus the surviving aft vent.
  g.surface = surface.canvas
  for (let i = 0; i < 12; i++) {
    const p = (j: number, t: number): Vec => [
      -10.89 + 2.434 * Math.cos((j * Math.PI) / 6) - t * 0.648,
      13 + 6.034 * t,
      2.009 * Math.sin((j * Math.PI) / 6),
    ]
    for (const [a, b, col] of [
      [0, 0.176, 0x743c26],
      [0.176, 0.845, 0x995337],
      [0.845, 1, 0x392c28],
    ]) {
      g.quad(p(i, a), p(i + 1, a), p(i + 1, b), p(i, b), col, art.scale(0))
    }
    const tip: Vec = [-11.538, 19.034, 0]
    g.quad(p(i, 1), p(i + 1, 1), tip, tip, 0x171612)
  }
  g.strut([-0.204, 13, 0], [-0.634, 20.36, 0], 0.109, dark)
  g.strut([-0.442, 18.55, -1.582], [-0.442, 18.55, 1.582], 0.067, dark)
}

function deckGear(g: Batch, detail: Batch) {
  g.surface = surface.metal
  for (const [x, y, s] of [
    [-33.042, 6.34, -1],
    [25.262, 6.478, 1],
    [43.524, 6.94, 1],
  ]) {
    const paired = x > 5 && x < 40
    for (const z of paired ? [-3.074, 3.074] : [0]) {
      const h = y + (paired ? 10.925 : 12.295)
      lathe(
        g,
        x,
        z,
        [
          [y, 0.787],
          [y + 1.232, 0.784],
          [y + 1.334, 0.479],
          [h, 0.331],
          [h, 0.0],
        ],
        hull,
        7
      )
      g.box(x, h - 0.827, z, 1.317, 0.173, paired ? 1.31 : 2.55, 0xad6e51, true)
      if (!paired) {
        g.strut([x, y + 0.908, 0], [x - 0.128 * s, h + 6.75, 0.081], 0.148, iron)
        g.strut([x, h + 0.01, -2.576], [x, h + 0.01, 2.576], 0.129, cream)
        for (const t of [-1, 1]) {
          g.strut([x, h - 1.531, 0], [x, h, t * 2.45], 0.093, iron)
          detail.strut([x - 0.128 * s, h + 6.75, 0.081], [x + 13.372 * s, y + 0.75, t * 4.494], 0.059, dark)
          detail.strut([x, h, 0], [x - 8.98 * s, y + 0.649, t * 6.934], 0.061, dark)
          detail.strut([x + 0.55 * s, y + 1.311, 0.121], [x - 6.64 * s, y + 6.76, t * 4.956], 0.132, iron)
          detail.strut([x, h, 0], [x - 6.64 * s, y + 6.76, t * 4.956], 0.055, dark)
        }
      }
    }
  }
  g.box(-57.188, 7.859, 0, 8.47, 1.686, 8.184, 0x9e664e)
  g.box(-57.188, 8.745, 0, 8.935, 0.226, 9.51, 0xc1906f, true)
  g.box(-56.36, 9.568, 0, 3.225, 1.491, 3.04, iron)
  for (const { span, side: s, tops } of railings) {
    const p = side(span, s, 4),
      q = side(span + 1, s, 4)
    const pos = (j: number, h: number): Vec => {
      const t = j / tops.length
      return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]) + h, p[2] + t * (q[2] - p[2])]
    }
    tops.forEach((whole, j) => {
      detail.strut(pos(j, 0.412), pos(j, 1.219), 0.058, iron)
      if (whole) detail.strut(pos(j, 1.218), pos(j + 1, 1.218), 0.048, iron)
    })
  }
}

// Keep the fittings on the two actual steel triangles, including where
// the upper plating kicks out under the forecastle and the curved stern.
function plate(i: number, s: number, row = 3) {
  const a = side(i, s, row - 1),
    b = side(i + 1, s, row - 1),
    c = side(i + 1, s, row),
    d = side(i, s, row)
  return (u: number, v: number, stand = 0.027): Vec => {
    const f = 1 - Math.max(u, v),
      h = Math.min(u, v),
      right = Math.max(0, u - v),
      left = Math.max(0, v - u)
    return [
      f * a[0] + right * b[0] + h * c[0] + left * d[0],
      f * a[1] + right * b[1] + h * c[1] + left * d[1],
      f * a[2] + right * b[2] + h * c[2] + left * d[2] + s * stand,
    ]
  }
}

function scuttle(b: Batch, i: number, s: number, u: number, v: number, hawse = false) {
  const point = plate(i, s),
    r = hawse ? 0.52 : 0.232
  const w = r / (stations[i + 1][0] - stations[i][0])
  const h = r / (stations[i][2] - 1.84)
  const n = hawse ? 12 : 8
  const rim = (j: number, t: number) =>
    point(u + t * w * Math.cos((turn * j) / n), v + t * h * Math.sin((turn * j) / n), t === 1 ? 0.045 : 0.107)
  const center = point(u, v, 0.041)
  for (let j = 0; j < n; j++) {
    const a = rim(j, 0.724),
      c = rim(j + 1, 0.724)
    b.quad(a, c, center, center, 0x151514)
    b.quad(rim(j, 1), rim(j + 1, 1), c, a, j < n / 2 ? iron : 0xcf7b48)
  }
}

function anchor(b: Batch, s: number) {
  const upper = plate(17, s),
    wet = plate(17, s, 2),
    lower = plate(17, s, 1)
  scuttle(b, 17, s, 0.434, 0.777, true)
  const follow = (v: number): Vec =>
    v >= 0
      ? upper(0.434, v, 0.174)
      : v >= -0.191
        ? wet(0.434, 1 + v / 0.191, 0.174)
        : lower(0.434, 1 + (v + 0.191) / 0.294, 0.174)
  // The links alternate perpendicular to each other and follow the flare
  // of the bow closely, inside the clearance already left for a swimmer.
  for (let n = 0; n < 27; n++) {
    const v = 0.77 - 0.043 * n
    if (n % 2) {
      b.strut(follow(v - 0.033), follow(v + 0.033), 0.042, dark)
      continue
    }
    const p = (j: number, f: number): Vec => {
      const a = (j * turn) / 8
      const [x, y, z] = follow(v + Math.sin(a) * 0.033 * f)
      return [x + 0.119 * Math.cos(a) * f, y, z - s * 0.044 * Math.cos(a) * f]
    }
    for (let i = 0; i < 8; i++) b.quad(p(i, 1), p(i + 1, 1), p(i + 1, 0.478), p(i, 0.478), i > 4 ? iron : dark)
  }
}

function plating(b: Batch) {
  for (const s of [-1, 1]) {
    b.surface = surface.metal
    for (const [i, n] of [
      [4, 2],
      [8, 5],
      [9, 5],
      [15, 2],
    ]) {
      for (let j = 0; j < n; j++) scuttle(b, i, s, (j + 0.5) / n, 0.832)
    }
    anchor(b, s)
    for (let i = 1; i < stations.length - 2; i++) {
      const p = plate(i, s, 3)
      b.strut(p(0, 0), p(1, 0), 0.027, 0x83492d)
      if (i % 2) b.strut(p(0, 0), p(0, 1), 0.027, 0x994e28)
    }
    // Remnants of painted draught scales on the after and forward plates.
    for (const i of [3, 16]) {
      const p = plate(i, s),
        q = plate(i, s, 2)
      for (let j = 0; j < 13; j++) {
        const span = j % 4 === 0 ? 0.054 : 0.029
        const mark = j < 4 ? q : p,
          v = j < 4 ? 0.119 + 0.228 * j : 0.01 + (j - 4) * 0.059
        b.quad(mark(0.52, v), mark(0.52 + span, v), mark(0.52 + span, v + 0.014), mark(0.52, v + 0.014), 0xc7ab86)
      }
    }
    const p = plate(14, s)
    const u = s === 1 ? 0.017 : 0.983
    b.surface = surface.canvas
    b.quad(
      p(u, 0.733, 0.051),
      p(1 - u, 0.733, 0.051),
      p(1 - u, 0.961, 0.051),
      p(u, 0.961, 0.051),
      0xf4c593,
      art.evangelia
    )
  }
  const p = plate(9, 1)
  b.quad(p(0.612, 0.087), p(0.721, 0.087), p(0.721, 0.343), p(0.612, 0.343), 0xb6ab99, art.chalk)
}

export function evangelia(g: Batch, detail: Batch) {
  for (const b of [g, detail]) b.frame(wreckHull.x, wreckHull.z, wreckHull.yaw)
  cargo(g)
  wheelhouse(g)
  deckGear(g, detail)
  plating(detail)
  // Settled on the bar as the ship that is walked, so one replaces the other in place.
  const { x, z, c, s } = wreckHull
  for (const b of [g, detail])
    b.reshape(([px, y, pz]) => toWorld(c * (px - x) - s * (pz - z), y, s * (px - x) + c * (pz - z)))
}
