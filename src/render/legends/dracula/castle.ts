import * as T from 'three'
import type { Box } from '../../../world.ts'
import { coach, fare } from './coach.ts'
import { grainAt, Mason, type Hole, type V } from './mason.ts'

const { PI, sin, cos, min, max } = Math
type Flat = readonly [number, number]
/** The keep on the pad, in castle metres: +X east, +Z south, y = 0 on the
 * level ground. The rooms inside sit at `house` within it. */
export const house = { x: 26, z: 4 } as const
export const keep = { x0: 11.6, x1: 43.4, z0: -10.4, z1: 31.4, eave: 15.4 } as const
export const portal = { x: keep.x0, z: 8.7 } as const
const clock = { x: 27.6, z: -24.5, r: 7 } as const
const eyrie = { x: 38.9, z: -15.4, w: 9.4 } as const
/** Pointer for the clock hands: centre, facing yaw, radius. */
export const dials = [
  { x: clock.x - 6.62, y: 25.4, z: clock.z, yaw: -PI / 2 },
  { x: clock.x, y: 25.4, z: clock.z + 6.62, yaw: 0 },
  { x: clock.x + 6.62, y: 25.4, z: clock.z, yaw: PI / 2 },
] as const
export const neon = { x: keep.x0 - 0.5, y: keep.eave + 1.5, z: 10.5, w: 23, h: 2.5 } as const
/** Where the coach was left. */
const carriage = { x: -20.6, z: -13.4, yaw: -0.42 } as const
/** Lamps that throw light: gate, portal, courtyard. Castle metres. */
export const lamps = [
  { x: portal.x - 1, y: 3.5, z: portal.z - 2.6, power: 22 },
  { x: -36.6, y: 3.5, z: -3.6, power: 17 },
  { x: -16, y: 3.1, z: -24, power: 9 },
  { x: carriage.x + 1.9, y: 1.9, z: carriage.z + 1.1, power: 6 },
] as const

/** Rain, soot and moss on two hundred thousand blocks. */
export function weathered(x: number, y: number, z: number, ny: number, out: number[]) {
  const broad = grainAt(x * 0.11 + 9, y * 0.13, z * 0.11 + 5),
    fine = grainAt(x * 0.7, y * 0.5 + 31, z * 0.7)
  // Water runs down the face, so the stains are tall and thin.
  const run = grainAt(x * 0.95 + 3, y * 0.05, z * 0.95 + 17)
  let v = 0.62 + 0.42 * broad + 0.2 * fine
  v *= 1 - 0.42 * max(0, run - 0.55) * 2.2
  const damp = max(0, 1 - max(0, y + 0.3) / 2.6)
  const moss = min(1, damp * (0.5 + 0.7 * fine) + max(0, ny) * 0.35 * broad + max(0, broad - 0.7) * 0.9)
  out[0] = v * (1 - 0.42 * moss)
  out[1] = v * (1 - 0.22 * moss) * 0.985
  out[2] = v * (1 - 0.5 * moss) * 0.95
}

