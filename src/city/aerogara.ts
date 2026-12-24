import { eveningFlight } from '../outer.ts'
import { blank, flag, grate, random, shop, workshop } from './atlas.ts'
import { Batch, surface, type Vec } from './batch.ts'
import { turned } from './estuary.ts'
import { bench, tree } from './street.ts'
import { glints } from './glints.ts'
import type { District } from './beltway.ts'
import type { Lettering } from './lettering.ts'

const claret = 0x9d3e2e,
  cream = 0xf2e5c4,
  blue = 0x1d526a,
  iron = 0x36323a,
  glass = 0x2a4149
const tau = 2 * Math.PI

function tower(g: Batch) {
  g.frame(168, -665)
  g.solid(0, 0, 10.4, 10.4, 31)
  g.pool(0, 0, 32, 28)
  turned(
    g,
    0,
    0,
    [
      [0, 6.42],
      [3.3, 6.42],
      [4.4, 5.04],
      [24, 3.8],
      [29, 5.95],
      [30, 6],
      [31.7, 7.8],
      [32, 7.8],
    ],
    0xd7c5aa,
    16
  )
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    g.frame(168, -665, a)
    g.strut([0, 2.1, 5.88], [0, 24, 3.8], 0.22, 0xa68365)
    g.strut([0, 32.2, 6.76], [0, 37.4, 8.33], 0.14, iron)
    g.box(0, 36.88, 8.4, 0.15, 0.46, 0.18, 0x6a6e71)
    g.box(0, 32.61, 7.76, 0.051, 1.31, 0.059, iron)
    const tint = i % 3 ? 0x446274 : 0xcc8f53
    g.surface = i % 3 ? surface.canvas : surface.light
    g.quad([-1.34, 32.2, 6.73], [1.34, 32.2, 6.73], [1.64, 37.26, 8.18], [-1.64, 37.26, 8.18], tint)
    g.surface = surface.metal
  }
  g.frame(168, -665)
  for (const [h, r] of [
    [4, 5.55],
    [27, 5.47],
    [29.4, 6.08],
    [31.6, 8.02],
    [33.17, 7.92],
    [37.16, 8.84],
    [37.43, 8.84],
    [38, 6.2],
  ]) {
    turned(
      g,
      0,
      0,
      [
        [h, r],
        [h + 0.19, r],
      ],
      claret,
      20
    )
  }
  turned(
    g,
    0,
    0,
    [
      [37.22, 8.74],
      [38, 8.74],
      [38.52, 5.83],
      [39.09, 5.49],
      [39.09, 0],
    ],
    0x62584f,
    16
  )
  g.surface = surface.light
  turned(
    g,
    0,
    0,
    [
      [31.73, 8.05],
      [31.91, 8.05],
    ],
    0xff9d55,
    16
  )
  g.surface = surface.metal
  for (const x of [-3.6, -1.7, 0.3, 2.1, 3.2]) {
    const h = 44 + Math.sin(x) * 4.17
    g.strut([x, 38.52, 0], [x, h, 0], 0.097, iron)
    g.box(x, 40, 0, 0.33, 1.67, 0.33, ivory(x))
    g.surface = surface.beacon
    g.box(x, h, 0, 0.27, 0.39, 0.27, 0xfb5946)
    g.surface = surface.metal
  }
  g.surface = surface.render
}

function ivory(x: number) {
  return x > 0 ? cream : claret
}

