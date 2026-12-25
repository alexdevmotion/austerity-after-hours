import * as T from 'three'
import { deckAt, hatch, level, pieces, type Kind, type Piece } from '../../../litoral/epava/plan.ts'
import { plot, type Picture } from './atlas.ts'
import { beamAt, decal, hue, skin } from './shell.ts'
import { boat } from './sizes.ts'
import { chance, type Flat, type Ship, type V, type Yard } from './yard.ts'

const { PI, sin, cos, floor, abs, max } = Math
export type Maker = (y: Yard, p: Piece, ship: Ship) => void

/** A drum of rope or wire, turned between two cheeks. */
export function drum(y: Yard, at: V, axis: V, r: number, wide: number, wrap: number, coil: number = hue.rope) {
  const cheek: Flat[] = [
    [0.05, 0],
    [r, 0],
    [r, 0.03],
    [0.05, 0.03],
  ]
  const h = wide / 2
  for (const s of [-1, 1])
    y.lathe(
      'steel',
      [at[0] + axis[0] * (s * h - 0.015), at[1], at[2] + axis[2] * (s * h - 0.015)],
      axis,
      cheek,
      16
    )
  const turns = max(5, Math.round(wide / 0.06))
  const rope: Flat[] = []
  for (let i = 0; i <= turns; i++) rope.push([r * wrap + (i % 2) * 0.018, -h + 0.02 + ((wide - 0.04) * i) / turns])
  y.paint(coil, 0, () => y.lathe('plain', at, axis, rope, 10, true))
}
const mushroom: Maker = (y, p) => {
  // A cowl facing aft, its mouth red inside as the yard painted it.
  const r = p.w / 2 - 0.08,
    top = p.y + p.h
  y.paint(hue.buff, 0.36, () => {
    y.turn(
      'steel',
      p.x,
      p.y,
      p.z,
      [
        [r + 0.1, 0],
        [r + 0.1, 0.06],
        [r, 0.08],
        [r, p.h - 0.42],
      ],
      14
    )
    const n = 9
    const ring = (t: number, a: number): V => {
      const bend = (t * PI) / 2,
        k = r * (1 + 0.42 * t)
      const cx = p.x - 0.36 * (1 - cos(bend)),
        cy = top - 0.42 + 0.36 * sin(bend)
      const u = cos(a) * k
      return [cx + u * cos(bend), cy + u * sin(bend), p.z + sin(a) * k]
    }
    y.sheetOf('sheet', 14, n, (u, v) => {
      const a = -u * PI * 2
      const bend = (v * PI) / 2
      return { p: ring(v, a), n: [cos(a) * cos(bend), cos(a) * sin(bend), sin(a)], t: [u * PI * 2 * r, v * 0.6] }
    })
  })
}
const bollards: Maker = (y, p) =>
  y.paint(hue.black, 0.24, () => {
    y.box('steel', p.x, p.y, p.z, p.w, 0.06, p.d, 0.01)
    for (const s of [-1, 1])
      y.turn(
        'steel',
        p.x + s * 0.32,
        p.y,
        p.z,
        [
          [0.13, 0.05],
          [0.12, 0.42],
          [0.17, 0.44],
          [0.17, 0.5],
          [0, 0.52],
        ],
        12
      )
  })