const lancet = (s: number, y0: number, w: number, h: number, pane: string, depth = 0.55): Hole => ({
  s0: s - w / 2,
  s1: s + w / 2,
  y0,
  y1: y0 + h,
  arch: 'pointed',
  rise: w * 0.86,
  depth,
  reveal: 'ashlar',
  pane,
})
/** A dressed frame standing proud of a rough wall, round an opening. */
function surround(m: Mason, a: Flat, b: Flat, h: Hole, out = 0.12, wide = 0.26) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
  m.at(a[0], 0, a[1], yaw, () => {
    void len
    const rise = h.rise ?? 0,
      spring = h.y1 - rise
    m.box('ashlar', (h.s0 + h.s1) / 2, h.y0 - 0.24, out / 2, h.s1 - h.s0 + wide * 2.6, 0.24, out + 0.12, 0.04)
    for (const s of [h.s0 - wide / 2, h.s1 + wide / 2])
      m.box('ashlar', s, h.y0, out / 2 - 0.01, wide, spring - h.y0, out, 0.035, { back: true })
    // Voussoirs, laid as a ring of short blocks.
    const mid = (h.s0 + h.s1) / 2,
      w = h.s1 - h.s0
    const n = max(3, Math.round(w * 2.6))
    const top = sin(PI / 3)
    for (const side of [-1, 1])
      for (let i = 0; i < n; i++) {
        const p = (k: number, r: number): V => {
          const t = ((PI / 3) * k) / n
          return [mid + side * (w / 2 - w + r * cos(t)), spring + (rise / top) * (r / w) * sin(t), 0]
        }
        const q = [p(i, w), p(i + 1, w), p(i + 1, w + wide * 1.02), p(i, w + wide * 1.02)]
        if (i === n - 1) {
          q[1] = [mid, q[1][1], 0]
          q[2] = [mid, q[2][1] + wide * 0.18, 0]
        }
        const face = side < 0 ? q : [...q].reverse()
        m.face(
          'ashlar',
          face.map((v): V => [v[0], v[1], out])
        )
        const edge = side < 0 ? [q[2], q[3]] : [q[3], q[2]]
        m.face('ashlar', [
          [edge[0][0], edge[0][1], out],
          [edge[1][0], edge[1][1], out],
          [edge[1][0], edge[1][1], 0],
          [edge[0][0], edge[0][1], 0],
        ])
      }
  })
}
/** Little stepped brackets that carry a parapet. */
function corbels(m: Mason, a: Flat, b: Flat, y: number, out: number, pitch = 1.15) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
  const n = max(2, Math.round(len / pitch))
  m.at(a[0], y, a[1], yaw, () => {
    for (let i = 0; i <= n; i++) {
      const s = (len * i) / n
      m.box('ashlar', s, -0.42, out * 0.5, 0.34, 0.42, out, 0.04, { back: true })
      m.box('ashlar', s, -0.84, out * 0.28, 0.3, 0.42, out * 0.56, 0.04, { back: true })
    }
  })
}
function ringCorbels(m: Mason, x: number, y: number, z: number, r: number, out: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = (PI * 2 * i) / n
    m.at(x + cos(a) * r, y, z + sin(a) * r, -a + PI / 2, () => {
      m.box('ashlar', 0, -0.5, out * 0.45, 0.4, 0.5, out * 0.95, 0.04, { back: true })
      m.box('ashlar', 0, -0.95, out * 0.25, 0.34, 0.45, out * 0.5, 0.04, { back: true })
    })
  }
}
function ringCrenels(m: Mason, mat: string, x: number, y: number, z: number, r: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = (PI * 2 * (i + 0.5)) / n
    const w = ((PI * 2 * r) / n) * 0.6
    m.at(x + cos(a) * r, y, z + sin(a) * r, -a + PI / 2, () => {
      m.box(mat, 0, 0, -0.2, w, 1.05, 0.45, 0.05, { bottom: true })
      m.box('ashlar', 0, 1.05, -0.2, w + 0.12, 0.14, 0.62, 0.04)
    })
  }
}
function spike(m: Mason, x: number, y: number, z: number, h: number, vane = false) {
  m.turn(
    'iron',
    x,
    y - 0.5,
    z,
    [
      [0.16, 0],
      [0.1, 0.5],
      [0.26, 0.72],
      [0.26, 0.95],
      [0.07, 1.15],
      [0.05, h * 0.7],
      [0.01, h + 0.5],
    ],
    8,
    true
  )
  if (!vane) return
  // A bat for a weathercock. It has pointed north since 1931.
  const w = y + h * 0.55
  m.beam('iron', [x - 1, w, z], [x + 1.1, w, z], 0.05)
  for (const s of [-1, 1]) {
    const wing: V[] = [
      [x, w + 0.1, z],
      [x + s * 0.55, w + 0.75, z],
      [x + s * 1.35, w + 0.62, z],
      [x + s * 0.95, w + 0.2, z],
      [x + s * 0.5, w + 0.3, z],
    ]
    m.face('iron', wing)
    m.face('iron', [...wing].reverse())
  }
}
/** Arrow slits and small lit windows round a tower. */
function slits(m: Mason, x: number, z: number, r: number, list: readonly (readonly [number, number, string?])[]) {
  for (const [a, y, pane] of list)
    m.at(x + cos(a) * r, y, z + sin(a) * r, -a + PI / 2, () => {
      const w = pane ? 0.7 : 0.2,
        h = pane ? 1.7 : 1.5
      const depth = r * (1 - Math.sqrt(1 - ((w + 0.5) / 2 / r) ** 2)) + 0.05
      m.box('ashlar', 0, -0.2, 0, w + 0.62, 0.2, 0.36, 0.03)
      for (const s of [-1, 1]) m.box('ashlar', s * (w / 2 + 0.13), 0, 0, 0.26, h, 0.26, 0.03)
      m.box('ashlar', 0, h, 0, w + 0.56, 0.3, 0.3, 0.04)
      m.face(pane ?? 'void', [
        [-w / 2, 0, -depth + 0.1],
        [w / 2, 0, -depth + 0.1],
        [w / 2, h, -depth + 0.1],
        [-w / 2, h, -depth + 0.1],
      ])
    })
}
export function roundTower(
  m: Mason,
  x: number,
  z: number,
  r: number,
  h: number,
  roof: number,
  { base = -3, crown = 0.7, sides = 22, mat = 'masonry', vane = false } = {}
) {
  // A battered foot, the shaft, then the wider fighting storey.
  m.turn(
    mat,
    x,
    base,
    z,
    [
      [r + 0.9, 0],
      [r + 0.7, -base],
      [r + 0.06, -base + 2.4],
    ],
    sides
  )
  m.shaft(mat, x, 2.4, z, r, r - 0.2, h - 5.4, sides, 1.8)
  m.turn(
    'ashlar',
    x,
    2.36,
    z,
    [
      [r, 0],
      [r + 0.16, 0.08],
      [r + 0.16, 0.3],
      [r, 0.42],
    ],
    sides
  )
  ringCorbels(m, x, h - 3, z, r - 0.25, crown + 0.25, Math.round(r * 5))
  m.turn(
    mat,
    x,
    h - 3,
    z,
    [
      [r - 0.3, 0],
      [r + crown, 0],
      [r + crown, 1.5],
      [r + crown, 3],
    ],
    sides
  )
  m.turn(
    'planks',
    x,
    h - 0.1,
    z,
    [
      [r + crown, 0],
      [r + crown + 0.28, 0.02],
      [r + crown + 0.28, 0.2],
    ],
    sides
  )
  m.cone(x, h + 0.1, z, r + crown + 0.15, roof, sides, 0.4)
  spike(m, x, h + roof, z, 2.4, vane)
  const n = Math.round(r * 2)
  slits(
    m,
    x,
    z,
    r + crown,
    Array.from({ length: n }, (_, i) => [(PI * 2 * i) / n + 0.2, h - 1.9] as const)
  )
}
/** A square tower with a hoarding under its pyramid roof. */
export function squareTower(
  m: Mason,
  x: number,
  z: number,
  w: number,
  h: number,
  roof: number,
  windows: Hole[][] = []
) {
  const r = w / 2
  const c: Flat[] = [
    [x - r, z + r],
    [x + r, z + r],
    [x + r, z - r],
    [x - r, z - r],
  ]
  for (let i = 0; i < 4; i++) {
    const a = c[i],
      b = c[(i + 1) % 4]
    const holes = windows[i] ?? []
    m.wall('masonry', a, b, -3, h, holes)
    for (const hole of holes) surround(m, a, b, hole)
    corbels(m, a, b, h, 0.8, 1.2)
  }
  // Dressed quoins, long and short.
  for (const [i, [cx, cz]] of c.entries())
    for (let y = -0.4, k = 0; y < h - 1; y += 0.62, k++) {
      const long = (k + i) % 2 ? 1.1 : 0.66,
        short = (k + i) % 2 ? 0.66 : 1.1
      m.box(
        'ashlar',
        cx - Math.sign(cx - x) * (long / 2 - 0.07),
        y,
        cz - Math.sign(cz - z) * (short / 2 - 0.07),
        long,
        0.58,
        short,
        0.035
      )
    }
  const o = r + 0.85
  for (let i = 0; i < 4; i++)
    m.at(x, h, z, (i * PI) / 2, () => {
      // Oak hoarding with a strip of dark openings.
      m.patch('planks', [-o, 0, o], [o, 0, o], [o, 1.1, o], [-o, 1.1, o], 1.6)
      m.patch('void', [-o, 1.1, o - 0.3], [o, 1.1, o - 0.3], [o, 2, o - 0.3], [-o, 2, o - 0.3], 3)
      m.patch('planks', [-o, 2, o], [o, 2, o], [o, 2.6, o], [-o, 2.6, o], 1.6)
      const n = Math.round(w / 1.4)
      for (let k = 0; k <= n; k++)
        m.beam('planks', [-o + (2 * o * k) / n, 0, o], [-o + (2 * o * k) / n, 2.6, o], 0.2, 0.2, 0.02)
      m.beam('planks', [-o - 0.05, 1.1, o + 0.03], [o + 0.05, 1.1, o + 0.03], 0.24, 0.18, 0.02)
      m.face('planks', [
        [-o, 0, -0.01 + r],
        [o, 0, r],
        [o, 0, o],
        [-o, 0, o],
      ])
      const e = o + 0.55
      m.slope([-e, 2.3, e], [e, 2.3, e], [e - 0.75, 3.5, e - 0.75], [-e + 0.75, 3.5, e - 0.75])
      m.slope([-e + 0.75, 3.5, e - 0.75], [e - 0.75, 3.5, e - 0.75], [0, 3 + roof, 0], [0, 3 + roof, 0])
      m.face('planks', [
        [-e, 2.28, e],
        [-o, 2.45, o],
        [o, 2.45, o],
        [e, 2.28, e],
      ])
    })
  spike(m, x, h + 3 + roof, z, 2)
}
/** A curtain wall with a walk on top: `a` to `b` seen from outside. */
export function curtain(m: Mason, a: Flat, b: Flat, h = 7.6, thick = 1.9, merlon = 0.95) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const dx = (b[0] - a[0]) / len,
    dz = (b[1] - a[1]) / len
  const inner = (p: Flat): Flat => [p[0] + dz * thick, p[1] - dx * thick]
  const ia = inner(a),
    ib = inner(b)
  m.wall('masonry', a, b, -3, h)
  m.wall('masonry', ib, ia, 0, h - 0.4)
  m.patch(
    'ashlar',
    [a[0], h - 0.4, a[1]],
    [b[0], h - 0.4, b[1]],
    [ib[0], h - 0.4, ib[1]],
    [ia[0], h - 0.4, ia[1]],
    2
  )
  const inset = (p: Flat, k: number): Flat => [p[0] + dz * k, p[1] - dx * k]
  m.wall('masonry', inset(b, 0.5), inset(a, 0.5), h - 0.4, h + 0.3)
  corbels(m, a, b, h - 0.15, 0.42, 1.3)
  m.crenels('masonry', inset(a, 0.12), inset(b, 0.12), h + 0.1, 0.62, merlon, 1.15, 0.8)
  m.at(a[0], 0, a[1], Math.atan2(-dz, dx), () => {
    // Sloped buttresses, so the wall has weight from below.
    const n = Math.round(len / 8.5)
    for (let i = 1; i < n; i++) {
      const s = (len * i) / n
      m.box('ashlar', s, -3, 0.6, 1.3, 5.6, 1.2, 0.05, { back: true, top: true })
      m.face('ashlar', [
        [s - 0.65, 2.55, 1.2],
        [s + 0.65, 2.55, 1.2],
        [s + 0.65, 4.4, 0],
        [s - 0.65, 4.4, 0],
      ])
      m.face('ashlar', [
        [s + 0.65, 2.55, 1.2],
        [s + 0.65, 2.55, 0],
        [s + 0.65, 4.4, 0],
      ])
      m.face('ashlar', [
        [s - 0.65, 2.55, 0],
        [s - 0.65, 2.55, 1.2],
        [s - 0.65, 4.4, 0],
      ])
    }
  })
}
function chimney(m: Mason, x: number, y: number, z: number, h: number) {
  m.box('masonry', x, y, z, 1.5, h, 1.1, 0.05, { bottom: true })
  m.box('ashlar', x, y + h, z, 1.8, 0.25, 1.4, 0.06)
  for (const s of [-0.4, 0.4])
    m.turn(
      'clay',
      x + s,
      y + h + 0.25,
      z,
      [
        [0.2, 0],
        [0.16, 0.5],
        [0.2, 0.55],
        [0.2, 0.62],
      ],
      8
    )
}
function dormer(m: Mason, x: number, y: number, z: number, yaw: number, pane: string) {
  m.at(x, y, z, yaw, () => {
    const w = 0.85
    m.wall('planks', [-w, 1.2], [w, 1.2], 0, 1.75, [
      { s0: w - 0.45, s1: w + 0.45, y0: 0.35, y1: 1.55, depth: 0.14, pane },
    ])
    m.face('planks', [
      [-w, 1.75, 1.2],
      [w, 1.75, 1.2],
      [0, 3, 1.2],
    ])
    m.face('planks', [
      [w, 0, 1.2],
      [w, 0, -1],
      [w, 1.75, -1.4],
      [w, 1.75, 1.2],
    ])
    m.face('planks', [
      [-w, 0, -1],
      [-w, 0, 1.2],
      [-w, 1.75, 1.2],
      [-w, 1.75, -1.4],
    ])
    m.slope([w + 0.28, 1.5, 1.5], [w + 0.28, 1.5, -1.8], [0, 3.15, -2.6], [0, 3.15, 1.5])
    m.slope([-w - 0.28, 1.5, -1.8], [-w - 0.28, 1.5, 1.5], [0, 3.15, 1.5], [0, 3.15, -2.6])
  })
}