function terminal(g: Batch, label: Lettering) {
  g.frame(76, -668)
  // Recessed ticket windows run under a corrugated cantilever. The fan
  // roof is built as thin folded plates, each with a lit soffit edge.
  g.solid(0, 0, 119, 24, 13.4)
  g.pool(0, 2, 161, 49)
  g.box(0, 4.7, 0, 119, 9.4, 24, 0x697980)
  g.box(0, 10.7, -0.5, 118, 3, 22, glass)
  for (const s of [-1, 1]) {
    const edge = s * 12.23
    for (let i = 0; i < 30; i++) {
      const u = (i - 14.5) * 3.94
      g.surface = surface.canvas
      if (i % 3 === 1)
        label(g, i === 4 || i === 13 ? 28 : i === 16 || i === 25 ? 29 : 30, u, 2.06, edge, 11.78, 4.12, s < 0)
      const glow = i % 7 === 3 || i % 5 === 1
      g.surface = glow ? surface.light : surface.canvas
      g.panel(u, 7.33, edge, 3.88 * s, 5.99, blank, glow ? 0xb87346 : i % 3 === 0 ? 0x385968 : 0x2e4145)
      g.surface = surface.render
      g.box(u, 7.25, edge + s * 0.05, 3.98, 0.12, 0.17, 0xa4937a)
      g.box(u - 1.92, 0.5 * 11.41, edge, 0.24, 11.41, 0.29, cream)
      if (i % 2 === 0) {
        g.strut([u, 0, s * 15.3], [u + 2.02, 4.51, s * 15.3], 0.22, cream)
        g.strut([u, 0, s * 15.3], [u - 2.02, 4.51, s * 15.3], 0.22, cream)
        g.solid(u, s * 15.3, 0.73, 0.68, 4.5)
      }
    }
    for (const y of [4.5, 10.36]) {
      const over = y < 5 ? 2.54 : 0.68
      g.box(0, y, edge + s * over, 120, 0.27, over * 2.15, 0x9b8669, true)
      g.surface = surface.light
      g.box(0, y - 0.18, edge + s * over * 1.95, 119, 0.082, 0.18, 0xffcb80, true)
      g.surface = surface.render
    }
    g.overhang(0, 4.5, edge + s * 2.54, 120, 0.27, 5.6)
  }
  for (let i = 0; i < 31; i++) {
    const a = (i - 15.5) * 3.95,
      b = a + 3.95
    const h = i % 2 ? 11.2 : 13.9,
      t = i % 2 ? 13.9 : 11.2
    g.quad([a, h, 16.9], [b, t, 16.9], [b, t, -15.1], [a, h, -15.1], i % 2 ? 0xa48973 : 0xe6d4b8)
    g.strut([a, h, 16.9], [b, t, 16.9], 0.19, cream)
    g.strut([a, h, 16.91], [b, 10.42, 16.91], 0.082, iron)
  }
  for (const s of [-1, 1]) {
    for (const x of [-19.5, -11.5, 0, 11.5, 19.5]) g.box(x, 14.4, s * 14.15, 0.22, 5.06, 0.27, iron)
    g.box(0, 16.94, s * 14.15, 42.71, 5.6, 0.59, 0x243b45, true)
    label(g, 0, 0, 16.94, s * 14.48, 42.29, 5.29, s < 0)
    g.box(0, 7.36, s * 12.7, 27.38, 4.39, 0.53, iron, true)
    label(g, 31, 0, 7.36, s * 13.002, 27.09, 4.11, s < 0)
  }
  for (const x of [-45, 45]) {
    g.box(x, 6.6, 12.63, 19.1, 2.66, 0.35, blue)
    label(g, x < 0 ? 4 : 5, x, 6.6, 12.82, 18.62, 2.46)
    for (const side of [-1, 1]) {
      g.box(x + side * 7.92, 12, 12.42, 0.093, 8.36, 0.1, iron)
      g.surface = surface.fabric
      g.panel(x + side * 7.92 + 1.49, 15.07, 12.46, 2.96, 2.13, flag)
      g.surface = surface.render
    }
  }
}

