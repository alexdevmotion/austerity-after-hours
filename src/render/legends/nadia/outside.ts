import * as T from 'three'
import { door, hall } from '../../../legends/nadia/places.ts'
import type { Plant } from '../../flora/index.ts'
import type { Craft, Vec } from './craft.ts'
import { eaves, glazing, surfaces, type Hall } from './light.ts'
import { figures, gymnast } from './prints.ts'

/** What the street side is made of. Its own shader reads the number. */
const skin = {
  plaster: 0,
  concrete: 1,
  wood: 2,
  steel: 3,
  print: 9,
  brick: 10,
  block: 11,
  glass: 12,
  letter: 13,
  roof: 14,
  earth: 15,
} as const
const { x, z, w, d } = hall
const north = z - d / 2,
  south = z + d / 2,
  west = x - w / 2,
  east = x + w / 2
/** The low wing with the changing rooms, along the south wall. */
export const annex = { x: 1099, z: south + 2.4, w: 24, d: 4.8, h: 3.1 } as const

const grey = 0xa8a196,
  pale = 0xc6bca6,
  dark = 0x55534e,
  brick = 0x9c5a42,
  green = 0x3f5b52,
  red = 0xb8362a
type Flat = readonly [number, number]

/** A flat face looking along local +z. */
const face = (
  c: Craft,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  at: number,
  color: number,
  shade: number | number[] = 1
) => c.quad([x0, y0, at], [x1, y0, at], [x1, y1, at], [x0, y1, at], color, shade)

const glyphs: Record<string, readonly (readonly Flat[])[]> = {
  S: [
    [
      [0.62, 0.84],
      [0.48, 0.96],
      [0.18, 0.96],
      [0.04, 0.84],
      [0.04, 0.64],
      [0.16, 0.53],
      [0.5, 0.47],
      [0.62, 0.36],
      [0.62, 0.16],
      [0.48, 0.04],
      [0.16, 0.04],
      [0.02, 0.16],
    ],
  ],
  A: [
    [
      [0, 0],
      [0.3, 0.96],
      [0.4, 0.96],
      [0.7, 0],
    ],
    [
      [0.12, 0.3],
      [0.58, 0.3],
    ],
  ],
  Ă: [
    [
      [0, 0],
      [0.3, 0.96],
      [0.4, 0.96],
      [0.7, 0],
    ],
    [
      [0.12, 0.3],
      [0.58, 0.3],
    ],
    [
      [0.18, 1.3],
      [0.27, 1.19],
      [0.43, 1.19],
      [0.52, 1.3],
    ],
  ],
  L: [
    [
      [0.08, 1],
      [0.08, 0.06],
      [0.56, 0.06],
    ],
  ],
  D: [
    [
      [0.08, 0.06],
      [0.08, 0.94],
      [0.36, 0.94],
      [0.6, 0.76],
      [0.6, 0.24],
      [0.36, 0.06],
      [0.08, 0.06],
    ],
  ],
  E: [
    [
      [0.56, 0.94],
      [0.08, 0.94],
      [0.08, 0.06],
      [0.56, 0.06],
    ],
    [
      [0.08, 0.5],
      [0.48, 0.5],
    ],
  ],
  G: [
    [
      [0.62, 0.8],
      [0.48, 0.96],
      [0.18, 0.96],
      [0.04, 0.82],
      [0.04, 0.18],
      [0.18, 0.04],
      [0.48, 0.04],
      [0.62, 0.18],
      [0.62, 0.46],
      [0.38, 0.46],
    ],
  ],
  I: [
    [
      [0.08, 0],
      [0.08, 1],
    ],
  ],
  M: [
    [
      [0.08, 0],
      [0.08, 0.98],
      [0.42, 0.36],
      [0.76, 0.98],
      [0.76, 0],
    ],
  ],
  N: [
    [
      [0.08, 0],
      [0.08, 0.98],
      [0.6, 0.02],
      [0.6, 1],
    ],
  ],
  T: [
    [
      [0, 0.94],
      [0.64, 0.94],
    ],
    [
      [0.32, 0.94],
      [0.32, 0],
    ],
  ],
  C: [
    [
      [0.62, 0.8],
      [0.48, 0.96],
      [0.18, 0.96],
      [0.04, 0.82],
      [0.04, 0.18],
      [0.18, 0.04],
      [0.48, 0.04],
      [0.62, 0.2],
    ],
  ],
}
const widths: Record<string, number> = { I: 0.16, L: 0.58, E: 0.58, M: 0.84, ' ': 0.36 }
const wide = (s: string) => widths[s] ?? 0.68

