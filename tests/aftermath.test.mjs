import { test } from 'node:test'
import assert from 'node:assert/strict'
import { passLane } from '../src/carpati/motoring/course.ts'
import { nearestPass } from '../src/carpati/terrain.ts'
import { Simulation } from '../src/simulation.ts'
import { offCamera } from '../src/streets/visibility.ts'
import { angle, distance, local } from '../src/world.ts'

const dt = 1 / 60
const none = new Set()
const noop = () => {}

/** The player's Dacia among ordinary city traffic. */
function town() {
  const g = new Simulation([], noop, noop)
  g.load(null)
  Object.assign(g.state, { stage: 'free', driving: true })
  g.hero.active = false
  g.grace = 1e6
  g.car.place({ x: 200, z: 0, yaw: 0 })
  const step = (n = 1) => {
    for (let i = 0; i < n; i++) {
      g.step(none, dt)
      g.events.length = 0
    }
  }
  step(40)
  const cruising = () =>
    g.traffic.cars
      .filter((c) => c.actor.active && c.actor.speed > 5 && !c.path.turn && c.path.distance < -24 && c.actor.d < 5)
      .sort((a, b) => distance(a.actor, g.car) - distance(b.actor, g.car))[0]
  /** Leaves one car and the player on an otherwise empty street. */
  const alone = (a) => {
    for (const o of g.traffic.engines)
      if (o !== a && o !== g.car && distance(o, a) < 60) o.place({ x: 4000 + o.style * 9, z: 4000, yaw: 0 })
  }
  const drive = (pose, speed) => {
    g.car.place(pose)
    g.car.body.setLinearVelocity({ x: -Math.sin(pose.yaw) * speed, y: -Math.cos(pose.yaw) * speed })
  }
  return { g, step, cruising, alone, drive, phase: (a) => g.traffic.aftermath.phase(a) }
}

test('A driver who sees a car coming at him brakes and steers to the free side', () => {
  const { g, step, cruising, alone, drive, phase } = town()
  const a = cruising().actor
  alone(a)
  const from = { x: a.x, z: a.z, yaw: a.yaw },
    speed = a.speed
  // Head-on, a little to the driver's right.
  drive({ ...local(a, 0.5, -31), yaw: a.yaw + Math.PI }, 20)
  let dodged = 0
  for (let i = 0; i < 50; i++) {
    step()
    if (phase(a) === 'dodge') dodged++
  }
  assert.ok(dodged > 12)
  assert.ok(a.speed < speed * 0.75)
  const right = (a.x - from.x) * Math.cos(from.yaw) - (a.z - from.z) * Math.sin(from.yaw)
  assert.ok(right < -0.25, 'moved ' + right)
})

test('On a mountain bend an oncoming driver never swerves across the middle of the road', () => {
  const { g, alone, drive, phase } = town()
  g.driveFromGarage(0, 'Sunset', 'pass')
  const { traffic } = g
  // Close enough for the mountain to hand out its traffic.
  g.car.place(passLane(1900, 1))
  for (let i = 0; i < 40; i++) g.step(none, dt)
  const c = traffic.cars.find(
    (o) => o.actor.active && o.actor.speed > 5 && nearestPass(o.actor.x, o.actor.z).distance < 4
  )
  const a = c.actor
  alone(a)
  const dir = Math.cos(a.yaw - passLane(nearestPass(a.x, a.z).s, 1).yaw) > 0 ? 1 : -1
  let swerves = 0
  for (let s = 300; s < 9700; s += 50) {
    traffic.aftermath.reset()
    const it = passLane(s, dir),
      me = passLane(s + 46 * dir, -dir, 1.07)
    a.place(it)
    a.body.setLinearVelocity({ x: -Math.sin(it.yaw) * 13.6, y: -Math.cos(it.yaw) * 13.6 })
    // On the right side of the line, and cutting the corner a little.
    drive({ ...me, yaw: me.yaw + 0.07 }, 27)
    for (let i = 0; i < 20 && !phase(a); i++) traffic.aftermath.drive(c, g.car, g.car, dt)
    if (phase(a) !== 'dodge') continue
    swerves++
    traffic.aftermath.drive(c, g.car, g.car, dt)
    assert.ok(c.steer >= 0, 'towards the middle at metre ' + s)
  }
  assert.ok(swerves > 20, 'only ' + swerves + ' drivers reacted')
})

