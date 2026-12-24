import type * as T from 'three'
import { capitalTrack, landmarks, sectorPoint, bonusSights } from '../../outer-capital.ts'
import { beltway, roadEdge } from '../../outer.ts'
import { gardens, type Garden } from '../../outer-gardens.ts'
import { transitStops } from '../../transit-stops.ts'
import type { Point } from '../../world.ts'
import { random, type Tile } from '../atlas.ts'
import { Batch, surface, type Vec } from '../batch.ts'
import type { District } from '../beltway.ts'
import { bark, branch, grate, leafBed } from './botany.ts'
import type { Clearance } from './placement.ts'

type Random = () => number
const tau = 2 * Math.PI
const sights = [...Object.values(landmarks), ...Object.values(bonusSights)]

export function outsideStops(p: Point, r: number) {
  if (
    (p.x > 934 - r && p.x < 970 + r && p.z > -126 - r && p.z < -54 + r) ||
    (p.x > 248 - r && p.x < 356 + r && p.z > 997 - r && p.z < 1092 + r)
  )
    return false
  for (const s of sights) if ((s.x - p.x) ** 2 + (s.z - p.z) ** 2 < (r + 5.9) ** 2) return false
  for (const s of transitStops) {
    if (Math.abs(s.x - p.x) + Math.abs(s.z - p.z) > 61) continue
    const x = p.x - s.x,
      z = p.z - s.z
    const c = Math.cos(s.yaw),
      v = Math.sin(s.yaw)
    const u = c * x - v * z,
      d = v * x + c * z
    if (u > -7 - r && u < 26 + r && d > -3 - r && d < 14 + r) return false
  }
  return true
}

function trunk(g: Batch, rng: Random, h: number, w: number, whitewash: boolean) {
  const twist = rng() * 0.38,
    lean = (rng() - 0.5) * 0.28
  const ring = (y: number, r: number): Vec[] =>
    Array.from({ length: 6 }, (_, i) => {
      const a = twist + (i * tau) / 6
      return [r * Math.cos(a) + (lean * y) / h, y, r * Math.sin(a)]
    })
  const bands = [
    ring(0.017, w * 1.43),
    ring(0.31, w * 1.04),
    ring(1.13, w),
    ring(h * 0.46, w * 0.76),
    ring(h, w * 0.45),
  ]
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6
    for (let k = 1; k < bands.length; k++) {
      const a = bands[k - 1],
        b = bands[k]
      const white = k < 3 && whitewash
      g.quad(a[i], a[j], b[j], b[i], white ? 0xc0b197 : 0xf7ebd8, white ? undefined : bark, 0.66 + rng() * 0.34)
    }
  }
  return lean
}

function bough(
  g: Batch,
  origin: Vec,
  tip: Vec,
  angle: number,
  w: number,
  type: number,
  colour: number,
  shade: number,
  snow = false
) {
  const dx = Math.cos(angle) * w,
    dz = Math.sin(angle) * w
  const side = (p: Vec, m: number): Vec => [p[0] + dx * m, p[1], p[2] + dz * m]
  g.surface = snow ? surface.conifer : surface.fabric
  g.quad(side(tip, -1), side(tip, 1), side(origin, 0.78), side(origin, -0.78), colour, branch(type), shade)
  g.surface = surface.canvas
}

// A broad spray folds down either side of the solid central vein.
// Split the original UV range at its midpoint, allowing for the inset
// applied by Batch.quad. A view along the branch still sees the leaves.
const wings = [0, 1].map<[Tile, Tile]>((i) => {
  const [x, y, w, h] = branch(i)
  return [
    [x, y, w / 2 + 2.5, h],
    [x + w / 2 - 2.5, y, w / 2 + 2.5, h],
  ]
})

