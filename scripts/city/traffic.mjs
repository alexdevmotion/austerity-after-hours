import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { houseWalls } from '../../src/obstacles.ts'
import { Simulation } from '../../src/simulation.ts'
import { lightPhase, stopDistance } from '../../src/streets/roads.ts'
import { CITY } from '../../src/streets/roster.ts'
import { distance, garage } from '../../src/world.ts'

// node --experimental-transform-types scripts/city/traffic.mjs solids.json [seconds] [--tram] [--trace]
// Use the actual fixed-step physics with no keys held. The default observer is
// beside AFI Park. --tram watches the intersection on the central boulevard.
const [path, ...args] = process.argv.slice(2)
const seconds = Number(args.find((arg) => !arg.startsWith('--')) ?? 180)
const trace = args.includes('--trace')
assert(path, 'Pass the exported city.solids JSON as described in docs/city.md')
assert(Number.isInteger(seconds) && seconds > 0, 'Use a positive whole number of seconds')
const solids = JSON.parse(readFileSync(path, 'utf8'))
assert(Array.isArray(solids) && solids.length > 0)

const g = new Simulation(
  [...solids, ...houseWalls],
  () => {},
  () => {}
)
g.load(null)
const boulevard = args.includes('--tram')
if (boulevard) {
  const corner = { x: -90, z: 111, yaw: 0 }
  assert(g.space.canSpawn(g.hero, corner))
  g.hero.place(corner)
}
// The city streets hold the first CITY places of the roster. Which car is on
// duty in a place may change, out of sight, whenever its driver leaves town.
// The other places belong to the boroughs and the two causeways.
const { roster, trams } = g.traffic
const cars = roster.street.slice(0, CITY)
assert.equal(cars.length, CITY)
const idle = new Set()
const progress = cars.map(() => ({
  actor: null,
  x: 0,
  z: 0,
  anchorX: 0,
  anchorZ: 0,
  last: 0,
  distance: 0,
  stopped: false,
}))
const tramFrames = trams.map(() => 0)
const collisions = { obstacles: 0, pedestrians: 0, traffic: 0, props: 0 }
const impact = g.impact.bind(g)
g.impact = (hit) => {
  const { a, b, speed } = hit
  const other = a.motor ? b : a
  if ((a.motor || b.motor) && speed >= (other.person ? 3.3 : 2.8)) {
    const kind = other.prop ? 'props' : other.person ? 'pedestrians' : other.motor ? 'traffic' : 'obstacles'
    collisions[kind]++
    if (trace) console.log(g.time.toFixed(2), a.kind, b.kind, speed.toFixed(1), 'm/s', hit.at)
  }
  impact(hit)
}

let movingFrames = 0,
  longestWait = 0,
  stops = 0,
  redEntries = 0,
  moving = 0
for (let frame = 1; frame <= seconds * 60; frame++) {
  g.step(idle, 1 / 60)
  g.events.length = 0
  moving = 0
  const onDuty = new Set(roster.street.slice(0, CITY))
  assert.equal(onDuty.size, CITY, 'Two places share a car')
  for (const c of g.traffic.cars)
    assert(onDuty.has(c) || !c.actor.active, 'A car without a city place entered the central grid')
  for (const [i, { actor }] of trams.entries()) {
    if (actor.active && actor.speed > 2) tramFrames[i]++
  }
  for (const [i, { actor, path: route }] of [...onDuty].entries()) {
    const last = progress[i]
    assert(actor.active && Number.isFinite(actor.speed), 'Invalid traffic slot ' + i)
    const recycled = frame === 1 || last.actor !== actor || distance(last, actor) > 1
    if (recycled && frame > 1) {
      // The pool only recycles outside the simulation radius. A visible
      // reposition must never count as a driver getting out of a queue.
      assert(distance(last, g.hero) > 158 && distance(actor, g.hero) > 81, 'Visible teleport in slot ' + i)
    }
    if (recycled || Math.hypot(last.anchorX - actor.x, last.anchorZ - actor.z) >= 2.5) {
      last.anchorX = actor.x
      last.anchorZ = actor.z
      last.last = frame
    }
    const waiting = (frame - last.last) / 60
    longestWait = Math.max(longestWait, waiting)
    if (trace && waiting === 40) console.log(g.time.toFixed(1), 'queue', i, actor.x.toFixed(1), actor.z.toFixed(1))
    if (actor.speed > 2) moving++

    // Light phases are offset per junction. Ignore vehicles committed to
    // the crossing at the instant the light changed.
    const phase = lightPhase(g.time, route.junction.x, route.junction.z)
    const sinceRed = (phase + (route.dir % 2 ? 1 : 11)) % 20
    const laneStop = route.distance + stopDistance(actor.d)
    const stopped = sinceRed < 11 && Math.abs(laneStop) < 1 && actor.speed < 0.6
    if (stopped && !last.stopped) stops++
    if (!recycled && last.distance < -11 && route.distance >= -11 && sinceRed > 1.5 && sinceRed < 11) {
      redEntries++
      if (trace) console.log(g.time.toFixed(2), 'red light', i, route.junction, sinceRed.toFixed(1))
    }
    last.stopped = stopped
    last.distance = route.distance
    last.actor = actor
    last.x = actor.x
    last.z = actor.z
  }
  movingFrames += moving
  if (trace && frame % 1800 === 0)
    console.log(frame / 60, 'seconds, moving', moving, 'of', cars.length, 'longest wait', longestWait.toFixed(1))
}
const movingFraction = movingFrames / (seconds * 60 * cars.length)
console.log({
  location: boulevard ? 'tram' : 'AFI',
  seconds,
  cars: cars.length,
  moving,
  averageMoving: (movingFraction * cars.length).toFixed(1),
  longestWaitSeconds: longestWait.toFixed(1),
  stops,
  redEntries,
  collisions,
  dacia: g.dacia.hp,
})
assert.equal(g.dacia.hp, 100, 'The opening Dacia took damage')
assert.equal(g.hero.hp, 100, 'A driver injured the observer')
assert(distance(g.dacia, garage) < 0.05, 'The parked Dacia moved')
assert(longestWait < 60, 'A driver made no progress for three signal cycles')
assert.equal(redEntries, 0, 'Driver entered against a settled red light')
assert.equal(collisions.traffic, 0, 'Hard vehicle collision in undisturbed traffic')
assert.equal(collisions.props, 0, 'Undisturbed traffic struck street furniture or loose cargo')
assert.equal(collisions.pedestrians, 0, 'Undisturbed traffic struck a pedestrian')
assert.equal(collisions.obstacles, 0, 'Undisturbed traffic struck a fixed obstacle')
if (seconds >= 60) {
  assert(stops > 0 && movingFraction > 0.45, 'Expected both red-light stops and flowing traffic')
  assert(
    tramFrames.every((n) => n > seconds * 30),
    'Tram service stalled'
  )
}
