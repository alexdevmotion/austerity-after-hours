import { door, floor, hall } from '../../../legends/nadia/places.ts'
import { stuff, type Craft, type Vec } from './craft.ts'
import { eaves, glazing } from './light.ts'

const { x, z, w, d } = hall
export const west = x - w / 2 + 0.3,
  east = x + w / 2 - 0.3,
  south = z + d / 2 - 0.3,
  north = glazing.z
export const ridge = 10.9
const plaster = 0xd9d2bf,
  dado = 0x7d9a8c,
  trim = 0x4d655c,
  concrete = 0xa39c8e,
  oak = 0x9a6a3c,
  steel = 0x5f6a68
const dadoTop = 1.86

/** One wall in long strips. Corners and the ceiling line keep their shade. */
function wall(
  c: Craft,
  a: [number, number],
  b: [number, number],
  bottom: number,
  top: number,
  color: number,
  gap?: [number, number, number]
) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n = Math.max(2, Math.round(length / 3))
  const point = (t: number, y: number): Vec => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]
  const heights = [bottom, dadoTop, dadoTop + 0.06, (dadoTop + top) / 2, top].filter(
    (y) => y >= bottom && y <= top
  )
  const shade = (t: number, y: number) => {
    const edge = Math.min(t, 1 - t) * length
    return (
      (0.62 + 0.38 * Math.min(1, edge / 1.6)) *
      (0.72 + 0.28 * Math.min(1, (y - floor + 0.25) / 0.7)) *
      (0.7 + 0.3 * Math.min(1, (eaves + 0.4 - y) / 1.4))
    )
  }
  const stops = Array.from({ length: n + 1 }, (_, i) => i / n)
  if (gap) stops.push(gap[0], gap[1])
  stops.sort((p, q) => p - q)
  for (let i = 1; i < stops.length; i++) {
    const [l, r] = [stops[i - 1], stops[i]]
    if (r - l < 1e-5) continue
    const open = gap && l >= gap[0] - 1e-5 && r <= gap[1] + 1e-5
    for (let j = 1; j < heights.length; j++) {
      let lo = heights[j - 1]
      const hi = heights[j]
      if (open) {
        if (hi <= gap[2]) continue
        lo = Math.max(lo, gap[2])
      }
      const tone = hi <= dadoTop + 0.01 ? dado : hi <= dadoTop + 0.07 ? trim : color
      c.of(stuff.paint, hi <= dadoTop + 0.07 ? 0.42 : 0.06)
      c.quad(point(l, lo), point(r, lo), point(r, hi), point(l, hi), tone, [
        shade(l, lo),
        shade(r, lo),
        shade(r, hi),
        shade(l, hi),
      ])
    }
  }
}

