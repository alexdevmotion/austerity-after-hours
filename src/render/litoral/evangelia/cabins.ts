import { casing, house, level, pieces, type Kind, type Piece, type Zone } from '../../../litoral/epava/plan.ts'
import { plot } from './atlas.ts'
import { gauges, lamp, valve } from './below.ts'
import { drum, picture, type Maker } from './fittings.ts'
import { decal, hue } from './shell.ts'
import { chance, type Flat, type Ship, type V, type Yard } from './yard.ts'

const { PI, sin, cos, abs } = Math
const teak = 0x6b4526,
  linen = 0x8d8a7c
/** A loose box, turned a little. */
const lie = (y: Yard, mat: string, at: V, size: V, yaw: number, bevel = 0.006) =>
  y.at(at[0], at[1], at[2], yaw, () => y.box(mat, 0, 0, 0, ...size, bevel))

const range: Maker = (y, p) => {
  const f = p.z + p.d / 2
  y.paint(hue.black, 0.22, () => {
    y.box('steel', p.x, p.y + 0.08, p.z, p.w, p.h - 0.14, p.d, 0.02)
    y.box('steel', p.x, p.y + p.h - 0.06, p.z, p.w + 0.06, 0.06, p.d + 0.06, 0.02)
    for (const u of [-0.72, 0, 0.72]) {
      y.box('steel', p.x + u, p.y + 0.22, f, 0.62, 0.42, 0.04, 0.015)
      y.pipe('steel', [p.x + u - 0.22, p.y + 0.72, f + 0.05], [p.x + u + 0.22, p.y + 0.72, f + 0.05], 0.012, 5)
      y.lathe(
        'steel',
        [p.x + u, p.y + p.h, p.z],
        [0, 1, 0],
        [
          [0.21, 0],
          [0.21, 0.012],
          [0.06, 0.018],
          [0, 0.01],
        ],
        18
      )
    }
    // Fiddles, so the soup stayed on in a seaway.
    for (const z of [-0.42, 0.44])
      y.pipe('steel', [p.x - 1.08, p.y + p.h + 0.09, p.z + z], [p.x + 1.08, p.y + p.h + 0.09, p.z + z], 0.012, 5)
    for (const x of [-1.08, 1.08])
      y.pipe('steel', [p.x + x, p.y + p.h + 0.09, p.z - 0.42], [p.x + x, p.y + p.h + 0.09, p.z + 0.44], 0.012, 5)
    y.pipe('steel', [p.x - 0.8, p.y + p.h, p.z - 0.28], [p.x - 0.8, level.upper - 0.14, p.z - 0.28], 0.1, 10)
  })
  y.paint(0x6c7376, 0.3, () => {
    pot(y, [p.x - 0.72, p.y + p.h + 0.01, p.z + 0.02], 0.17, 0.24)
    pot(y, [p.x + 0.02, p.y + p.h + 0.01, p.z + 0.04], 0.12, 0.13)
  })
  tin(y, [p.x + 0.52, p.y + p.h, p.z + 0.18], 0, 0.07, 0.17)
}
function pot(y: Yard, at: V, r: number, h: number) {
  y.turn(
    'steel',
    at[0],
    at[1],
    at[2],
    [
      [r * 0.9, 0],
      [r, 0.02],
      [r, h],
      [r + 0.012, h + 0.008],
      [r - 0.012, h],
      [r - 0.012, 0.03],
      [0, 0.03],
    ],
    16
  )
  y.pipe('steel', [at[0] + r, at[1] + h * 0.8, at[2]], [at[0] + r + 0.2, at[1] + h * 0.86, at[2] + 0.03], 0.012, 5)
}
/** One of the three printed tins: coffee, olives, milk. */
function tin(y: Yard, at: V, which: number, r: number, h: number, lying = false) {
  y.paint([0x8a2a20, 0x2c5a3a, 0xa7a08c][which], 0.5, () => {
    if (lying)
      y.lathe(
        'steel',
        [at[0], at[1] + r, at[2]],
        [1, 0, 0.4],
        [
          [0, 0],
          [r, 0],
          [r, h],
          [0, h],
        ],
        14
      )
    else
      y.turn(
        'steel',
        at[0],
        at[1],
        at[2],
        [
          [r, 0],
          [r, h],
          [0, h],
        ],
        14
      )
  })
  if (lying) return
  const [x0, x1] = [which / 3, (which + 1) / 3]
  y.paint(0xffffff, 1, () => {
    const uv = plot('tins')
    const u = (t: number) => uv[0][0] + (uv[1][0] - uv[0][0]) * (x0 + (x1 - x0) * t)
    for (let i = 0; i < 6; i++) {
      const a = PI * 0.5 + 0.9 - (i / 6) * 1.8,
        b = PI * 0.5 + 0.9 - ((i + 1) / 6) * 1.8,
        k = r + 0.002
      y.face(
        'picture',
        [
          [at[0] + cos(a) * k, at[1] + 0.01, at[2] + sin(a) * k],
          [at[0] + cos(b) * k, at[1] + 0.01, at[2] + sin(b) * k],
          [at[0] + cos(b) * k, at[1] + h - 0.01, at[2] + sin(b) * k],
          [at[0] + cos(a) * k, at[1] + h - 0.01, at[2] + sin(a) * k],
        ],
        [
          [u(i / 6), uv[0][1]],
          [u((i + 1) / 6), uv[0][1]],
          [u((i + 1) / 6), uv[2][1]],
          [u(i / 6), uv[2][1]],
        ]
      )
    }
  })
}
const counter: Maker = (y, p) => {
  y.paint(teak, 0.3, () => y.box('wood', p.x, p.y + 0.08, p.z, p.w, p.h - 0.13, p.d, 0.01))
  y.paint(0x7d8385, 0.2, () => y.box('steel', p.x, p.y + p.h - 0.05, p.z, p.w + 0.05, 0.05, p.d + 0.05, 0.012))
  if (p.x > -13) {
    // A sink full of what the ceiling dropped.
    y.paint(0x0f0c0a, 1, () => y.box('plain', p.x, p.y + p.h - 0.005, p.z, 0.44, 0.012, 0.6))
    y.paint(0x8a6a34, 0, () =>
      y.run(
        'brass',
        [
          [p.x + 0.28, p.y + p.h, p.z],
          [p.x + 0.28, p.y + p.h + 0.3, p.z],
          [p.x + 0.1, p.y + p.h + 0.3, p.z],
        ],
        0.014,
        6
      )
    )
  } else {
    tin(y, [p.x, p.y + p.h, p.z - 0.3], 1, 0.09, 0.2)
    tin(y, [p.x + 0.12, p.y + p.h, p.z + 0.05], 2, 0.06, 0.13)
    tin(y, [p.x - 0.1, p.y + p.h, p.z + 0.32], 1, 0.09, 0.2, true)
  }
}
const table: Maker = (y, p) => {
  const mess = p.y < level.upper
  y.paint(teak, 0.12, () => {
    y.box('wood', p.x, p.y + p.h - 0.05, p.z, p.w, 0.05, p.d, 0.012)
    for (const s of [-1, 1])
      y.beam(
        'wood',
        [p.x - p.w / 2, p.y + p.h + 0.02, p.z + (s * p.d) / 2],
        [p.x + p.w / 2, p.y + p.h + 0.02, p.z + (s * p.d) / 2],
        0.025,
        0.05
      )
  })
  y.paint(hue.lower, 0.4, () => {
    for (const e of [-0.36, 0.36]) {
      y.pipe('steel', [p.x + e * p.w, p.y, p.z], [p.x + e * p.w, p.y + p.h - 0.05, p.z], 0.05, 10)
      y.lathe(
        'steel',
        [p.x + e * p.w, p.y, p.z],
        [0, 1, 0],
        [
          [0.17, 0],
          [0.17, 0.02],
          [0.05, 0.04],
        ],
        12
      )
    }
  })
  const top = p.y + p.h + 0.002
  if (mess) {
    y.paint(0xa8a69a, 1, () => {
      for (const [u, v] of [
        [-1.1, 0.1],
        [-0.2, -0.14],
        [0.9, 0.12],
      ])
        y.turn(
          'enamel',
          p.x + u,
          top,
          p.z + v,
          [
            [0.07, 0],
            [0.13, 0.022],
            [0.12, 0.024],
            [0.06, 0.006],
            [0, 0.006],
          ],
          18
        )
    })
    y.paint(0x6c8a86, 1, () =>
      y.turn(
        'enamel',
        p.x + 0.3,
        top,
        p.z + 0.2,
        [
          [0.04, 0],
          [0.045, 0.09],
          [0.038, 0.09],
          [0.036, 0.01],
          [0, 0.01],
        ],
        12
      )
    )
    return
  }
  // Saloon: the game of backgammon that ended at 23.41.
  lie(y, 'wood', [p.x + 0.35, top, p.z], [0.62, 0.035, 0.42], 0.12)
  y.at(p.x + 0.35, top + 0.037, p.z, 0.12, () => {
    decal(y, 'board', [0, 0, 0], [0, 1, 0], 0.58, 0.38)
    for (let i = 0; i < 13; i++) {
      const c: Flat = [
        -0.25 + 0.05 * Math.floor(chance(i, 1) * 11),
        i % 2 ? -0.14 + 0.036 * (i % 3) : 0.14 - 0.036 * (i % 3),
      ]
      y.paint(i % 2 ? 0xc7b48a : 0x3a1f14, 1, () =>
        y.turn(
          'enamel',
          c[0],
          0.001,
          c[1],
          [
            [0.018, 0],
            [0.018, 0.009],
            [0, 0.01],
          ],
          10
        )
      )
    }
    y.paint(0xd8d2bd, 1, () => {
      y.box('enamel', 0.04, 0, 0.02, 0.014, 0.014, 0.014)
      y.box('enamel', 0.09, 0, -0.03, 0.014, 0.014, 0.014)
    })
  })
  y.paint(0x3f5a3c, 1, () =>
    y.lathe(
      'glass',
      [p.x - 0.7, top + 0.04, p.z + 0.2],
      [1, 0, 0.5],
      [
        [0.036, 0],
        [0.038, 0.02],
        [0.038, 0.17],
        [0.014, 0.23],
        [0.014, 0.3],
        [0, 0.3],
      ],
      12,
      true
    )
  )
  y.paint(0x9aa6a4, 1, () =>
    y.turn(
      'glass',
      p.x - 0.2,
      top,
      p.z - 0.24,
      [
        [0.03, 0],
        [0.034, 0.1],
        [0.028, 0.1],
        [0.026, 0.012],
        [0, 0.012],
      ],
      12
    )
  )
}
const settee: Maker = (y, p) => {
  const back = p.z - p.d / 2
  y.paint(teak, 0.14, () => {
    y.box('wood', p.x, p.y, p.z, p.w, p.h - 0.06, p.d, 0.01)
    y.box('wood', p.x, p.y + p.h - 0.02, back + 0.03, p.w, 0.5, 0.05, 0.01)
  })
  if (p.y < level.upper) return
  y.paint(0x5a2a26, 1, () => {
    const n = 4
    for (let i = 0; i < n; i++) {
      if (i === 2) continue
      lie(
        y,
        'plain',
        [p.x - p.w / 2 + ((i + 0.5) * p.w) / n, p.y + p.h - 0.07, p.z + 0.02],
        [p.w / n - 0.04, 0.11, p.d - 0.06],
        0.02 * (i - 1),
        0.03
      )
    }
  })
}
const bunk: Maker = (y, p) => {
  const tall = p.h > 1.2,
    along = p.w > p.d
  const levels = tall ? [0.34, 1.24] : [p.h - 0.26]
  y.paint(tall ? hue.lower : teak, tall ? 0.4 : 0.14, () => {
    const mat = tall ? 'steel' : 'wood'
    if (tall)
      for (const s of [-1, 1])
        for (const e of [-1, 1])
          y.pipe(
            mat,
            [p.x + (s * p.w) / 2, p.y, p.z + (e * p.d) / 2],
            [p.x + (s * p.w) / 2, p.y + p.h + 0.1, p.z + (e * p.d) / 2],
            0.024,
            6
          )
    for (const h of levels) {
      y.box(mat, p.x, p.y + h - 0.02, p.z, p.w, 0.04, p.d, 0)
      if (along) y.box(mat, p.x, p.y + h, p.z - p.d / 2, p.w, 0.17, 0.03, 0.006)
      else y.box(mat, p.x - p.w / 2, p.y + h, p.z, 0.03, 0.17, p.d, 0.006)
    }
    if (!tall) y.box(mat, p.x, p.y, p.z, p.w, p.h - 0.28, p.d, 0.01)
  })
  for (const [i, h] of levels.entries()) {
    y.paint([0x8d8468, 0x74705f][i], 1, () => {
      // Ticking mattress, slumped where the springs gave.
      const n = 10
      const w = p.w - 0.07,
        d = p.d - 0.07
      y.sheetOf('plain', n, 6, (u, v) => {
        const a = u * 2 - 1,
          b = v * 2 - 1
        const round = 1 - 0.5 * Math.max(abs(a), abs(b)) ** 10
        const hgt = 0.11 * round - 0.04 * sin(u * 9 + i) * sin(v * 5) - 0.03 * Math.exp(-(a * a + b * b) * 3)
        return {
          p: [p.x + (a * w) / 2, p.y + h + 0.03 + hgt, p.z - (b * d) / 2],
          n: [a ** 9 * 0.5, 1, -(b ** 9) * 0.5],
          t: [u, v],
        }
      })
      y.box('plain', p.x, p.y + h + 0.015, p.z, w, 0.07, d, 0.02, { top: true })
    })
    if (i === 0) {
      y.paint(linen, 1, () =>
        lie(
          y,
          'plain',
          [p.x + (along ? p.w * 0.36 : 0), p.y + h + 0.12, p.z + (along ? 0 : p.d * 0.36)],
          along ? [0.4, 0.09, 0.55] : [0.6, 0.09, 0.4],
          0.14,
          0.04
        )
      )
      y.paint(0x4d5b56, 1, () =>
        lie(
          y,
          'plain',
          [p.x - (along ? p.w * 0.28 : 0), p.y + h + 0.125, p.z - (along ? 0 : p.d * 0.28)],
          along ? [0.62, 0.05, p.d - 0.12] : [p.w - 0.12, 0.05, 0.62],
          0.05,
          0.02
        )
      )
    }
  }
}
const locker: Maker = (y, p) => {
  const s = p.x < -10 || p.x > 5 ? (p.x > 5 ? -1 : 1) : 1
  const n = p.d > 1 ? 2 : 1
  y.paint(p.y > 10 ? teak : hue.lower, p.y > 10 ? 0.16 : 0.42, () => {
    const mat = p.y > 10 ? 'wood' : 'steel'
    y.box(mat, p.x, p.y, p.z, p.w, p.h, p.d, 0.012)
    for (let i = 0; i < n; i++) {
      const z = p.z - p.d / 2 + ((i + 0.5) * p.d) / n,
        w = p.d / n - 0.05
      const ajar = i === n - 1 && p.h > 1.5
      y.at(
        p.x + (s * p.w) / 2 + 0.012,
        p.y + 0.06,
        z + (ajar ? w / 2 : 0),
        (s * PI) / 2 + (ajar ? -s * 0.55 : 0),
        () => y.box(mat, ajar ? (s * w) / 2 : 0, 0, 0, w, p.h - 0.12, 0.024, 0.006)
      )
    }
  })
}
const desk: Maker = (y, p) => {
  const chart = p.y === level.boat && p.z < 0
  const back = p.z < 0 || p.x < 0 ? (p.z < 0 ? -1 : 1) : -1
  y.paint(teak, 0.12, () => {
    y.box('wood', p.x, p.y + p.h - 0.05, p.z, p.w, 0.05, p.d, 0.01)
    for (const e of [-1, 1])
      y.box('wood', p.x + e * (p.w / 2 - 0.24), p.y, p.z, 0.44, p.h - 0.05, p.d - 0.06, 0.01)
    y.box('wood', p.x, p.y + p.h - 0.24, p.z, p.w - 0.1, 0.19, p.d - 0.08)
  })
  y.paint(0x8a6a34, 0, () => {
    for (const e of [-1, 1])
      for (let i = 0; i < 3; i++)
        y.box(
          'brass',
          p.x + e * (p.w / 2 - 0.24),
          p.y + 0.16 + i * 0.22,
          p.z - back * (p.d / 2 - 0.02),
          0.13,
          0.02,
          0.02
        )
  })
  const top = p.y + p.h + 0.003
  if (chart) {
    decal(y, 'chart', [p.x + 0.35, top, p.z + 0.02], [0, 1, 0], 1.15, 0.8, 1, 0.04)
    // The log, open at its last page, where the sun finds it at six.
    y.paint(0x4a2a1c, 1, () => lie(y, 'plain', [p.x - 0.62, top, p.z + 0.06], [0.62, 0.03, 0.42], -0.12))
    y.at(p.x - 0.62, top + 0.031, p.z + 0.06, -0.12, () => {
      y.paint(0xc9bb95, 1, () => {
        y.box('plain', -0.15, 0, 0, 0.28, 0.022, 0.39, 0.006)
        y.box('plain', 0.15, 0, 0, 0.28, 0.018, 0.39, 0.006)
      })
      decal(y, 'log', [0.15, 0.02, 0], [0, 1, 0], 0.27, 0.37)
    })
    y.paint(0x8a6a34, 0, () => {
      const c: V = [p.x + 0.3, top + 0.01, p.z + 0.14]
      y.pipe('brass', c, [c[0] - 0.16, c[1], c[2] - 0.05], 0.004, 4)
      y.pipe('brass', c, [c[0] - 0.15, c[1], c[2] + 0.05], 0.004, 4)
    })
    decal(y, 'watch', [p.x - 1, p.y + 1.55, -6.225], [0, 0, 1], 0.42, 0.35)
    return
  }
  y.paint(0x1a1a1c, 1, () => lie(y, 'enamel', [p.x + 0.3, top, p.z + 0.05], [0.14, 0.09, 0.2], 0.4, 0.03))
  y.paint(0xbdb297, 1, () => {
    for (let i = 0; i < 5; i++)
      lie(
        y,
        'plain',
        [p.x - 0.35 + 0.16 * chance(i, 1), top + 0.002 * i, p.z - 0.1 + 0.2 * chance(i, 2)],
        [0.21, 0.002, 0.29],
        chance(i, 3) * 2,
        0
      )
  })
}
const safe: Maker = (y, p) => {
  y.paint(0x34453c, 0.55, () => {
    // Open on nothing, with a note pinned to the shelf.
    const t = 0.07
    y.box('steel', p.x + p.w / 2 - t / 2, p.y, p.z, t, p.h, p.d)
    for (const s of [-1, 1]) y.box('steel', p.x, p.y, p.z + s * (p.d / 2 - t / 2), p.w, p.h, t, 0.01)
    for (const h of [0, 0.5, p.h - t]) y.box('steel', p.x, p.y + h, p.z, p.w, h === 0.5 ? 0.02 : t, p.d, 0.005)
    y.at(p.x - p.w / 2 - 0.02, p.y + 0.02, p.z - p.d / 2, -PI / 2 - 1.75, () => {
      y.box('steel', 0.36, 0, 0, p.d - 0.02, p.h - 0.04, 0.09, 0.012)
      y.hoop('brass', [0.36, 0.5, 0.08], [0, 0, 1], 0.09, 0.012, 14, 5)
    })
  })
  y.paint(0xd8cfb0, 1, () => lie(y, 'plain', [p.x - 0.08, p.y + 0.525, p.z], [0.13, 0.002, 0.18], 0.3, 0))
}
const radio: Maker = (y, p) => {
  const f = p.z - p.d / 2
  y.paint(teak, 0.14, () => y.box('wood', p.x, p.y, p.z, p.w, 0.74, p.d, 0.012))
  y.paint(0x4c524d, 0.5, () => {
    for (const [u, w, h] of [
      [-0.76, 0.8, 0.86],
      [0.1, 0.8, 0.7],
      [0.86, 0.6, 0.86],
    ])
      y.box('steel', p.x + u, p.y + 0.75, p.z + 0.1, w, h, p.d - 0.24, 0.02)
  })
  gauges(y, [p.x - 0.76, p.y + 1.36, f + 0.2], [0, 0, -1], 2, 0.08)
  gauges(y, [p.x + 0.86, p.y + 1.36, f + 0.2], [0, 0, -1], 1, 0.12)
  y.paint(0x1a1a1c, 1, () => {
    for (let i = 0; i < 9; i++) {
      const u = -1 + 0.25 * i
      y.lathe(
        'enamel',
        [p.x + u, p.y + 0.92 + 0.12 * (i % 2), f + 0.21],
        [0, 0, -1],
        [
          [0.04, 0],
          [0.034, 0.03],
          [0, 0.032],
        ],
        12
      )
    }
    // The key he was sending with, and headphones on their hook.
    lie(y, 'enamel', [p.x - 0.1, p.y + 0.745, f + 0.1], [0.09, 0.02, 0.16], 0.1)
    y.hoop('enamel', [p.x + 0.42, p.y + 1.62, f + 0.17], [0, 0, 1], 0.09, 0.009, 14, 5)
    for (const s of [-1, 1])
      y.lathe(
        'enamel',
        [p.x + 0.42 + 0.09 * s, p.y + 1.55, f + 0.15],
        [s, 0, 0],
        [
          [0.035, 0],
          [0.035, 0.03],
          [0, 0.03],
        ],
        10
      )
  })
  y.paint(0x8a6a34, 0, () =>
    y.pipe('brass', [p.x - 0.1, p.y + 0.79, f + 0.05], [p.x - 0.1, p.y + 0.79, f + 0.16], 0.008, 5)
  )
}
const consoleDesk: Maker = (y, p) => {
  y.paint(teak, 0.14, () => {
    y.box('wood', p.x, p.y, p.z, p.w - 0.1, p.h - 0.05, p.d, 0.01)
    y.box('wood', p.x - 0.02, p.y + p.h - 0.05, p.z, p.w, 0.05, p.d + 0.06, 0.012)
  })
  // Voice pipes to the engine, the master and the radio cabin.
  y.paint(0x8a6a34, 0, () => {
    for (const z of [-2.2, -1.9, 2.1])
      y.run(
        'brass',
        [
          [p.x + 0.1, p.y + p.h, p.z + z],
          [p.x + 0.1, p.y + p.h + 0.22, p.z + z],
          [p.x - 0.06, p.y + p.h + 0.32, p.z + z],
        ],
        0.03,
        10
      )
  })
  y.paint(0xc6bb98, 1, () => lie(y, 'plain', [p.x - 0.05, p.y + p.h, p.z - 0.9], [0.34, 0.004, 0.48], 0.2, 0))
  y.paint(0x1a1a1c, 1, () => lie(y, 'enamel', [p.x, p.y + p.h, p.z + 0.9], [0.3, 0.14, 0.22], 0.1, 0.02))
}
const telegraph: Maker = (y, p) => {
  y.paint(0x8a6a34, 0, () => {
    y.turn(
      'brass',
      p.x,
      p.y,
      p.z,
      [
        [0.2, 0],
        [0.2, 0.03],
        [0.08, 0.09],
        [0.065, 0.12],
        [0.065, 0.8],
        [0.1, 0.84],
      ],
      16
    )
    y.lathe(
      'brass',
      [p.x + 0.075, p.y + 1.02, p.z],
      [-1, 0, 0],
      [
        [0, 0],
        [0.215, 0],
        [0.225, 0.02],
        [0.225, 0.13],
        [0.215, 0.15],
        [0, 0.15],
      ],
      28
    )
    y.hoop('brass', [p.x - 0.076, p.y + 1.02, p.z], [-1, 0, 0], 0.212, 0.012, 28, 5)
  })
  y.paint(0xffffff, 1, () => y.at(p.x - 0.079, p.y + 1.02, p.z, -PI / 2, () => picture(y, 'telegraph', 0.205)))
}
/** Brass handle of the telegraph, turned about the hub by the scene. */
export function telegraphHandle(y: Yard) {
  y.paint(0x9a7a3c, 0, () => {
    y.lathe(
      'brass',
      [0, 0, 0],
      [-1, 0, 0],
      [
        [0.03, 0],
        [0.03, 0.03],
        [0, 0.034],
      ],
      12
    )
    y.pipe('brass', [-0.02, 0, 0], [-0.02, 0.27, 0], 0.011, 6)
    y.lathe(
      'brass',
      [-0.02, 0.27, 0],
      [0, 1, 0],
      [
        [0.012, 0],
        [0.024, 0.03],
        [0.02, 0.08],
        [0, 0.095],
      ],
      10,
      true
    )
  })
}
const wheel: Maker = (y, p) => {
  y.paint(teak, 0.14, () => y.box('wood', p.x + 0.18, p.y, p.z, 0.3, 0.98, 0.42, 0.02))
  y.paint(0x7b542c, 0.06, () => {
    const c: V = [p.x - 0.06, p.y + 0.86, p.z]
    y.hoop('wood', c, [1, 0, 0], 0.4, 0.032, 28, 6)
    for (let i = 0; i < 8; i++) {
      if (i === 5) continue
      const a = (i / 8) * PI * 2
      const at = (r: number): V => [c[0], c[1] + sin(a) * r, c[2] + cos(a) * r]
      y.pipe('wood', at(0.05), at(0.52), 0.017, 6)
      y.pipe('wood', at(0.44), at(0.56), 0.024, 6)
    }
  })
  y.paint(0x8a6a34, 0, () => {
    y.lathe(
      'brass',
      [p.x + 0.04, p.y + 0.86, p.z],
      [-1, 0, 0],
      [
        [0.08, 0],
        [0.08, 0.13],
        [0.04, 0.16],
        [0, 0.165],
      ],
      14
    )
    y.hoop('brass', [p.x - 0.095, p.y + 0.86, p.z], [1, 0, 0], 0.4, 0.007, 28, 4)
  })
}
const binnacle: Maker = (y, p) => {
  y.paint(teak, 0.1, () =>
    y.turn(
      'wood',
      p.x,
      p.y,
      p.z,
      [
        [0.23, 0],
        [0.23, 0.07],
        [0.15, 0.13],
        [0.14, 0.76],
        [0.19, 0.82],
      ],
      8
    )
  )
  y.paint(0x8a6a34, 0, () => {
    y.turn(
      'brass',
      p.x,
      p.y,
      p.z,
      [
        [0.2, 0.82],
        [0.2, 0.95],
        [0.18, 0.97],
      ],
      20
    )
    // Hood pushed back, iron spheres either side.
    y.lathe(
      'brass',
      [p.x + 0.05, p.y + 0.97, p.z],
      [0.35, 1, 0],
      [
        [0.19, 0],
        [0.17, 0.12],
        [0.1, 0.21],
        [0, 0.23],
      ],
      18,
      true
    )
  })
  y.paint(0x6d2a22, 0.6, () => {
    for (const s of [-1, 1])
      y.turn(
        'steel',
        p.x,
        p.y + 0.72,
        p.z + s * 0.27,
        [
          [0, 0],
          [0.06, 0.03],
          [0.085, 0.085],
          [0.06, 0.14],
          [0, 0.17],
        ],
        14,
        true
      )
  })
}
const makers: Partial<Record<Kind, Maker>> = {
  range,
  counter,
  table,
  settee,
  bunk,
  locker,
  desk,
  safe,
  radio,
  console: consoleDesk,
  telegraph,
  wheel,
  binnacle,
}
const zoneOf = (p: Piece): Zone =>
  p.y < level.upper - 0.1
    ? 'main'
    : p.y < level.boat - 0.1
      ? 'upper'
      : p.y < level.bridge - 0.1
        ? 'boat'
        : 'bridge'
