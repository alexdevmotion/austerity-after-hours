import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { houseWalls } from '../../src/obstacles.ts'
import { Simulation } from '../../src/simulation.ts'
import { distance } from '../../src/world.ts'
import { backOut } from './driver.mjs'

// Use the ordinary campaign and two garage launches. All movement, including
// the pursuing vehicles' approach and braking, is left to the simulation.
assert(process.argv[2], 'Pass the exported city.solids JSON as described in docs/city.md')
const solids = JSON.parse(readFileSync(process.argv[2], 'utf8'))
assert(solids.length > 0)

// Depending on when T is pressed, the last path past the concrete barrier
// can be occupied by a passer-by. Wait for them to yield before opening.
for (const delay of [0, 240, 470, 555, 910]) {
  const g = new Simulation(
    [...solids, ...houseWalls],
    () => {},
    () => {}
  )
  g.load(null)
  const idle = new Set()
  for (let i = 0; i < delay; i++) g.step(idle, 1 / 60)
  g.callCar()
  for (let i = 0; i < 8; i++) g.step(idle, 1 / 60)
  assert.ok(g.availableCar === g.dacia, 'Missed recalled car at ' + delay)
  g.vehicle()
  assert.ok(g.transfer?.target === g.dacia, 'No route at ' + delay)
  for (let i = 0; i < 310 && g.transfer; i++) g.step(idle, 1 / 60)
  assert.ok(g.state.driving && g.car === g.dacia && !g.state.stars, 'Entry failed at ' + delay)
}
console.log('AFI · recalled Dacia behind the checkpoint · five arrival times passed')

// Walking back from the Dacia brings up the cruiser while the Ministry
// vans are still approaching. Keep S held as the player reacts to the HUD.
for (const delay of [0, 6, 12, 18, 24, 30, 36]) {
  const g = new Simulation(
    [...solids, ...houseWalls],
    () => {},
    () => assert.fail('Overwrote story')
  )
  const idle = new Set(),
    back = new Set(['KeyS'])
  const step = (frames, keys = idle) => {
    for (let i = 0; i < frames; i++) g.step(keys, 1 / 60)
  }
  g.driveFromGarage(0, 'Pursuit')
  step(60)
  g.vehicle()
  step(70)
  let approach = 0
  while (g.prompt() !== 'F|Take Miliția cruiser' && approach++ < 120) step(1, back)
  const car = g.availableCar
  assert.ok(car && g.traffic.patrolType(car) === 'cruiser')
  step(delay, back)
  assert.equal(g.prompt(), 'F|Take Miliția cruiser')
  assert.ok(car === g.availableCar)
  g.vehicle()
  for (let i = 0; i < 240 && g.transfer; i++) step(1, back)
  assert.ok(g.state.driving && g.car === car && g.state.stars === 5, delay + ' frames / ' + g.toast)
}
console.log('Pursuit · one F on foot · seven cruiser reaction times from 0 to 600 ms passed')

for (const mode of ['AFI', 'Motorcade', 'Pursuit / cruiser', 'Pursuit / van']) {
  const saves = [],
    feats = []
  const g = new Simulation(
    [...solids, ...houseWalls],
    () => {},
    (s) => saves.push(JSON.stringify(s))
  )
  g.onFeat = (feat) => feats.push(feat)
  function step(ticks = 1, ...codes) {
    const keys = new Set(codes)
    for (let i = 0; i < ticks; i++) g.step(keys, 1 / 60)
  }
  const traffic = g.traffic
  const van = mode === 'Motorcade' || mode.endsWith('van')
  const pursuit = mode.startsWith('Pursuit')
  const type = van ? 'van' : 'cruiser'
  if (mode === 'AFI') {
    g.load(null)
    assert.ok(g.availableCar === traffic.watch)
  } else if (mode === 'Motorcade') {
    g.driveFromGarage(0, 'Sunset', 'heist')
    assert.ok(g.availableCar === traffic.stagedVan)
  } else {
    g.driveFromGarage(0, 'Pursuit')
    step(60)
    g.vehicle()
    step(70)
    assert.ok(g.hero.active && !g.state.driving)
    for (let i = 0; i < 300; i++) {
      if (g.availableCar && traffic.patrolType(g.availableCar) === type) break
      if (van) {
        // Stroll over to the east kerb. The cruisers stop where Ilie was, and
        // the vans roll up beside him.
        g.viewYaw = -2.27
        step(1, 'KeyW')
      } else step(1, 'KeyS', 'ShiftLeft')
    }
    assert.ok(g.availableCar?.speed > 1, mode + ' did not acquire a moving patrol')
    assert.equal(g.state.stars, 5)
  }
  const target = g.availableCar
  assert.ok(target && !target.reserved && traffic.patrolType(target) === type, mode)
  assert.match(g.prompt(), /^F\|Take (Miliția cruiser|(?:the )?Ministry van)$/)
  const initialSpeed = target.speed
  g.vehicle()
  const pull = traffic.takeover
  assert.ok(pull && pull.car === target && pull.person.kind === 'inspector' && !pull.person.active)
  if (pursuit) assert.ok(g.transfer.braking)
  if (mode === 'Motorcade') assert.ok(g.transfer.side === 1 && !g.transfer.detour)
  let time = 0
  while (time < 300 && g.transfer) {
    step()
    time++
    if (g.transfer?.opening) assert.ok(target.speed < 0.5)
  }
  assert.ok(g.state.driving && g.car === target && target.reserved, mode + ' / ' + g.toast)
  assert.ok(!g.transfer && !traffic.takeover && !g.hero.active && pull.person.active)
  assert.equal(g.state.patrol, type)
  assert.equal(g.state.stars, pursuit ? 5 : 3)
  assert.ok(g.grace > 2.5 && !g.pressure)
  assert.deepEqual(
    feats.filter((f) => f === 'takeover' || f === 'patrol'),
    ['patrol']
  )
  const start = { x: g.car.x, z: g.car.z }
  // The others box a stopped van in. Back off the bumper ahead and try again.
  const free = backOut(g)
  for (let i = 0; i < 25 || (i < 100 && (g.speed < 5 || distance(start, g.car) < 3)); i++)
    step(6, ...free(new Set(['KeyW', 'ArrowUp'])))
  assert.ok(g.speed > 5 && distance(start, g.car) > 3 && g.pursuers.length, mode)
  assert.ok(!traffic.dispatch.units.includes(g.car))
  assert.ok(g.state.stars >= (pursuit ? 5 : 3))
  g.save(g.state)
  if (mode === 'AFI') {
    assert.ok(saves.length && g.state.stage === 'brief')
    const continued = new Simulation(
      [...solids, ...houseWalls],
      () => {},
      () => {}
    )
    continued.load(saves.at(-1))
    assert.ok(continued.state.driving && continued.car.reserved && continued.policeCar)
    assert.equal(continued.carName, g.carName)
    assert.ok(distance(continued.car, g.car) < 0.1)
  } else assert.equal(saves.length, 0)
  console.log(
    mode,
    '/',
    Math.round(initialSpeed * 3.6),
    'km/h on approach /',
    (time / 60).toFixed(2),
    's to control /',
    Math.round(g.speed * 3.6),
    'km/h getaway /',
    g.state.stars,
    'stars /',
    g.pursuers.length,
    'pursuers'
  )
}
