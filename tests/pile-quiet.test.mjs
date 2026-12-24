import assert from 'node:assert/strict'
import test from 'node:test'
import { Pocket } from '../src/life/pocket.ts'
import { outings, routes } from '../src/life/places.ts'
import { emptyPile } from '../src/pile/state.ts'
import { Simulation } from '../src/simulation.ts'

const none = new Set()
for (const id of outings)
  test('someone who ignores the notebook is left alone: ' + id, () => {
    const purse = new Pocket()
    const g = new Simulation(
      [],
      () => {},
      () => {},
      true,
      undefined,
      purse
    )
    g.driveFromGarage(routes[id].style, 'Sunset', id)
    const pin = g.waypoint
    for (let i = 0; i < 60 * 6; i++) g.step(none, 1 / 60)
    assert.equal(g.life.panel, undefined)
    assert.equal(g.waypoint, pin)
    assert.deepEqual(purse.book.pile, emptyPile())
    assert.equal(g.life.pile.strip, undefined)
  })
