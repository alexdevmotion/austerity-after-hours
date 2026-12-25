import { steering } from './pass-driver.mjs'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { terraceParking } from '../../src/carpati/motoring.ts'
import { passLane } from '../../src/carpati/motoring/course.ts'
import { courses, gradeOf, rallyClock } from '../../src/carpati/rally.ts'
import { passAt, nearestPass, passLength, terraces, tunnel } from '../../src/carpati/terrain.ts'
import { Dacia1310, DaciaRally, vehicles } from '../../src/fleet.ts'
import { doorClear } from '../../src/motor.ts'
import { houseWalls } from '../../src/obstacles.ts'
import { Physics } from '../../src/physics.ts'
import { Simulation } from '../../src/simulation.ts'
import { OFFICERS, VANS } from '../../src/streets/traffic.ts'
import { busArrival, transitStops, boardingPlaces } from '../../src/transit-stops.ts'
import { distance, local } from '../../src/world.ts'

// node --experimental-transform-types scripts/city/mountain-traffic.mjs solids.json [--extended]
const [file, ...args] = process.argv.slice(2)
assert.ok(file, 'Pass exported city.solids from the complete mountain scene')
const city = JSON.parse(readFileSync(file, 'utf8'))
assert.ok(
  city.some((b) => distance(b, passAt((tunnel.start + tunnel.end) * 0.5)) < 16),
  'Export the tunnel and mountain parapets'
)
const solids = [...city, ...houseWalls]
const space = new Physics(solids)
const dt = 1 / 60,
  idle = new Set(),
  noop = () => {}
function step(g, frames, keys = idle) {
  for (let i = 0; i < frames; i++) g.step(keys, dt)
}
const stop = transitStops.find((s) => s.key === 'pass')
const boarding = boardingPlaces.find((s) => s.key === 'pass')

// The coach stops outside the shoulder. The inner shoulder must still
// take a parked lorry. The outer line carries the second member of a pair.
let checked = 0
for (const lane of [-7.27, -6.35, -5.61, -2.4, 2.4, 5.61, 6.35, 7.27]) {
  const walker = Math.abs(lane) > 6
  for (let m = 1; m < passLength; m += 0.75) {
    const b = passAt(m, lane)
    assert.ok(
      space.fits(b, walker ? 0.83 : 2.6, walker ? 0.83 : 10, b.yaw, walker, 0),
      'Obstruction at metre ' + m + ', lane ' + lane
    )
    checked++
  }
}
for (let i = 0; i <= 100; i++) {
  const b = busArrival(stop, i / 100)
  assert.ok(space.fits(b, 2.55, 11.38, b.yaw, false, 0), 'Obstructed coach approach at ' + i + '%')
}
const hero = space.actor('hero', boarding),
  lorry = space.actor('car', undefined, 0, 10)
assert.ok(space.fitsPerson(boarding, 0, hero))
let bays = 0
for (const id of Object.keys(terraces)) {
  for (const b of terraceParking(id)) {
    assert.ok(space.fits(b, 2.6, 8, b.yaw, false, 0, lorry), id + ' parking')
    for (const side of [-1, 1]) assert.ok(doorClear(space, hero, lorry, side, { pose: b }), id + ' truck door')
    bays++
  }
}
for (const { name, start } of courses) {
  const b = passAt(start, 3.18)
  assert.ok(space.fits(b, 2.9, 10, b.yaw, false, 0, lorry), name + ' start line')
}
console.log(
  city.length,
  'city +',
  houseWalls.length,
  'house fixtures,',
  checked,
  'road samples,',
  bays,
  'parking bays and 101 bus poses'
)

