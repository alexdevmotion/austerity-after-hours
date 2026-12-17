import * as T from 'three'
import { Batch, surface, type Vec } from '../batch.ts'
import type { District } from '../beltway.ts'
import { turned } from '../estuary.ts'
import { face, site, ivory, bronzeTrim, glass, red, lettering } from './masonry.ts'
import { detail, ashlar, headline, handbill, relief } from './skin.ts'
import type { Pose } from '../../world.ts'

const pi = Math.PI,
  iron = 0x342f2b,
  copper = 0x996c49,
  enamel = 0x326374,
  dark = 0x24282b
const roof = 0x52716a,
  lit = 0xffce73

// Both passes use these exact coordinates: the static architectural
// fittings live here and the varied poster stock comes from print.ts.
export const cases = [
  site(0, -24, 1004, 0.09),
  site(0, 53, 1060, -1.23),
  site(0, -156, 970, pi),
  site(1, -23, 1005, -0.05),
  site(1, 252, 1006, 0.08),
  site(1, 134, 968, pi),
  site(2, 21, 1045, -0.36),
  site(2, -60, 970, pi),
  site(2, 267, 1005),
  site(3, -140, 1008, 0.27),
  site(3, 51, 1005, -0.08),
  site(3, -24, 968, pi),
]
export const columns = [
  site(0, 56, 848, 0.35),
  site(0, 173, 945),
  site(0, 270, 970, pi),
  site(1, 33, 1052),
  site(1, -259, 1002),
  site(1, 39, 970, pi),
  site(2, -29, 1002),
  site(2, 109, 1041),
  site(2, 284, 968, pi),
  site(3, 14, 1031, -1.4),
  site(3, 66, 959, pi),
  site(3, -144, 961, pi),
]

function column(g: Batch, p: Pose, i: number) {
  face(g, p)
  const frame = [enamel, 0x684d3e, 0x446353, 0x86382b][i % 4]
  g.pool(0.02, 0.07, 5.23, 5.23)
  g.solid(0, 0, 1.94, 1.94, 3.98, 'metal')
  g.surface = surface.canvas
  turned(
    g,
    0,
    0,
    [
      [0.02, 1.3],
      [0.17, 1.3],
      [0.21, 1.18],
      [0.33, 1.1],
      [0.39, 1.06, frame],
      [0.54, 1.07, copper],
    ],
    0x8e8477,
    18
  )
  for (let j = 0; j < 6; j++) {
    face(g, p, 0, 0, (j * pi) / 3)
    g.box(0, 1.97, 0.934, 1.116, 2.88, 0.084, frame, true)
    g.box(-0.543, 1.95, 0.972, 0.051, 2.92, 0.082, copper)
    g.box(0, 1.914, 0.984, 1.087, 0.052, 0.09, bronzeTrim)
    g.panel(0, 2.61, 0.987, 1, 1.29, detail(39 + ((i + j) % 3)))
    g.panel(0, 1.221, 0.987, 0.998, 1.298, j % 3 ? detail(42 + ((i + j) % 2)) : detail(41))
    g.surface = surface.light
    g.box(0, 3.299, 1.046, 0.826, 0.046, 0.078, lit, true)
    g.surface = surface.canvas
  }
  face(g, p)
  turned(
    g,
    0,
    0,
    [
      [3.33, 1.126],
      [3.46, 1.259],
      [3.53, 1.274, copper],
      [3.77, 0.84, frame],
      [3.86, 0.47],
      [3.94, 0.27, copper],
      [4.021, 0.18],
      [4.16, 0.19],
      [4.31, 0.048],
    ],
    frame,
    18
  )
}

