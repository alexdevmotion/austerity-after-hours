import assert from 'node:assert/strict'
import test from 'node:test'
import { stations } from '../src/life/places.ts'
import { goods } from '../src/pile/goods.ts'
import { tableAt, tableSpot } from '../src/pile/places.ts'
import { revelionBeats, revelionSeconds, Scene } from '../src/pile/scenes.ts'
import { distance } from '../src/world.ts'
import { festive } from '../src/render/pile/levels.ts'
import { chairs, glassAt, heart, ilieSeat, lean, order, places, table } from '../src/render/pile/plan.ts'
import { dishShots, eveningShots } from '../src/render/pile/shots.ts'

const world = (x, z) => ({ x: 618 + z, z: 17 - x })
/** Metres from a camera to the nearest head, seated or standing. */
const nearest = ([x, y, z], skip) =>
  Math.min(...chairs.map((c, i) => (i === skip ? 9 : Math.hypot(c.x - x, c.z - z, y > 1.35 ? 0 : 1.2 - y))))

test('the simulation and the furniture agree about the New Year’s table', () => {
  assert.ok(distance(tableAt, world(table.x, table.z)) < 0.01)
  for (const id of ['television', 'phone', 'wireless', 'stove', 'neighbour'])
    assert.ok(distance(tableSpot, stations[id]) > 1.2, id)
  // Ilie puts things down from the floor, clear of every chair.
  for (const c of chairs) assert.ok(distance(tableSpot, world(c.x, c.z)) > 0.6)
})

test('ten people fit round the table and nine of them are guests', () => {
  assert.equal(chairs.length, 10)
  assert.deepEqual(
    [...order, ilieSeat].sort((a, b) => a - b),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
  )
  for (const [i, a] of chairs.entries())
    for (const b of chairs.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.6, 'elbows')
  const on = ([x, z]) => Math.abs(x - table.x) < table.long / 2 && Math.abs(z - table.z) < table.deep / 2
  for (const [i, c] of chairs.entries()) {
    assert.ok(on(c.plate), 'plate ' + i)
    assert.ok(on(glassAt(c, i)), 'glass ' + i)
  }
})

test('every dish has a place, and no dish stands on a plate', () => {
  for (const id of Object.keys(goods)) assert.ok(places[id], id)
  for (const id of ['paine', 'oua', 'sarmale', 'boeuf', 'vin', 'portocale', 'cafea', 'cozonac'])
    for (const { plate } of chairs)
      assert.ok(Math.hypot(places[id].x - plate[0], places[id].z - plate[1]) > 0.16, id)
})

test('the evening is one unbroken film, whoever comes', () => {
  for (const n of [2, 5, 9]) {
    const guests = ['mama', 'anica', 'mioara', 'titi', 'hagi', 'nadia', 'contele', 'veta', 'toma']
      .slice(0, n)
      .map((id) => ({ id, name: id, line: ['', ''], deed: '' }))
    const [open, close] = revelionBeats.table
    const each = (close - open) / (n + 1)
    const said = [...guests, guests[0]].map((g, i) => ({
      from: open + i * each,
      to: open + (i + 1) * each - 0.12,
      by: g.name,
      line: g.line,
      who: g.id,
    }))
    const scene = new Scene('revelion', said, guests)
    const seat = (id) => {
      const i = guests.findIndex((g) => g.id === id)
      return i < 0 ? undefined : id === 'contele' ? -1 : order[i]
    }
    const shots = eveningShots(scene, seat)
    for (let t = 0; t < revelionSeconds; t += 0.05) {
      const now = shots.filter((s) => t >= s.since && t < s.until)
      assert.ok(now.length >= 1, `nothing on screen at ${t.toFixed(2)} s with ${n} guests`)
    }
    for (const s of shots) {
      // The balcony has a floor plan of its own.
      if (s.since >= revelionBeats.balcony[0] && s.since < revelionBeats.balcony[1]) continue
      for (const eye of [s.eye, s.to ?? s.eye]) assert.ok(nearest(eye) > 0.3, `a head at ${s.since} s`)
    }
  }
})

test('a dish scene stays close, above the cloth and out of people’s heads', () => {
  const mama = [6.76, 1.18, -17.1]
  for (const id of Object.keys(goods)) {
    const shots = dishShots(id, mama)
    assert.equal(shots[0].since, 0)
    for (const s of shots)
      for (const eye of [s.eye, s.to ?? s.eye]) {
        const h = heart(id)
        assert.ok(eye[1] > table.y + 0.1, id)
        assert.ok(Math.hypot(eye[0] - h.x, eye[1] - h.y, eye[2] - h.z) < 2.3, id)
        // Only his mother is at the table, and Ilie leans over it from the other side.
        assert.ok(Math.hypot(eye[0] - mama[0], eye[2] - mama[2]) > 0.3, id)
        if (h.z > -18) assert.ok(Math.hypot(eye[0] - lean(h.x), eye[2] + 17.5) > 0.45, id)
      }
  }
})

test('the fuse takes the bulb and the television, and candles bring the room back', () => {
  const at = (t) => {
    const l = {}
    festive(t, true, l)
    return l
  }
  assert.ok(at(30).bec === 1 && at(30).brad === 1 && at(30).lumanari === 0)
  assert.ok(at(47).bec === 0 && at(47).tv === 0 && at(47).brad === 0 && at(47).gaz === 1)
  assert.ok(at(57).lumanari > 0.95 && at(57).bec === 0)
  assert.ok(at(90).lumanari < 0.6)
})
