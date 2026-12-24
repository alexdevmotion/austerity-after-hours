import { hash } from '../../carpati/terrain/noise.ts'
import { block, driveLamps, lookout, sheepfold, shrine, signs, timber } from '../../borgo/sites.ts'
import { borgoElevation, borgoLength, borgoLine, castleLine, strait } from '../../borgo/terrain.ts'
import { surface, type Batch, type Vec } from '../../city/batch.ts'
import type { Enamel } from '../carpati/land/enamel.ts'
import { paint, type Yard } from './furniture.ts'

const straw = surface.canvas
const blue = '#21508c',
  white = '#f4efe0'

type Spot = { x: number; z: number; yaw: number }
function stand(g: Batch, p: Spot, turn = 0) {
  g.frame(p.x, p.z, p.yaw + turn)
  g.altitude = borgoElevation(p.x, p.z)
}
function rest(...batches: Batch[]) {
  for (const g of batches) {
    g.frame()
    g.altitude = 0
  }
}

/** County boards, and the ones the hotel paid for itself. */
export function boards(site: Yard, labels: Enamel) {
  const g = site.batch('Indicatoare', 300)
  const board = (p: Spot, w: number, rows: string[], ink = white, base = blue, bottom = 1.75) => {
    stand(g, p)
    const h = rows.length * 0.5
    g.surface = surface.metal
    for (const s of [-1, 1]) g.box(s * (w / 2 - 0.3), (bottom + h) / 2, -0.07, 0.08, bottom + h, 0.08, paint.steel)
    g.surface = surface.render
    g.box(0, bottom + h / 2, -0.02, w + 0.1, h + 0.1, 0.03, base === blue ? 0xe9e7dc : 0x5b4028)
    g.solid(0, 0, w, 0.16, 2, 'metal')
    rows.forEach((text, i) => {
      const [x, y, z] = g.point(0, bottom + h - 0.25 - i * 0.5, 0.012)
      labels.add(x, y + g.altitude, z, p.yaw, w, 0.48, text, ink, base)
    })
  }
  board(signs.tiha, 2.9, ['TIHA BÂRGĂULUI'])
  board(signs.piatra, 2.9, ['PIATRA FÂNTÂNELE'])
  board(signs.pass, 3, ['PASUL BÂRGĂULUI', 'ALT. 1201 m'])
  const turn = signs.castle
  board(
    { ...turn, yaw: turn.yaw - 1.05 },
    3.7,
    ['HOTEL CASTEL DRACULA', 'O.J.T. ★★ · 300 m →'],
    '#f2d489',
    '#4a1f18'
  )
  board(borgoLine.at(566, 7), 3, ['DRUM ÎN LUCRU', 'TERMEN: MAI 1986'], '#2b1a08', '#d99a1e')
  board({ ...borgoLine.at(268, 7.4) }, 2.9, ['HAN · 100 m'], white, '#1f4a3a')
  const back = borgoLine.at(borgoLength - 214, -7.4)
  board({ ...back, yaw: back.yaw + Math.PI }, 2.9, ['TIHA BÂRGĂULUI'])
  const pier = { x: 871, z: -722, yaw: 1.1 }
  board(pier, 2.3, ['LACUL COLIBIȚA', 'SCĂLDATUL OPRIT'], white, '#8c2318', 0.95)

  // Kilometre stones: Bistrița is always a little further than hoped.
  for (let k = 0, s = strait.end - 400 + 40; s < borgoLength - 30; s += 250, k++) {
    const p = borgoLine.at(s, 7.1)
    stand(g, p)
    g.surface = surface.render
    g.box(0, 0.36, 0, 0.42, 0.72, 0.24, 0xe5e0d0)
    g.box(0, 0.78, 0, 0.42, 0.18, 0.25, 0xa8261d)
    const [x, y, z] = g.point(0, 0.42, 0.127)
    if (k < 2) labels.add(x, y + g.altitude, z, p.yaw, 0.4, 0.24, String(31 - k), '#1c1c1c', '#e8e3d3')
  }
  rest(g)
}

/** The wayside cross: a carved beam, a little shingle roof and flowers in a
 * jar that somebody still changes. */