const g = new Simulation(solids, noop, noop)
for (const style of [0, Dacia1310, 9]) {
  g.driveFromGarage(style, 'Sunset', 'pass')
  g.load(JSON.stringify({ ...g.state, hero: boarding }), 'pass')
  step(g, 4)
  g.callCar()
  step(g, 2)
  assert.ok(g.availableCar === g.car, 'T should put a reachable door within F range')
  g.vehicle()
  step(g, 180)
  assert.ok(g.state.driving && g.car.style === style, vehicles[style].name + ' gate boarding')
  g.vehicle(new Set(['ArrowRight']))
  step(g, 110)
  assert.ok(!g.state.driving && !g.transfer && g.hero.active)
  assert.ok(g.space.fitsPerson(g.hero, 0, g.hero))
}
console.log('Gate coach landing → T → F → right-hand exit, Dacia 1300, TX and DAC')

// Load just outside one actual occupied vehicle at every turnout. The
// transfer must eject its previous driver and give the player the keys.
for (const id of Object.keys(terraces)) {
  g.driveFromGarage(Dacia1310, 'Sunset', 'pass')
  const b = terraceParking(id)[4]
  const at = { ...local(b, -2.7, 0), yaw: b.yaw - Math.PI / 2 }
  g.load(JSON.stringify({ ...g.state, hero: at }), 'pass')
  step(g, 4)
  const target = g.availableCar
  assert.ok(target && !target.reserved && distance(target, b) < 0.1, id + ' idle car')
  g.vehicle()
  const driver = g.traffic.takeover?.person
  step(g, 150)
  assert.ok(g.state.driving && g.car === target && driver?.active, id + ' driver handoff')
}
console.log('5/5 occupied turnout cars taken with F')

// Wait a realistic 400 ms after the HUD identifies the closing cruiser.
// Both directions matter: on one side a civilian already occupies the
// first deployment position, so both inspectors reach the shoulder first.
for (const s of [300, 560, 1300, 4350, 5570, 7045, 9000, 10150])
  for (const side of [1, -1]) {
    g.driveFromGarage(Dacia1310, 'Sunset', 'pass')
    g.load(JSON.stringify({ ...g.state, hero: passLane(s, side, 5.75), stars: 2 }), 'pass')
    const cruiser = g.traffic.patrols[OFFICERS + VANS]
    for (let i = 0; i < 360 && g.availableCar !== cruiser; i++) step(g, 1)
    assert.ok(g.availableCar === cruiser, 'Unreachable patrol at ' + s + ' / ' + side)
    assert.match(g.prompt(), /^F\|Take Miliția cruiser/)
    step(g, 24)
    g.vehicle()
    for (let i = 0; i < 240 && g.transfer; i++) step(g, 1)
    assert.ok(g.state.driving && g.car === cruiser, 'Failed cruiser takeover at ' + s + ' / ' + side)
  }
console.log('16/16 shoulder approaches to a two-star cruiser taken 400 ms after its F prompt')

