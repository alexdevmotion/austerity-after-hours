import { borgo } from '../../borgo.ts'
import { surface, type Batch, type Vec } from '../../city/batch.ts'
import type { Enamel } from '../carpati/land/enamel.ts'
import type { Yard } from './furniture.ts'

const lime = 0xd9d2bf,
  oak = 0x6a4a31,
  dark = 0x3f2c20,
  carved = 0x86603d,
  slate = 0x5c5048,
  green = 0x3d5a48,
  lamplight = 0xffc06a

/** Hanul Coroana de Aur: a stone ground floor, a carved gallery and more roof
 * than house. The frame looks out over the yard; x runs along the front. */
export function inn(site: Yard, labels: Enamel) {
  const { x: X, z: Z, y } = borgo.inn
  const g = site.batch('Hanul Coroana de Aur', 460),
    f = site.batch('Hanul / feronerie', 120)
  const wall = X + 8
  for (const b of [g, f]) {
    b.frame(wall, Z, -Math.PI / 2)
    b.altitude = y
  }
  const W = 26,
    D = 13,
    half = W / 2

  // Body. Coursed stone below, lime wash and corner posts above.
  g.surface = surface.brick
  g.box(0, 1.5, -D / 2, W, 3, D, 0xc9c0ad)
  g.surface = surface.render
  g.box(0, 4.35, -D / 2, W - 0.3, 2.7, D - 0.3, lime)
  g.solid(0, -D / 2, W, D, 9, 'concrete')
  g.surface = surface.wood
  g.box(0, 3.02, -D / 2, W + 0.5, 0.26, D + 0.5, dark, true)
  for (const u of [-half, -half / 2, half / 2, half]) g.box(u, 4.35, 0.02, 0.26, 2.7, 0.24, oak)
  for (const v of [-1, 1]) for (const d of [0, -D / 2, -D]) g.box(v * half, 4.35, d, 0.26, 2.7, 0.26, oak)
  g.box(0, 5.6, 0, W + 0.4, 0.24, 0.3, dark, true)

  roof(g, W + 2.6, D + 2.8, -D / 2, 5.55, 5.4)

  // Porch: six posts, brackets, a boarded ceiling and a gallery on top.
  const P = 5.3,
    pw = 14
  g.surface = surface.brick
  g.box(0, 0.02, P / 2 + 0.15, pw + 0.6, 0.12, P + 0.3, 0x9c9789)
  g.surface = surface.wood
  g.box(0, 2.94, P / 2, pw, 0.22, P, dark, true)
  g.overhang(0, 3, P / 2, pw, 0.3, P)
  const posts = [-6.8, -4.1, -1.75, 1.75, 4.1, 6.8]
  for (const u of posts) {
    g.box(u, 1.45, P - 0.2, 0.24, 2.9, 0.24, carved)
    g.box(u, 0.35, P - 0.2, 0.36, 0.6, 0.36, dark)
    g.box(u, 4.2, P - 0.2, 0.2, 2.5, 0.2, carved)
    g.solid(u, P - 0.2, 0.3, 0.3, 2.9, 'wood')
  }
  for (let i = 0; i < posts.length - 1; i++) {
    const a = posts[i],
      b = posts[i + 1]
    arch(g, a + 0.12, b - 0.12, 2.12, 0.7, P - 0.2)
    arch(g, a + 0.12, b - 0.12, 4.78, 0.55, P - 0.2)
    if (i === 2) continue
    // Low boarded rail between the outer posts, solid to walkers.
    g.surface = surface.vertical
    g.box((a + b) / 2, 0.52, P - 0.2, b - a - 0.2, 0.78, 0.07, 0x7b5638)
    g.surface = surface.wood
    g.box((a + b) / 2, 0.95, P - 0.2, b - a, 0.09, 0.2, carved, true)
    g.solid((a + b) / 2, P - 0.2, b - a, 0.2, 1, 'wood')
  }
  g.surface = surface.vertical
  g.box(0, 3.5, P - 0.2, pw, 0.86, 0.07, 0x74502f)
  for (const s of [-1, 1]) g.box(s * (pw / 2 - 0.15), 3.5, P / 2, 0.07, 0.86, P - 0.4, 0x74502f)
  g.surface = surface.wood
  g.box(0, 3.98, P - 0.2, pw + 0.1, 0.1, 0.24, carved, true)
  g.box(0, 5.42, P - 0.2, pw + 0.3, 0.2, 0.26, dark, true)
  for (const s of [-1, 1]) {
    g.box(s * (pw / 2 - 0.15), 3.98, P / 2, 0.24, 0.1, P - 0.3, carved, true)
    g.box(s * (pw / 2 - 0.15), 5.42, P / 2, 0.24, 0.2, P, dark, true)
  }
  // Pierced hearts and diamonds along the gallery.
  for (let u = -6.4; u < 6.6; u += 0.64) {
    f.surface = surface.wood
    f.quad([u - 0.11, 3.52, P - 0.15], [u, 3.36, P - 0.15], [u + 0.11, 3.52, P - 0.15], [u, 3.68, P - 0.15], dark)
  }
  gable(g, pw + 1.6, P + 1, 5.5, 4)

  windows(g, f)
  desk(g, f)
  yard(site, g, f)

  g.surface = f.surface = surface.wood
  g.box(0, 2.62, P + 0.02, 6.2, 0.56, 0.08, dark)
  const at = (u: number, v: number, d: number): Vec => [wall - d, y + v, Z + u]
  const [a, b, c] = at(0, 2.62, P + 0.08)
  labels.add(a, b, c, -Math.PI / 2, 5.9, 0.46, 'HANUL COROANA DE AUR', '#f2d489', '#2b1b12', true)
  const [d, e, h] = at(0, 6.65, P + 0.96)
  labels.add(d, e, h, -Math.PI / 2, 3.6, 0.4, 'O.J.T. BISTRIȚA-NĂSĂUD ★★', '#f4efe0', '#1f4a3a')
  const [m, n, o] = at(-3.25, 1.98, 0.1)
  labels.add(m, n, o, -Math.PI / 2, 2.1, 0.23, 'RESTAURANT · CAZARE', '#f2d489', '#2b1b12', true)
  const [r, s, t] = at(3.35, 1.98, 0.1)
  labels.add(r, s, t, -Math.PI / 2, 2.1, 0.23, 'CAFEA: DUPĂ AMIAZĂ', '#f4efe0', '#53241c', true)
  g.altitude = f.altitude = 0
  g.frame()
  f.frame()
}

