import { test } from 'node:test'
import assert from 'node:assert/strict'
import { written } from '../src/checkpoint-writer.ts'
import { hazards } from '../src/carpati/planting.ts'
import { nearestPass } from '../src/carpati/terrain.ts'
import { hitLimit } from '../src/dynamics/contract.ts'
import {
  crumple,
  deepest,
  energyOf,
  exchange,
  outline,
  packHits,
  remember,
  restitution,
  sideOf,
  Stroke,
  unpackHits,
} from '../src/dynamics/crash.ts'
import { Physics } from '../src/physics.ts'
import { Simulation } from '../src/simulation.ts'
import { offCamera } from '../src/streets/visibility.ts'
import { angle, distance } from '../src/world.ts'

const dt = 1 / 60
const none = new Set()
const noop = () => {}
const kmh = (v) => v / 3.6
const ROMAN = 10,
  Lastun = 11

/** One car driving north at the origin, with nobody else about. */
function scene(blocks = [], { style = 0, speed = 0, x = 0 } = {}) {
  const saves = []
  const g = new Simulation(blocks, noop, (s) => saves.push(written(s)), false)
  g.load(null)
  Object.assign(g.state, { stage: 'free', driving: true })
  g.hero.active = false
  g.grace = 1e6
  if (style) {
    g.dacia.active = false
    g.car = g.space.actor('car', { x, z: 0, yaw: 0 }, 0, style)
    g.state.damage = g.car.damage
  } else g.car.place({ x, z: 0, yaw: 0 })
  g.car.body.setLinearVelocity({ x: 0, y: -kmh(speed) })
  const crashes = []
  const run = (frames) => {
    for (let i = 0; i < frames; i++) {
      g.step(none, dt)
      crashes.push(...g.events.filter((e) => e.type === 'crash'))
      g.events.length = 0
    }
  }
  return { g, car: g.car, run, crashes, saves }
}
const wall = (z = -9, more = {}) => ({ x: 0, z, w: 16, d: 0.8, kind: 'concrete', ...more })
const blows = (crashes) => crashes.filter((e) => e.closing > 0)

test('Every slice of a blow conserves momentum and only ever takes energy out', () => {
  const a = { x: 0, z: 0, vx: 2, vz: -17, spin: 0.3, mass: 900, inertia: 1450 },
    b = { x: 0.7, z: -4.1, vx: -1, vz: 3, spin: -0.2, mass: 7600, inertia: 34000 }
  const at = { x: 0.4, z: -2.1 }
  const total = () => ({
    x: a.mass * a.vx + b.mass * b.vx,
    z: a.mass * a.vz + b.mass * b.vz,
    turn:
      a.mass * (a.x * a.vz - a.z * a.vx) +
      a.inertia * a.spin +
      b.mass * (b.x * b.vz - b.z * b.vx) +
      b.inertia * b.spin,
  })
  const before = total(),
    start = energyOf(a) + energyOf(b)
  const s = new Stroke(20, 0.5, 0.4)
  let energy = start
  for (let i = 0; i < 20 && !s.done; i++) {
    s.step(a, b, at.x, at.z, 0, -1, i * 0.12, dt)
    const now = energyOf(a) + energyOf(b)
    assert.ok(now <= energy + 1e-6)
    energy = now
  }
  const after = total()
  assert.ok(s.done && start - energy > 40e3)
  for (const k of ['x', 'z', 'turn'])
    assert.ok(Math.abs(after[k] - before[k]) < 1e-6 * Math.abs(before[k]) + 1e-6, k)
  assert.ok(Math.abs(s.absorbed - (start - energy)) < 1)
})

test('Bumpers rebound at a walking pace and folded steel hardly at all', () => {
  assert.ok(restitution(1) > 0.25 && restitution(17) < 0.07)
  for (let v = 0; v < 40; v++) assert.ok(restitution(v + 1) < restitution(v))
  const nose = { side: 'front', strength: 0.9, from: 0, limit: 1.15 },
    door = { side: 'left', strength: 0.9, from: 0, limit: 0.4 }
  // The same force goes through both, so the thinner metal folds further.
  const { crush, energy } = crumple(40e3, 1.6, nose, door)
  assert.ok(Math.abs(energy[0] + energy[1] - 40e3) < 1)
  assert.ok(crush[0] > 0.05 && crush[1] > 0.05)
  // What was already crushed takes nothing more from a lighter blow.
  const again = crumple(5e3, 1.6, { ...nose, from: 0.5 })
  assert.ok(again.crush[0] >= 0.5 && again.crush[0] < 0.53)
})