function buildKeep(m: Mason) {
  const { x0, x1, z0, z1, eave } = keep
  const west: [Flat, Flat] = [
      [x0, z0],
      [x0, z1],
    ],
    south: [Flat, Flat] = [
      [x0, z1],
      [x1, z1],
    ],
    east: [Flat, Flat] = [
      [x1, z1],
      [x1, z0],
    ],
    north: [Flat, Flat] = [
      [x1, z0],
      [x0, z0],
    ]
  const door: Hole = {
    ...lancet(portal.z - z0, 0, 3, 5, 'void', 1.1),
    y0: 0.5,
    y1: 5.1,
    rise: 1.9,
    pane: undefined,
  }
  const holes = new Map([
    [
      west,
      [
        door,
        ...[4.2, 11, 26.6, 33.6].map((s, i) => lancet(s, 2.6, 1.15, 3.6, i === 2 ? 'glow' : 'glass')),
        ...[3, 5.4, 10, 12.4, 25.4, 27.8, 32.4, 34.8, 39].map((s, i) =>
          lancet(s, 7.6, 1, 3.4, i === 4 || i === 5 ? 'glow' : 'glass')
        ),
        ...[4.2, 11.2, 19.1, 26.6, 33.6].map((s): Hole => ({
          s0: s - 0.55,
          s1: s + 0.55,
          y0: 12.6,
          y1: 13.9,
          depth: 0.4,
          pane: 'glass',
          reveal: 'ashlar',
        })),
      ],
    ],
    // The six tall windows of the great hall, and the lancets above them.
    [
      east,
      [
        ...[10.1, 6.6, 3.1, -0.4, -3.9, -7.4].flatMap((z) => {
          const s = z1 - (z + house.z)
          return [lancet(s, 0.9, 1.9, 5.5, 'glass', 0.7), lancet(s, 7.3, 1.3, 2.6, 'glass', 0.6)]
        }),
        ...[4, 8.4].map((s) => lancet(s, 1.6, 1.5, 3.6, 'glow')),
        ...[4, 8.4].map((s) => lancet(s, 7.6, 1.2, 3, 'glass')),
      ],
    ],
    [
      south,
      [
        ...[6.4, 11.6, 16.8, 22, 27].map((s, i) => lancet(s, 1.8, 1.4, 3.8, i === 3 ? 'glow' : 'glass')),
        ...[6.4, 11.6, 16.8, 22, 27].map((s, i) => lancet(s, 8, 1.1, 3.2, i === 1 ? 'glow' : 'glass')),
      ],
    ],
    [north, [...[24, 28.6].map((s) => lancet(s, 7.6, 1.1, 3.2, 'glass'))]],
  ])
  for (const [[a, b], open] of holes) {
    m.wall('masonry', a, b, -3, eave, open, 1.5)
    for (const h of open) if (h.rise) surround(m, a, b, h)
    corbels(m, a, b, eave, 0.55, 1.05)
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    m.at(a[0], 0, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
      // String course, split round the tall windows of the east side.
      if (a !== east[0]) m.box('ashlar', len / 2, 6.55, 0.06, len, 0.26, 0.3, 0.06, { back: true })
      else m.box('ashlar', len / 2, 6.78, 0.06, len, 0.26, 0.3, 0.06, { back: true })
      m.box('ashlar', len / 2, 11.7, 0.05, len, 0.22, 0.24, 0.05, { back: true })
      m.box('ashlar', len / 2, eave, 0.25, len + 1.1, 0.3, 0.8, 0.07)
      if (a === east[0] || a === south[0])
        for (let i = 0; i <= 6; i++) {
          const s = a === east[0] ? z1 - (11.85 - 3.5 * i + house.z) : 3.8 + i * 5.2
          if (s < 1 || s > len - 1 || (a === south[0] && i > 4)) continue
          m.box('ashlar', s, -3, 0.65, 1, 10.2, 1.3, 0.05, { back: true, top: true })
          m.face('ashlar', [
            [s - 0.5, 7.2, 1.3],
            [s + 0.5, 7.2, 1.3],
            [s + 0.5, 9.6, 0],
            [s - 0.5, 9.6, 0],
          ])
          for (const e of [-1, 1]) {
            const tri: V[] = [
              [s + e * 0.5, 7.2, 1.3],
              [s + e * 0.5, 7.2, 0],
              [s + e * 0.5, 9.6, 0],
            ]
            m.face('ashlar', e > 0 ? tri : tri.reverse())
          }
        }
    })
  }
  // The great roof: hipped, very steep, ridge north to south.
  const o = 1.05,
    y = eave + 0.2,
    ridge = eave + 15.4,
    cx = (x0 + x1) / 2
  const [w, e, n, s] = [x0 - o, x1 + o, z0 - o, z1 + o]
  const [rn, rs] = [z0 + 8.4, z1 - 8.4]
  m.slope([w, y, n], [w, y, s], [cx, ridge, rs], [cx, ridge, rn])
  m.slope([e, y, s], [e, y, n], [cx, ridge, rn], [cx, ridge, rs])
  m.slope([w, y, s], [e, y, s], [cx, ridge, rs], [cx, ridge, rs])
  m.slope([e, y, n], [w, y, n], [cx, ridge, rn], [cx, ridge, rn])
  m.beam('lead', [cx, ridge, rn], [cx, ridge, rs], 0.5, 0.35, 0.1)
  spike(m, cx, ridge + 0.2, rn, 2.2)
  spike(m, cx, ridge + 0.2, rs, 2.2, true)
  const slopeY = (d: number) => y + ((ridge - y) * d) / (cx - w)
  ;[-3.4, 3.4, 17.6, 24.4].forEach((z, i) => {
    dormer(m, x0 + 2.1, slopeY(2.6), z, -PI / 2, i === 2 ? 'glow' : 'glass')
    dormer(m, x1 - 2.1, slopeY(2.6), z, PI / 2, i === 1 ? 'glow' : 'glass')
  })
  chimney(m, cx - 6, eave + 6, 3.4, 9.6)
  chimney(m, cx + 5, eave + 7, 18, 8.4)
  chimney(m, cx - 4.6, eave + 8, 21, 6.6)

  // Portal: steps, a hood on brackets, doors ajar and the way in lit.
  const { x, z } = portal
  for (let i = 0; i < 3; i++)
    m.box('ashlar', x - 0.9 + i * 0.32 - 0.6, 0, z, 3 - i * 0.64, 0.167 * (i + 1), 5.6 - i * 0.5, 0.03)
  m.patch(
    'doorway',
    [x + 1.06, 0.5, z - 1.5],
    [x + 1.06, 0.5, z + 1.5],
    [x + 1.06, 5, z + 1.5],
    [x + 1.06, 5, z - 1.5],
    4,
    (p) => [(p[2] - z) / 3 + 0.5, (p[1] - 0.5) / 4.5]
  )
  m.patch('ashlar', [x + 1.1, 0.5, z - 1.5], [x, 0.5, z - 1.5], [x, 0.5, z + 1.5], [x + 1.1, 0.5, z + 1.5], 2)
  for (const s of [-1, 1])
    m.at(x + 0.85, 0.5, z + s * 1.5, s < 0 ? -PI / 2 + 0.95 : -PI / 2 - 0.95 + PI, () => {
      const lift = 3.1
      m.box('planks', s < 0 ? 0.72 : -0.72 + 1.44, 0, 0, 1.44, lift, 0.12, 0.02)
      for (const h of [0.5, 1.6, 2.7]) m.box('iron', 0.72, h, 0, 1.3, 0.1, 0.17, 0.02)
    })
  m.at(x, 0, z, -PI / 2, () => {
    for (const s of [-1, 1]) {
      m.box('ashlar', s * 2.5, 0, 0.5, 0.8, 5.9, 1, 0.06, { back: true })
      m.box('ashlar', s * 2.5, 5.9, 0.5, 0.95, 0.3, 1.2, 0.06)
      m.cone(s * 2.5, 6.2, 0.5, 0.45, 1.8, 8, 0.1, 'ashlar')
      // Wrought lanterns.
      m.beam('iron', [s * 2.6, 3.95, 1], [s * 2.6, 3.95, 1.5], 0.06)
      m.box('lampglass', s * 2.6, 3.3, 1.45, 0.24, 0.4, 0.24)
      m.cone(s * 2.6, 3.7, 1.45, 0.22, 0.24, 4, 0.06, 'iron')
      m.box('iron', s * 2.6, 3.22, 1.45, 0.3, 0.08, 0.3)
    }
    // An oriel over the door, where the Count watches for coaches.
    m.at(0, 7, 0, 0, () => {
      const ring: Flat[] = [
        [-2.1, 0],
        [-1.25, 1.35],
        [1.25, 1.35],
        [2.1, 0],
      ]
      for (let i = 0; i < 3; i++) {
        const a = ring[i],
          b = ring[i + 1]
        const l = Math.hypot(b[0] - a[0], b[1] - a[1])
        const wide = i === 1 ? 0.75 : 0.72
        const open = (i === 1 ? [l * 0.27, l * 0.73] : [l / 2]).map((s) => lancet(s, 0.9, wide, 2.5, 'glow', 0.16))
        m.wall('ashlar', a, b, 0, 3.9, open, 1.2)
        m.face('ashlar', [
          [b[0], 0, b[1]],
          [a[0], 0, a[1]],
          [0, -1.9, 0],
        ])
        m.slope([a[0] * 1.12, 3.8, a[1] * 1.12], [b[0] * 1.12, 3.8, b[1] * 1.12], [0, 6.4, 0], [0, 6.4, 0])
      }
      m.box('ashlar', 0, 3.75, 0.55, 3, 0.2, 1.8, 0.05)
    })
  })
}

