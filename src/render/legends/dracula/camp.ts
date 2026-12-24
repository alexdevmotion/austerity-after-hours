import * as T from 'three'
import { hearth, pavilion, rampart, stores, tents, wagons, type Tent } from '../../../legends/dracula/memory.ts'
import { curtain, drawWell, roundTower, squareTower, weathered, well } from './castle.ts'
import { grainAt, Mason, type Hole, type V } from './mason.ts'

const { PI, sin, cos, min, max, abs, hypot } = Math
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (x: number, a: number, b: number) => {
  const t = max(0, min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** The seam where the camp meets the slope under the castle. */
export const slopeAt = -25
/** Height of the ground: flat where anybody walks, then up to the walls and
 * away to the woods. */
export function terrain(x: number, z: number) {
  const side = max(0, abs(x) - 26),
    back = max(0, z - 25)
  const roll = (grainAt(x * 0.05, 3, z * 0.05) - 0.42) * 5 * ease(max(side, back), 2, 26)
  const climb = 6.4 * ease(slopeAt - z, 0, 13) * (0.55 + 0.45 * ease(24 - abs(x), -14, 12))
  return max(roll, climb + roll * 0.4) + 0.07 * (grainAt(x * 0.7, 1, z * 0.7) - 0.5) * ease(max(side, back), 0, 3)
}

/** Cloth, and the colour of its bands and valance. */
const cloths: readonly (readonly [V, V])[] = [
  [
    [0.86, 0.72, 0.5],
    [0.42, 0.1, 0.07],
  ],
  [
    [0.24, 0.33, 0.27],
    [0.86, 0.68, 0.36],
  ],
  [
    [0.52, 0.07, 0.055],
    [0.98, 0.62, 0.2],
  ],
]
/** A round tent of striped canvas. The second texture coordinate is how much
 * of the lamp inside comes through the cloth. */
function pitch(m: Mason, t: Tent, i: number) {
  const grand = t.tone === 2
  const gores = grand ? 28 : 16
  const eave = grand ? 2.35 : 1.5
  // Somebody is awake in every other tent.
  const lamp = grand ? 1 : [0.75, 0, 0.5, 0.16, 0, 0.9, 0.4, 0.12, 0.62, 0, 0.3, 0.5][i % 12]
  // The door looks at the middle of the camp.
  const door = grand ? 0 : Math.atan2(-t.x, 2 - t.z)
  const glow = (y: number) => lamp * Math.exp(-(((y - eave * 0.86) / (t.h * 0.36)) ** 2))
  m.at(t.x, 0, t.z, door, () => {
    for (let g = 0; g < gores; g++) {
      const a0 = ((g - 0.5) / gores) * PI * 2,
        a1 = ((g + 0.5) / gores) * PI * 2
      const hue = cloths[t.tone][Number(g % 4 === 2)]
      const shade = 0.86 + 0.2 * grainAt(g * 1.7, i, 2)
      const at = (u: number, r: number, y: number) => {
        const a = mix(a0, a1, u)
        // Canvas hangs in between its poles.
        const s = r * (1 - 0.05 * sin(PI * u) * (r > 0.5 ? 1 : 0))
        return [sin(a) * s, y - (r > 0.5 ? 0.05 * sin(PI * u) : 0), cos(a) * s] as V
      }
      m.dyed([hue[0] * shade, hue[1] * shade, hue[2] * shade], () => {
        const open = g === 0 || (grand && (g === 1 || g === gores - 1))
        if (!open)
          m.sheetOf('canvas', 2, 2, (u, v) => {
            const y = eave * v
            const p = at(u, t.r * (1.03 - 0.05 * v), y)
            const a = mix(a0, a1, u)
            return { p, n: [sin(a), 0.05, cos(a)], t: [g + u, glow(y) * (0.5 + 0.5 * v)] }
          })
        else {
          // Flaps tied back on either side, and a carpet in the light.
          const s = g === 1 ? 1 : g === 0 ? 0 : -1
          for (const e of s ? [s] : [-1, 1]) {
            const a = e < 0 ? a0 : a1
            const p0: V = [sin(a) * t.r, 0, cos(a) * t.r],
              p1: V = [sin(a) * t.r * 0.98, eave, cos(a) * t.r * 0.98]
            m.sheetOf('canvas', 1, 2, (u, v) => ({
              p: [
                mix(p0[0], p1[0], v) + u * e * (0.14 - 0.1 * v),
                eave * v,
                mix(p0[2], p1[2], v) + u * (0.42 - 0.2 * abs(v - 0.5)),
              ],
              n: [-e * 0.9, 0, 0.3],
              t: [g + u, glow(eave * v) * 1.1],
            }))
          }
        }
        // The roof sweeps up to the pole.
        m.sheetOf('canvas', 2, 4, (u, v) => {
          const r = (t.r * 0.98 + 0.12 * (1 - v)) * (1 - v) ** 1.28 + 0.05
          const y = eave + (t.h - eave) * v
          const a = mix(a0, a1, u)
          const n = new T.Vector3(sin(a), 0.75 + 0.3 * (1 - v), cos(a)).normalize()
          return { p: at(u, r, y), n: [n.x, n.y, n.z], t: [g + u, glow(y)] }
        })
      })
      // A scalloped valance in the other colour.
      const other = cloths[t.tone][Number(g % 4 !== 2)]
      m.dyed([other[0] * shade, other[1] * shade, other[2] * shade], () =>
        m.sheetOf('canvas', 4, 1, (u, v) => {
          const a = mix(a0, a1, u)
          const r = t.r * 0.98 + 0.13
          const y = eave - (1 - v) * (grand ? 0.42 : 0.26) * (0.45 + 0.55 * sin(PI * u))
          return { p: [sin(a) * r, y, cos(a) * r], n: [sin(a), 0, cos(a)], t: [g + u, glow(y) * 0.7] }
        })
      )
      if (g % (grand ? 4 : 4) === 2) {
        const a = a0
        const r = t.r + (grand ? 2.1 : 1.15)
        m.beam('rope', [sin(a) * t.r, eave, cos(a) * t.r], [sin(a) * r, 0.05, cos(a) * r], 0.022)
        m.beam('planks', [sin(a) * r, -0.05, cos(a) * r], [sin(a) * (r + 0.1), 0.24, cos(a) * (r + 0.1)], 0.05)
      }
    }
    if (lamp > 0.1)
      m.dyed([0.9, 0.22, 0.12], () => {
        const w = grand ? 1.5 : 0.62
        m.box('cloth', 0, 0.012, t.r * 0.62, w * 2, 0.012, t.r * 1.3)
      })
    // What is seen of the inside: the far side of the canvas, and the pole.
    m.beam('planks', [0, 0, 0], [0, t.h + 0.28, 0], 0.09)
    m.turn(
      'gilt',
      0,
      t.h + 0.02,
      0,
      [
        [0.02, 0],
        [0.09, 0.09],
        [0.09, 0.14],
        [0.02, 0.24],
        [0.05, 0.3],
        [0.01, 0.37],
      ],
      8,
      true
    )
    if (grand) crescent(m, t.h + 0.66, 0.24)
  })
}
/** Horns up, as on every pole of the sultan's. */
function crescent(m: Mason, y: number, r: number) {
  const n = 12
  for (const s of [0, 1]) {
    const pts: V[] = []
    for (let i = 0; i <= n; i++) {
      const a = PI * (0.86 + (1.28 * i) / n)
      pts.push([cos(a) * r, y + sin(a) * r, 0])
    }
    for (let i = 0; i < n; i++) {
      const w = (k: number) => 0.34 * sin((PI * k) / n) * r
      const inner = (k: number): V => {
        const p = pts[k],
          l = hypot(p[0], p[1] - y)
        return [p[0] * (1 - w(k) / l), y + (p[1] - y) * (1 - w(k) / l), 0]
      }
      // The horns end in a point: three corners there, not four.
      const patch = [pts[i], pts[i + 1], ...(i < n - 1 ? [inner(i + 1)] : []), ...(i ? [inner(i)] : [])]
      m.face('gilt', s ? patch.reverse() : patch)
    }
  }
}
function wheel(m: Mason, x: number, z: number, r: number) {
  const n = 14
  for (let i = 0; i < n; i++) {
    const a = (PI * 2 * i) / n,
      b = (PI * 2 * (i + 1)) / n
    m.beam('planks', [x + cos(a) * r, r + sin(a) * r, z], [x + cos(b) * r, r + sin(b) * r, z], 0.09, 0.09)
    if (i % 2) m.beam('planks', [x, r, z], [x + cos(a) * r, r + sin(a) * r, z], 0.045, 0.05)
  }
  m.within(new T.Matrix4().makeRotationX(PI / 2).setPosition(x, r, z), () =>
    m.turnFace('iron', 0, 0, 0, 0.13, 0.2, true, 8)
  )
}
function wagon(m: Mason, i: number) {
  const w = wagons[i]
  m.at(w.x, 0, w.z, w.yaw, () => {
    const long = max(w.w, w.d),
      wide = min(w.w, w.d)
    for (const x of [-long * 0.31, long * 0.31]) {
      for (const s of [-1, 1]) wheel(m, x, s * (wide / 2 - 0.06), 0.52)
      m.beam('planks', [x, 0.52, -wide / 2], [x, 0.52, wide / 2], 0.1)
    }
    m.box('planks', 0, 0.68, 0, long * 0.94, 0.08, wide * 0.74, 0.015)
    for (const s of [-1, 1]) {
      m.box('planks', 0, 0.76, s * wide * 0.37, long * 0.94, 0.42, 0.05, 0.012)
      for (let k = -2; k <= 2; k++) m.box('planks', k * long * 0.2, 0.6, s * wide * 0.4, 0.07, 0.62, 0.05)
      m.box('planks', s * long * 0.47, 0.76, 0, 0.05, 0.36, wide * 0.72, 0.012)
    }
    m.beam('planks', [long * 0.47, 0.6, 0.22], [long * 0.47 + 1.5, 0.12, 0.05], 0.08)
    m.beam('planks', [long * 0.47, 0.6, -0.22], [long * 0.47 + 1.5, 0.12, -0.05], 0.08)
    // Powder, all the way from Adrianople.
    for (let k = 0; k < 7; k++) {
      const x = (-1.05 + 0.52 * (k % 4) + (k > 3 ? 0.26 : 0)) * (long / 3.8),
        y = 0.76 + (k > 3 ? 0.46 : 0),
        z = k > 3 ? 0 : (k % 2 ? 0.24 : -0.24) * wide * 0.5
      m.dyed([0.8, 0.62, 0.46], () =>
        m.turn(
          'planks',
          x,
          y,
          z,
          [
            [0.18, 0],
            [0.23, 0.22],
            [0.18, 0.46],
            [0.01, 0.46],
          ],
          10
        )
      )
      for (const h of [0.1, 0.34])
        m.turn(
          'iron',
          x,
          y + h,
          z,
          [
            [0.222, 0],
            [0.226, 0.03],
          ],
          10
        )
    }
  })
}
/** Hay for four thousand horses, or the corner of it that is ours. */
function fodder(m: Mason) {
  const s = stores[0]
  for (const [x, z, r, h] of [
    [0, 0, s.r, 2.3],
    [-1.5, -1.1, 1.05, 1.35],
  ]) {
    m.dyed([1.5, 1.18, 0.56], () =>
      m.sheetOf('rope', 18, 6, (u, v) => {
        const a = PI * 2 * (1 - u)
        const lump = 1 + 0.12 * (grainAt(cos(a) * 3 + x, v * 5, sin(a) * 3) - 0.5)
        const q = r * cos((v * PI) / 2) ** 0.55 * lump
        return {
          p: [s.x + x + cos(a) * q, h * v * lump, s.z + z + sin(a) * q],
          n: [cos(a) * (1 - v * 0.7), 0.25 + v, sin(a) * (1 - v * 0.7)],
          t: [u * 9, v * 4],
        }
      })
    )
    // Stalks that will not lie down.
    for (let i = 0; i < 54; i++) {
      const a = i * 2.39996,
        v = (i / 54) * 0.94
      const q = r * cos((v * PI) / 2) ** 0.55
      const p: V = [s.x + x + cos(a) * q, h * v, s.z + z + sin(a) * q]
      const l = 0.2 + 0.2 * grainAt(i, 4, 1)
      m.dyed([1.7, 1.4, 0.72], () =>
        m.beam(
          'rope',
          p,
          [p[0] + cos(a + 0.6) * l, p[1] + 0.1 - 0.25 * grainAt(i, 9, 2), p[2] + sin(a + 0.6) * l],
          0.012
        )
      )
    }
  }
  m.beam('planks', [s.x + 1.7, 0, s.z + 0.4], [s.x + 1.15, 1.75, s.z + 0.2], 0.045)
}
function campfire(m: Mason) {
  m.at(hearth.x, 0, hearth.z, 0.4, () => {
    for (let i = 0; i < 11; i++) {
      const a = (PI * 2 * i) / 11
      m.at(cos(a) * 0.72, -0.04, sin(a) * 0.72, a * 3, () =>
        m.box('masonry', 0, 0, 0, 0.3 + 0.08 * (i % 3), 0.2, 0.24, 0.05)
      )
    }
    for (let i = 0; i < 6; i++) {
      const a = (PI * 2 * i) / 6 + 0.3
      m.dyed([0.35, 0.3, 0.28], () =>
        m.beam('bark', [cos(a) * 0.55, 0.05, sin(a) * 0.55], [-cos(a) * 0.08, 0.36, -sin(a) * 0.08], 0.11)
      )
    }
    m.turnFace('ember', 0, 0.06, 0, 0.42, 0, true, 12)
    for (let i = 0; i < 3; i++) {
      const a = (PI * 2 * i) / 3
      m.beam('iron', [cos(a) * 0.95, 0, sin(a) * 0.95], [0, 1.95, 0], 0.035)
    }
    m.beam('iron', [0, 1.9, 0], [0, 1.22, 0], 0.014)
    m.turn(
      'iron',
      0,
      0.72,
      0,
      [
        [0.08, 0],
        [0.24, 0.07],
        [0.3, 0.24],
        [0.26, 0.42],
        [0.29, 0.46],
        [0.24, 0.42],
      ],
      14,
      true
    )
  })
  for (const [x, z, yaw] of [
    [-1.9, 5.4, 0.5],
    [2.5, 5.9, -0.5],
    [0.6, 7.1, 0.05],
  ])
    m.at(x, 0, z, yaw, () =>
      m.dyed([0.8, 0.74, 0.66], () => m.beam('bark', [-0.8, 0.16, 0], [0.8, 0.16, 0], 0.34, 0.32, 0.08))
    )
}
/** Lances in a rack, shields against it, saddles, sacks and jars. */
function stands(m: Mason) {
  for (const [x, z, yaw] of [
    [-4.8, 13.2, 0.3],
    [11.6, 8.4, -0.5],
    [-16.6, 1.6, 1.2],
    [6.4, -9, 0.2],
    [-7.6, -11.4, -0.2],
  ])
    m.at(x, 0, z, yaw, () => {
      for (const s of [-1, 1]) {
        m.beam('planks', [s * 0.85, 0, -0.35], [s * 0.85, 1.25, 0], 0.07)
        m.beam('planks', [s * 0.85, 0, 0.35], [s * 0.85, 1.25, 0], 0.07)
      }
      m.beam('planks', [-0.95, 1.2, 0], [0.95, 1.2, 0], 0.07)
      for (let i = 0; i < 6; i++) {
        const u = -0.7 + i * 0.28
        const top: V = [u + 0.05, 2.35 + 0.1 * (i % 3), 0.02]
        m.beam('planks', [u - 0.05, 0, 0.32], top, 0.028)
        m.beam('steel', top, [top[0] + 0.006, top[1] + 0.24, top[2] - 0.03], 0.02, 0.045)
      }
      for (let i = 0; i < 2; i++)
        m.within(new T.Matrix4().makeRotationX(-0.28).setPosition(-0.45 + i * 0.85, 0.42, 0.52), () =>
          m.dyed(i ? [0.55, 0.12, 0.09] : [0.2, 0.32, 0.3], () => {
            m.turnFace('leather', 0, 0, 0, 0.38, 0.03, false, 16)
            m.turnFace('brass', 0, 0, 0.03, 0.09, 0.04, false, 10)
          })
        )
    })
  const heap: [number, number, number][] = [
    [-9.9, 12.9, 0.4],
    [3.7, 13.1, 1.1],
    [18.4, 9.6, 2],
    [-17.8, 6.1, 0.2],
    [10.2, -7.6, 1.6],
    [-9.4, -4.6, 0.9],
    [5.6, 3.1, 2.4],
  ]
  heap.forEach(([x, z, yaw], k) =>
    m.at(x, 0, z, yaw, () => {
      for (let i = 0; i < 4; i++)
        m.dyed([1.2, 1.02, 0.74], () =>
          m.at(-0.4 + (i % 3) * 0.42, i > 2 ? 0.34 : 0, i > 2 ? 0 : (i % 2) * 0.16, i, () =>
            m.box('cloth', 0, 0, 0, 0.44, 0.34, 0.3, 0.12)
          )
        )
      m.dyed([1.1, 0.8, 0.6], () =>
        m.turn(
          'clay',
          0.95,
          0,
          0.1,
          [
            [0.09, 0],
            [0.19, 0.2],
            [0.17, 0.42],
            [0.07, 0.56],
            [0.1, 0.62],
          ],
          12,
          true
        )
      )
      if (k % 2) m.box('wood', -1.05, 0, 0, 0.7, 0.42, 0.44, 0.03)
    })
  )
  // Kettle-drums by the pavilion, hides drawn tight for the morning.
  for (const s of [-1, 1])
    m.at(s * 3.1, 0, -5.9, 0, () => {
      m.turn(
        'brass',
        0,
        0,
        0,
        [
          [0.12, 0],
          [0.38, 0.28],
          [0.44, 0.62],
        ],
        16,
        true
      )
      m.dyed([1.25, 1.08, 0.86], () => m.turnFace('leather', 0, 0.63, 0, 0.43, 0.03, true, 16))
    })
}
/** Pennants, and the horsetails of a vizier who will need them back. */
function standards(m: Mason) {
  for (const s of [-1, 1])
    m.at(s * 5.1, 0, -7.4, 0, () => {
      m.beam('planks', [0, 0, 0], [0, 4.6, 0], 0.06)
      m.turn(
        'gilt',
        0,
        4.55,
        0,
        [
          [0.03, 0],
          [0.13, 0.12],
          [0.02, 0.26],
        ],
        10,
        true
      )
      crescent(m, 5, 0.17)
      for (let i = 0; i < 9; i++) {
        const a = (PI * 2 * i) / 9
        m.dyed([0.5, 0.36, 0.26], () =>
          m.beam(
            'rope',
            [cos(a) * 0.05, 4.5, sin(a) * 0.05],
            [cos(a) * 0.17, 3.45 - 0.2 * grainAt(i, s, 3), sin(a) * 0.17],
            0.05
          )
        )
      }
    })
  const poles: [number, number, V][] = [
    [-11.4, 14.6, [0.62, 0.1, 0.08]],
    [2.2, 15.8, [0.14, 0.3, 0.24]],
    [11.2, 13.2, [0.62, 0.1, 0.08]],
    [-17.4, -8.6, [1.1, 0.72, 0.2]],
    [17.6, -8.2, [0.14, 0.3, 0.24]],
    [-5.4, 1.6, [0.62, 0.1, 0.08]],
    [12.2, 1.8, [1.1, 0.72, 0.2]],
  ]
  for (const [x, z, hue] of poles)
    m.at(x, 0, z, 0.3, () => {
      m.beam('planks', [0, 0, 0], [0, 4.1, 0], 0.05)
      m.turnFace('gilt', 0, 4.12, 0, 0.05, 0.04, true, 8)
      // Swallow-tailed, asleep on the pole until the wind gets up.
      m.dyed(hue, () =>
        m.sheetOf('cloth', 8, 3, (u, v) => {
          const tail = u > 0.7 ? (u - 0.7) * 0.9 * (1 - abs(v - 0.5) * 2) : 0
          return {
            p: [(u - tail) * 1.5, 4 - 0.75 * (1 - v) * (1 - 0.35 * u) - 0.5 * u * u, 0.12 * sin(u * 7 + z) * u],
            n: [0, 0, 1],
            t: [u, v],
          }
        })
      )
    })
}
/** Crossed stakes round the camp, with a gap to the south and one below the
 * castle, where somebody was told to keep watch. */
function stakes(m: Mason) {
  const line = (x0: number, z0: number, x1: number, z1: number) => {
    const n = Math.round(hypot(x1 - x0, z1 - z0) / 1.15)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const k = grainAt(i * 1.3, x0, z0)
      m.at(mix(x0, x1, t), 0, mix(z0, z1, t), Math.atan2(-(z1 - z0), x1 - x0) + (k - 0.5) * 0.4, () => {
        m.beam('bark', [-0.2, -0.05, 0.45], [0.12, 1.35 + 0.25 * k, -0.42], 0.075)
        m.beam('bark', [0.25, -0.05, -0.45], [-0.1, 1.3 + 0.25 * k, 0.42], 0.075)
        m.beam('bark', [-0.62, 0.66, 0], [0.62, 0.66 + 0.08 * k, 0], 0.07)
      })
    }
  }
  // And one on either side for the road, which the riders will use.
  line(-25.6, -23, -25.6, -8.6)
  line(-25.6, -1.4, -25.6, 24.4)
  line(25.6, 24.4, 25.6, 0.4)
  line(25.6, -7, 25.6, -23)
  line(-25.6, 24.9, -2.6, 24.9)
  line(2.6, 24.9, 25.6, 24.9)
  line(-24.6, -24.5, -10.8, -24.5)
  line(-6.4, -24.5, 24.6, -24.5)
}

export function drawGround() {
  const m = new Mason((x, _y, z, _ny, out) => {
    // Beaten to mud where four thousand boots go.
    let bare = 0.22 + 0.5 * grainAt(x * 0.24, 5, z * 0.24)
    for (const t of tents) bare += 0.5 * ease(hypot(x - t.x, z - t.z) - t.r, 1.9, 0)
    bare += 0.65 * ease(hypot(x - hearth.x, z - hearth.z), 5.5, 1.5)
    bare += 0.5 * ease(abs(x + 0.5 * sin(z * 0.3)), 2.4, 0.3)
    bare = max(0, min(1, bare)) * ease(max(abs(x), z), 30, 24)
    const v = 0.8 + 0.45 * grainAt(x * 0.8, 2, z * 0.8)
    out[0] = v * mix(0.74, 0.86, bare)
    out[1] = v * mix(0.86, 0.68, bare)
    out[2] = v * mix(0.62, 0.52, bare)
  })
  const n = 74
  const size = 118
  m.sheetOf('turf', n, n, (u, v) => {
    // Finer in the middle, where somebody lies in it.
    const bend = (t: number) => (t - 0.5) * (0.55 + 1.8 * (t - 0.5) ** 2) * size
    const x = bend(u),
      z = 4 - bend(v)
    const y = terrain(x, z)
    const n = new T.Vector3(y - terrain(x + 0.6, z), 0.6, y - terrain(x, z + 0.6)).normalize()
    return { p: [x, y, z], n: [n.x, n.y, n.z], t: [x, -z] }
  })
  return m
}
export function drawCamp() {
  const m = new Mason((x, y, z, ny, out) => {
    const v = 0.86 + 0.24 * grainAt(x * 1.3, y * 1.1, z * 1.3)
    // Mud up to the knee of everything.
    const low = ny > 0.8 ? 1 : 0.62 + 0.38 * ease(y, 0, 0.55)
    out[0] = v * low
    out[1] = v * low * 0.98
    out[2] = v * low * 0.95
  })
  tents.forEach((t, i) => pitch(m, t, i))
  wagons.forEach((_, i) => wagon(m, i))
  fodder(m)
  campfire(m)
  stands(m)
  standards(m)
  stakes(m)
  return m
}

const lancet = (s: number, y: number, w: number, h: number): Hole => ({
  s0: s - w / 2,
  s1: s + w / 2,
  y0: y,
  y1: y + h,
  arch: 'pointed',
  rise: w * 0.8,
  depth: 0.4,
  pane: 'glow',
})
/** Brackets of iron along the wall-walk, where the torches burn. */
export const cressets: readonly V[] = [
  [-7.4, 1.62, 1],
  [-3.4, 1.62, 1],
  [4.6, 1.62, 1],
  [8.4, 1.62, 1],
]
/** The castle on its crag, five centuries younger. Drawn in the frame of the
 * camp: the walk along the top of the wall is `rampart`. */
export function drawCastle() {
  const m = new Mason((x, y, z, ny, out) => {
    weathered(x, y - 4, z, ny, out)
    // It was limewashed for the wedding.
    out[0] *= 1.14
    out[1] *= 1.1
    out[2] *= 1.02
  })
  const h = 9
  const foot = rampart.y - (h - 0.4)
  m.at(rampart.x, foot, rampart.z, 0, () => {
    // Its walk is 2.75 deep, and the parapet starts 1.1 south of the middle.
    curtain(m, [-13, 1.6], [13, 1.6], h, 2.75, 0.5)
    curtain(m, [-34, 5], [-15.4, 1.8], h - 1.4, 2)
    curtain(m, [15.4, 1.8], [32, -2.4], h - 1.4, 2)
    roundTower(m, -12.9, 0.4, 3.1, h + 7.4, 6.6, { base: -5, sides: 18 })
    roundTower(m, 13.4, 0.2, 3.5, h + 9.6, 7.6, { base: -5, sides: 20 })
    roundTower(m, -34, 4.4, 2.7, h + 4, 5.4, { base: -5, sides: 14 })
    // Doors from the walk into the towers, and boards down to the yard.
    for (const [x, s] of [
      [10.02, -1],
      [-9.9, 1],
    ]) {
      m.at(x, h - 0.4, -0.2, (s * PI) / 2, () => {
        m.box('ashlar', -0.68, 0, 0, 0.24, 2.3, 0.3, 0.04)
        m.box('ashlar', 0.68, 0, 0, 0.24, 2.3, 0.3, 0.04)
        m.box('ashlar', 0, 2.2, 0, 1.6, 0.3, 0.34, 0.05)
        m.box('planks', 0, 0, -0.05, 1.12, 2.2, 0.08, 0.01)
        for (const y of [0.4, 1.7]) m.box('iron', 0, y, 0, 1.06, 0.07, 0.03)
        m.beam('iron', [0.38, 1.02, 0.02], [0.38, 1.02, 0.09], 0.05)
      })
    }
    const inner = -1.15
    for (let i = 0; i <= 13; i++) {
      const x = -9.6 + i * 1.48
      m.beam('planks', [x, h - 0.5, inner + 0.06], [x, h + 0.62, inner + 0.06], 0.1, 0.1, 0.015)
    }
    for (const y of [0.1, 0.56])
      m.beam('planks', [-9.8, h + y, inner + 0.06], [9.8, h + y, inner + 0.06], 0.09, 0.07, 0.012)
    for (const [x, y, z] of cressets) {
      m.beam('iron', [x, h - 0.4 + y - 0.25, z + 0.12], [x, h - 0.4 + y - 0.06, z - 0.16], 0.035)
      m.turn(
        'iron',
        x,
        h - 0.4 + y - 0.1,
        z - 0.18,
        [
          [0.03, 0],
          [0.085, 0.04],
          [0.1, 0.14],
        ],
        8
      )
    }
    // The keep and the great hall behind, with somebody still at table.
    const windows = (n: number, y: number): Hole[] =>
      Array.from({ length: n }, (_, i) => lancet(3 + i * 3.4, y, 1, 2.6))
    const [x0, x1, z0, z1, top] = [-9, 15, -27, -13, 18]
    const ring: [number, number][] = [
      [x0, z1],
      [x1, z1],
      [x1, z0],
      [x0, z0],
    ]
    for (let i = 0; i < 4; i++)
      m.wall('masonry', ring[i], ring[(i + 1) % 4], -4, top, i ? [] : windows(7, 12.6), 2.6)
    m.crenels('masonry', [x0, z1], [x1, z1], top, 0.6, 1, 1.3, 1)
    const ridge = top + 9,
      mid = (z0 + z1) / 2
    m.slope(
      [x0 - 0.6, top - 0.2, z1 - 1],
      [x1 + 0.6, top - 0.2, z1 - 1],
      [x1 - 2, ridge, mid],
      [x0 + 2, ridge, mid]
    )
    m.slope(
      [x1 + 0.6, top - 0.2, z0 + 1],
      [x0 - 0.6, top - 0.2, z0 + 1],
      [x0 + 2, ridge, mid],
      [x1 - 2, ridge, mid]
    )
    m.slope(
      [x1 + 0.6, top - 0.2, z1 - 1],
      [x1 + 0.6, top - 0.2, z0 + 1],
      [x1 - 2, ridge, mid],
      [x1 - 2, ridge, mid]
    )
    m.slope(
      [x0 - 0.6, top - 0.2, z0 + 1],
      [x0 - 0.6, top - 0.2, z1 - 1],
      [x0 + 2, ridge, mid],
      [x0 + 2, ridge, mid]
    )
    squareTower(m, -14, -24, 8.4, 24, 9, [[lancet(4.2, 17.6, 1, 2.4)]])
  })
  // Rock under the wall, down to the slope.
  const crag = (x: number, v: number) => {
    const y = mix(foot + 1.4, 2.2, v)
    const out = 0.5 + 6.4 * v ** 1.25
    const k = grainAt(x * 0.34, y * 0.4, 7) - 0.5,
      j = grainAt(x * 1.1, y * 1.2, 3) - 0.5
    const z = rampart.z + 1.7 + max(0, abs(x) - 14) * (x < 0 ? 0.16 : -0.24) + out + k * 3.4 * (0.35 + v) + j * 1.1
    return [x, y + j * 0.7 * (v > 0 ? 1 : 0), z] as const
  }
  m.sheetOf('crag', 46, 8, (u, v) => {
    const x = mix(-38, 36, u)
    const p = crag(x, 1 - v)
    const a = new T.Vector3(...crag(x + 0.5, 1 - v)).sub(new T.Vector3(...p)),
      // Looking up the rock at its foot, or the slope is that of nothing.
      down = 1 - v > 0.06 ? 1 : -1,
      b = new T.Vector3(...crag(x, 1 - v - 0.06 * down)).sub(new T.Vector3(...p)).multiplyScalar(down)
    const n = a.cross(b).normalize()
    return { p, n: [n.x, n.y, n.z], t: [x, p[1] * 1.1] }
  })
  return m
}

/** A corner of the yard with the well in it, seen from one place. `old`
 * dresses it for 1462, else for the national tourist office. */
export const rimCup: V = [0.46, well.rim, 1.06]
export function drawYard() {
  const m = new Mason((x, y, z, ny, out) => {
    weathered(x, y, z, ny, out)
    const k = 0.9 + 0.2 * grainAt(x * 1.4, y, z * 1.4)
    for (let i = 0; i < 3; i++) out[i] *= k
  })
  m.hue = [1.5, 1.3, 1.36]
  m.sheetOf('cobbles', 18, 18, (u, v) => {
    const x = -9 + 20 * u,
      z = 9 - 16 * v
    return { p: [x, 0, z], n: [0, 1, 0], t: [x, -z] }
  })
  m.hue = [1, 1, 1]
  drawWell(m)
  // The wall of the great hall behind, with the porch door.
  m.wall('masonry', [-9, -4.8], [11, -4.8], 0, 9, [
    { s0: 11.6, s1: 13.4, y0: 0, y1: 3, arch: 'pointed', rise: 1.2, depth: 0.6, reveal: 'ashlar', pane: 'planks' },
    lancet(5, 3.4, 0.8, 2.2),
    lancet(17, 3.4, 0.8, 2.2),
  ])
  m.box('ashlar', 3.5, 0, -4.5, 2.6, 0.16, 0.9, 0.03)
  for (const x of [-7, -0.6, 8.2]) m.box('ashlar', x, 0, -4.5, 1, 5.4, 0.7, 0.05)
  // The curtain wall on the valley side, low enough for the mountains.
  m.wall('masonry', [-8.6, 9], [-8.6, -4.8], 0, 3)
  m.box('ashlar', -8.75, 3, 2.1, 0.6, 0.16, 13.8, 0.03)
  for (let i = 0; i < 7; i++) m.box('masonry', -8.8, 3.12, -3.6 + i * 1.95, 0.5, 0.95, 1.05, 0.04)
  return m
}
/** What only one of the two centuries has. */
export function drawThen() {
  const m = new Mason()
  // A bracket for a torch by the door.
  m.beam('iron', [1.9, 2, -4.75], [1.9, 2.2, -4.45], 0.04)
  m.turn(
    'iron',
    1.9,
    2.16,
    -4.42,
    [
      [0.03, 0],
      [0.09, 0.05],
      [0.1, 0.16],
    ],
    8
  )
  return m
}
export function drawNow() {
  const m = new Mason()
  const [x, y, z] = rimCup
  // The cup is on a chain, on account of the last one.
  const from: V = [1.13, 1.7, 0.1],
    to: V = [x + 0.075, y + 0.09, z]
  const n = 26
  const point = (t: number): V => [
    mix(from[0], to[0], t),
    mix(from[1], to[1], t) - 0.52 * sin(PI * t) * (0.8 + 0.2 * t),
    mix(from[2], to[2], t) + 0.16 * sin(PI * t),
  ]
  for (let i = 0; i < n; i++)
    m.beam('iron', point(i / n), point((i + 0.82) / n), i % 2 ? 0.011 : 0.005, i % 2 ? 0.005 : 0.011)
  m.box('iron', from[0], from[1] - 0.05, from[2], 0.05, 0.1, 0.03, 0.006)
  // A lamp the plan forgot to disconnect, a drainpipe and a litter bin.
  m.beam('iron', [1.9, 2.9, -4.8], [1.9, 3.1, -4.2], 0.035)
  m.turn(
    'enamel',
    1.9,
    2.96,
    -4.2,
    [
      [0.2, 0],
      [0.05, 0.12],
      [0.04, 0.18],
    ],
    14
  )
  m.beam('steel', [-1.6, 0, -4.7], [-1.6, 8.6, -4.7], 0.11)
  m.at(5.2, 0, -3.9, 0.2, () =>
    m.dyed([0.36, 0.5, 0.36], () => m.box('enamel', 0, 0.16, 0, 0.42, 0.62, 0.34, 0.03))
  )
  return m
}
