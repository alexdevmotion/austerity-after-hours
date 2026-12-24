import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Dacia1310, Lada1200, vanStyle, vehicles } from '../src/fleet.ts'
import { resumeOuting } from '../src/life/outing.ts'
import { routes, outings } from '../src/life/places.ts'
import { parity } from '../src/life/sunday.ts'
import { coast } from '../src/litoral.ts'
import { orbitalRoad } from '../src/outer.ts'
import { landmarks } from '../src/outer-capital.ts'
import { peco } from '../src/peco-site.ts'
import { Physics } from '../src/physics.ts'
import { registration } from '../src/plates.ts'
import { Simulation } from '../src/simulation.ts'
import { Traffic } from '../src/streets/traffic.ts'
import { outingTransfers } from '../src/models/vehicles/period-plates.ts'

const noop = () => {}
const empty = new Set()
function step(g, frames = 4) {
  for (let i = 0; i < frames; i++) g.step(empty, 1 / 60)
}
const civilian = (traffic) => traffic.cars.map((c) => c.actor).filter((a) => a.active && !a.reserved)
const mainland = [1, 2, 6, 8, 9, 10, 11, 12, 14, 15, 16, 22, 23, 24, 25, 26, 27, 28]
const visitors = Array.from({ length: vehicles.length - Lada1200 }, (_, i) => Lada1200 + i)
const period = new Set([...mainland, Dacia1310, ...visitors])
// The places in traffic that are filled, by the model they belong to.
const places = (traffic) =>
  traffic.roster.street.flatMap(({ actor: a }, i) => (a.active && !a.reserved ? [i + 1] : []))
function checkCars(traffic, space, min) {
  const moving = civilian(traffic)
  assert.ok(moving.length >= min, moving.length + ' ambient vehicles')
  for (const a of moving) {
    const name = vehicles[a.style].name
    assert.ok(period.has(a.style), name)
    assert.ok(space.fits(a, a.w - 0.04, a.d - 0.04, a.yaw, false, 0, a), name + ' spawn clearance')
  }
  return moving.map((a) => a.style)
}

test('All ’89 starts use local saloons and estate cars alongside period imports, without changing the personal car', () => {
  const g = new Simulation([], noop, noop)
  for (const id of outings) {
    const { style } = routes[id]
    g.driveFromGarage(style, 'Sunset', id)
    step(g)
    assert.equal(g.life.quick, id)
    assert.ok(g.car.active && g.car.reserved && g.car.style === style)
    if (id === 'pass') {
      // A two-lane pass has a much thinner stream than the avenues.
      assert.equal(checkCars(g.traffic, g.space, 6).length, 6)
      assert.equal(civilian(g.traffic).filter((a) => a.speed < 0.1).length, 2)
    } else if (id === 'dracula') {
      // Few drivers cross the Bârgău after the harvest.
      checkCars(g.traffic, g.space, 3)
    } else {
      const ids = checkCars(g.traffic, g.space, 14)
      for (const n of [1, 8, 11, 12, 22, 23, 24, 25, 26, 27, 28])
        assert.ok(n === style || places(g.traffic).includes(n), id + ' / ' + vehicles[n].name)
      assert.ok(ids.filter((n) => visitors.includes(n)).length >= 3, id + ' / visitors')
    }
    assert.equal(g.life.sunday.plate, registration(style, false, true))
  }
})