function buildClock(m: Mason) {
  const { x, z, r } = clock
  const h = 31
  m.turn(
    'masonry',
    x,
    -3,
    z,
    [
      [r + 1.3, 0],
      [r + 1, 3],
      [r + 0.1, 6.4],
    ],
    30
  )
  m.shaft('masonry', x, 3.4, z, r, r - 0.45, h - 7.4, 30, 1.7)
  for (const [y, k] of [
    [3.4, 0],
    [12.4, 0.12],
    [20.4, 0.24],
  ]) {
    m.turn(
      'ashlar',
      x,
      y,
      z,
      [
        [r - k, 0],
        [r - k + 0.2, 0.1],
        [r - k + 0.2, 0.36],
        [r - k, 0.5],
      ],
      30
    )
  }
  slits(m, x, z, r - 0.12, [
    [PI * 0.72, 8.2],
    [PI * 0.86, 13.6, 'glow'],
    [PI * 1.1, 17.6],
    [PI * 0.42, 14.8],
    [PI * 0.1, 9.4],
    [PI * 0.05, 18, 'glow'],
    [-PI * 0.3, 12],
  ])
  // Dressed panels behind the clock faces.
  for (const d of dials)
    m.at(d.x, 0, d.z, d.yaw, () => {
      m.turnFace('ashlar', 0, d.y, 0.24, 2.75, 0.5)
      m.turnFace('dial', 0, d.y, 0.3, 2.2, 0)
      for (const s of [-1, 1]) m.box('ashlar', s * 2.9, d.y - 3, -0.15, 0.5, 6, 0.7, 0.05, { back: true })
      m.box('ashlar', 0, d.y - 3.3, 0, 6.6, 0.4, 1, 0.08, { back: true })
      m.box('ashlar', 0, d.y + 3, 0, 6.6, 0.4, 1, 0.08, { back: true })
    })
  ringCorbels(m, x, h - 1.4, z, r - 0.6, 1.4, 32)
  m.turn(
    'masonry',
    x,
    h - 1.4,
    z,
    [
      [r - 0.6, 0],
      [r + 0.75, 0],
      [r + 0.75, 1.3],
      [r + 0.75, 2.5],
    ],
    30
  )
  m.turn(
    'ashlar',
    x,
    h + 1.1,
    z,
    [
      [r + 0.75, 0],
      [r + 0.2, 0],
      [r + 0.2, -0.3],
      [0.1, -0.3],
    ],
    30
  )
  ringCrenels(m, 'masonry', x, h + 1.1, z, r + 0.72, 20)
  // The drum with its open lantern, then the great spire.
  m.shaft('masonry', x, h + 0.8, z, r - 1.7, r - 1.75, 4.4, 24, 1.6)
  slits(
    m,
    x,
    z,
    r - 1.72,
    Array.from({ length: 6 }, (_, i) => [(PI * i) / 3 + 0.32, h + 2.3, i % 3 === 1 ? 'glow' : 'glass'] as const)
  )
  ringCorbels(m, x, h + 5.1, z, r - 1.8, 0.6, 26)
  m.cone(x, h + 5, z, r - 1.05, 18.5, 24, 0.7)
  spike(m, x, h + 23.4, z, 3.6, true)
  for (let i = 0; i < 4; i++) {
    const a = (PI / 2) * i + PI / 4
    m.at(x + cos(a) * 3.4, h + 9.2, z + sin(a) * 3.4, -a + PI / 2, () => {
      m.wall('planks', [-0.55, 1], [0.55, 1], -0.6, 1.1, [
        { s0: 0.2, s1: 0.9, y0: -0.2, y1: 0.8, depth: 0.1, pane: 'void' },
      ])
      m.slope([0.75, 0.9, 1.25], [0.75, 0.9, -0.6], [0, 2.1, -0.9], [0, 2.1, 1.25])
      m.slope([-0.75, 0.9, -0.6], [-0.75, 0.9, 1.25], [0, 2.1, 1.25], [0, 2.1, -0.9])
      m.face('planks', [
        [-0.55, 1.1, 1],
        [0.55, 1.1, 1],
        [0, 2, 1],
      ])
    })
  }
  // The stair wing between the tower and the hall.
  const [a0, a1] = [21.4, 33.4]
  m.wall('masonry', [a0, -19.6], [a0, keep.z0], -3, 13.4, [
    lancet(4.6, 5, 0.9, 3, 'glow'),
    lancet(4.6, 9.4, 0.8, 2.2, 'glass'),
  ])
  m.wall('masonry', [a1, keep.z0], [a1, -19.6], -3, 13.4, [lancet(4.6, 6, 0.9, 3, 'glass')])
  m.slope([a0 - 0.6, 13.1, -21], [a0 - 0.6, 13.1, keep.z0 + 3], [27.4, 20.4, keep.z0 + 3], [27.4, 20.4, -21])
  m.slope([a1 + 0.6, 13.1, keep.z0 + 3], [a1 + 0.6, 13.1, -21], [27.4, 20.4, -21], [27.4, 20.4, keep.z0 + 3])
}
function buildGate(m: Mason) {
  const [x0, x1, w] = [-44, -36, 5.4]
  const h = 11.4
  const arch: Hole = {
    s0: 5 - w / 2,
    s1: 5 + w / 2,
    y0: 0,
    y1: 5.6,
    arch: 'pointed',
    rise: 2.5,
    depth: 0,
    reveal: 'ashlar',
  }
  const slit = (s: number): Hole => ({
    s0: s - 0.45,
    s1: s + 0.45,
    y0: 7,
    y1: 8.8,
    depth: 0.35,
    reveal: 'ashlar',
    pane: 'glass',
  })
  m.wall('masonry', [x0, -5], [x0, 5], -3, h, [arch, slit(3.2), { ...slit(6.8), pane: 'glow' }])
  m.wall('masonry', [x1, 5], [x1, -5], 0, h, [arch, slit(5)])
  surround(m, [x0, -5], [x0, 5], arch, 0.16, 0.42)
  surround(m, [x1, 5], [x1, -5], arch, 0.16, 0.42)
  m.wall('masonry', [x0, 5], [x1, 5], -3, h)
  m.wall('masonry', [x1, -5], [x0, -5], -3, h)
  // Vault of the passage, with ribs.
  m.wall('masonry', [x0, -w / 2], [x1, -w / 2], 0, 3.1, [], 1.4)
  m.wall('masonry', [x1, w / 2], [x0, w / 2], 0, 3.1, [], 1.4)
  const n = 7
  const curve = (i: number): Flat => {
    const t = Math.abs(i) / n
    const a = (PI / 3) * (1 - t)
    return [Math.sign(i) * (w * cos(a) - w / 2) || 0, 3.1 + (2.5 * sin(a)) / sin(PI / 3)]
  }
  for (let i = -n; i < n; i++) {
    const p = curve(i),
      q = curve(i + 1)
    m.patch('masonry', [x1, p[1], p[0]], [x0, p[1], p[0]], [x0, q[1], q[0]], [x1, q[1], q[0]], 1.6, (v) => [
      v[0],
      v[2] + v[1],
    ])
  }
  // Portcullis, drawn up, its teeth still showing.
  for (let i = -4; i <= 4; i++)
    m.turn(
      'iron',
      x0 + 0.75,
      3.7,
      i * 0.6,
      [
        [0, 0],
        [0.07, 0.25],
        [0.07, 1.9],
      ],
      6
    )
  m.beam('iron', [x0 + 0.75, 4.35, -2.6], [x0 + 0.75, 4.35, 2.6], 0.12)
  // Leaves folded back against the passage.
  for (const s of [-1, 1]) {
    m.box('planks', -37.4, 0.06, s * (w / 2 - 0.12), 2.6, 3.1, 0.16, 0.02)
    for (const y of [0.6, 1.7, 2.8]) m.box('iron', -37.4, y, s * (w / 2 - 0.12), 2.5, 0.12, 0.22, 0.02)
  }
  // Towers either side, a machicolated gallery between them.
  for (const s of [-1, 1]) roundTower(m, x0 + 0.9, s * 6.9, 2.9, 14.6, 9.4, { sides: 18, crown: 0.55 })
  corbels(m, [x0, -4.4], [x0, 4.4], h, 0.7, 1)
  m.at(x0, h, 0, -PI / 2, () => {
    m.patch('planks', [-4.4, 0, 0.7], [4.4, 0, 0.7], [4.4, 1.2, 0.7], [-4.4, 1.2, 0.7], 1.6)
    m.patch('void', [-4.4, 1.2, 0.5], [4.4, 1.2, 0.5], [4.4, 2.1, 0.5], [-4.4, 2.1, 0.5], 3)
    for (let i = 0; i <= 8; i++)
      m.beam('planks', [-4.4 + i * 1.1, 0, 0.7], [-4.4 + i * 1.1, 2.6, 0.7], 0.18, 0.18, 0.02)
  })
  m.slope([x0 - 1.2, h + 2.2, -5.4], [x0 - 1.2, h + 2.2, 5.4], [-40, h + 8, 5.4], [-40, h + 8, -5.4])
  m.slope([x1 + 0.6, h, 5.4], [x1 + 0.6, h, -5.4], [-40, h + 8, -5.4], [-40, h + 8, 5.4])
  for (const s of [-1, 1]) {
    const tri: V[] = [
      [x0 - 0.7, h + 0.1, s * 5],
      [x1, h, s * 5],
      [-40, h + 7.6, s * 5],
    ]
    m.face('masonry', s > 0 ? tri : tri.reverse())
  }
  // The Dracul crest over the arch, and the state's enamel plate on it.
  m.at(x0 - 0.02, 6.35, 0, -PI / 2, () => {
    m.box('ashlar', 0, 0.35, 0.1, 1.5, 1.9, 0.24, 0.08)
    m.face(
      'crest',
      [
        [-0.62, 0.48, 0.24],
        [0.62, 0.48, 0.24],
        [0.62, 2.1, 0.24],
        [-0.62, 2.1, 0.24],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]
    )
  })
  // Lanterns inside and out.
  for (const [x, z] of [
    [x0 - 0.5, -3.7],
    [x1 + 0.5, -3.6],
  ]) {
    m.beam('iron', [x < -40 ? x0 : x1, 4, z], [x, 4, z], 0.07)
    m.box('lampglass', x, 3.3, z, 0.26, 0.44, 0.26)
    m.cone(x, 3.74, z, 0.24, 0.26, 4, 0.06, 'iron')
    m.box('iron', x, 3.22, z, 0.32, 0.08, 0.32)
  }
  // The bridge: worn boards on squared beams, a rail and the old chains.
  for (let i = 0; i < 30; i++) {
    const x = -52.6 + i * 0.29,
      k = grainAt(i * 3.1, 2, 7)
    m.dyed([0.75 + 0.5 * k, 0.75 + 0.48 * k, 0.76 + 0.45 * k], () =>
      m.at(x, 0.02 + 0.03 * k, (k - 0.5) * 0.16, (k - 0.5) * 0.02, () =>
        m.box('planks', 0, 0, 0, 0.27, 0.09, 5.9, 0.015, { bottom: true })
      )
    )
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = -52.2 + i * 2.6
      m.box('planks', x, -0.6, s * 3.05, 0.22, 1.85, 0.22, 0.03)
      m.cone(x, 1.25, s * 3.05, 0.17, 0.14, 4, 0.02, 'iron')
    }
    m.beam('planks', [-52.5, 1.05, s * 3.05], [-44.3, 1.05, s * 3.05], 0.16, 0.14, 0.02)
    m.beam('planks', [-52.5, 0.55, s * 3.05], [-44.3, 0.55, s * 3.05], 0.1, 0.12, 0.02)
    const links = 26
    for (let i = 0; i < links; i++) {
      const t = i / links,
        q = (i + 1) / links
      const p = (k: number): V => [-44 - 7.4 * k, 6.6 - 5.5 * k - 0.9 * sin(PI * k), s * 2.95]
      m.beam('iron', p(t), p(q), i % 2 ? 0.05 : 0.13, i % 2 ? 0.13 : 0.05)
    }
  }
}
function buildChapel(m: Mason) {
  const [x0, x1, z0, z1, h] = [-21, -6.6, 20.2, 28.4, 7.4]
  const zc = (z0 + z1) / 2
  const lights = [2.6, 5.7, 8.8, 11.9]
  m.wall(
    'ashlar',
    [x1, z0],
    [x0, z0],
    -1,
    h,
    lights.map((s, i) => lancet(s, 2, 0.95, 3.9, i % 2 ? 'stained' : 'glass')),
    1.4
  )
  m.wall(
    'ashlar',
    [x0, z1],
    [x1, z1],
    -1,
    h,
    lights.map((s) => lancet(s, 2, 0.95, 3.9, 'stained')),
    1.4
  )
  const door = lancet(4.1, 0, 1.7, 3.6, 'void', 0.5)
  m.wall('ashlar', [x0, z0], [x0, z1], -1, h, [door], 1.4)
  surround(m, [x0, z0], [x0, z1], door, 0.14, 0.3)
  m.wall('ashlar', [x1, z1], [x1, z0], -1, h)
  for (const x of [x0, x1]) {
    const tri: V[] = [
      [x, h, z0],
      [x, h, z1],
      [x, h + 7, zc],
    ]
    m.face('ashlar', x < -10 ? tri : tri.reverse())
  }
  m.slope(
    [x1 + 0.4, h - 0.3, z0 - 0.5],
    [x0 - 0.4, h - 0.3, z0 - 0.5],
    [x0 - 0.4, h + 7.2, zc],
    [x1 + 0.4, h + 7.2, zc]
  )
  m.slope(
    [x0 - 0.4, h - 0.3, z1 + 0.5],
    [x1 + 0.4, h - 0.3, z1 + 0.5],
    [x1 + 0.4, h + 7.2, zc],
    [x0 - 0.4, h + 7.2, zc]
  )
  for (let i = 0; i <= 4; i++)
    for (const [z, s] of [
      [z0, -1],
      [z1, 1],
    ]) {
      const x = x0 + 0.4 + ((x1 - x0 - 0.8) * i) / 4
      m.box('ashlar', x, -1, z + s * 0.45, 0.62, 5.4, 0.9, 0.04)
      m.box('ashlar', x, 4.4, z + s * 0.25, 0.6, 1.4, 0.5, 0.12)
    }
  // Apse and a slim belfry with one bell.
  m.shaft('ashlar', x1, -1, zc, 3.3, 3.3, h, 16, 1.6)
  m.cone(x1, h - 1, zc, 3.4, 5, 16, 0.4)
  const [bx, bz, by] = [x0 + 1.8, zc, h + 5.2]
  for (const [i, j] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const)
    m.box('ashlar', bx + i * 1.15, by, bz + j * 1.15, 0.5, 4.2, 0.5, 0.04)
  m.box('ashlar', bx, by - 3.6, bz, 3, 3.8, 3, 0.08)
  m.box('ashlar', bx, by + 4.1, bz, 3, 0.3, 3, 0.06)
  m.turn(
    'brass',
    bx,
    by + 1.9,
    bz,
    [
      [0.62, 0],
      [0.55, 0.14],
      [0.36, 0.5],
      [0.3, 0.9],
      [0.1, 1.05],
    ],
    14,
    true
  )
  m.beam('planks', [bx - 1.2, by + 3.05, bz], [bx + 1.2, by + 3.05, bz], 0.18)
  m.cone(bx, by + 4.4, bz, 1.95, 8.4, 4, 0.35)
  m.turn(
    'iron',
    bx,
    by + 12.6,
    bz,
    [
      [0.05, 0],
      [0.04, 1.7],
    ],
    6
  )
  m.beam('iron', [bx, by + 13.7, bz - 0.4], [bx, by + 13.7, bz + 0.4], 0.07)
  // Graves that lean, east of the path.
  for (let i = 0; i < 9; i++) {
    const k = grainAt(i * 5.3, 1, 2),
      q = grainAt(3, i * 4.1, 9)
    m.at(-19 + (i % 5) * 2.7 + k, -0.06, 15.4 - Math.floor(i / 5) * 2.4 + q, (k - 0.5) * 0.7, () =>
      m.within(new T.Matrix4().makeRotationZ((q - 0.5) * 0.3), () => {
        if (i % 3) {
          m.box('ashlar', 0, 0, 0, 0.68, 0.7 + k * 0.4, 0.16, 0.04)
          m.at(0, 0.7 + k * 0.4, 0, 0, () => m.turnFace('ashlar', 0, 0, 0.08, 0.34, 0.16))
        } else {
          m.box('ashlar', 0, 0, 0, 0.17, 1.5, 0.17, 0.03)
          m.box('ashlar', 0, 0.92, 0, 0.8, 0.17, 0.17, 0.03)
        }
      })
    )
  }
}