/** Scalloped boards between two posts. */
function arch(g: Batch, a: number, b: number, spring: number, rise: number, z: number) {
  const n = 7
  const top = spring + rise
  const curve = (t: number) => spring + rise * Math.min(0.94, Math.sqrt(1 - (2 * t - 1) ** 2) * 1.05)
  for (let i = 0; i < n; i++) {
    const t = i / n,
      u = (i + 1) / n
    const p = a + (b - a) * t,
      q = a + (b - a) * u
    for (const d of [0.05, -0.05])
      g.quad(
        [p, curve(t), z + d],
        [q, curve(u), z + d],
        [q, top, z + d],
        [p, top, z + d],
        carved,
        undefined,
        d > 0 ? 0.86 : 0.6
      )
  }
}

/** A steep hipped roof, flared at the eaves, with an eyebrow at each side. */
function roof(g: Batch, w: number, d: number, z: number, eave: number, rise: number) {
  g.surface = surface.shingle
  const skirt = 1.15,
    ridge = w / 2 - d * 0.36
  const ring = (inset: number, y: number): Vec[] => [
    [-w / 2 + inset, y, z + d / 2 - inset],
    [w / 2 - inset, y, z + d / 2 - inset],
    [w / 2 - inset, y, z - d / 2 + inset],
    [-w / 2 + inset, y, z - d / 2 + inset],
  ]
  const low = ring(0, eave - 0.35),
    mid = ring(skirt, eave + 0.5)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    g.quad(low[i], low[j], mid[j], mid[i], slate)
    g.quad(
      low[j],
      low[i],
      [low[i][0], low[i][1] - 0.12, low[i][2]],
      [low[j][0], low[j][1] - 0.12, low[j][2]],
      dark
    )
  }
  const top = eave + rise
  const l: Vec = [-ridge, top, z],
    r: Vec = [ridge, top, z]
  g.quad(mid[0], mid[1], r, l, slate)
  g.quad(mid[1], mid[2], r, r, slate, undefined, 0.88)
  g.quad(mid[2], mid[3], l, r, slate, undefined, 0.8)
  g.quad(mid[3], mid[0], l, l, slate, undefined, 0.88)
  g.surface = surface.wood
  g.box(0, top + 0.02, z, ridge * 2 + 0.3, 0.16, 0.3, dark)
  for (const s of [-1, 1]) {
    g.strut([s * ridge, top, z], [s * ridge, top + 1.05, z], 0.05, dark)
    // Eyebrow dormers with a light in the attic.
    const u = s * 7.4,
      v = z + d / 2 - 3.2,
      y = eave + 1.5
    for (let i = 0; i < 6; i++) {
      const at = (k: number, q: number): Vec => {
        const a = (Math.PI * k) / 6
        return [u - Math.cos(a) * 1.25, y + Math.sin(a) * 0.8 + q * 0.34, v + 0.9 - q * 2.2]
      }
      g.surface = surface.shingle
      g.quad(at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1), slate)
      g.surface = surface.light
      const p = at(i, 0),
        q = at(i + 1, 0)
      g.quad(
        [p[0], y - 0.1, p[2] - 0.12],
        [q[0], y - 0.1, q[2] - 0.12],
        [q[0], q[1] - 0.12, q[2] - 0.12],
        [p[0], p[1] - 0.12, p[2] - 0.12],
        i % 3 ? 0x7e4c1f : dark
      )
    }
  }
  // Two stone chimneys.
  for (const u of [-6.2, 5.1]) {
    g.surface = surface.brick
    g.box(u, top - 0.4, z - 1.3, 0.95, 3.4, 0.95, 0xb3a793)
    g.surface = surface.render
    g.box(u, top + 1.4, z - 1.3, 1.2, 0.16, 1.2, 0x8a8375, true)
  }
}

