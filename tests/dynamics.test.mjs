import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { TyreEar } from '../src/audio/tyres.ts'
import { passLane } from '../src/carpati/motoring/course.ts'
import { passAt } from '../src/carpati/terrain.ts'
import { PlayerKeys } from '../src/controller/input.ts'
import { sampleGround, patch } from '../src/dynamics/ground.ts'
import { Pilot } from '../src/dynamics/pilot.ts'
import { specFor, specified } from '../src/dynamics/specs.ts'
import { Vehicle } from '../src/dynamics/vehicle.ts'
import { Powertrain } from '../src/motor.ts'
import { Physics } from '../src/physics.ts'
import { distance, forward } from '../src/world.ts'

const dt = 1 / 60
const cars = specified.filter((id) => !specFor(id).truck)
const trucks = specified.filter((id) => specFor(id).truck)
const [dacia, cielo, volga, porsche, lada, deuche, niva, roman, m3, skoda, vfts] = [
  0, 4, 14, 21, 32, 39, 34, 10, 20, 28, 17,
]

/** An even plane of one surface, so that a figure belongs to the car alone. */
const plane = (surface = {}) => {
  const level = { height: 0, level: 0, surface: 'asphalt', grip: 1, slip: 1, slide: 1, drag: 0, wet: 0, loose: 0 }
  return (_x, _z, _rain, out) => Object.assign(out, level, surface)
}
const soaked = { wet: 0.6 }

/** The model and the driver without the contact solver. */
function proving(style, ground = plane()) {
  const car = new Vehicle(specFor(style), ground)
  const pilot = new Pilot()
  const m = { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, turn: 0 }
  const c = { gas: 0, brake: 0, hand: false, reverse: false, steer: 0, aid: 0, power: 1, rain: 0, haul: 0 }
  function drive(turn, pedal, seconds = dt, hand = false) {
    for (let i = 0; i < Math.round(seconds / dt); i++) {
      pilot.hands(turn, car, m.turn, dt, hand)
      const stop = pedal < 0 && car.u > 0.3
      pilot.feet(Math.max(0, pedal), stop ? -pedal : 0, car, dt)
      Object.assign(c, { gas: pilot.throttle, brake: pilot.pressure, hand, steer: pilot.steer, aid: pilot.aid })
      for (const p of car.wheels) p.steer = p.spec.front ? c.steer : 0
      car.step(m, c, dt)
      m.yaw -= m.turn * dt
      m.x += m.vx * dt
      m.z += m.vz * dt
    }
  }
  function roll(kmh) {
    drive(0, 0)
    m.vz = -kmh / 3.6
    car.u = kmh / 3.6
    for (const p of car.wheels) p.rate = car.u / car.spec.radius
  }
  const kmh = () => car.u * 3.6
  /** Angle between the nose and the direction of travel, in degrees. */
  const drift = () => (Math.atan2(car.w, Math.max(Math.abs(car.u), 1)) * 180) / Math.PI
  return { car, m, c, drive, roll, kmh, drift }
}
function reach(style, kmh) {
  const run = proving(style)
  let t = 0
  for (; run.kmh() < kmh && t < 90; t += dt) run.drive(0, 1)
  return t
}
function stop(style, from, surface) {
  const run = proving(style, plane(surface))
  run.roll(from)
  const start = run.m.z
  for (let i = 0; i < 1200 && run.car.u > 0.05; i++) run.drive(0, -1)
  assert.ok(run.car.u < 0.05, run.car.spec.name + ' never stops')
  return start - run.m.z
}
/** Three seconds of full stick with just enough throttle to hold the speed. */
function corner(style, from = 60, surface = {}, turn = 1) {
  const run = proving(style, plane(surface))
  run.roll(from)
  let lateral = 0,
    drift = 0,
    n = 0
  for (let i = 0; i < 240; i++) {
    run.drive(turn, Math.min(1, Math.max(0, (from - run.kmh()) * 0.22)))
    if (i < 150) continue
    lateral += Math.abs(run.car.u * run.m.turn) / 9.81
    drift += Math.abs(run.drift())
    n++
  }
  return { lateral: lateral / n, drift: drift / n, roll: Math.abs(run.car.chassis.roll) }
}

