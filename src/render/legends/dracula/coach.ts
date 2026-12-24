import * as T from 'three'
import { Mason, type V } from './mason.ts'

const { PI, cos, sin } = Math
type Flat = readonly [number, number]

/** A convex outline in x and y, given depth along z. */
function prism(m: Mason, mat: string, outline: readonly Flat[], depth: number) {
  const z = depth / 2
  m.face(
    mat,
    outline.map(([x, y]): V => [x, y, z])
  )
  m.face(mat, outline.map(([x, y]): V => [x, y, -z]).reverse())
  outline.forEach(([x, y], i) => {
    const [u, v] = outline[(i + 1) % outline.length]
    m.face(mat, [
      [x, y, z],
      [x, y, -z],
      [u, v, -z],
      [u, v, z],
    ])
  })
}
function wheel(m: Mason, x: number, z: number, r: number, lean: number) {
  const side = Math.sign(z)
  m.within(
    new T.Matrix4()
      .makeRotationX(PI / 2)
      .premultiply(new T.Matrix4().makeRotationZ(lean))
      .setPosition(x, r, z),
    () => {
      m.turn(
        'planks',
        0,
        0,
        0,
        [
          [r - 0.075, -0.03],
          [r - 0.012, -0.034],
          [r - 0.012, 0.034],
          [r - 0.075, 0.03],
          [r - 0.075, -0.03],
        ],
        26
      )
      m.turn(
        'iron',
        0,
        0,
        0,
        [
          [r - 0.012, -0.036],
          [r, -0.036],
          [r, 0.036],
          [r - 0.012, 0.036],
        ],
        26
      )
      m.turn(
        'planks',
        0,
        0,
        0,
        [
          [0.02, -0.12],
          [0.07, -0.11],
          [0.085, 0],
          [0.07, 0.11],
          [0.02, 0.12],
        ],
        10,
        true
      )
      m.turnFace('brass', 0, side * 0.13, 0, 0.045, 0, true, 10)
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2 + lean
        m.beam(
          'planks',
          [cos(a) * 0.07, 0, sin(a) * 0.07],
          [cos(a) * (r - 0.06), 0, sin(a) * (r - 0.06)],
          0.034,
          0.04
        )
      }
    }
  )
}
/** The coach that used to fetch the guests, along +X, wheels on the
 * ground. The horses went to the cooperative in 1962. */
