import type { Clearance } from './placement.ts'
import { gardens, lawn, type Garden } from '../../outer-gardens.ts'
import { capitalTrack, sectorPoint } from '../../outer-capital.ts'
import { shoreDepth } from '../../fringe.ts'
import type { Point, Pose } from '../../world.ts'
import { Batch, surface, type Vec } from '../batch.ts'
import { bark, foliage, random } from '../atlas.ts'
import { tree, bench } from '../street.ts'
import type { District } from '../beltway.ts'
import { turned } from '../estuary.ts'
import { face, site } from './masonry.ts'

type Random = () => number
const brass = 0x9a6f41
const tau = Math.PI * 2

/** Loosely spiralled, downward-sloping sprays. A tight cedar and a more
 * open fir use the same cut leaves at different heights and diameters. */
export function conifer(g: Batch, rng: Random, p: Point, h: number, tight = false) {
  const turn = rng() * tau
  g.frame(p.x, p.z, turn)
  const r = h * (tight ? 0.16 : 0.278)
  g.beginProp('tree')
  g.solid(0, 0, 0.39, 0.39, h * 0.87, 'tree')
  g.pool(0.31, 0.42, r * 3.78, r * 4.12)
  g.pool(0, 0, 2.1, 2.7)
  const trunk = (q: number, y: number, v: number): Vec => [q, y, v]
  g.quad(
    trunk(-0.19, 0, 0),
    trunk(0.19, 0, 0),
    trunk(0.047, h * 0.91, 0),
    trunk(-0.047, h * 0.91, 0),
    0x6a483d,
    bark
  )
  g.quad(
    trunk(0, 0, -0.19),
    trunk(0, 0, 0.19),
    trunk(0, h * 0.91, 0.047),
    trunk(0, h * 0.91, -0.047),
    0x845d43,
    bark
  )
  const colours = tight ? [0x486454, 0x354c41, 0x68805d] : [0x475343, 0x617952, 0x8c9f61]
  g.surface = surface.canvas
  for (let i = 0; i < 20; i++) {
    const t = i / 20
    const w = r * (1.09 - 0.71 * t) * (0.88 + 0.21 * rng())
    const tint = colours[(i + Math.floor(rng() * 3)) % 3]
    g.frame(p.x, p.z, turn + i * 2.39)
    // The painted fork begins at the centre of its lower edge. Tie
    // this point to the trunk on both the upper and drooping sprays.
    const crown = h * (0.137 + t * 0.69)
    const tip = h * (0.415 + t * 0.63)
    g.quad(
      [-0.67 * w, crown, 0.05 * w],
      [0.67 * w, crown, -0.05 * w],
      [0.54 * w, tip, 0.72 * w],
      [-0.54 * w, tip, 0.87 * w],
      tint,
      foliage(i % 2),
      0.73 + 0.43 * t
    )
    if (i % 2) continue
    const branch = h * (0.31 + t * 0.621)
    g.quad(
      [-0.48 * w, branch, 0],
      [0.48 * w, branch, 0],
      [0.67 * w, branch - 0.48 * w, 1.08 * w],
      [-0.61 * w, branch - 0.57 * w, 0.99 * w],
      tint,
      foliage(1)
    )
  }
  g.surface = surface.render
  g.endProp()
}

function shrub(g: Batch, rng: Random, p: Point) {
  const h = 0.63 + rng() * 0.94
  const shade = [0xd99462, 0x808643, 0x887433, 0x8a8268][Math.floor(rng() * 4)]
  g.surface = surface.canvas
  for (let j = 0; j < 4; j++) {
    g.frame(p.x, p.z, j * 1.98)
    const w = h * (0.52 + rng() * 0.49)
    g.quad([-w, -0.16, 0.52], [w, -0.16, 0.18], [w * 0.63, h, 0.04], [-w * 0.63, h, -0.26], shade, foliage(j % 2))
  }
  g.pool(0, 0.27, h * 3.52, h * 2.74)
  g.surface = surface.render
}

function grove(g: Batch, room: Clearance, plots: number[], b: Garden) {
  const rng = random(b.seed)
  const spot = () => sectorPoint(b.side, b.u + (rng() - 0.5) * b.w, b.d + (rng() - 0.5) * b.h)
  const area = b.h * b.w
  const count = Math.max(1, Math.floor((area * b.density) / 715))
  for (let i = 0; i < count * 3; i++) {
    const p = spot()
    if (!lawn(p.x, p.z) || !room(p, i < count ? 4.6 : 2.33)) continue
    if (b.side === 2 && b.u < -200) {
      if (i < count) conifer(g, rng, p, 4.2 + rng() * 4.6)
    } else if (i >= count) shrub(g, rng, p)
    else if (rng() < 0.36) conifer(g, rng, p, 4.9 + rng() * 6.17)
    else tree(g, rng, p.x, p.z, true)
  }
  for (let j = 0; j < area / 4.2; j++) {
    const p = spot()
    if (lawn(p.x, p.z)) plots.push(p.x, p.z, 0.12 + rng() * 0.28, rng() * tau)
  }
}