test('Harder walls of speed fold more nose, up to a wreck, while 60 km/h still limps away', () => {
  const nudge = scene([wall(-5)], { speed: 10 })
  nudge.run(100)
  assert.ok(!nudge.crashes.length && nudge.car.hp === 100 && !nudge.car.damage.hits && nudge.car.speed < 0.1)
  let last = { crush: 0, hp: 101 }
  for (const speed of [24, 40, 60, 100]) {
    const { car, run, crashes } = scene([wall(-5)], { speed })
    run(100)
    const [event, ...more] = blows(crashes)
    assert.ok(event && !more.length, 'one blow at ' + speed)
    assert.equal(event.struck, 'wall')
    assert.ok(event.own && event.nz < -0.99 && Math.abs(event.closing - kmh(speed)) < 1.2)
    const crush = car.damage.hits?.[0].crush ?? 0
    assert.ok(crush >= last.crush && car.hp <= last.hp)
    assert.ok(crush <= deepest('front', car.w, car.d))
    if (speed === 24) assert.ok(car.hp > 90)
    if (speed === 60) assert.ok(car.hp > 35 && car.hp < 75 && crush > 0.3 && crush < 0.65)
    if (speed === 100) assert.ok(car.hp < 15)
    // The folded nose rests against the wall. It neither floats nor sinks in.
    const gap = car.z - car.d / 2 + crush - (-5 + 0.4)
    assert.ok(gap > -0.06 && gap < 0.9, 'gap ' + gap)
    last = { crush, hp: car.hp }
  }
})

test('Left and right mirror each other and the car swings round what it caught', () => {
  const run = (side) => {
    const s = scene([{ x: 0.62 * side, z: -9, w: 0.4, d: 0.4, kind: 'wood' }], { speed: 55 })
    let spin = 0
    for (let i = 0; i < 80; i++) {
      s.run(1)
      const now = -s.car.body.getAngularVelocity()
      if (Math.abs(now) > Math.abs(spin)) spin = now
    }
    return { spin, hit: s.car.damage.hits[0], hp: s.car.hp, struck: blows(s.crashes)[0].struck }
  }
  const right = run(1),
    left = run(-1)
  // A trunk on the right holds the right corner back: the nose turns right.
  assert.ok(right.spin < -0.5 && left.spin > 0.5)
  assert.ok(Math.abs(right.spin + left.spin) < 0.12 * Math.abs(right.spin))
  assert.ok(Math.abs(right.hit.x + left.hit.x) < 0.02 && right.hit.x > 0.2)
  assert.ok(Math.abs(right.hit.crush - left.hit.crush) < 0.02 && Math.abs(right.hp - left.hp) < 1.5)
  assert.equal(right.struck, 'tree')
})

test('A blow behind the middle swings the tail away, and the car slides to a stop on its tyres', () => {
  const { g, car, run, crashes } = scene([], { speed: 50 })
  const parked = g.space.actor('car', { x: 1.2, z: -12, yaw: Math.PI / 2 }, 0, 1)
  const from = { x: parked.x, z: parked.z, yaw: parked.yaw }
  run(12)
  assert.equal(parked.adrift, 0)
  while (!crashes.length) run(1)
  assert.ok(parked.adrift > 0)
  run(200)
  // Its tail points east. Pushed north, that end leads and the nose lags.
  assert.ok(Math.abs(angle(parked.yaw - from.yaw)) > 0.4)
  assert.ok(from.z - parked.z > 1 && from.z - parked.z < 9)
  assert.ok(parked.speed < 0.05 && Math.abs(parked.body.getAngularVelocity()) < 0.05)
  assert.ok(parked.damage.hits.length === 1 && parked.damage.hits[0].crush > 0)
  assert.ok(car.damage.front > 0 && !parked.damage.front)
})

test('A Lăstun loses to a ROMAN by the ratio of their masses', () => {
  const { g, car, run, crashes } = scene([], { style: Lastun, speed: 50 })
  const lorry = g.space.actor('car', { x: 0.2, z: -14, yaw: 0 }, 0, ROMAN)
  run(1)
  const p0 = car.body.getMass() * car.velocity.y + lorry.body.getMass() * lorry.velocity.y
  while (!crashes.length) run(1)
  run(6)
  const change = Math.abs(lorry.velocity.y)
  assert.ok(car.body.getMass() < 0.12 * lorry.body.getMass())
  assert.ok(Math.abs(p0) > 0 && change < 1.6 && Math.abs(car.velocity.y) < 4)
  assert.equal(blows(crashes)[0].struck, 'truck')
  assert.ok(car.hp < 85 && lorry.hp > 97)
  assert.ok(car.damage.hits[0].crush > 4 * (lorry.damage.hits?.[0].crush ?? 0))
})

