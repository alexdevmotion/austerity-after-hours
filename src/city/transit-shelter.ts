import { inBorgo } from '../borgo.ts'
import { groundY } from '../render/carpati/grade.ts'
import { approachLength, busArrival, type TransitStop } from '../transit-stops.ts'
import { Batch, surface } from './batch.ts'
import { notice } from './atlas.ts'
import { bone, face, ivory, lettering } from './capital/masonry.ts'
import { detail, transit } from './capital/skin.ts'
import { rider } from './transit-riders.ts'

const iron = 0x323838,
  enamel = 0x315e6d,
  ochre = 0xf3bd59

export function shelter(g: Batch, p: TransitStop) {
  g.altitude = groundY(p)
  const local = p.key === 'afi'
  face(g, p)
  g.surface = surface.canvas
  const roof = g.beginProp('shelter')
  g.pool(0, 0, 9.3, 4.6)
  g.solid(0, -0.7, 5.46, 0.17, 2.51, 'glass')
  g.box(0, 1.36, -0.71, 5.38, 2.28, 0.11, 0x446171)
  for (const t of [-1, 1]) {
    g.box(t * 2.7, 1.37, -0.7, 0.11, 2.73, 0.14, iron)
    g.box(t * 2.7, 1.34, 0.73, 0.11, 2.69, 0.14, iron)
    g.solid(t * 2.7, 0.02, 0.14, 1.44, 2.67, 'metal')
    g.panel(t * 1.83, 1.47, -0.603, 0.93, 1.45, local ? notice : detail(t > 0 ? 37 : 41))
    g.box(t * 1.28, 0.23, -0.27, 0.14, 0.47, 0.29, iron)
    g.box(t * 2.7, 1.41, 0.04, 0.16, 0.072, 1.39, bone)
    g.strut([t * 2.7, 2.09, -0.68], [t * 2.7, 2.66, 0.47], 0.067, iron)
    g.box(t * 2.7, 0.26, 0.72, 0.24, 0.52, 0.23, bone)
  }
  g.box(0, 0.51, -0.26, 3.37, 0.14, 0.54, 0x9a5c3a)
  g.solid(0, -0.26, 3.37, 0.54, 0.59, 'wood')
  g.box(0, 2.72, 0, 5.97, 0.24, 2.2, enamel, true)
  g.box(0, 2.82, -0.019, 6.12, 0.071, 2.28, bone, true)
  g.surface = surface.light
  g.box(0, 2.57, 0.14, 2.51, 0.081, 0.29, 0xffd692, true)
  g.surface = surface.canvas
  g.box(0, 2.596, 1.08, 4.93, 0.36, 0.078, enamel, true)
  lettering(g, p.board, 0, 2.59, 1.131, 0.206, ivory)
  g.endProp()
  // Keep the seat occupants out of the flying debris after a collision.
  g.beginProp('shelter', roof, 'hide')
  g.frame(p.x, p.z, p.yaw + Math.PI)
  rider(g, -0.73, 0.616, 0.22, p.line % 8, true)
  if (p.stand || p.line === 105) rider(g, 0.82, 0.611, 0.21, (p.line % 8) + 3)
  g.endProp()
  face(g, p)
  g.surface = surface.canvas
  g.beginProp('sign')
  g.solid(-3.76, 0.11, 0.123, 0.123, 3.19, 'metal')
  g.box(-3.76, 1.62, 0.11, 0.11, 3.24, 0.11, iron)
  g.box(-3.76, 2.81, 0.11, 0.9, 1.04, 0.12, bone, true)
  if (!local) {
    g.panel(-3.76, 2.81, 0.19, 0.89, 1.03, transit)
    g.panel(-3.76, 2.81, 0.04, -0.89, 1.03, transit)
  } else {
    g.box(-3.76, 2.81, 0.11, 0.84, 0.97, 0.14, enamel, true)
    lettering(g, 'I T B', -3.76, 2.81, 0.2, 0.17, ochre)
  }
  g.box(-3.76, 1.68, 0.112, 0.68, 0.99, 0.094, iron, true)
  g.panel(-3.76, 1.68, 0.19, 0.66, 0.97, local ? notice : detail(38))
  g.box(-3.76, 2.31, 0.102, 0.744, 0.31, 0.149, enamel, true)
  lettering(g, String(p.line), -3.76, 2.31, 0.188, 0.191, ivory, true)
  g.pool(-3.76, 0.11, 1.6, 1.26)
  g.endProp()
  // The stop in Pasul Bârgăului is a corner of the inn's gravel yard.
  if (inBorgo(p)) {
    g.altitude = 0
    return
  }
  // The concrete pocket runs alongside the footpath. Its tapers and
  // tyre wear distinguish a lay-by from an extension of the square.
  const length = 11.38 + approachLength(p)
  g.surface = surface.render
  g.quad([-2.29, 0.009, 1.81], [length, 0.009, 1.81], [length + 5.73, 0.009, 5.31], [-8.37, 0.009, 5.31], 0x787777)
  for (const z of [2.67, 4.41]) {
    g.quad(
      [-2, 0.011, z - 0.15],
      [length, 0.011, z - 0.15],
      [length - 0.36, 0.011, z + 0.19],
      [-2.25, 0.011, z + 0.19],
      0x666464
    )
  }
  g.surface = surface.canvas
  for (let i = 0; i < 8; i++) {
    const x = -1.52 + 1.79 * i
    g.quad([x, 0.013, 5.18], [x + 1.32, 0.013, 5.18], [x + 1.27, 0.013, 5.291], [x + 0.013, 0.013, 5.291], ochre)
  }
  for (const end of [-2.26, 11.38]) {
    g.quad([end, 0.012, 1.98], [end + 0.15, 0.012, 1.98], [end + 0.15, 0.012, 5.26], [end, 0.012, 5.26], ochre)
  }
  if (p.stand) {
    face(g, busArrival(p, 1))
    g.solid(0, 0, 2.48, 11.81, 3.22, 'bus')
    g.pool(0, 0, 4.02, 14.18)
    g.pool(0, 0, 5.01, 17.74)
  }
  g.altitude = 0
}
