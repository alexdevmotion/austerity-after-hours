import { surface, type Vec } from '../../city/batch.ts'
import { type Craft, enamel, charcoal, cream, turn, lathe, tube, ellipsoid } from './craft.ts'
const cherry = 0x6a371c,
  walnut = 0x5d321d,
  brass = 0xcd9654

function phone(g: Craft) {
  g.station(16.74, -24.273, -turn * 0.41)
  g.surface = surface.wood
  g.mass(0, 0, 1.306, 0.766, 0.773, cherry, 'wood')
  g.box(0, 0.723, 0, 1.423, 0.105, 0.867, walnut, true)
  for (let j = 0; j < 3; j++) {
    const y = 0.173 + 0.204 * j
    g.box(0, y, 0.392, 1.209, 0.186, 0.033, 0x945630)
    g.box(0, y, 0.416, 0.231, 0.031, 0.039, brass)
  }
  g.surface = enamel
  g.box(0.398, 0.826, 0.084, 0.307, 0.077, 0.401, cream)
  for (let i = 0; i < 8; i++) g.box(0.388, 0.867, -0.009 + i * 0.036, 0.204, 0.004, 0.006, charcoal)
  g.box(0.427, 0.881, 0.128, 0.021, 0.022, 0.286, 0x074166)
  g.reset()
  g.shadow(16.74, -24.273, 2.24, 2.787)
}

function ficus(g: Craft, x: number, z: number) {
  g.surface = enamel
  lathe(
    g,
    x,
    0.029,
    z,
    [
      [0.24, 0],
      [0.236, 0.071],
      [0.339, 0.441],
      [0.359, 0.493],
      [0.316, 0.506],
      [0.292, 0.44],
    ],
    0xa35436,
    12
  )
  g.solid(x, z, 0.63, 0.63, 0.622, 'wood')
  tube(g, x, 0.493, z, 0.312, 0.019, 0x34271d, 12)
  for (let i = 0; i < 17; i++) {
    const a = i * 2.39,
      w = 0.127 + g.random() * 0.133,
      h = 0.917 + g.random() * 0.971
    const l = 0.45 + g.random() * 0.181
    const point = (d: number, offset: number, y: number): Vec => [
      x + Math.cos(a) * d - Math.sin(a) * offset,
      y,
      z + Math.sin(a) * d + Math.cos(a) * offset,
    ]
    const base = point(l * 0.33, 0, h * 0.904)
    g.strut([x, 0.497, z], base, 0.02, 0x59412c)
    const mid = point(l * 0.77, 0, h + 0.075),
      tip = point(l, 0, h - 0.181)
    for (const s of [-1, 1]) {
      const elbow = point(l * 0.67, s * w, h - 0.066)
      const ink = s === 1 ? 0x285742 : 0x396543
      g.quad(base, elbow, tip, mid, ink)
    }
    g.strut(base, mid, 0.011, 0x9b9e50)
  }
  g.shadow(x, z, 1.812, 1.92)
}

/** Only what the stations and the plants need. The floor, the walls and the
 * seats are modelled in `src/render/pile`, and stand here as obstacles. */
export function sittingRoom(g: Craft) {
  phone(g)
  ficus(g, 16.404, -26.44)
  for (const [x, z, w, d, h] of [
    [12.55, -20.33, 2.36, 0.86, 0.9],
    [15.75, -21.7, 0.95, 0.95, 0.9],
    // Trimmed on the kitchen side: a person needs 0.93 m to pass its door.
    [9.35, -21.9, 0.9, 0.7, 0.9],
    [12.55, -22.35, 1.25, 0.58, 0.44],
    [9.2, -15.8, 1.5, 0.6, 2],
    [15.6, -15.95, 0.95, 0.5, 0.88],
    [17.18, -17.3, 0.14, 1.05, 0.75],
  ])
    g.solid(x, z, w, d, h, 'wood')
}
