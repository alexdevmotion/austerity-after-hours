import * as T from 'three'
import { list } from '../../../city/litoral/hulls.ts'
import { bedAt, bulkheads, level, pieces, type Kind, type Piece } from '../../../litoral/epava/plan.ts'
import { picture, type Maker } from './fittings.ts'
import { bilge } from './sizes.ts'
import { beamAt, decal, hue, rowAt } from './shell.ts'
import { chance, type Flat, type Ship, type V, type Yard } from './yard.ts'

const { PI, sin, cos, abs, max, min } = Math

/** Six-cylinder oil engine, taller than the gallery around it. The maker is
 * known, the engine itself is a type of the period. */
const engine: Maker = (y, p) => {
  const half = p.d / 2,
    foot = p.y,
    x0 = p.x - p.w / 2
  const n = 6,
    pitch = (p.w - 1.1) / n
  y.paint(hue.engine, 0.5, () => {
    y.box('steel', p.x, foot, p.z, p.w, 1.5, p.d, 0.08)
    y.box('steel', p.x, foot + 1.5, p.z, p.w - 0.2, 1.35, p.d - 0.5, 0.06)
    y.box('steel', p.x, foot + 2.85, p.z, p.w - 0.1, 0.16, p.d - 0.1, 0.03)
  })
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.62 + pitch * (i + 0.5)
    // Crankcase doors, one of them off and leaning.
    for (const s of [-1, 1]) {
      const open = i === 3 && s > 0
      y.paint(open ? 0x0c0a09 : 0x7d8875, open ? 1 : 0.46, () => {
        if (open) y.face(...plate(x, foot + 1.62, p.z + s * (half - 0.24), pitch * 0.66, 1.05, s, 'plain'))
        else y.box('steel', x, foot + 1.6, p.z + s * (half - 0.22), pitch * 0.72, 1.12, 0.06, 0.02)
      })
      if (open)
        y.paint(0x7d8875, 0.4, () =>
          y.beam(
            'steel',
            [x + 0.9, foot + 1.6, p.z + s * (half + 0.12)],
            [x + 0.9, foot + 2.66, p.z + s * (half - 0.14)],
            pitch * 0.7,
            0.05
          )
        )
      else
        y.paint(0x51473a, 0, () => {
          for (const [u, v] of [
            [-0.4, 0.1],
            [0.4, 0.1],
            [-0.4, 0.98],
            [0.4, 0.98],
          ])
            y.pipe(
              'steel',
              [x + u * pitch * 0.8, foot + 1.6 + v, p.z + s * (half - 0.2)],
              [x + u * pitch * 0.8, foot + 1.6 + v, p.z + s * (half - 0.13)],
              0.03,
              6
            )
        })
    }
    // Cylinder, cooling jacket, head and the gear on top of it.
    y.paint(hue.engine, 0.52, () => {
      y.turn(
        'steel',
        x,
        foot + 3,
        p.z,
        [
          [0.66, 0],
          [0.66, 0.1],
          [0.57, 0.14],
          [0.57, 1.36],
          [0.68, 1.4],
          [0.68, 1.62],
          [0.52, 1.66],
          [0.5, 1.96],
          [0, 1.98],
        ],
        18
      )
    })
    y.paint(0x3d3a34, 0.12, () => {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * PI * 2 + 0.2
        y.pipe(
          'steel',
          [x + cos(a) * 0.6, foot + 4.6, p.z + sin(a) * 0.6],
          [x + cos(a) * 0.6, foot + 4.74, p.z + sin(a) * 0.6],
          0.04,
          6
        )
      }
      y.beam('steel', [x - 0.12, foot + 5.1, p.z - 0.42], [x - 0.12, foot + 5.18, p.z + 0.4], 0.09, 0.12)
      y.pipe('steel', [x - 0.12, foot + 4.9, p.z], [x - 0.12, foot + 5.14, p.z], 0.05)
      for (const s of [-1, 1]) {
        y.pipe('steel', [x - 0.12, foot + 4.9, p.z + s * 0.36], [x - 0.12, foot + 5.32, p.z + s * 0.36], 0.024, 5)
        y.pipe(
          'steel',
          [x + 0.16, foot + 2.9, p.z + half * 0.86],
          [x + 0.16, foot + 5.05, p.z + half * 0.6],
          0.03,
          5
        )
      }
    })
    // Fuel line and the elbow to the exhaust.
    y.paint(0x8a6231, 0, () =>
      y.run(
        'brass',
        [
          [x, foot + 4.98, p.z],
          [x + 0.1, foot + 5.2, p.z + 0.5],
          [x + 0.1, foot + 4.2, p.z + 0.86],
        ],
        0.018,
        5
      )
    )
    y.paint(0x6d5a48, 0.1, () =>
      y.run(
        'steel',
        [
          [x, foot + 4.48, p.z - 0.5],
          [x, foot + 4.48, p.z - 0.98],
        ],
        0.17,
        10
      )
    )
  }
  y.paint(0x6d5a48, 0.12, () => {
    // Exhaust trunk, lagged in places, rising into the casing.
    const z = p.z - 1.15
    y.pipe('steel', [x0 + 0.8, foot + 4.48, z], [x0 + p.w - 0.6, foot + 4.48, z], 0.27, 12)
    y.run(
      'steel',
      [
        [x0 + 0.8, foot + 4.48, z],
        [x0 - 0.1, foot + 4.9, z],
        [x0 - 0.4, foot + 5.9, z + 0.3],
        [-12.6, 12.9, -0.6],
      ],
      0.3,
      12
    )
    y.paint(0xb7b0a0, 1, () => {
      for (const [a, b] of [
        [1.4, 3.1],
        [4.6, 7.2],
      ])
        y.pipe('plain', [x0 + a, foot + 4.48, z], [x0 + b, foot + 4.48, z], 0.31, 12)
    })
  })
  // Rail and handwheel at the control stand, flywheel aft.
  const cx = p.x + p.w / 2
  y.paint(hue.black, 0.2, () => {
    y.lathe(
      'steel',
      [cx - 0.1, foot + 1.6, p.z],
      [1, 0, 0],
      [
        [0.2, 0],
        [1.15, 0],
        [1.15, 0.3],
        [0.2, 0.3],
      ],
      28
    )
    y.box('steel', cx + 0.36, 0.9, p.z + 0.78, 0.5, 1.15, 0.5, 0.04)
    y.hoop('steel', [cx + 0.4, 2.3, p.z + 0.78], [0.4, 1, 0], 0.26, 0.018, 20, 5)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2
      y.pipe(
        'steel',
        [cx + 0.4, 2.29, p.z + 0.78],
        [cx + 0.4 + cos(a) * 0.24, 2.3 - cos(a) * 0.1, p.z + 0.78 + sin(a) * 0.26],
        0.012,
        5
      )
    }
  })
  y.paint(0x9a7a3c, 0, () => {
    // The maker's plate, brighter where thumbs have been.
    y.box('brass', cx + 0.02, 2.02, p.z - 0.72, 0.03, 0.34, 0.66)
  })
  decal(y, 'maker', [cx + 0.036, 2.19, p.z - 0.72], [1, 0, 0], 0.62, 0.31, 1)
  y.paint(hue.engine, 0.3, () => {
    for (const s of [-1, 1])
      y.pipe('steel', [cx + 0.02, 1.95, p.z - 0.72 + 0.4 * s], [cx + 0.02, 2.45, p.z - 0.72 + 0.4 * s], 0.02)
    y.box('steel', cx - 0.06, 1.7, p.z - 0.72, 0.12, 0.95, 0.9, 0.02)
  })
  gauges(y, [cx + 0.02, 2.9, p.z + 0.1], [1, 0, 0], 3)
}
type Face = [mat: string, pts: V[]]
const plate = (x: number, y: number, z: number, w: number, h: number, s: number, mat: string): Face => [
  mat,
  s > 0
    ? [
        [x - w / 2, y, z],
        [x + w / 2, y, z],
        [x + w / 2, y + h, z],
        [x - w / 2, y + h, z],
      ]
    : [
        [x + w / 2, y, z],
        [x - w / 2, y, z],
        [x - w / 2, y + h, z],
        [x + w / 2, y + h, z],
      ],
]
/** A row of pressure gauges on a board. */
export function gauges(y: Yard, at: V, n: V, count: number, r = 0.11) {
  y.at(at[0], at[1], at[2], Math.atan2(n[0], n[2]), () => {
    y.paint(hue.black, 0.2, () => y.box('steel', 0, -r - 0.05, 0.01, count * r * 2.5, r * 2 + 0.1, 0.03, 0.01))
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * r * 2.4
      y.paint(0x8a6a34, 0, () => y.hoop('brass', [u, 0, 0.04], [0, 0, 1], r, 0.018, 16, 5))
      y.paint(0xffffff, 1, () => y.at(u, 0, 0.032, 0, () => picture(y, 'gauge', r)))
    }
  })
}
const boiler: Maker = (y, p) => {
  const r = 1.62,
    cy = p.y + r + 0.12,
    x0 = p.x - p.w / 2,
    x1 = p.x + p.w / 2
  y.paint(0x8b8577, 0.4, () => {
    y.laps = 0.5
    y.lathe(
      'steel',
      [x0 + 0.25, cy, p.z],
      [1, 0, 0],
      [
        [r, 0],
        [r, 1.6],
        [r, 3.4],
        [r, p.w - 0.5],
      ],
      30
    )
    y.laps = 0
  })
  y.paint(hue.black, 0.2, () => {
    y.lathe(
      'steel',
      [x0 + 0.2, cy, p.z],
      [1, 0, 0],
      [
        [r + 0.05, 0],
        [r + 0.05, 0.12],
      ],
      30
    )
    // The furnace front looks forward, over the plates to the hold.
    y.lathe(
      'steel',
      [x1 - 0.32, cy, p.z],
      [1, 0, 0],
      [
        [r + 0.05, 0],
        [r + 0.05, 0.1],
        [0, 0.18],
      ],
      30
    )
    y.lathe(
      'steel',
      [x0 + 0.26, cy, p.z],
      [-1, 0, 0],
      [
        [r, 0],
        [0, 0.1],
      ],
      30
    )
    for (const e of [-2, 0, 2]) y.box('steel', p.x + e, p.y - 1.1, p.z, 0.3, 1.5, 2.5, 0.04)
  })
  for (const [k, s] of [-1, 1].entries()) {
    const z = p.z + s * 0.72,
      f = x1 - 0.1
    y.paint(0x4c4640, 0.16, () =>
      y.lathe(
        'steel',
        [f - 0.06, cy - 0.62, z],
        [1, 0, 0],
        [
          [0.56, 0],
          [0.56, 0.14],
          [0.46, 0.18],
          [0.46, 0.05],
        ],
        20
      )
    )
    y.paint(0x060404, 1, () =>
      y.lathe(
        'plain',
        [f - 0.03, cy - 0.62, z],
        [1, 0, 0],
        [
          [0.47, 0],
          [0, 0.001],
        ],
        20
      )
    )
    // One furnace door open on cold ash, the other shut.
    y.paint(0x57504a, 0.2, () => {
      if (k === (p.z > 0 ? 0 : 1))
        y.at(f + 0.34, cy - 0.62, z + s * 0.5, PI / 2 - s * 1.1, () =>
          y.lathe(
            'steel',
            [0, 0, 0],
            [0, 0, 1],
            [
              [0.44, 0],
              [0.4, 0.07],
              [0, 0.09],
            ],
            18
          )
        )
      else
        y.lathe(
          'steel',
          [f + 0.05, cy - 0.62, z],
          [1, 0, 0],
          [
            [0.46, 0],
            [0.42, 0.08],
            [0.1, 0.1],
            [0.08, 0.18],
            [0, 0.18],
          ],
          18
        )
    })
  }
  gauges(y, [x1 + 0.02, cy + 0.62, p.z], [1, 0, 0], 2, 0.14)
  // Steam pipes to a stop valve, up and aft.
  y.paint(0xb7b0a0, 1, () => {
    const s = Math.sign(p.z)
    y.run(
      'plain',
      [
        [p.x, cy + r - 0.05, p.z],
        [p.x, 5.5, p.z],
        [x0 + 0.1, 5.5, p.z - s * 0.8],
        [bulkheads.engine, 5.5, p.z - s * 0.8],
      ],
      0.13,
      10
    )
    y.run(
      'plain',
      [
        [p.x + 1.9, cy + r - 0.05, p.z],
        [p.x + 1.9, 5.35, p.z],
        [p.x + 1.9, 5.35, p.z - s * 2.2],
      ],
      0.09,
      8
    )
  })
  valve(y, [p.x, 5.1, p.z + 0.3], [0, 0, 1], 0.16)
}
export function valve(y: Yard, at: V, axis: V, r: number, colour: number = hue.red) {
  y.paint(colour, 0.5, () => {
    y.hoop('steel', at, axis, r, 0.016, 16, 5)
    const flat = abs(axis[1]) > 0.5
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI
      const u: V = flat ? [cos(a) * r, 0, sin(a) * r] : [axis[2] * cos(a) * r, sin(a) * r, axis[0] * cos(a) * r]
      y.pipe(
        'steel',
        [at[0] - u[0], at[1] - u[1], at[2] - u[2]],
        [at[0] + u[0], at[1] + u[1], at[2] + u[2]],
        0.011,
        5
      )
    }
    y.pipe('steel', at, [at[0] - axis[0] * 0.24, at[1] - axis[1] * 0.24, at[2] - axis[2] * 0.24], 0.022, 6)
  })
}
const pump: Maker = (y, p) => {
  y.paint(hue.engine, 0.4, () => {
    y.box('steel', p.x, p.y - 0.4, p.z, p.w, 0.55, p.d, 0.04)
    y.lathe(
      'steel',
      [p.x - 0.5, p.y + 0.55, p.z],
      [1, 0, 0],
      [
        [0.12, 0],
        [0.32, 0.05],
        [0.34, 0.55],
        [0.12, 0.6],
        [0.12, 0.95],
      ],
      14
    )
    y.turn(
      'steel',
      p.x + 0.3,
      p.y + 0.15,
      p.z,
      [
        [0.24, 0],
        [0.24, 0.72],
        [0.3, 0.74],
        [0.3, 0.82],
        [0.12, 0.92],
        [0, 1.1],
      ],
      14
    )
    y.run(
      'steel',
      [
        [p.x - 0.2, p.y + 0.8, p.z],
        [p.x - 0.2, p.y + 1.5, p.z],
        [p.x - 0.2, p.y + 1.5, p.z + Math.sign(p.z) * 1.5],
      ],
      0.08,
      8
    )
  })
  valve(y, [p.x - 0.2, p.y + 1.22, p.z - Math.sign(p.z) * 0.3], [0, 0, -Math.sign(p.z)], 0.13)
}
const switchboard: Maker = (y, p) => {
  const s = p.z < 0 ? 1 : -1,
    f = p.z + (s * p.d) / 2
  y.paint(0x5e665f, 0.5, () => y.box('steel', p.x, p.y, p.z, p.w, p.h, p.d, 0.03))
  y.paint(0x1c1b1a, 1, () => {
    for (let i = 0; i < 4; i++)
      y.box('enamel', p.x - 1.65 + i * 1.1, p.y + 0.75, f + s * 0.015, 1, 1.15, 0.05, 0.01)
  })
  for (let i = 0; i < 4; i++) {
    const x = p.x - 1.65 + i * 1.1
    gauges(y, [x, p.y + 1.62, f + s * 0.04], [0, 0, s], 2, 0.13)
    y.paint(0x8a6231, 0, () => {
      for (const u of [-0.24, 0, 0.24]) {
        // Knife switches, left where the last hand put them.
        const up = chance(i, u) > 0.5 ? 0.16 : -0.13
        y.box('brass', x + u, p.y + 1.02, f + s * 0.05, 0.07, 0.22, 0.03)
        y.pipe('brass', [x + u, p.y + 1.12, f + s * 0.06], [x + u, p.y + 1.12 + up, f + s * 0.2], 0.013, 5)
      }
    })
  }
  decal(y, 'danger', [p.x + 2.02, p.y + 0.42, f + s * 0.012], [0, 0, s], 0.44, 0.25)
}
const bench: Maker = (y, p) => {
  y.paint(0x6e5a40, 0.06, () => {
    y.box('wood', p.x, p.y + p.h - 0.09, p.z, p.w, 0.09, p.d, 0.012)
    y.box('wood', p.x, p.y + 0.18, p.z, p.w - 0.2, 0.05, p.d - 0.12)
  })
  y.paint(hue.engine, 0.3, () => {
    for (const e of [-1.35, 0, 1.35]) y.box('steel', p.x + e, p.y, p.z, 0.08, p.h - 0.09, p.d - 0.08)
    // A vice, and tools rusted to their shadows on the board behind.
    y.box('steel', p.x - 1.1, p.y + p.h, p.z - 0.2, 0.24, 0.2, 0.3, 0.03)
    y.box('steel', p.x - 1.1, p.y + p.h + 0.05, p.z - 0.44, 0.2, 0.15, 0.09, 0.02)
    y.pipe(
      'steel',
      [p.x - 1.28, p.y + p.h + 0.08, p.z - 0.52],
      [p.x - 0.92, p.y + p.h + 0.08, p.z - 0.52],
      0.012,
      5
    )
  })
  y.paint(0x51432f, 0.1, () => y.box('wood', p.x, p.y + p.h + 0.35, p.z + p.d / 2 + 0.04, p.w, 0.8, 0.04))
  y.paint(hue.black, 0.05, () => {
    for (let i = 0; i < 8; i++) {
      const x = p.x - 1.2 + i * 0.34,
        l = 0.22 + 0.3 * chance(i, 2),
        z = p.z + p.d / 2 + 0.005
      if (i === 4) continue
      y.beam('steel', [x, p.y + p.h + 1.05, z], [x, p.y + p.h + 1.05 - l, z], 0.045, 0.02)
      y.hoop('steel', [x, p.y + p.h + 1.05 - l, z], [0, 0, 1], 0.045, 0.014, 10, 4)
    }
  })
}
export const crate: Maker = (y, p) => {
  const w = p.w - 0.06,
    d = p.d - 0.06
  y.paint(0x7a6446, 0.05, () => {
    const lift = p.y < 0 ? -0.3 : 0
    y.box('wood', p.x, p.y + lift, p.z, w - 0.05, p.h - lift, d - 0.05, 0.01)
    for (const s of [-1, 1]) {
      for (const v of [0.02, 0.5, 0.92]) {
        y.box('wood', p.x, p.y + lift + (p.h - lift - 0.1) * v, p.z + (s * d) / 2, w, 0.1, 0.05, 0.008)
        y.box('wood', p.x + (s * w) / 2, p.y + lift + (p.h - lift - 0.1) * v, p.z, 0.05, 0.1, d, 0.008)
      }
    }
  })
}
const reel: Maker = (y, p) => {
  y.paint(0x7a6446, 0.05, () => {
    for (const v of [0, p.h - 0.07])
      y.turn(
        'wood',
        p.x,
        p.y + v,
        p.z,
        [
          [0.04, 0],
          [0.58, 0],
          [0.58, 0.07],
          [0, 0.07],
        ],
        20
      )
  })
  y.paint(0x3a3230, 1, () =>
    y.turn(
      'plain',
      p.x,
      p.y + 0.07,
      p.z,
      Array.from({ length: 15 }, (_, i): Flat => [0.4 + (i % 2) * 0.015, (i * (p.h - 0.14)) / 14]),
      18,
      true
    )
  )
}
const makers: Partial<Record<Kind, Maker>> = { engine, boiler, pump, switchboard, bench, crate, reel }
const zoneOf = (p: Piece) => (p.x > bulkheads.hold ? 'hold' : p.x > bulkheads.engine ? 'boilers' : 'engine')