/** Sheet-steel letters on the canopy, welded in the workshop next door. */
function lettering(c: Craft, text: string, size: number, middle: number, y: number, front: number) {
  const gap = 0.19
  const width = size * ([...text].reduce((sum, s) => sum + wide(s) + gap, 0) - gap)
  let at = middle - width / 2
  const t = 0.075 * size,
    back = front - 0.13
  c.of(skin.letter, 0.3)
  for (const s of text) {
    for (const line of glyphs[s] ?? [])
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]].map(([u, v]) => [at + u * size, y + v * size])
        const n = Math.hypot(b[0] - a[0], b[1] - a[1])
        const ux = ((b[0] - a[0]) / n) * t,
          uy = ((b[1] - a[1]) / n) * t
        // Mitred only as well as the workshop does: every stroke runs on by its own half width.
        const p = [
          [a[0] - ux + uy, a[1] - uy - ux],
          [b[0] + ux + uy, b[1] + uy - ux],
          [b[0] + ux - uy, b[1] + uy + ux],
          [a[0] - ux - uy, a[1] - uy + ux],
        ]
        c.quad(
          [p[0][0], p[0][1], front],
          [p[1][0], p[1][1], front],
          [p[2][0], p[2][1], front],
          [p[3][0], p[3][1], front],
          red
        )
        for (let k = 0; k < 4; k++) {
          const [q, r] = [p[k], p[(k + 1) % 4]]
          c.quad([q[0], q[1], back], [r[0], r[1], back], [r[0], r[1], front], [q[0], q[1], front], 0x7d2a20, 0.8)
        }
      }
    at += (wide(s) + gap) * size
  }
  c.of(skin.steel, 0.3)
  c.box(middle, y - 0.05, back, width, 0.05, 0.05, dark)
}

/** Fins, spandrels and steel sashes in front of the glass. */
function glazed(c: Craft) {
  c.at(x, 0, north, Math.PI)
  const { bay, bays, pier, sill, head, panes, rows } = glazing
  const glass = bay - pier * 2
  for (let i = 0; i <= bays; i++) {
    const at = -w / 2 + i * bay
    c.of(skin.concrete)
    c.box(at, eaves / 2 + 0.1, 0.16, 0.42, eaves + 0.2, 1.0, grey, 'bk', 0.03)
    for (const s of [-1, 1]) {
      const [l, r] = [at + s * 0.2, at + s * pier]
      if (Math.abs(r) > w / 2) continue
      face(c, Math.min(l, r), Math.max(l, r), 0, eaves, -0.12, pale, [0.75, 0.75, 1, 1])
      // The reveal, back to the glass.
      const a: Vec = [r, sill, -0.12],
        b: Vec = [r, sill, -0.42]
      const up = (p: Vec): Vec => [p[0], head, p[2]]
      s > 0 ? c.quad(a, b, up(b), up(a), pale, 0.6) : c.quad(b, a, up(a), up(b), pale, 0.6)
    }
  }
  for (let i = 0; i < bays; i++) {
    const m = -w / 2 + (i + 0.5) * bay
    c.of(skin.concrete)
    c.box(m, sill / 2, -0.2, glass, sill, 0.36, dark, 'bklr', 0.02)
    c.box(m, sill + 0.04, -0.12, glass, 0.07, 0.5, pale, 'k', 0.015)
    face(c, m - glass / 2, m + glass / 2, head, eaves, -0.12, pale, [0.7, 0.7, 1, 1])
    c.of(skin.steel, 0.3)
    for (let k = 0; k <= panes; k++)
      c.box(
        m - glass / 2 + (k * glass) / panes,
        (sill + head) / 2,
        -0.36,
        k % panes ? 0.05 : 0.08,
        head - sill,
        0.05,
        green,
        'tbk'
      )
    for (let k = 0; k <= rows; k++)
      c.box(m, sill + (k * (head - sill)) / rows, -0.36, glass, k % 3 ? 0.05 : 0.09, 0.055, green, 'lrk')
  }
}

/** The roof from above: eight folds of thin concrete, past the walls on either side. */
function folds(c: Craft) {
  c.at()
  const { x0, bay, bays } = glazing
  const thick = 0.2,
    out = 1.05
  const n = north - out,
    s = south + out
  for (let i = 0; i < bays; i++) {
    const l = x0 + i * bay
    const low = eaves + thick,
      high = 10.9 + thick
    const line: Flat[] = [
      [l, low],
      [l + 0.35, low],
      [l + 2.65, high],
      [l + 3.35, high],
      [l + 5.65, low],
      [l + 6, low],
    ]
    for (let k = 1; k < line.length; k++) {
      const [[a, ya], [b, yb]] = [line[k - 1], line[k]]
      c.of(skin.roof, 0.3)
      c.quad([a, ya, s], [b, yb, s], [b, yb, n], [a, ya, n], 0x5d5f5d, [
        ya === low ? 0.7 : 1,
        yb === low ? 0.7 : 1,
        yb === low ? 0.7 : 1,
        ya === low ? 0.7 : 1,
      ])
      c.of(skin.concrete)
      c.quad([a, ya - thick - 0.06, s], [b, yb - thick - 0.06, s], [b, yb, s], [a, ya, s], pale)
      c.quad([b, yb - thick - 0.06, n], [a, ya - thick - 0.06, n], [a, ya, n], [b, yb, n], pale)
      // Soffits, and the wall that fills each fold.
      for (const [p, q, wall] of [
        [south, s, south],
        [n, north, north],
      ]) {
        c.quad([b, yb - thick, p], [a, ya - thick, p], [a, ya - thick, q], [b, yb - thick, q], grey, 0.5)
        if (wall === south)
          c.quad([a, eaves, wall], [b, eaves, wall], [b, yb - thick, wall], [a, ya - thick, wall], grey, 0.55)
        else c.quad([b, eaves, wall], [a, eaves, wall], [a, ya - thick, wall], [b, yb - thick, wall], grey, 0.55)
      }
    }
  }
  // The two gable ends finish in a straight coping.
  for (const [at, yaw] of [
    [west, -Math.PI / 2],
    [east, Math.PI / 2],
  ]) {
    c.at(at, 0, z, yaw)
    c.of(skin.concrete)
    c.box(0, eaves + 0.5, 0.1, d + 2 * out, 1.3, 0.5, pale, 'b', 0.04)
    c.quad(
      [-d / 2 - out, eaves - 0.15, -0.15],
      [d / 2 + out, eaves - 0.15, -0.15],
      [d / 2 + out, eaves - 0.15, 0.35],
      [-d / 2 - out, eaves - 0.15, 0.35],
      grey,
      0.5
    )
  }
}

