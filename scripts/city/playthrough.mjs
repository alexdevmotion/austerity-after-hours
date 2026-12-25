import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { houseWalls } from '../../src/obstacles.ts'
import { holdDuration, Simulation } from '../../src/simulation.ts'
import { stages } from '../../src/story.ts'
import { distance, garage, pos, sites, start } from '../../src/world.ts'
import { stations } from '../../src/life/places.ts'
import { onFoot } from './on-foot.mjs'
import { backOut, driver } from './driver.mjs'

const path = process.argv[2]
const verbose = process.argv.includes('--trace')
assert(path, 'Pass the exported city.solids JSON as described in docs/city.md')
const solids = JSON.parse(readFileSync(path, 'utf8'))
assert(Array.isArray(solids) && solids.length > 0)

const saves = [],
  snapshots = [],
  cues = []
const g = new Simulation(
  [...solids, ...houseWalls],
  (c) => cues.push(c),
  (s) => {
    saves.push(s.stage)
    snapshots.push(JSON.stringify(s))
  }
)
g.load(null)
const s = g.state
assert(distance(g.player, start) < 0.01 && distance(g.car, garage) < 0.01)
assert(g.traffic && g.cargo.length > 0)

const idle = new Set(),
  sidestep = new Set(['KeyD']),
  sprint = new Set(['ShiftLeft', 'KeyW'])
const drive = new Set(['ArrowUp']),
  reverse = new Set(['ArrowDown']),
  brake = new Set(['Space'])
let ticks = 0,
  shots = 0,
  dodged = 0,
  peak = 0
function status() {
  const location = [g.player.x, g.player.z].map((n) => n.toFixed(2)).join(', ')
  return `${g.time.toFixed(2)}s  ${s.stage}  (${location})  ${s.stars} stars  ${g.hero.hp.toFixed(1)} HP  Dacia ${s.integrity.toFixed(1)}%`
}
function trace(event) {
  if (verbose)
    console.log('#' + ticks, event, status(), 'pursuit', g.pursuers.length, g.time < g.toastEnd ? g.toast : '')
}
function tick(keys = idle) {
  // During the broadcast, respond to the on-screen Dodge shot cue with
  // D + Z after 150 ms. Outside the yard this route relies on cover and speed.
  const fire = g.traffic.sidearms
  const aim = fire.aim
  if (
    s.stage === 'hold' &&
    keys === idle &&
    aim?.committed &&
    aim.duration - aim.elapsed <= 0.1 &&
    !g.action.dodge
  )
    g.action.evade(sidestep)
  g.step(keys, 1 / 60)
  if (fire.shot?.time === g.time) {
    shots++
    if (g.action.evading) dodged++
    trace('pistol / ' + (g.action.evading ? 'dodge' : (fire.shot.end.actor?.kind ?? 'miss')))
  }
  ticks++
  peak = Math.max(peak, g.pursuers.length)
  if (verbose && ticks % 120 === 0) trace([...keys].join('+') || 'wait')
}
function until(done, seconds, keys = idle) {
  for (let i = 0; i < seconds * 60 && !done(); i++) tick(keys)
  assert(done(), status() + '  ' + g.prompt())
}
function phase(stage) {
  assert.equal(s.stage, stage, status())
  console.log(status())
}