export function* machinery(ship: Ship) {
  for (const p of pieces) {
    const make = makers[p.kind]
    if (!make) continue
    make(ship.part(zoneOf(p)), p, ship)
    yield
  }
  pipework(ship)
  yield
  hold(ship)
  yield
  water(ship)
  yield
}
/** Pipes, ducts and cable trays along the sides of the machinery spaces. */
function pipework(ship: Ship) {
  const e = ship.part('engine'),
    b = ship.part('boilers')
  const run = (y: Yard, colour: number, cover: number, r: number, pts: V[], flange = 2.2) => {
    y.paint(colour, cover, () => {
      y.run('steel', pts, r, 8)
      for (let i = 1; i < pts.length; i++) {
        const [p, q] = [pts[i - 1], pts[i]]
        const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
        for (let k = 1; k * flange < l; k++) {
          const at = (t: number): V => [
            p[0] + (q[0] - p[0]) * t,
            p[1] + (q[1] - p[1]) * t,
            p[2] + (q[2] - p[2]) * t,
          ]
          y.pipe('steel', at((k * flange - 0.035) / l), at((k * flange + 0.035) / l), r * 1.6, 10)
        }
      }
    })
  }
  for (const s of [-1, 1]) {
    run(e, hue.engine, 0.4, 0.1, [
      [-16.9, 2.6, s * 7.7],
      [-1.1, 2.6, s * 7.7],
    ])
    run(e, hue.red, 0.36, 0.065, [
      [-16.9, 2.95, s * 7.75],
      [-6, 2.95, s * 7.75],
      [-6, 5.6, s * 7.7],
    ])
    run(e, 0x3f6170, 0.4, 0.13, [
      [-16.9, 5.35, s * 6.9],
      [-1.1, 5.35, s * 6.9],
    ])
    run(e, hue.yellow, 0.4, 0.045, [
      [-16.9, 5.1, s * 6.6],
      [-9, 5.1, s * 6.6],
      [-9, 1.1, s * 7.4],
    ])
    run(b, 0x3f6170, 0.4, 0.13, [
      [-0.9, 5.35, s * 6.9],
      [9.9, 5.35, s * 6.9],
    ])
    run(b, hue.engine, 0.3, 0.1, [
      [-0.9, 0.5, s * 6.9],
      [9.9, 0.5, s * 6.9],
    ])
    run(b, hue.red, 0.36, 0.065, [
      [-0.9, 2.95, s * 7.7],
      [7.8, 2.95, s * 7.7],
      [7.8, 5.9, s * 7.6],
    ])
    valve(e, [-8.2, 2.6, s * 7.42], [0, 0, -s], 0.2)
    valve(e, [-3.4, 1.7, s * 7.1], [0, 0, -s], 0.24, hue.yellow)
    valve(b, [7.8, 2.4, s * 7.35], [0, 0, -s], 0.17)
  }
  // The shaft, running aft from the flywheel to a stuffing box.
  e.paint(0x5a534c, 0.05, () => e.pipe('steel', [-13.2, 0.55, 0], [-17, 0.55, 0], 0.2, 14))
  // Dead lamps in their cages.
  for (const [y, x, h, z] of [
    [e, -14, 5.2, 4.2],
    [e, -6, 5.2, 4.2],
    [e, -10, 5.2, -5],
    [b, 0.4, 5.4, 0],
    [b, 7.6, 5.4, 0],
    [ship.part('hold'), 26, 5.7, 0],
  ] as const)
    lamp(y, [x, h, z])
  b.paint(0x1c1916, 1, () => {
    // Coal never got here, but soot did.
    for (const s of [-1, 1]) decal(b, 'drip', [6.9, 0.97, s * 3.1], [0, 1, 0], 2.4, 3, 0.9)
  })
  // Shovel and slice bar against the bulkhead.
  b.paint(0x5a4a38, 0.05, () => {
    b.beam('wood', [9.8, 0.95, 1.4], [9.9, 2.15, 1.3], 0.04, 0.04)
    b.box('steel', 9.78, 0.95, 1.42, 0.05, 0.34, 0.28, 0.01)
  })
}
/** A bulkhead lamp, hanging down, its bulb long gone home with somebody. */
export function lamp(y: Yard, at: V) {
  y.paint(hue.white, 0.4, () =>
    y.turn(
      'steel',
      at[0],
      at[1],
      at[2],
      [
        [0.13, 0],
        [0.13, 0.05],
        [0.07, 0.12],
        [0.03, 0.3],
      ],
      10
    )
  )
  y.paint(0x6f7f7a, 1, () =>
    y.turn(
      'glass',
      at[0],
      at[1] - 0.17,
      at[2],
      [
        [0, 0],
        [0.06, 0.02],
        [0.08, 0.09],
        [0.075, 0.17],
      ],
      10,
      true
    )
  )
  y.paint(hue.black, 0.1, () => {
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2
      y.run(
        'steel',
        [
          [at[0] + cos(a) * 0.1, at[1], at[2] + sin(a) * 0.1],
          [at[0] + cos(a) * 0.11, at[1] - 0.13, at[2] + sin(a) * 0.11],
          [at[0], at[1] - 0.2, at[2]],
        ],
        0.007,
        4
      )
    }
  })
}
/** Nets, floats and scrap in hold number three. */
function hold(ship: Ship) {
  const y = ship.part('hold')
  net(y, [
    [21.36, 3.05, -4.4],
    [21.5, 3.12, -0.6],
    [21.7, 0.1, -0.2],
    [22.4, -0.1, -4.8],
  ])
  net(y, [
    [26.4, 5.4, -4.9],
    [29.2, 5.4, -4.4],
    [29.2, 3.35, -5.2],
    [26, 3.3, -6],
  ])
  for (let i = 0; i < 16; i++) {
    const on = i < 9
    const x = on ? 21.6 + chance(i, 1) * 3.4 : 24.4 + chance(i, 1) * 2.6,
      z = on ? -1 - chance(i, 2) * 5.6 : -5 - chance(i, 2) * 1.6
    const h = on ? bedAt(x, z) : level.tween
    y.paint([0xb25a26, 0x9a8a62, 0x3d5c62][i % 3], 1, () =>
      y.lathe(
        'plain',
        [x, h + 0.07, z],
        [chance(i, 5) - 0.5, 0.2, chance(i, 6) - 0.5],
        [
          [0, -0.09],
          [0.07, -0.06],
          [0.09, 0],
          [0.07, 0.06],
          [0, 0.09],
        ],
        10,
        true
      )
    )
  }
  // A plate that came down with the hatch, and beams across the water.
  y.paint(hue.indoor, 0.12, () => {
    y.within(tilted(17.6, -0.25, -4.6, 0.5, 0.22), () => y.box('steel', 0, 0, 0, 3.1, 0.03, 1.6))
    y.beam('steel', [12.6, -0.4, 3.2], [16.4, 0.7, 4.4], 0.2, 0.3)
    y.beam('steel', [13.6, -0.3, 1.2], [18.6, 0.05, 2.6], 0.16, 0.24)
  })
  y.paint(0x7a6446, 0.04, () => {
    for (let i = 0; i < 8; i++) {
      const x = 12.4 + chance(i, 21) * 14,
        z = (chance(i, 22) - 0.6) * 9,
        a = chance(i, 23) * 3
      const h = max(bedAt(x, z), 0.16) + 0.03
      y.beam(
        'wood',
        [x - cos(a) * 0.9, h, z - sin(a) * 0.9],
        [x + cos(a) * 0.9, h + 0.05, z + sin(a) * 0.9],
        0.2,
        0.04
      )
    }
    for (let i = 0; i < 5; i++)
      y.box('wood', 25.4 + 0.3 * i, level.tween, 1.4 + 0.08 * i, 0.22, 0.035 * (i + 1), 1.9)
  })
  // Refrigeration coils along the forward bulkhead.
  y.paint(hue.white, 0.3, () => {
    for (let i = 0; i < 7; i++)
      for (const [a, b] of [
        [-6.4, -1.2],
        [3.2, 6.8],
      ])
        y.pipe('steel', [29.82, 3.6 + i * 0.28, a], [29.82, 3.6 + i * 0.28, b], 0.035, 6)
    for (const z of [-6.4, -1.2, 3.2, 6.8]) y.pipe('steel', [29.8, 3.5, z], [29.8, 5.4, z], 0.05, 6)
  })
  decal(y, 'chalk', [29.93, 4.7, 1.3], [-1, 0, 0], 2.2, 1.65, 1, 0.03)
  decal(y, 'spray2', [10.07, 3.2, 1.6], [1, 0, 0], 3, 1.15, 0.9)
}
const tilted = (x: number, y: number, z: number, yaw: number, lean: number) =>
  new T.Matrix4().makeRotationFromEuler(new T.Euler(lean, yaw, lean * 0.7)).setPosition(x, y, z)