test('The period choice travels through town, the ring, the capital and the coast; ordinary traffic keeps its roster', () => {
  const space = new Physics()
  const traffic = new Traffic(space)
  const hero = space.actor('hero')
  const town = { x: -289.7, z: 234, yaw: 0 }
  const ring = orbitalRoad(600, 9.3)
  function start(where, outing) {
    traffic.reset(true)
    hero.reset(where)
    traffic.update(1 / 60, 0, hero, 0, false, noop, undefined, false, 0, undefined, outing)
    if (outing) checkCars(traffic, space, 14)
    return places(traffic)
  }
  assert.deepEqual(start(town, true), mainland)
  assert.deepEqual(start(ring, true), mainland)
  assert.ok(!start(landmarks.arch, true).includes(Dacia1310))
  assert.ok(start(coast.arrival, true).includes(Dacia1310))
  const everyday = Array.from({ length: 21 }, (_, i) => i + 1)
  assert.deepEqual(start(town, false), everyday)
  // The first street of the campaign belongs to the original fleet.
  assert.deepEqual(
    civilian(traffic).map((a) => a.style),
    everyday
  )
  assert.deepEqual(
    start(ring, false),
    Array.from({ length: 28 }, (_, i) => i + 1)
  )
})

test('An older outing checkpoint keeps a later model taken by the player, with only period vehicles around it', () => {
  const g = new Simulation([], noop, noop)
  g.driveFromGarage(13, 'Sunset', 'works')
  step(g)
  const next = new Simulation([], noop, noop)
  resumeOuting(next, { start: 'works', state: structuredClone(g.state), hour: 10 })
  step(next)
  assert.equal(next.life.quick, 'works')
  assert.ok(next.car.active && next.car.reserved && next.car.style === 13)
  assert.equal(next.life.sunday.plate, registration(13))
  checkCars(next.traffic, next.space, 14)
  assert.equal(next.traffic.cars.filter((c) => c.actor.style === 13).length, 1)
})

test('New plates preserve Sunday parity, the patrol and CEC editions, and the number quoted by the attendant', () => {
  const issued = new Set()
  for (let i = 0; i <= vanStyle; i++) {
    const current = registration(i),
      old = registration(i, false, true)
    assert.equal(parity(current), parity(old), old)
    assert.ok(!issued.has(old))
    issued.add(old)
    if (i === 0 || i === vanStyle || period.has(i)) assert.match(old, /^\d+-[A-Z]+-\d+$/)
    else assert.equal(old, current)
  }
  assert.equal(registration(8, 'cruiser', true), '4-B-4712')
  assert.equal(registration(8, 'prize', true), '1-B-2436')
  assert.equal(registration(vanStyle, 'van', true), '31-B-0719')
  const g = new Simulation([], noop, noop)
  g.driveFromGarage(1, 'Sunset', 'works')
  g.hero.place(peco.window)
  Object.assign(g.state.hero, peco.window)
  step(g)
  g.interact()
  assert.equal(g.life.panel, 'peco')
  const labels = g.life.form.choices.map((c) => c.detail)
  for (const [i, style] of [0, 6, 22].entries()) assert.ok(labels[i].includes(registration(style, false, true)))
  g.life.select(1)
  assert.equal(g.car.style, 6)
  assert.ok(labels[1].includes(g.life.sunday.plate))
  assert.equal(parity(g.life.sunday.plate), 1)
})

test('Sharing one plate atlas across two scenes restores the exact Garage tile and uploads only on year changes', () => {
  let original = 0,
    painted = 0,
    restored = 0
  const square = [15, 32, 512, 128]
  const pixels = {}
  const g = {
    getImageData(...rect) {
      assert.deepEqual(rect, square)
      original++
      return pixels
    },
    putImageData(data, x, y) {
      assert.ok(data === pixels)
      assert.deepEqual([x, y], square.slice(0, 2))
      restored++
    },
    save: noop,
    translate: noop,
    scale: noop,
    beginPath: noop,
    rect: noop,
    clip: noop,
    restore: noop,
  }
  let uploads = 0
  const mat = {
    map: {
      set needsUpdate(value) {
        if (value) uploads++
      },
    },
  }
  outingTransfers(mat, g, [[square, () => painted++]])
  for (const year of [false, true, true, false, false, true, false])
    mat.onBeforeRender(null, { userData: year ? { vehicles1989: true } : {} })
  assert.deepEqual([original, painted, restored, uploads], [1, 2, 2, 4])
})
