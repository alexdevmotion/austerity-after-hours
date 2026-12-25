import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Aro10, Dacia1100, Estafette, vehicles } from '../../src/fleet.ts'
import { clockText, lapGates, venues } from '../../src/night/venues.ts'
import { houseWalls } from '../../src/obstacles.ts'
import { beltway, heistSpot, orbitalLength, orbitalProgress, orbitalRadius, orbitalRoad } from '../../src/outer.ts'
import { Simulation } from '../../src/simulation.ts'
import { angle, clamp, distance } from '../../src/world.ts'

// node --experimental-transform-types scripts/city/night-drive.mjs solids.json [--trace] [--extended]
const [path, ...args] = process.argv.slice(2)
assert(path, 'Pass the exported city.solids JSON as described in docs/city.md')
const city = JSON.parse(readFileSync(path, 'utf8'))
assert(Array.isArray(city) && city.length)
const solids = [...city, ...houseWalls]
const dt = 1 / 60
const idle = new Set()
const transverse = (a) => orbitalRadius(a.x, a.z) - beltway
const delta = (a, b) => a - b - Math.round((a - b) / orbitalLength) * orbitalLength
const kmh = (mps) => Math.round(mps * 3.6)

// Read the two lanes ahead and in the mirrors. Hold each steering
// decision for six physics frames, including through the sweeping turns.
function driver(g, limit) {
  let lane = g.night.heist ? 5.65 : 2.1,
    changed = -5,
    passes = 0

  function follow(progress, speed) {
    const lanes = [2.1, 5.64].map((x) => ({ x, front: Infinity, rear: Infinity, follow: 0, back: 0 }))
    for (const a of g.traffic.roadVehicles) {
      if (a === g.car || !a.active || distance(g.car, a) > 100) continue
      const side = transverse(a)
      const gap = delta(orbitalProgress(a), progress)
      const closing = Math.max(0, Math.cos(a.yaw - g.car.yaw) * a.speed)
      const clearance = (g.car.d + a.d) * 0.5
      for (const l of lanes) {
        if (Math.abs(l.x - side) > (g.car.w + a.w) * 0.5 + 0.62) continue
        if (gap > 0 && gap - clearance < l.front) {
          l.front = gap - clearance
          l.follow = closing
        } else if (gap <= 0 && -gap - clearance < l.rear) {
          l.rear = -gap - clearance
          l.back = closing
        }
      }
    }
    const i = lane < 4 ? 0 : 1
    let now = lanes[i]
    const other = lanes[1 - i]
    const lookahead = 13 + Math.max(0, speed - now.follow) * 1.95
    if (
      g.time - changed > 1.3 &&
      now.front < lookahead &&
      other.front > now.front + 3 &&
      other.front > Math.max(7, (speed - other.follow) * 1.4) &&
      other.rear > 4 + Math.max(0, other.back - speed)
    ) {
      lane = other.x
      now = other
      passes++
      changed = g.time
    }
    // Twice the braking a driver can plan with on real tyres and still steer.
    return Math.sqrt(Math.max(0, now.follow ** 2 + 11 * (now.front - 7)))
  }

  return {
    get changes() {
      return passes
    },
    steer() {
      const a = g.car
      const speed = a.speed
      const s = orbitalProgress(a)
      const keys = new Set()
      let max = Math.min(limit, follow(s, speed))
      // Be down to the speed of the bend before it starts: half a g sideways
      // leaves room for a lane change.
      for (let d = 0; d < 90; d += 10) {
        const bend = Math.abs(angle(orbitalRoad(s + d + 10).yaw - orbitalRoad(s + d).yaw)) / 10
        max = Math.min(max, Math.sqrt(5 / Math.max(bend, 1e-4) + 11 * Math.max(0, d - 5)))
      }
      const p = orbitalRoad(s + clamp(speed * 0.76 + 3, 7, 33), lane)
      const yaw = Math.atan2(a.x - p.x, a.z - p.z)
      // Hold the wheel into the bend. Only a yaw beyond the road's own is damped.
      const sweep = (angle(orbitalRoad(s + 10).yaw - orbitalRoad(s).yaw) / 10) * speed
      const turn = angle(yaw - a.yaw + (a.body.getAngularVelocity() + sweep) * 0.139 + g.steer * 0.115)
      if (Math.abs(turn) > 0.035) keys.add(turn > 0 ? 'ArrowLeft' : 'ArrowRight')
      if (Math.abs(turn) > 0.55) max = Math.min(11, max)
      if (speed < max - 0.18) keys.add('ArrowUp')
      else if (speed > max + 0.6 && speed > 0.9) keys.add('ArrowDown')
      return keys
    },
  }
}

