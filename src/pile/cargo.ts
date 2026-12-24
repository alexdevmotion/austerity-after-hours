import { goods, type DishId } from './goods.ts'
import type { Load } from './state.ts'

/** Below this change of speed the paper wrapping does its job. A kerb or a
 * nudge in a car park is about 2 m/s. */
export const gentle = 3
/** Each further step breaks one more tenth of the lot. */
const step = 1.35

/** What a knock of so many m/s does to the goods. Same knock, same damage. */
export function bruise(loads: readonly Load[], change: number) {
  const hard = Math.floor((change - gentle) / step) + 1
  let hit: { id: DishId; left: number; first: boolean } | undefined
  if (!(hard > 0)) return { loads: [...loads], hit }
  const kept = loads.flatMap((load) => {
    const { fragile, pieces } = goods[load.id]
    if (!fragile) return [load]
    const harm = Math.min(load.left, Math.max(1, Math.floor((hard * pieces) / 10)))
    // Bottles and bowls ride in a blanket: a light knock only frightens them.
    if (pieces < 4 && hard < 4) return [load]
    const left = load.left - harm
    if (!hit) hit = { id: load.id, left, first: load.left === pieces }
    return left ? [{ ...load, left }] : []
  })
  return { loads: kept, hit }
}