// Turn the view toward a waypoint and hold sprint. Allow impacts and the
// automatic detention animation to finish, but fail if the way stays blocked.
function walk(p, radius = 0.85) {
  assert(!s.driving && !g.transfer, status())
  trace(`walk to ${p.x}, ${p.z} within ${radius} m`)
  let nearest = Infinity,
    blocked = 0
  for (let i = 0; distance(g.player, p) > radius; i++) {
    const d = distance(g.player, p)
    if (d < nearest - 0.08) {
      nearest = d
      blocked = 0
    } else blocked++
    if (blocked > 6 * 60 || i > 90 * 60) throw Error('Stuck walking to ' + JSON.stringify(p) + '  ' + status())
    g.viewYaw = Math.atan2(g.player.x - p.x, g.player.z - p.z)
    tick(sprint)
  }
}
function route(...pairs) {
  for (const [x, z, radius] of pairs) walk(pos(x, z), radius)
}
function interact(next) {
  assert(g.onTask, status() + '  ' + g.prompt())
  g.interact()
  const block = process.argv.includes('--block')
  const document = {
    meter: ['bill', 'KeyE'],
    nicu: ['register', 'Digit2'],
    free: ['valves', block ? 'Digit2' : 'Digit1'],
  }[next]
  if (document) {
    assert.equal(g.life.panel, document[0], status())
    g.life.key(document[1])
    if (next === 'free') assert.equal(s.supply, block ? 'block' : 'city')
  }
  phase(next)
}
function park() {
  trace('brakes')
  // Footbrake from town speed, then the handbrake to hold it.
  until(() => g.car.speed < 2, 6, reverse)
  until(() => g.car.speed < 0.8, 2, brake)
  // A rear impact can interrupt an exit. Stop again before retrying F.
  for (let i = 0; i < 4 * 60 && s.driving; i++) {
    if (i % 15 === 0 && !g.transfer && g.car.speed < 0.8) {
      trace('parked / F')
      g.vehicle()
    }
    tick(g.transfer ? idle : brake)
  }
  assert(!s.driving && !g.transfer, status() + '  ' + g.prompt())
  trace('exited car')
}

// Walk from the pavement to Mara, the fire stairs and the passenger door.
phase('brief')
// Start moving four seconds into the introduction, as after clicking to skip.
const openingDelay = 240
for (let i = 0; i < openingDelay; i++) tick()
assert(g.traffic.cars.some((c) => c.actor.active) && g.traffic.walkers.some((w) => w.actor.active))
walk(sites.brief, 2.1)
interact('meter')
route([-287.4, 222])
walk(sites.meter, 2.15)
interact('load')
route([-289.1, 222], [-292.1, 224.1, 0.4])
assert(g.onTask, status())
g.interact()
until(() => s.driving, 5)
phase('escape')
until(() => s.stage === 'alex', 15, drive)
assert(distance(g.player, sites.brief) >= 180)
phase('alex')
park()

// Approach Alex beside the lamp post, then cross the city to Nicu.
// The car stands on the crossing itself, so pass in front of its bonnet.
route([-300, -7], [-200, -7], [-200, -48], [-208.8, -48, 0.42])
walk(sites.alex, 2.7)
interact('nicu')
route([-200, -100], [100, -100], [100, -135])
walk(sites.nicu, 2.3)
interact('evade')
assert.equal(s.stars, 3)
assert(!g.nearCar)
g.recover() // T calls the Dacia to a vacant lane nearby.
trace(`called Dacia to ${g.car.x.toFixed(2)}, ${g.car.z.toFixed(2)}`)
// A moving patrol can bump the parked car away from a reaching hand.
// Retry F after the approach aborts just as a player would.
for (let attempts = 0; attempts < 4 && !s.driving; attempts++) {
  if (!g.nearCar) g.callCar()
  g.vehicle()
  until(() => !g.transfer, 6)
  if (!s.driving) for (let j = 0; j < 20; j++) tick()
}
assert(s.driving, status() + '  ' + g.prompt())
// Pull clear of the patrol beside Nicu before merging. Correct for a
// glancing hit by following the boulevard toward the first walking waypoint.
const steer = driver(g, pos(104, -305)),
  free = backOut(g)
