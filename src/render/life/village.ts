import { type Craft, type Update } from './craft.ts'
import { farmGate, farmhouse, bellChurch } from './timber.ts'
import { homestead, yardAnimals } from './farmyard.ts'
import { orchard } from './orchard.ts'
import { feast } from './feast.ts'

export function village(g: Craft): Update {
  farmGate(g)
  farmhouse(g)
  bellChurch(g)
  homestead(g)
  const show = feast(g)
  const canopy = orchard(g)
  const animals = yardAnimals(g)
  return (sim) => {
    if (!g.root.visible) return
    canopy(sim)
    show(sim)
    animals(sim)
  }
}