function spray(
  g: Batch,
  origin: Vec,
  tip: Vec,
  angle: number,
  w: number,
  type: number,
  colour: number,
  shade: number
) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const wing = (p: Vec, m: number, t: number): Vec => [
    p[0] + w * (m * c - t * s),
    p[1] - w * t * 0.46,
    p[2] + w * (m * s + t * c),
  ]
  const [left, right] = wings[type]
  const bow = 0.243 + 0.114 * Math.cos(2.46 * angle)
  g.surface = surface.fabric
  g.quad(wing(tip, -0.91, bow + 0.094), tip, origin, wing(origin, -0.75, bow), colour, left, shade * 0.96)
  g.quad(tip, wing(tip, 0.88, bow), wing(origin, 0.72, bow + 0.067), origin, colour, right, shade)
  g.surface = surface.canvas
}

// Pollarded limes have a tall fork and a ring of winter growth. Poplars
// carry much narrower, nearly vertical sprays on an extended leader.
function lime(g: Batch, rng: Random, p: Point, narrow = false) {
  const h = (8.62 + rng() * 4.15) * (narrow ? 1.29 : 1)
  const trunkHeight = 3.48 + rng() * 1.23
  const w = narrow ? 0.212 : 0.25
  const bronze = rng() < 0.45
  const shade = bronze ? 0xd8c7ab : 0xc9c5bc
  const n = narrow ? 13 : 10
  g.frame(p.x, p.z, tau * rng())
  g.surface = surface.canvas
  const ground = 1.16 + rng() * 0.51
  g.quad(
    [-ground, 0.018, 0.96],
    [ground, 0.018, 0.96],
    [ground, 0.018, -0.96],
    [-ground, 0.018, -0.96],
    0xefe3d2,
    leafBed
  )
  g.frame(p.x, p.z)
  g.quad(
    [-0.794, 0.021, 0.794],
    [0.794, 0.021, 0.794],
    [0.794, 0.021, -0.794],
    [-0.794, 0.021, -0.794],
    0xcac1ae,
    grate
  )
  g.beginProp('tree')
  g.solid(0, 0, w * 1.84, w * 1.84, h * 0.68, 'tree')
  g.pool(0.73, 0.41, h * 0.93, h * 0.79)
  g.pool(0.02, 0.04, 2.4, 2.32)
  const stem = trunk(g, rng, trunkHeight, w, rng() < 0.24)
  const peak: Vec = [stem * 2, h * 0.75, 0.34]
  const fork: Vec = [stem, trunkHeight, 0]
  g.strut(fork, peak, 0.096, 0x645545)
  const offset = tau * rng()
  for (let j = 0; j < n; j++) {
    const t = j / n
    const a = offset + j * 2.39 + 0.31 * rng()
    const c = Math.cos(a),
      s = Math.sin(a)
    const width = narrow ? h * 0.051 : h * 0.154
    const reach = width * (0.98 - 0.6 * t + rng() * 0.49),
      lift = trunkHeight + (h * 0.75 - trunkHeight) * t
    const base: Vec = [stem * (1 + t), lift, 0.34 * t]
    const elbow: Vec = [base[0] + c * reach * 0.51, base[1] + 0.48 + 1.01 * rng(), base[2] + s * reach * 0.51]
    const joint: Vec = [base[0] + c * reach, elbow[1] + 0.4 + 1.14 * rng(), base[2] + s * reach]
    const endY = Math.max(joint[1] + 2.26, h * (0.766 + 0.211 * t) + rng() * 0.86)
    const rise = 1.38 + 0.28 * Math.sin(a * 2.7) + 0.42 * Math.sin(Math.PI * t)
    const end: Vec = [base[0] + rise * c * reach, endY, base[2] + rise * s * reach]
    g.strut(base, elbow, 0.084 * (1 - 0.59 * t), 0x554634)
    g.strut(elbow, joint, 0.064 * (1 - 0.55 * t), 0x685543)
    const spread = (narrow ? 0.79 : 1.81) + rng() * 0.77
    // A solid leader continues inside the painted crown. This also anchors
    // the outer spray when a side view turns its two faces nearly edge-on.
    const tip: Vec = [(joint[0] + end[0]) * 0.5, (joint[1] + end[1]) * 0.5, (joint[2] + end[2]) * 0.5]
    g.strut(joint, tip, 0.042, 0x64513c)
    spray(g, joint, end, a + 1.56, spread, bronze ? 1 : 0, shade, 0.84 + 0.24 * rng())
    const side: Vec = [
      joint[0] + (c + s) * reach * 0.55,
      joint[1] + 1.71 + 0.56 * Math.sin(2 * a),
      joint[2] + (s - c) * reach * 0.55,
    ]
    const spur: Vec = [(elbow[0] + side[0]) * 0.5, (elbow[1] + side[1]) * 0.5, (elbow[2] + side[2]) * 0.5]
    g.strut(elbow, spur, 0.043, 0x68543c)
    spray(g, elbow, side, a - 0.49, spread * 0.83, rng() > 0.68 && bronze ? 1 : 0, shade, 0.71 + 0.25 * rng())
  }
  g.endProp()
}