/** Where the well of the yard stands, in the frame of the castle. */
export const well = { x: -13, z: -6.4, yaw: 0.3, rim: 1.02 } as const
/** Ring, windlass, roof and bucket, about the origin. */
export function drawWell(m: Mason) {
  m.turn(
    'masonry',
    0,
    0,
    0,
    [
      [1.35, 0],
      [1.3, 0.85],
    ],
    18
  )
  m.turn(
    'ashlar',
    0,
    0.85,
    0,
    [
      [1.42, 0],
      [1.42, 0.17],
      [0.92, 0.17],
      [0.92, -0.6],
    ],
    18
  )
  m.turnFace('void', 0, 0.3, 0, 0.93, 0, true)
  for (const s of [-1, 1]) {
    m.beam('planks', [s * 1.2, 0.9, 0], [s * 1.12, 3.1, 0], 0.17, 0.17, 0.02)
    m.beam('planks', [s * 1.12, 2.4, 0], [s * 1.12, 3, 0.7], 0.09)
    m.beam('planks', [s * 1.12, 2.4, 0], [s * 1.12, 3, -0.7], 0.09)
  }
  m.beam('planks', [-1.4, 2.2, 0], [1.4, 2.2, 0], 0.16, 0.16, 0.04)
  m.beam('iron', [1.4, 2.2, 0], [1.4, 1.85, 0.2], 0.04)
  m.slope([-1.6, 2.75, 1.15], [1.6, 2.75, 1.15], [1.6, 3.9, 0], [-1.6, 3.9, 0])
  m.slope([1.6, 2.75, -1.15], [-1.6, 2.75, -1.15], [-1.6, 3.9, 0], [1.6, 3.9, 0])
  m.beam('rope', [0.2, 2.2, 0.06], [0.2, 1.62, 0.06], 0.03)
  m.turn(
    'planks',
    0.2,
    1.26,
    0.06,
    [
      [0.13, 0],
      [0.17, 0.34],
      [0.15, 0.34],
      [0.12, 0.05],
    ],
    10
  )
}
/** Courtyard ground, well, tree and what the tourist office added. */
function buildYard(m: Mason) {
  // Cobbles, sunk and patched, with a flagged way from gate to door.
  const n = 26
  m.hue = [1.72, 1.36, 1.52]
  m.sheetOf('cobbles', n, n, (u, v) => {
    const x = -43.6 + 56 * u,
      z = 33.4 - 66.8 * v
    return { p: [x, 0.035, z], n: [0, 1, 0], t: [x, -z] }
  })
  m.hue = [1.3, 1.22, 1.35]
  for (let i = 0; i < 34; i++) {
    const x = -35.4 + i * 1.36
    const z = (portal.z * max(0, x + 26)) / 36
    for (let j = -1; j <= 1; j++) {
      const k = grainAt(i * 2.3, j * 3.7 + 9, 4)
      m.dyed([0.78 + 0.3 * k, 0.79 + 0.29 * k, 0.8 + 0.27 * k], () =>
        m.at(x, 0.015, min(portal.z, z) + j * 1.18, (k - 0.5) * 0.05, () =>
          m.box('flags', 0, 0, 0, 1.3, 0.06, 1.12, 0.02, { bottom: true })
        )
      )
    }
  }
  m.hue = [1, 1, 1]
  m.at(well.x, 0, well.z, well.yaw, () => drawWell(m))
  // Curtain-wall stable: a lean-to for the handcart and the winter wood.
  m.at(-24, 0, -29.6, 0, () => {
    for (let i = 0; i <= 4; i++) m.beam('planks', [-7 + i * 3.5, 0, 2.4], [-7 + i * 3.5, 3, 2.4], 0.2, 0.2, 0.02)
    m.beam('planks', [-7.3, 3, 2.4], [7.3, 3, 2.4], 0.2, 0.22, 0.02)
    m.slope([-7.6, 2.95, 3], [7.6, 2.95, 3], [7.6, 5.2, -1.4], [-7.6, 5.2, -1.4])
    m.face('planks', [
      [-7.6, 2.9, 3],
      [-7.6, 5.1, -1.4],
      [7.6, 5.1, -1.4],
      [7.6, 2.9, 3],
    ])
    // Firewood is laid across, so turn the logs on their side.
    for (let i = 0; i < 40; i++) {
      const row = Math.floor(i / 10)
      m.within(
        new T.Matrix4()
          .makeRotationX(PI / 2)
          .setPosition(-6.2 + (i % 10) * 0.33 + (row % 2) * 0.16, 0.17 + row * 0.28, -0.7),
        () => {
          m.turn(
            'bark',
            0,
            0,
            0,
            [
              [0.15, 0],
              [0.15, 1.1],
            ],
            7
          )
          m.turn(
            'planks',
            0,
            1.1,
            0,
            [
              [0.15, 0],
              [0.01, 0.002],
            ],
            7
          )
        }
      )
    }
  })
  // The terrace of 1974: a concrete slab roof on thin poles, a hatch, and
  // plastic chairs chained for the season.
  m.at(-6.4, 0, -25.4, 0, () => {
    m.box('concrete', 0, 0, 0, 13, 0.18, 6.4, 0.02)
    m.box('concrete', 0, 3.1, 0.2, 13.6, 0.32, 7.4, 0.03)
    m.dyed([1.5, 0.95, 0.45], () => m.box('enamel', 0, 3.12, 3.92, 13.6, 0.28, 0.05))
    for (const x of [-6, -2, 2, 6])
      m.turn(
        'enamel',
        x,
        0.18,
        3,
        [
          [0.055, 0],
          [0.055, 2.92],
        ],
        8
      )
    m.box('concrete', 0, 0.18, -2.7, 12.6, 2.92, 1, 0.02)
    m.box('shutter', -2.4, 1.2, -2.17, 3.6, 1.5, 0.06)
    m.box('enamel', -2.4, 1.08, -1.95, 3.9, 0.07, 0.5, 0.01)
    m.face(
      'barsign',
      [
        [-4.4, 2.75, -2.15],
        [-0.4, 2.75, -2.15],
        [-0.4, 3.08, -2.15],
        [-4.4, 3.08, -2.15],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]
    )
    const hues: V[] = [
      [1.55, 0.3, 0.2],
      [0.35, 0.72, 1.2],
      [1.5, 1.2, 0.35],
      [1.35, 1.3, 1.15],
    ]
    for (let i = 0; i < 7; i++) {
      const [x, z] = [
        [-4.6, 1.2],
        [-3.2, 0.4],
        [-0.5, 1.6],
        [0.9, 0.6],
        [3.6, 1.4],
        [4.8, 0.3],
        [5.6, 1.7],
      ][i]
      m.dyed(hues[i % 4], () => m.at(x, 0.18, z, i * 1.9, () => chair(m)))
    }
    for (let i = 0; i < 5; i++) m.dyed(hues[3], () => m.at(5.6, 0.18 + i * 0.09, -1.4, 0.1, () => chair(m)))
    for (const [x, z] of [
      [-3.9, 0.9],
      [0.2, 1.1],
      [4.3, 0.9],
    ]) {
      m.turn(
        'enamel',
        x,
        0.18,
        z,
        [
          [0.26, 0],
          [0.26, 0.03],
          [0.03, 0.06],
          [0.03, 0.7],
        ],
        10
      )
      m.dyed([1.3, 1.28, 1.2], () =>
        m.turn(
          'enamel',
          x,
          0.88,
          z,
          [
            [0.45, 0],
            [0.45, 0.035],
            [0.01, 0.036],
          ],
          16
        )
      )
    }
    // One parasol, furled.
    m.turn(
      'enamel',
      0.2,
      0.9,
      1.1,
      [
        [0.025, 0],
        [0.025, 1.9],
      ],
      6
    )
    m.dyed([1.4, 0.42, 0.3], () =>
      m.turn(
        'cloth',
        0.2,
        1.7,
        1.1,
        [
          [0.12, 0],
          [0.17, 0.5],
          [0.04, 1.15],
        ],
        8,
        true
      )
    )
    for (let i = 0; i < 4; i++)
      m.dyed([1.1, 0.55, 0.2], () => m.box('enamel', -5.7, 0.18 + i * 0.3, -1.6, 0.42, 0.28, 0.34, 0.01))
  })
  // Tariff board by the gate, under its own tin roof.
  m.at(-32.6, 0, 5.2, -PI / 2 - 0.25 + PI, () => {
    for (const s of [-1, 1]) m.box('enamel', s * 0.95, 0, 0, 0.07, 2.4, 0.07)
    m.box('enamel', 0, 0.85, 0, 1.9, 1.5, 0.05, 0.01)
    m.face(
      'tariff',
      [
        [-0.9, 0.9, 0.032],
        [0.9, 0.9, 0.032],
        [0.9, 2.3, 0.032],
        [-0.9, 2.3, 0.032],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]
    )
    m.box('enamel', 0, 2.4, 0.08, 2.2, 0.05, 0.42, 0.01)
  })
  walnut(m, -27.5, 12.5)
  m.at(carriage.x, 0.04, carriage.z, carriage.yaw, () => coach(m))
  m.at(carriage.x + 2.2, 0.04, carriage.z + 2.5, 0.5, () => fare(m))
  // Neon frame on the eaves.
  m.at(neon.x, neon.y, neon.z, -PI / 2, () => {
    for (let i = 0; i <= 8; i++) {
      const s = -neon.w / 2 + (neon.w * i) / 8
      m.beam('iron', [s, -1.6, -0.2], [s, neon.h * 0.95, -0.06], 0.07)
      m.beam('iron', [s, neon.h * 0.6, -0.1], [s, -0.9, -1.4], 0.05)
    }
    for (const y of [0.1, neon.h * 0.9]) m.beam('iron', [-neon.w / 2, y, -0.1], [neon.w / 2, y, -0.1], 0.06)
  })
}
/** The moulded chair of every Romanian terrace. */
export function chair(m: Mason) {
  for (const [x, z] of [
    [-0.2, 0.2],
    [0.2, 0.2],
    [-0.2, -0.2],
    [0.2, -0.2],
  ] as const)
    m.beam('enamel', [x * 1.15, 0, z * 1.15], [x, 0.44, z], 0.035)
  m.box('enamel', 0, 0.43, 0, 0.46, 0.03, 0.44, 0.012)
  m.within(new T.Matrix4().makeRotationX(-0.2).setPosition(0, 0.45, -0.21), () => {
    for (let i = -2; i <= 2; i++) m.box('enamel', i * 0.092, 0, 0, 0.06, 0.42, 0.022)
    m.box('enamel', 0, 0.38, 0, 0.46, 0.07, 0.026, 0.01)
  })
}
/** A walnut that has been dead since the Cuza reform. */
function walnut(m: Mason, x: number, z: number) {
  const limb = (from: T.Vector3, dir: T.Vector3, r: number, len: number, depth: number, seed: number) => {
    const to = from.clone().addScaledVector(dir, len)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir)
    m.within(new T.Matrix4().makeRotationFromQuaternion(q).setPosition(from), () =>
      m.turn(
        'bark',
        0,
        0,
        0,
        [
          [r, 0],
          [r * 0.82, len * 0.5],
          [r * 0.66, len * 1.02],
        ],
        max(4, 9 - depth * 2),
        true
      )
    )
    if (depth > 3) return
    const n = depth < 1 ? 3 : 2 + (depth % 2)
    for (let i = 0; i < n; i++) {
      const k = grainAt(seed + i * 1.7, depth * 2.1, 5),
        a = (PI * 2 * i) / n + seed + k * 1.4
      const next = dir
        .clone()
        .applyAxisAngle(new T.Vector3(cos(a), 0, sin(a)), 0.45 + 0.5 * k)
        .add(new T.Vector3(0, 0.12 - depth * 0.05, 0))
        .normalize()
      limb(to, next, r * (0.52 + 0.14 * k), len * (0.62 + 0.24 * k), depth + 1, seed * 1.3 + i + 0.7)
    }
  }
  limb(new T.Vector3(x, -0.2, z), new T.Vector3(0.12, 0.97, -0.08).normalize(), 0.46, 2.7, 0, 1.4)
}