const mosaicFace = { from: -17.7, to: -6.8, low: 1.5, high: 9.1 } as const
/** Two kerbed beds along the walk to the door, in metres from the door's axis and from the wall. */
const beds = { off: 8.8, w: 3, near: 10, far: 29 } as const
const walk = [
  ['birch', -1, 26.6, 9.4],
  ['spruce', -1, 20.8, 7.6],
  ['birch', -1, 14.2, 8.7],
  ['birch', 1, 27.2, 8.2],
  ['maple', 1, 20.2, 7.9],
  ['spruce', 1, 13.4, 5.8],
] as const
/** Planted by schoolchildren, one row per class. */
export const trees: Plant[] = walk.map(([species, side, out, height], i) => ({
  species,
  x: west - out,
  y: 0.1,
  z: door.z + side * beds.off + 0.5 * Math.sin(i * 2.7),
  height,
  yaw: i * 1.9,
  turn: 0.55 + 0.4 * Math.abs(Math.sin(i * 1.7)),
}))
export const benches = [-1, 1].map((side) => ({ x: west - 18, z: door.z + side * 5.9, w: 2.1, d: 0.5 }))
/** The way in: the mosaic on the left, glass bricks over the canopy, a noticeboard on the right. */
function front(c: Craft) {
  // Local x runs south from the middle of the wall.
  c.at(west, 0, z, -Math.PI / 2)
  const h = d / 2
  const { from, to, low, high } = mosaicFace
  const mid = door.z - z
  const [l, r] = [mid - 6, mid + 6]
  const [m0, m1] = [from, to]
  c.of(skin.plaster)
  face(c, -h, m0, 0, eaves, 0, pale)
  face(c, m0, m1, 0, low, 0, pale, [0.72, 0.72, 1, 1])
  face(c, m0, m1, high, eaves, 0, pale)
  face(c, m1, l, 0, eaves, 0, pale)
  // Entrance bay: wall either side of the opening, brick above.
  const half = door.w / 2 + 0.1
  for (const [a, b] of [
    [l, mid - half],
    [mid + half, r],
  ])
    face(c, a, b, 0, 3.3, 0, 0x8a4a38, [0.7, 0.7, 0.6, 0.6])
  face(c, mid - half, mid + half, door.h + 0.14, 3.3, 0, 0x8a4a38, 0.6)
  c.of(skin.block, 0.7)
  face(c, l + 0.3, r - 0.3, 3.9, 8.7, -0.06, 0xb9cfc4)
  c.of(skin.concrete)
  face(c, l, r, 3.3, 3.9, 0, grey, 0.7)
  face(c, l, r, 8.7, eaves, 0, grey, [0.8, 0.8, 1, 1])
  for (let i = 0; i <= 10; i++)
    c.box(l + 0.15 + (i * (r - l - 0.3)) / 10, 6.3, 0.1, 0.16, 4.8, 0.34, pale, 'tbk', 0.015)
  c.of(skin.brick)
  face(c, r, h, 0, eaves, 0, brick)
  c.of(skin.concrete)
  for (const at of [-h + 0.15, m1 + 0.12, l, r, h - 0.15])
    c.box(at, eaves / 2, 0.09, 0.3, eaves, 0.3, grey, 'tbk', 0.03)
  for (const y of [low - 0.1, high + 0.1]) c.box((m0 + m1) / 2, y, 0.08, m1 - m0, 0.2, 0.24, grey, 'lrk', 0.02)
  c.of(skin.concrete)
  for (const [a, b] of [
    [-h, mid - half],
    [mid + half, h],
  ])
    c.box((a + b) / 2, 0.22, 0.04, b - a, 0.44, 0.12, dark, 'bk', 0.02)
  // Tall slots light the stairs to the stand that was never built.
  c.of(skin.glass, 0.9)
  for (let i = 0; i < 4; i++) face(c, r + 1.2 + i * 1.35, r + 1.75 + i * 1.35, 5, 8.6, 0.012, 0x33454c)
  c.of(skin.steel, 0.3)
  for (let i = 0; i < 4; i++)
    for (const y of [5, 6.2, 7.4, 8.6]) c.box(r + 1.475 + i * 1.35, y, 0.03, 0.62, 0.05, 0.05, green, 'k')

  // The canopy, thin as a mat, on two splayed legs.
  c.of(skin.concrete)
  c.box(mid, 3.38, 1.9, 14.6, 0.2, 4.1, pale, '', 0.03)
  c.box(mid, 3.24, 1.9, 14.2, 0.1, 3.7, 0x8c867b, 't', 0, 0.6)
  for (const s of [-1, 1])
    for (const lean of [-1, 1]) {
      const at = mid + s * 5.4
      c.tube(
        [
          [at, 0, 2.7],
          [at + lean * 0.75, 3.24, 2.7],
        ],
        (t) => 0.1 + 0.06 * t,
        grey,
        7
      )
    }
  c.of(skin.letter, 1)
  for (const s of [-1, 1]) c.ball(mid + s * 2.4, 3.06, 1.7, 0.15, 0xffe2ae, 10)
  lettering(c, 'SALA DE GIMNASTICĂ', 0.86, mid, 3.56, 3.7)

  // Noticeboard, boot scraper, a rack for nine bicycles and the only bicycle.
  const board = r + 3.4
  c.of(skin.wood)
  c.box(board, 1.72, 0.09, 1.98, 1.36, 0.14, 0x5d3a22, 'k', 0.015)
  c.of(skin.steel)
  c.box(mid, 0.02, 0.9, 2.2, 0.03, 0.7, 0x3a3d3c, 'b')
  c.of(skin.steel, 0.4)
  const rack = r + 3.4
  for (let i = 0; i <= 9; i++) {
    const at = rack - 1.8 + i * 0.4
    c.tube(
      [
        [at, 0, 1.3],
        [at, 0.42, 1.36],
        [at, 0.5, 1.6],
        [at, 0.42, 1.84],
        [at, 0, 1.9],
      ],
      0.014,
      0x59635f,
      5
    )
  }
  for (const v of [1.3, 1.9]) c.bar([rack - 1.95, 0.03, v], [rack + 1.95, 0.03, v], 0.018, 0x59635f, 5)
  bicycle(c, rack - 0.62)
  for (const s of [-1, 1]) {
    const at = mid + s * 7.9
    c.of(skin.concrete)
    c.box(at, 0.28, 2.1, 0.9, 0.56, 0.9, grey, 'b', 0.03)
    c.box(at, 0.565, 2.1, 0.76, 0.012, 0.76, 0x3b3027, 'b')
    c.of(skin.wood)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      c.bar(
        [at + 0.2 * Math.cos(a), 0.56, 2.1 + 0.2 * Math.sin(a)],
        [at + 0.36 * Math.cos(a), 0.95 + 0.12 * Math.sin(i * 5), 2.1 + 0.36 * Math.sin(a)],
        0.008,
        0x4b3a28,
        4
      )
    }
  }
}
/** Kerbs, benches and three flagpoles that are only dressed for visits. */
function yard(c: Craft) {
  c.at(west, 0, door.z, -Math.PI / 2)
  const mid = (beds.near + beds.far) / 2,
    long = beds.far - beds.near
  for (const s of [-1, 1]) {
    const at = s * beds.off
    c.of(skin.concrete)
    for (const e of [-1, 1]) {
      c.box(at + (e * beds.w) / 2, 0.08, mid, 0.14, 0.16, long + 0.14, grey, 'b', 0.02)
      c.box(at, 0.08, mid + (e * long) / 2, beds.w - 0.14, 0.16, 0.14, grey, 'blr', 0.02)
    }
    c.of(skin.earth)
    c.quad(
      [at - beds.w / 2, 0.1, beds.far],
      [at + beds.w / 2, 0.1, beds.far],
      [at + beds.w / 2, 0.1, beds.near],
      [at - beds.w / 2, 0.1, beds.near],
      0x565a38,
      0.95
    )
  }
  for (const s of [-1, 1]) {
    const at = s * 5.9
    c.of(skin.concrete)
    for (const e of [-0.72, 0.72]) c.box(at, 0.2, 18 + e, 0.4, 0.4, 0.14, grey, 'b', 0.02)
    c.of(skin.wood)
    for (let i = 0; i < 4; i++) c.box(at - 0.18 + i * 0.12, 0.43, 18, 0.095, 0.045, 2.1, 0x59704f, '', 0.008)
  }
  for (let i = 0; i < 3; i++) {
    const [at, v] = [-15.2 + i * 2.1, 5.2]
    c.of(skin.concrete)
    c.box(at, 0.12, v, 0.5, 0.24, 0.5, grey, 'b', 0.03)
    c.of(skin.steel, 0.5)
    c.tube(
      [
        [at, 0.2, v],
        [at, 4, v],
        [at, 9.2, v],
      ],
      (t) => 0.055 - 0.025 * t,
      0xc4c9c6,
      7
    )
    c.ball(at, 9.25, v, 0.07, 0xc9a24e, 8)
    c.bar([at + 0.07, 1.2, v], [at + 0.045, 9.1, v], 0.004, 0xd8d2c0, 3)
  }
}
function bicycle(c: Craft, at: number) {
  const ring = (v: number) => {
    c.of(skin.steel, 0.2)
    c.tube(
      Array.from({ length: 21 }, (_, i): Vec => [
        at,
        0.35 + 0.33 * Math.sin((i / 20) * 6.2832),
        v + 0.33 * Math.cos((i / 20) * 6.2832),
      ]),
      0.018,
      0x202322,
      5
    )
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI
      c.bar(
        [at, 0.35 + 0.32 * Math.sin(a), v + 0.32 * Math.cos(a)],
        [at, 0.35 - 0.32 * Math.sin(a), v - 0.32 * Math.cos(a)],
        0.0025,
        0x9ba3a3,
        3
      )
    }
  }
  const [b, f] = [2.62, 1.56]
  ring(b)
  ring(f)
  c.of(skin.steel, 0.5)
  const pipe = (p: Flat, q: Flat, r = 0.016, color = 0x2c5aa0) =>
    c.bar([at, p[1], p[0]], [at, q[1], q[0]], r, color, 6)
  const seat: Flat = [2.3, 0.86],
    crank: Flat = [2.18, 0.3],
    head: Flat = [1.72, 0.8]
  pipe(seat, crank)
  pipe(crank, head)
  pipe(head, seat)
  pipe([b, 0.35], crank, 0.011)
  pipe([b, 0.35], seat, 0.011)
  pipe(head, [f, 0.35], 0.013)
  pipe(head, [1.75, 1.0], 0.012, 0xc9cdcc)
  c.bar([at - 0.25, 1.0, 1.82], [at + 0.25, 1.0, 1.82], 0.011, 0xc9cdcc, 6)
  c.box(at, 0.9, 2.34, 0.14, 0.05, 0.25, 0x2a1c14, '', 0.02)
}