export function troita(site: Yard) {
  const g = site.batch('Troița', 190)
  stand(g, shrine, -Math.PI / 2)
  g.surface = surface.wood
  g.box(0, 1.9, 0, 0.3, 3.9, 0.24, 0x5e4029)
  g.box(0, 2.62, 0, 1.55, 0.26, 0.2, 0x5e4029, true)
  g.box(0, 3.2, 0, 0.85, 0.2, 0.18, 0x5e4029, true)
  for (const [u, v] of [
    [-0.77, 2.62],
    [0.77, 2.62],
  ])
    g.box(u, v, 0, 0.12, 0.42, 0.24, 0x7f5a38)
  g.surface = surface.render
  g.quad([0, 2.42, 0.13], [0.17, 2.62, 0.13], [0, 2.82, 0.13], [-0.17, 2.62, 0.13], 0xc99a3e)
  g.box(0, 2.62, 0.13, 0.07, 0.5, 0.03, 0xd9cba4)
  g.box(0, 2.68, 0.13, 0.42, 0.06, 0.03, 0xd9cba4)
  g.surface = surface.shingle
  for (const s of [-1, 1]) {
    g.quad([s * 1.15, 3.35, 0.65], [s * 1.15, 3.35, -0.65], [0, 4.45, -0.65], [0, 4.45, 0.65], 0x5c5048)
    g.surface = surface.wood
    g.strut([s * 0.95, 3.45, 0], [0, 2.95, 0], 0.05, 0x5e4029)
    g.surface = surface.shingle
  }
  g.surface = surface.brick
  g.box(0, 0.18, 0, 1.7, 0.42, 1.3, 0xb5ab98)
  // Paling, painted at Easter.
  g.surface = surface.wood
  for (let i = 0; i < 17; i++) {
    const t = i / 16
    for (const s of [-1, 1]) g.box(-1.7 + 3.4 * t, 0.42, s * 1.45, 0.09, 0.86, 0.03, 0xd8d5c6)
    if (i < 14) for (const s of [-1, 1]) g.box(s * 1.7, 0.42, -1.45 + (2.9 * i) / 13, 0.03, 0.86, 0.09, 0xd8d5c6)
  }
  g.surface = surface.render
  for (let i = 0; i < 9; i++)
    g.box(-0.6 + 0.15 * i, 0.52 + 0.05 * hash(i, 3), 0.5, 0.1, 0.12, 0.1, [0xb1301f, 0xd8a92c, 0xe9e3d2][i % 3])
  g.solid(0, 0, 3.4, 2.9, 1.4, 'wood')
  rest(g)
}

/** Hay on a pole, thatched by its own weight. */
function rick(g: Batch, x: number, z: number, k: number) {
  // A bowed cone of hay round a pole, combed down so the rain runs off and
  // trodden wide at the foot by whoever has already eaten from it.
  const profile = [
    [0, 1.34],
    [0.22, 1.52],
    [0.6, 1.62],
    [1.1, 1.6],
    [1.7, 1.42],
    [2.3, 1.12],
    [2.9, 0.77],
    [3.4, 0.42],
    [3.86, 0.1],
  ]
  g.surface = straw
  const n = 18
  const at = (m: number, j: number): Vec => {
    const [y, r] = profile[j],
      a = (m / n) * Math.PI * 2,
      w = r * k * (1 + 0.05 * Math.sin(a * 3 + x) + 0.06 * (hash((m % n) + 3, j + Math.round(x)) - 0.5))
    return [x + w * Math.sin(a), y * k, z + w * Math.cos(a)]
  }
  for (let m = 0; m < n; m++)
    for (let j = 0; j < profile.length - 1; j++) {
      const tone = hash(m + 31, j + Math.round(z))
      g.quad(
        at(m, j),
        at(m + 1, j),
        at(m + 1, j + 1),
        at(m, j + 1),
        tone > 0.6 ? 0xa48c56 : tone > 0.25 ? 0x988050 : 0x8b7449,
        undefined,
        0.62 + 0.38 * Math.min(1, j / 3)
      )
    }
  g.surface = surface.wood
  g.strut([x, 3.7 * k, z], [x, 4.7 * k, z], 0.05, paint.dark)
  g.solid(x, z, 2.7 * k, 2.7 * k, 3.4 * k, 'wood')
}