function hangar(g: Batch, label: Lettering, x: number, z: number, angle: number, open: boolean) {
  g.frame(x, z, angle)
  const w = 29,
    d = 16,
    base = 7.6
  const p = (a: number, v: number, raise = 0): Vec => [Math.cos(a) * w, base + Math.sin(a) * 10 + raise, v]
  g.pool(0, 0, 78, 43)
  g.surface = surface.metal
  for (let i = 0; i < 26; i++) {
    const a = (i * Math.PI) / 26,
      b = ((i + 1) * Math.PI) / 26
    g.quad(p(a, d), p(b, d), p(b, -d), p(a, -d), i % 2 ? 0x627d80 : 0x738a8c)
    g.strut(p(a, d), p(a, -d), 0.12, iron)
    for (const sign of [-1, 1]) {
      g.strut(p(a, sign * d), p(b, sign * d), 0.24, cream)
      g.strut(p(a, sign * d, -1.06), p(b, sign * d, -1.06), 0.17, iron)
      g.strut(p(a, sign * d), p(b, sign * d, -1.06), 0.087, cream)
      if (sign === -1 || !open)
        g.quad(p(a, sign * d), p(b, sign * d), [0, base, sign * d], [0, base, sign * d], i % 4 ? blue : 0x376175)
    }
  }
  for (const s of [-1, 1]) {
    g.solid(s * w, 0, 0.46, d * 2, base, 'metal')
    g.box(s * w, base * 0.5, 0, 0.46, base, 2 * d, 0x486367)
    for (let i = 0; i < 6; i++) {
      const v = i * 5 - 12.5
      g.box(s * w, base * 0.5, v, 0.71, base, 0.31, cream)
      g.strut([s * (w - 0.61), 0.3, v], [s * (w - 0.61), base, v + 3.7], 0.13, 0x8c5841)
    }
  }
  for (const sign of open ? [-1] : [-1, 1]) {
    g.solid(0, sign * d, w * 2, 0.4, base + 6.6, 'metal')
    g.box(0, base * 0.5, sign * d, w * 2, base, 0.4, blue)
    for (let i = -13; i <= 13; i++) {
      g.box(i * 2, base * 0.5, sign * d, 0.12, base, 0.52, iron)
      g.box(i * 2 + 1, 4.08, sign * d, 1.83, 1.26, 0.46, i % 5 ? glass : 0xb88441)
    }
  }
  g.overhang(0, 10.61, 0, w * 2, 6.24, d * 2)
  g.box(0, 8.61, d, 20.56, 3.39, 0.36, iron, true)
  label(g, 6, 0, 8.61, d + 0.215, 20.04, 3.11)
  for (const v of [-10, -3, 4, 11]) {
    g.strut([-w, 8, v], [w, 8, v], 0.19, iron)
    g.surface = surface.light
    for (const s of [-1, 1]) g.box(s * 11, 7.83, v, 10.41, 0.13, 0.35, 0xc0e8e4, true)
    g.surface = surface.metal
  }
  g.surface = surface.render
}