/** Brick between posts, high wired glass, the changing rooms and their stove pipe. */
function back(c: Craft) {
  const { bays, bay } = glazing
  c.at(x, 0, south, 0)
  c.of(skin.brick)
  face(c, -w / 2, w / 2, 0, 7.1, 0, brick)
  c.of(skin.concrete)
  face(c, -w / 2, w / 2, 9.2, eaves, 0, grey, 0.7)
  c.of(skin.glass, 0.8)
  face(c, -w / 2, w / 2, 7.1, 9.2, -0.1, 0x3d4f55)
  c.of(skin.concrete)
  for (let i = 0; i <= bays; i++)
    c.box(
      -w / 2 + i * bay + (i ? (i === bays ? -0.2 : 0) : 0.2),
      eaves / 2,
      0.1,
      0.4,
      eaves,
      0.36,
      grey,
      'tbk',
      0.03
    )
  c.box(0, 7.05, 0.06, w, 0.16, 0.3, pale, 'k', 0.02)
  c.of(skin.steel)
  for (let i = 0; i < 32; i++) if (i % 4) c.box(-w / 2 + i * 1.5, 8.15, -0.06, 0.05, 2.1, 0.06, green, 'tbk')
  c.box(0, 8.15, -0.06, w, 0.05, 0.06, green, 'lrk')

  c.at(x + w / 2, 0, z, Math.PI / 2)
  c.of(skin.brick)
  face(c, -d / 2, d / 2, 0, eaves, 0, brick)
  c.of(skin.concrete)
  for (let i = 0; i <= 6; i++)
    c.box(-d / 2 + 0.2 + (i * (d - 0.4)) / 6, eaves / 2, 0.1, 0.4, eaves, 0.36, grey, 'tbk', 0.03)
  c.of(skin.steel)
  for (const s of [-0.22, 0.22]) c.bar([13 + s, 2.4, 0.2], [13 + s, 11.5, 0.2], 0.018, green, 5)
  for (let i = 0; i < 28; i++) c.bar([12.78, 2.5 + i * 0.31, 0.2], [13.22, 2.5 + i * 0.31, 0.2], 0.012, green, 4)

  const a = annex
  c.at(a.x, 0, a.z, 0)
  c.of(skin.plaster)
  face(c, -a.w / 2, a.w / 2, 0, a.h, a.d / 2, pale, [0.75, 0.75, 1, 1])
  for (const s of [-1, 1]) {
    c.at(a.x + (s * a.w) / 2, 0, a.z, (s * Math.PI) / 2)
    face(c, -a.d / 2, a.d / 2, 0, a.h, 0, pale, [0.7, 0.7, 0.95, 0.95])
  }
  c.at(a.x, 0, a.z, 0)
  c.of(skin.concrete)
  c.box(0, a.h + 0.1, 0.15, a.w + 0.6, 0.2, a.d + 0.3, grey, '', 0.02)
  c.box(0, 0.18, a.d / 2 + 0.03, a.w, 0.36, 0.08, dark, 'bk', 0.01)
  for (let i = 0; i < 9; i++) {
    const at = -a.w / 2 + 1.5 + i * 2.6
    if (i === 4) {
      c.of(skin.steel, 0.2)
      c.box(at, 1.06, a.d / 2 + 0.02, 0.96, 2.1, 0.08, 0x4b6a60, 'bk', 0.01)
      continue
    }
    c.of(skin.glass, 0.8)
    face(c, at - 0.5, at + 0.5, 1.75, 2.45, a.d / 2 + 0.01, 0x3d4f55)
    c.of(skin.wood)
    for (const s of [-0.5, 0, 0.5]) c.box(at + s, 2.1, a.d / 2 + 0.03, 0.06, 0.78, 0.06, 0xd9d2bf, 'k')
    for (const y of [1.75, 2.45]) c.box(at, y, a.d / 2 + 0.03, 1, 0.06, 0.06, 0xd9d2bf, 'lrk')
  }
  c.of(skin.steel, 0.3)
  c.lathe(
    9.6,
    0.4,
    [
      [a.h, 0.3],
      [a.h + 0.1, 0.26],
      [6, 0.24],
      [6.04, 0.27],
      [6.12, 0.27],
      [6.16, 0.24],
      [12, 0.22],
      [12.04, 0.29],
      [12.2, 0.29],
      [12.22, 0],
    ],
    0x5f5a54,
    12
  )
  for (const s of [-1, 1]) c.bar([9.6, 10.6, 0.4], [9.6 + s * 2.2, a.h + 0.2, 0.8], 0.008, dark, 3)
  for (const at of [-11.2, 11.2]) c.bar([at, 0.2, a.d / 2 + 0.1], [at, a.h, a.d / 2 + 0.1], 0.05, 0x7d8583, 6)
}

