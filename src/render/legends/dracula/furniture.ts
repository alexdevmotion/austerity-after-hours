import * as T from 'three'
import type { Flame, Kind, Piece } from '../../../legends/dracula/plan.ts'
import { chair as plasticChair } from './castle.ts'
import { grainAt, type Mason, type V } from './mason.ts'
import type { Shade } from './rooms.ts'

const { PI, sin, cos, max, min, floor } = Math
type Flat = readonly [number, number]
export type Sketch = { m: Mason; shade: Shade }
const red: V = [0.62, 0.075, 0.07],
  white: V = [1.35, 1.32, 1.24],
  dark: V = [0.12, 0.11, 0.1]
const square: Flat[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]
const lying = (x: number, y: number, z: number) => new T.Matrix4().makeRotationZ(PI / 2).setPosition(x, y, z)

export const pictureGrid = { columns: 4, rows: 4 } as const
/** A gilt frame round one cell of the picture atlas, hung facing +Z. */
export function picture(m: Mason, n: number, w: number, h: number, frame = 0.13) {
  const { columns, rows } = pictureGrid
  const u = (n % columns) / columns,
    v = 1 - (floor(n / columns) + 1) / rows
  m.face(
    'pictures',
    [
      [-w / 2, -h / 2, 0.05],
      [w / 2, -h / 2, 0.05],
      [w / 2, h / 2, 0.05],
      [-w / 2, h / 2, 0.05],
    ],
    square.map(([a, b]) => [u + (a * 0.98 + 0.01) / columns, v + (b * 0.98 + 0.01) / rows])
  )
  const x = w / 2 + frame / 2 - 0.02,
    y = h / 2 + frame / 2 - 0.02
  for (const s of [-1, 1]) {
    m.beam('gilt', [-x - frame / 2, s * y, 0.05], [x + frame / 2, s * y, 0.05], 0.1, frame, 0.035)
    m.beam('gilt', [s * x, -y, 0.05], [s * x, y, 0.05], frame, 0.1, 0.035)
  }
}
export function rug(m: Mason, w: number, d: number) {
  m.face(
    'rug',
    [
      [-w / 2, 0, d / 2],
      [w / 2, 0, d / 2],
      [w / 2, 0, -d / 2],
      [-w / 2, 0, -d / 2],
    ],
    square
  )
}
/** Cloth that hangs in folds, `w` wide, from `y1` down to `y0`. */
export function drape(
  m: Mason,
  mat: string,
  w: number,
  y0: number,
  y1: number,
  deep: number,
  folds: number,
  slack = 0
) {
  const n = folds * 6
  m.sheetOf(mat, n, 5, (u, v) => {
    const a = u * folds * PI * 2,
      open = 1 - 0.35 * v
    const f = (t: number) => deep * open * (sin(t) + 0.32 * sin(t * 0.5 + 1.3))
    const slope = (deep * open * (cos(a) + 0.16 * cos(a * 0.5 + 1.3)) * folds * PI * 2) / w
    const l = Math.hypot(1, slope)
    return {
      p: [w * (u - 0.5), y0 + (y1 - y0) * v - slack * sin(PI * u) * v, f(a)],
      n: [-slope / l, 0, 1 / l],
      t: [u * w, v * (y1 - y0)],
    }
  })
}
function legs(m: Mason, w: number, d: number, h: number, r = 0.045) {
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      m.turn(
        'wood',
        x * (w / 2 - r * 1.6),
        0,
        z * (d / 2 - r * 1.6),
        [
          [r * 0.7, 0],
          [r * 1.1, 0.06],
          [r * 0.7, 0.14],
          [r * 1.2, h * 0.55],
          [r * 0.8, h * 0.72],
          [r * 1.25, h - 0.02],
        ],
        7,
        true
      )
}
/** Panelled door or drawer front, raised out of a carcass. */
const panel = (m: Mason, x: number, y: number, z: number, w: number, h: number, knob = true) => {
  m.box('wood', x, y, z, w, h, 0.03, 0.012, { back: true })
  m.box('wood', x, y + 0.045, z + 0.018, max(0.04, w - 0.12), max(0.03, h - 0.09), 0.02, 0.01, { back: true })
  if (knob)
    m.turn(
      'brass',
      x + w * 0.36,
      y + h / 2,
      z + 0.05,
      [
        [0.014, -0.014],
        [0.018, 0],
        [0.004, 0.016],
      ],
      6,
      true
    )
}
/** A plait from Copalnic, seven heads. */
export function garlic(m: Mason, k = 1) {
  m.beam('rope', [0, 0.06, 0], [0, -0.24, 0], 0.012, 0.012, 0.004)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = i === 6 ? 0 : 0.026 * k
    m.dyed(i % 3 ? [1.35, 1.35, 1.35] : [1.32, 1.26, 1.24], () =>
      m.turn(
        'plaster',
        r * sin(a),
        -0.05 - 0.03 * i,
        r * cos(a),
        [
          [0.006 * k, -0.018],
          [0.024 * k, -0.012],
          [0.028 * k, 0.002],
          [0.017 * k, 0.02],
          [0.004 * k, 0.034],
        ],
        8,
        true
      )
    )
  }
}
/** A tumbler, upside down on the bar or not. */
export function glassware(m: Mason, x: number, y: number, z: number) {
  m.turn(
    'goblet',
    x,
    y,
    z,
    [
      [0.026, 0],
      [0.033, 0.1],
      [0.031, 0.1],
    ],
    12
  )
}
export function chair(m: Mason, x: number, z: number, yaw: number) {
  hallChair(m, x, z, yaw, [0.55, 0.42, 0.3])
}
function hallChair(m: Mason, x: number, z: number, yaw: number, seat: V = red) {
  m.at(x, 0, z, yaw, () => {
    legs(m, 0.46, 0.46, 0.45, 0.03)
    m.dyed(seat, () => m.box('cloth', 0, 0.43, 0, 0.46, 0.07, 0.44, 0.025))
    for (const s of [-1, 1]) m.beam('wood', [s * 0.2, 0.42, -0.2], [s * 0.2, 1.22, -0.27], 0.045, 0.045, 0.01)
    m.beam('wood', [-0.24, 1.2, -0.27], [0.24, 1.2, -0.27], 0.05, 0.12, 0.02)
    m.dyed(seat, () =>
      m.within(new T.Matrix4().makeRotationX(-0.09).setPosition(0, 0.62, -0.225), () =>
        m.box('cloth', 0, 0, 0, 0.34, 0.5, 0.04, 0.015)
      )
    )
  })
}
/** Candlestick with its candle; `y` is the height of the flame. */
export function candle(m: Mason, x: number, y: number, z: number, base: number) {
  const h = y - 0.05 - base,
    wax = min(0.2, h * 0.5)
  const stem = h - wax
  m.turn(
    'stick',
    x,
    base,
    z,
    [
      [0.075, 0],
      [0.075, 0.012],
      [0.022, 0.03],
      [0.016, stem * 0.45],
      [0.03, stem * 0.55],
      [0.014, stem * 0.7],
      [0.042, stem - 0.012],
      [0.042, stem],
    ],
    9,
    true
  )
  m.turn(
    'wax',
    x,
    base + stem,
    z,
    [
      [0.017, 0],
      [0.016, wax - 0.012],
      [0.009, wax],
      [0.002, wax - 0.004],
    ],
    7,
    true
  )
  m.turn(
    'iron',
    x,
    y - 0.052,
    z,
    [
      [0.0022, 0],
      [0.0022, 0.018],
    ],
    4
  )
}
/** What holds a flame up: a stick on whatever is under it, a bracket on
 * the wall beside it, or a lantern on a hook. */
export function holder(m: Mason, f: Flame, top: number, wall?: number) {
  if (f.kind === 'fire') return
  if (f.kind === 'lantern') {
    m.at(f.x, f.y - 0.13, f.z, 0.4, () => {
      m.box('iron', 0, -0.04, 0, 0.2, 0.035, 0.2, 0.01)
      m.box('iron', 0, 0.26, 0, 0.2, 0.03, 0.2, 0.01)
      m.cone(0, 0.29, 0, 0.13, 0.12, 4, 0.01, 'iron')
      for (const a of [0, 1, 2, 3])
        m.beam(
          'iron',
          [cos((a * PI) / 2 + PI / 4) * 0.125, -0.02, sin((a * PI) / 2 + PI / 4) * 0.125],
          [cos((a * PI) / 2 + PI / 4) * 0.125, 0.27, sin((a * PI) / 2 + PI / 4) * 0.125],
          0.014
        )
      m.turn(
        'wax',
        0,
        0,
        0,
        [
          [0.024, 0],
          [0.022, 0.075],
          [0.004, 0.08],
        ],
        7,
        true
      )
      m.beam('iron', [0, 0.4, 0], [0, 0.62, 0], 0.012)
    })
    return
  }
  if (wall === undefined) return candle(m, f.x, f.y, f.z, top)
  // A sconce: plate, arm, pan.
  m.at(f.x, f.y, f.z, wall, () => {
    m.box('iron', 0, -0.42, -0.3, 0.13, 0.34, 0.03, 0.02)
    m.beam('iron', [0, -0.34, -0.3], [0, -0.22, 0], 0.025)
    m.turn(
      'iron',
      0,
      -0.22,
      0,
      [
        [0.012, 0],
        [0.07, 0.02],
        [0.075, 0.04],
      ],
      9,
      true
    )
    m.turn(
      'wax',
      0,
      -0.19,
      0,
      [
        [0.021, 0],
        [0.02, 0.13],
        [0.01, 0.14],
        [0.002, 0.136],
      ],
      7,
      true
    )
  })
}

