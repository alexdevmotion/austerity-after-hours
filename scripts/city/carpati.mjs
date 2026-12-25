import { waterDepth } from '../../src/water.ts'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { houseWalls } from '../../src/obstacles.ts'
import { Simulation } from '../../src/simulation.ts'
import { Pocket } from '../../src/life/pocket.ts'
import { routes, stations } from '../../src/life/places.ts'
import { nearestPass, passAt, terraces, passLength } from '../../src/carpati/terrain.ts'
import { rallyClock, gradeOf } from '../../src/carpati/rally.ts'
import { DaciaRally } from '../../src/fleet.ts'
import { distance, angle, clamp } from '../../src/world.ts'
import { steering } from './pass-driver.mjs'

// A continuous trip from the A.C.R. gate to the opposite end of the range.
// None of the helpers write actor positions or set money, health or scores.
const [input, ...flags] = process.argv.slice(2)
assert.ok(input, 'Pass the full WebGL city.solids export')
const solids = [...JSON.parse(readFileSync(input, 'utf8')), ...houseWalls]
assert.ok(
  solids.some((s) => distance(s, stations.cableHigh) < 4),
  'Missing cable station'
)
const p = new Pocket()
const g = new Simulation(
  solids,
  () => {},
  () => {},
  true,
  undefined,
  p
)
g.driveFromGarage(routes.pass.style, 'Sunset', 'pass')
const l = g.life,
  m = l.mountain
const idle = new Set(),
  walk = new Set(['KeyW']),
  run = new Set(['KeyW', 'ShiftLeft']),
  handbrake = new Set(['Space'])
const dt = 1 / 60
let ticks = 0,
  metres = 0,
  walking = 0,
  steps = 0,
  driving = 0,
  journeys = 0
