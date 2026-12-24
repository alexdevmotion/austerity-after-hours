import { circus } from '../outer.ts'
import { Batch, surface, type Vec } from './batch.ts'
import type { District } from './beltway.ts'
import { lettering } from './capital/masonry.ts'
import { turned } from './estuary.ts'
import { glints } from './glints.ts'
import { rider } from './transit-riders.ts'
import { anchor, circusAxis, pivotY, trapeze } from './trapeze.ts'

const tau = 2 * Math.PI
const red = 0x9e2635,
  cream = 0xffe6be,
  teal = 0x13646c,
  wine = 0x621a38
const brass = 0xd49d47,
  light = 0xffdb82,
  indigo = 0x212945
const { x: cx, z: cz, radius } = circus.tent
const ringX = circus.target.x
type Lamps = ReturnType<typeof glints>

// Fold the canvas back from the central opening. Each fold is pulled
// tight at the tie and spreads into another fan nearer the floor.
function drapes(g: Batch, x: number, z: number, front: boolean) {
  g.frame(x, z, -Math.PI / 2)
  const w = front ? 9.42 : 6.5
  const gap = front ? 4.92 : 2.79
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    const panel = (i: number, y: number): Vec => {
      const t = i / 14
      const tie = y === 2.63 ? 1 : 0
      const u = gap + tie * 0.94 - (y > 5 ? 0.67 : 0)
      const depth = i % 2 ? 0.54 : 0.17
      return [s * (u + t * (w - u)), y, depth * (tie ? 0.52 : 1) - t * (front ? 1.77 : 0.31)]
    }
    for (let i = 0; i < 14; i++) {
      const ink = i % 2 ? 0xa02536 : 0xde3f3b
      g.quad(panel(i, 0.02), panel(i + 1, 0.02), panel(i + 1, 2.63), panel(i, 2.63), ink)
      g.quad(panel(i, 2.63), panel(i + 1, 2.63), panel(i + 1, 7.19), panel(i, 7.19), ink)
      g.strut(panel(i, 2.63), panel(i + 1, 2.63), 0.102, brass)
    }
    const l = w - gap
    g.solid(s * (gap + l / 2), -0.71, l, 1.67, 7.47, 'wood')
    g.box(s * (w - 0.094), 4, -1.59, 0.48, 8, 0.35, brass)
    for (let i = 0; i < 9; i++) {
      const a = s * w * (i / 9),
        b = s * w * ((i + 1) / 9),
        m = (a + b) * 0.5
      const hem = (v: number): Vec => [v, 6.57 + 0.12 * Math.sin(v * 0.9), 0.77]
      g.quad(hem(a), hem(b), [m, 5.94, 0.76], [m, 5.94, 0.76], i % 2 ? cream : brass)
      g.strut(hem(a), hem(b), 0.051, brass)
    }
  }
  g.box(0, 7.26, -0.04, 2 * w, 1.59, 1.36, wine, true)
  g.overhang(0, 7.22, 0, w * 2, 1.91, 1.47)
  g.surface = surface.light
  for (let i = -16; i <= 16; i++) g.box((i * w) / 17, 7.97, 0.691, 0.133, 0.107, 0.116, light, true)
  g.surface = surface.canvas
  if (!front) {
    g.box(0, 3.52, -1.23, w * 2, 7.04, 0.23, indigo)
    g.solid(0, -1.23, w * 2, 0.24, 7.11, 'wood')
    lettering(g, 'ZBOR ÎN DOI', 0, 7.27, 0.844, 0.88, light, true)
    for (let i = -4; i <= 4; i++) {
      g.strut([i * 0.64, 0.21, -1], [i * 0.64, 6.57, -1], 0.052, brass)
      for (let j = 0; j < 3; j++) {
        const y = 1.01 + j * 1.95 + 0.49 * Math.cos(i)
        g.surface = surface.light
        g.quad(
          [i * 0.64 - 0.183, y, -0.92],
          [i * 0.64, y + 0.388, -0.92],
          [i * 0.64 + 0.183, y, -0.92],
          [i * 0.64, y - 0.388, -0.92],
          j % 2 ? 0xe68c67 : light
        )
      }
    }
  }
}