let input = drive
for (let i = 0; i < 24 * 60 && g.car.z > -251; i++) {
  if (i % 6 === 0) input = free(g.car.z < sites.nicu.z - 10 ? steer() : drive)
  tick(input)
}
assert(s.driving && g.car.z <= -251, 'Missed the escape turn  ' + status())
park()
// Leave the boulevard and duck through the passage into a service yard.
// Running in front of the cars in a straight line leaves us in plain sight.
route([104, -305], [100, -311], [64, -311, 0.33], [64, -337, 0.36], [51, -339], [51, -350])
until(() => !s.stars, 24)
phase('petition')
assert.equal(s.stars, 0)
function rideTo(stop) {
  assert.equal(g.life.connection?.key, stop, status())
  assert(g.life.travel(stop), g.life.cannotTravel + '  ' + status())
  until(() => !g.life.moving, 3.3)
  tick()
}
rideTo('line')
const { follow } = onFoot(g, tick, status, trace)
assert(g.life.walkRoute(g.goal)?.length > 2, 'The map should lead through the doors to Anica')
follow(stations.neighbour)
assert(g.onTask, status())
g.interact()
assert.equal(g.life.panel, 'pipes')
for (const n of '122211121') {
  g.life.key('Digit' + n)
  for (let i = 0; i < 14; i++) tick()
}
phase('tower')
assert.equal(cues.at(-1), 'pipeVote')
rideTo('afi')
const street = g.life.walkRoute(g.goal)
assert(street && street.length >= 3, 'Route should start with the walkway from the AFI stop')
follow(pos(-295, 226))
walk(pos(-300, 226))
route([-300, 200], [-200, 200])

// Press E in each timing window, then cut through the passage behind
// TVR to the service yard. The patrol sweeps the entrance during the hold.
route([-200, -165])
walk(sites.tower, 2.2)
g.interact()
for (const [index, frequency] of g.frequency.entries()) {
  assert.equal(g.tuning, index, status())
  until(() => Math.abs(g.dial - frequency) < 0.04, 4)
  trace('tune ' + (index + 1))
  g.interact()
}
phase('hold')
route([-188, -168, 0.4], [-188, -178], [-164, -178], [-164, -164])
route([-147, -164], [-147, -142], [-157, -142])
until(() => s.stage === 'gate', holdDuration)
assert.equal(s.signal, holdDuration)
assert.equal(s.stars, 5)
phase('gate')

// Frequent waypoints keep the runner on the boulevard after a glancing hit.
route([-189, -142], [-200, -142], [-200, -100], [-300, -100])
for (let z = -80; z <= 200; z += 20) walk(pos(-300, z), 3.3)
// Get out of the traffic lane before the last dash to the gate.
route([-293, 203], [-292.5, 219], [-289.1, 222])
walk(sites.gate, 2.6)
interact('lift')
assert(!g.gate.active && s.stars === 0)
walk(sites.lift, 2.4)
interact('desk')
assert(s.upstairs && g.hero.floor === 1)
walk(sites.desk, 2)
interact('free')
walk(sites.down, 2)
assert(g.atLift)
g.interact()
assert(!s.upstairs && g.hero.floor === 0)
walk(pos(-288, 226))
assert.deepEqual(
  saves.filter((v, i) => v !== saves[i - 1]),
  stages.slice(1)
)
assert(peak > 0 && cues.includes('waterOn'))
for (const cue of ['enter', 'exit']) assert.equal(cues.filter((c) => c === cue).length, 2)
console.log('Back on the street', status())
console.log(`${shots} patrol shots, ${dodged} dodged`)
console.log(`${ticks} ticks, peak pursuit ${peak}, detentions ${cues.filter((c) => c === 'fail').length}`)

// A resume uses a new physics world. Check the actual city here, including
// the second free-roam save after leaving the first floor.
for (const raw of snapshots) {
  const c = new Simulation(
    [...solids, ...houseWalls],
    () => {},
    () => {}
  )
  c.load(raw)
  const tag = 'Resume at ' + c.state.stage
  assert.deepEqual(c.state, JSON.parse(raw), tag)
  assert(!c.hero.active || c.space.fitsPerson(c.hero, c.hero.floor, c.hero), tag + ' on foot')
  assert(c.space.fits(c.car, c.car.w - 0.07, c.car.d - 0.07, c.car.yaw, false, 0, c.car, c.hero), tag + ' in car')
  const before = { ...c.player }
  for (let i = 0; i < 14; i++) c.step(idle, 1 / 60)
  assert(distance(before, c.player) < 0.04, tag + ' drifted on load')
}
console.log('Restored', snapshots.length, 'campaign checkpoints in fresh worlds.')
