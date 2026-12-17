import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { houseWalls } from '../../src/obstacles.ts'
import { Simulation } from '../../src/simulation.ts'
import { stations, routes, linePlace } from '../../src/life/places.ts'
import { beachStops } from '../../src/litoral/holiday.ts'
import { resortDepth } from '../../src/litoral.ts'
import { footpath } from '../../src/life/footpath.ts'
import { distance, pathLength } from '../../src/world.ts'

const [file, ...flags] = process.argv.slice(2)
assert(file, 'Pass city.solids from the running game')
const environment = [...JSON.parse(readFileSync(file, 'utf8')), ...houseWalls]
assert(environment.some((p) => distance(p, stations.lakeClub) < 4))
const g = new Simulation(
  environment,
  () => {},
  () => {},
  true
)
const l = g.life
const idle = new Set(),
  walk = new Set(['KeyW']),
  run = new Set(['KeyW', 'ShiftLeft'])
const trace = (...a) => {
  if (flags.includes('--trace')) console.log(...a)
}
function tick(amount = 1, keys = idle) {
  for (let i = 0; i < amount; i++) {
    g.step(keys, 1 / 60)
    g.events.length = 0
    assert(!g.state.stars && !g.hero.down)
  }
}
function checkPaths() {
  let count = 0,
    max = 0,
    wet = -Infinity,
    segments = 0
  for (const { id: a } of beachStops)
    for (const { id: b } of beachStops) {
      if (a === b) continue
      const from = stations[a],
        to = stations[b],
        label = a + ' → ' + b
      const path = footpath(g.space, from, to)
      assert(path, label)
      assert.equal(path[0], from)
      assert.equal(path.at(-1), to)
      const ratio = pathLength(path) / distance(from, to)
      assert(ratio <= 1.28, label + ' unnecessary detour ' + ratio)
      for (let i = 1; i < path.length; i++) {
        const p = path[i - 1],
          q = path[i]
        const contact = g.space.trace(
          { ...p, y: 0.48 },
          { ...q, y: 0.48 },
          0,
          (o) => o.kind !== 'wall' || o.lift > 1.82,
          0.38
        )
        assert(!contact.actor, label + ' blocked at ' + [contact.x, contact.z])
        const steps = Math.ceil(distance(p, q) * 5)
        for (let j = 0; j <= steps; j++) {
          const d = resortDepth(p.x + ((q.x - p.x) * j) / steps, p.z + ((q.z - p.z) * j) / steps)
          wet = Math.max(wet, d)
          assert(d < -0.45, label + ' reaches water at depth ' + d)
        }
        segments++
      }
      count++
      max = Math.max(max, ratio)
    }
  console.log(
    count +
      ' seaside routes, ' +
      segments +
      ' swept segments, max detour ' +
      Math.ceil(100 * (max - 1)) +
      '%, min bank clearance ' +
      (-wet).toFixed(2) +
      ' m'
  )
}

// Follow the next visible HUD turn without stopping at each corner or
// correcting the player pose. Replan as normal throughout the walk.
function follow(id) {
  const to = stations[id]
  if (g.waypoint !== to) l.trackStation(id)
  const direct = distance(g.player, to)
  let frames = 0,
    previous
  while (distance(g.player, to) > 2.38 && g.waypoint === to) {
    const path = l.walkRoute(to)
    assert(path, id + ' no directions from ' + [g.player.x, g.player.z])
    const guide = path[1],
      gap = distance(g.player, guide)
    if (guide !== previous) {
      trace(
        id,
        frames,
        'turn',
        guide.x.toFixed(2),
        guide.z.toFixed(2),
        'from',
        g.player.x.toFixed(2),
        g.player.z.toFixed(2)
      )
      previous = guide
    }
    g.viewYaw = Math.atan2(g.player.x - guide.x, g.player.z - guide.z)
    tick(1, gap > 3 ? run : walk)
    assert(!g.hero.immersion)
    assert(++frames < (direct / 3.5 + 5) * 60, id + ' lost at ' + [g.player.x, g.player.z])
  }
  tick(8)
  console.log(id, Math.round(direct) + ' m', frames + ' walking inputs', g.prompt())
}
function groceries() {
  g.driveFromGarage(routes.line.style, 'Sunset', 'line')
  tick()
  g.interact()
  tick(142)
  g.interact()
  assert.equal(l.holding?.id, 'ration')
  const target = linePlace('fruit', 3)
  for (let i = 0; i < 260 && distance(g.hero, target) > 1.42; i++) {
    g.viewYaw = Math.atan2(g.hero.x - target.x, g.hero.z - target.z)
    tick(1, walk)
  }
  tick(8)
  g.interact()
  tick(550)
  assert.equal(l.panel, 'fruit')
  l.key('Digit1')
  assert.match(g.prompt(), /Walk back/)
  g.interact()
  tick()
  assert(l.holding?.returning)
  tick(1060)
  assert.equal(l.panel, 'ration')
  l.key('Digit1')
  assert.equal(g.pocket.lei, 52)
  assert.equal(g.waypoint, stations.basket)
  follow('basket')
  g.interact()
  assert.equal(l.panel, 'basket')
  l.key('Digit1')
  assert.equal(g.pocket.lei, 94)
  console.log('Milk, fruit, return through the doorway and delivery', g.pocket.lei + ' lei')
}
function coast() {
  assert(l.travel('sea'))
  l.key('Space')
  tick()
  g.interact()
  assert.equal(l.panel, 'camp')
  l.key('Digit1')
  l.key('Digit4')
  assert.equal(g.waypoint, stations.loudspeaker)
  for (const id of ['loudspeaker', 'lostKey', 'catalin']) {
    assert.equal(g.waypoint, stations[id])
    follow(id)
    g.interact()
    assert.equal(l.panel, id)
    l.key('Digit1')
  }
  l.close()
  assert.equal(g.pocket.book.hotelKey, 2)
  for (const id of ['discoteca', 'board', 'lakeClub', 'forum', 'beach', 'seaClub']) {
    follow(id)
    g.interact()
    assert.equal(l.panel, id)
    l.close()
  }
  assert.equal(g.hero.hp, 100)
  assert.equal(g.pocket.lei, 94 - 1 - 62 + 24)
}
checkPaths()
groceries()
coast()