export function* quarters(ship: Ship) {
  for (const p of pieces) {
    const make = makers[p.kind]
    if (!make) continue
    make(ship.part(zoneOf(p)), p, ship)
    yield
  }
  passage(ship)
  yield
  litter(ship)
  yield
}
function passage(ship: Ship) {
  const y = ship.part('main')
  const h = level.upper - 0.32
  y.paint(hue.white, 0.45, () => {
    // Overhead in the corridor, as in every corridor afloat.
    y.pipe('steel', [house.x0 + 0.05, h, 2.85], [casing.x1, h, 2.85], 0.07, 9)
    y.pipe('steel', [house.x0 + 0.05, h + 0.06, 2.62], [casing.x1, h + 0.06, 2.62], 0.04, 7)
    y.pipe('steel', [house.x0 + 0.05, h - 0.04, 1.92], [casing.x1, h - 0.04, 1.92], 0.1, 10)
    for (let x = house.x0 + 1; x < casing.x1; x += 2.2) y.box('steel', x, h + 0.1, 2.4, 0.05, 0.08, 1.2)
    y.pipe('steel', [-10.9, h, -2.9], [-4.1, h, -2.9], 0.06, 8)
  })
  y.paint(hue.red, 0.5, () => y.pipe('steel', [house.x0 + 0.05, h - 0.03, 2.2], [-9, h - 0.03, 2.2], 0.045, 7))
  valve(y, [-11.6, h - 0.2, 2.2], [0, -1, 0], 0.1)
  for (const [x, z] of [
    [-13, 2.4],
    [-5.6, 2.4],
    [-13.9, -4.2],
    [-7.6, -3.6],
    [-1.6, 0.2],
  ])
    lamp(y, [x, level.upper - 0.34, z])
  const u = ship.part('upper'),
    b = ship.part('boat'),
    w = ship.part('bridge')
  for (const [x, z] of [
    [-13, -4],
    [-7, -4],
    [-13, 3.6],
    [-7, 3.6],
    [-2.6, 3],
  ])
    lamp(u, [x, level.boat - 0.4, z])
  lamp(b, [4.4, level.bridge - 0.42, -3.2])
  lamp(b, [4.4, level.bridge - 0.42, 3.2])
  lamp(w, [3.4, level.monkey - 0.58, 0])
  // A fire hose in its box, brass gone, canvas perished.
  y.paint(hue.red, 0.5, () => y.box('steel', -4.62, level.main + 0.9, 1.86, 0.6, 0.6, 0.2, 0.012))
  y.paint(0x8a7f66, 1, () => drum(y, [-4.62, level.main + 1.2, 2.02], [0, 0, 1], 0.24, 0.1, 0.8, 0x8a7f66))
}
/** What people leave behind, and what later people pin up. */
function litter(ship: Ship) {
  const m = ship.part('main'),
    u = ship.part('upper'),
    b = ship.part('boat'),
    w = ship.part('bridge')
  const wallAt = (
    y: Yard,
    name: Parameters<typeof decal>[1],
    at: V,
    n: V,
    wide: number,
    high: number,
    k = 1,
    tilt = 0
  ) => decal(y, name, [at[0] + n[0] * 0.052, at[1], at[2] + n[2] * 0.052], n, wide, high, k, tilt)
  wallAt(m, 'calendar', [-9, 7.6, casing.z0], [0, 0, -1], 0.36, 0.45, 1, 0.05)
  wallAt(m, 'pinup', [-13.4, 7.5, house.z], [0, 0, -1], 0.42, 0.52, 1, -0.04)
  wallAt(m, 'watch', [-12.6, 7.5, 1.7], [0, 0, 1], 0.5, 0.42)
  wallAt(m, 'spray4', [-7.5, 7.2, 1.7], [0, 0, 1], 2.1, 0.8, 0.9)
  wallAt(m, 'spray3', [casing.x1, 7.2, 0], [1, 0, 0], 2.4, 0.92, 0.9)
  wallAt(m, 'danger', [casing.x0, 7.7, 1.2], [-1, 0, 0], 0.4, 0.22)
  wallAt(u, 'poem', [-13, 9.6, casing.z0], [0, 0, -1], 1.9, 0.95, 0.9)
  wallAt(u, 'pinup', [-6, 9.7, casing.z0], [0, 0, -1], 0.46, 0.57, 1, 0.03)
  wallAt(u, 'spray7', [casing.x1, 9.6, 0], [1, 0, 0], 2.8, 1.4, 0.92)
  wallAt(u, 'calendar', [-11.4, 9.7, casing.z1], [0, 0, 1], 0.36, 0.45)
  wallAt(b, 'chart', [6.66, 12.4, 0.95], [-1, 0, 0], 1, 0.7, 1, -0.03)
  wallAt(b, 'spray1', [2.1, 12.1, 2], [1, 0, 0], 2, 0.86, 0.85)
  wallAt(b, 'spray6', [2.1, 12.1, -3.9], [-1, 0, 0], 2.2, 1.1, 0.9)
  wallAt(w, 'spray0', [0.55, 15.4, -1.7], [1, 0, 0], 2.4, 1, 0.9)
  wallAt(w, 'watch', [0.55, 15.6, 4.2], [1, 0, 0], 0.5, 0.42)
  // The view of Piraeus, on the blanket in cabin two.
  m.at(-9.35, level.main + 0.34 + 0.172, 4.86, 0.5, () =>
    decal(m, 'postcard', [0, 0.006, 0], [0, 1, 0], 0.15, 0.1)
  )
  for (let i = 0; i < 34; i++) {
    const [y, h, x0, x1, z0, z1] = (
      [
        [m, level.main, -16.6, -4.4, 1.9, 5.3],
        [m, level.main, -16.4, -4.4, -5.3, -2.7],
        [u, level.upper, -16.4, -4.4, -5.3, -2.7],
        [u, level.upper, -16.4, -4.4, 1.9, 5.3],
        [b, level.boat, 2.4, 6.4, -5.9, 5.9],
        [w, level.bridge, 0.9, 6.5, -6, 6],
      ] as const
    )[i % 6]
    const x = x0 + (x1 - x0) * chance(i, 1),
      z = z0 + (z1 - z0) * chance(i, 2)
    if (i % 3 === 0)
      decal(
        y,
        chance(i, 9) > 0.4 ? 'drip' : 'sand',
        [x, h + 0.004, z],
        [0, 1, 0],
        0.7 + chance(i, 3),
        0.6 + chance(i, 4),
        0.8,
        chance(i, 5) * 6
      )
    else if (i % 3 === 1)
      y.paint(0xb5aa8c, 1, () => lie(y, 'plain', [x, h, z], [0.2, 0.003, 0.28], chance(i, 6) * 6, 0))
    else
      y.paint(hue.white, 0.35, () => {
        // Flakes of paint the size of a plate, fallen from the deckhead.
        for (let k = 0; k < 5; k++) {
          const a = chance(i, k) * 6,
            r = 0.05 + 0.1 * chance(k, i)
          const px = x + cos(a) * 0.3,
            pz = z + sin(a) * 0.3
          y.face('sheet', [
            [px, h + 0.008, pz + r],
            [px + r, h + 0.03, pz],
            [px, h + 0.008, pz - r],
            [px - r, h + 0.008, pz],
          ])
        }
      })
  }
}
