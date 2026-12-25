import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { Pocket } from '../src/life/pocket.ts'
import { boom } from '../src/litoral/epava/boom.ts'
import { deckAt, inboard, ladders, rooms, roomAt } from '../src/litoral/epava/plan.ts'
import { finds, notes } from '../src/litoral/epava/finds.ts'
import { footing } from '../src/litoral/epava/walker.ts'
import { decks, partitions, rails, shell } from '../src/render/litoral/evangelia/shell.ts'
import { fitOut } from '../src/render/litoral/evangelia/fittings.ts'
import { machinery } from '../src/render/litoral/evangelia/below.ts'
import { quarters } from '../src/render/litoral/evangelia/cabins.ts'
import { Ship } from '../src/render/litoral/evangelia/yard.ts'
import { WakeTrail } from '../src/render/litoral/wake-motion.ts'

globalThis.localStorage = { getItem: () => null, setItem() {} }

test('The lens stays on its own side of the plating, wherever it hangs', () => {
  let swept = 0
  for (const s of [...finds, ...notes])
    for (const high of [0.95, 1.5])
      for (let i = 0; i < 24; i++)
        for (const pitch of [-0.5, 0, 0.35, 0.9]) {
          const a = (i / 24) * Math.PI * 2
          const d = [Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch)]
          const y = s.y + high
          const reach = boom(s.x, y, s.z, ...d, 3.2)
          assert.ok(reach >= 0 && reach <= 3.2)
          for (let k = 0; k <= reach; k += 0.2) {
            const at = [s.x + d[0] * k, y + d[1] * k, s.z + d[2] * k]
            assert.ok(at[1] > 0.05, s.id + ' under water')
            if (y < deckAt(s.x) - 0.2)
              assert.ok(at[1] > deckAt(at[0]) || inboard(...at) > 0.1, s.id + ' through the shell at ' + at)
          }
          swept++
        }
  assert.ok(swept > 2000)
})

test('A scene can start in any room, with the sea around it and a way home', () => {
  const g = new Simulation(
    [],
    () => {},
    () => assert.fail('The wreck never touches the story'),
    true,
    undefined,
    new Pocket()
  )
  g.driveFromGarage(13, 'Sunset', 'sea')
  g.step(new Set(), 1 / 60)
  const { ship } = g.life.aquatics
  const seen = new Set()
  for (const s of [...finds, ...notes]) {
    ship.enter(s.x, s.y, s.z, 1.2)
    for (let i = 0; i < 40; i++) g.step(new Set(), 1 / 60)
    const { x, y, z } = ship.walker
    assert.ok(ship.aboard && g.life.aquatics.sea, s.id)
    assert.ok(Math.abs(y - s.y) < 0.3 && Math.hypot(x - s.x, z - s.z) < 1.5, s.id + ' ' + [x, y, z])
    seen.add(roomAt(x, y + 0.3, z)?.id)
  }
  assert.ok(seen.size >= 10, [...seen].join())
  // Half a metre under the planks still means on them.
  ship.enter(34, deckAt(34) - 0.6, 5.2, -1.5)
  assert.ok(Math.abs(ship.walker.y - deckAt(34)) < 0.3)
  g.life.aquatics.key('KeyX')
  for (let i = 0; i < 60; i++) g.step(new Set(), 1 / 60)
  assert.equal(ship.aboard, false)
})

test('The ship stays within its budgets and every surface can be lit', () => {
  const ship = new Ship()
  for (const part of [shell, decks, partitions, rails, fitOut, machinery, quarters]) for (const _ of part(ship));
  const triangles = {},
    draws = {}
  for (const [zone, yard] of ship.zones)
    for (const [name, geometry] of yard.bake()) {
      const { normal, position, uv } = geometry.attributes
      for (let i = 0; i < normal.count; i++) {
        const n = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i))
        if (!(n > 0.5))
          assert.fail([zone, name, i, position.getX(i), position.getY(i), position.getZ(i)].join(' '))
      }
      assert.ok(position.array.every(Number.isFinite) && uv.array.every(Number.isFinite), zone + ' ' + name)
      triangles[zone] = (triangles[zone] ?? 0) + geometry.index.count / 3
      draws[zone] = (draws[zone] ?? 0) + 1
    }
  assert.ok(triangles.deck < 60000 && draws.deck <= 8, JSON.stringify({ triangles, draws }))
  const { engine, boilers, main, upper } = triangles
  assert.ok(triangles.deck + engine + boilers + main + upper < 115000, JSON.stringify(triangles))
})

test('Rooms, ladders and discoveries agree with the plan', () => {
  for (const s of [...finds, ...notes]) {
    const at = footing(s.x, s.z, s.y + 0.4)
    assert.ok(at !== undefined, s.id + ' has nowhere to stand')
  }
  assert.ok(rooms.length >= 12 && ladders.length >= 5)
})

test('Water is stirred by wading and by a fall, never by a walk on deck', () => {
  const g = new Simulation(
    [],
    () => {},
    () => assert.fail('The wreck never touches the story'),
    true,
    undefined,
    new Pocket()
  )
  g.driveFromGarage(13, 'Sunset', 'sea')
  g.step(new Set(), 1 / 60)
  const water = g.life.aquatics,
    { ship } = water
  const trail = new WakeTrail()
  const live = (pool) => pool.filter((p) => water.time >= p.born && water.time - p.born < p.life).length
  const walk = (frames, keys) => {
    for (let i = 0; i < frames; i++) {
      g.step(new Set(keys), 1 / 60)
      trail.step(g)
    }
  }
  ship.enter(34, 6.7, 5.2, -1.5)
  walk(60, ['KeyW'])
  assert.equal(live(trail.foam) + live(trail.spray), 0, 'dry deck')
  ship.enter(20, -0.5, 3, 1.57)
  assert.ok(ship.walker.wading > 0.08, 'in the flood')
  walk(60, ['KeyW'])
  assert.ok(live(trail.foam) > 10, 'wading')
  ship.enter(62.5, 8.9, 3, Math.PI)
  for (let i = 0; i < 400 && ship.aboard; i++)
    walk(1, ['KeyW', 'ShiftLeft', ...(ship.walker.z > 5.7 ? ['Space'] : [])])
  assert.ok(!ship.aboard && water.plunge, 'jumped')
  walk(16, [])
  assert.ok(live(trail.spray) > 60, 'a splash of ' + live(trail.spray))
})