export function coach(m: Mason) {
  const black: V = [0.12, 0.105, 0.115],
    garnet: V = [0.42, 0.06, 0.07]
  for (const s of [-1, 1]) {
    wheel(m, -0.92, s * 0.8, 0.68, 0.2)
    wheel(m, 1.16, s * 0.76, 0.5, 0.5)
    // Leaf springs under the four corners.
    for (const x of [-0.92, 1.12])
      for (let i = 0; i < 6; i++) {
        const at = (k: number): V => [
          x - 0.42 + 0.84 * k,
          0.52 + 0.2 * (2 * k - 1) ** 2 + (x > 0 ? 0.04 : 0),
          s * 0.5,
        ]
        m.beam('iron', at(i / 6), at((i + 1) / 6), 0.06, 0.03)
      }
    // Shafts let down on the cobbles.
    m.beam('planks', [1.2, 0.56, s * 0.42], [2.2, 0.34, s * 0.4], 0.07, 0.07, 0.01)
    m.beam('planks', [2.2, 0.34, s * 0.4], [3.9, 0.07, s * 0.34], 0.065, 0.065, 0.01)
  }
  m.beam('iron', [-0.92, 0.68, -0.8], [-0.92, 0.68, 0.8], 0.06)
  m.beam('iron', [1.16, 0.5, -0.76], [1.16, 0.5, 0.76], 0.06)
  m.beam('planks', [-1.1, 0.6, 0], [1.3, 0.55, 0], 0.1, 0.09, 0.015)
  m.beam('planks', [2.35, 0.32, -0.42], [2.35, 0.32, 0.42], 0.05)

  const tub: Flat[] = [
    [-0.7, 0.74],
    [0.7, 0.74],
    [0.98, 0.96],
    [1.06, 1.46],
    [-1.06, 1.46],
    [-0.98, 0.96],
  ]
  m.dyed(garnet, () => prism(m, 'polish', tub, 1.24))
  m.dyed(black, () => {
    m.box('polish', 0, 1.44, 0, 2.18, 0.07, 1.32, 0.02)
    m.box('polish', 0, 1.51, 0, 2.02, 0.74, 1.22, 0.05)
    m.box('polish', 0, 2.25, 0, 2.24, 0.07, 1.42, 0.03)
    m.box('polish', 0, 2.32, 0, 1.9, 0.05, 1.16, 0.025)
    // The box where the coachman sat, and his footboard.
    m.box('polish', 1.36, 1.24, 0, 0.62, 0.08, 1.02, 0.02)
    m.beam('polish', [1.62, 1.22, 0], [2, 0.98, 0], 0.98, 0.04)
    for (const s of [-1, 1]) m.beam('iron', [1.02, 0.86, s * 0.42], [1.5, 1.24, s * 0.42], 0.04)
  })
  m.dyed([0.5, 0.24, 0.22], () => {
    m.box('leather', 1.36, 1.5, 0, 0.46, 0.13, 0.94, 0.05)
    m.box('leather', 1.14, 1.6, 0, 0.09, 0.36, 0.94, 0.04)
    m.box('leather', 1.36, 1.32, 0, 0.4, 0.18, 0.86, 0.02)
  })
  for (const s of [-1, 1]) {
    const face = (mat: string, x: number, y: number, w: number, h: number, z: number) => {
      const quad: V[] = [
        [x - w / 2, y, z],
        [x + w / 2, y, z],
        [x + w / 2, y + h, z],
        [x - w / 2, y + h, z],
      ]
      const uv: Flat[] = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]
      if (s < 0) {
        quad.reverse()
        uv.reverse()
        uv.forEach((p, i) => (uv[i] = [1 - p[0], p[1]]))
      }
      m.face(mat, quad, mat === 'crest' ? uv : undefined)
    }
    const side = s * 0.62
    for (const [x, w] of [
      [-0.71, 0.4],
      [0, 0.52],
      [0.71, 0.4],
    ]) {
      face('glass', x, 1.62, w, 0.5, side)
      // Curtains, half drawn since the last guest.
      m.dyed([0.5, 0.06, 0.08], () => face('cloth', x - w * 0.36, 1.62, w * 0.24, 0.5, side + s * 0.002))
      for (const [a, b] of [
        [-1, -1],
        [1, 1],
      ] as const)
        m.beam('gilt', [x + (a * w) / 2, 1.6, side + s * 0.008], [x + (b * w) / 2, 2.14, side + s * 0.008], 0.018)
      for (const y of [1.6, 2.14])
        m.beam('gilt', [x - w / 2, y, side + s * 0.008], [x + w / 2, y, side + s * 0.008], 0.018)
    }
    // The door: its beading, its arms, its handle.
    const out = side + s * 0.012
    for (const x of [-0.33, 0.33]) m.beam('gilt', [x, 0.8, out], [x, 1.44, out], 0.016)
    m.beam('gilt', [-0.33, 0.8, out], [0.33, 0.8, out], 0.016)
    m.beam('gilt', [-1.05, 1.41, out], [1.05, 1.41, out], 0.018)
    face('crest', 0, 0.93, 0.36, 0.4, out)
    m.beam('brass', [0.24, 1.52, side + s * 0.05], [0.24, 1.6, side + s * 0.05], 0.026)
    m.box('iron', 0, 0.48, s * 0.72, 0.34, 0.03, 0.2)
    m.beam('iron', [0, 0.5, s * 0.7], [0, 0.78, s * 0.56], 0.03)
    // Lanterns. These still work.
    const z = s * 0.76
    m.beam('iron', [1.02, 1.72, s * 0.62], [1.02, 1.72, z], 0.03)
    m.box('iron', 1.02, 1.7, z, 0.17, 0.03, 0.17, 0.01)
    m.box('lampglass', 1.02, 1.73, z, 0.12, 0.2, 0.12, 0.012)
    m.turn(
      'iron',
      1.02,
      1.93,
      z,
      [
        [0.12, 0],
        [0.05, 0.08],
        [0.018, 0.1],
        [0.018, 0.17],
      ],
      8
    )
  }
  // Luggage: one long piece, six-sided, booked through to Vienna.
  for (const z of [-0.5, 0.5]) m.beam('brass', [-0.9, 2.46, z], [0.9, 2.46, z], 0.025)
  for (const x of [-0.9, 0, 0.9]) for (const z of [-0.5, 0.5]) m.beam('brass', [x, 2.34, z], [x, 2.46, z], 0.022)
  m.dyed([0.62, 0.5, 0.42], () =>
    m.within(new T.Matrix4().makeRotationX(-PI / 2).setPosition(-0.05, 2.52, 0), () =>
      prism(
        m,
        'wood',
        [
          [-0.95, -0.17],
          [0.5, -0.32],
          [0.95, -0.19],
          [0.95, 0.19],
          [0.5, 0.32],
          [-0.95, 0.17],
        ],
        0.3
      )
    )
  )
  for (const x of [-0.5, 0.45]) {
    m.beam('leather', [x, 2.685, -0.34], [x, 2.685, 0.34], 0.05, 0.02)
    for (const s of [-1, 1]) m.beam('leather', [x, 2.68, s * 0.34], [x, 2.36, s * 0.4], 0.05, 0.02)
  }
}
/** What the tourist office asks for a seat in it, on an easel. */
export function fare(m: Mason) {
  m.within(new T.Matrix4().makeRotationX(-0.16), () => {
    m.box('planks', 0, 0.42, -0.025, 1.12, 0.84, 0.035, 0.01)
    m.face(
      'fare',
      [
        [-0.53, 0.45, 0.012],
        [0.53, 0.45, 0.012],
        [0.53, 1.23, 0.012],
        [-0.53, 1.23, 0.012],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]
    )
    for (const s of [-1, 1]) m.beam('planks', [s * 0.42, 0, -0.07], [s * 0.34, 1.3, -0.07], 0.045)
  })
  m.beam('planks', [0, 0, -0.62], [0, 1.2, -0.2], 0.045)
}