/** The cross gable over the porch, weatherboarded, with a painted sun. */
function gable(g: Batch, w: number, front: number, eave: number, rise: number) {
  const peak: Vec = [0, eave + rise, front],
    back = -5.4
  g.surface = surface.shingle
  for (const s of [-1, 1]) {
    const a: Vec = [(s * w) / 2, eave - 0.45, front],
      b: Vec = [(s * w) / 2, eave - 0.45, -0.6],
      c: Vec = [0, eave + rise, back]
    g.quad(a, b, c, peak, slate, undefined, s > 0 ? 1 : 0.9)
    g.surface = surface.wood
    g.strut([a[0], a[1], front + 0.05], [0, peak[1], front + 0.05], 0.13, carved)
    g.surface = surface.shingle
  }
  g.surface = surface.vertical
  const inset = front - 0.7
  g.quad(
    [-w / 2 + 0.9, eave, inset],
    [w / 2 - 0.9, eave, inset],
    [0, eave + rise - 0.5, inset],
    [0, eave + rise - 0.5, inset],
    0x7a573a
  )
  g.surface = surface.light
  g.panel(0, eave + 1.95, inset + 0.05, 0.9, 1.1, undefined, 0xb5742f)
  g.surface = surface.wood
  g.box(0, eave + 1.95, inset + 0.08, 0.07, 1.1, 0.05, dark)
  g.box(0, eave + 1.95, inset + 0.08, 0.9, 0.07, 0.05, dark)
  for (const [u, v, a, b] of [
    [0, 2.56, 1.14, 0.12],
    [0, 1.34, 1.24, 0.14],
    [-0.51, 1.95, 0.12, 1.2],
    [0.51, 1.95, 0.12, 1.2],
  ])
    g.box(u, eave + v, inset + 0.08, a, b, 0.12, carved)
}