test('Every car and lorry reaches 50 and 100 km/h close to its period road test', () => {
  for (const style of specified) {
    const { name, real } = specFor(style)
    const to50 = reach(style, 50)
    assert.ok(Math.abs(to50 / real.to50 - 1) < 0.2, `${name} 0-50 in ${to50.toFixed(1)} s, tested ${real.to50}`)
    const [goal, tested] = real.to100 ? [100, real.to100] : [80, real.to80]
    const far = reach(style, goal)
    assert.ok(Math.abs(far / tested - 1) < 0.25, `${name} 0-${goal} in ${far.toFixed(1)} s, tested ${tested}`)
  }
  for (const style of [dacia, cielo, porsche, roman, deuche]) {
    const run = proving(style)
    run.roll(run.car.spec.top * 3.6 - 6)
    run.drive(0, 1, 20)
    assert.ok(Math.abs(run.car.u - run.car.spec.top) < 0.4, run.car.spec.name + ' top speed ' + run.car.u)
  }
})

test('Brakes stop a car within a road test of 1985, a wet road costs a quarter more and a lorry needs far longer', () => {
  for (const style of cars) {
    const { name } = specFor(style)
    const dry = stop(style, 100),
      wet = stop(style, 100, soaked)
    assert.ok(dry > 41 && dry < 56, `${name} 100-0 in ${dry.toFixed(1)} m`)
    assert.ok(wet > dry * 1.03 && wet < dry * 1.45, `${name} wet 100-0 in ${wet.toFixed(1)} m`)
  }
  const car = stop(dacia, 80)
  for (const style of trucks) assert.ok(stop(style, 80) > car * 1.45, specFor(style).name)
})

test('Front-drive cars push on, rear-drive cars hang the tail out in the wet and soft springs lean', () => {
  for (const style of cars) {
    const { name } = specFor(style)
    const dry = corner(style),
      wet = corner(style, 60, soaked),
      left = corner(style, 60, {}, -1)
    assert.ok(dry.lateral > 0.4 && dry.lateral < 1.02, `${name} ${dry.lateral.toFixed(2)} g`)
    assert.ok(wet.lateral < dry.lateral * 0.94, name + ' wet')
    assert.ok(dry.drift < 16 && wet.drift < 18, `${name} spins, ${dry.drift.toFixed(0)}° ${wet.drift.toFixed(0)}°`)
    assert.ok(Math.abs(left.lateral - dry.lateral) < 0.01, name + ' prefers one side')
  }
  const wet = (style) => corner(style, 60, soaked).drift
  assert.ok(wet(lada) > wet(dacia) && wet(volga) > wet(dacia) && wet(cielo) < 4)
  assert.ok(corner(deuche).roll > 0.2 && corner(deuche).roll > 3 * corner(m3).roll)
})

test('A Porsche 930 snaps when the throttle shuts in a bend. A Cielo tightens its line', () => {
  const swing = (style) => {
    const run = proving(style)
    run.roll(80)
    for (let i = 0; i < 100; i++) run.drive(0.8, Math.min(1, Math.max(0.1, (80 - run.kmh()) * 0.33 + 0.2)))
    const before = Math.abs(run.drift())
    let most = 0
    for (let i = 0; i < 100; i++) {
      run.drive(0.8, 0)
      most = Math.max(most, Math.abs(run.drift()))
    }
    run.drive(0, 0.2, 2)
    assert.ok(Math.abs(run.drift()) < 12, run.car.spec.name + ' is lost')
    return most - before
  }
  assert.ok(swing(porsche) > 4, 'Porsche ' + swing(porsche))
  assert.ok(swing(cielo) < 2, 'Cielo ' + swing(cielo))
})