// The perimeter is a series of tangent panels. The two missing pairs
// at the west side are the street entrance and its folded portières.
function walls(g: Batch) {
  const n = 32
  const panel = (a: number, h: number, r: number = radius): Vec => [-r * Math.cos(a), h, r * Math.sin(a)]
  for (let i = 2; i < n - 2; i++) {
    const a = (i * tau) / n,
      b = ((i + 1) * tau) / n,
      m = (a + b) * 0.5
    g.frame(cx, cz)
    g.surface = surface.canvas
    // Four pleats to a panel, in the shade of the eaves along the top.
    for (let j = 0; j < 4; j++) {
      const l = a + ((b - a) * j) / 4,
        r = a + ((b - a) * (j + 1)) / 4
      const [p, q] = j % 2 ? [radius + 0.21, radius] : [radius, radius + 0.21]
      const ink = i % 2 ? cream : red
      g.quad(panel(l, 0.01, p), panel(r, 0.01, q), panel(r, 6.4, q), panel(l, 6.4, p), ink)
      g.quad(panel(l, 6.4, p), panel(r, 6.4, q), panel(r, 8.31), panel(l, 8.31), ink, undefined, 0.71)
    }
    g.quad(
      panel(a, 0.091, radius - 0.146),
      panel(b, 0.091, radius - 0.146),
      panel(b, 1.79, radius - 0.146),
      panel(a, 1.79, radius - 0.146),
      i % 2 ? indigo : wine
    )
    g.strut(panel(a, 0), panel(a, 9.12), 0.137, indigo)
    g.strut(panel(a, 8.4), panel(a, 0.04, radius + 1.79), 0.044, indigo)
    g.strut(panel(a, 0, radius + 1.71), panel(a, 0.34, radius + 1.93), 0.052, 0x6b4a31)
    g.strut(panel(a, 6.52, radius - 0.21), panel(b, 6.52, radius - 0.21), 0.074, brass)
    for (let j = 0; j < 4; j++) {
      const left = panel(a + ((b - a) * j) / 4, 6.52, radius - 0.42)
      const right = panel(a + ((b - a) * (j + 1)) / 4, 6.52, radius - 0.42)
      const tip = panel(a + ((b - a) * (j + 0.5)) / 4, 5.64, radius - 0.51)
      g.quad(left, right, tip, tip, j % 2 ? brass : teal)
    }
    const p = panel(m, 0, radius * Math.cos(Math.PI / n))
    g.frame(cx + p[0], cz + p[2], m - Math.PI / 2)
    g.solid(0, 0, 2 * radius * Math.sin(Math.PI / n) + 0.042, 0.28, 8.18, 'wood')
    if (i % 2 !== 0) continue
    g.box(0, 2.61, -0.174, 3.06, 4.11, 0.124, indigo)
    g.box(0, 2.74, -0.248, 2.86, 3.72, 0.071, teal)
    g.surface = surface.light
    g.box(0, 4.63, -0.31, 2.78, 0.084, 0.144, light, true)
    g.surface = surface.canvas
    for (const s of [-1, 1]) {
      g.strut([0, 2.72, -0.3], [s * 1.27, 4.48, -0.3], 0.099, brass)
      g.strut([0, 2.72, -0.3], [s * 1.27, 1.01, -0.3], 0.099, brass)
    }
  }
  drapes(g, 645.18, cz, true)
}

const eaves = 8.05,
  peak = 24.5,
  spread = 26.35
const roof = (a: number, t: number, drop = 0): Vec => {
  const r = spread * (1 - t * 0.89)
  return [Math.cos(a) * r, eaves + (peak - eaves) * t * t - drop, Math.sin(a) * r]
}

