import type { PropKind } from '../../world.ts'
import type { Batch } from '../batch.ts'

const materials = {
  parasol: 'sign',
  chair: 'bench',
  screen: 'fence',
  cooler: 'crate',
  bag: 'crate',
  radio: 'crate',
  mattress: 'bin',
  float: 'bin',
  almanac: 'bin',
  sandals: 'bin',
} satisfies Record<string, PropKind>
export type Gear = keyof typeof materials

/** Keep the pole, fabric, close-up parts and patch of shade together when
 * a car hits a parasol. Thin articles can be stepped over on foot. */
export function gear(
  g: Batch,
  b: Batch,
  type: Gear,
  x: number,
  z: number,
  width: number,
  depth: number,
  height: number,
  draw: () => void
) {
  const [px, , pz] = g.point(x, 0, z)
  const kind = materials[type]
  const id = 'plaja:' + type + ':' + px.toFixed(2) + ':' + pz.toFixed(2)
  g.beginProp(kind, id)
  b.beginProp(kind, id)
  g.solid(x, z, width, depth, height, height <= 0.19 ? 'stair' : kind === 'crate' ? 'wood' : 'canvas')
  draw()
  b.endProp()
  g.endProp()
}