function run(job, style, limit, pause = 0) {
  const cue = [],
    feats = []
  const g = new Simulation(
    solids,
    (name) => cue.push(name),
    () => assert.fail('Garage wrote a story save')
  )
  g.onFeat = (id) => feats.push(id)
  g.driveFromGarage(style, 'Sunset', job)
  const venue = g.night
  const purse = g.pocket.lei
  const heist = job === 'heist'
  const name = heist ? 'Motorcade' : vehicles[style].name
  assert(g.testDrive && venue.quick === job && venue.active === job, name + ' / start')
  const controls = driver(g, limit)
  if (heist) {
    const van = venue.heist.van
    assert(
      !g.state.driving && g.availableCar === van && venue.prompt().startsWith('F|'),
      name + ' / missing F prompt'
    )
    g.vehicle()
    for (let f = 0; g.transfer && f < 6 * 60; f++) g.step(idle, dt)
    assert(g.state.driving && g.policeCar && g.car === van && van.kind === 'van', name + ' / first F')
    g.step(idle, dt)
    assert(g.state.stars === 4 && feats.includes('patrol'), name + ' / takeover')
    console.log(name, '/ seated', g.time.toFixed(2) + 's /', g.state.stars, 'stars')
  } else {
    assert.equal(lapGates.length, 32)
    assert(g.state.driving && g.car.style === style && !venue.circuit.launched && !venue.elapsed, name + ' / grid')
  }
  for (let f = 0; f < pause; f++) g.step(idle, dt)
  if (!heist) assert(!venue.circuit.launched && !venue.elapsed, name + ' / timer started before launch')
  const car = g.car
  let keys = idle,
    peak = 0,
    travelled = 0,
    frames = 0,
    gates = 0,
    maxOffset = 0
  let traffic = 0,
    peakDispatch = 0,
    search = false,
    previousStars = g.state.stars
  while (frames < (heist ? 90 : 500) * 60 && venue.active) {
    if (frames % 6 === 0) keys = controls.steer()
    const before = { x: car.x, z: car.z }
    g.step(keys, dt)
    frames++
    assert(g.state.driving && g.car === car && car.hp > 0, name + ' / lost vehicle')
    const step = distance(before, car)
    assert(step < 1.6, name + ' / impossible movement')
    travelled += step
    peak = Math.max(peak, car.speed)
    maxOffset = Math.max(maxOffset, Math.abs(transverse(car)))
    if (frames % 60 === 0)
      traffic = Math.max(traffic, g.traffic.cars.filter((c) => c.actor.active && c.actor.speed > 1).length)
    peakDispatch = Math.max(peakDispatch, g.traffic.dispatch.units.length)
    search ||= g.searching
    const passed = !heist && (venue.circuit?.gate ?? (venue.result?.won ? lapGates.length : 0)) > gates
    if (passed) {
      assert(distance(before, lapGates[gates]) < 11.5, name + ' / missed gate ' + (gates + 1))
      gates++
    }
    if (args.includes('--trace') && (passed || frames % 600 === 0 || previousStars !== g.state.stars)) {
      console.log(
        clockText(venue.elapsed),
        heist ? g.state.stars + ' stars' : gates + '/32',
        Math.round(orbitalProgress(car)) + 'm',
        kmh(car.speed) + ' km/h',
        [...keys].join('+') || 'coast'
      )
    }
    previousStars = g.state.stars
  }
  const result = venue.result
  assert(
    result?.won && result.name === venues[job].title && cue.includes('win') && venue.canRetry,
    name + ' / ' + (result?.detail ?? 'timeout')
  )
  const prize = heist ? 180 : 210
  assert(
    result.detail.endsWith(clockText(venue.elapsed) + '   ·   +' + prize + ' lei'),
    name + ' / result clock and prize'
  )
  assert.equal(g.pocket.lei, purse + prize, name + ' / paid prize')
  const clear = distance(car, heistSpot)
  if (heist) assert(clear >= 650 && peakDispatch >= 4 && search && g.policeCar, name + ' / pursuit')
  else {
    assert.equal(gates, 32, name + ' / gates')
    assert(feats.includes('circuit') && travelled > orbitalLength - 30, name + ' / lap')
    assert.equal(peakDispatch, 0, name + ' / wanted during clean lap')
  }
  console.log(
    name,
    '/',
    heist ? Math.round(clear) + ' m clear' : gates + ' gates',
    '/',
    clockText(venue.elapsed),
    '/',
    kmh(peak),
    'km/h peak /',
    kmh(travelled / (frames * dt)),
    'km/h mean /',
    controls.changes,
    controls.changes === 1 ? 'lane change /' : 'lane changes /',
    Math.round(car.hp) + '% integrity /',
    traffic,
    'moving cars'
  )
  assert(traffic >= 10 && maxOffset < 7.8, name + ' / traffic or road bounds')
  assert(car.hp > (heist ? 95 : 99.99) && !g.state.stars, name + ' / damage or pursuit')
}

console.log('City solids', city.length)
run('heist', venues.heist.style, 29)
run('circuit', venues.circuit.style, 34)
run('circuit', Dacia1100, 26)
run('circuit', Estafette, 22)
if (args.includes('--extended')) {
  run('heist', venues.heist.style, 27, 90)
  run('circuit', venues.circuit.style, 46)
  run('circuit', Aro10, 26)
  run('circuit', 9, 23)
}
