// Run from the game root. The input is window.game.city.solids from the dev build.
// node --experimental-transform-types scripts/city/scenery.mjs solids.json
import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { houseWalls } from '../../src/obstacles.ts'
import { Physics } from '../../src/physics.ts'
import { vehicles } from '../../src/fleet.ts'
import { Powertrain } from '../../src/motor.ts'
import { perimeterLimit } from '../../src/fringe.ts'
import { bridgeOffset, beltway } from '../../src/outer.ts'
import { Simulation } from '../../src/simulation.ts'
import { waterDepth } from '../../src/water.ts'

const city = JSON.parse(readFileSync(process.argv[2], 'utf8'))
assert(Array.isArray(city) && city.some((b) => b.prop?.kind === 'tree'))
const solids = [...city, ...houseWalls]
const upright = new Set(['tree', 'pole', 'signal', 'bollard', 'sign'])
const kind = (b) => (b.lamp !== undefined ? 'lamp' : b.prop?.kind)
const id = (b) => (b.lamp !== undefined ? 'lamp:' + b.lamp : b.prop.id)
const targets = solids.filter((b) => !!kind(b))
const groups = Map.groupBy(targets, id)
const summary = {},
  foot = [],
  failed = []
const angles = Array.from({ length: 16 }, (_, i) => ((i % 4) * Math.PI) / 2 + (Math.floor(i / 4) * Math.PI) / 8)
const dense = Array.from({ length: 64 }, (_, i) => (i * Math.PI) / 32)
const stance = (b, r, yaw) => ({ x: b.x + Math.sin(yaw) * r, z: b.z + Math.cos(yaw) * r, yaw })
const dt = 1 / 60

// Preserve the neighbours, walls and surrounding street furniture in export order.
// Find a legal position to launch a car. Each attempt starts with all assemblies intact.
function drive(b) {
  if (b.lift || b.floor === 1) return false
  const local = solids.filter(
    (o) =>
      (kind(o) && id(o) === id(b)) ||
      (Math.abs(o.x - b.x) < 23 + Math.max(o.w, o.d) && Math.abs(o.z - b.z) < 23 + Math.max(o.w, o.d))
  )
  const p = new Physics(local)
  const car = p.actor('dacia', { x: b.x, z: b.z, yaw: 0 })
  const trials = [
    [[3.65, 2.7, 5.5, 8], angles],
    [[2.2, 2.35, 2.45, 2.5, 2.61, 2.67, 2.77, 3, 3.2, 3.38, 4, 5, 6, 6.8, 7.6, 8.5, 10, 12, 14, 18], dense],
  ]
  for (const [radii, headings] of trials)
    for (const r of radii)
      for (const yaw of headings) {
        const s = stance(b, r, yaw)
        p.scenery.reset()
        car.reset(s)
        if (!p.canSpawn(car, s)) continue
        car.body.setLinearVelocity({ x: -Math.sin(yaw) * 25, y: -Math.cos(yaw) * 25 })
        for (let i = 0; i < 64; i++) {
          p.step(dt)
          if (p.scenery.broken.has(id(b))) {
            released(p, b)
            return true
          }
          if (car.speed < 1.6) break
        }
      }
  return false
}

function released(space, b) {
  const bases = space.scenery.joints.get(id(b)).bases
  assert.equal(bases.length, groups.get(id(b)).length)
  assert(bases.every((a) => !a.active))
}

// The AFI alleys, upstairs furniture and lamps on the upper landing are
// reachable on foot. Use the actual swing and trace from a free position.
let game
function walk(b) {
  game ??= new Simulation(
    solids,
    () => {},
    () => {},
    false
  )
  game.load(null)
  const { space, hero } = game
  const floor = b.floor ?? 0
  if (floor === 1) {
    game.state.stage = 'free'
    game.state.upstairs = true
    hero.floor = floor
  }
  for (const r of [0.72, 0.88, 1.02, 1.28, 1.55, 1.67, 1.95, 2.24, 2.6, 3.2, 4.2, 5])
    for (const yaw of dense) {
      const s = stance(b, r, yaw)
      if (!space.fitsPerson(s, floor, hero)) continue
      const end = { x: s.x - 1.52 * Math.sin(yaw), z: s.z - 1.52 * Math.cos(yaw) }
      hero.place(s)
      hero.lift = space.support(hero, Infinity, true)
      const trace = (y) => space.trace({ ...s, y }, { ...end, y }, floor, (a) => a === hero, 0.16).actor
      const target = trace(hero.lift + 1.1) ?? trace(hero.lift + 0.48)
      if (target?.scenery?.id !== id(b)) continue
      game.viewYaw = yaw
      Object.assign(game.state.hero, s)
      for (let n = 1; n <= 8; n++) {
        game.action.attack(true)
        for (let i = 0; i < 32; i++) game.step(new Set(), dt)
        if (space.scenery.broken.has(id(b))) {
          released(space, b)
          foot.push({ id: id(b), x: b.x, z: b.z, swings: n })
          return true
        }
      }
    }
  return false
}