/** Walls, frame, folded roof, steel windows and everything screwed to them. */
export function room(c: Craft) {
  c.at()
  // West wall with the way in, south wall below its high windows, east wall.
  const span = south - north
  const opening = (v: number) => (south - v) / span
  wall(c, [west, south], [west, north], floor, eaves, plaster, [
    opening(door.z + door.w / 2),
    opening(door.z - door.w / 2),
    door.h,
  ])
  wall(c, [east, south], [west, south], floor, 7.1, plaster)
  wall(c, [east, north], [east, south], floor, eaves, plaster)
  c.of(stuff.concrete, 0.05)
  // Both long walls are closed up to the ridge, behind the folds of the roof.
  c.quad([east, 9.2, south], [west, 9.2, south], [west, ridge, south], [east, ridge, south], concrete, 0.6)
  c.quad([west, eaves, north], [east, eaves, north], [east, ridge, north], [west, ridge, north], concrete, 0.55)
  // Skirting.
  c.of(stuff.wood, 0.35)
  c.box(x, floor + 0.07, south - 0.015, w - 0.6, 0.14, 0.03, oak, 'kb', 0.008)
  c.box(east - 0.015, floor + 0.07, z, 0.03, 0.14, d - 0.8, oak, 'rb', 0.008)
  for (const [a, b] of [
    [north, door.z - door.w / 2 - 0.12],
    [door.z + door.w / 2 + 0.12, south],
  ])
    c.box(west + 0.015, floor + 0.07, (a + b) / 2, 0.03, 0.14, b - a, oak, 'lb', 0.008)

  // Concrete frame: piers between the bays, a sill with its radiators, a ring beam.
  for (let i = 0; i <= glazing.bays; i++) {
    const px = glazing.x0 + i * glazing.bay
    // The end piers are cut off by the walls they stand against.
    const at = Math.min(east - glazing.pier + 0.55, Math.max(west + glazing.pier - 0.55, px))
    c.of(stuff.concrete, 0.06)
    c.box(
      at,
      (eaves + 0.8) / 2,
      north + 0.12,
      i % glazing.bays ? glazing.pier * 2 : 1.1,
      eaves + 0.8,
      0.72,
      concrete,
      'kb',
      0.035,
      0.94
    )
    c.box(at, eaves / 2, south - 0.14, 0.56, eaves, 0.28, concrete, 'kbt', 0.03, 0.82)
    // Haunches carry the fold of the roof down into the pier.
    if (i > 0 && i < glazing.bays)
      for (const [pz, s] of [
        [north + 0.4, 1],
        [south - 0.25, -1],
      ] as const) {
        const e = 0.3
        c.quad(
          [at - e, eaves - 1.3, pz],
          [at + e, eaves - 1.3, pz],
          [at + e, eaves + 0.2, pz + s * 1.7],
          [at - e, eaves + 0.2, pz + s * 1.7],
          concrete,
          0.7
        )
        if (s < 0)
          c.quad(
            [at + e, eaves - 1.3, pz],
            [at - e, eaves - 1.3, pz],
            [at - e, eaves + 0.2, pz - 1.7],
            [at + e, eaves + 0.2, pz - 1.7],
            concrete,
            0.7
          )
      }
  }
  c.of(stuff.concrete, 0.08)
  c.box(x, glazing.sill / 2, north - 0.02, w, glazing.sill, 0.36, concrete, 'kb', 0.02, 0.85)
  c.of(stuff.paint, 0.3)
  c.box(x, glazing.sill + 0.02, north + 0.13, w, 0.05, 0.44, 0xc9c2b0, 'k', 0.015)
  c.of(stuff.concrete, 0.05)
  c.box(x, (glazing.head + eaves + 0.9) / 2, north, w, eaves + 0.9 - glazing.head, 0.4, concrete, 'kt', 0.02, 0.8)
  c.box(x, eaves + 0.05, south - 0.12, w, 0.5, 0.36, concrete, 'kt', 0.02, 0.7)

  // Steel sashes. The upper lights of two bays stand open on their stays.
  c.of(stuff.paint, 0.4)
  const { bay, pier, panes, rows, sill, head } = glazing
  const glass = bay - pier * 2,
    tall = head - sill
  for (let i = 0; i < glazing.bays; i++) {
    const l = glazing.x0 + i * bay + pier
    for (let k = 0; k <= panes; k++) {
      const wide = k === 0 || k === panes ? 0.09 : 0.06
      c.box(l + (k * glass) / panes, sill + tall / 2, north - 0.04, wide, tall, 0.09, steel, 'tb')
    }
    for (let k = 0; k <= rows; k++)
      c.box(
        l + glass / 2,
        sill + (k * tall) / rows,
        north - 0.04,
        glass,
        k === 0 || k === 3 ? 0.1 : 0.055,
        0.075,
        steel,
        'lr'
      )
  }
  // South clerestory: a dim ribbon of wired glass.
  for (let i = 0; i < glazing.bays * 4; i++)
    c.box(west + (i * (w - 0.6)) / 32, 8.15, south - 0.03, 0.06, 2.1, 0.08, steel, 'tbk')
  for (const y of [7.12, 8.15, 9.18]) c.box(x, y, south - 0.03, w - 0.6, 0.07, 0.08, steel, 'lrk')
  c.of(stuff.glow, 0)
  c.quad(
    [east, 7.1, south + 0.02],
    [west, 7.1, south + 0.02],
    [west, 9.2, south + 0.02],
    [east, 9.2, south + 0.02],
    0xa9b4b8
  )

  roof(c)
  radiators(c)
  entrance(c)
}