/** Painted things: the mosaic, the noticeboard and what is left of a slogan. */
function painted(c: Craft) {
  c.at(west, 0, z, -Math.PI / 2)
  c.of(skin.print, 0.3)
  const { from, to, low, high } = mosaicFace
  const put = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    at: number,
    uv: readonly [number, number, number, number]
  ) => c.quad([x0, y0, at], [x1, y0, at], [x1, y1, at], [x0, y1, at], 0xffffff, 1, [...uv])
  put(from, to, low, high, 0.015, [0.096, 0.37, 1, 1])
  put(door.z - z + 6 + 3.4 - 0.9, door.z - z + 6 + 3.4 + 0.9, 1.11, 2.33, 0.165, [0, 0, 0.45, 0.24])
  c.at(x, 0, south, 0)
  c.of(skin.print, 0)
  put(-10.6, 10.8, 4.3, 5.5, 0.02, [0, 0.27, 1, 0.36])
}

export function outside(c: Craft) {
  glazed(c)
  folds(c)
  front(c)
  yard(c)
  back(c)
  painted(c)
  c.at()
}

/** Every tessera cut from one drawing, with the setter's hand in it. */
export function mosaicSheet() {
  const size = 1536
  const page = document.createElement('canvas')
  page.width = page.height = size
  const c = page.getContext('2d', { willReadFrequently: true })!
  const W = size,
    H = Math.round(size * 0.63)
  const ink = {
    cream: '#eadcb8',
    ochre: '#cf9432',
    gold: '#e3b85a',
    rust: '#a8402a',
    petrol: '#1d4c5e',
    teal: '#5f9c96',
    night: '#1c2a33',
    rose: '#cf7a55',
  }
  c.fillStyle = ink.petrol
  c.fillRect(0, 0, W, H)
  // A sun over the hall, in rings, and the light falling out of it.
  const [sx, sy] = [W * 0.71, H * 0.36]
  c.fillStyle = ink.teal
  for (let i = 0; i < 11; i++) {
    const a = 0.32 + i * 0.571
    c.beginPath()
    c.moveTo(sx, sy)
    c.lineTo(sx + 1900 * Math.cos(a), sy + 1900 * Math.sin(a))
    c.lineTo(sx + 1900 * Math.cos(a + 0.24), sy + 1900 * Math.sin(a + 0.24))
    c.fill()
  }
  const rings = [ink.night, ink.rust, ink.ochre, ink.gold, ink.cream]
  rings.forEach((s, i) => {
    c.fillStyle = s
    c.beginPath()
    c.arc(sx, sy, H * (0.42 - i * 0.07), 0, 7)
    c.fill()
  })
  // Roofs, a chimney, the river and the beam across all of it.
  c.fillStyle = ink.night
  for (let i = 0; i < 16; i++) {
    const h = H * (0.09 + 0.11 * Math.abs(Math.sin(i * 2.3)))
    c.fillRect((i * W) / 16, H * 0.86 - h, W / 16 - 8, h)
  }
  c.strokeStyle = ink.cream
  c.lineWidth = 16
  c.beginPath()
  for (let i = 0; i <= 60; i++) c.lineTo((i / 60) * W, H * 0.945 + 16 * Math.sin(i * 0.62))
  c.stroke()
  c.fillStyle = ink.rust
  c.fillRect(W * 0.08, H * 0.8, W * 0.84, H * 0.05)
  c.fillStyle = ink.gold
  c.fillRect(W * 0.08, H * 0.8, W * 0.84, H * 0.014)
  // The ribbon, then the gymnast.
  c.lineCap = 'round'
  for (const [s, t] of [
    [ink.rust, 44],
    [ink.rose, 24],
  ] as const) {
    c.strokeStyle = s
    c.lineWidth = t
    c.beginPath()
    for (let i = 0; i <= 90; i++) {
      const t = i / 90
      c.lineTo(
        W * (0.4 - 0.34 * t) + 80 * Math.sin(t * 11),
        H * (0.2 + 0.34 * t) + 95 * Math.sin(t * 15 + 0.6) * (1 - t * 0.4)
      )
    }
    c.stroke()
  }
  const [gx, gy, gs] = [W * 0.47, H * 0.8, H * 0.128]
  for (let i = 0; i < 12; i++)
    gymnast(c, gx + 13 * Math.cos(i * 0.5236), gy - 4 + 13 * Math.sin(i * 0.5236), gs, figures.scale, ink.night)
  gymnast(c, gx, gy - 4, gs, figures.scale, ink.cream)
  const torso = figures.scale[1]
  c.strokeStyle = ink.rust
  c.lineWidth = gs * 0.92
  c.lineJoin = 'round'
  c.beginPath()
  for (const [px, py] of torso.slice(0, 3)) c.lineTo(gx + px * gs * 0.96 + 4, gy - 4 + py * gs)
  c.stroke()
  c.fillStyle = ink.night
  c.beginPath()
  c.arc(gx + 2.2 * gs, gy - 5.06 * gs, gs * 0.34, 0, 7)
  c.fill()

  const drawn = c.getImageData(0, 0, W, H).data
  c.fillStyle = '#6d675a'
  c.fillRect(0, 0, W, H)
  const step = 11
  let s = 1968
  const rand = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let j = 0; j * step < H; j++)
    for (let i = 0; i * step < W; i++) {
      const px = (i + 0.5) * step,
        py = (j + 0.5) * step
      const k = (Math.min(H - 1, Math.round(py)) * W + Math.min(W - 1, Math.round(px))) * 4
      // A few have fallen out. The rest never matched.
      if (rand() < 0.006) continue
      const tone = 0.8 + 0.36 * rand()
      const warm = 0.96 + 0.08 * rand()
      c.fillStyle = `rgb(${Math.min(255, drawn[k] * tone * warm) | 0},${Math.min(255, drawn[k + 1] * tone) | 0},${Math.min(255, (drawn[k + 2] * tone) / warm) | 0})`
      c.setTransform(1, 0.1 * (rand() - 0.5), 0.1 * (rand() - 0.5), 1, px, py)
      c.fillRect(-step * 0.43, -step * 0.43, step * 0.86, step * 0.86)
    }
  c.setTransform(1, 0, 0, 1, 0, 0)

  const sans = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif'
  c.clearRect(0, H, W, size - H)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#ece2c9'
  c.font = `800 ${size * 0.074}px ${sans}`
  c.fillText('MINTE SĂNĂTOASĂ ÎN SALĂ ÎNCĂLZITĂ', W / 2, size * 0.686, W * 0.97)
  const [pw, ph, py] = [size * 0.45, size * 0.24, size * 0.76]
  c.fillStyle = '#e9e0c8'
  c.fillRect(0, py, pw, ph)
  c.fillStyle = ink.rust
  c.fillRect(14, py + 14, pw - 28, ph * 0.24)
  c.fillStyle = '#f3ead2'
  c.font = `800 ${ph * 0.17}px ${sans}`
  c.fillText('CONCURS JUDEȚEAN', pw / 2, py + 16 + ph * 0.125, pw * 0.88)
  c.fillStyle = '#23303a'
  c.font = `800 ${ph * 0.2}px ${sans}`
  c.fillText('BÂRNĂ · SOL · PARALELE', pw / 2, py + ph * 0.42, pw * 0.9)
  c.font = `600 ${ph * 0.105}px ${sans}`
  c.fillText('Duminică 24 decembrie, ora 17', pw / 2, py + ph * 0.6, pw * 0.9)
  c.fillText('Antrenoare: Nadia Comăneci', pw / 2, py + ph * 0.72, pw * 0.9)
  c.font = `italic 500 ${ph * 0.085}px ${sans}`
  c.fillText('Intrarea liberă. Ieșirea, pe rând.', pw / 2, py + ph * 0.86, pw * 0.9)
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  map.name = 'Sala de gimnastică · mozaic'
  return map
}