/** Hurdles on two sides, a hut on runners and the milking gap between. */
export function stana(site: Yard) {
  const g = site.batch('Stâna', 330)
  const ground = (u: number, v: number) => {
    const [x, , z] = g.point(u, 0, v)
    return borgoElevation(x, z) - g.altitude
  }
  stand(g, sheepfold)
  const corners = [
    [-9, -7],
    [9, -8],
    [11, 6],
    [-10, 8],
  ]
  corners.forEach(([ax, az], c) => {
    const [bx, bz] = corners[(c + 1) % 4]
    const n = Math.round(Math.hypot(bx - ax, bz - az) / 2.4)
    for (let i = 0; i < n; i++) {
      if (c === 2 && (i === 3 || i === 4)) continue
      const u = ax + ((bx - ax) * i) / n,
        v = az + ((bz - az) * i) / n,
        p = ax + ((bx - ax) * (i + 1)) / n,
        q = az + ((bz - az) * (i + 1)) / n
      const a = ground(u, v),
        b = ground(p, q)
      g.surface = surface.wood
      g.box(u, a + 0.55, v, 0.13, 1.4, 0.13, 0x6b5038)
      for (const h of [0.35, 0.7, 1.05])
        g.strut([u, a + h, v], [p, b + h + 0.04 * Math.sin(i * 3 + h * 9), q], 0.045, 0x7c6347)
      const [x, , z] = g.point((u + p) / 2, 0, (v + q) / 2),
        [x0, , z0] = g.point(u, 0, v),
        [x1, , z1] = g.point(p, 0, q)
      site.solids.push({
        x,
        z,
        w: 0.2,
        d: Math.hypot(x1 - x0, z1 - z0),
        yaw: Math.atan2(x1 - x0, z1 - z0),
        height: 1.2,
        kind: 'wood',
      })
    }
  })
  // The hut, tarred on the weather side.
  const h = ground(-14, -2)
  g.surface = surface.wood
  g.box(-14, h + 1.15, -2, 3.2, 2.2, 2.6, 0x6f4f34)
  g.box(-14, h + 0.95, -0.66, 0.85, 1.7, 0.06, 0x3f2c20)
  g.surface = surface.light
  g.panel(-13, h + 1.45, -0.68, 0.42, 0.42, undefined, 0xc87f35)
  g.surface = surface.shingle
  for (const s of [-1, 1])
    g.quad(
      [-16, h + 2, -2 + s * 1.75],
      [-12, h + 2, -2 + s * 1.75],
      [-12, h + 3.5, -2],
      [-16, h + 3.5, -2],
      0x5a4a3d
    )
  g.surface = surface.wood
  for (const u of [-15.6, -12.4])
    g.quad([u, h + 2.1, -3.3], [u, h + 2.1, -0.7], [u, h + 3.4, -2], [u, h + 3.4, -2], 0x6f4f34)
  g.solid(-14, -2, 3.2, 2.6, 3, 'wood')
  for (const [u, v, k] of [
    [15, -10, 1.05],
    [19, -6.5, 0.9],
    [-14, 13, 1.1],
    [-9.5, 15.5, 0.85],
  ]) {
    const old = g.altitude
    g.altitude += ground(u, v)
    rick(g, u, v, k)
    g.altitude = old
  }
  // More hay on the meadow the drive looks over.
  for (const [x, z, k] of [
    [1062, -872, 1.1],
    [1084, -858, 0.95],
    [1049, -851, 1],
    [1074, -838, 1.15],
    [884, -716, 1],
    [898, -724, 0.9],
  ]) {
    g.frame(x, z)
    g.altitude = borgoElevation(x, z)
    rick(g, 0, 0, k)
  }
  rest(g)
}

/** Beech logs waiting for the I.F.E.T. truck, with bark left on. */
export function logs(site: Yard) {
  const g = site.batch('Bușteni I.F.E.T.', 240)
  stand(g, timber)
  const n = 9
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 6 - row; i++) {
      const r = 0.34 + 0.05 * hash(i, row),
        u = (i - (5 - row) / 2) * 0.76,
        y = 0.36 + row * 0.64,
        half = 2.9 + 0.3 * hash(row, i + 7)
      const at = (k: number, z: number): Vec => {
        const a = (k / n) * Math.PI * 2
        return [u + Math.cos(a) * r, y + Math.sin(a) * r, z]
      }
      g.surface = surface.vertical
      for (let k = 0; k < n; k++) g.quad(at(k, half), at(k + 1, half), at(k + 1, -half), at(k, -half), 0x5c5146)
      g.surface = surface.render
      for (const z of [half, -half])
        for (let k = 0; k < n; k++)
          g.quad(at(k, z), at(k + 1, z), [u, y, z], [u, y, z], k % 2 ? 0xc49a63 : 0xb78c56)
    }
  g.surface = surface.wood
  for (const s of [-1, 1]) for (const z of [-1.9, 1.9]) g.box(s * 2.5, 0.8, z, 0.14, 1.9, 0.14, paint.oak)
  g.solid(0, 0, 4.9, 6, 2, 'wood')
  // The chopping block and what came off it.
  const rim = (k: number, y: number, r: number): Vec => {
    const a = (k / 12) * Math.PI * 2,
      w = r * (1 + 0.06 * hash(k % 12, 3))
    return [block.u + Math.sin(a) * w, y, block.v + Math.cos(a) * w]
  }
  for (let k = 0; k < 12; k++) {
    g.surface = surface.vertical
    g.quad(rim(k, -0.1, 0.37), rim(k + 1, -0.1, 0.37), rim(k + 1, 0.5, 0.33), rim(k, 0.5, 0.33), 0x6a5a49)
    g.surface = surface.render
    const c: Vec = [block.u, 0.52, block.v]
    g.quad(rim(k, 0.5, 0.33), rim(k + 1, 0.5, 0.33), c, c, k % 2 ? 0xb18a57 : 0xa67f4e)
  }
  g.surface = surface.wood
  for (let i = 0; i < 12; i++)
    g.box(4.2 + 0.9 * hash(i, 1), 0.1, 2.7 + 0.8 * hash(i, 2), 0.16, 0.14, 0.42, i % 2 ? 0xb58d5a : 0x8a6540)
  g.solid(block.u, block.v, 0.6, 0.6, 0.5, 'wood')
  rest(g)
}