const covered: Maker = (y, p) => {
  // Coaming, cleats and wedges, hatch boards, and a tarpaulin worn to lace.
  const h = 0.62
  y.paint(hue.house, 0.28, () => {
    y.laps = 0.5
    y.box('steel', p.x, p.y, p.z, p.w, h, p.d, 0.02)
    y.laps = 0
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 1]) {
        const x = p.x - p.w / 2 + 0.5 + (i * (p.w - 1)) / 8
        y.box('steel', x, p.y + 0.02, p.z + s * (p.d / 2 + 0.07), 0.03, h - 0.1, 0.14)
      }
    for (const s of [-1, 1]) y.box('steel', p.x, p.y + h * 0.62, p.z + s * (p.d / 2 + 0.06), p.w, 0.04, 0.12)
  })
  const n = 12
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) {
      const lost = chance(i, j, p.x) < 0.12
      const x = p.x - p.w / 2 + ((i + 0.5) * p.w) / n,
        z = p.z - p.d / 2 + ((j + 0.5) * p.d) / 4
      if (lost) {
        y.paint(0x0b0908, 1, () => y.face('plain', flat(x, p.y + h + 0.012, z, p.w / n, p.d / 4)))
        continue
      }
      y.paint(0x8b8272, 0.05, () =>
        y.box('wood', x, p.y + h, z, p.w / n - 0.012, 0.07 + 0.015 * chance(j, i), p.d / 4 - 0.012, 0, {
          bottom: true,
        })
      )
    }
}
const flat = (x: number, y: number, z: number, w: number, d: number): V[] => [
  [x - w / 2, y, z + d / 2],
  [x + w / 2, y, z + d / 2],
  [x + w / 2, y, z - d / 2],
  [x - w / 2, y, z - d / 2],
]
const coaming: Maker = (y, p, ship) => {
  y.paint(hue.house, 0.3, () => y.box('steel', p.x, p.y - 0.14, p.z, p.w, p.h + 0.14, p.d, 0.02))
  // Below the deck the coaming goes on for another hand.
  const h = ship.part('hold')
  h.paint(hue.indoor, 0.2, () => h.box('steel', p.x, p.y - 0.62, p.z, p.w, 0.5, p.d))
}
const winch: Maker = (y, p) => {
  y.paint(hue.black, 0.22, () => {
    y.box('steel', p.x, p.y, p.z, p.w, 0.1, p.d, 0.02)
    for (const s of [-1, 1]) {
      const z = p.z + s * p.d * 0.3
      y.face('steel', [
        [p.x - 0.42, p.y + 0.1, z + 0.03],
        [p.x + 0.42, p.y + 0.1, z + 0.03],
        [p.x + 0.16, p.y + 0.86, z + 0.03],
        [p.x - 0.16, p.y + 0.86, z + 0.03],
      ])
      y.face('steel', [
        [p.x + 0.42, p.y + 0.1, z - 0.03],
        [p.x - 0.42, p.y + 0.1, z - 0.03],
        [p.x - 0.16, p.y + 0.86, z - 0.03],
        [p.x + 0.16, p.y + 0.86, z - 0.03],
      ])
      // Steam cylinder on the slant, one each side.
      y.lathe(
        'steel',
        [p.x + 0.36, p.y + 0.34, z + s * 0.16],
        [1, -0.18, 0],
        [
          [0, 0],
          [0.17, 0],
          [0.17, 0.42],
          [0.2, 0.42],
          [0.2, 0.48],
          [0, 0.48],
        ],
        12
      )
      y.pipe('steel', [p.x + 0.4, p.y + 0.33, z + s * 0.16], [p.x - 0.12, p.y + 0.6, z + s * 0.16], 0.028)
      // Warping ends.
      y.lathe(
        'steel',
        [p.x, p.y + 0.62, p.z + s * (p.d * 0.3 + 0.05)],
        [0, 0, s],
        [
          [0.16, 0],
          [0.12, 0.13],
          [0.12, 0.2],
          [0.19, 0.32],
          [0, 0.33],
        ],
        12,
        true
      )
    }
  })
  y.paint(hue.black, 0.1, () => drum(y, [p.x, p.y + 0.62, p.z], [0, 0, 1], 0.34, p.d * 0.52, 0.72, 0x3a2a20))
  gear(y, [p.x, p.y + 0.62, p.z + p.d * 0.27], 0.42, 26)
}
function gear(y: Yard, at: V, r: number, teeth: number) {
  y.paint(hue.black, 0.1, () => {
    y.lathe(
      'steel',
      [at[0], at[1], at[2] - 0.03],
      [0, 0, 1],
      [
        [0.05, 0],
        [r, 0],
        [r, 0.06],
        [0.05, 0.06],
      ],
      20
    )
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * PI * 2
      y.beam(
        'steel',
        [at[0] + cos(a) * r, at[1] + sin(a) * r, at[2]],
        [at[0] + cos(a) * (r + 0.035), at[1] + sin(a) * (r + 0.035), at[2]],
        0.06,
        0.035
      )
    }
  })
}
const windlass: Maker = (y, p) => {
  y.paint(hue.black, 0.24, () => {
    y.box('steel', p.x, p.y, p.z, p.w, 0.12, p.d, 0.03)
    for (const s of [-1, 0, 1]) y.box('steel', p.x, p.y + 0.12, p.z + s * 1.02, 0.9, 0.82, 0.12, 0.04)
    y.box('steel', p.x + 0.62, p.y + 0.12, p.z, 0.5, 0.7, 0.8, 0.05)
    // Gypsies that gripped the cable, with the whelps showing.
    for (const s of [-1, 1]) {
      const z = p.z + s * 0.62
      y.lathe(
        'steel',
        [p.x - 0.1, p.y + 0.78, z - 0.17],
        [0, 0, 1],
        [
          [0.42, 0],
          [0.46, 0.05],
          [0.3, 0.12],
          [0.3, 0.22],
          [0.46, 0.29],
          [0.42, 0.34],
          [0, 0.34],
        ],
        14
      )
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * PI * 2
        y.beam(
          'steel',
          [p.x - 0.1 + cos(a) * 0.3, p.y + 0.78 + sin(a) * 0.3, z - 0.12],
          [p.x - 0.1 + cos(a) * 0.4, p.y + 0.78 + sin(a) * 0.4, z + 0.12],
          0.07
        )
      }
      y.lathe(
        'steel',
        [p.x - 0.1, p.y + 0.78, p.z + s * 1.1],
        [0, 0, s],
        [
          [0.24, 0],
          [0.17, 0.2],
          [0.18, 0.32],
          [0.29, 0.5],
          [0, 0.52],
        ],
        14,
        true
      )
      cable(y, [
        [p.x + 0.2, p.y + 1.16, z],
        [p.x + 1.2, p.y + 0.5, z * 1.05],
        [p.x + 2.2, p.y + 0.16, z * 1.12],
        [p.x + 3.1, p.y + 0.3, z * 1.3],
      ])
    }
    y.pipe('steel', [p.x - 0.1, p.y + 0.78, p.z - 1.5], [p.x - 0.1, p.y + 0.78, p.z + 1.5], 0.07, 8)
  })
  gear(y, [p.x - 0.1, p.y + 0.78, p.z + 0.18], 0.56, 34)
}
/** Stud-link chain through a few points. */
export function cable(y: Yard, pts: readonly V[], size = 0.17) {
  let k = 0
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i]
    const d: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const l = Math.hypot(...d),
      n = max(1, Math.round(l / (size * 1.28)))
    const u: V = [d[0] / l, d[1] / l, d[2] / l]
    // Two directions across the run, for links that alternate.
    const flatLink: V = abs(u[1]) > 0.9 ? [0, 0, 1] : [-u[2], 0, u[0]]
    const m = Math.hypot(...flatLink)
    const p: V = [flatLink[0] / m, 0, flatLink[2] / m]
    const q: V = [u[1] * p[2] - u[2] * p[1], u[2] * p[0] - u[0] * p[2], u[0] * p[1] - u[1] * p[0]]
    for (let j = 0; j < n; j++, k++) {
      const t = (j + 0.5) / n
      const c: V = [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]
      const w = k % 2 ? p : q
      const at = (e: number, s: number): V => [
        c[0] + u[0] * e + w[0] * s,
        c[1] + u[1] * e + w[1] * s,
        c[2] + u[2] * e + w[2] * s,
      ]
      const e = size * 0.62,
        h = size * 0.4,
        r = size * 0.13
      const loop: V[] = [
        at(-e, 0),
        at(-e * 0.66, h),
        at(e * 0.66, h),
        at(e, 0),
        at(e * 0.66, -h),
        at(-e * 0.66, -h),
        at(-e, 0),
      ]
      y.run('steel', loop, r, 3)
    }
  }
}
const mast: Maker = (y, p) => {
  const paired = p.x > 5 && p.x < 40,
    aft = p.x < 0 ? -1 : 1
  const h = p.h,
    x = p.x,
    z = p.z,
    b = p.y
  y.paint(hue.buff, 0.3, () => {
    // A winch house around the foot, then the tube, stepped once.
    y.box('steel', x, b, z, 1.4, 1.24, 1.4, 0.05)
    y.laps = 0.4
    y.turn(
      'steel',
      x,
      b,
      z,
      [
        [0.47, 1.24],
        [0.45, 5],
        [0.41, 5.02],
        [0.36, h - 0.9],
      ],
      14
    )
    y.laps = 0
    y.turn(
      'steel',
      x,
      b,
      z,
      [
        [0.44, h - 0.92],
        [0.44, h - 0.7],
        [0.3, h - 0.66],
        [0.28, h],
        [0, h + 0.05],
      ],
      14
    )
    y.box('steel', x, b + h - 0.95, z, 1.3, 0.1, paired ? 1.3 : 2.6, 0.02)
    // Rungs welded up the after side.
    for (let i = 0; i < 26; i++) {
      const v = b + 1.5 + i * 0.36
      if (chance(i, p.x) < 0.1) continue
      y.pipe('steel', [x - aft * 0.6, v, z - 0.17], [x - aft * 0.6, v, z + 0.17], 0.012, 4)
      for (const s of [-1, 1])
        y.pipe('steel', [x - aft * 0.6, v, z + s * 0.17], [x - aft * 0.4, v, z + s * 0.17], 0.012, 4)
    }
  })
  const dark = 0x2c2420
  if (paired) {
    if (z < 0)
      y.paint(hue.buff, 0.3, () => {
        // The portal across the two posts.
        y.beam('steel', [x, b + h - 0.45, z], [x, b + h - 0.45, -z], 0.34, 0.5, 0.03)
        y.pipe('steel', [x, b + h - 0.2, 0], [x, b + h + 5.4, 0], 0.11, 8)
        y.pipe('steel', [x, b + h + 3.6, -1], [x, b + h + 3.6, 1], 0.04, 6)
      })
    // One boom topped up over the open hatch, one lying where it fell.
    const boom = z < 0
    const heel: V = [x - 0.5, b + 1.5, z]
    const head: V = boom ? [hatch.x0 + 1.4, b + 8.2, -1.6] : [hatch.x0 - 1.2, b + 1.05, hatch.z + 1.2]
    y.paint(hue.buff, 0.24, () => derrick(y, heel, head))
    y.paint(dark, 0, () => {
      if (!boom) return
      y.wire('plain', [x, b + h - 0.6, z], head, 0.014, 0.1, 5)
      y.wire('plain', head, [x + 2.6, b + 0.7, 0.2], 0.012, 0.4, 7)
      y.wire('plain', head, [head[0], b + 3.4, head[2]], 0.012, 0, 1)
      y.wire('plain', head, [hatch.x0 + 3, b + 0.5, -7.6], 0.011, 0.5, 6)
      block(y, [head[0], head[1] - 0.35, head[2]])
      y.pipe('steel', [head[0], b + 3.4, head[2]], [head[0], b + 3.05, head[2]], 0.05)
      y.hoop('steel', [head[0], b + 2.95, head[2]], [1, 0, 0], 0.11, 0.026, 12, 5)
    })
    return
  }
  y.paint(hue.buff, 0.3, () => {
    y.pipe('steel', [x, b + h - 0.2, z], [x - 0.13 * aft, b + h + 6.4, z + 0.08], 0.085, 8)
    y.pipe('steel', [x, b + h, z - 2.6], [x, b + h, z + 2.6], 0.065, 6)
    for (const s of [-1, 1]) y.pipe('steel', [x, b + h - 1.5, z], [x, b + h, z + s * 2.4], 0.045, 6)
    y.box('steel', x + 0.3 * aft, b + h + 1.9, z, 0.7, 0.05, 0.7)
    for (const s of [-1, 1]) {
      const low = s > 0
      derrick(
        y,
        [x + 0.6 * aft, b + 1.5, s * 0.5],
        low ? [x + 8.6 * aft, b + 1.4, s * 3.2] : [x - 6.6 * aft, b + 6.8, s * 4.9]
      )
    }
  })
  y.paint(dark, 0, () => {
    for (const t of [-1, 1]) {
      const edge = (u: number): V => {
        const q = skin(u, 4, t)
        return [q[0], q[1] + 0.45, q[2] - t * 0.1]
      }
      for (const u of [-2.4, 0, 2.4]) y.wire('plain', [x, b + h - 0.1, z + t * 0.4], edge(x + u), 0.016, 0.05, 2)
      y.wire('plain', [x, b + h, 0], [x - 6.6 * aft, b + 6.8, -4.9], 0.014, 0.12, 4)
      y.wire('plain', [x - 0.13 * aft, b + h + 6.3, 0.08], [x + 12.8 * aft, b + 0.6, t * 4.4], 0.014, 0.25, 6)
    }
    block(y, [x - 6.6 * aft, b + 6.4, -4.9])
    // A runner that parted, still swinging.
    y.wire('plain', [x, b + h, 2.5], [x + 0.6 * aft, b + 2.4, 3.6], 0.012, 0.2, 6)
  })
}
function derrick(y: Yard, heel: V, head: V) {
  const at = (t: number): V => [
    heel[0] + (head[0] - heel[0]) * t,
    heel[1] + (head[1] - heel[1]) * t,
    heel[2] + (head[2] - heel[2]) * t,
  ]
  y.pipe('steel', at(0), at(0.3), 0.12, 9)
  y.pipe('steel', at(0.3), at(0.72), 0.145, 9)
  y.pipe('steel', at(0.72), at(1), 0.11, 9)
  for (const t of [0.3, 0.72, 0.985]) {
    const a = at(t - 0.008),
      b = at(t + 0.008)
    y.pipe('steel', a, b, 0.175, 9)
  }
}
function block(y: Yard, at: V) {
  y.paint(0x3a2d24, 0.1, () => {
    y.lathe(
      'steel',
      [at[0], at[1], at[2] - 0.06],
      [0, 0, 1],
      [
        [0, 0],
        [0.13, 0.01],
        [0.15, 0.06],
        [0.13, 0.11],
        [0, 0.12],
      ],
      10,
      true
    )
  })
}
const poop: Maker = (y, p) => {
  y.paint(hue.house, 0.34, () => {
    y.laps = 0.6
    const n = 5
    for (let i = 0; i < n; i++)
      y.box('steel', p.x - p.w / 2 + ((i + 0.5) * p.w) / n, p.y, p.z, p.w / n, p.h - 0.2, p.d, 0, {
        ...(i ? { left: true as const } : {}),
        ...(i < n - 1 ? { right: true as const } : {}),
        top: true,
        bottom: true,
      })
    y.laps = 0
    y.box('steel', p.x, p.y + p.h - 0.2, p.z, p.w + 0.5, 0.16, p.d + 0.5, 0.02)
    // Emergency steering, and the crew's other bench.
    y.box('steel', p.x + 0.8, p.y + p.h - 0.04, p.z, 3, 1.1, 2.8, 0.05)
  })
  for (const s of [-1, 1]) {
    y.paint(0x7c8a78, 0.4, () =>
      y.box('steel', p.x + 2.2 * s, p.y + 0.12, p.z + s * (p.d / 2 + 0.02), 0.78, 1.6, 0.05, 0.02)
    )
    for (const x of [-2.6, 0, 2.8])
      y.paint(0x0a0908, 0, () =>
        y.lathe(
          'brass',
          [p.x + x, p.y + 1.2, p.z + s * (p.d / 2)],
          [0, 0, s],
          [
            [0.2, 0],
            [0.2, 0.03],
            [0.14, 0.03],
            [0, 0.004],
          ],
          14
        )
      )
  }
  decal(y, 'spray3', [p.x - 0.4, p.y + 0.85, p.z + p.d / 2 + 0.012], [0, 0, 1], 2.4, 0.9, 0.9)
}
const funnel: Maker = (y, p) => {
  // Raked, buff with the black top of her last owner, dented on one side.
  const at = (a: number, t: number, r = 1): V => {
    const dent = 0.16 * Math.exp(-(((a - 2.1) / 0.5) ** 2) - ((t - 0.5) / 0.14) ** 2)
    const k = r - dent
    return [p.x - t * 0.65 + 2.4 * cos(a) * k, p.y + p.h * t, p.z + 1.95 * sin(a) * k]
  }
  const band = (t0: number, t1: number, colour: number, cover: number, r = 1, turnIn = false) =>
    y.paint(colour, cover, () =>
      y.sheetOf('sheet', 28, max(1, Math.round((t1 - t0) * 8)), (u, v) => {
        const a = (turnIn ? u : -u) * PI * 2 + PI,
          t = t0 + (t1 - t0) * v
        const n = Math.hypot(cos(a) / 2.4, sin(a) / 1.95) * (turnIn ? -1 : 1)
        return { p: at(a, t, r), n: [cos(a) / 2.4 / n, 0.08, sin(a) / 1.95 / n], t: [-a * 2.2, t * p.h] }
      })
    )
  y.laps = 0.7
  band(0, 0.62, hue.buff, 0.36)
  band(0.62, 0.7, 0x2f5a78, 0.34)
  band(0.7, 1, hue.black, 0.3)
  y.laps = 0
  band(0.62, 1, 0x0c0a09, 1, 0.93, true)
  y.paint(hue.black, 0.2, () => {
    for (const [t, r] of [
      [0.02, 1.02],
      [0.62, 1.012],
      [0.7, 1.012],
      [0.995, 1.02],
    ]) {
      const loop = Array.from({ length: 23 }, (_, i) => at((i / 22) * PI * 2, t, r))
      y.run('steel', loop, 0.035, 4)
    }
    // Uptakes inside, steam pipe and whistle outside.
    for (const s of [-1, 1])
      y.pipe('steel', [p.x - 0.2 + s * 0.9, p.y + 1, p.z], [p.x - 0.65 + s * 0.9, p.y + p.h - 0.35, p.z], 0.62, 12)
    y.run(
      'steel',
      [
        [p.x + 2.6, p.y, p.z + 0.5],
        [p.x + 2.1, p.y + p.h * 0.92, p.z + 0.5],
      ],
      0.06,
      7
    )
    y.pipe('brass', [p.x + 2.1, p.y + p.h * 0.92, p.z + 0.5], [p.x + 2.1, p.y + p.h * 1.02, p.z + 0.5], 0.1, 8)
  })
  // Guys to the casing.
  y.paint(0x2c2420, 0, () => {
    for (const s of [-1, 1])
      for (const e of [-1, 1])
        y.wire(
          'plain',
          at(s > 0 ? 0.9 * e : PI - 0.9 * e, 0.86),
          [p.x + s * 4.6, p.y, p.z + e * 3.3],
          0.013,
          0.08,
          3
        )
  })
}
const lifeboat: Maker = (y, p) => {
  // Clinker boat stove in and left in the chocks, canvas gone.
  const n = 14,
    m = 7
  const hull = (u: number, v: number, s: number, inset = 0): V => {
    const e = u * 2 - 1
    const w = (p.d / 2) * (1 - abs(e) ** 2.6) * (0.25 + 0.75 * v ** 0.55) - inset
    const sheer = 0.26 * e * e
    return [
      p.x + e * (p.w / 2) * (0.93 + 0.07 * v),
      p.y + 0.22 + (p.h - 0.42) * v + sheer * v + 0.1 * e * e * (1 - v),
      p.z + s * max(0, w),
    ]
  }
  for (const s of [-1, 1])
    for (const inner of [false, true])
      y.paint(inner ? 0x8a7a62 : hue.white, inner ? 0.2 : 0.55, () =>
        y.sheetOf('wood', n, m, (u, v) => {
          const t = s > 0 !== inner ? u : 1 - u
          const q = hull(t, v, s, inner ? 0.03 : 0)
          const k = inner ? -1 : 1
          const e = t * 2 - 1
          return { p: q, n: [k * e * 0.3, k * -0.4 * (1 - v), k * s * 0.86], t: [q[0], v * 1.2] }
        })
      )
  y.paint(0x6e5a40, 0.1, () => {
    for (const t of [0.22, 0.42, 0.62, 0.8]) {
      const a = hull(t, 0.82, -1, 0.02),
        b = hull(t, 0.82, 1, 0.02)
      y.beam('wood', a, b, 0.2, 0.035)
    }
    y.run(
      'wood',
      Array.from({ length: 11 }, (_, i) => hull(i / 10, 1, 1)),
      0.035,
      5
    )
    y.run(
      'wood',
      Array.from({ length: 11 }, (_, i) => hull(i / 10, 1, -1)),
      0.035,
      5
    )
    for (const e of [-1.7, 1.7]) y.box('wood', p.x + e, p.y, p.z, 0.16, 0.34, 1.5, 0.02)
  })
  davits(y, p.x, p.z < 0 ? -1 : 1, true)
  davits(y, p.x, p.z < 0 ? 1 : -1, false)
}
function davits(y: Yard, x: number, s: number, full: boolean) {
  y.paint(hue.white, 0.3, () => {
    for (const e of [-2.6, 2.6]) {
      const foot: V = [x + e, level.boat, s * 7.25]
      const over = full ? -0.5 : 0.9
      y.run(
        'steel',
        [
          foot,
          [foot[0], foot[1] + 2.1, foot[2]],
          [foot[0], foot[1] + 2.75, foot[2] + s * over * 0.4],
          [foot[0], foot[1] + 2.95, foot[2] + s * over],
        ],
        0.07,
        8
      )
      y.box('steel', foot[0], level.boat, foot[2], 0.34, 0.16, 0.34, 0.03)
      if (!full) {
        // Falls hanging empty: somebody did launch this one.
        y.paint(hue.rope, 1, () => {
          y.wire(
            'plain',
            [foot[0], foot[1] + 2.85, foot[2] + s * over],
            [foot[0] + 0.1, 3.4 - e * 0.4, foot[2] + s * (over + 0.5)],
            0.016,
            0,
            6
          )
        })
        block(y, [foot[0] + 0.1, 3.3 - e * 0.4, foot[2] + s * (over + 0.5)])
      }
    }
  })
}
const tent: Maker = (y, p) => {
  // Two poles and somebody's father's army canvas, sewn from three widths.
  const w = p.w / 2 + 0.35,
    d = p.d / 2,
    h = p.h
  const cloth = (s: number, t: number, v: number, out = 0): V => {
    // It hangs between the ridge and the pegs, and pulls into folds toward them.
    const pull = abs(sin(t * PI * 3))
    const fold = 0.028 * sin(t * 31 + s) * sin(PI * v) + 0.014 * sin(t * 67 - v * 5) * (1 - v)
    const drop = 0.13 * sin(PI * t) * sin(PI * v) + 0.07 * sin(PI * t) * v * v - fold - out
    const hem = 0.06 * pull * (1 - v) ** 4
    return [p.x + s * (w * (1 - v) - 0.1 * pull * (1 - v) ** 3), p.y + h * v - drop + hem, p.z + d * (2 * t - 1)]
  }
  const sheet = (
    s: number,
    tint: number,
    t0: number,
    t1: number,
    v0: number,
    v1: number,
    nu: number,
    nv: number,
    out = 0
  ) =>
    y.paint(tint, 1, () =>
      y.sheetOf('plain', nu, nv, (u, k) => {
        const t = t0 + (t1 - t0) * (s > 0 ? 1 - u : u),
          v = v0 + (v1 - v0) * k
        const q = cloth(s, t, v, out),
          a = cloth(s, t + 0.01, v, out),
          b = cloth(s, t, v + 0.01, out)
        const e = [a[0] - q[0], a[1] - q[1], a[2] - q[2]],
          f = [b[0] - q[0], b[1] - q[1], b[2] - q[2]]
        const n = [f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]]
        const l = s / Math.hypot(n[0], n[1], n[2])
        return { p: q, n: [-n[0] * l, -n[1] * l, -n[2] * l] as V, t: [t, v] }
      })
    )
  for (const s of [-1, 1]) {
    ;[0x8d8152, 0x82774c, 0x958a5e].forEach((tint, i) => {
      sheet(s, tint, i / 3, (i + 1) / 3, 0.13, 1, 8, 7)
      // Rust and last night's rain have climbed the hem.
      sheet(s, 0x5d4a30, i / 3, (i + 1) / 3, 0, 0.13, 8, 1)
    })
    for (const t of [1 / 3, 2 / 3]) sheet(s, 0x6a6040, t - 0.008, t + 0.008, 0, 1, 1, 7, 0.006)
    sheet(s, 0x6a6040, 0, 1, 0.965, 1, 12, 1, 0.006)
  }
  // One patch, from another coat.
  sheet(1, 0x5f6b58, 0.42, 0.56, 0.46, 0.66, 3, 2, 0.008)
  y.paint(hue.rope, 1, () => {
    for (const e of [-1, 1]) {
      y.pipe('wood', [p.x, p.y, p.z + e * (d - 0.03)], [p.x, p.y + h + 0.08, p.z + e * (d - 0.03)], 0.02)
      y.wire('plain', [p.x, p.y + h, p.z + e * d], [p.x + 0.1, p.y + 0.05, p.z + e * (d + 0.8)], 0.007, 0.02, 2)
    }
    for (const s of [-1, 1])
      for (const t of [0, 1 / 3, 2 / 3, 1]) {
        const q = cloth(s, t, 0)
        y.wire('plain', q, [q[0] + s * 0.26, p.y + 0.02, q[2]], 0.006, 0, 1)
      }
  })
  y.paint(0x6f3a33, 1, () => y.box('plain', p.x, p.y + 0.01, p.z, 1.3, 0.05, 1.85, 0.02))
  y.paint(0x31506e, 1, () => y.box('plain', p.x - 0.2, p.y + 0.05, p.z - 0.62, 0.7, 0.12, 0.4, 0.05))
}
const plank: Maker = (y, p) => {
  y.paint(0x9c8258, 0.05, () => {
    for (const s of [-1, 1]) y.box('wood', p.x + s * 0.145, p.y, p.z, 0.27, 0.055, p.d, 0.008)
    for (const z of [-1.4, 0.6]) y.box('wood', p.x, p.y - 0.05, p.z + z, 0.56, 0.05, 0.12)
  })
  y.paint(hue.black, 0.2, () => {
    // Stones and a shackle hold the inboard end down.
    y.box('steel', p.x, p.y + 0.055, p.z - 1.5, 0.5, 0.18, 0.3, 0.05)
  })
}
const compassStand: Maker = (y, p) => {
  y.paint(0x6b4526, 0.3, () =>
    y.turn(
      'wood',
      p.x,
      p.y,
      p.z,
      [
        [0.24, 0],
        [0.24, 0.08],
        [0.17, 0.14],
        [0.16, 0.78],
        [0.22, 0.84],
        [0.22, 0.92],
      ],
      10
    )
  )
  y.paint(0x8a6a34, 0, () =>
    y.turn(
      'brass',
      p.x,
      p.y,
      p.z,
      [
        [0.23, 0.92],
        [0.23, 1.02],
        [0.19, 1.04],
      ],
      18
    )
  )
  y.paint(0xffffff, 1, () => {
    const c = p.y + 1.02
    y.within(turnTo(p.x, c, p.z), () => picture(y, 'compass', 0.19))
  })
}
/** Frame whose +Z looks straight up from a point. */
const turnTo = (x: number, y: number, z: number) => new T.Matrix4().makeRotationX(-PI / 2).setPosition(x, y, z)
/** A round picture in the current frame, facing +Z. */
export function picture(y: Yard, name: Picture, r: number) {
  const [a, b, c] = plot(name)
  const n = 20
  const ring = Array.from({ length: n }, (_, i) => [cos((i / n) * PI * 2), sin((i / n) * PI * 2)] as const)
  y.face(
    'picture',
    ring.map(([u, v]): V => [u * r, v * r, 0]),
    ring.map(([u, v]): Flat => [a[0] + (b[0] - a[0]) * (u / 2 + 0.5), a[1] + (c[1] - a[1]) * (v / 2 + 0.5)])
  )
}
/** The bell on its bracket, forward of the windlass, with a lanyard. */
export const bell = { x: 60.05, y: deckAt(60) + 1.62, z: 0 } as const