test('The handbrake locks the rear wheels and swings the tail, and a short pull can be caught', () => {
  for (const style of [dacia, volga, lada, skoda]) {
    const run = proving(style)
    run.roll(50)
    run.drive(1, 0, 0.2)
    const yaw = run.m.yaw
    run.drive(1, 0, 0.5, true)
    const { wheels } = run.car.chassis
    assert.ok(Math.abs(wheels[2].rate) < 0.5 && Math.abs(wheels[3].rate) < 0.5, 'rear wheels still turn')
    assert.ok(wheels[0].rate > 10 && wheels[2].slip > 1.5)
    run.drive(0, 0.8, 2)
    const turned = yaw - run.m.yaw
    assert.ok(turned > 0.25 && turned < 1.6, run.car.spec.name + ' turned ' + turned)
    assert.ok(Math.abs(run.drift()) < 5 && run.car.u > 5, run.car.spec.name + ' keeps rolling')
  }
})

test('A full lock at top speed, both ways, never rolls a car over, spins it for good or loses a number', () => {
  for (const style of specified) {
    const run = proving(style)
    run.roll(run.car.spec.top * 3.5)
    let tilt = 0,
      light = 0
    for (const [turn, seconds] of [
      [1, 1],
      [-1, 1.2],
      [0.4, 0.4],
      [0, 2.5],
    ])
      for (let t = 0; t < seconds; t += dt) {
        run.drive(turn, 1)
        const { chassis, wheels, u, w } = run.car
        assert.ok(
          [u, w, chassis.heave, chassis.pitch, chassis.roll, ...wheels.map((p) => p.load)].every(Number.isFinite)
        )
        tilt = Math.max(tilt, Math.abs(chassis.roll))
        light += wheels.filter((p) => !p.load).length > 1 ? dt : 0
      }
    const { name } = run.car.spec
    assert.ok(tilt < 0.31, `${name} rolled ${tilt.toFixed(2)}`)
    assert.ok(light < 1.2, `${name} on two wheels for ${light.toFixed(1)} s`)
    assert.ok(Math.abs(run.drift()) < 14, `${name} ends at ${run.drift().toFixed(0)}°`)
  }
})

test('Nothing but the engine and the hill adds energy', () => {
  for (const style of [dacia, volga, porsche, deuche, roman]) {
    const run = proving(style)
    run.roll(70)
    let last = Infinity
    for (let i = 0; i < 480; i++) {
      run.drive(Math.sin(i * 0.05) * 0.9, 0)
      const { u, w, spec } = run.car
      const energy = 0.5 * spec.mass * (u * u + w * w) + 0.5 * spec.yaw * run.m.turn ** 2
      // The tyres and springs may hand back what they stored a moment ago.
      assert.ok(energy < last * 1.002 + 60, `${spec.name} gains ${energy - last} J`)
      last = energy
    }
  }
})

function onRoad(style, pose) {
  const space = new Physics()
  const actor = space.actor('dacia', pose, 0, style)
  const motor = new Powertrain()
  const keys = new PlayerKeys()
  const run = (seconds, codes = [], parked = false) => {
    keys.clear()
    for (const code of codes) keys.add(code)
    for (let i = 0; i < seconds * 60; i++) {
      motor.step(actor, keys, dt, parked)
      space.step(dt)
    }
  }
  return { actor, motor, run }
}

test('A car left on the steepest bend stays where it is, on the springs and in the solver', () => {
  for (const style of [dacia, volga, roman, deuche])
    for (const parked of [true, false]) {
      const start = passLane(720, 1)
      const { actor, motor, run } = onRoad(style, start)
      run(2, [], parked)
      const at = { x: actor.x, z: actor.z }
      run(8, [], parked)
      assert.ok(distance(at, start) < 0.08 && distance(at, actor) < 0.01, specFor(style).name + ' creeps')
      const { heave, pitch, roll, wheels } = motor.chassis
      assert.ok(Math.abs(heave) < 0.06 && Math.abs(pitch) < 0.03 && Math.abs(roll) < 0.05)
      assert.ok(wheels.every((p) => p.grounded && Math.abs(p.rate) < 1e-6))
    }
})