function wallPress(g: Batch, p: Pose, i: number) {
  const colour = i % 3 === 0 ? red : i % 2 ? enamel : 0x416357
  face(g, p)
  g.pool(0.01, -0.32, 7.48, 2.99)
  g.solid(0, 0, 4.96, 0.724, 2.94, 'metal')
  g.surface = surface.render
  g.box(0, 0.122, 0, 5.23, 0.244, 0.911, 0x8d8171)
  g.surface = surface.canvas
  g.box(0, 1.459, 0, 4.96, 2.55, 0.61, colour, true)
  g.box(0, 1.547, 0.336, 4.791, 1.938, 0.073, dark)
  g.panel(0, 1.541, 0.381, 4.612, 1.73, ashlar, 0xb7af8c)
  for (const s of [-1, 1]) {
    const x = s * 1.713
    g.box(x, 1.51, 0.406, 1.202, 1.629, 0.061, bronzeTrim)
    g.panel(x, 1.509, 0.442, 1.146, 1.527, detail(41 + (i % 3)))
    g.box(x * 1.386, 1.51, 0.412, 0.09, 1.98, 0.14, copper)
    g.box(s * 1.064, 1.51, 0.425, 0.087, 1.87, 0.13, copper)
    g.panel(x, 0.431, 0.323, 0.86, 0.129, relief)
    g.box(s * 1.59, 2.437, 0.427, 1.13, 0.089, 0.073, iron)
    for (const j of [1, 2, 3]) g.box(s * (2.364 + j * 0.012), 0.22 + j * 0.038, 0.37, 0.11, 0.057, 0.091, iron)
  }
  g.box(0, 1.516, 0.426, 2.016, 1.613, 0.063, 0x655b46)
  for (const j of [-1, 0, 1])
    for (const k of [-1, 1]) {
      g.panel(j * 0.639, 1.516 + k * 0.38, 0.466, 0.591, 0.713, j ? headline : handbill)
      g.box(j * 0.639 + 0.193, 1.816 + k * 0.38, 0.482, 0.017, 0.024, 0.038, iron)
    }
  g.box(0, 2.699, 0.316, 4.863, 0.43, 0.127, colour, true)
  lettering(g, i % 4 === 0 ? 'GAZETA DE PERETE' : 'PRESA ZILEI', 0, 2.679, 0.405, 0.261, ivory)
  g.surface = surface.canvas
  g.box(0, 2.943, 0.04, 5.414, 0.192, 1.203, iron, true)
  g.box(0, 3.047, 0.062, 5.368, 0.083, 1.143, roof, true)
  g.box(0, 0.6, 0.411, 4.951, 0.11, 0.194, copper)
  g.surface = surface.light
  g.box(0, 2.41, 0.481, 4.63, 0.068, 0.15, lit, true)
  g.surface = surface.canvas
  g.pool(0, 0.44, 6.42, 2.31, 0x9c5c24)
  face(g, p, 0, 0, pi)
  g.box(0, 1.521, 0.29, 4.72, 1.91, 0.132, glass)
  for (let j = -2; j <= 2; j++) {
    g.panel(j * 0.905, 1.528, 0.367, 0.858, 1.478, detail(39 + ((j + 2 + i) % 3)))
    g.box(j * 0.905 + 0.45, 1.509, 0.38, 0.07, 1.91, 0.081, iron)
  }
}