function windows(g: Batch, f: Batch) {
  const pane = (x: number, y: number, z: number, w: number, h: number, lit: boolean, side = 0) => {
    // side ±1 puts the window on an end wall, looking along x.
    const at = (u: number, v: number, d: number): Vec =>
      side ? [side * (x + d), y + v, z - side * u] : [x + u, y + v, z + d]
    const face = (b: Batch, u: number, v: number, a: number, c: number, d: number, tint: number) =>
      b.quad(
        at(u - a / 2, v - c / 2, d),
        at(u + a / 2, v - c / 2, d),
        at(u + a / 2, v + c / 2, d),
        at(u - a / 2, v + c / 2, d),
        tint
      )
    g.surface = lit ? surface.light : surface.render
    face(g, 0, 0, w, h, 0.03, lit ? lamplight : 0x1d2422)
    f.surface = surface.render
    // Net curtains, drawn back on the lit side.
    for (const s of [-1, 1]) face(f, (s * w) / 3, 0.02, w / 3.2, h * 0.94, 0.036, lit ? 0xb98a55 : 0x7d7b70)
    g.surface = f.surface = surface.wood
    face(g, 0, h / 2 + 0.07, w + 0.34, 0.16, 0.09, carved)
    face(g, 0, -h / 2 - 0.07, w + 0.42, 0.15, 0.12, carved)
    for (const s of [-1, 1]) {
      face(g, s * (w / 2 + 0.07), 0, 0.15, h + 0.2, 0.08, carved)
      g.surface = surface.vertical
      face(g, s * (w / 2 + 0.44), 0, 0.56, h + 0.12, 0.05, green)
      g.surface = surface.wood
    }
    face(f, 0, 0, 0.07, h, 0.05, 0xd8d2c0)
    face(f, 0, h * 0.18, w, 0.06, 0.05, 0xd8d2c0)
    // Geraniums, watered with more care than the guests.
    f.surface = surface.wood
    face(f, 0, -h / 2 - 0.2, w + 0.2, 0.22, 0.24, 0x5a3b26)
    f.surface = surface.render
    for (let i = 0; i < 7; i++)
      face(
        f,
        ((i - 3) / 7) * w,
        -h / 2 - 0.03 + 0.05 * (i % 2),
        0.2,
        0.2,
        0.25 + 0.02 * (i % 3),
        i % 3 ? 0xa8261d : 0x43642f
      )
  }
  for (const u of [-10.7, -8.4, 8.4, 10.7]) pane(u, 1.75, 0, 1.15, 1.2, u < 0 || u > 10)
  for (const u of [-11, -8.7, 8.7, 11]) pane(u, 4.35, -0.13, 1, 1.25, u === 8.7 || u === -11)
  for (const u of [-5.2, 5.2]) pane(u, 1.75, 0, 1.2, 1.2, true)
  for (const u of [-5.1, -1.7, 1.7, 5.1]) pane(u, 4.35, -0.13, 0.95, 1.45, u !== 1.7)
  for (const s of [-1, 1])
    for (const d of [-3.4, -9.4]) {
      pane(13, 1.75, d, 1.1, 1.2, s > 0, s)
      pane(12.86, 4.35, d, 1, 1.25, s * d > 0, s)
    }
}

/** Where the innkeeper stands: behind the desk, watching the yard. */
export const reception = { x: borgo.inn.x + 8 - 2.02, y: borgo.inn.y, z: borgo.inn.z, yaw: Math.PI / 2 }

/** Reception stands on the porch until the hall is repainted, as it has
 * since 1983. The innkeeper has the wall behind and the yard in view. */
function desk(g: Batch, f: Batch) {
  g.surface = surface.vertical
  g.box(0, 0.55, 2.62, 3.1, 0.98, 0.56, 0x6e4a2e)
  g.surface = surface.wood
  g.box(0, 1.07, 2.62, 3.34, 0.07, 0.74, 0x9a6d42, true)
  g.solid(0, 2.62, 3.3, 0.66, 1.1, 'wood')
  // Door to the hall and a rack with eleven keys for twelve rooms.
  g.box(0, 1.12, 0.05, 1.5, 2.2, 0.1, carved)
  g.surface = surface.light
  g.panel(0, 1.2, 0.11, 1.16, 1.9, undefined, 0x8a5a2a)
  f.surface = surface.wood
  for (const u of [-0.36, 0, 0.36]) f.box(u, 1.2, 0.13, 0.07, 1.9, 0.04, dark)
  for (const v of [0.6, 1.2, 1.8]) f.box(0, v, 0.13, 1.16, 0.07, 0.04, dark)
  f.box(1.62, 1.72, 0.08, 1.1, 0.8, 0.1, dark)
  f.surface = surface.metal
  for (let i = 0; i < 11; i++)
    f.box(1.2 + (i % 4) * 0.28, 1.98 - Math.floor(i / 4) * 0.25, 0.17, 0.05, 0.15, 0.03, 0xc79c43)
  // Register, bell, a lamp and a jar of pickles that counts as décor.
  f.surface = surface.render
  f.box(-0.45, 1.125, 2.6, 0.5, 0.05, 0.34, 0x4b1e1a)
  f.box(-0.45, 1.155, 2.6, 0.46, 0.02, 0.31, 0xe9e1c9)
  f.surface = surface.metal
  f.box(0.25, 1.13, 2.72, 0.12, 0.06, 0.12, 0xc79c43)
  f.surface = surface.render
  f.box(1.2, 1.24, 2.6, 0.19, 0.28, 0.19, 0x59713a)
  f.surface = surface.light
  f.box(-1.25, 1.42, 2.6, 0.3, 0.24, 0.3, 0xffc777)
  f.surface = surface.metal
  f.box(-1.25, 1.2, 2.6, 0.05, 0.2, 0.05, 0xb08a3b)
  // Two hanging lanterns light the steps.
  for (const u of [-3, 3]) {
    f.surface = surface.metal
    f.strut([u, 2.86, 4.1], [u, 2.5, 4.1], 0.012, dark)
    f.box(u, 2.46, 4.1, 0.26, 0.05, 0.26, dark)
    f.surface = surface.light
    f.box(u, 2.3, 4.1, 0.17, 0.27, 0.17, 0xffbf66)
  }
  // Benches against the wall on either side of the way in.
  for (const u of [-5.2, 5.2]) {
    g.surface = surface.wood
    g.box(u, 0.46, 0.55, 2.4, 0.07, 0.45, carved, true)
    g.box(u, 0.8, 0.34, 2.4, 0.3, 0.06, carved)
    for (const s of [-1, 1]) g.box(u + s, 0.23, 0.55, 0.09, 0.42, 0.4, dark)
    g.solid(u, 0.5, 2.4, 0.5, 0.9, 'wood')
  }
}