/** Netting drawn as cords, sagging between four corners. */
function net(y: Yard, [a, b, c, d]: readonly V[]) {
  const n = 9,
    m = 7
  const at = (u: number, v: number): V => {
    const mix = (i: 0 | 1 | 2) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v
    const bag = sin(PI * u) * sin(PI * v)
    return [mix(0) + 0.24 * bag, mix(1) - 0.3 * bag, mix(2) + 0.06 * sin(u * 17 + v * 9)]
  }
  y.paint(0x4c6660, 1, () => {
    for (let i = 0; i <= n; i++)
      for (let j = 0; j < m; j++) {
        const s = j % 2 ? 1 : -1
        const u = i / n
        for (const e of [-1, 1]) {
          const p = at(min(1, max(0, u + (s * e * 0.5) / n / 1)), j / m),
            q = at(u, (j + 1) / m)
          y.pipe(
            'plain',
            j % 2 ? at(u, j / m) : p,
            j % 2 ? at(min(1, max(0, u + (e * 0.5) / n)), (j + 1) / m) : q,
            0.006,
            3
          )
        }
      }
    y.run(
      'plain',
      Array.from({ length: 8 }, (_, i) => at(i / 7, 0)),
      0.014,
      4
    )
  })
}
/** Still black water between her plates, level with the world rather than
 * with her decks. */
function water(ship: Ship) {
  for (const [zone, x0, x1] of [
    ['engine', bulkheads.stern, bulkheads.engine],
    ['boilers', bulkheads.engine, bulkheads.hold],
    ['hold', bulkheads.hold, bulkheads.fore],
  ] as const) {
    const y = ship.part(zone)
    const n = Math.ceil((x1 - x0) / 2)
    y.paint(0xffffff, 1, () =>
      y.sheetOf('bilge', n, 9, (u, v) => {
        const x = x0 + (x1 - x0) * u
        const w = beamAt(x, rowAt(x, bilge)) - 0.02
        const z = w * (1 - 2 * v)
        // Lifted until the tilted ship brings it back to level.
        return { p: [x, (bilge + z * sin(list)) / cos(list), z], n: [0, 1, 0], t: [x, -z] }
      })
    )
  }
}