function spruce(g: Batch, rng: Random, p: Point, h: number, snow = false) {
  const n = Math.floor(h * (snow ? 5.27 : 3.79))
  g.frame(p.x, p.z, rng() * tau)
  g.surface = surface.canvas
  g.beginProp('tree')
  g.solid(0, 0, 0.391, 0.391, h * 0.79, 'tree')
  g.pool(0.12, 0.32, h * 0.8, h * 0.82)
  g.pool(0, 0.27, 2.46, 2.91)
  const x = trunk(g, rng, h * 0.94, 0.141, false)
  for (let j = 0; j < n; j++) {
    const t = j / n,
      a = j * 2.39
    const w = (h * 0.27 * (1 - t) + 0.19) * (0.84 + 0.33 * rng())
    const root: Vec = [x * t, h * (0.21 + 0.78 * t), 0]
    const tip: Vec = [root[0] + Math.cos(a) * w, root[1] - 0.41 * w + 0.27, Math.sin(a) * w]
    const tint = j % 4 === 0 ? 0xacd4c6 : 0xe9f9ee
    bough(g, root, tip, a + 1.54, w * 0.63, 2, tint, 0.67 + t * 0.38)
    const high: Vec = [tip[0] * 0.91, tip[1] + 0.47, tip[2] * 0.91]
    bough(g, root, high, a + 0.29, w * 0.51, 2, tint, 0.64 + t * 0.45, snow)
    if (snow) {
      const mid: Vec = [(root[0] + tip[0]) * 0.5, tip[1] + 0.28, tip[2] * 0.59]
      const low: Vec = [tip[0] * 0.91, tip[1] - 0.419, tip[2] * 0.91]
      bough(g, mid, low, a + 1.12, w * 0.48, 2, tint, 0.78 + t * 0.23)
    }
  }
  g.endProp()
}

// Winter fruit trees have a low, crooked head and old chalk around the
// stem. Snow sits on the upper side of each scaffold limb, below the twigs.
export function orchardTree(g: Batch, rng: Random, p: Point, fir = false) {
  if (fir) return spruce(g, rng, p, 6.21 + rng() * 4.6, true)
  const h = 5.1 + rng() * 2.38
  const w = h * 0.0245
  g.frame(p.x, p.z, rng() * tau)
  g.beginProp('tree')
  g.solid(0, 0, w * 2, w * 2, h * 0.61, 'tree')
  g.pool(0.28, 0.11, h * 0.84, h * 0.73)
  g.pool(0.01, 0.08, 1.87, 1.71)
  g.surface = surface.canvas
  const lean = trunk(g, rng, h * 0.54, w, true)
  for (let i = 0; i < 6; i++) {
    const t = i / 6,
      a = 2.39 * i + 0.27 * rng()
    const c = Math.cos(a),
      s = Math.sin(a)
    const span = h * (0.18 + 0.16 * rng() - 0.12 * t)
    const fork: Vec = [lean * (0.52 + t * 0.48), h * (0.27 + 0.27 * t), 0]
    const elbow: Vec = [fork[0] + c * span * 0.51, fork[1] + h * (0.04 + rng() * 0.106), s * span * 0.56]
    const tip: Vec = [fork[0] + c * span, elbow[1] + h * (0.11 + rng() * 0.12), s * span]
    g.strut(fork, elbow, 0.084, 0x523b2b)
    g.strut(elbow, tip, 0.059, 0x5c4232)
    g.strut([fork[0], fork[1] + 0.081, 0], [elbow[0], elbow[1] + 0.082, elbow[2]], 0.036, 0xe6e1d8)
    const a2 = a + 0.2 + rng() * 0.46
    const high: Vec = [tip[0] + Math.cos(a2) * span * 0.84, tip[1] + h * 0.31, tip[2] + Math.sin(a2) * span * 0.84]
    bough(g, tip, high, a + 1.41, 1.21 + 0.37 * rng(), 0, 0xe6d7c7, 0.91)
    const spur: Vec = [elbow[0] + (c + s) * span * 0.59, tip[1] + h * 0.22, elbow[2] + (s - c) * span * 0.59]
    bough(g, elbow, spur, a - 0.74, 1.05, 0, 0xceb9ab, 0.84)
  }
  g.endProp()
}