/** Thin concrete folded like paper, one fold to a bay. */
function roof(c: Craft) {
  c.of(stuff.concrete, 0.04)
  const n = 6
  for (let i = 0; i < glazing.bays; i++) {
    const l = glazing.x0 + i * glazing.bay
    for (let k = 0; k < n; k++) {
      const z0 = north + ((south - north) * k) / n,
        z1 = north + ((south - north) * (k + 1)) / n
      const dim = (v: number) => 0.6 + 0.4 * Math.min(1, Math.min(v - north, south - v) / 5)
      const low = eaves,
        high = ridge
      // Valley, flank, ridge, flank, valley.
      const ridgeAt = l + 3
      for (const [a, ya, b, yb] of [
        [l, low, l + 0.35, low],
        [l + 0.35, low, ridgeAt - 0.35, high],
        [ridgeAt - 0.35, high, ridgeAt + 0.35, high],
        [ridgeAt + 0.35, high, l + 5.65, low],
        [l + 5.65, low, l + 6, low],
      ] as const) {
        const s = (y: number) => (y === high ? 0.74 : 1)
        c.quad([a, ya, z0], [b, yb, z0], [b, yb, z1], [a, ya, z1], concrete, [
          dim(z0) * s(ya),
          dim(z0) * s(yb),
          dim(z1) * s(yb),
          dim(z1) * s(ya),
        ])
      }
    }
  }
  // Every second pendant is dark, but all of them hang there.
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const px = x - 18 + i * 12,
        pz = z - 12 + j * 12
      pendant(c, px, pz, (i + j) % 2 === 1)
    }
}
export const pendantY = 8.2
function pendant(c: Craft, px: number, pz: number, live: boolean) {
  c.of(stuff.paint, 0.2)
  c.bar([px, pendantY + 0.4, pz], [px, ridge, pz], 0.012, 0x2b2b2b, 5)
  c.of(stuff.paint, 0.55)
  c.lathe(
    px,
    pz,
    [
      [pendantY, 0.31],
      [pendantY + 0.02, 0.32],
      [pendantY + 0.16, 0.24],
      [pendantY + 0.3, 0.09],
      [pendantY + 0.45, 0.06],
      [pendantY + 0.47, 0],
    ],
    0x3f5b52,
    16
  )
  c.of(stuff.paint, 0.3)
  c.lathe(
    px,
    pz,
    [
      [pendantY + 0.2, 0.05],
      [pendantY + 0.14, 0.22],
      [pendantY + 0.01, 0.305],
    ],
    0xe8e2d2,
    16
  )
  c.of(live ? stuff.glow : stuff.paint, live ? 0.2 : 0.6)
  c.ball(px, pendantY + 0.07, pz, 0.075, live ? 0xffd9a0 : 0x8d8b84, 10)
}

function radiators(c: Craft) {
  c.of(stuff.paint, 0.35)
  for (let i = 0; i < glazing.bays; i++) {
    const m = glazing.x0 + (i + 0.5) * glazing.bay
    for (let k = -13; k <= 13; k++) {
      const px = m + k * 0.082
      c.box(px, 0.5, north + 0.33, 0.055, 0.62, 0.15, 0xcfc7b2, 'b', 0.02, 0.86)
    }
    c.bar([m - 1.2, 0.24, north + 0.33], [m + 1.55, 0.24, north + 0.33], 0.028, 0xcfc7b2, 7)
    c.bar([m + 1.55, 0.24, north + 0.33], [m + 1.55, 0.02, north + 0.33], 0.022, 0xcfc7b2, 7)
    c.box(m + 1.32, 0.28, north + 0.33, 0.07, 0.09, 0.07, 0x9c3b2c, '', 0.015)
  }
}