/** The whole outside, in castle metres, a wing at a time. `yard` holds the
 * furniture of the courtyard, which nobody sees from the valley. */
export function* raiseCastle(mason: Mason, yard: Mason) {
  buildKeep(mason)
  yield
  buildClock(mason)
  yield
  buildGate(mason)
  yield
  buildChapel(mason)
  yield
  squareTower(mason, eyrie.x, eyrie.z, eyrie.w, 25, 12.5, [
    [],
    [lancet(4.7, 9, 1.2, 3.4, 'glass'), lancet(4.7, 17.4, 1.2, 3.2, 'glow')],
    [lancet(4.7, 14, 1.2, 3.4, 'glass')],
    [lancet(4.7, 18, 1.1, 3, 'glass')],
  ])
  yield
  roundTower(mason, keep.x0, keep.z1, 3.7, 22, 12.5)
  roundTower(mason, keep.x1, keep.z1, 3.3, 19.5, 11)
  slits(mason, keep.x0, keep.z1, 3.6, [
    [PI * 0.9, 6.6, 'glass'],
    [PI * 0.8, 12.4, 'glow'],
    [PI * 0.55, 9],
  ])
  yield
  roundTower(mason, -40.4, -31.6, 4.3, 15.6, 10.4, { vane: true })
  squareTower(mason, -39.4, 31, 7.4, 14.6, 8.4, [
    [lancet(3.7, 8, 0.9, 2.4, 'glass')],
    [],
    [],
    [lancet(3.7, 8, 0.9, 2.4, 'glow')],
  ])
  yield
  curtain(mason, [-42.2, -28.2], [-42.2, -8.4])
  curtain(mason, [-42.2, 8.4], [-42.2, 28])
  curtain(mason, [22, -33.6], [-37.2, -33.6])
  curtain(mason, [-36, 33.4], [9, 33.4])
  // A bartizan on the northwest corner of the keep.
  mason.turn(
    'ashlar',
    keep.x0,
    8,
    keep.z0,
    [
      [0.1, 0],
      [0.7, 0.7],
      [1.3, 1.2],
      [1.9, 1.7],
    ],
    14
  )
  mason.shaft('masonry', keep.x0, 9.7, keep.z0, 1.85, 1.8, 6.4, 14, 1.6)
  mason.cone(keep.x0, 16.1, keep.z0, 2, 7.4, 14, 0.3)
  spike(mason, keep.x0, 23.5, keep.z0, 1.7)
  slits(mason, keep.x0, keep.z0, 1.82, [
    [PI, 12.4, 'glow'],
    [PI * 1.4, 12.4, 'glass'],
  ])
  yield
  buildYard(yard)
}
/** What a car or a camera can bump into, in castle metres. */
export function grounds() {
  const solids: Box[] = []
  const block = (x0: number, z0: number, x1: number, z1: number, height: number, kind = 'building') =>
    solids.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, height, kind })
  const { x0, x1, z0, z1, eave } = keep
  // The portal is a shallow bay in the west front.
  block(x0, z0, x1, portal.z - 1.5, eave)
  block(x0, portal.z + 1.5, x1, z1, eave)
  block(x0 + 0.95, portal.z - 1.5, x1, portal.z + 1.5, eave)
  for (const s of [-1, 1]) block(x0 - 1, portal.z + s * 2.5 - 0.4, x0, portal.z + s * 2.5 + 0.4, 6)
  block(clock.x - 6, clock.z - 6, clock.x + 6, clock.z + 6, 31)
  block(clock.x - 7.3, clock.z - 3, clock.x + 7.3, clock.z + 3, 31)
  block(21.4, -19.6, 33.4, z0, 13)
  block(eyrie.x - 4.7, eyrie.z - 4.7, eyrie.x + 4.7, eyrie.z + 4.7, 25)
  for (const [x, z, r, h] of [
    [x0, z1, 3.7, 22],
    [x1, z1, 3.3, 19],
    [-40.4, -31.6, 4.4, 15],
    [-43.1, -6.9, 2.95, 14],
    [-43.1, 6.9, 2.95, 14],
  ])
    block(x - r * 0.88, z - r * 0.88, x + r * 0.88, z + r * 0.88, h)
  block(-43.1, 27.3, -35.7, 34.7, 14.6)
  block(-44, -5, -36, -2.7, 11)
  block(-44, 2.7, -36, 5, 11)
  block(-42.2, -28.4, -40.3, -8.4, 7.6)
  block(-42.2, 8.4, -40.3, 28, 7.6)
  block(-37.2, -33.6, 22, -31.7, 7.6)
  block(-36, 31.5, 9, 33.4, 7.6)
  block(-21, 20.2, -4, 28.4, 7.4)
  for (const s of [-1, 1]) block(-52.6, s * 3.05 - 0.12, -44, s * 3.05 + 0.12, 1.1, 'fence')
  solids.push({ x: -13, z: -6.4, w: 2.5, d: 2.5, yaw: 0.3, height: 1, kind: 'building' })
  block(-31, -31.5, -17, -29.7, 1.4)
  block(-12.9, -28.7, 0.1, -27.6, 3)
  for (const x of [-12.4, -8.4, -4.4, -0.4]) block(x - 0.08, -22.5, x + 0.08, -22.3, 3)
  block(-33.6, 5, -31.6, 5.4, 2.4)
  block(-28, 12, -27, 13, 3)
  solids.push({ x: carriage.x, z: carriage.z, w: 3, d: 1.8, yaw: carriage.yaw, height: 2.6, kind: 'building' })
  const overhangs = [
    // The gate passage and the terrace: something over the camera's head.
    new T.Box3(new T.Vector3(-44, 4.4, -2.7), new T.Vector3(-36, 11.4, 2.7)),
    new T.Box3(new T.Vector3(-13.2, 3.1, -28.9), new T.Vector3(0.4, 3.5, -21.5)),
  ]
  return { solids, overhangs }
}