test('Along a guard rail the car scrapes on, and head-on it stops', () => {
  const slope = (12 * Math.PI) / 180
  const rail = { x: 3.4, z: -20, w: 0.27, d: 60, kind: 'rail', height: 0.92 }
  const along = scene([rail], { speed: 70 })
  along.car.place({ x: 0, z: 4, yaw: -slope })
  along.car.body.setLinearVelocity({ x: Math.sin(slope) * kmh(70), y: -Math.cos(slope) * kmh(70) })
  along.run(75)
  assert.ok(along.car.speed > kmh(38), 'slides on at ' + along.car.speed)
  assert.ok(along.car.x + along.car.w / 2 < 3.5 && along.car.hp > 90)
  assert.ok(along.crashes.every((e) => e.struck === 'rail') && along.crashes.some((e) => e.sliding > 10))
  const scar = along.car.damage.hits.find((h) => sideOf(h, along.car.w, along.car.d) !== 'rear')
  assert.ok(scar && along.car.damage.hits.some((h) => h.scrape > 0.5) && scar.crush < 0.12)
  const square = scene([{ ...rail, x: 0, z: -9, w: 16, d: 0.27 }], { speed: 70 })
  square.run(75)
  assert.ok(square.car.speed < 1.5 && square.car.hp < 80)
  assert.ok(square.car.damage.hits[0].scrape < 0.2)
})

test('Three sections of one wall are one blow, and a car remembers no more than six', () => {
  const pieces = [-2, 0, 2].map((x) => wall(-9, { x, w: 2 }))
  const { car, run, crashes } = scene(pieces, { speed: 45 })
  run(90)
  assert.equal(blows(crashes).length, 1)
  assert.equal(car.damage.hits.length, 1)
  const wounds = { front: 0, rear: 0, left: 0, right: 0 }
  const hit = (x, z, dx, dz, crush, scrape = 0) => ({ x, y: 0.5, z, dx, dz, crush, radius: 0.5, scrape })
  remember(wounds, hit(0, -2.2, 0, 1, 0.2), 1.6, 4.4)
  remember(wounds, hit(0.1, -2.2, 0, 1, 0.3), 1.6, 4.4)
  assert.ok(wounds.hits.length === 1 && wounds.hits[0].crush === 0.3)
  for (let i = 0; i < 12; i++)
    remember(wounds, hit(i % 2 ? 0.8 : -0.8, -2 + i * 0.36, i % 2 ? -1 : 1, 0, 0.05 + i / 100), 1.6, 4.4)
  assert.ok(wounds.hits.length <= hitLimit && wounds.hits.some((h) => h.crush === 0.3))
  // A folded nose changes the outline, a scratch does not.
  assert.ok(outline(wounds.hits, 1.6, 4.4).front[2] > 0.2)
  assert.equal(outline([hit(0, -2.2, 0, 1, 0.02, 1)], 1.6, 4.4), null)
})

test('Dents survive a save in whole numbers, and four old totals still load', () => {
  const { g, car, run, saves } = scene([wall(-9, { x: 1.1, w: 2 })], { speed: 60 })
  run(90)
  g.save(g.state)
  const text = saves.at(-1)
  assert.ok(packHits(car.damage.hits).flat().every(Number.isInteger))
  assert.ok(JSON.stringify(JSON.parse(text).damage).length < 330)
  const again = new Simulation([], noop, noop, false)
  again.load(text)
  assert.ok(Math.abs(again.state.damage.front - car.damage.front) < 1e-9)
  car.damage.hits.forEach((h, i) => {
    const q = again.state.damage.hits[i]
    for (const k of ['x', 'y', 'z', 'crush', 'radius', 'scrape', 'dx', 'dz'])
      assert.ok(Math.abs(h[k] - q[k]) < 0.01, k)
  })
  assert.deepEqual(packHits(again.state.damage.hits), packHits(car.damage.hits))
  const old = JSON.parse(text)
  old.damage = { front: 0.4, rear: 0, left: 0.1, right: 0 }
  const legacy = new Simulation([], noop, noop, false)
  legacy.load(JSON.stringify(old))
  assert.deepEqual({ ...legacy.state.damage }, old.damage)
  for (const bad of [7, 'x', [null], [[1, 2]], [{ x: NaN }], [[0, 0, 9e9, 0, 1, 50, 0]]])
    assert.equal(unpackHits(bad), undefined)
  g.car.reset({ x: 0, z: 0, yaw: 0 })
  assert.equal(g.car.damage.hits, undefined)
})

