import * as T from 'three'
import type { ColdAir } from './breath.ts'
import type { Simulation } from '../../simulation.ts'
import { printStocks } from './printing.ts'
import { Craft, type Block, type Update } from './craft.ts'
import { concertStage } from './concert.ts'
import { foundry } from './factory.ts'
import { residence } from './flat.ts'
import { stairs } from './stairwell.ts'
import { bottleCarriers } from './bottles.ts'
import { market } from './market.ts'
import { village } from './village.ts'
import { promenade } from './promenade.ts'
import { makePerson } from '../../models/people.ts'
import { pecoCars } from './peco-cars.ts'
import { community } from './community.ts'
import { streetPrints } from '../../city/capital/print.ts'

export function districts(scene: T.Scene, city: Block, camera: T.PerspectiveCamera, air: ColdAir) {
  const stock = printStocks()
  const waiting = pecoCars(scene, makePerson)
  const ticks: Update[] = [
    (g) => waiting(g.time, camera, g.life.sunday.positions),
    community(scene, camera, air),
    bottleCarriers(scene, city.material, camera),
    streetPrints(scene, stock),
    concertStage(scene, city),
  ]
  const store = new Craft('alimentara', scene, city)
  const delivery = market(store, stock)
  ticks.push(stairs(store, camera))
  ticks.push(store.build(stock), delivery, residence(scene, city, stock))
  const works = new Craft('factory', scene, city)
  const animate = foundry(works)
  ticks.push(works.build(stock, 314), animate)
  const avenue = new Craft('promenade', scene, city)
  const steam = promenade(avenue)
  ticks.push(avenue.build(stock, 290), steam)
  const yard = new Craft('village', scene, city)
  const winter = village(yard)
  ticks.push(yard.build(stock, 330), winter)
  const kitchenWindows = store.windows.mount(store.root)
  const promenadeWindows = avenue.windows.mount(avenue.root)
  return (g: Simulation, dusk: number) => {
    for (const update of ticks) update(g)
    kitchenWindows?.(g, dusk)
    promenadeWindows?.(g, dusk)
  }
}