function hearth(m: Mason) {
  for (const s of [-1, 1]) {
    m.box('ashlar', s * 1.5, 0, 0.05, 0.6, 1.9, 0.8, 0.05, { back: true })
    m.box('ashlar', s * 1.5, 1.9, 0.1, 0.72, 0.22, 0.98, 0.06, { back: true })
    m.turn(
      'ashlar',
      s * 1.5,
      0,
      0.48,
      [
        [0.17, 0],
        [0.17, 0.14],
        [0.11, 0.2],
        [0.11, 1.68],
        [0.18, 1.88],
      ],
      9
    )
  }
  m.box('ashlar', 0, 2.12, 0.08, 3.9, 0.44, 0.98, 0.07, { back: true })
  // The hood narrows into the wall under the gallery.
  const hood: [V, V, V, V][] = [
    [
      [-1.8, 2.56, 0.5],
      [1.8, 2.56, 0.5],
      [1.05, 4.6, -0.1],
      [-1.05, 4.6, -0.1],
    ],
    [
      [1.8, 2.56, 0.5],
      [1.8, 2.56, -0.45],
      [1.05, 4.6, -0.45],
      [1.05, 4.6, -0.1],
    ],
    [
      [-1.8, 2.56, -0.45],
      [-1.8, 2.56, 0.5],
      [-1.05, 4.6, -0.1],
      [-1.05, 4.6, -0.45],
    ],
  ]
  for (const q of hood) m.patch('ashlar', ...q, 0.8)
  m.at(0, 3.45, 0.285, 0, () =>
    m.within(new T.Matrix4().makeRotationX(-0.28), () =>
      m.face(
        'crest',
        [
          [-0.52, -0.6, 0.06],
          [0.52, -0.6, 0.06],
          [0.52, 0.76, 0.06],
          [-0.52, 0.76, 0.06],
        ],
        square
      )
    )
  )
  m.face('soot', [
    [-1.2, 0.02, -0.4],
    [1.2, 0.02, -0.4],
    [1.2, 2.12, -0.4],
    [-1.2, 2.12, -0.4],
  ])
  m.face('soot', [
    [-1.2, 0.03, 0.44],
    [1.2, 0.03, 0.44],
    [1.2, 0.03, -0.4],
    [-1.2, 0.03, -0.4],
  ])
  for (const s of [-1, 1]) {
    m.face('soot', [
      [s * 1.2, 0, s * -0.4 + 0.02],
      [s * 1.2, 0, s * 0.42 + 0.02],
      [s * 1.2, 2.12, s * 0.42 + 0.02],
      [s * 1.2, 2.12, s * -0.4 + 0.02],
    ])
    m.turn(
      'iron',
      s * 0.55,
      0,
      0.32,
      [
        [0.05, 0],
        [0.025, 0.1],
        [0.022, 0.42],
        [0.055, 0.48],
        [0.05, 0.56],
        [0.01, 0.6],
      ],
      8,
      true
    )
    m.beam('iron', [s * 0.55, 0.15, 0.32], [s * 0.55, 0.15, -0.3], 0.03)
  }
  const logs: [V, V, number][] = [
    [[-0.75, 0.24, 0.05], [0.7, 0.24, 0.02], 0.1],
    [[-0.6, 0.24, -0.2], [0.8, 0.26, -0.18], 0.11],
    [[-0.55, 0.42, -0.1], [0.6, 0.4, -0.04], 0.09],
    [[-0.3, 0.52, 0.12], [0.35, 0.36, -0.26], 0.07],
  ]
  for (const [a, b, r] of logs) {
    const from = new T.Vector3(...a),
      dir = new T.Vector3(...b).sub(from),
      len = dir.length()
    m.within(
      new T.Matrix4()
        .makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()))
        .setPosition(from),
      () =>
        m.dyed([0.35, 0.3, 0.28], () =>
          m.turn(
            'bark',
            0,
            0,
            0,
            [
              [0.01, 0],
              [r, 0.01],
              [r * 0.94, len],
              [0.01, len + 0.01],
            ],
            8
          )
        )
    )
  }
  for (let i = 0; i < 22; i++) {
    const k = grainAt(i * 3, 1, 1),
      q = grainAt(1, i * 5, 2)
    m.box('ember', (k - 0.5) * 1.3, 0.05 + 0.1 * q, (q - 0.55) * 0.5, 0.1, 0.05 + 0.05 * k, 0.09, 0.015)
  }
  // Mantel: a clock that stopped, and two bottles of mineral water.
  m.box('wood', -0.1, 2.56, 0.44, 0.34, 0.4, 0.16, 0.04)
  m.turnFace('dialback', -0.1, 2.78, 0.53, 0.11, 0, false, 16)
  for (const x of [0.6, 0.76])
    m.turn(
      'bottle',
      x,
      2.56,
      0.44,
      [
        [0.04, 0],
        [0.042, 0.17],
        [0.016, 0.25],
        [0.017, 0.31],
      ],
      8,
      true
    )
}
function counter(m: Mason, w: number, d: number, h: number) {
  m.box('wood', 0, 0, 0, w, 0.12, d - 0.04, 0.02)
  m.box('wood', 0, 0.12, -0.03, w - 0.06, h - 0.19, d - 0.1, 0.015)
  const n = 5
  for (let i = 0; i < n; i++)
    panel(m, -w / 2 + (w * (i + 0.5)) / n, 0.2, d / 2 - 0.06, w / n - 0.12, h - 0.4, false)
  m.dyed([0.23, 0.3, 0.26], () => m.box('polish', 0, h - 0.07, 0, w + 0.1, 0.07, d + 0.12, 0.02))
  // The register, open at October, with its pen; the bell; the stamp.
  m.at(0.35, h, 0.06, -0.12 + PI, () => {
    m.box('leather', 0, 0, 0, 0.86, 0.02, 0.56, 0.006)
    for (const s of [-1, 1])
      m.sheetOf('page', 6, 1, (u, v) => {
        const x = s * 0.4 * (s > 0 ? u : 1 - u),
          y = 0.03 + 0.035 * sin(Math.min(1, Math.abs(x) / 0.4 + 0.12) * PI)
        return { p: [x, y, 0.25 - 0.5 * v], n: [0, 1, 0], t: [Math.abs(x) / 0.42, v] }
      })
    m.beam('leather', [0.1, 0.085, 0.1], [0.3, 0.09, -0.04], 0.012)
  })
  m.turn(
    'brass',
    -0.62,
    h,
    0.14,
    [
      [0.075, 0],
      [0.075, 0.012],
      [0.062, 0.02],
      [0.05, 0.05],
      [0.012, 0.062],
      [0.012, 0.08],
      [0.02, 0.09],
      [0.002, 0.1],
    ],
    12,
    true
  )
  m.turn(
    'wood',
    0.98,
    h,
    0.12,
    [
      [0.026, 0],
      [0.026, 0.02],
      [0.012, 0.03],
      [0.022, 0.08],
      [0.004, 0.1],
    ],
    8,
    true
  )
  // Bakelite telephone. It rings only from Bucharest.
  m.dyed(dark, () => {
    m.box('polish', 1.4, h, -0.06, 0.24, 0.09, 0.2, 0.035)
    m.beam('polish', [1.25, h + 0.13, -0.06], [1.55, h + 0.13, -0.06], 0.045, 0.045, 0.016)
    for (const s of [-1, 1]) m.box('polish', 1.4 + s * 0.14, h + 0.08, -0.06, 0.06, 0.055, 0.07, 0.018)
    m.turnFace('enamel', 1.4, h + 0.06, 0.045, 0.045, 0.01, false, 12)
  })
  m.at(-1.2, h, 0.1, 0.1, () => {
    m.box('wood', 0, 0, 0, 0.56, 0.025, 0.09, 0.008)
    m.face(
      'deskplate',
      [
        [-0.27, 0.025, 0.02],
        [0.27, 0.025, 0.02],
        [0.27, 0.155, -0.02],
        [-0.27, 0.155, -0.02],
      ],
      square
    )
  })
  // His stool, and a string bag on its hook.
  m.turn(
    'wood',
    -0.5,
    0,
    -0.95,
    [
      [0.2, 0],
      [0.05, 0.02],
      [0.03, 0.05],
      [0.03, 0.66],
      [0.19, 0.68],
      [0.19, 0.73],
      [0.02, 0.74],
    ],
    12
  )
}
/** Twelve hooks and twelve wooden pears. Room 4 is out. */
export function keyRack(m: Mason) {
  m.box('wood', 0, 0, 0.02, 2.3, 1.05, 0.05, 0.02, { back: true })
  m.box('wood', 0, 1.05, 0.05, 2.46, 0.09, 0.14, 0.03, { back: true })
  for (let i = 0; i < 12; i++) {
    const x = -0.95 + (i % 6) * 0.38,
      y = i < 6 ? 0.62 : 0.14
    m.box('brass', x, y + 0.27, 0.05, 0.11, 0.07, 0.012, 0.004)
    m.turn(
      'brass',
      x,
      y + 0.24,
      0.075,
      [
        [0.008, 0],
        [0.012, 0.016],
      ],
      5
    )
    if (i === 3) continue
    m.beam('brass', [x, y + 0.24, 0.07], [x + 0.01, y + 0.11, 0.065], 0.014)
    m.dyed(i % 2 ? [1.2, 0.5, 0.3] : [1.3, 0.72, 0.35], () =>
      m.turn(
        'polish',
        x + 0.01,
        y,
        0.07,
        [
          [0.006, 0],
          [0.034, 0.03],
          [0.03, 0.06],
          [0.01, 0.115],
        ],
        8,
        true
      )
    )
  }
}
/** Axe, beak and spike on an ash pole. */
function halberd(m: Mason, x: number, z: number) {
  m.beam('stick', [x, 0, z], [x, 2.02, z], 0.03, 0.03, 0.01)
  m.box('brass', x, 1.7, z, 0.042, 0.03, 0.042)
  m.box('steel', x, 1.74, z, 0.04, 0.34, 0.04, 0.008)
  m.cone(x, 2.08, z, 0.022, 0.36, 4, 0.01, 'steel')
  const inner = (t: number): V => [x + 0.018 + 0.05 * sin(PI * t) ** 0.5, 1.82 + 0.17 * t, z]
  const outer = (t: number): V => [x + 0.15 + 0.045 * sin(PI * t), 1.735 + 0.34 * t, z]
  const n = 7
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n]
      const thick = (p: V, d: number): V => [p[0], p[1], p[2] + s * d]
      const quad = [thick(inner(a), 0.009), thick(outer(a), 0.001), thick(outer(b), 0.001), thick(inner(b), 0.009)]
      m.face('steel', s > 0 ? quad : quad.reverse())
      const beak = [
        [x - 0.018, 1.85, z + s * 0.008],
        [x - 0.018, 1.96, z + s * 0.008],
        [x - 0.16, 1.86, z],
      ] as V[]
      if (!i) m.face('steel', s < 0 ? beak : beak.reverse())
    }
}
function armour(m: Mason, seed: number) {
  m.box('wood', 0, 0, 0, 0.78, 0.16, 0.78, 0.04)
  m.at(0, 0.16, 0, (grainAt(seed, 2, 2) - 0.5) * 0.3, () => {
    const s = 'steel'
    for (const x of [-0.13, 0.13]) {
      m.box(s, x, 0, 0.05, 0.12, 0.09, 0.3, 0.04)
      m.turn(
        s,
        x,
        0.07,
        0,
        [
          [0.052, 0],
          [0.066, 0.12],
          [0.07, 0.26],
          [0.05, 0.4],
          [0.076, 0.44],
          [0.076, 0.52],
          [0.06, 0.55],
          [0.088, 0.74],
          [0.096, 0.86],
        ],
        9,
        true
      )
    }
    m.turn(
      s,
      0,
      0.82,
      0,
      [
        [0.23, 0],
        [0.215, 0.03],
        [0.2, 0.1],
        [0.19, 0.11],
        [0.165, 0.18],
        [0.17, 0.22],
        [0.205, 0.36],
        [0.21, 0.46],
        [0.17, 0.57],
        [0.085, 0.62],
        [0.085, 0.66],
      ],
      14,
      true
    )
    for (const x of [-1, 1]) {
      m.at(x * 0.265, 1.32, 0, 0, () => {
        m.turn(
          s,
          0,
          -0.1,
          0,
          [
            [0.105, 0],
            [0.11, 0.05],
            [0.08, 0.13],
            [0.01, 0.16],
          ],
          10,
          true
        )
        m.beam(s, [0, -0.06, 0], [x * 0.03, -0.32, 0.02], 0.09, 0.09, 0.03)
        m.beam(s, [x * 0.03, -0.34, 0.02], [x > 0 ? 0.02 : 0, -0.52, 0.2], 0.078, 0.078, 0.03)
        m.box(s, x > 0 ? 0.02 : 0, -0.58, 0.23, 0.09, 0.1, 0.09, 0.03)
      })
    }
    // Sallet with a visor nobody has looked out of for a while.
    m.turn(
      s,
      0,
      1.47,
      0,
      [
        [0.095, 0],
        [0.115, 0.05],
        [0.125, 0.14],
        [0.115, 0.22],
        [0.07, 0.29],
        [0.01, 0.32],
      ],
      12,
      true
    )
    m.box('void', 0, 1.62, 0.108, 0.16, 0.014, 0.03)
    m.beam(s, [0, 1.5, 0.12], [0, 1.6, 0.16], 0.12, 0.03, 0.012)
    m.beam(s, [0, 1.76, -0.1], [0, 1.795, 0.06], 0.012, 0.06, 0.005)
    halberd(m, 0.285, 0.23)
  })
}
function bookcase(m: Mason, w: number, d: number, h: number) {
  const n = max(1, Math.round(w / 1.2)),
    bay = w / n
  m.box('wood', 0, 0, -d / 2 + 0.02, w, h, 0.03)
  m.box('wood', 0, 0, 0.01, w, 0.14, d + 0.02, 0.02)
  m.box('wood', 0, h - 0.2, 0.02, w + 0.06, 0.2, d + 0.08, 0.05)
  for (let i = 0; i <= n; i++) m.box('wood', -w / 2 + bay * i, 0.12, 0.01, 0.07, h - 0.3, d, 0.015)
  const rows = 7
  for (let i = 0; i < n; i++)
    for (let k = 0; k < rows; k++) {
      const x = -w / 2 + bay * (i + 0.5),
        y = 0.14 + ((h - 0.36) * k) / rows,
        gap = (h - 0.36) / rows
      m.box('wood', x, y, 0, bay - 0.06, 0.028, d - 0.03, 0.006, { back: true })
      const q = grainAt(i * 7 + w, k * 3, 5)
      const tall = gap * (0.7 + 0.18 * q),
        filled = q > 0.82 ? 0.6 : 1
      const x0 = x - bay / 2 + 0.04,
        x1 = x0 + (bay - 0.08) * filled
      const u = floor(q * 9) / 9,
        row = (floor(q * 53) % 4) / 4
      const face: V[] = [
        [x0, y + 0.028, d / 2 - 0.13],
        [x1, y + 0.028, d / 2 - 0.13],
        [x1, y + 0.028 + tall, d / 2 - 0.13],
        [x0, y + 0.028 + tall, d / 2 - 0.13],
      ]
      m.face('books', face, [
        [u, row],
        [u + filled, row],
        [u + filled, row + 0.25],
        [u, row + 0.25],
      ])
      m.face('leather', [
        [x0, y + 0.028 + tall, d / 2 - 0.13],
        [x1, y + 0.028 + tall, d / 2 - 0.13],
        [x1, y + 0.028 + tall, -d / 2 + 0.05],
        [x0, y + 0.028 + tall, -d / 2 + 0.05],
      ])
      if (filled < 1)
        for (let b = 0; b < 3; b++)
          m.dyed(
            [
              [0.7, 0.2, 0.14],
              [0.2, 0.3, 0.24],
              [0.6, 0.5, 0.3],
            ][b] as unknown as V,
            () => m.box('leather', x1 + 0.2, y + 0.03 + b * 0.055, 0, 0.26 - b * 0.02, 0.05, 0.2, 0.008)
          )
    }
}
function desk(m: Mason, w: number, d: number, h: number) {
  for (const s of [-1, 1]) {
    m.box('wood', s * (w / 2 - 0.29), 0, 0, 0.56, h - 0.05, d - 0.1, 0.015)
    for (let i = 0; i < 3; i++) panel(m, s * (w / 2 - 0.29), 0.09 + i * 0.22, -d / 2 + 0.035, 0.48, 0.2, false)
    for (let i = 0; i < 3; i++) panel(m, s * (w / 2 - 0.29), 0.09 + i * 0.22, d / 2 - 0.05, 0.48, 0.2)
  }
  m.box('wood', 0, 0.3, -d / 2 + 0.1, w - 1, h - 0.36, 0.03)
  m.box('wood', 0, h - 0.06, 0, w, 0.06, d, 0.02)
  m.dyed([0.16, 0.3, 0.2], () => m.box('leather', 0, h, 0.05, 1.1, 0.006, 0.66, 0))
  for (let i = 0; i < 6; i++) {
    const k = grainAt(i, w, 3),
      q = grainAt(w, i, 9)
    m.at((k - 0.5) * (w - 0.5), h + 0.006 + i * 0.002, (q - 0.5) * 0.7, k * 2, () =>
      m.face(
        'page',
        [
          [-0.11, 0, 0.15],
          [0.11, 0, 0.15],
          [0.11, 0, -0.15],
          [-0.11, 0, -0.15],
        ],
        square
      )
    )
  }
  m.at(0.72, h, -0.2, 0.4, () => {
    for (let i = 0; i < 4; i++)
      m.dyed(
        [
          [0.65, 0.18, 0.14],
          [0.3, 0.34, 0.2],
          [0.5, 0.4, 0.24],
          [0.2, 0.22, 0.34],
        ][i] as unknown as V,
        () => m.box('leather', (i % 2) * 0.02, i * 0.05, 0, 0.3 - i * 0.015, 0.048, 0.22, 0.008)
      )
  })
  m.turn(
    'polish',
    -0.35,
    h,
    -0.22,
    [
      [0.04, 0],
      [0.045, 0.03],
      [0.02, 0.05],
    ],
    8,
    true
  )
}
function table(m: Mason, w: number) {
  m.turn(
    'wood',
    0,
    0,
    0,
    [
      [0.26, 0],
      [0.24, 0.04],
      [0.05, 0.09],
      [0.045, 0.7],
    ],
    10,
    true
  )
  m.dyed(white, () => {
    m.turn(
      'cloth',
      0,
      0.745,
      0,
      [
        [w * 0.56, 0],
        [0.01, 0.002],
      ],
      18
    )
    // The cloth falls in soft corners.
    m.sheetOf('cloth', 40, 2, (u, v) => {
      const a = PI * 2 * (1 - u),
        r = w * 0.56 + (1 - v) * (0.03 + 0.025 * sin(a * 9))
      return {
        p: [cos(a) * r, 0.745 - (1 - v) * (0.26 + 0.06 * cos(a * 4)), sin(a) * r],
        n: [cos(a), 0.12, sin(a)],
        t: [u * 3, v * 0.3],
      }
    })
  })
  place(m, 0.24, 0.748, 0.1)
  place(m, -0.26, 0.748, -0.06)
  m.turn(
    'bottle',
    0.02,
    0.748,
    -0.16,
    [
      [0.042, 0],
      [0.044, 0.2],
      [0.015, 0.28],
      [0.017, 0.33],
    ],
    9,
    true
  )
  hallChair(m, 0, 0.5, PI)
  hallChair(m, 0, -0.5, 0)
}
function place(m: Mason, x: number, y: number, z: number) {
  m.dyed(white, () =>
    m.turn(
      'polish',
      x,
      y,
      z,
      [
        [0.07, 0.002],
        [0.12, 0.018],
        [0.118, 0.022],
        [0.07, 0.008],
        [0.001, 0.007],
      ],
      14,
      true
    )
  )
  m.turn(
    'goblet',
    x + 0.16,
    y,
    z - 0.08,
    [
      [0.03, 0],
      [0.028, 0.004],
      [0.004, 0.012],
      [0.004, 0.07],
      [0.03, 0.1],
      [0.033, 0.15],
      [0.03, 0.15],
    ],
    9,
    true
  )
  m.beam('steel', [x + 0.15, y + 0.006, z - 0.02], [x + 0.15, y + 0.006, z + 0.12], 0.012, 0.004)
  m.beam('steel', [x - 0.15, y + 0.006, z - 0.06], [x - 0.15, y + 0.006, z + 0.12], 0.012, 0.004)
}
function banquet(m: Mason, w: number, d: number, h: number) {
  m.box('wood', 0, h - 0.06, 0, w - 0.08, 0.05, d - 0.08)
  for (const z of [-d / 2 + 0.4, 0, d / 2 - 0.4]) {
    m.box('wood', 0, 0, z, 1.1, 0.08, 0.16, 0.02)
    m.box('wood', 0, 0.08, z, 0.22, h - 0.14, 0.12, 0.03)
  }
  m.dyed(white, () => {
    m.box('cloth', 0, h - 0.01, 0, w, 0.012, d, 0.004)
    for (const [x, z, yaw, len] of [
      [w / 2, 0, PI / 2, d],
      [-w / 2, 0, -PI / 2, d],
      [0, d / 2, 0, w],
      [0, -d / 2, PI, w],
    ])
      m.at(x, 0, z, yaw, () => drape(m, 'cloth', len, 0.3, h, 0.022, Math.round(len * 2.2)))
  })
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1]) {
      const z = -d / 2 + 0.75 + i * 1.18
      m.at(s * 0.55, h + 0.004, z, (s * PI) / 2, () => place(m, 0, 0, 0))
      if ((i * 2 + (s > 0 ? 1 : 0)) % 7 !== 3) hallChair(m, s * (w / 2 + 0.04), z, (-s * PI) / 2)
    }
  // Candelabra. The middle one is lit.
  for (const z of [-1.2, 1.7])
    m.at(0, h + 0.004, z, 0.3, () => {
      m.turn(
        'brass',
        0,
        0,
        0,
        [
          [0.1, 0],
          [0.1, 0.015],
          [0.025, 0.05],
          [0.02, 0.3],
          [0.035, 0.34],
          [0.014, 0.44],
        ],
        10,
        true
      )
      for (let i = 0; i < 5; i++) {
        const a = (PI * 2 * i) / 5,
          r = i ? 0.17 : 0
        if (i) m.beam('brass', [0, 0.33, 0], [cos(a) * r, 0.36, sin(a) * r], 0.014)
        m.turn(
          'brass',
          cos(a) * r,
          0.36 + (i ? 0 : 0.08),
          sin(a) * r,
          [
            [0.02, 0],
            [0.026, 0.02],
          ],
          7
        )
        m.turn(
          'wax',
          cos(a) * r,
          0.38 + (i ? 0 : 0.08),
          sin(a) * r,
          [
            [0.012, 0],
            [0.012, 0.13 + 0.05 * grainAt(i, z, 1)],
          ],
          6
        )
      }
    })
  m.turn(
    'polish',
    0,
    h,
    0.25,
    [
      [0.16, 0],
      [0.05, 0.03],
      [0.05, 0.1],
      [0.24, 0.16],
      [0.26, 0.2],
    ],
    14,
    true
  )
  for (let i = 0; i < 6; i++)
    m.dyed(i % 2 ? [1.3, 0.62, 0.2] : [1.1, 0.24, 0.16], () =>
      m.turn(
        'polish',
        0.1 * cos(i * 1.2),
        h + 0.17,
        0.25 + 0.1 * sin(i * 1.2),
        [
          [0.01, 0],
          [0.05, 0.03],
          [0.05, 0.06],
          [0.01, 0.09],
        ],
        8,
        true
      )
    )
}
function bed(m: Mason, w: number, d: number, h: number) {
  // Head at −Z, against the wall.
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const post: Flat[] = [
        [0.05, 0],
        [0.05, 0.3],
        [0.07, 0.4],
        [0.045, 0.6],
        [0.045, 1.9],
        [0.07, 2.04],
        [0.02, 2.2],
      ]
      m.turn('wood', x * (w / 2 - 0.06), 0, z * (d / 2 - 0.06), post, 9, true)
    }
  for (const x of [-1, 1])
    m.beam('wood', [x * (w / 2 - 0.06), 0.34, -d / 2], [x * (w / 2 - 0.06), 0.34, d / 2], 0.06, 0.2, 0.015)
  m.box('wood', 0, 0.3, -d / 2 + 0.05, w - 0.12, 1.25, 0.06, 0.02)
  m.box('wood', 0, 0.28, d / 2 - 0.05, w - 0.12, 0.5, 0.05, 0.02)
  for (const z of [-1, 1])
    m.beam(
      'wood',
      [-w / 2 + 0.06, 1.98, z * (d / 2 - 0.06)],
      [w / 2 - 0.06, 1.98, z * (d / 2 - 0.06)],
      0.05,
      0.07,
      0.015
    )
  for (const x of [-1, 1])
    m.beam(
      'wood',
      [x * (w / 2 - 0.06), 1.98, -d / 2 + 0.06],
      [x * (w / 2 - 0.06), 1.98, d / 2 - 0.06],
      0.05,
      0.07,
      0.015
    )
  m.dyed([0.95, 0.9, 0.78], () => m.box('cloth', 0, 0.36, 0, w - 0.16, h - 0.36, d - 0.18, 0.06))
  m.dyed([0.5, 0.12, 0.1], () => {
    for (const x of [-1, 1])
      m.at(x * (w / 2 - 0.1), 0, -d / 2 + 0.35, PI / 2, () => drape(m, 'cloth', 0.55, 0.05, 1.96, 0.04, 4))
    drape(m, 'cloth', w - 0.16, 1.72, 2, 0.02, 14)
  })
}
/** The bed once Ilie has made it. Shown when the work is done. */
export function linenOn(m: Mason, w: number, d: number, h: number) {
  m.dyed([1.6, 1.58, 1.52], () => {
    m.box('cloth', 0, h - 0.005, 0.18, w - 0.1, 0.05, d - 0.6, 0.025)
    m.box('cloth', 0, h, -d / 2 + 0.4, 0.75, 0.14, 0.42, 0.06)
    m.box('cloth', 0.3, h + 0.045, 0.7, 0.3, 0.03, 0.2, 0.012)
  })
}
function washers(m: Mason, w: number) {
  const n = 4
  for (let i = 0; i < n; i++)
    m.at(-w / 2 + (w * (i + 0.5)) / n, 0, 0, (grainAt(i, 3, 3) - 0.5) * 0.08, () => {
      m.dyed(i === 2 ? [0.95, 1.1, 1.2] : white, () => m.box('enamel', 0, 0.06, 0, 0.84, 0.84, 0.62, 0.03))
      m.box('iron', 0, 0, 0, 0.7, 0.07, 0.5)
      m.turn(
        'enamel',
        0,
        0.9,
        0.03,
        [
          [0.24, 0],
          [0.24, 0.03],
          [0.05, 0.05],
          [0.05, 0.08],
          [0.002, 0.085],
        ],
        14
      )
      m.dyed(dark, () => m.turnFace('polish', 0.25, 0.75, 0.33, 0.045, 0.03, false, 10))
      m.dyed([1.3, 0.2, 0.14], () => m.box('enamel', -0.24, 0.72, 0.315, 0.2, 0.05, 0.01))
    })
  m.dyed([0.9, 0.85, 0.75], () =>
    m.at(w / 2 + 0.05, 0, 0.1, 0, () =>
      m.turn(
        'rope',
        -0.4,
        0.97,
        0,
        [
          [0.2, 0],
          [0.27, 0.22],
          [0.25, 0.22],
          [0.18, 0.02],
        ],
        12,
        true
      )
    )
  )
}
function barrel(m: Mason, x: number, y: number, z: number, r: number, len: number) {
  // On its side, along Z.
  m.within(new T.Matrix4().makeRotationX(PI / 2).setPosition(x, y, z - len / 2), () => {
    m.turn(
      'planks',
      0,
      0,
      0,
      [
        [r * 0.02, 0.05],
        [r * 0.82, 0.05],
        [r * 0.84, 0],
        [r * 0.95, len * 0.22],
        [r, len / 2],
        [r * 0.95, len * 0.78],
        [r * 0.84, len],
        [r * 0.82, len - 0.05],
        [r * 0.02, len - 0.05],
      ],
      16,
      false
    )
    for (const t of [0.05, 0.28, 0.72, 0.95]) {
      const q = r * (1 - 0.16 * (2 * t - 1) ** 2) + 0.012
      m.turn(
        'iron',
        0,
        len * t - 0.03,
        0,
        [
          [q, 0],
          [q, 0.06],
        ],
        16
      )
    }
  })
}
function coffin(m: Mason, w: number, d: number, h: number) {
  for (const z of [-0.8, 0.8]) {
    m.box('ashlar', 0, 0, z, 1.1, 0.42, 0.4, 0.05)
  }
  const outline = (k: number, rim = 0): Flat[] => [
    [-0.3 * k, d / 2 - 0.05 - rim],
    [0.3 * k, d / 2 - 0.05 - rim],
    [(w / 2) * k, -d / 2 + 0.75],
    [0.36 * k, -d / 2 + 0.04 + rim],
    [-0.36 * k, -d / 2 + 0.04 + rim],
    [(-w / 2) * k, -d / 2 + 0.75],
  ]
  const [low, wide, inner] = [outline(0.86), outline(1), outline(0.9, 0.05)]
  const y0 = 0.42,
    y1 = h
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6
    const v = (p: Flat, y: number): V => [p[0], y, p[1]]
    m.dyed([0.42, 0.3, 0.26], () => {
      m.face('polish', [v(low[i], y0), v(low[j], y0), v(wide[j], y1), v(wide[i], y1)])
      m.face('polish', [v(wide[i], y1), v(wide[j], y1), v(inner[j], y1), v(inner[i], y1)])
    })
    m.dyed(red, () =>
      m.face('cloth', [v(inner[j], y0 + 0.16), v(inner[i], y0 + 0.16), v(inner[i], y1), v(inner[j], y1)])
    )
    m.beam('brass', v(wide[i], y1 - 0.06), v(wide[j], y1 - 0.06), 0.02, 0.035)
  }
  m.dyed(red, () =>
    m.face(
      'cloth',
      inner.map(([x, z]): V => [x, y0 + 0.17, z])
    )
  )
  m.dyed([1.3, 1.22, 1.1], () => m.box('cloth', 0, y0 + 0.17, -d / 2 + 0.36, 0.5, 0.12, 0.3, 0.05))
  // The lid leans on the wall behind. Slippers and an alarm clock.
  m.within(new T.Matrix4().makeRotationZ(0.2).setPosition(-0.98, 0, 0.2), () =>
    m.dyed([0.42, 0.3, 0.26], () => {
      const lid = outline(1)
      m.within(new T.Matrix4().makeRotationZ(PI / 2).setPosition(0, 0.72, 0), () => {
        m.face(
          'polish',
          lid.map(([x, z]): V => [x, 0.05, z])
        )
        m.face(
          'polish',
          [...lid].reverse().map(([x, z]): V => [x, -0.05, z])
        )
      })
    })
  )
  for (const s of [-1, 1])
    m.dyed([0.8, 0.25, 0.2], () => m.box('cloth', 0.95 + s * 0.09, 0, -0.5 + s * 0.04, 0.1, 0.07, 0.28, 0.035))
}
function tomb(m: Mason, w: number, d: number, h: number) {
  m.box('ashlar', 0, 0, 0, w, 0.16, d, 0.04)
  m.box('ashlar', 0, 0.16, 0, w - 0.2, h - 0.42, d - 0.2, 0.03)
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1])
      m.box(
        'ashlar',
        -w / 2 + 0.36 + i * ((w - 0.72) / 3),
        0.24,
        s * (d / 2 - 0.08),
        0.3,
        h - 0.6,
        0.06,
        0.02,
        s > 0 ? { back: true } : { front: true }
      )
  m.box('ashlar', 0, h - 0.26, 0, w, 0.14, d, 0.04)
  m.at(0.04, h - 0.12, 0.02, 0.05, () => m.box('ashlar', 0, 0, 0, w - 0.1, 0.12, d - 0.08, 0.05))
}
function crate(m: Mason, w: number, d: number, h: number) {
  const y = h - 0.28
  for (const z of [-1, 1])
    for (let i = 0; i < 4; i++) m.box('planks', 0, i * 0.17, z * (d / 2 - 0.02), w, 0.15, 0.035, 0.008)
  for (const x of [-1, 1])
    for (let i = 0; i < 4; i++) m.box('planks', x * (w / 2 - 0.02), i * 0.17, 0, 0.035, 0.15, d - 0.07, 0.008)
  m.box('planks', 0, 0.02, 0, w - 0.06, 0.03, d - 0.06)
  m.face(
    'stencil',
    [
      [-0.5, 0.08, d / 2 + 0.002],
      [0.5, 0.08, d / 2 + 0.002],
      [0.5, 0.6, d / 2 + 0.002],
      [-0.5, 0.6, d / 2 + 0.002],
    ],
    square
  )
  for (let i = 0; i < 24; i++) {
    const x = -w / 2 + 0.13 + (i % 8) * 0.175,
      z = -d / 2 + 0.17 + floor(i / 8) * 0.2
    m.dyed([1.5, 0.18, 0.12], () =>
      m.turn(
        'bottle',
        x,
        0.22,
        z,
        [
          [0.05, 0],
          [0.052, 0.24],
          [0.018, 0.33],
          [0.02, 0.38],
          [0.002, 0.385],
        ],
        8,
        true
      )
    )
  }
  // Straw.
  for (let i = 0; i < 40; i++) {
    const a = grainAt(i, 1, 1) * PI,
      x = (grainAt(i, 5, 1) - 0.5) * (w - 0.2),
      z = (grainAt(1, i, 7) - 0.5) * (d - 0.2)
    m.beam(
      'rope',
      [x - cos(a) * 0.1, y - 0.2, z - sin(a) * 0.1],
      [x + cos(a) * 0.1, y - 0.14, z + sin(a) * 0.1],
      0.008
    )
  }
}
function clockwork(m: Mason, w: number, d: number, h: number) {
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      m.beam(
        'iron',
        [x * (w / 2 - 0.08), 0, z * (d / 2 - 0.1)],
        [x * (w / 2 - 0.08), h - 0.2, z * (d / 2 - 0.1)],
        0.08,
        0.08,
        0.012
      )
  for (const y of [0.3, h - 0.24]) {
    for (const z of [-1, 1])
      m.beam(
        'iron',
        [-w / 2 + 0.05, y, z * (d / 2 - 0.1)],
        [w / 2 - 0.05, y, z * (d / 2 - 0.1)],
        0.07,
        0.09,
        0.012
      )
    for (const x of [-1, 1])
      m.beam(
        'iron',
        [x * (w / 2 - 0.08), y, -d / 2 + 0.1],
        [x * (w / 2 - 0.08), y, d / 2 - 0.1],
        0.07,
        0.09,
        0.012
      )
  }
  m.box('wood', 0, 0, 0, w + 0.2, 0.12, d + 0.1, 0.02)
  for (const [x, r] of [
    [-0.62, 0.17],
    [0.62, 0.17],
  ])
    m.within(new T.Matrix4().makeRotationX(PI / 2).setPosition(x, 0.86, -0.45), () =>
      m.turn(
        'wood',
        0,
        0,
        0,
        [
          [r, 0],
          [r, 0.8],
        ],
        14
      )
    )
  for (const x of [-0.62, 0.62])
    for (let i = 0; i < 7; i++)
      m.within(new T.Matrix4().makeRotationX(PI / 2).setPosition(x, 0.86, -0.4 + i * 0.1), () =>
        m.turn(
          'rope',
          0,
          0,
          0,
          [
            [0.18, 0],
            [0.19, 0.03],
            [0.18, 0.06],
          ],
          12
        )
      )
  // The crank Ilie turns.
  m.beam('iron', [0, 1.3, d / 2 - 0.12], [0, 1.3, d / 2 + 0.2], 0.05)
}
/** A toothed wheel facing +Z. */
export function gear(m: Mason, r: number, teeth: number, mat = 'brass') {
  const rim = r * 0.84
  for (let i = 0; i < teeth; i++) {
    const a = (PI * 2 * i) / teeth,
      b = a + (PI * 2) / teeth
    const p = (t: number, q: number, z: number): V => [cos(t) * q, sin(t) * q, z]
    for (const [z, flip] of [
      [0.03, false],
      [-0.03, true],
    ] as const) {
      const quad: V[] = [p(a, rim * 0.86, z), p(a, rim, z), p(b, rim, z), p(b, rim * 0.86, z)]
      m.face(mat, flip ? quad.reverse() : quad)
      const t0 = a + (b - a) * 0.22,
        t1 = a + (b - a) * 0.78,
        t2 = a + (b - a) * 0.62,
        t3 = a + (b - a) * 0.38
      const tooth: V[] = [p(t0, rim, z), p(t3, r, z), p(t2, r, z), p(t1, rim, z)]
      m.face(mat, flip ? tooth.reverse() : tooth)
    }
    m.face(mat, [p(a, rim, 0.03), p(a, rim, -0.03), p(b, rim, -0.03), p(b, rim, 0.03)])
  }
  for (let i = 0; i < 5; i++) {
    const a = (PI * 2 * i) / 5
    m.beam(mat, [0, 0, 0], [cos(a) * rim * 0.9, sin(a) * rim * 0.9, 0], 0.03, 0.05)
  }
  m.within(new T.Matrix4().makeRotationX(PI / 2), () =>
    m.turn(
      mat,
      0,
      -0.06,
      0,
      [
        [r * 0.16, 0],
        [r * 0.16, 0.12],
        [0.01, 0.12],
      ],
      10
    )
  )
}
/** A Bösendorfer with its lid up. The pianist asked for a passport. */
function piano(m: Mason) {
  // Seen from above: straight bass side, bent treble side, keys at +Z.
  const rim: [number, number][] = [
    [-0.74, 0.58],
    [0.74, 0.58],
    [0.74, 0.2],
    [0.7, 0.02],
    [0.56, -0.16],
    [0.38, -0.3],
    [0.26, -0.48],
    [0.16, -0.68],
    [-0.04, -0.82],
    [-0.36, -0.86],
    [-0.62, -0.78],
    [-0.74, -0.6],
  ]
  const cap = (mat: string, y: number, up: boolean, k = 1) => {
    for (let i = 0; i < rim.length; i++) {
      const p = rim[i],
        q = rim[(i + 1) % rim.length]
      const tri: V[] = [
        [-0.2 + (p[0] + 0.2) * k, y, p[1] * k],
        [-0.2 + (q[0] + 0.2) * k, y, q[1] * k],
        [-0.2, y, 0],
      ]
      m.face(mat, up ? tri : tri.reverse())
    }
  }
  const side = (y0: number, y1: number, k = 1, inward = false) => {
    for (let i = 0; i < rim.length; i++) {
      const [p, q] = inward ? [rim[(i + 1) % rim.length], rim[i]] : [rim[i], rim[(i + 1) % rim.length]]
      const at = (v: [number, number], y: number): V => [-0.2 + (v[0] + 0.2) * k, y, v[1] * k]
      m.face('polish', [at(q, y0), at(p, y0), at(p, y1), at(q, y1)].reverse() as V[])
    }
  }
  m.dyed([0.03, 0.028, 0.03], () => {
    side(0.62, 0.98)
    side(0.86, 0.98, 0.95, true)
    cap('polish', 0.62, false)
    for (const [x, z] of [
      [-0.6, 0.46],
      [0.6, 0.46],
      [-0.3, -0.62],
    ])
      m.turn(
        'polish',
        x,
        0,
        z,
        [
          [0.03, 0],
          [0.03, 0.05],
          [0.055, 0.09],
          [0.045, 0.3],
          [0.08, 0.62],
        ],
        8
      )
    // Key slip, cheeks, music desk.
    m.box('polish', 0, 0.62, 0.72, 1.48, 0.08, 0.3, 0.012)
    for (const s of [-1, 1]) m.box('polish', s * 0.7, 0.68, 0.71, 0.08, 0.16, 0.28, 0.02)
    m.box('polish', 0, 0.98, 0.52, 1.48, 0.022, 0.16, 0.008)
    m.within(new T.Matrix4().makeRotationX(-0.28).setPosition(0, 1.0, 0.4), () =>
      m.box('polish', 0, 0, 0, 0.72, 0.24, 0.018, 0.006)
    )
    // The lid, hinged along the bass side.
    m.within(new T.Matrix4().makeRotationZ(0.62).setPosition(-0.74, 0.99, 0), () => {
      const open = (y: number, up: boolean) => {
        for (let i = 0; i < rim.length; i++) {
          const p = rim[i],
            q = rim[(i + 1) % rim.length]
          const tri: V[] = [
            [p[0] + 0.74, y, min(p[1], 0.44)],
            [q[0] + 0.74, y, min(q[1], 0.44)],
            [0.5, y, 0],
          ]
          m.face('polish', up ? tri : tri.reverse())
        }
      }
      open(0.022, true)
      open(0, false)
    })
    m.beam('polish', [0.62, 0.96, 0.2], [0.36, 1.68, 0.16], 0.02)
  })
  cap('gilt', 0.87, true, 0.95)
  for (let i = 0; i < 9; i++) {
    const x = -0.62 + i * 0.13
    m.beam('steel', [x, 0.895, 0.36], [x - 0.02, 0.895, max(-0.72, -0.72 + max(0, x + 0.1) * 1.05)], 0.006)
  }
  m.dyed([1.5, 1.44, 1.28], () => m.box('polish', 0, 0.69, 0.73, 1.3, 0.035, 0.19, 0.004))
  m.dyed([0.06, 0.06, 0.06], () => {
    for (let i = 0; i < 52; i++)
      if (![1, 4].includes(i % 7)) m.box('polish', -0.63 + i * 0.0252, 0.72, 0.69, 0.013, 0.018, 0.11)
  })
  m.within(new T.Matrix4().makeRotationX(-0.28).setPosition(0, 1.02, 0.415), () =>
    m.face(
      'page',
      [
        [-0.2, 0, 0.012],
        [0.2, 0, 0.012],
        [0.2, 0.28, 0.012],
        [-0.2, 0.28, 0.012],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]
    )
  )
}
export function television(m: Mason) {
  legs(m, 0.8, 0.46, 0.5, 0.028)
  m.box('wood', 0, 0.48, 0, 0.86, 0.04, 0.5, 0.012)
  m.box('wood', 0, 0.52, -0.01, 0.76, 0.52, 0.4, 0.03)
  m.box('plaster', -0.08, 0.56, 0.185, 0.54, 0.44, 0.03, 0.025, { back: true })
  m.box('screen', -0.08, 0.585, 0.195, 0.47, 0.38, 0.025, 0.02, { back: true })
  m.dyed(dark, () => {
    for (let i = 0; i < 2; i++) m.turnFace('polish', 0.28, 0.92 - i * 0.1, 0.215, 0.032, 0.03, false, 10)
    for (let i = 0; i < 6; i++) m.box('polish', 0.28, 0.58 + i * 0.03, 0.19, 0.13, 0.012, 0.012)
  })
  // Doily and the glass fish. Every television in the republic has one.
  m.dyed(white, () => m.turnFace('cloth', 0, 1.045, 0, 0.2, 0, true, 14))
  m.at(0, 1.05, 0, 0.3, () => {
    m.dyed([0.5, 1.2, 1.3], () => {
      m.within(lying(0.17, 0.09, 0), () =>
        m.turn(
          'goblet',
          0,
          0,
          0,
          [
            [0.012, 0],
            [0.05, 0.08],
            [0.062, 0.16],
            [0.04, 0.26],
            [0.014, 0.31],
          ],
          10,
          true
        )
      )
      m.face('goblet', [
        [-0.12, 0.09, 0],
        [-0.24, 0.0, 0.01],
        [-0.21, 0.1, 0],
        [-0.25, 0.2, 0.01],
      ])
      m.face('goblet', [
        [-0.25, 0.2, 0],
        [-0.21, 0.1, 0],
        [-0.24, 0.0, 0],
        [-0.12, 0.09, 0],
      ])
      m.box('goblet', 0, 0, 0, 0.16, 0.03, 0.09, 0.01)
    })
  })
  for (const s of [-1, 1]) m.beam('steel', [-0.26, 1.05, -0.1], [-0.26 + s * 0.3, 1.6, -0.14], 0.008)
}
const draw: Partial<Record<Kind, (s: Sketch, p: Piece) => void>> = {
  column: ({ m }) =>
    m.turn(
      'ashlar',
      0,
      0,
      0,
      [
        [0.4, 0],
        [0.4, 0.22],
        [0.3, 0.32],
        [0.34, 0.4],
        [0.24, 0.5],
        [0.23, 3.2],
        [0.29, 3.3],
        [0.27, 3.42],
        [0.4, 3.9],
        [0.4, 4.72],
      ],
      14
    ),
  hearth: ({ m }) => hearth(m),
  counter: ({ m }, p) => counter(m, p.w, p.d, p.h),
  oak: ({ m }, p) => {
    m.box('wood', 0, p.h - 0.1, 0, p.w, 0.1, p.d, 0.025)
    for (const z of [-p.d / 2 + 0.6, 0, p.d / 2 - 0.6]) {
      m.box('wood', 0, 0, z, 1.05, 0.12, 0.2, 0.03)
      m.turn(
        'wood',
        0,
        0.12,
        z,
        [
          [0.14, 0],
          [0.09, 0.08],
          [0.17, 0.3],
          [0.08, 0.48],
          [0.14, 0.58],
        ],
        10,
        true
      )
    }
    m.beam('wood', [0, 0.2, -p.d / 2 + 0.6], [0, 0.2, p.d / 2 - 0.6], 0.1, 0.08, 0.02)
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1])
        hallChair(m, s * (p.w / 2 + 0.06), -1.95 + i * 1.3, (-s * PI) / 2 + (grainAt(i, s + 2, 4) - 0.5) * 0.4)
    m.at(0.1, p.h, 1.4, 0.4, () =>
      m.dyed([1.4, 1.35, 1.2], () => m.box('leather', 0, 0, 0, 0.3, 0.02, 0.4, 0.004))
    )
    // A cup for third place, county folk ensembles, 1978.
    m.at(-0.25, p.h, 1.9, 0.5, () => {
      const belly = Array.from({ length: 9 }, (_, i): Flat => [
        0.045 + 0.1 * sin((PI * (i + 0.6)) / 10.4) ** 0.8,
        0.1 + 0.032 * i,
      ])
      m.turn(
        'steel',
        0,
        0,
        0,
        [
          [0.1, 0],
          [0.105, 0.012],
          [0.09, 0.03],
          [0.04, 0.05],
          [0.028, 0.08],
          ...belly,
          [0.088, 0.4],
          [0.092, 0.44],
          [0.118, 0.47],
          [0.112, 0.475],
        ],
        22,
        true
      )
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const on = (k: number): V => {
            const a = PI * (k / 7) - PI / 2
            return [s * (0.1 + 0.075 * cos(a)), 0.32 + 0.1 * sin(a), 0]
          }
          m.beam('steel', on(i), on(i + 1), 0.013, 0.02)
        }
    })
  },
  armour: ({ m }, p) => armour(m, p.x),
  piano: ({ m }) => piano(m),
  television: ({ m }) => television(m),
  stack: ({ m }) =>
    m.dyed([1.5, 0.72, 0.2], () => {
      for (let i = 0; i < 7; i++)
        m.at(0, i * 0.1, -0.02 * i, (grainAt(i, 1, 1) - 0.5) * 0.06, () => plasticChair(m))
    }),
  shelf: ({ m }, p) => bookcase(m, p.w, p.d, p.h),
  desk: ({ m }, p) => {
    desk(m, p.w, p.d, p.h)
    m.at(0, 0, p.d / 2 + 0.3, PI, () => hallChair(m, 0, 0, 0, [0.2, 0.32, 0.22]))
  },
  globe: ({ m }) => {
    m.turn(
      'wood',
      0,
      0,
      0,
      [
        [0.28, 0],
        [0.24, 0.05],
        [0.05, 0.1],
        [0.04, 0.4],
        [0.07, 0.46],
      ],
      10,
      true
    )
    m.dyed([0.75, 0.68, 0.42], () =>
      m.turn(
        'polish',
        0,
        0.48,
        0,
        Array.from({ length: 9 }, (_, i): Flat => [
          0.33 * sin((PI * i) / 8) + 0.001,
          0.33 * (1 - cos((PI * i) / 8)),
        ]),
        18,
        true
      )
    )
    for (let i = 0; i < 24; i++)
      m.beam(
        'brass',
        [cos((i * PI) / 12) * 0.37, 0.81, sin((i * PI) / 12) * 0.37],
        [cos(((i + 1) * PI) / 12) * 0.37, 0.81, sin(((i + 1) * PI) / 12) * 0.37],
        0.03,
        0.02
      )
  },
  curtain: ({ m }, p) => {
    m.dyed(red, () => {
      drape(m, 'cloth', p.w, 0.02, p.h, 0.075, Math.round(p.w * 4))
      m.at(0, 0, -0.05, 0, () => drape(m, 'cloth', p.w, 0.02, p.h, 0.05, Math.round(p.w * 3)))
    })
    m.beam('brass', [-p.w / 2 - 0.15, p.h + 0.02, 0], [p.w / 2 + 0.15, p.h + 0.02, 0], 0.04)
    for (const s of [-1, 1])
      m.turn(
        'brass',
        s * (p.w / 2 + 0.17),
        p.h - 0.03,
        0,
        [
          [0.01, 0],
          [0.05, 0.05],
          [0.01, 0.1],
        ],
        8,
        true
      )
  },
  table: ({ m }, p) => table(m, p.w),
  banquet: ({ m }, p) => banquet(m, p.w, p.d, p.h),
  sideboard: ({ m }, p) => {
    m.box('wood', 0, 0, 0, p.w, p.h - 0.05, p.d - 0.06, 0.02)
    m.box('wood', 0, p.h - 0.05, 0, p.w + 0.08, 0.05, p.d, 0.015)
    for (let i = 0; i < 4; i++) {
      panel(m, -p.w / 2 + (p.w * (i + 0.5)) / 4, 0.12, p.d / 2 - 0.04, p.w / 4 - 0.08, 0.58)
      panel(m, -p.w / 2 + (p.w * (i + 0.5)) / 4, 0.76, p.d / 2 - 0.04, p.w / 4 - 0.08, 0.18)
    }
    for (let i = 0; i < 5; i++)
      m.turn(
        'bottle',
        -0.9 + i * 0.13,
        p.h,
        -0.05,
        [
          [0.04, 0],
          [0.042, 0.18],
          [0.015, 0.26],
          [0.016, 0.32],
        ],
        8,
        true
      )
    m.dyed(white, () => {
      for (let i = 0; i < 9; i++)
        m.turn(
          'polish',
          0.75,
          p.h + i * 0.014,
          0,
          [
            [0.07, 0],
            [0.13, 0.016],
            [0.128, 0.02],
            [0.01, 0.008],
          ],
          14,
          true
        )
    })
  },
  mirror: ({ m }, p) => {
    m.at(0, 0.35, -p.d / 2 + 0.02, 0, () => {
      const w = p.w,
        h = p.h - 0.4
      m.face(
        'mirror',
        [
          [-w / 2, 0, 0.05],
          [w / 2, 0, 0.05],
          [w / 2, h, 0.05],
          [-w / 2, h, 0.05],
        ],
        square
      )
      for (const s of [-1, 1]) {
        m.beam('gilt', [s * (w / 2), -0.04, 0.05], [s * (w / 2), h + 0.04, 0.05], 0.12, 0.09, 0.03)
        m.turn(
          'gilt',
          s * (w / 2),
          h + 0.06,
          0.05,
          [
            [0.03, 0],
            [0.07, 0.05],
            [0.01, 0.16],
          ],
          8,
          true
        )
      }
      m.beam('gilt', [-w / 2, 0, 0.05], [w / 2, 0, 0.05], 0.09, 0.12, 0.03)
      m.beam('gilt', [-w / 2, h, 0.05], [w / 2, h, 0.05], 0.09, 0.14, 0.03)
      m.face('gilt', [
        [-w * 0.3, h + 0.05, 0.08],
        [w * 0.3, h + 0.05, 0.08],
        [w * 0.12, h + 0.24, 0.08],
        [0, h + 0.32, 0.08],
        [-w * 0.12, h + 0.24, 0.08],
      ])
    })
  },
  chest: ({ m }, p) => {
    m.box('planks', 0, 0.04, 0, p.w, p.h * 0.62, p.d, 0.02)
    m.box('planks', 0, 0.04 + p.h * 0.62, 0, p.w + 0.03, p.h * 0.32, p.d + 0.03, 0.08)
    for (const x of [-p.w * 0.36, 0, p.w * 0.36]) m.box('iron', x, 0.03, 0, 0.07, p.h * 0.97, p.d + 0.05, 0.012)
    m.box('iron', 0, p.h * 0.52, p.d / 2 + 0.02, 0.16, 0.18, 0.03, 0.01)
  },
  bed: ({ m }, p) => bed(m, p.w, p.d, p.h),
  wardrobe: ({ m }, p) => {
    m.box('wood', 0, 0.08, 0, p.w, p.h - 0.2, p.d, 0.03)
    m.box('wood', 0, 0, 0, p.w + 0.05, 0.1, p.d + 0.04, 0.02)
    m.box('wood', 0, p.h - 0.14, 0, p.w + 0.12, 0.14, p.d + 0.08, 0.05)
    for (const s of [-1, 1]) {
      panel(m, s * (p.w / 4), 0.16, p.d / 2, p.w / 2 - 0.08, 1.02, s < 0)
      panel(m, s * (p.w / 4), 1.2, p.d / 2, p.w / 2 - 0.08, p.h - 1.42, false)
    }
    m.box('leather', 0.3, p.h, 0, 0.7, 0.24, 0.42, 0.03)
  },
  nightstand: ({ m }, p) => {
    legs(m, p.w, p.d, 0.4, 0.03)
    m.box('wood', 0, 0.36, 0, p.w, p.h - 0.38, p.d, 0.015)
    panel(m, 0, 0.4, p.d / 2, p.w - 0.08, 0.18)
    m.box('wood', 0, p.h - 0.03, 0, p.w + 0.06, 0.03, p.d + 0.05, 0.01)
  },
  safe: ({ m }, p) => {
    m.dyed([0.32, 0.42, 0.34], () => m.box('enamel', 0, 0, 0, p.w, p.h, p.d, 0.04))
    m.dyed([0.4, 0.5, 0.42], () =>
      m.box('enamel', 0, 0.1, p.d / 2, p.w - 0.18, p.h - 0.2, 0.05, 0.02, { back: true })
    )
    m.turnFace('brass', 0.1, 0.68, p.d / 2 + 0.07, 0.07, 0.04, false, 14)
    m.beam('steel', [-0.22, 0.5, p.d / 2 + 0.08], [-0.05, 0.5, p.d / 2 + 0.08], 0.03)
  },
  files: ({ m }, p) => {
    const n = 5
    for (let i = 0; i < n; i++)
      m.at(-p.w / 2 + (p.w * (i + 0.5)) / n, 0, 0, 0, () => {
        const w = p.w / n - 0.02
        m.dyed([0.62, 0.68, 0.6], () => m.box('enamel', 0, 0, 0, w, p.h, p.d, 0.012))
        for (let k = 0; k < 5; k++) {
          const out = (i * 7 + k * 3) % 11 === 5 ? 0.16 : 0
          m.dyed([0.7, 0.76, 0.68], () =>
            m.box('enamel', 0, 0.06 + k * 0.385, p.d / 2 + out / 2, w - 0.05, 0.36, 0.03 + out, 0.01, {
              back: true,
            })
          )
          m.box('steel', 0, 0.27 + k * 0.385, p.d / 2 + 0.03 + out, 0.14, 0.02, 0.03, 0.006)
          m.box('page', 0, 0.32 + k * 0.385, p.d / 2 + 0.017 + out, 0.16, 0.05, 0.004)
        }
      })
  },
  clockwork: ({ m }, p) => clockwork(m, p.w, p.d, p.h),
  trunk: ({ m }, p) => {
    m.box('leather', 0, 0, 0, p.w, p.h * 0.66, p.d, 0.03)
    m.box('leather', 0, p.h * 0.67, 0, p.w + 0.02, p.h * 0.33, p.d + 0.02, 0.09)
    for (const x of [-0.42, 0, 0.42]) m.box('wood', x, 0, 0, 0.06, p.h + 0.012, p.d + 0.035, 0.012)
    m.box('brass', 0, p.h * 0.55, p.d / 2 + 0.02, 0.12, 0.13, 0.02, 0.006)
  },
  pillar: ({ m }) => {
    m.box('ashlar', 0, 0, 0, 1.06, 0.26, 1.06, 0.06)
    m.box('ashlar', 0, 0.26, 0, 0.84, 1.55, 0.84, 0.09)
    m.box('ashlar', 0, 1.8, 0, 1.02, 0.2, 1.02, 0.06)
    m.within(new T.Matrix4().makeRotationY(PI / 4), () =>
      m.turn(
        'ashlar',
        0,
        1.98,
        0,
        [
          [0.6, 0],
          [0.72, 0.3],
          [1, 0.75],
        ],
        4
      )
    )
  },
  washers: ({ m }, p) => washers(m, p.w),
  linen: ({ m }, p) => {
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        m.beam(
          'planks',
          [x * (p.w / 2 - 0.04), 0, z * (p.d / 2 - 0.04)],
          [x * (p.w / 2 - 0.04), p.h, z * (p.d / 2 - 0.04)],
          0.06,
          0.06,
          0.01
        )
    for (let k = 0; k < 4; k++) {
      m.box('planks', 0, 0.2 + k * 0.55, 0, p.w, 0.035, p.d, 0.008)
      for (let i = 0; i < 6; i++) {
        const q = grainAt(i, k, 6),
          n = 2 + floor(q * 5)
        for (let j = 0; j < n; j++)
          m.dyed(q > 0.75 ? [0.7, 0.85, 1.15] : white, () =>
            m.box(
              'cloth',
              -p.w / 2 + 0.24 + i * 0.42,
              0.235 + k * 0.55 + j * 0.06,
              0.02 * (j % 2),
              0.36,
              0.056,
              0.46,
              0.022
            )
          )
      }
    }
  },
  barrels: ({ m }, p) => {
    for (let i = 0; i < 4; i++) {
      const x = -p.w / 2 + 0.58 + i * 1.15
      barrel(m, x, 0.68, 0, 0.52, 1.1)
      for (const z of [-0.3, 0.3]) m.box('planks', x, 0, z, 1.05, 0.2, 0.14, 0.02)
      m.turn(
        'brass',
        x,
        0.4,
        0.58,
        [
          [0.02, 0],
          [0.02, 0.06],
          [0.01, 0.07],
        ],
        6
      )
    }
    for (let i = 0; i < 3; i++) barrel(m, -p.w / 2 + 1.16 + i * 1.15, 1.46, 0, 0.46, 1)
  },
  cask: ({ m }, p) => {
    m.turn(
      'planks',
      0,
      0,
      0,
      [
        [0.72, 0],
        [0.86, 0.6],
        [0.88, 0.95],
        [0.84, 1.35],
        [0.76, p.h],
        [0.7, p.h],
        [0.7, 0.2],
      ],
      20
    )
    for (const [y, r] of [
      [0.16, 0.77],
      [0.62, 0.875],
      [1.28, 0.865],
      [1.72, 0.79],
    ])
      m.turn(
        'iron',
        0,
        y,
        0,
        [
          [r, 0],
          [r, 0.08],
        ],
        20
      )
    // One stave door hangs open.
    m.at(0.55, 0.3, 0.62, 0.7, () => m.box('planks', 0, 0, 0, 0.5, 1.2, 0.05, 0.01))
    m.box('void', 0, 0.3, 0.8, 0.62, 1.15, 0.12)
  },
  sheet: ({ m }, p) => {
    m.dyed([1.25, 1.24, 1.2], () => drape(m, 'cloth', p.w, 0.18, p.h, 0.05, Math.round(p.w * 1.6), 0.06))
    m.beam('rope', [-p.w / 2 - 1.4, p.h + 0.12, 0], [p.w / 2 + 1.4, p.h + 0.12, 0], 0.014)
    for (let i = 0; i <= 4; i++) m.box('planks', -p.w / 2 + (p.w * i) / 4, p.h - 0.06, 0, 0.02, 0.11, 0.035)
  },
  coffin: ({ m }, p) => coffin(m, p.w, p.d, p.h),
  tomb: ({ m }, p) => tomb(m, p.w, p.d, p.h),
  fridge: ({ m }, p) => {
    // A Fram. The cable goes under the wall and nobody asks.
    m.dyed(white, () => {
      m.box('enamel', 0, 0.05, -0.02, p.w - 0.12, p.h - 0.05, p.d - 0.14, 0.06)
      m.box('enamel', 0, 0.1, p.d / 2 - 0.09, p.w - 0.12, p.h - 0.14, 0.09, 0.035)
    })
    m.box('steel', -0.22, 0.75, p.d / 2 - 0.02, 0.035, 0.26, 0.04, 0.012)
    m.dyed([1.4, 0.2, 0.14], () => m.box('enamel', 0.12, 1.02, p.d / 2 - 0.045, 0.22, 0.05, 0.01))
    m.dyed([1.4, 0.2, 0.14], () => {
      m.box('enamel', 0.1, 0.55, p.d / 2 - 0.045, 0.2, 0.06, 0.008)
      m.box('enamel', 0.1, 0.48, p.d / 2 - 0.045, 0.06, 0.2, 0.008)
    })
  },
  crate: ({ m }, p) => crate(m, p.w, p.d, p.h),
}
export function furnish(s: Sketch, p: Piece) {
  draw[p.kind]?.(s, p)
}