test('A struck driver slides, stops with the hazards on, and finds the lane again', () => {
  const { g, step, cruising, alone, drive, phase } = town()
  const c = cruising(),
    a = c.actor
  alone(a)
  const lane = a.yaw,
    pace = c.cruise
  const yaw = a.yaw + Math.PI / 2,
    v = 19
  const meet = { x: a.x + a.velocity.x * 0.5, z: a.z + a.velocity.y * 0.5 }
  drive({ x: meet.x + Math.sin(yaw) * (v * 0.5 + 3), z: meet.z + Math.cos(yaw) * (v * 0.5 + 3), yaw }, v)
  const seen = new Set()
  let warned = false
  for (let i = 0; i < 60 * 24 && !(seen.has('halt') && !phase(a)); i++) {
    step()
    if (i === 90) g.car.place({ ...local(a, 40, 20), yaw: 0 })
    if (phase(a)) seen.add(phase(a))
    if (phase(a) === 'halt') warned ||= a.hazards
    assert.ok([a.x, a.z, a.yaw].every(Number.isFinite))
  }
  assert.ok(seen.has('reel') && seen.has('halt') && warned, [...seen].join())
  assert.ok(a.hp < 100 && a.hp > 30 && a.damage.hits.length)
  assert.ok(!phase(a) && !a.hazards && !a.wreck)
  assert.ok(Math.abs(angle(a.yaw - lane)) < 0.6 && c.cruise <= pace)
  step(150)
  assert.ok(a.speed > 2)
})

test('A wreck stays as long as someone can see it, and is gone once nobody looks', () => {
  const { g, step, cruising, alone, phase } = town()
  const a = cruising().actor
  alone(a)
  a.hp = 12
  a.reel(0.5)
  const watch = () => g.car.place({ ...local(a, 0, 40), yaw: a.yaw })
  watch()
  step(150)
  assert.equal(phase(a), 'wreck')
  assert.ok(a.wreck && a.disabled && a.hazards)
  const at = { x: a.x, z: a.z }
  for (let i = 0; i < 12; i++) {
    watch()
    g.viewYaw = a.yaw
    step(60)
  }
  assert.ok(phase(a) === 'wreck' && distance(a, at) < 0.6)
  g.car.place({ ...local(a, 0, 48), yaw: a.yaw + Math.PI })
  g.viewYaw = a.yaw + Math.PI
  assert.ok(offCamera({ x: g.car.x, z: g.car.z, yaw: g.viewYaw }, at, true))
  step(3)
  assert.ok(!phase(a) && !a.wreck && !a.hazards)
  assert.ok(!a.active || distance(a, at) > 30)
})

test('Bumper to bumper behind a wreck, a queue backs away from its tail', () => {
  const { g, step, cruising, alone, phase } = town()
  const a = cruising().actor
  alone(a)
  const [b, w] = g.traffic.cars.filter((c) => c.actor !== a && c.actor.d < 5).map((c) => c.actor)
  const lane = { x: a.x, z: a.z, yaw: a.yaw }
  g.car.place({ ...local(a, 30, 30), yaw: 0 })
  const stop = (o, back) => {
    o.reset({ ...local(lane, 0, back), yaw: lane.yaw })
    o.body.setLinearVelocity({ x: 0, y: 0 })
  }
  stop(w, -5)
  w.hp = 0
  stop(a, 0.4)
  stop(b, 6)
  let backed = false
  const start = { x: a.x, z: a.z }
  // Held at the wreck, as at the end of any queue.
  for (let i = 0; i < 60 * 14 && !(backed && !phase(a)); i++) {
    step()
    backed ||= phase(a) === 'back'
  }
  assert.ok(backed)
  assert.ok(distance(a, w) > distance(start, w) + 1.5, 'gap ' + distance(a, w))
})

test('Half a minute of ramming leaves no car broken, adrift or lost', () => {
  const { g, step, drive } = town()
  let seed = 11
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const since = new Map()
  let struck = 0
  for (let i = 0; i < 60 * 32; i++) {
    if (i % 100 === 0) {
      const t = g.traffic.cars
        .map((c) => c.actor)
        .filter((a) => a.active && a.speed > 3)
        .sort((a, b) => distance(a, g.car) - distance(b, g.car))[Math.floor(random() * 2)]
      if (t) drive({ x: g.car.x, z: g.car.z, yaw: Math.atan2(g.car.x - t.x, g.car.z - t.z) }, 9 + random() * 15)
      g.car.hp = g.state.integrity = 100
    }
    step()
    for (const { actor: a } of g.traffic.cars) {
      if (!a.active) continue
      assert.ok([a.x, a.z, a.yaw, a.hp].every(Number.isFinite))
      assert.ok(!a.damage.hits || a.damage.hits.length <= 6)
      const phase = g.traffic.aftermath.phase(a)
      const before = since.get(a)
      if (phase === 'reel' && before?.phase !== 'reel') struck++
      if (before?.phase !== phase) since.set(a, { phase, at: i })
      // Nobody slides, dithers or shuffles for ever.
      else if (phase && phase !== 'wreck') assert.ok(i - before.at < 60 * 16, phase)
    }
  }
  // Traffic pulls away like real cars, so some lunges catch nobody at speed.
  assert.ok(struck >= 2, struck + ' crashes')
})