/** Well, woodpile, tables and the lamp over the way in. */
function yard(site: Yard, g: Batch, f: Batch) {
  const { z: Z } = borgo.inn
  g.surface = surface.wood
  // Logs split for the winter fill the south end wall of the front.
  for (const [u, w] of [
    [10, 4.6],
    [-10, 4.2],
  ]) {
    for (let r = 0; r < 5; r++)
      for (let i = 0; i < w / 0.24; i++) {
        const x = u - w / 2 + 0.12 + i * 0.24 + (r % 2) * 0.1,
          k = 0.094 + 0.016 * Math.sin(i * 7.1 + r * 3)
        f.surface = surface.wood
        f.box(x, 0.14 + r * 0.205, 0.42, k * 2, k * 2, 0.62, (i + r) % 3 ? 0xa27a4c : 0x7f5b38)
      }
    g.solid(u, 0.45, w, 0.7, 1.1, 'wood')
  }
  // Tables under the open sky, for the two weeks it is warm enough.
  for (const u of [-10.2, 10.2]) {
    const d = 5.6
    g.box(u, 0.78, d, 2.2, 0.08, 0.85, carved, true)
    for (const s of [-1, 1]) {
      g.box(u + s * 0.8, 0.38, d, 0.1, 0.76, 0.7, dark)
      g.box(u, 0.45, d + s * 0.78, 2.2, 0.07, 0.32, carved, true)
      for (const t of [-1, 1]) g.box(u + t * 0.85, 0.22, d + s * 0.78, 0.09, 0.42, 0.28, dark)
    }
    g.solid(u, d, 2.2, 1.86, 0.8, 'wood')
  }
  // The sweep well by the road.
  const well = site.batch('Fântână cu cumpănă', 260)
  well.altitude = borgo.inn.y
  well.frame(992.5, Z + 17.5, 0.4)
  well.surface = surface.brick
  for (const [u, v, w, d] of [
    [0, 0.62, 1.5, 0.26],
    [0, -0.62, 1.5, 0.26],
    [0.62, 0, 0.26, 1],
    [-0.62, 0, 0.26, 1],
  ])
    well.box(u, 0.45, v, w, 0.96, d, 0xb5ab98)
  well.surface = surface.render
  well.panel(0, 0.5, 0.48, 0.96, 0.02, undefined, 0x0b0d0c)
  well.quad([-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5], 0x0b0e0d)
  well.solid(0, 0, 1.5, 1.5, 0.95, 'concrete')
  well.surface = surface.wood
  well.box(3.3, 1.9, 0, 0.24, 3.9, 0.24, oak)
  well.solid(3.3, 0, 0.3, 0.3, 3.8, 'wood')
  well.strut([0, 5.9, 0], [6, 1.5, 0], 0.09, oak)
  well.box(5.9, 1.5, 0, 0.5, 0.44, 0.4, dark)
  well.strut([0, 5.9, 0], [0, 1.5, 0], 0.025, 0x8d8a80)
  well.box(0, 1.35, 0, 0.3, 0.34, 0.3, carved)
}