export const topside: Partial<Record<Kind, Maker>> = {
  hatch: covered,
  coaming,
  mast,
  winch,
  windlass,
  poop,
  funnel,
  vent: mushroom,
  bollard: bollards,
  lifeboat,
  tent,
  plank,
  compass: compassStand,
}
export function* fitOut(ship: Ship) {
  const y = ship.part('deck')
  for (const p of pieces) {
    const make = topside[p.kind]
    if (!make) continue
    make(y, p, ship)
    yield
  }
  dressing(y)
  yield
  names(y)
  yield
}
/** Loose gear, and what thirty summers of visitors have left. */
function dressing(y: Yard) {
  // Hatch number three: beams left across, boards lying on them, a net.
  const d = deckAt(16)
  y.paint(hue.house, 0.18, () => {
    for (const x of [13.4, 16.6, 19.6])
      y.beam('steel', [x, d + 0.5, -hatch.z], [x, d + 0.5, hatch.z], 0.2, 0.36, 0.01)
  })
  for (let i = 0; i < 11; i++) {
    const k = [13.4, 16.6][i % 2]
    const z = -hatch.z + 0.5 + chance(i, 4) * (2 * hatch.z - 1)
    if (abs(z) < 1.9) continue
    y.paint(0x8b8272, 0.05, () =>
      y.beam(
        'wood',
        [k, d + 0.71, z],
        [k + (i % 2 ? 3 : 3.2), d + 0.71 - (i === 5 ? 0.9 : 0), z + 0.4 * (chance(i, 6) - 0.5)],
        0.6,
        0.06
      )
    )
  }
  // Mooring rope gone stiff, a drum, planks, bottles: the usual.
  const coil = (x: number, z: number, r: number, turns: number, colour: number = hue.rope) =>
    y.paint(colour, 1, () => {
      for (let i = 0; i < turns; i++)
        y.hoop(
          'plain',
          [x + 0.03 * chance(i, x), deckAt(x) + 0.03 + (i % 3) * 0.045, z + 0.03 * chance(x, i)],
          [0, 1, 0],
          r - floor(i / 3) * 0.055,
          0.026,
          14,
          4
        )
    })
  coil(-60.4, 1.8, 0.5, 9)
  coil(55.4, -4.2, 0.42, 7, 0x3a5a58)
  coil(-47.6, 5.2, 0.36, 6)
  const barrel = (x: number, z: number, lying: boolean, colour: number) =>
    y.paint(colour, 0.32, () => {
      const profile: Flat[] = [
        [0, 0],
        [0.29, 0],
        [0.29, 0.28],
        [0.305, 0.3],
        [0.29, 0.32],
        [0.29, 0.56],
        [0.305, 0.58],
        [0.29, 0.6],
        [0.29, 0.87],
        [0, 0.87],
      ]
      if (lying) y.lathe('steel', [x, deckAt(x) + 0.3, z], [0.9, 0, 0.44], profile, 11)
      else y.turn('steel', x, deckAt(x), z, profile, 11)
    })
  barrel(-38.2, -5.9, false, 0x32556e)
  barrel(-39.1, -6.1, true, 0x7a3a28)
  barrel(29.6, 6.2, true, 0x32556e)
  barrel(9.2, -6.8, false, 0x5d6a3c)
  for (let i = 0; i < 9; i++) {
    const x = -52 + i * 13.4 + 5 * chance(i, 1),
      z = (chance(i, 2) - 0.5) * 9
    if (abs(z) < 4.9 && x > -48 && x < 56) continue
    y.paint(0x7d705c, 0.04, () => {
      const a = chance(i, 3) * 3
      y.beam(
        'wood',
        [x - cos(a), deckAt(x) + 0.04, z - sin(a)],
        [x + cos(a), deckAt(x) + 0.05, z + sin(a)],
        0.2,
        0.045
      )
    })
  }
  for (let i = 0; i < 26; i++) {
    const x = -64 + 128 * chance(i, 11),
      w = beamAt(x) - 1
    const z = (chance(i, 12) - 0.5) * 2 * w
    if (x > -18 && x < 8) continue
    decal(
      y,
      chance(i, 13) > 0.62 ? 'sand' : 'drip',
      [x, deckAt(x) + 0.006, z],
      [0, 1, 0],
      1 + 1.7 * chance(i, 14),
      0.8 + 1.4 * chance(i, 15),
      0.75,
      chance(i, 16) * 6
    )
  }
  // Fire on the forecastle: a ring of stones on a sheet of iron.
  const fx = 56.35,
    fz = -0.2,
    fy = deckAt(fx)
  y.paint(0x4a4540, 1, () => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2
      y.turn(
        'plain',
        fx + cos(a) * 0.36,
        fy,
        fz + sin(a) * 0.36,
        [
          [0.1, 0],
          [0.12, 0.05 + 0.03 * chance(i)],
          [0.06, 0.13],
          [0, 0.14],
        ],
        6,
        true
      )
    }
  })
  y.paint(0x17120f, 1, () => {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3
      y.pipe(
        'plain',
        [fx + cos(a) * 0.26, fy + 0.03, fz + sin(a) * 0.26],
        [fx - cos(a) * 0.1, fy + 0.13, fz - sin(a) * 0.1],
        0.026,
        5
      )
    }
  })
  bellPost(y)
  signs(y)
  // The hawsepipes, and the cable that still holds the anchor.
  for (const s of [-1, 1]) {
    const p = skin(62.6, 3.25, s),
      q = skin(62.6, 2.2, s)
    y.paint(hue.black, 0.18, () => {
      y.hoop('steel', [p[0], p[1], p[2] + s * 0.06], [0, 0.35, s], 0.42, 0.11, 18, 7)
      anchor(y, [p[0], p[1] - 0.5, p[2] + s * 0.26], s, s > 0)
      if (s < 0)
        cable(
          y,
          [
            [p[0], p[1], p[2] + s * 0.18],
            [q[0], q[1], q[2] + s * 0.16],
            [q[0] + 0.3, 0.4, q[2] + s * 0.5],
            [q[0] + 1.4, -1.5, q[2] + s * 2],
          ],
          0.24
        )
    })
  }
}
function anchor(y: Yard, at: V, s: number, home: boolean) {
  if (!home) return
  const [x, h, z] = at
  y.beam('steel', [x, h + 0.7, z - s * 0.12], [x, h - 0.75, z - s * 0.02], 0.2, 0.2, 0.03)
  y.beam('steel', [x - 0.62, h - 0.8, z], [x + 0.62, h - 0.8, z], 0.3, 0.3, 0.05)
  for (const e of [-1, 1]) {
    y.beam(
      'steel',
      [x + e * 0.52, h - 0.82, z + s * 0.06],
      [x + e * 0.62, h + 0.22, z + s * 0.12],
      0.22,
      0.12,
      0.03
    )
    y.beam('steel', [x + e * 0.62, h + 0.2, z + s * 0.12], [x + e * 0.58, h + 0.42, z + s * 0.06], 0.1, 0.08, 0.02)
  }
}
function bellPost(y: Yard) {
  const { x, z } = bell,
    d = deckAt(x)
  y.paint(hue.white, 0.3, () => {
    for (const s of [-1, 1]) y.pipe('steel', [x, d, z + s * 0.34], [x, d + 2.02, z + s * 0.34], 0.035, 8)
    y.pipe('steel', [x, d + 2.02, z - 0.34], [x, d + 2.02, z + 0.34], 0.035, 8)
  })
}
/** Bronze, turned, and cast with the name she had for four years. Hung from
 * the origin so that it can swing. */