// A lining under the striped roof. Each gore hangs between two webbing straps
// and the light of the lamp ring fades towards the eaves and the crown.
function lining(g: Batch) {
  const n = 32,
    rows = 15
  const row = (k: number) => 0.09 + (0.87 * k) / rows
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      m = ((i + 0.5) * tau) / n,
      b = ((i + 1) * tau) / n
    for (let k = 0; k < rows; k++) {
      const t = row(k),
        u = row(k + 1)
      const r = spread * (1 - (t + u) * 0.445)
      const shade = 0.55 + 0.5 * Math.exp(-(((r - 9.4) / 7.9) ** 2))
      const ink = i % 2 ? 0xffe9c4 : 0xc22f34
      const sag = (v: number) => 0.17 + 0.021 * spread * (1 - v * 0.89) * Math.sin(Math.PI * Math.min(1, v * 1.25))
      g.quad(roof(a, t, 0.17), roof(m, t, sag(t)), roof(m, u, sag(u)), roof(a, u, 0.17), ink, undefined, shade)
      g.quad(roof(m, t, sag(t)), roof(b, t, 0.17), roof(b, u, 0.17), roof(m, u, sag(u)), ink, undefined, shade)
      const w = 0.075 / (spread * (1 - t * 0.89)),
        v = 0.075 / (spread * (1 - u * 0.89))
      g.quad(
        roof(a - w, t, 0.21),
        roof(a + w, t, 0.21),
        roof(a + v, u, 0.21),
        roof(a - v, u, 0.21),
        brass,
        undefined,
        shade * 0.8
      )
    }
  }
}

// Bolt ropes over the seams, a scalloped pelmet behind the pennants and
// lamps strung from the mast to the eaves.
function trimmings(g: Batch) {
  const n = 32
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n
    for (let k = 0; k < 4; k++) g.strut(roof(a, k / 4, -0.05), roof(a, (k + 1) / 4, -0.05), 0.045, 0xb98a4a)
    if (Math.cos(a + tau / n / 2) > -0.87)
      for (let j = 0; j < 3; j++) {
        const at = (u: number, drop: number) => roof(a + ((j + u) * tau) / n / 3, 0.004, drop)
        const ink = j % 2 ? cream : wine
        g.quad(at(0, 0.88), at(0.5, 1.13), at(0.5, 0), at(0, 0), ink)
        g.quad(at(0.5, 1.13), at(1, 0.88), at(1, 0), at(0.5, 0), ink)
      }
    if (i % 4) continue
    const top: Vec = [0, peak + 2.2, 0],
      foot = roof(a, 0, -0.35)
    const along = (t: number): Vec => [
      foot[0] * t,
      top[1] + (foot[1] - top[1]) * t - 3.6 * t * (1 - t),
      foot[2] * t,
    ]
    for (let k = 0; k < 12; k++) {
      g.strut(along(k / 12), along((k + 1) / 12), 0.022, indigo)
      const [x, y, z] = along((k + 1) / 12)
      g.surface = surface.light
      g.box(x, y - 0.09, z, 0.17, 0.2, 0.17, light, true)
      g.surface = surface.canvas
    }
  }
}

function ring(g: Batch) {
  g.frame(cx, cz)
  g.surface = surface.boarding
  turned(
    g,
    0,
    0,
    [
      [0.036, 24.38],
      [0.036, 0],
    ],
    0x684433,
    32
  )
  g.surface = surface.canvas
  turned(
    g,
    0,
    0,
    [
      [0.044, 21.13],
      [0.044, 20.78],
      [0.044, 20.34, teal],
      [0.044, 20.16],
    ],
    brass,
    48
  )
  // A dry runner reaches all the way to the ring. It covers the wet
  // paving underneath the tent without changing the level approach.
  g.frame(651.18, cz, -Math.PI / 2)
  g.box(0, 0.044, 0, 4.87, 0.027, 12.85, wine)
  for (const s of [-1, 1]) {
    for (const w of [1.971, 2.24]) g.box(s * w, 0.062, 0, 0.062, 0.007, 12.77, brass)
    for (let i = -10; i <= 10; i++) {
      const x = s * 2.114,
        z = i * 0.607
      g.quad([x - 0.101, 0.068, z], [x, 0.068, z + 0.219], [x + 0.101, 0.068, z], [x, 0.068, z - 0.219], cream)
    }
  }
  g.frame(ringX, cz)
  g.surface = surface.canvas
  turned(
    g,
    0,
    0,
    [
      [0.073, 0],
      [0.073, 3.481],
      [0.073, 3.81, brass],
      [0.073, 7.87, 0x966340],
      [0.073, 8.43, cream],
      [0.073, 8.92, red],
      [0.071, 9.04, brass],
    ],
    0xf3cb8b,
    48
  )
  const polar = (a: number, r: number, y: number): Vec => [Math.cos(a) * r, y, Math.sin(a) * r]
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24,
      b = (tau * (i + 1)) / 24
    g.quad(
      polar(a, 3.83, 0.076),
      polar(b, 3.83, 0.076),
      polar((a + b) * 0.5, 7.74, 0.076),
      polar((a + b) * 0.5, 7.74, 0.076),
      i % 2 ? 0xc09455 : 0xc78046
    )
    const phi = (a + b) * 0.5
    g.frame(ringX, cz, Math.PI / 2 - phi)
    const width = 18.4 * Math.tan(tau / 48)
    g.solid(0, 9.21, width, 0.514, 0.749, 'wood')
    g.box(0, 0.353, 9.21, width, 0.704, 0.514, i % 2 ? red : teal)
    g.box(0, 0.72, 9.21, width + 0.066, 0.128, 0.678, brass)
    g.surface = surface.light
    g.box(0, 0.545, 9.489, width - 0.12, 0.056, 0.057, light)
    g.surface = surface.canvas
    for (const s of [-1, 1]) g.box(s * 0.84, 0.339, 9.47, 0.081, 0.43, 0.045, cream)
    g.quad([-0.29, 0.309, 9.484], [0, 0.49, 9.484], [0.29, 0.309, 9.484], [0, 0.107, 9.484], cream)
    g.frame(ringX, cz)
  }
}

