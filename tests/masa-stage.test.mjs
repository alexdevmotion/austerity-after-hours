import { openPage } from './render/page.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} })
const load = (path) => import(new URL('../src/' + path, import.meta.url).href)
const { masaView } = await load('render/pile/index.ts')
const { apartment } = await load('render/pile/apartment.ts')
const { dishes } = await load('render/pile/dishes.ts')
const { stations } = await load('life/places.ts')
const { hallway } = await load('pile/places.ts')
openPage()

test('the stage for the New Year’s table is built on the stairs, not in the queue outside', () => {
  apartment().ready = dishes().ready = true
  let built = 0
  // The preset is read only to build the stage. Stop there.
  const view = masaView(
    {},
    () => {
      built++
      throw new Error('stage')
    },
    {}
  )
  const visit = (player, scene) => {
    built = 0
    try {
      view.room({ player, life: { pile: { scene } } }, {}, 0)
    } catch (error) {
      if (error.message !== 'stage') throw error
    }
    return built
  }
  for (const id of ['ration', 'fruit', 'shelf', 'returns', 'basket']) assert.equal(visit(stations[id]), 0, id)
  for (const id of ['landing', 'stove', 'television', 'neighbour']) assert.equal(visit(stations[id]), 1, id)
  assert.equal(visit(hallway), 1)
  // A scene never waits for him to be seen on the stairs.
  assert.equal(visit(stations.ration, { kind: 'revelion' }), 1)
})
