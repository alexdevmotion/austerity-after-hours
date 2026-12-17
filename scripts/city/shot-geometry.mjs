import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera, Vector3 } from 'three'
import { houseWalls } from '../../src/obstacles.ts'
import { PedestrianCamera } from '../../src/render/on-foot.ts'
import { Simulation } from '../../src/simulation.ts'

assert.ok(process.argv[2], 'Pass the exported city.solids JSON as described in docs/city.md')
const city = JSON.parse(readFileSync(process.argv[2], 'utf8'))
assert.ok(city.length)
const noop = () => {}
const g = new Simulation([...city, ...houseWalls], noop, noop)
const cam = new PerspectiveCamera(70, 16 / 9, 0.035, 300)
const eyes = new PedestrianCamera()
const still = { move: 0, run: 0, cycle: 0 }
function step(n, ...codes) {
  const keys = new Set(codes)
  for (let i = 0; i < n; i++) g.step(keys, 1 / 60)
  if (g.firstPerson) eyes.update(cam, g, still)
}

// AFI, new story. Take the watch car and immediately get out. First
// person, hold J with fists for a second, then select Pulse and fire.
g.load(null)
assert.equal(g.prompt(), 'F|Take Miliția cruiser')
g.vehicle()
step(172)
assert.ok(g.state.driving && g.state.patrol === 'cruiser')
g.vehicle()
step(70)
assert.ok(!g.state.driving && !g.transfer)
g.firstPerson = true
step(0)
g.action.press()
step(60, 'KeyJ')
g.action.firing = false
g.action.equip(1)
step(38)
assert.equal(g.action.ammo, 12)
const car = g.car
assert.equal(car.hp, 100)
const muzzle = { x: g.hero.x, y: g.hero.lift + 1.43, z: g.hero.z }
const eye = g.action.camera
const aim = cam.getWorldDirection(new Vector3()).multiplyScalar(74).add(cam.position)
const ignore = (a) => a !== car
for (const [start, pad] of [
  [eye, 0.018],
  [muzzle, 0.045],
]) {
  assert.ok(g.space.trace(start, aim, 0, ignore, pad).actor === car, 'replay missed the front wing')
  assert.ok(!g.space.trace(start, aim, 0, ignore, pad, 'shot').actor, 'phantom cover over the bonnet')
}
g.action.press()
step(16, 'KeyJ')
g.action.firing = false
assert.equal(g.action.ammo, 10)
assert.equal(car.hp, 100)
assert.equal(g.state.integrity, 100)
console.log('AFI · first person · two Pulse shots over the bonnet · 100% cruiser integrity')
