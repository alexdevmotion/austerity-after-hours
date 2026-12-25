import { strict as assert } from 'node:assert'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { vehicles } from '../../src/fleet.ts'
import { houseWalls } from '../../src/obstacles.ts'
import { tips } from '../../src/plan/activity.ts'
import { Archive } from '../../src/plan/archive.ts'
import { copies, offices, rally, routes, stops } from '../../src/plan/districts.ts'
import { rallySplits } from '../../src/plan/pace.ts'
import { Simulation } from '../../src/simulation.ts'
import { angle, clamp, distance, forward, pos } from '../../src/world.ts'
import { overtake, sidestep } from './driver.mjs'

// node --experimental-transform-types scripts/city/plan.mjs solids.json [--trace] [--record=directory]
const [path, ...args] = process.argv.slice(2)
assert(path, 'Supply the city.solids JSON exported as described in docs/city.md')
const solids = JSON.parse(readFileSync(path, 'utf8'))
assert(Array.isArray(solids) && solids.length)
const record = args.find((s) => s.startsWith('--record='))?.slice(9)
if (record) mkdirSync(record, { recursive: true })

// Each leg gives the travel heading, next turn or bay, speed cap in m/s
// and, for the taxi, the stop that needs a horn and a passenger transfer.
const north = 0,
  east = -Math.PI / 2,
  south = Math.PI,
  west = Math.PI / 2
const [a, b, c, d] = stops.map((s) => s.at)
const taxi = [
  [east, a, 18, 0],
  [east, pos(b.x, a.z), 18],
  [south, b, 18, 1],
  [south, pos(b.x, c.z), 18],
  [east, c, 18, 2],
  [east, pos(d.x, c.z), 18],
  [south, d, 18, 3],
]
const video = [
  [north, pos(0, copies[1].z), 35],
  [west, pos(-303.5, copies[1].z), 35],
  [south, pos(-300, 300), 22],
]
const circuit = (speed, finish) => [
  [east, rally[1], speed],
  [north, rally[3], speed],
  [west, pos(-400, rally[3].z), finish],
]

// Twice the braking a driver can plan with on real tyres, in m/s².
const stop = 11

// `lead` is where the wheel goes over, in metres before the junction. It sets
// the radius of the bend, and with it the speed the tyres will hold.
function driver(g, legs, lead) {
  const corner = Math.sqrt(6 * (lead - 2))
  let index = 0
  return () => {
    const { car, speed, plan } = g
    const id = plan.ride.id
    const keys = new Set()
    assert(legs[index], 'Drove beyond final checkpoint')
    const [yaw, at, cap, bay] = legs[index]
    const axis = forward(yaw, 1)
    const gap = (at.x - car.x) * axis.x + (at.z - car.z) * axis.z
    // At a stop, wait for both people to clear the door before pulling into
    // the next leg.
    if (bay === undefined ? gap <= lead : bay < plan.ride.index) {
      index++
      return keys
    }
    if (bay !== undefined && (plan.cab.busy || gap < 1.15)) {
      keys.add('Space')
      if (!plan.cab.busy && car.speed < 0.6 && g.prompt().startsWith('H|')) keys.add('KeyH')
      return keys
    }
    const turn = Math.abs(angle(car.yaw - yaw)) > 0.32
    // Work back from the target speed using v² = u² + 2as, and be down to it
    // a little before the wheel goes over.
    const approach =
      bay === undefined
        ? Math.sqrt(corner ** 2 + stop * Math.max(0, gap - lead - 3))
        : Math.sqrt((gap - 0.6) * stop)
    let limit = turn ? corner : Math.min(cap, approach)
    let offset = (at.z - car.z) * axis.x - (at.x - car.x) * axis.z
    // Pass traffic before pulling in at the first bay. Stay right until the M3
    // clears the tram crossing, then take the centre of the boulevard.
    if (id === 'taxi' && !index && gap > 42) offset += -300 - a.z
    if (id === 'video' && !index && car.z >= 70) offset += offices.video.goal.x
    if (id !== 'taxi' && !turn) {
      const way = (id === 'rally' ? overtake : sidestep)(g, -offset)
      offset += way.shift
      limit = Math.min(limit, way.limit)
    }
    // How far ahead to aim, and how much to allow for the swing and the wheel
    // already under way. The rally changes lanes smoothly, a second ahead. The
    // others correct before the 100 ms key hold takes them out of their lane.
    const fast = clamp((speed - 16) / 12, 0, 1)
    const [look, swing, wheel] =
      id === 'rally'
        ? [speed * 0.76 + 3, 0.145, 0.115]
        : [speed * 0.66, 0.145 - 0.065 * fast, 0.135 - 0.085 * fast]
    const target = yaw - Math.atan2(offset, Math.max(6, look))
    const delta = angle(target - car.yaw + car.body.getAngularVelocity() * swing + g.steer * wheel)
    if (Math.abs(delta) > 0.025) keys.add(delta > 0 ? 'ArrowLeft' : 'ArrowRight')
    if (speed < limit - 0.2) keys.add('ArrowUp')
    else if (speed > limit + 0.6) keys.add('ArrowDown')
    return keys
  }
}