/** Street light and shadow on the shell, weathered in the shader. */
export function streetMaterial(u: Hall, print: T.Texture) {
  const m = new T.MeshLambertMaterial()
  m.name = 'Sala de gimnastică · fațadă'
  m.customProgramCacheKey = () => 'hall street'
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uDay: u.uDay, uPrint: { value: print } })
    shader.vertexShader =
      'attribute vec4 tint; attribute vec4 stuff; varying vec4 vTint; varying vec4 vStuff; varying vec3 vPlace; varying vec3 vFace;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTint=vec4(pow(tint.rgb,vec3(2.2)),tint.a); vStuff=stuff; vPlace=(modelMatrix*vec4(position,1.)).xyz; vFace=normal;`
      )
    shader.fragmentShader =
      surfaces +
      'uniform float uDay; uniform sampler2D uPrint; varying vec4 vTint; varying vec4 vStuff; varying vec3 vPlace; varying vec3 vFace;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
          float kind=floor(vStuff.x+.5);
          vec3 base=vTint.rgb, glow=vec3(0.);
          vec2 q=abs(vFace.y)>.6?vPlace.xz:abs(vFace.x)>.6?vPlace.zy:vPlace.xy;
          float far=length(cameraPosition-vPlace), near=1.-smoothstep(10.,45.,far);
          float weather=cloudy(q*vec2(.35,.22));
          // Rain writes the same thing on every wall: long marks from the top, mud at the bottom.
          float streak=wool(vec2(q.x*2.6,q.y*.16))*.6+wool(vec2(q.x*9.,q.y*.3))*.4;
          float wet=abs(vFace.y)<.5?smoothstep(.35,.95,streak)*smoothstep(2.,9.7,q.y)*.42+.4*smoothstep(1.3,.0,q.y+.7*wool(vec2(q.x*1.7,3.))):0.;
          if(kind==0.)base*=(.8+.34*weather)*(.95+.1*wool(q*31.)*near);
          else if(kind==1.){
            base*=.72+.42*weather+.12*(wool(q*17.)-.5)*near;
            base*=1.-.16*near*(1.-smoothstep(0.,.05,abs(fract(q.y*2.2)-.5)));
          }else if(kind==2.)base*=.75+.4*wool(vec2(q.x*2.,q.y*30.));
          else if(kind==10.){
            vec2 b=q/vec2(.25,.075);
            // Courses melt into one tone before they are finer than the picture.
            near=1.-smoothstep(.14,.42,max(length(vec2(dFdx(b.x),dFdy(b.x))),length(vec2(dFdx(b.y),dFdy(b.y)))));
            float row=floor(b.y); b.x+=.5*mod(row,2.);
            vec2 f=abs(fract(b)-.5);
            float joint=max(smoothstep(.45,.485,f.x),smoothstep(.38,.46,f.y));
            float tone=grain(vec2(floor(b.x),row)*.37+3.);
            base*=(.72+.4*weather)*mix(.72+.54*wool(q*vec2(1.4,5.)),.74+.5*tone,near);
            base=mix(base,vec3(.3,.27,.23)*(.8+.3*weather),mix(.2,joint,near)*.75);
          }else if(kind==11.){
            vec2 b=q/.24, f=abs(fract(b)-.5);
            near=1.-smoothstep(.22,.6,max(length(vec2(dFdx(b.x),dFdy(b.x))),length(vec2(dFdx(b.y),dFdy(b.y)))));
            float tone=grain(floor(b)*.31+5.), joint=max(smoothstep(.4,.46,f.x),smoothstep(.4,.46,f.y));
            float lens=1.-dot(f,f)*2.6;
            base*=mix(.62,(.5+.5*tone)*lens,near);
            glow=vec3(1.,.66,.34)*(1.-uDay)*(.35+.4*tone)*lens;
            base=mix(base,vec3(.36,.34,.3),joint*near); glow*=1.-joint*near;
          }else if(kind==12.){
            vec3 eye=normalize(vPlace-cameraPosition);
            float f=.12+.8*pow(1.-abs(dot(eye,vFace)),4.);
            base*=.5; glow=mix(vec3(1.,.64,.32)*(1.-uDay)*.5*grain(floor(q*vec2(.66,.5))),vec3(.46,.5,.56)*mix(.05,.62,uDay),f);
          }else if(kind==13.){
            // Somebody at the electricity board has a niece who does gymnastics.
            base*=.85+.2*weather;
            glow=vStuff.y>.5?vec3(1.,.72,.4)*(1.-uDay)*2.2:base*(1.-uDay)*1.9;
            if(vStuff.y>.5)base=vec3(.75,.7,.6);
          }else if(kind==14.){base*=.7+.5*cloudy(q*.8);}
          else if(kind==15.){
            // December grass, trodden thin, under the last leaves of the year.
            float tuft=wool(q*vec2(9.,5.))*.55+wool(q*29.)*.45;
            base*=.45+tuft;
            base=mix(vec3(.052,.038,.026)*(.7+.6*tuft),base,smoothstep(.36,.6,cloudy(q*.55)*.7+tuft*.3));
            vec2 l=q*5.5+wool(q*1.7)*2.; float leaf=grain(floor(l)+9.);
            base=mix(base,vec3(.34,.15,.045)*(.5+leaf*3.),step(leaf,.13)*(1.-smoothstep(.16,.3,length(fract(l)-.5))));
          }
          else if(kind==9.){
            vec4 ink=texture2D(uPrint,vStuff.zw);
            if(ink.a<.35)discard;
            base=ink.rgb/max(ink.a,.35)*(.86+.2*weather);
            if(vStuff.y<.1)base*=.85;
            if(vStuff.y<.1&&ink.a*wool(q*3.1)*(.5+wool(q*13.))<.19)discard;
          }
          float ao=vTint.a*vTint.a;
          diffuseColor.rgb=base*mix(1.,.55,clamp(wet,0.,1.))*ao;`
        )
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=glow;')
  }
  return m
}