// Cross-sections are measured along +X. The body, nacelles and hubs use
// the same swept sections, with separate cowlings, inlet and tail cone.
function aircraft(g: Batch, parked: boolean) {
  const shaft = (z: number, profile: number[][], paint: number) => {
    const n = 20
    function point(i: number, j: number): Vec {
      const [x, y, r] = profile[j]
      return [x, y + r * Math.cos((i * tau) / n), z + r * Math.sin((i * tau) / n)]
    }
    for (let j = 1; j < profile.length; j++)
      for (let i = 0; i < n; i++) {
        const trim = z === 0 && (i === 6 || i === 13)
        const tint = trim ? claret : (profile[j][3] ?? paint)
        g.quad(
          point(i, j - 1),
          point(i + 1, j - 1),
          point(i + 1, j),
          point(i, j),
          tint,
          blank,
          0.8 + 0.17 * Math.cos((i * tau) / n)
        )
      }
  }
  g.surface = surface.canvas
  shaft(
    0,
    [
      [-15.6, 5.12, 0.04],
      [-13.2, 5.03, 0.86],
      [-9.65, 4.2, 1.66],
      [-8.23, 4.01, 1.91],
      [9.18, 4, 1.91],
      [10.35, 3.96, 1.78],
      [11.65, 3.68, 1.44],
      [12.69, 3.46, 1.12],
      [13.31, 3.36, 0.68],
      [13.47, 3.31, 0],
    ],
    cream
  )
  for (const s of [-1, 1]) {
    for (let j = -9; j <= 10; j++) {
      const v = j * 0.82
      if (j === 9 || j === -8) continue
      g.box(v, 4.47, s * 1.876, 0.42, 0.49, 0.032, glass)
      g.box(v, 4.57, s * 1.897, 0.33, 0.15, 0.018, 0x87999c)
    }
    for (const q of [-6.53, 7.41]) {
      g.box(q, 4.15, s * 1.923, 0.91, 1.93, 0.031, 0x9e9d8c)
      g.box(q, 4.15, s * 1.946, 0.83, 1.86, 0.029, cream)
      g.box(q, 4.51, s * 1.962, 0.48, 0.43, 0.018, glass)
    }
    // Follow the changing nose radius so the wrap-around cockpit glass
    // remains proud of each section of the tapered fuselage.
    const windows = [
      [9.79, 4.03, 1.9],
      [10.49, 3.98, 1.82],
      [11.57, 3.72, 1.51],
      [12.68, 3.49, 1.19],
    ]
    for (let j = 1; j < windows.length; j++) {
      const windscreen = (k: number, r: number): Vec => {
        const [u, h, w] = windows[k],
          angle = 0.27 + 0.59 * r + k * 0.148
        return [u, h + w * Math.sin(angle), s * w * Math.cos(angle)]
      }
      g.quad(windscreen(j - 1, 0), windscreen(j, 0), windscreen(j, 1), windscreen(j - 1, 1), glass)
      g.strut(windscreen(j, 0), windscreen(j, 1), 0.044, cream)
    }
    g.quad([12.12, 4.98, 0], [12.63, 4.14, 0], [12.69, 4.16, s * 0.93], [12.12, 4.96, s * 0.54], glass)
    const fin = (h: number, r: number, left: number, right: number, reach: number, angle: number) => {
      const baseL: Vec = [left, h, 0],
        baseR: Vec = [right, h, 0],
        outerL: Vec = [left - 1.4, h + angle, s * reach],
        outerR: Vec = [right - 3.88, h + angle, s * reach]
      g.quad(baseL, baseR, outerR, outerL, 0xc0c7c1)
      const end: Vec = [right, h - r, 0],
        tip: Vec = [outerR[0], h + angle - 0.12, s * reach]
      g.quad(baseR, end, tip, outerR, iron)
      g.quad(baseL, end, tip, outerL, 0x9c9b8e)
      g.strut(outerL, outerR, 0.1, claret)
    }
    fin(5.14, 0.68, -3.3, 2.9, 16.33, 0.81)
    fin(5.48, 0.31, -14.22, -10.8, 5.4, 0.35)
    g.quad(
      [-10.2, 4.86, s * 0.28],
      [-13.83, 10.12, s * 0.09],
      [-15.56, 10.12, s * 0.08],
      [-14.67, 4.88, s * 0.28],
      claret
    )
    g.strut([-13.91, 8.79, s * 0.23], [-15.28, 8.79, s * 0.23], 0.188, cream)
    shaft(
      5.37 * s,
      [
        [-3.64, 4.29, 0],
        [-1.73, 4.21, 0.93],
        [2.85, 4.23, 0.94],
        [3.4, 4.23, 0.79, blue],
        [3.52, 4.23, 0.58, iron],
        [3.63, 4.23, 0.32, iron],
        [4.19, 4.23, 0, cream],
      ],
      cream
    )
    if (parked) blades(g, 3.71, 4.23, s * 5.37)
    for (const x of [-1.4, 10.91]) {
      const v = s * (x < 0 ? 5.36 : 0.16)
      const y = x < 0 ? 3.7 : 2.86
      g.strut([x, 0.62, v], [x, y, v], 0.13, iron)
      g.strut([x, 0.62, v], [x - 1.02, y - 0.3, v], 0.091, 0x74767a)
      wheel(g, x, v)
    }
    g.surface = surface.light
    g.box(-1.32, 5.92, s * 16.36, 0.32, 0.21, 0.23, s > 0 ? 0xeb352d : 0x42c997)
    g.surface = surface.canvas
  }
  g.surface = surface.beacon
  g.box(-14.67, 10.3, 0, 0.24, 0.31, 0.23, 0xe90a15)
  g.surface = surface.render
}
const brass = 0xe6a751

function blades(g: Batch, x: number, y: number, z: number) {
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.24
    const blade = (r: number, t: number): Vec => [
      x,
      y + Math.cos(a) * r + Math.sin(a) * t,
      z + Math.sin(a) * r - Math.cos(a) * t,
    ]
    g.quad(blade(0.24, -0.12), blade(0.24, 0.12), blade(1.86, 0.22), blade(1.89, -0.067), iron)
    g.strut(blade(1.77, 0.201), blade(1.77, -0.063), 0.091, brass)
  }
}

