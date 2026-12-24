import { chairs, table } from '../pile/plan.ts'
import type { Craft, Update } from './craft.ts'
import { vapour } from './vapour.ts'

/** The good room and the kitchen behind its glass doors, as a body meets
 * them. Everything seen in them is modelled in `src/render/pile`. */
export function kitchen(g: Craft): Update {
  g.solid(1.83, -21.6, 0.22, 12.6, 2.9)
  g.solid(table.x, table.z, table.long + 0.1, table.deep + 0.1, 0.78, 'wood')
  g.solid(4.5, -15.93, 2, 0.88, 0.5, 'wood')
  for (const { x, z } of chairs.slice(3)) g.solid(x, z, 0.44, 0.44, 0.9, 'wood')
  for (const [x, z, w, d, h] of [
    // The glazed partition: a post at each side, one leaf fixed, one folded back.
    [2.35, -20.3, 0.8, 0.14, 2.9],
    [7.52, -20.3, 0.84, 0.14, 2.9],
    [3.35, -20.3, 1.1, 0.1, 2.3],
    [6.5, -20.3, 1.1, 0.1, 2.3],
    [3.82, -19.75, 0.2, 1, 2.3],
    [6.02, -19.75, 0.2, 1, 2.3],
    [7.6, -19.02, 0.66, 1.9, 2.2],
    [7.45, -15.95, 0.75, 0.75, 1.1],
    [2.62, -19.62, 0.7, 0.7, 2],
    // Along the back wall: refrigerator, cupboards, cooker, sink.
    [3.04, -27.42, 0.6, 0.62, 1.4],
    [4.18, -27.48, 1.36, 0.56, 0.9],
    [5.21, -27.42, 0.58, 0.58, 0.92],
    [6.73, -27.48, 2.34, 0.56, 0.9],
    [2.42, -23.2, 0.76, 1.2, 0.76],
    [3.05, -23, 0.4, 0.4, 0.46],
    [2.35, -25.2, 0.5, 0.4, 0.3],
  ])
    g.solid(x, z, w, d, h, 'wood')
  const steam = vapour(g.local, [
    {
      source: [5.075, 1.13, -27.3],
      wind: [0.05, 0.42, 0.03],
      size: 0.13,
      colour: 0xf4eece,
      alpha: 0.2,
      seconds: 1.9,
    },
    {
      source: [5.5, 1.1, -27.54],
      wind: [0.09, 0.3, 0.02],
      size: 0.08,
      colour: 0xf4f0e2,
      alpha: 0.24,
      seconds: 1.2,
    },
  ])
  return (sim) => steam(sim.time + sim.life.panelTime, true)
}