function drive({ style, dir = 1, ceiling, start, length, stars = 0, race, easy = false }) {
  let run
  if (race !== undefined) {
    g.driveFromGarage(style, 'Sunset', 'pass')
    step(g, 5)
    assert.match(g.prompt(), /^E\|/)
    g.interact()
    assert.equal(g.life.panel, 'control')
    g.life.mountain.launch(race, style === DaciaRally)
    run = g.life.mountain.rally
    assert.ok(run && run.car === style, 'Start ' + vehicles[style].name)
    start = run.start
    length = run.end - start
    while (run.countdown > 0) g.step(idle, dt)
  } else {
    g.driveFromGarage(style)
    g.load(JSON.stringify({ ...g.state, car: passLane(start, dir), stars }))
  }
  assert.ok(g.state.driving && g.car.style === style)
  let keys = idle,
    laneError = 0,
    fastest = 0,
    gear = 0,
    passes = 0,
    patrol = 0,
    closest = Infinity
  const passed = new Set()
  /** When each driver last had to avoid the player's car. */
  const dodged = new Map()
  const clock = g.time
  for (let i = 0; i < 60 * (length / 7 + 40); i++) {
    const a = g.car,
      p = nearestPass(a.x, a.z)
    if (run ? run.finished : (p.s - start) * dir > length) break
    assert.ok(g.state.driving && a.hp > 10 && p.distance < 8.1, 'Left road at ' + p.s)
    if (i % 6 === 0) keys = steering(g, dir, ceiling, easy)
    g.step(keys, dt)
    laneError = Math.max(laneError, Math.abs(p.right * dir - 2.4))
    gear = Math.max(gear, g.motor.gear)
    fastest = Math.max(fastest, a.speed)
    for (const { actor: b } of g.traffic.cars) {
      if (!b.active || b === a) continue
      const d = distance(b, a)
      if (d < 6 && !passed.has(b)) {
        passes++
        passed.add(b)
      } else if (d > 20) passed.delete(b)
      if (!stars && d < 125) {
        const q = nearestPass(b.x, b.z)
        // Traffic brakes for a bear in the road, like anyone would.
        const bear = g.bears.awake.some((o) => distance(o.actor, b) < 20)
        // A driver who meets the player's car on the racing line gives way
        // towards the kerb and has five seconds to settle back in the lane.
        // The bodywork stays well inside its own half of the road throughout.
        if (g.traffic.aftermath.phase(b) === 'dodge') dodged.set(b, g.time)
        const dodging = g.time - (dodged.get(b) ?? -Infinity) < 5
        if (q.distance < 5.4)
          assert.ok(
            (b.speed > 2 || bear) && (dodging ? q.distance - b.w / 2 > 0.8 : Math.abs(q.distance - 2.4) < 0.5),
            'Civilian stalled or missed lane at ' + q.s
          )
        if (run && b.speed > 2) assert.ok(q.right < 0, 'Rally lane should remain open')
      }
    }
    for (const b of g.traffic.patrols) {
      if (!stars || !b.active || !b.motor) continue
      const t = nearestPass(b.x, b.z)
      closest = Math.min(closest, distance(b, a))
      patrol = Math.max(patrol, (t.s - start) * dir)
      assert.ok(t.distance < 7.5, 'Patrol left the road at ' + t.s)
    }
  }
  if (run) {
    assert.ok(
      run.finished && !run.penalty && run.tape.length === run.gates.length && g.life.panel === 'rallyResults'
    )
    if (!easy) assert.equal(gradeOf(run.total, race), 'Aur')
  } else assert.ok((nearestPass(g.car.x, g.car.z).s - start) * dir >= length)
  if (!stars) {
    assert.equal(g.car.hp, 100)
    assert.ok(laneError < 2.35)
    assert.ok(passes > 0)
  }
  if (stars >= 2) assert.ok(patrol > length - 60 && closest < 10)
  if (stars === 1) assert.equal(g.state.stars, 0)
  console.log(
    vehicles[style].name,
    run ? run.course.name : stars ? stars + '★ pursuit' : 'road ' + dir,
    run ? rallyClock(run.total) + ' ' + gradeOf(run.total, race) : (g.time - clock).toFixed(2) + 's',
    Math.round(3.6 * fastest) + 'km/h peak',
    gear + ' gears',
    passes + ' oncoming',
    g.car.hp.toFixed(2) + '% condition'
  )
}
for (let i = 0; i < courses.length; i++) drive({ style: DaciaRally, ceiling: 31.5, race: i })
drive({ style: 0, start: 5160, length: 740, ceiling: 17, stars: 2 })
drive({ style: 0, start: 5980, length: 740, ceiling: 22, stars: 4 })
drive({ style: 0, start: 4260, length: 740, ceiling: 24, stars: 1 })
if (args.includes('--extended')) {
  drive({ style: 16, ceiling: 38, race: 3 })
  drive({ style: 11, ceiling: 21.5, race: 3, easy: true })
  for (const dir of [1, -1])
    drive({ style: 0, dir, start: dir > 0 ? 80 : passLength - 80, length: passLength - 160, ceiling: 22 })
}