// A heavy cast-iron stand with an analogue four-face dial. The broad
// glazed clock is readable down the long approach to each square.
const clocks = [site(0, 16.9, 1031), site(1, 18.42, 1022), site(2, -14.26, 1038), site(3, -74, 1011)]
function clockCase(g: Batch, p: Pose, i: number) {
  face(g, p)
  const paint = i % 2 ? 0x356460 : 0x604734
  g.pool(0, 0.16, 3.77, 3.88)
  g.solid(0, 0, 1.03, 1.03, 5.82, 'metal')
  g.surface = surface.canvas
  turned(
    g,
    0,
    0,
    [
      [0, 0.71],
      [0.17, 0.71],
      [0.22, 0.58],
      [0.59, 0.48],
      [0.61, 0.51, copper],
      [1.68, 0.37],
      [1.71, 0.42, copper],
      [1.83, 0.29],
      [3.712, 0.145],
      [3.82, 0.33],
      [3.96, 0.47],
      [4.04, 0.52],
    ],
    paint
  )
  g.box(0, 4.96, 0, 1.84, 1.84, 1.84, paint, true)
  g.box(0, 5.924, 0, 2.026, 0.174, 2.016, copper, true)
  turned(
    g,
    0,
    0,
    [
      [5.99, 1.08],
      [6.281, 0.68],
      [6.38, 0.29, copper],
      [6.46, 0.17],
      [6.72, 0.083, copper],
    ],
    paint,
    15
  )
  for (let a = 0; a < 4; a++) {
    face(g, p, 0, 0, (a * pi) / 2)
    const hand = (angle: number, r: number, d = 0.949): Vec => [
      Math.sin(angle) * r,
      4.952 + Math.cos(angle) * r,
      d,
    ]
    const centre: Vec = [0, 4.952, 0.941]
    g.surface = surface.canvas
    for (let k = 0; k < 36; k++) {
      const n = (k * pi) / 18
      g.surface = surface.light
      g.quad(centre, hand(n, 0.792, 0.941), hand(n + pi / 18, 0.792, 0.941), centre, 0xc0ad7d)
      g.surface = surface.canvas
      g.strut(hand(n, 0.797), hand(n + pi / 18, 0.797), 0.038, copper)
      if (k % 3 === 0) g.strut(hand(n, 0.556, 0.971), hand(n, 0.723, 0.971), 0.036, dark)
    }
    g.box(0, 4.952, 0.983, 0.132, 0.124, 0.063, red)
    for (const s of [-1, 1]) g.strut([0, 3.354, 0.163], [0.63 * s, 4.033, 0.32], 0.043, copper)
  }
}

// The squares are over a kilometre apart. Only one clock can be near
// enough to read, so its eight hands share a single draw and upload.
function publicTime(d: District) {
  const part = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
  const hands = new T.InstancedMesh(part, new T.MeshLambertMaterial({ color: dark }), 8)
  hands.name = 'Ceas public / oră și minute'
  hands.visible = false
  hands.frustumCulled = false
  d.scene.add(hands)
  const rotation = new T.Euler(0, 0, 0, 'YXZ')
  const matrix = new T.Matrix4(),
    size = new T.Vector3()
  let previous: Pose | undefined,
    minute = -1
  d.update.push((_, camera, __, hour) => {
    const p = clocks.find((q) => (camera.position.x - q.x) ** 2 + (camera.position.z - q.z) ** 2 < 127 ** 2)
    hands.visible = !!p
    const m = Math.floor(hour * 60 + 0.00001)
    if (!p || (previous === p && m === minute)) return
    previous = p
    minute = m
    for (let i = 0; i < 4; i++) {
      const yaw = p.yaw + (i * pi) / 2
      for (let j = 0; j < 2; j++) {
        const angle = (m * pi) / (j ? 30 : 360)
        const z = j ? 0.991 : 0.974
        size.set(j ? 0.054 : 0.081, j ? 0.624 : 0.427, 0.017)
        rotation.set(0, yaw, -angle)
        matrix.makeRotationFromEuler(rotation).scale(size)
        matrix.setPosition(p.x + Math.sin(yaw) * z, 4.952, p.z + Math.cos(yaw) * z)
        hands.setMatrixAt(i * 2 + j, matrix)
      }
    }
    hands.instanceMatrix.needsUpdate = true
  })
}

export function displays(d: District, material: T.Material) {
  publicTime(d)
  for (const [k, p] of cases.entries()) d.patch('Vitrină de presă / ' + k, (g) => wallPress(g, p, k), material)
  for (const [k, p] of columns.entries()) d.patch('Coloană de afișaj / ' + k, (g) => column(g, p, k), material)
  for (const [k, p] of clocks.entries()) d.patch('Ceas public / ' + k, (g) => clockCase(g, p, k), material)
}