function wheel(g: Batch, x: number, v: number) {
  const edge = (i: number, r: number, d: number): Vec => [
    x + 0.56 * r * Math.cos((tau * i) / 12),
    0.565 + 0.56 * r * Math.sin((tau * i) / 12),
    v + d,
  ]
  for (let i = 0; i < 12; i++) {
    g.quad(edge(i, 1, 0.175), edge(i + 1, 1, 0.175), edge(i + 1, 1, -0.175), edge(i, 1, -0.175), 0x241e21)
    for (const s of [-1, 1]) {
      g.quad(
        edge(i, 1, s * 0.175),
        edge(i + 1, 1, s * 0.175),
        edge(i + 1, 0.48, s * 0.185),
        edge(i, 0.48, s * 0.185),
        0x201e20
      )
      const centre = edge(0, 0, s * 0.197)
      g.quad(edge(i, 0.48, s * 0.185), edge(i + 1, 0.48, s * 0.185), centre, centre, 0x897d6d)
    }
  }
}

function forecourt(g: Batch, label: Lettering) {
  const rng = random(12904)
  // Lights, luggage trolleys and the covered taxi stands open towards the terminal.
  for (const x of [36, 103, 156]) {
    g.frame(x, -607, Math.PI)
    for (const s of [-1, 1]) {
      g.box(10.3 * s, 2.52, 0, 0.37, 5.04, 0.42, blue)
      g.solid(10.3 * s, 0, 0.37, 0.42, 5.04, 'metal')
      g.strut([10.3 * s, 3.8, 0], [10.3 * s, 4.96, 2.6], 0.091, iron)
      g.strut([10.3 * s, 3.8, 0], [10.3 * s, 4.96, -2.6], 0.091, iron)
    }
    g.box(0, 5.1, 0, 25.61, 0.39, 6.51, blue, true)
    g.overhang(0, 5.1, 0, 25.61, 0.39, 6.51)
    g.box(0, 5.02, 3.34, 25.71, 0.62, 0.22, cream, true)
    g.box(0, 5.46, 3.23, 9.71, 1.73, 0.54, iron, true)
    label(g, 24, 0, 5.46, 3.53, 9.42, 1.49)
    for (const s of [-1, 1]) {
      g.surface = surface.light
      g.box(6.26 * s, 4.82, 0.26, 9.5, 0.11, 0.26, 0xffd685, true)
      g.surface = surface.render
      for (let j = 0; j < 3; j++) {
        g.box(s * (4.88 + j * 3.23), 0.022, 4.52, 0.083, 0.012, 6.71, cream)
        g.box(s * (4.88 + j * 3.23), 0.022, 1.17, 3.31, 0.012, 0.086, cream)
      }
    }
    for (const u of [-5, 0, 5]) bench(g, x + u, -605, Math.PI)
  }
  for (const x of [15, 57, 79, 124, 134, 176]) {
    for (const z of [-614, -600, -582, -565]) tree(g, rng, x, z)
  }
  g.frame(74, -574, Math.PI)
  g.solid(0, 0, 106, 14.4, 8.7)
  g.pool(0, 0, 122, 23)
  g.box(0, 4.33, 0, 106, 8.66, 14.4, 0xb4876b)
  g.box(0, 8.85, 0, 107.8, 0.43, 15.8, iron, true)
  for (let i = -6; i <= 6; i++) {
    const u = i * 8
    g.surface = surface.shopfront
    g.panel(u, 2.12, 7.23, 7.13, 4.24, shop((i + 15) % 15))
    g.surface = surface.render
    g.box(u, 4.47, 8.1, 7.92, 0.17, 2.11, i % 2 ? claret : blue, true)
    g.panel(u, 6.42, 7.23, 7.6, 2.84, grate, 0x44616b)
    g.box(u, 6.84, 7.31, 7.58, 0.11, 0.17, cream)
  }
  g.box(0, 10.96, 6.57, 26.8, 4.13, 0.37, claret)
  label(g, 25, 0, 10.96, 6.795, 26.42, 3.82)
  for (const x of [-129, -43]) {
    g.frame(x, -585, Math.PI)
    g.solid(0, 0, 64, 32, 14.42)
    g.pool(0, 0, 77, 41)
    g.box(0, 7.14, 0, 64, 14.28, 32, 0x8c9391)
    g.box(0, 14.44, 0, 65, 0.4, 33, ashBlue, true)
    for (let i = -3; i <= 3; i++) {
      const u = i * 9
      g.panel(u, 3.7, 16.06, 7.84, 7.13, workshop, 0xb4abb5)
      g.box(u, 8.54, 16.21, 8.71, 0.33, 1.94, cream, true)
      g.box(u, 11.44, 16.02, 8.05, 3.43, 0.17, glass)
      for (let j = -2; j <= 2; j++) g.box(u + j * 1.61, 11.44, 16.18, 0.14, 3.51, 0.15, iron)
      g.surface = surface.light
      g.box(u, 8.34, 16.89, 6.09, 0.092, 0.17, 0xf5c376, true)
      g.surface = surface.render
    }
    g.box(0, 16.54, 14.76, 21.82, 3.88, 0.41, blue)
    label(g, x < -100 ? 20 : 19, 0, 16.54, 15.01, 21.41, 3.56)
  }
}
const ashBlue = 0x52646b