// A missing tag must not remove the whole category from the test set.
assert.ok(targets.filter((b) => upright.has(kind(b)) || kind(b) === 'lamp').length > 2500)
for (const name of [...upright, 'lamp']) assert.ok(targets.some((b) => kind(b) === name))
assert(!solids.some((b) => b.kind === 'tree' && !b.prop))
for (const boxes of groups.values()) {
  const name = kind(boxes[0])
  const row = (summary[name] ??= { bodies: 0, assemblies: 0, car: 0, foot: 0 })
  row.bodies += boxes.length
  row.assemblies++
  for (const b of boxes) {
    assert.equal(kind(b), name)
    if (upright.has(name) || name === 'lamp') assert(waterDepth(b.x, b.z) <= 0, 'Submerged ' + id(b))
  }
  // A canopy or handrail has several posts. Hit one reachable segment
  // in situ and check that all the posts come out of the collision world.
  if (boxes.some(drive)) row.car++
  else if (boxes.some(walk)) row.foot++
  else failed.push(boxes)
}
// Leave each boulevard from rest using the right lane. The central northern
// approach ends on the Palace staircase. Eight bridges carry traffic
// onto the beltway. The remaining exits still lead to the marshes.
const exits = { towed: 0, palace: 0, bridges: 0 }
const throttle = new Set(['ArrowUp'])
for (const [dx, dz] of [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
]) {
  for (let cross = -400; cross <= 400; cross += 100) {
    const x = dx ? dx * 383 : cross - 2.35 * dz
    const z = dz ? dz * 383 : cross + 2.35 * dx
    const pose = { x, z, yaw: Math.atan2(-dx, -dz) }
    const palace = dz === -1 && cross === 0
    const bridge = Math.abs(cross) === bridgeOffset
    const p = new Physics(
      solids.filter((b) => {
        const r = Math.max(b.w, b.d)
        return dx * b.x + dz * b.z > 361 - r && Math.abs((b.x - x) * dz - (b.z - z) * dx) < 52 + r
      })
    )
    for (let style = 0; style < vehicles.length; style++) {
      const label = vehicles[style].name + ' from ' + x + ', ' + z
      p.scenery.reset()
      p.water.reset()
      const car = p.actor('dacia', pose, 0, style),
        motor = new Powertrain()
      assert(p.canSpawn(car, pose), label)
      let entered = false,
        finished = false
      for (let tick = 0; tick < (bridge ? 1400 : 800); tick++) {
        motor.step(car, throttle, dt, false)
        const hits = p.step(dt)
        assert.ok(dx * car.x + dz * car.z < perimeterLimit, label)
        if (palace && hits.some((h) => h.a.material === 'stair' || h.b.material === 'stair')) {
          exits.palace++
          finished = true
          break
        }
        if (car.immersion > 0) entered = true
        if (bridge && dx * car.x + dz * car.z >= beltway) {
          assert(!entered, label)
          exits.bridges++
          finished = true
          break
        }
        if (p.water.events.some((e) => e.actor === car && e.type === 'rescue')) {
          assert(!palace && !bridge && entered && dx * car.x + dz * car.z > 411, label)
          assert(waterDepth(car.x, car.z) < 0 && p.canSpawn(car, car), label)
          exits.towed++
          finished = true
          break
        }
      }
      assert(finished, label)
      car.active = false
    }
  }
}
assert.deepEqual(exits, { palace: vehicles.length, bridges: vehicles.length * 8, towed: vehicles.length * 27 })
console.log(
  JSON.stringify({ bodies: targets.length, assemblies: groups.size, summary, exits, foot, failed }, null, 2)
)
assert.deepEqual(failed, [])