test('Nobody holds a car back by leaning on its bumper, though a crowd makes it labour', () => {
  const away = (style, men) => {
    const space = new Physics()
    const motor = new Powertrain(space)
    const car = space.actor('car', { x: 2, z: 300, yaw: 0 }, 0, style)
    const crowd = Array.from({ length: men }, (_, i) =>
      space.actor('inspector', { x: 2 + (i - (men - 1) / 2) * 0.6, z: 300 - car.d / 2 - 0.45, yaw: Math.PI })
    )
    for (let i = 0; i < 180; i++) {
      motor.step(car, new Set(['ArrowUp']), dt, false)
      for (const a of crowd) a.walk(Math.PI, 3, dt)
      space.step(dt)
    }
    return car.longitudinal
  }
  for (const style of [dacia, roman]) {
    const free = away(style, 0)
    assert.ok(away(style, 1) > 0.75 * free, 'one man, style ' + style)
    assert.ok(away(style, 3) > 0.35 * free, 'three men, style ' + style)
  }
})

test('The nose dives under the brakes, squats under power, and a kerb works one corner of the car', () => {
  const run = proving(dacia)
  run.drive(0, 1, 0.8)
  assert.ok(run.car.chassis.pitch > 0.008, 'squat ' + run.car.chassis.pitch)
  run.roll(70)
  run.drive(0, -1, 0.6)
  const { pitch, wheels } = run.car.chassis
  assert.ok(pitch < -0.03, 'dive ' + pitch)
  assert.ok(wheels[0].load > 1.15 * run.car.wheels[0].spec.load)
  assert.ok(wheels[0].compression > 0.03 && wheels[2].compression < -0.01)

  // Ten centimetres of kerb under the right-hand wheels.
  const kerb = plane()
  const step = proving(dacia, (x, z, rain, out) => {
    kerb(x, z, rain, out)
    if (x > 0 && z < -8) out.height = 0.1
    return out
  })
  step.roll(35)
  let jolt = 0,
    lean = 0,
    left = 0
  for (let i = 0; i < 90; i++) {
    step.drive(0, 0.3)
    const { chassis, wheels: hubs } = step.car
    jolt = Math.max(jolt, hubs[1].load / hubs[1].spec.load)
    left = Math.max(left, chassis.wheels[0].compression)
    lean = Math.min(lean, chassis.roll)
  }
  assert.ok(jolt > 1.8 && jolt < 9, 'jolt ' + jolt)
  assert.ok(lean < -0.03 && left < 0.05)
  assert.ok(Math.abs(step.car.chassis.wheels[1].compression - step.car.chassis.wheels[0].compression) < 0.05)
})

test('Loose ground, damage and a flat tyre each change the way a car drives', () => {
  const gravel = { surface: 'gravel', grip: 0.66, slip: 1.9, slide: 1.2, drag: 0.03, loose: 0.5 }
  assert.ok(stop(dacia, 60, gravel) > 1.2 * stop(dacia, 60))
  const launch = (style) => {
    const run = proving(style, plane(gravel))
    run.drive(0, 1, 4)
    return run.car.u / proving(style).car.spec.top
  }
  assert.ok(launch(niva) > launch(dacia))
  const flat = proving(dacia)
  flat.roll(70)
  flat.car.wheels[1].state.flat = true
  flat.drive(0, 0.4, 2)
  assert.ok(flat.m.yaw < -0.01, 'a flat right tyre pulls to the right, ' + flat.m.yaw)
  assert.ok(flat.car.chassis.roll > 0.008)

  const { actor, motor, run } = onRoad(dacia, { x: 7, z: 38, yaw: 0 })
  const v = forward(0, 16)
  actor.body.setLinearVelocity({ x: v.x, y: v.z })
  actor.damage.right = 0.8
  run(1.2, ['ArrowUp'])
  assert.ok(actor.yaw < -0.02, 'a bent right wheel pulls to the right, ' + actor.yaw)
  assert.ok(motor.chassis.wheels.length === 4)
})