function seating(g: Batch) {
  const seat = circus.seat
  g.frame(seat.x, seat.z, seat.yaw)
  const h = circus.seatHeight
  g.surface = surface.wood
  g.box(0, h - 0.098, 0, 2.74, 0.136, 0.61, brass)
  g.box(0, h - 0.047, 0.01, 2.66, 0.094, 0.556, red)
  g.box(0, h + 0.25, 0.29, 2.74, 0.464, 0.133, red)
  for (const s of [-1, 1]) {
    const x = 1.227 * s
    g.box(x, 0.45, 0, 0.136, 0.9, 0.421, brass)
    g.solid(x, 0, 0.144, 0.45, 0.31, 'stair')
  }
  g.pool(0.1, 0.17, 4.21, 2.26)

  for (const side of [0, Math.PI])
    for (let k = -2; k <= 2; k++)
      for (let row = 0; row < 3; row++) {
        const a = side + (k * tau) / 18,
          r = 13.1 + row * 2.08
        const width = 2 * (r - 1.08) * Math.tan(tau / 36) - 0.36
        const x = ringX + Math.sin(a) * r,
          z = cz + Math.cos(a) * r
        g.frame(x, z, a)
        const y = 0.59 + row * 0.43
        g.surface = surface.wood
        g.solid(0, 0.02, width, 0.73, y + 0.43, 'wood')
        g.box(0, y - 0.084, 0, width, 0.162, 0.683, k % 2 ? red : teal)
        g.box(0, y + 0.282, 0.319, width, 0.429, 0.113, k % 2 ? red : teal)
        g.box(0, y + 0.529, 0.319, width + 0.14, 0.079, 0.173, brass)
        for (const s of [-1, 1]) {
          g.box(s * (width / 2 - 0.217), y / 2 + 0.24, 0.181, 0.126, y + 0.503, 0.221, brass)
          g.box(s * (width / 2 - 0.217), y / 2, -0.18, 0.126, y, 0.125, brass)
        }
        if (row > 0) {
          g.box(0, row * 0.224, -0.311, width, row * 0.447, 1.21, indigo)
          g.solid(0, -0.339, width, 1.21, row * 0.447, 'stair')
        }
        g.pool(0, 0.068, width * 1.33, 2.475)
        if (k === -2 && row === 0) continue
        const n = Math.abs(7 * k + row * 14 + (side ? 1 : 0))
        if (n % 4 === 0) continue
        for (let j = -1; j <= 1; j++) {
          if (j !== 0 && (j + n) % 3 === 0) continue
          rider(g, j * 0.921, y - 0.016, -0.029, n + j + 1)
        }
      }
}