const fix = (n) => n.toFixed(2)
function summary() {
  const o = nearestPass(g.player.x, g.player.z)
  return [
    ticks,
    fix(g.player.x) + ', ' + fix(g.player.z),
    fix(o.s) + ' m',
    fix(o.right) + ' aside',
    fix(g.state.driving ? g.car.speed : g.hero.speed) + ' m/s',
    p.lei + ' lei',
    l.panel ?? g.prompt(),
    l.message,
  ].join(' · ')
}
function trace(...a) {
  if (flags.includes('--trace')) console.log(...a, summary())
}
if (flags.includes('--trace')) {
  const apply = g.impact.bind(g)
  g.impact = (hit) => {
    if ((hit.a === g.car || hit.b === g.car) && hit.speed > 0.9)
      trace('Impact', hit.a.kind, hit.b.kind, fix(hit.speed))
    apply(hit)
  }
}
function tick(keys = idle) {
  g.step(keys, dt)
  if (g.state.driving) {
    driving++
    if (!l.panel) metres += Math.abs(g.car.speed) * dt
  } else if (keys === walk || keys === run) {
    walking += g.hero.speed * dt
    steps++
  }
  g.events.length = 0
  ticks++
  if (g.state.stars || g.hero.down || g.car.hp <= 0) assert.fail(summary())
}
function wait(n, keys = idle) {
  for (let i = 0; i < n; i++) tick(keys)
}
function choose(title) {
  const n = l.form?.choices.findIndex((a) => a.title.includes(title)) ?? -1
  assert(n >= 0 && n < 9, 'Cannot select ' + title + ' at ' + summary())
  trace(l.form.choices[n].title)
  l.key('Digit' + (n + 1))
}
function back() {
  if (l.panel) l.key('Escape')
  tick()
  assert(!l.panel && !m.active, summary())
}
function approach(id) {
  const car = id === 'car'
  const goal = car ? g.state.car : stations[id]
  if (!car && g.waypoint !== goal) l.trackStation(id)
  const d = distance(g.hero, goal)
  let frames = 0,
    last
  trace('walk to ' + id + ' ' + fix(d) + ' m')
  while (distance(g.hero, goal) > (car ? 3.7 : 2.37) && (car || g.waypoint === goal)) {
    const path = l.walkRoute(goal)
    assert(path, 'No path to ' + id + ' from ' + summary())
    const q = path[1]
    if (last !== q) {
      trace('turn', fix(q.x), fix(q.z))
      last = q
    }
    g.viewYaw = Math.atan2(g.hero.x - q.x, g.hero.z - q.z)
    tick(distance(g.hero, q) > 3 ? run : walk)
    assert(waterDepth(g.hero.x, g.hero.z) < 0, 'Wet path to ' + id + ' from ' + summary())
    assert(++frames < (d / 2.5 + 7) * 60, 'Cannot approach ' + id + ' at ' + summary())
  }
  wait(10)
}
function visit(id) {
  if (id !== 'control') approach(id)
  trace('visit ' + id)
  g.interact()
  assert.equal(l.panel, id, summary())
}
function enter() {
  approach('car')
  g.vehicle()
  for (let i = 0; i < 215 && (!g.state.driving || g.transfer); i++) tick()
  assert(g.state.driving && !g.transfer, summary())
  assert.equal(g.car.style, DaciaRally)
  trace('back in car')
}
function exit() {
  assert.ok(g.state.driving && g.car.speed < 1.6, summary())
  g.vehicle()
  for (let i = 0; i < 215 && (g.state.driving || g.transfer); i++) tick()
  assert(!g.state.driving && !g.transfer, summary())
  trace('walk')
}
function stage(id, title) {
  choose(title)
  const r = m.rally
  assert.equal(r?.id, id, summary())
  assert(r.countdown > 0)
  let keys = idle
  for (let i = 0; !r.finished && i < 24000; i++) {
    if (i % 6 === 0) keys = steering(g, 1, 116 / 3.6, false)
    if (i % 2700 === 0) trace('running', id)
    tick(keys)
    if (r !== m.rally) assert.fail(summary())
  }
  assert(r.finished && l.panel === 'rallyResults', summary())
  assert.equal(r.penalty, 0)
  assert.equal(gradeOf(r.total, id), 'Aur')
  assert.deepEqual(p.book.rallyRecords[id], r.tape)
  console.log(r.course.name, rallyClock(r.total), summary())
  choose('Drum bun')
}
function slowBeside(target, at, dir) {
  const c = g.car,
    speed = c.speed,
    gap = dir * (target - at.s)
  const side = clamp(2.4 + (51 - gap) * 0.082, 2.4, 4.14)
  const b = passAt(at.s + dir * clamp(speed * 0.53 + 3, 6, 16), dir * side)
  const turn = angle(
    Math.atan2(c.x - b.x, c.z - b.z) - c.yaw + c.body.getAngularVelocity() * 0.139 + g.steer * 0.115
  )
  const keys = steering(g, dir, 20, true)
  keys.delete('ArrowLeft')
  keys.delete('ArrowRight')
  if (Math.abs(turn) > 0.038) keys.add(turn > 0 ? 'ArrowLeft' : 'ArrowRight')
  const limit = Math.sqrt(Math.max(0, gap - 2) * 12.5)
  if (gap < 4) return handbrake
  if (speed > limit - 0.24) keys.delete('ArrowUp')
  if (speed > limit + 0.22) keys.add('ArrowDown')
  return keys
}
function turn(dir) {
  const c = g.car
  // The straight approaches are broad enough to turn from the near shoulder.
  function open() {
    const p = nearestPass(c.x, c.z)
    return !g.traffic.roadVehicles.some((a) => {
      if (a === c || !a.active || distance(c, a) > 65) return false
      const u = nearestPass(a.x, a.z)
      const gap = (u.s - p.s) * dir
      if (Math.abs(u.right) > 5.5) return false
      return (
        Math.abs(gap) < 8 ||
        (gap > 0 && u.right * dir > 0 && gap < 3 * a.speed + 7) ||
        (gap < 0 && u.right * dir < 0 && -gap < 3 * a.speed + 12)
      )
    })
  }
  for (let i = 0; i < 720 && !open(); i++) tick(handbrake)
  assert(open(), 'Busy approach ' + summary())
  // At 5 m/s and full lock the car comes round within the tarmac.
  for (let i = 0; i < 270; i++) {
    const at = nearestPass(c.x, c.z)
    const gap = angle(at.yaw + (dir === 1 ? 0 : Math.PI) - c.yaw)
    if (i % 20 === 0) trace('U-turn', fix(gap))
    if (i > 10 && gap < 0.18 && gap > -0.47) return
    const keys = new Set(['ArrowLeft'])
    if (c.speed < 5) keys.add('ArrowUp')
    tick(keys)
  }
  assert.fail('Overran the turn ' + summary())
}
function park(dest, dir = 1) {
  const target = dest === 'city' ? passLength - 58 : terraces[dest].s
  let keys = idle,
    done = false
  for (let i = 0; i < 12000; i++) {
    const at = nearestPass(g.car.x, g.car.z)
    const gap = dir * (target - at.s)
    if (i % 420 === 0) trace('to ' + dest)
    if (gap < 7 && g.car.speed < 1) {
      done = true
      break
    }
    if (i % 4 === 0) keys = gap < 72 ? slowBeside(target, at, dir) : steering(g, dir, 20, true)
    tick(keys)
  }
  wait(18, handbrake)
  assert(done, summary())
  assert(distance(g.car, passAt(target, 5.57 * dir)) < 12, summary())
  console.log(dest, summary())
  exit()
}
function relay() {
  visit('hydro')
  choose('Macheta')
  assert(m.game)
  // Read only the light that is on, then repeat the call.
  for (let round = 0; round < 3; round++) {
    let last = -1
    const lights = []
    while (m.game.calling) {
      tick()
      const current = m.game.lamp
      if (current >= 0 && current !== last) lights.push(current)
      last = current
    }
    assert.equal(lights.length, round + 3)
    for (const n of lights) {
      l.key('Digit' + (n + 1))
      wait(9)
    }
  }
  assert.equal(l.panel, 'generator')
  assert.equal(m.panelPay, 48)
  assert.equal(p.book.samplers, 1)
  console.log('Exhibition', summary())
  choose('Încă o dată')
}
function cable(asc, free, skip = false) {
  visit(asc ? 'cableLow' : 'cableHigh')
  assert.equal(m.freeRide, free, summary())
  const balance = p.lei
  choose(asc ? 'Sus' : 'Jos')
  assert.equal(m.ride?.ascending, asc)
  wait(267)
  l.key('KeyC')
  assert.equal(m.ride.view, 1)
  wait(346, new Set(['ArrowLeft']))
  if (skip) l.key('KeyX')
  else wait(46 * 60 + 2 - 613)
  assert(!m.ride)
  assert.equal(p.book.crossings, ++journeys)
  assert.equal(p.lei, balance - (free ? 0 : 5))
  console.log('Lift', summary())
}
function rescue() {
  visit('rescue')
  choose('Trusa')
  assert.equal(p.book.salvage, 1)
  cable(true, true)
  assert.equal(m.pinned, 'hiker')
  visit('hiker')
  choose('Dă-le')
  assert.equal(p.book.salvage, 2)
  assert.equal(m.pinned, 'chalet')
  visit('chalet')
  choose('Prin stație')
  assert.equal(p.book.salvage, 3)
  assert(p.book.rescueReturn)
  cable(false, true, true)
  assert(!p.book.rescueReturn)
  assert.equal(p.book.crossings, 2)
  console.log('Salvamont', summary())
}
tick()
visit('control')
choose('Carnet')
choose('Vidraru')
enter()
park('dam')
relay()
stage(1, 'Tunelul')
park('summit')
visit('chalet')
choose('Ceai')
assert(l.energy > g.time)
visit('chalet')
stage(2, 'Patru')
park('falls')
rescue()
enter()
park('village')
visit('workshop')
assert.equal(m.stampCount, 5)
choose('Până')
assert(p.book.cheese)
assert.equal(p.lei, 75 + 48 + 65 - 3 + 76 + 72 + 55)
visit('villageBread')
choose('O pâine')
assert(p.book.ration)
assert.equal(p.book.bag.bread, 1)
visit('villagePost')
choose('Salvamont')
assert.equal(p.book.letter, 3)
back()
enter()
turn(-1)
park('falls', -1)
cable(true, false, true)
assert.equal(m.pinned, 'chalet')
visit('chalet')
choose('Brânză')
assert(!p.book.cheese)
assert.equal(p.book.dispatches, 1)
cable(false, false)
enter()
turn(1)
park('city')
assert.equal(p.lei, 430)
assert.equal(g.hero.hp, 100)
assert.equal(g.car.hp, 100)
l.trackStation('landing')
assert.equal(l.connection?.key, 'line')
assert(l.travel(l.connection.key))
wait(182)
visit('landing')
choose('Scrisoare')
choose('pachețelul')
assert.equal(p.lei, 429)
assert.equal(p.book.bag.cake, 1)
assert.ok(p.book.answered)
assert.equal(p.book.crossings, 4)
console.log({
  ticks,
  metres: Math.round(metres),
  driving,
  walking: Math.round(walking),
  steps,
  fixtures: solids.length,
  lei: p.lei,
  health: g.hero.hp,
  car: g.car.hp,
})