test('Wheelspin and lock-up show in the wheels themselves', () => {
  const run = proving(vfts)
  run.drive(0, 1, 0.5)
  const { radius } = run.car.spec
  const [front, , rear] = run.car.chassis.wheels
  assert.ok(rear.rate * radius > run.car.u * 1.5, 'no wheelspin')
  assert.ok(Math.abs(front.rate * radius - run.car.u) < 0.3)
  const stopping = proving(dacia)
  stopping.roll(50)
  let locked = 0
  for (let i = 0; i < 100 && stopping.car.u > 2; i++) {
    stopping.drive(0, -1)
    locked = Math.max(locked, stopping.car.wheels[0].slip)
  }
  assert.ok(locked > 1.2, 'front wheels never bite')
})

test('The city and the mountain feed the tyres their real surface', () => {
  const out = patch()
  const read = (x, z, rain = 0) => ({ ...sampleGround(x, z, rain, out) })
  const lane = passLane(720, 1)
  assert.ok(read(lane.x, lane.z).level > 5 && read(lane.x, lane.z).surface === 'asphalt')
  assert.ok(read(2, 5).level === 0)
  assert.ok(read(lane.x, lane.z, 1).wet > read(lane.x, lane.z, 0).wet)
})

test('One step of the player costs well under a fifth of a millisecond', () => {
  const { motor, actor, run } = onRoad(roman, passLane(900, 1))
  run(1, ['ArrowUp'])
  const keys = new PlayerKeys()
  keys.add('ArrowUp')
  let best = Infinity
  // The quietest of many short batches: the machine may be busy.
  for (let n = 0; n < 40; n++) {
    const from = performance.now()
    for (let i = 0; i < 100; i++) motor.step(actor, keys, dt, false)
    best = Math.min(best, (performance.now() - from) / 100)
  }
  assert.ok(best < 0.12, best.toFixed(3) + ' ms')
})

test('Tyres sing on dry asphalt, hiss in the rain, dig on grass, and a kerb knocks once per axle', () => {
  const listen = (place, speed, plan, rain = 0) => {
    const space = new Physics(),
      car = space.actor('car', place, 0, dacia),
      train = new Powertrain(),
      ear = new TyreEar()
    train.rain = rain
    car.body.setLinearVelocity({ x: -Math.sin(place.yaw) * speed, y: -Math.cos(place.yaw) * speed })
    const heard = { squeal: 0, grit: 0, thumps: 0 }
    for (let i = 0; i < 90; i++) {
      train.step(car, new Set(plan(i)), dt, false)
      space.step(dt)
      const { squeal, grit, thump } = ear.read(train.chassis, dt)
      heard.squeal += squeal / 90
      heard.grit = Math.max(heard.grit, grit)
      heard.thumps += thump > 0.1
    }
    return heard
  }
  const street = { x: 2, z: 285, yaw: 0 }
  const slide = (i) => (i < 45 ? ['ArrowLeft', 'Space'] : [])
  const cruise = listen(street, 22, () => [])
  assert.ok(cruise.squeal < 0.005 && cruise.thumps < 2, JSON.stringify(cruise))
  const dry = listen(street, 16, slide)
  assert.ok(dry.squeal > 0.2 && !dry.grit, JSON.stringify(dry))
  assert.ok(listen(street, 16, slide, 1).squeal < dry.squeal * 0.4)
  const verge = listen({ ...passAt(500, 18), yaw: passAt(500).yaw }, 14, slide)
  assert.ok(verge.grit > 0.3 && verge.squeal < 0.1, JSON.stringify(verge))
  const kerb = listen({ ...street, yaw: -0.5 }, 12, () => [])
  assert.ok(kerb.thumps >= 2 && kerb.thumps < 9, JSON.stringify(kerb))
})
