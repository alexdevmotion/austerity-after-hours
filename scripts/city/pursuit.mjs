import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { vehicles } from '../../src/fleet.ts'
import { houseWalls } from '../../src/obstacles.ts'
import { Simulation } from '../../src/simulation.ts'
import { angle, distance } from '../../src/world.ts'
import { backOut, sidestep } from './driver.mjs'

// node --experimental-transform-types scripts/city/pursuit.mjs solids.json [--trace]
const [path, ...args] = process.argv.slice(2)
assert(path, 'Pass the exported city.solids JSON as described in docs/city.md')
const solids = JSON.parse(readFileSync(path, 'utf8'))
assert(Array.isArray(solids) && solids.length > 0)

const idle = new Set(),
  drive = new Set(['ArrowUp']),
  brake = new Set(['Space'])
// Twice the braking a driver can plan with on real tyres, in m/s².
const stop = 10,
  heavyStop = 7

// Turn east, take the indicated opening, then turn north before the
// reserves catch up. Read the same signal as the HUD at steering time.
function course(style, late = false) {
  const heavy = vehicles[style].heavy
  const lead = late ? 12 : heavy ? 18 : 15,
    cornerSpeed = late ? 22 : heavy ? 7 : 7.5
  const entry = 202.2 + lead,
    ring = lead - 302.2
  // The trap closes the first crossing beyond its warning distance. Leave by
  // the street after it.
  let leg = 0,
    north = 2.2,
    free
  return (g) => {
    const { car, speed } = g
    const gate = g.traffic.dispatch.intercept
    if (gate && leg < 2) north = Math.max(north, gate.x + 102.2)
    const exit = north - lead
    // The relief tents collapse on impact. Brake in the forecourt instead
    // of relying on the first tent to hold a driver at full throttle.
    if (late && car.x > -284) return brake
    if (!leg && car.z < entry) leg = 1
    if (leg === 1 && car.x > exit) leg = 2
    if (leg === 2 && car.z < ring) leg = 3
    // The warning clears when the rear bumper is through. Return to the
    // eastbound lane then, even if the opening was on the oncoming side.
    const lane =
      gate && car.x > gate.x - Math.max(heavy ? 85 : 52, speed * 3.4) ? gate.z + gate.side * 4.85 : 202.2
    const off = leg === 1 ? car.z - lane : leg === 2 ? car.x - north : -302.2 - car.z
    const dodge = leg && Math.abs(off) < 6 ? sidestep(g, off).shift : 0
    const look = Math.max(7, heavy ? speed : speed * 0.76 + 3)
    const target =
      leg === 0
        ? Math.atan2(car.x + 298, look)
        : leg === 1
          ? Math.atan2(-look, car.z - lane - dodge)
          : leg === 2
            ? Math.atan2(car.x - north - dodge, look)
            : Math.atan2(look, car.z + 302.2 + dodge)
    // Allow for the swing and the wheel already under way.
    const delta = angle(
      target - car.yaw + car.body.getAngularVelocity() * 0.145 + g.steer * (heavy ? 0.135 : 0.115)
    )
    const keys = new Set()
    if (Math.abs(delta) > 0.058) keys.add(delta > 0 ? 'ArrowLeft' : 'ArrowRight')
    let limit = cornerSpeed
    const decel = heavy ? heavyStop : stop
    if (!leg) limit = Math.sqrt(cornerSpeed ** 2 + decel * Math.max(0, car.z - entry - 3))
    else if (leg === 1 && (car.x > -282 || car.yaw < -1.3))
      limit = Math.min(35, Math.sqrt(cornerSpeed ** 2 + decel * Math.max(0, exit - car.x - 3)))
    else if (leg === 2 && (Math.abs(car.z - 200) > 18 || Math.abs(Math.sin(car.yaw)) < 0.24))
      // Keep the 35 m/s boulevard pace through the last crossings, then take
      // the ring street west. Straight on, the road ends.
      limit = Math.min(35, Math.sqrt(cornerSpeed ** 2 + decel * Math.max(0, car.z - ring - 3)))
    else if (leg === 3 && Math.abs(Math.cos(car.yaw)) < 0.24) {
      if (car.x <= -380) return brake
      limit = Math.min(35, Math.sqrt(decel * (car.x + 380)))
    }
    if (speed < limit - 0.2) keys.add('ArrowUp')
    else if (speed > limit + 0.6) keys.add('ArrowDown')
    free ??= backOut(g)
    return g.pursuitTime > 3 ? free(keys) : keys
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
  const dispatch = g.traffic.dispatch
  let keys,
    gate = null,
    slips = 0,
    peakSpeed = 0,
    searching = false,
    forecourt = false,
    pressure = 0,
    stars = 5,
    peak = 0
  // The game sets no limit. A lorry tops out at 85 km/h and shakes them later.
  for (let tick = 0; tick < (vehicles[style].heavy ? 150 : 90) * 60 && !g.chaseResult; tick++) {
    // Make steering decisions at 10 Hz while physics runs at 60 Hz.
    if (tick % 6 === 0) keys = route(g, tick)
    g.step(keys, 1 / 60)
    if (!gate && dispatch.intercept) {
      gate = dispatch.intercept
      assert(distance(g.car, gate) > 160, label + ' late warning')
      assert(
        dispatch.reserves.cars.every((a) => distance(a, g.car) > 155),
        label + ' visible spawn'
      )
      if (args.includes('--trace')) console.log(label, 'gap', gate.side < 0 ? 'left' : 'right', gate.x, gate.z)
    }
    if (dispatch.slipped) {
      slips++
      assert(gate && g.time - gate.started > 3 && !dispatch.intercept, label + ' missed warning')
      assert.equal(g.state.stars, stars - 1, label + ' missed clean-pass bonus')
    }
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
    // Between the relief tents, clear of the pavement.
    forecourt ||= Math.abs(g.car.x + 274) < 6 && g.car.z < 188 && g.car.speed < 1
    pressure = Math.max(pressure, g.pressure)
    peak = Math.max(peak, g.pursuers.filter((a) => a.motor).length)
    for (const a of g.traffic.patrols) {
      if (!a.active) last.delete(a)
      else {
        if (last.has(a)) assert(distance(a, last.get(a)) < 2, label + ' patrol teleported')
        last.set(a, { x: a.x, z: a.z })
        if (a.motor) peakSpeed = Math.max(peakSpeed, a.speed)
      }
    }
  }
  const result = g.chaseResult
  assert(result, label + ' timed out at ' + stars + ' stars')
  console.log(
    label,
    result.escaped ? 'escaped' : 'caught',
    result.seconds.toFixed(2) + 's',
    Math.round(g.car.hp) + '% integrity',
    peak + ' motors',
    Math.round(peakSpeed * 3.6) + ' km/h patrol peak',
    slips + (slips === 1 ? ' clean pass' : ' clean passes')
  )
  assert.equal(result.escaped, escape, label)
  assert(stars === 0 && peak >= 5 && cues.includes(escape ? 'escaped' : 'fail'), label)
  if (escape) {
    assert(searching && g.car.x > -150 && g.car.hp > 0, label)
    assert(peak === 7 && peakSpeed > 24 && slips === 1, label + ' missing intercept')
  } else assert(pressure > 0.9 && !slips, label)
  if (name === 'late right') assert(forecourt, label + ' missed the off-road arrest')
}

for (const style of [7, 15, 9, 21]) {
  chase(style, 'through the gap', course(style), true)
  chase(style, 'handbrake', (_, tick) => (tick < 96 ? drive : brake), false)
}
// Overshoot the bend. The patrol must leave the road to reach a stranded Tico.
chase(7, 'late right', course(7, true), false, 0)
