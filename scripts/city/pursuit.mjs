import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { vehicles } from '../../src/fleet.ts'
import { houseWalls } from '../../src/obstacles.ts'
import { Simulation } from '../../src/simulation.ts'
import { angle, distance } from '../../src/world.ts'

// node --experimental-transform-types scripts/city/pursuit.mjs solids.json [--trace]
const [path, ...args] = process.argv.slice(2)
assert(path, 'Pass the exported city.solids JSON as described in docs/city.md')
const solids = JSON.parse(readFileSync(path, 'utf8'))
assert(Array.isArray(solids) && solids.length > 0)

const idle = new Set(),
  drive = new Set(['ArrowUp']),
  brake = new Set(['Space'])

// Follow the northbound lane, brake into the first junction and turn east.
// The approach is specified in metres before the lane and metres per second.
function firstRight(lead, cornerSpeed) {
  const lane = 202.2,
    entry = lane + lead
  let turning = false
  return (g) => {
    const { car, speed } = g
    turning ||= car.z < entry
    const look = Math.max(7, speed * 0.66)
    const target = turning ? Math.atan2(-look, car.z - lane) : Math.atan2(car.x + 298, look)
    // Ease off the wheel before the nose lines up with the lane.
    const delta = angle(target - car.yaw + car.body.getAngularVelocity() * 0.145 + g.steer * 0.135)
    const keys = new Set()
    if (Math.abs(delta) > 0.058) keys.add(delta > 0 ? 'ArrowLeft' : 'ArrowRight')
    const limit = !turning
      ? Math.sqrt(cornerSpeed ** 2 + 31 * (car.z - entry))
      : car.x > -282 || car.yaw < -1.3
        ? 35
        : cornerSpeed
    if (speed < limit - 0.2) keys.add('ArrowUp')
    else if (speed > limit + 1.6) keys.add('ArrowDown')
    else if (speed > limit + 0.55) keys.add('Space')
    return keys
  }
}

function chase(style, name, route, escape, wait = 90) {
  const label = vehicles[style].name + ' / ' + name
  const cues = []
  const g = new Simulation(
    [...solids, ...houseWalls],
    (cue) => cues.push(cue),
    () => assert.fail('Garage wrote a story save')
  )
  g.driveFromGarage(style, 'Pursuit')
  for (let i = 0; i < wait; i++) g.step(idle, 1 / 60)
  assert(g.onGrid && !g.pursuitTime && g.state.stars === 5 && g.car.hp === 100, label)
  const motors = g.traffic.patrols.filter((a) => a.motor && a.active)
  assert(motors.length === 5 && motors.every((a) => a.z > g.car.z), label + ' blocked start')
  assert(
    motors.every((a) => g.traffic.dispatch.units.includes(a)),
    label + ' inactive beacon'
  )
  const last = new Map()
  let keys,
    searching = false,
    forecourt = false,
    pressure = 0,
    stars = 5,
    peak = 0
  for (let tick = 0; tick < 35 * 60 && !g.chaseResult; tick++) {
    // Make steering decisions at 10 Hz while physics runs at 60 Hz.
    if (tick % 6 === 0) keys = route(g, tick)
    g.step(keys, 1 / 60)
    if (args.includes('--trace') && (tick % 120 === 0 || stars !== g.state.stars))
      console.log(
        label,
        g.pursuitTime.toFixed(2),
        [...keys].join('+'),
        Math.round(g.car.x),
        Math.round(g.car.z),
        g.state.stars,
        g.chaseResult ? 'finished' : g.searching ? 'search' : 'contact'
      )
    stars = g.state.stars
    searching ||= g.searching
    forecourt ||= Math.abs(g.car.x + 270.5) < 2 && g.car.z < 188 && g.car.speed < 1
    pressure = Math.max(pressure, g.pressure)
    peak = Math.max(peak, g.pursuers.filter((a) => a.motor).length)
    for (const a of g.traffic.patrols) {
      if (!a.active) last.delete(a)
      else {
        if (last.has(a)) assert(distance(a, last.get(a)) < 5, label + ' patrol teleported')
        last.set(a, { x: a.x, z: a.z })
      }
    }
  }
  const result = g.chaseResult
  assert(result, label + ' timed out at ' + stars + ' stars')
  console.log(
    label,
    result.escaped ? 'escaped' : 'caught',
    result.seconds.toFixed(2) + 's',
    Math.round(g.car.hp) + '% integrity'
  )
  assert.equal(result.escaped, escape, label)
  assert(stars === 0 && peak === 5 && cues.includes(escape ? 'escaped' : 'fail'), label)
  assert(escape ? searching && g.car.x > -150 : pressure > 0.9, label)
  if (name === 'late right') assert(forecourt, label + ' missed the off-road arrest')
}

for (const style of [7, 15, 9]) {
  const turn = vehicles[style].heavy ? firstRight(18, 10) : firstRight(15, 15)
  chase(style, 'first right', turn, true)
  chase(style, 'handbrake', (_, tick) => (tick < 96 ? drive : brake), false)
}
// Overshoot the bend. The patrol must leave the road to reach a stranded Tico.
chase(7, 'late right', firstRight(12, 21), false, 0)