function rigging(g: Batch, bulbs: Lamps) {
  g.frame(ringX, cz, circusAxis)
  const p = (a: number, h: number, r: number): Vec => [Math.cos(a) * r, h, Math.sin(a) * r]
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24,
      b = (tau * (i + 1)) / 24
    const low = p(a, 15.46, 6.61),
      high = p(a, 16.18, 6.61)
    g.surface = surface.canvas
    g.strut(low, p(b, 15.46, 6.61), 0.086, indigo)
    g.strut(high, p(b, 16.18, 6.61), 0.077, indigo)
    g.strut(low, p(b, 16.18, 6.61), 0.058, brass)
    if (i % 3 === 0) g.strut(high, p(a, 23.77, 1.15), 0.049, brass)
    g.surface = surface.light
    g.strut(p(a, 15.72, 6.562), p(b, 15.72, 6.562), 0.058, i % 2 ? light : 0xff7c61)
    bulbs.add(g.point(low[0], low[1] - 0.14, low[2]), light)
  }
  // Festoons from the lamp ring to the wall, away from the audience camera.
  g.frame()
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.6
    const from: Vec = [ringX + 6.61 * Math.cos(a), 15.46, cz + 6.61 * Math.sin(a)]
    const to: Vec = [cx + 23.9 * Math.cos(a), 8, cz + 23.9 * Math.sin(a)]
    const along = (t: number): Vec => [
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t - 5.2 * t * (1 - t),
      from[2] + (to[2] - from[2]) * t,
    ]
    for (let k = 0; k < 9; k++) {
      g.surface = surface.canvas
      g.strut(along(k / 9), along((k + 1) / 9), 0.02, indigo)
      if (k === 8) continue
      const [x, y, z] = along((k + 1) / 9)
      g.surface = surface.light
      g.box(x, y - 0.07, z, 0.11, 0.14, 0.11, light, true)
      bulbs.add([x, y - 0.09, z], k % 2 ? 0xff9a5c : light)
    }
  }
  g.frame(ringX, cz, circusAxis)
  for (const s of [-1, 1]) {
    const top = anchor(s)
    g.surface = surface.canvas
    g.strut([top.x, pivotY, top.z], [top.x, 15.5, top.z], 0.112, brass)
    const w = Math.sqrt(6.61 ** 2 - top.z ** 2)
    g.strut([-w, 15.5, top.z], [w, 15.5, top.z], 0.123, indigo)
    const yaw = 0.832
    g.strut(
      [top.x - 0.66 * Math.sin(yaw), pivotY, top.z - 0.66 * Math.cos(yaw)],
      [top.x + 0.66 * Math.sin(yaw), pivotY, top.z + 0.66 * Math.cos(yaw)],
      0.098,
      indigo
    )
    g.box(-4.11, 15.26, s * 5.01, 0.57, 0.862, 0.68, indigo)
    g.surface = surface.light
    g.box(-4.11, 14.864, s * 5.01, 0.513, 0.115, 0.611, s > 0 ? 0x96edff : light, true)
    bulbs.add(g.point(-4.11, 14.72, s * 5.01), s > 0 ? 0x96edff : light)
  }
}

type Canopy = (g: Batch, x: number, z: number, base: number, tip: number, r: number, n: number) => void

export function bigTop(d: District, canopy: Canopy) {
  const bulbs = glints()
  d.auditorium('Circ / cortul de turneu', (g) => {
    walls(g)
    g.frame(cx, cz)
    g.pool(0, 0, 64, 63)
    canopy(g, 0, 0, eaves, peak, spread, 32)
    g.surface = surface.canvas
    lining(g)
    trimmings(g)
    turned(
      g,
      0,
      0,
      [
        [23.92, 3.83],
        [23.92, 0],
      ],
      wine,
      32
    )
    g.frame(645.18, cz, -Math.PI / 2)
    d.label(g, 14, 0, 7.229, 0.684, 14.7, 1.279)
  })
  d.auditorium('Circ / pista și tribune', (g) => {
    ring(g)
    seating(g)
    drapes(g, 684.08, cz, false)
    rigging(g, bulbs)
  })
  const glow = bulbs.finish(d.scene, 'Circ / rampă', 4.71)
  d.update.push((_, camera) => glow(0.62, (camera.position.x - cx) ** 2 + (camera.position.z - cz) ** 2 < 72 * 72))
  trapeze(d, ringX, cz)
}