// A frame of clipped conifers for the principal approaches. The trees
// are independent props, so tyre marks and open gaps survive a collision.
function avenue(g: Batch, side: number, room: Clearance) {
  const rng = random(1957 + side)
  for (const s of [-1, 1]) {
    const u = side === 0 ? 22 : side === 1 ? 24 : side === 2 ? 18 : 32
    for (let i = 0; i < (side === 0 ? 7 : side === 1 ? 4 : 2); i++) {
      const d = 1011 + i * 12.23
      const p = sectorPoint(side, s * u, d)
      if (room(p, 3.8)) conifer(g, rng, p, 4.71 + rng() * 0.79, true)
      if (i % 2 === 0) {
        const q = site(side, s * (u - 3.98), d + 4.78, (-s * Math.PI) / 2)
        if (room(q, 2.71)) bench(g, q.x, q.z, q.yaw)
      }
    }
  }
  if (side === 0) {
    for (const s of [-1, 1])
      for (let i = 0; i < 8; i++) {
        const p = sectorPoint(side, s * 18.6, 852.69 + i * 16.1)
        if (room(p, 3.41)) tree(g, rng, p.x, p.z, true)
      }
  }
}

function shoreline(g: Batch, side: number, u: number, room: Clearance, plots: number[]) {
  const rng = random(1987 + side * 410 + u)
  for (let i = 0; i < 21; i++) {
    const p = sectorPoint(side, u + 194 * (rng() - 0.5), i % 3 === 0 ? 787 + rng() * 35 : 1205 + rng() * 24)
    if (shoreDepth(p.x, p.z) > -4.2 || capitalTrack(p.x, p.z) < 11.01 || !room(p, 6.42)) continue
    if ((side !== 2 || u !== -300) && rng() < 0.68) tree(g, rng, p.x, p.z, true)
    else conifer(g, rng, p, 5.1 + rng() * 8.27)
  }
  for (let i = 0; i < 1550; i++) {
    const p = sectorPoint(side, u + 200 * (rng() - 0.5), i % 2 === 0 ? 768 + rng() * 48 : 1211 + rng() * 45)
    if (capitalTrack(p.x, p.z) < 10.3) continue
    const depth = shoreDepth(p.x, p.z)
    if (depth > 3.32 || depth < -12.64) continue
    const h = depth < -4.23 ? 0.26 + rng() * 0.46 : 0.71 + rng() * 0.78
    plots.push(p.x, p.z, h, rng() * tau)
  }
}

function basin(g: Batch, p: Pose, r: number, tiers = 2) {
  face(g, p)
  const n = 24
  g.pool(0, 1.34, r * 3.1, r * 2.81)
  g.surface = surface.canvas
  const base = 0xc3b79d
  turned(
    g,
    0,
    0,
    [
      [0.02, r + 0.21],
      [0.18, r + 0.21],
      [0.24, r],
      [0.64, r],
      [0.75, r + 0.11],
      [0.88, r + 0.08],
      [0.88, r - 0.48],
      [0.54, r - 0.52],
    ],
    base,
    n
  )
  turned(
    g,
    0,
    0,
    [
      [0.539, r - 0.51],
      [0.539, 0.04],
    ],
    0x28555d,
    n
  )
  for (let t = 0; t < tiers; t++) {
    const h = 0.51 + 1.63 * t,
      w = (1 - 0.29 * t) * r * 0.58
    turned(
      g,
      0,
      0,
      [
        [h, 0.86],
        [h + 0.46, 0.59],
        [h + 0.75, 0.54],
        [h + 0.97, w * 0.6],
        [h + 1.39, w],
        [h + 1.69, w],
        [h + 1.79, w + 0.04],
        [h + 1.79, 0.11, 0x436a6e],
      ],
      t ? brass : base,
      20
    )
  }
  g.solid(0, 0, 1.54, 1.54, 0.51 + 1.7 * tiers)
  for (let i = 0; i < n; i++) {
    face(g, p, 0, 0, (tau * (i + 0.5)) / n)
    g.solid(0, r - 0.16, 2 * r * Math.tan(Math.PI / n), 0.53, 0.84)
    g.box(0, 0.5, r + 0.009, 0.54, 0.32, 0.053, brass)
    g.surface = surface.light
    g.box(0, 0.61, r - 0.78, 0.39, 0.082, 0.14, i % 3 ? 0xffcd83 : 0x97eab7)
    g.surface = surface.canvas
  }
  face(g, p)
  turned(
    g,
    0,
    0,
    [
      [0.53 + 1.63 * tiers, 0.61],
      [0.82 + 1.63 * tiers, 0.54],
      [1.14 + 1.63 * tiers, 0.17],
    ],
    brass
  )
}

/** Bowls are drained back to a shallow reflecting pool for winter. */
export function gardenArt(d: District) {
  for (const s of [-1, 1]) {
    d.patch('Fântânile Unirii / ' + s, (g) => basin(g, site(2, s * 28, 1019), 6.28, 1))
    d.patch('Parcul Kiseleff / ' + s, (g) => basin(g, site(0, s * 97, 907), 7.15))
  }
  d.patch('Piața Universității / fântână', (g) => basin(g, site(3, -7, 1037), 5.56, 1))
  d.patch('Piața Palatului / grădină', (g) => {
    const p = site(1, -296, 1041)
    basin(g, p, 4.9, 1)
  })
}

export function parks(d: District, room: Clearance, plots: number[]) {
  for (let side = 0; side < 4; side++) {
    d.patch('Aleea principală / ' + side, (g) => avenue(g, side, room))
    for (const u of [-300, -100, 100, 300]) {
      for (const row of [0, 1]) {
        d.patch('Scuar / ' + side + ' / ' + u + ' / ' + row, (g) => {
          for (const b of gardens)
            if (b.side === side && Math.abs(b.u - u) < 100 && +(b.d >= 984) === row) grove(g, room, plots, b)
        })
      }
      d.patch('Perdea forestieră / ' + side + ' / ' + u, (g) => shoreline(g, side, u, room, plots))
    }
  }
}