export function airport({ scene, material, patch, label, update }: District) {
  patch('Aeroport / taxi', (g) => forecourt(g, label))
  const runway = glints()
  patch('Aeroport / aerogară', (g) => {
    terminal(g, label)
    tower(g)
  })
  for (const s of [-1, 1])
    patch('Aeroport / hangare ' + s, (g) => {
      for (const x of [253, 323]) hangar(g, label, x * s, -666, 0, false)
    })
  patch('Aeroport / atelier', (g) => {
    hangar(g, label, -75, -666, 0, true)
    const yaw = 0.32
    g.frame(-141, -665, yaw)
    g.pool(0, 0, 35, 13)
    g.pool(-1, 0, 17, 42)
    g.solid(0.21, 0, 25.9, 3.6, 3.82, 'metal', 2.03)
    g.solid(10.91, 0, 1.16, 0.71, 2.88, 'metal')
    g.overhang(-0.5, 4.86, 0, 6, 0.86, 32.45)
    for (const s of [-1, 1]) {
      g.solid(-1.41, 5.4 * s, 1.16, 0.55, 3.64, 'metal')
      g.solid(0.1, 5.4 * s, 7.36, 1.85, 1.8, 'metal', 3.3)
    }
    aircraft(g, true)
  })
  for (const sign of [-1, 1])
    patch('Aeroport / lumini de pistă ' + sign, (g) => {
      for (const s of [-1, 1])
        for (let i = sign < 0 ? -31 : 0; i <= (sign < 0 ? -1 : 31); i++) {
          const x = i * 12
          if (Math.abs(x) < 10 || Math.abs(Math.abs(x) - 200) < 10) continue
          g.frame(x, -704 + s * 12.48)
          g.box(0, 0.09, 0, 0.34, 0.18, 0.39, iron)
          runway.add(g.point(0, 0.3, 0), Math.abs(i) > 28 ? 0xff4924 : 0x69baff)
          g.surface = surface.light
          g.box(0, 0.22, 0, 0.25, 0.13, 0.26, Math.abs(i) > 28 ? 0xff5947 : 0x88d7ff, true)
          g.pool(0, 0, 2.37, 2.37, Math.abs(i) > 28 ? 0xc55335 : 0x476cbb)
          g.surface = surface.render
        }
    })
  const g = new Batch()
  aircraft(g, false)
  const flight = g.emit(scene, material, 'Aeroport / cursa de seară')
  const props = [-1, 1].map((side) => {
    const g = new Batch()
    blades(g, 0, 0, 0)
    const p = g.emit(flight, material, 'Aeroport / elice ' + side)
    p.position.set(3.71, 4.23, side * 5.37)
    return p
  })
  const markers = runway.finish(scene, 'Aeroport / balizaj', 4.8)
  // An inbound flight goes around above the wet runway, then banks away
  // over the bent part of the coast. The reset occurs beyond the shore.
  update.push((time, camera, dusk) => {
    markers(dusk, camera.position.z < -458)
    const { x, y, z, climb } = eveningFlight(time)
    flight.visible = Math.abs(camera.position.x - x) < 298 && camera.position.z < -415
    if (!flight.visible) return
    for (const p of props) p.rotation.x = time * 23.37
    flight.position.set(x, y, z)
    flight.rotation.set(-0.19 * Math.min(1, climb), Math.PI + 0.058 * climb, 0.09 * Math.min(1, climb), 'YXZ')
  })
}