function clipped(g: Batch, rng: Random, p: Point, w: number) {
  const h = 0.55 + 0.47 * rng()
  g.frame(p.x, p.z)
  g.pool(0, 0.09, w * 2.58, w * 2.34)
  for (let j = 0; j < 8; j++) {
    const a = 2.39 * j,
      s = Math.sin(a),
      c = Math.cos(a)
    const origin: Vec = [s * 0.18, -0.088, c * 0.18],
      tip: Vec = [s * w, h * (0.73 + rng() * 0.41), c * w]
    bough(g, origin, tip, a + 0.06, w * 0.736, j % 3 ? 2 : 1, 0xafbd86, 0.68 + rng() * 0.34)
  }
}

function row(g: Batch, room: Clearance, side: number, u: number, d: number) {
  const rng = random(Math.abs(2093 * side + 111 * u + 1007 * d))
  const main = d === 984
  for (const s of [-1, 1]) {
    const count = main ? 11 : 7
    for (let i = 0; i < count; i++) {
      const a = u + (i - (count - 1) * 0.5) * (main ? 16.1 : 24.73) + (rng() - 0.5) * 3
      const b = d + (main ? 13.25 + rng() * 1.19 : 14.73 + rng() * 4.26) * s
      const p = sectorPoint(side, a, b)
      if (capitalTrack(p.x, p.z) < 11.72 || !outsideStops(p, 3.54) || !room(p, 3.97)) continue
      if (side === 2 && u === -300) {
        orchardTree(g, rng, p, i % 3 === 0)
        continue
      }
      if (!main && rng() < 0.28) spruce(g, rng, p, 6.1 + rng() * 5.23)
      else lime(g, rng, p, s < 0 ? i % 5 === 1 : i % 4 === 1)
      if (rng() < 0.45) continue
      const bushes = 1 + Math.floor(rng() * 3)
      for (let j = 0; j < bushes; j++) {
        const q = sectorPoint(side, a + 1.4 + j * 1.52, b + 0.47 * s)
        if (capitalTrack(q.x, q.z) > 11.53 && outsideStops(q, 1.12) && room(q, 1.12))
          clipped(g, rng, q, 0.73 + rng() * 0.37)
      }
    }
  }
}