function entrance(c: Craft) {
  const { z: dz, w: dw, h } = door
  c.of(stuff.wood, 0.4)
  for (const s of [-1, 1])
    c.box(west - 0.12, h / 2 + floor, dz + s * (dw / 2 + 0.05), 0.42, h, 0.12, oak, 'b', 0.012)
  c.box(west - 0.12, h + 0.07, dz, 0.42, 0.14, dw + 0.32, oak, '', 0.012)
  // Both leaves are hooked back against the wall for the delegation.
  for (const s of [-1, 1]) {
    c.at(west + 0.1, 0, dz + s * (dw / 2 + 0.03), s > 0 ? 0.14 : Math.PI - 0.14)
    c.of(stuff.wood, 0.45)
    const half = dw / 2 - 0.04
    for (const [py, ph] of [
      [0.2, 0.36],
      [1.02, 0.12],
      [h - 0.12, 0.16],
    ] as const)
      c.box(0, py + floor, half / 2, 0.05, ph, half, 0x86562d, '', 0.008)
    for (const pz of [0.06, half - 0.06]) c.box(0, h / 2, pz, 0.052, h - 0.06, 0.12, 0x86562d, '', 0.008)
    c.box(0, 0.62, half / 2, 0.03, 0.7, half - 0.2, 0x9a6a3c, '', 0.004)
    c.of(stuff.paint, 0.8)
    c.box(0, 1.76, half / 2, 0.012, 1.4, half - 0.2, 0x8f9a94, '', 0)
    c.of(stuff.chrome, 0.75)
    c.bar([0.06, 0.95, half - 0.1], [0.06, 1.35, half - 0.1], 0.014, 0xd6d2c6, 8)
  }
  c.at()
  // Coir mat, clock and the notice nobody reads.
  c.of(stuff.cloth, 0)
  c.box(west + 1, floor + 0.012, dz, 1.3, 0.024, 2.2, 0x5d4a34, 'b', 0.006)
  c.of(stuff.paint, 0.5)
  c.at(west + 0.03, 4.05, dz, Math.PI / 2)
  c.sheet(
    28,
    1,
    (u, v) => [Math.sin(-u * 6.2832) * (0.36 - 0.02 * v), Math.cos(-u * 6.2832) * (0.36 - 0.02 * v), 0.07 * v],
    0x39423f
  )
  c.sheet(28, 1, (u, v) => [Math.sin(u * 6.2832) * 0.35 * v, Math.cos(u * 6.2832) * 0.35 * v, 0.05], 0xf3eedf)
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * 6.2832
    c.box(
      Math.sin(t) * 0.29,
      Math.cos(t) * 0.29,
      0.055,
      i % 3 ? 0.012 : 0.03,
      i % 3 ? 0.012 : 0.03,
      0.01,
      0x22201c
    )
  }
  // Ten to five, whatever the hour.
  c.bar([0, 0, 0.064], [Math.sin(5.24) * 0.24, Math.cos(5.24) * 0.24, 0.064], 0.009, 0x22201c, 4)
  c.bar([0, 0, 0.07], [Math.sin(2.53) * 0.16, Math.cos(2.53) * 0.16, 0.07], 0.012, 0x22201c, 4)
  c.at()
}

/** The parquet, with the painted lines of a handball court nobody books. */
export function parquet(c: Craft, blocks: readonly { x: number; z: number; w: number; d: number }[]) {
  const columns = 48,
    rows = 36
  const shade = (px: number, pz: number) => {
    let s = Math.min(1, 0.45 + 0.55 * Math.min(1, Math.min(px - west, east - px, pz - north, south - pz) / 1.1))
    for (const b of blocks) {
      const dx = Math.max(0, Math.abs(px - b.x) - b.w / 2),
        dz = Math.max(0, Math.abs(pz - b.z) - b.d / 2)
      s *= 0.6 + 0.4 * Math.min(1, Math.hypot(dx, dz) / 0.85)
    }
    return s
  }
  c.sheet(
    columns * 2,
    rows * 2,
    (u, v) => [west + (east - west) * u, floor, south + (north - south) * v],
    0xffffff,
    (u, v) => shade(west + (east - west) * u, south + (north - south) * v)
  )
}