test('A car towed away in the middle of a crash leaves the rest of the blow behind', () => {
  const { car, run, crashes, g } = scene([wall()], { speed: 60 })
  for (let i = 0; i < 90 && !crashes.length; i++) run(1)
  assert.equal(blows(crashes).length, 1)
  assert.ok(car.speed > 5, 'still folding')
  car.reset({ x: 60, z: 60, yaw: 0 })
  g.state.damage = car.damage
  run(12)
  assert.ok(car.speed < 0.2, `${car.speed} m/s`)
  assert.equal(car.damage.hits?.length ?? 0, 0)
})

test('A bin tumbles on where a concrete barrier only shifts, and slows the car far less', () => {
  const [bin, barrier] = ['bin', 'barrier'].map((kind) => {
    const { car, run, g } = scene([{ x: 0, z: -8, w: 0.6, d: 0.4, height: 1.1, kind, prop: { id: 'x', kind } }], {
      speed: 60,
    })
    for (let i = 0; i < 90 && !g.space.scenery.broken.size; i++) run(1)
    run(2)
    const { slide, duration, speed } = g.space.scenery.broken.get('x')
    // Neither leaves faster than the bumper that threw it.
    assert.ok((3 * slide) / duration <= speed * 1.001, kind)
    return { slide, speed: car.speed }
  })
  assert.ok(bin.slide > 2 * barrier.slide, `${bin.slide} m, ${barrier.slide} m`)
  assert.ok(bin.speed > barrier.speed + 2)
})

test('The same crash twice is the same crash', () => {
  const once = () => {
    const { g, car, run, crashes } = scene([wall(-16, { x: 1.4, w: 1 })], { speed: 72 })
    const other = g.space.actor('car', { x: 0.9, z: -8, yaw: 0.4 }, 0, 12)
    run(150)
    return JSON.stringify([
      car.x,
      car.z,
      car.yaw,
      car.hp,
      car.damage,
      other.x,
      other.z,
      other.yaw,
      other.damage,
      crashes,
    ])
  }
  assert.equal(once(), once())
})

test('Trunks and outcrops of the pass stand clear of the paving and give way to bears alone', () => {
  const list = hazards()
  assert.ok(list.filter((b) => b.kind === 'tree').length > 1500 && list.some((b) => b.kind === 'rock'))
  for (const b of list) {
    const c = Math.cos(b.yaw),
      s = Math.sin(b.yaw)
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const x = (u * b.w) / 2,
        z = (v * b.d) / 2
      assert.ok(nearestPass(b.x + x * c + z * s, b.z - x * s + z * c).distance > 10, 'on the road')
    }
  }
  const space = new Physics([{ x: 0, z: 0, w: 0.6, d: 0.6, height: 4.6, kind: 'tree' }])
  for (const [kind, stopped] of [
    ['bear', false],
    ['hero', true],
  ]) {
    const a = space.actor(kind, { x: 0, z: 2.5, yaw: 0 })
    for (let i = 0; i < 90; i++) {
      a.walk(0, 3, dt)
      space.step(dt)
    }
    assert.equal(a.z > 0, stopped, kind)
    a.active = false
  }
})

test('Thirty cars in a pile cost under a millisecond a step', () => {
  const space = new Physics([wall(-30, { w: 60 })])
  const cars = Array.from({ length: 30 }, (_, i) =>
    space.actor(
      'car',
      { x: (i % 6) * 3 - 7.5, z: Math.floor(i / 6) * 6 - 20, yaw: (i % 5) * 0.12 },
      0,
      1 + (i % 4)
    )
  )
  let best = Infinity
  // Processor time, because the machine may be busy with something else.
  for (let batch = 0; batch < 30; batch++) {
    for (const a of cars) a.body.setLinearVelocity({ x: ((a.x * 7) % 3) - 1, y: -14 })
    const from = process.cpuUsage()
    for (let i = 0; i < 25; i++) space.step(dt)
    best = Math.min(best, process.cpuUsage(from).user / 25e3)
  }
  assert.ok(best < 1, best.toFixed(3) + ' ms')
  assert.ok(cars.every((a) => [a.x, a.z, a.yaw].every(Number.isFinite)))
})