// The shaded strip inside the belt and the rows facing the fairground
// are deliberately broken at the bridges, factory gates and transit bays.
function ring(g: Batch, room: Clearance, side: number, u: number) {
  const rng = random(1967 + side * 104 + u * 5)
  for (const s of [-1, 1]) {
    if (side === 2 && s > 0) continue // clear dockside hardstanding
    for (let i = 0; i < 11; i++) {
      const along = u + (i - 5) * 16.42 + (rng() - 0.5) * 2
      const d = beltway + s * (15.83 + rng() * 1.27)
      if (side === 0 && s > 0 && Math.abs(along) < 92) continue
      if (side === 1 && ((along > 123 && along < 180) || (s > 0 && along < -249 && along > -337))) continue
      if (side === 3 && ((along > 80 && along < 175) || (s < 0 && along > -42 && along < 63))) continue
      if (side === 2 && along > 95 && along < 157) continue
      const p = sectorPoint(side, along, d)
      if (roadEdge(p.x, p.z) < 6 || !outsideStops(p, 4) || !room(p, 4.27)) continue
      if (side === 1 && i % 3) continue
      if (side === 0 && i % 4 === 0) spruce(g, rng, p, 6.45 + rng() * 2.57)
      else lime(g, rng, p, side !== 3 && i % 3 !== 1)
      if (i % 3 === 0) continue
      for (const sign of [-1, 1]) {
        const q = sectorPoint(side, along + 2.17 * sign, d - 0.87 * s)
        if (roadEdge(q.x, q.z) > 4.8 && room(q, 1.31)) clipped(g, rng, q, 0.76 + rng() * 0.49)
      }
    }
  }
}

function formal(g: Batch, room: Clearance, b: Garden) {
  const rng = random(b.seed + 123)
  const { side, u, d, radius } = b
  const w = b.w / 2 - radius,
    h = b.h / 2 - radius
  const rim: Vec[] = []
  for (const [x, z, start] of [
    [w, h, 0],
    [-w, h, 1],
    [-w, -h, 2],
    [w, -h, 3],
  ]) {
    for (let j = 0; j <= 5; j++) {
      if (j === 0 && ((start % 2 && w === 0) || (!(start % 2) && h === 0))) continue
      const angle = ((start + j / 5) * tau) / 4
      rim.push([x + Math.cos(angle) * radius, 0.066, z + Math.sin(angle) * radius])
    }
  }
  const p = sectorPoint(side, u, d)
  g.frame(p.x, p.z, (side * Math.PI) / 2)
  g.surface = surface.render
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i],
      b = rim[(i + 1) % rim.length]
    g.strut(a, b, 0.055, i % 3 ? 0xab9f87 : 0x9d8e78)
  }
  // Formal gardens never intrude on theatre crowds or the open aisle.
  if (side !== 1 && side !== 3) return
  const square = side === 1 ? (u > 193 ? 292 : u < -193 ? -296 : 0) : u < 0 ? -104 : 82
  const direction = Math.sign(u - square)
  const count = side === 1 ? 6 : 5
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count
    const a = u + (t - 0.5) * b.w * 0.87
    const dist = d + (i % 2 ? 0.28 : -0.3) * b.h
    const q = sectorPoint(side, a, dist)
    if (Math.abs(a - square) < 28 || !outsideStops(q, 2.31) || !room(q, 3.54)) continue
    if (i % 2) spruce(g, rng, q, 4.37 + rng() * 1.87)
    else lime(g, rng, q, direction > 0)
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 8; i++) {
      const t = (i + 0.5) / 8
      const a = u + (t - 0.5) * b.w * 0.74
      const q = sectorPoint(side, a, d + (j - 0.5) * (b.h - 5.14))
      if (Math.abs(a - square) > 27 && room(q, 1.56) && outsideStops(q, 1.24))
        clipped(g, rng, q, 1.06 + rng() * 0.51)
    }
}

export function avenues(d: District, room: Clearance, material: T.Material) {
  for (let side = 0; side < 4; side++)
    for (const u of [-300, -100, 100, 300]) {
      d.patch('Centura / aliniament ' + side + ' / ' + u, (g) => ring(g, room, side, u), material)
      d.patch(
        'Grădină publică / ' + side + ' / ' + u,
        (g) => {
          for (const b of gardens)
            if (b.side === side && Math.abs(b.u - u) < 100 && b.d >= 996 && b.d < 1083) formal(g, room, b)
        },
        material
      )
      for (const distance of [832, 984, 1192]) {
        d.patch(
          'Tei și plopi / ' + side + ' / ' + u + ' / ' + distance,
          (g) => row(g, room, side, u, distance),
          material
        )
      }
    }
}