function run(id, style, legs, lead) {
  let stored
  const archive = new Archive(null, (json) => {
    stored = json
  })
  const g = new Simulation(
    [...solids, ...houseWalls],
    () => {},
    () => assert.fail('Garage wrote a story save'),
    true,
    archive
  )
  const start = { ...offices[id].goal, yaw: legs[0][0] }
  g.driveFromGarage(style)
  assert(g.space.canSpawn(g.car, start))
  g.car.place(start)
  const { plan } = g,
    data = { id, style, start, inputs: [], marks: [] }
  const keysFor = driver(g, legs, lead)
  const dt = 1 / 60,
    launch = 90
  let tick = 0,
    doorSeen,
    keys = new Set(),
    signature = '',
    ride,
    peakSpeed = 0,
    stars = 0,
    motors = 0,
    moving = false,
    searched = false
  const doors = [],
    horns = [],
    splits = []
  const mark = (what) => {
    const row = {
      tick,
      what,
      time: +g.time.toFixed(2),
      ride: +(ride?.time ?? 0).toFixed(2),
      x: +g.car.x.toFixed(2),
      z: +g.car.z.toFixed(2),
      yaw: +angle(g.car.yaw).toFixed(3),
      speed: +g.speed.toFixed(2),
      hp: +g.car.hp.toFixed(2),
      stars: g.state.stars,
    }
    data.marks.push(row)
    if (args.includes('--trace')) console.log(id, tick, what, ...Object.values(row).slice(2))
  }
  // Recording rows replace the held keys before the indicated zero-based
  // tick. Apply E/H once on keydown. A mark at tick n is after n steps.
  while (tick < 182 * 60) {
    if (tick === 60) keys = new Set(['KeyE'])
    else if (tick < launch) keys = new Set()
    else if (!(tick % 6)) keys = keysFor()
    const next = [...keys].join(',')
    if (next !== signature) {
      signature = next
      data.inputs.push([tick, ...keys])
      if (keys.has('KeyE')) {
        assert(g.prompt().startsWith('E|'), g.prompt())
        g.interact()
        ride = plan.ride
        assert.equal(ride?.id, id)
      }
      if (keys.has('KeyH')) {
        horns.push(ride.index)
        mark('horn')
        plan.horn()
      }
    }
    const prev = { x: g.car.x, z: g.car.z },
      hp = g.car.hp,
      heat = g.state.stars
    g.step(keys, dt)
    tick++
    assert(distance(g.car, prev) < 2, 'Unexpected relocation')
    assert(g.car.hp > 0, id + ' stalled at tick ' + tick)
    peakSpeed = Math.max(peakSpeed, g.speed)
    stars = Math.max(stars, g.state.stars)
    motors = Math.max(motors, g.pursuers.filter((a) => a.motor).length)
    moving ||= g.traffic.cars.some(({ actor }) => actor !== g.car && actor.active && actor.speed > 2)
    searched ||= g.searching
    if (g.state.stars !== heat) mark('heat')
    if (hp - g.car.hp > 0.5) mark('impact')
    if (tick === launch + 1) {
      assert(ride.started && (id !== 'rally' || plan.pace))
      mark('start')
    }
    const t = plan.cab.transfer
    if (t && t !== doorSeen && t.elapsed >= 0.46) {
      assert(t.opening > 0.99, 'Passenger door did not swing open')
      doorSeen = t
      const door = (t.entering ? 'enter ' : 'exit ') + plan.cab.current
      doors.push(door)
      mark(door)
    }
    if (ride && (id === 'rally' ? ride.run.splits.length : ride.index) > splits.length) {
      const target = routes[id][splits.length]
      assert(distance(g.car, target) <= 12)
      splits.push(+ride.time.toFixed(2))
      mark('checkpoint ' + splits.length)
    }
    if (ride && !plan.ride) break
  }

  const name = vehicles[style].name + ' / ' + id
  assert(plan.result?.id === id && plan.result.best, name + ' at tick ' + tick + ' / ' + g.toast)
  assert.equal(Math.round(ride.time / dt), tick - launch)
  assert(moving && !g.state.stars)
  const saved = new Archive(stored)
  assert(saved.done.has(id))
  assert.equal(saved.best[id], id === 'taxi' ? tips(ride) : Math.round(ride.time * 100) / 100)
  let detail
  if (id === 'taxi') {
    assert.deepEqual(horns, [0, 1, 2, 3])
    assert.deepEqual(doors, ['enter 0', 'exit 0', 'enter 1', 'exit 1', 'enter 2', 'exit 2'])
    assert.equal(plan.cab.seated, -1)
    detail = '4 stops, 3 fares'
  } else if (id === 'video') {
    assert(splits.length === 3 && ride.tape > 0 && stars === 5 && searched && motors >= 5)
    assert(ride.time > splits[2])
    detail = splits.join('/') + ' s copies, ' + ride.tape.toFixed(2) + '% tape, ' + motors + ' police vehicles'
  } else {
    // JSON normalizes a quantized yaw of -0 to 0.
    assert.deepEqual(saved.ghost, JSON.parse(JSON.stringify(ride.run)))
    assert.equal(saved.ghost.style, style)
    assert.deepEqual(saved.ghost.splits, splits)
    assert.equal(splits.length, rallySplits.length)
    assert(saved.best.rally < rallySplits.at(-1))
    detail = splits.join('/') + ' s gates, ' + (rallySplits.at(-1) - saved.best.rally).toFixed(2) + ' s ahead'
  }
  mark(plan.result.score)
  if (record) writeFileSync(join(record, id + '-' + style + '.json'), JSON.stringify(data))
  console.log(
    name,
    (id === 'taxi' ? plan.result.score + ' / ' : '') + ride.time.toFixed(2) + ' s job',
    g.time.toFixed(2) + ' s total',
    Math.round(peakSpeed * 3.6) + ' km/h',
    g.car.hp.toFixed(2) + '% integrity',
    stars + ' → 0 stars',
    detail
  )
}

run('taxi', 13, taxi, 12)
run('video', 20, video, 16)
run('rally', 8, circuit(31, 30), 14)
run('rally', 21, circuit(43, 39), 16)