/** A bench, a table and a railing where coaches stop for the photograph. */
export function belvedere(site: Yard) {
  const g = site.batch('Belvedere', 220)
  stand(g, lookout, -Math.PI / 2)
  g.surface = surface.wood
  for (let i = 0; i < 6; i++) {
    const u = -5 + i * 2
    const [x, , z] = g.point(u, 0, 3)
    const y = borgoElevation(x, z) - g.altitude
    g.box(u, y + 0.5, 3, 0.14, 1.3, 0.14, 0x7a5a3b)
    if (i === 5) break
    const [x1, , z1] = g.point(u + 2, 0, 3)
    const v = borgoElevation(x1, z1) - g.altitude
    for (const h of [0.55, 1.05]) g.strut([u, y + h, 3], [u + 2, v + h, 3], 0.055, 0x8a6845)
  }
  g.solid(0, 3, 10, 0.2, 1.1, 'wood')
  g.box(0, 0.46, 0.7, 1.9, 0.08, 0.42, 0x8a6845, true)
  g.box(0, 0.78, 0.48, 1.9, 0.3, 0.06, 0x8a6845)
  for (const s of [-1, 1]) g.box(s * 0.75, 0.22, 0.7, 0.1, 0.44, 0.38, 0xa7a295)
  g.solid(0, 0.65, 1.9, 0.5, 0.8, 'wood')
  g.surface = surface.metal
  g.box(3.6, 0.42, -0.4, 0.42, 0.66, 0.42, 0x4f6b55)
  g.solid(3.6, -0.4, 0.42, 0.42, 0.8, 'metal')
  rest(g)
}

/** A plank jetty with one rowing boat, which belongs to the militia. */
export function jetty(site: Yard) {
  const g = site.batch('Pontonul', 220)
  const p = { x: 864.5, z: -717.5, yaw: 1.1 }
  g.frame(p.x, p.z, p.yaw)
  g.altitude = 4
  g.surface = surface.boarding
  g.box(0, 0.5, -8, 1.7, 0.1, 15, 0x86745c, true)
  g.surface = surface.wood
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1]) g.box(s * 0.78, 0, -1.5 - i * 3.2, 0.17, 2.4, 0.17, 0x57493a)
  const hull = (t: number) => 0.62 * Math.sqrt(Math.max(0, 1 - (Math.abs(t) * 1.02) ** 2.6))
  const tint = 0x3c6a5b
  for (let i = 0; i < 8; i++) {
    const a = -1 + i / 4,
      b = -1 + (i + 1) / 4
    for (const s of [-1, 1]) {
      const A: Vec = [2.1 + s * hull(a), 0.42 + 0.12 * a * a, -11 + a * 1.9],
        B: Vec = [2.1 + s * hull(b), 0.42 + 0.12 * b * b, -11 + b * 1.9]
      const C: Vec = [2.1 + s * hull(b) * 0.7, 0, -11 + b * 1.7],
        D: Vec = [2.1 + s * hull(a) * 0.7, 0, -11 + a * 1.7]
      g.quad(A, B, C, D, tint, undefined, 0.85)
      g.quad(D, C, [2.1, -0.04, C[2]], [2.1, -0.04, D[2]], 0x5d5040, undefined, 0.6)
    }
  }
  for (const v of [-11.6, -10.4]) g.box(2.1, 0.3, v, 1, 0.05, 0.24, 0x8a6845, true)
  rest(g)
}

/** Fence and lamp at the turning place before the castle gate. */
export function forecourt(site: Yard) {
  const g = site.batch('Drumul castelului', 220)
  for (const p of driveLamps) {
    stand(g, p)
    g.surface = surface.wood
    g.box(0, 1.5, 0, 0.16, 3, 0.16, paint.oak)
    g.strut([0, 2.85, 0], [-0.75, 2.85, 0], 0.05, paint.oak)
    g.surface = surface.metal
    g.box(-0.7, 2.72, 0, 0.26, 0.06, 0.26, paint.black)
    g.surface = surface.light
    g.box(-0.7, 2.52, 0, 0.17, 0.3, 0.17, 0xffb45c)
    g.solid(0, 0, 0.25, 0.25, 3, 'wood')
  }
  rest(g)
}