export function bellCast(y: Yard) {
  y.sky = 1
  y.paint(0x9a7434, 0, () => {
    y.turn(
      'brass',
      0,
      -0.36,
      0,
      [
        [0.2, 0],
        [0.195, 0.03],
        [0.15, 0.09],
        [0.125, 0.2],
        [0.11, 0.27],
        [0.05, 0.31],
        [0, 0.315],
      ],
      20,
      true
    )
    y.turn(
      'brass',
      0,
      -0.36,
      0,
      [
        [0.02, 0.27],
        [0.11, 0.2],
        [0.135, 0.09],
        [0.185, 0.0],
      ],
      20,
      true
    )
    y.pipe('brass', [0, -0.06, 0], [0, 0.03, 0], 0.025)
  })
  y.paint(0x2a2320, 0, () => {
    y.pipe('plain', [0, -0.12, 0], [0, -0.38, 0], 0.012, 5)
    y.turn(
      'plain',
      0,
      -0.44,
      0,
      [
        [0, 0],
        [0.03, 0.02],
        [0.03, 0.05],
        [0, 0.07],
      ],
      8,
      true
    )
  })
  y.paint(hue.rope, 1, () => y.wire('plain', [0, -0.42, 0], [0.02, -0.92, 0], 0.012, 0, 3))
  y.sky = undefined
}
function signs(y: Yard) {
  // "Accesul interzis", on a post beside the ladder that everybody uses.
  const x = -51.8,
    z = 7.35,
    d = deckAt(x)
  y.paint(0x7a7266, 0.3, () => {
    for (const e of [-0.42, 0.42]) y.pipe('steel', [x + e, d, z], [x + e, d + 1.65, z], 0.022, 6)
    y.box('steel', x, d + 0.92, z, 1.12, 0.72, 0.03)
  })
  decal(y, 'forbidden', [x, d + 1.28, z + 0.016], [0, 0, 1], 1.1, 0.69, 1)
  decal(y, 'forbidden', [x, d + 1.28, z - 0.016], [0, 0, -1], 1.1, 0.69, 1)
}
/** Names on her bow and stern, draught marks, and the galleries of paint. */
function names(y: Yard) {
  const on = (name: Picture, x: number, row: number, s: number, w: number, h: number, k = 1) => {
    // Laid on the shell in strips, so the letters follow the flare.
    const n = max(1, Math.ceil(w / 0.9)),
      uv = plot(name)
    const rows = 0.2175
    y.paint(0xffffff, k, () => {
      for (let i = 0; i < n; i++) {
        const at = (t: number, v: number): V => skin(x + s * (t - 0.5) * w, row + (v - 0.5) * h * rows, s, -0.014)
        const mix = (t: number, v: number): Flat => [
          uv[0][0] + (uv[1][0] - uv[0][0]) * t,
          uv[0][1] + (uv[2][1] - uv[0][1]) * v,
        ]
        const a = i / n,
          b = (i + 1) / n
        y.face('picture', [at(a, 0), at(b, 0), at(b, 1), at(a, 1)], [mix(a, 0), mix(b, 0), mix(b, 1), mix(a, 1)])
      }
    })
  }
  for (const s of [-1, 1]) {
    on('oldName', 53.4, 2.99, s, 6.4, 0.95, 0.8)
    on('name', 52.6, 2.86, s, 7.4, 0.92, 0.95)
    on('name', -60.4, 2.86, s, 5.2, 0.72, 0.9)
    on('port', -60.2, 2.68, s, 2.8, 0.5, 0.85)
    on('scale', 60.4, 1.9, s, 0.42, 3.6, 0.9)
    on('scale', -58.6, 1.9, s, 0.42, 3.6, 0.9)
  }
  on('spray5', -44.6, 2.36, 1, 4.6, 1.7)
  on('spray0', -31, 2.5, 1, 4.6, 1.9)
  on('spray2', 24.4, 2.25, 1, 4.4, 1.6)
  on('spray7', 34.6, 2.5, 1, 6.6, 3)
  on('spray6', 5.6, 2.62, 1, 3.6, 1.7)
  on('spray1', -26, 2.4, -1, 4.2, 1.8)
  // On the house, where the wind does not reach the can.
  const f = (name: Picture, at: V, n: V, w: number, h: number, tilt = 0) => decal(y, name, at, n, w, h, 0.92, tilt)
  f('spray4', [-12.8, 7.24, 5.64], [0, 0, 1], 2, 0.76, 0.03)
  f('spray1', [2.9, 7.2, -5.64], [0, 0, -1], 2.2, 0.95)
  f('spray0', [5.83, 7, 1.05], [1, 0, 0], 1.6, 0.7, 0.05)
  f('poem', [5.83, 9.15, -0.1], [1, 0, 0], 2.3, 1.1)
  f('spray2', [-17.03, 7.2, -2.6], [-1, 0, 0], 2.6, 0.95, -0.04)
  f('spray6', [-10, boat.floor + 1.05, 3.62], [0, 0, 1], 3, 1.5, 0.02)
  f('spray5', [-7.4, boat.floor + 0.95, -3.62], [0, 0, -1], 2.8, 1.05)
}
