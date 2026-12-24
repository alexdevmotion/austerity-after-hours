import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { inPass } from '../src/carpati.ts'
import { dens, inHaven, packSize } from '../src/carpati/bears.ts'
import { elevation, nearestPass, passAt, passDepth, terraces } from '../src/carpati/terrain.ts'
import { passLane as lane } from '../src/carpati/motoring/course.ts'
import { bowInfo, sprayInfo, sprayStun } from '../src/combat/hunting.ts'
import { Pocket } from '../src/life/pocket.ts'
import { looseGround } from '../src/fringe.ts'
import { bear } from '../src/models/farm/bear.ts'
import { Powertrain } from '../src/motor.ts'
import { Physics } from '../src/physics.ts'
import { Simulation } from '../src/simulation.ts'
import { distance, forward } from '../src/world.ts'

const dt = 1 / 60,
  noop = () => {},
  idle = new Set()

/** Ilie on foot at one point of the pass, with the valley already awake. */
function hike(at = passAt(2600, 3)) {
  const g = new Simulation([], noop, noop, true, undefined, new Pocket())
  g.driveFromGarage(0, 'Sunset', 'pass')
  g.step(idle, dt)
  g.state.driving = false
  g.hero.active = true
  g.hero.reset({ x: at.x, z: at.z, yaw: at.yaw })
  g.viewYaw = at.yaw
  g.grace = 0
  // Oncoming traffic would knock him down first.
  for (const { actor } of g.traffic.cars) actor.active = false
  return g
}
/** Put one bear in front of him and send the others home. */
function duel(gap, angle = 0) {
  const g = hike()
  g.step(idle, dt)
  for (const b of g.bears.pack.slice(1)) b.actor.active = false
  const [b] = g.bears.pack
  const p = forward(g.viewYaw + angle, gap)
  b.actor.reset({ x: g.hero.x + p.x, z: g.hero.z + p.z, yaw: g.viewYaw + Math.PI })
  b.den = { ...dens()[0], x: b.actor.x, z: b.actor.z }
  b.mood = 'warn'
  b.since = g.time
  b.until = Infinity
  g.bears.stream = noop
  g.pitch = Math.atan2(0.65, gap)
  return { g, b, a: b.actor }
}

test('Hundreds of dens line the pass, on dry ground clear of the road and both villages', () => {
  const all = dens()
  assert.ok(all.length > 400, all.length + ' dens')
  assert.equal(new Set(all.map((d) => d.id)).size, all.length)
  for (const d of all) {
    assert.ok(inPass(d) && !inHaven(d))
    assert.ok(nearestPass(d.x, d.z).distance >= 15)
    assert.ok(passDepth(d.x, d.z) < 0)
  }
  assert.ok(inHaven(terraces.gate) && inHaven(terraces.village) && !inHaven(terraces.dam ?? passAt(2600, 3)))
})

test('A closing hunter gives a positional warning without pausing or stacking calls', () => {
  const { g, b, a } = duel(12)
  b.mood = 'charge'
  const calls = () => g.events.filter((e) => e.kind === 'bearSnarl')
  g.bears.update(g, dt)
  assert.equal(calls().length, 1)
  assert.equal(distance(calls()[0].at, a), 0)
  assert.equal(b.mood, 'charge')
  g.bears.update(g, dt)
  assert.equal(calls().length, 1)
  g.space.step(dt)
  assert.ok(distance(a, g.hero) < 12)
})

test('One trailing hunter rears within sight while the leader keeps closing', () => {
  const g = hike()
  let display, firstHit, down
  for (let i = 0; i < 60 * 16 && !down; i++) {
    g.step(idle, dt)
    for (const b of g.bears.pack) {
      if (!b.actor.active || b.mood !== 'warn' || distance(b.actor, g.hero) > 17) continue
      if (!display) {
        display = b
        assert.ok(
          g.bears.pack.some(
            (other) =>
              other.mood === 'charge' &&
              other.actor.active &&
              distance(other.actor, g.hero) < distance(b.actor, g.hero)
          )
        )
      }
      assert.equal(b, display)
    }
    if (g.hero.hp < 100) firstHit ??= i * dt
    if (!g.hero.hp) down = i * dt
  }
  assert.ok(display)
  assert.ok(firstHit >= 6 && firstHit <= 8)
  assert.ok(down >= 13 && down <= 15)
})

test('A walker is hunted down, then rescued without a fine, an arrest or a star', () => {
  const g = hike()
  let hunters = 0,
    knocked = false,
    rescued = false
  for (let i = 0; i < 60 * 30 && !rescued; i++) {
    g.step(idle, dt)
    hunters = Math.max(hunters, g.bears.hunting.length)
    knocked ||= !g.hero.hp
    rescued = knocked && g.hero.hp > 0
  }
  assert.ok(g.bears.awake.length >= 24 && g.bears.awake.length <= packSize)
  assert.ok(hunters >= 4 && hunters <= 8, hunters + ' at once')
  assert.ok(rescued)
  assert.equal(g.state.arrests, 0)
  assert.equal(g.state.stars, 0)
  // Everything near has turned tail, so he can stand up again.
  assert.equal(g.bears.hunting.length, 0)
})

test('Bears leave the gate and a timed stage alone', () => {
  const gate = terraces.gate
  for (const g of [hike({ ...passAt(gate.s ?? 60, 0), x: gate.x, z: gate.z, yaw: 0 }), hike()]) {
    if (!inHaven(g.hero)) g.life.mountain.rally = { countdown: 1 }
    for (let i = 0; i < 60 * 12; i++) g.bears.update(g, dt)
    assert.equal(g.bears.hunting.length, 0)
  }
})

test('A drawn arrow drops a bear, two from the hip do the same, and neither is a crime', () => {
  for (const aimed of [true, false]) {
    const { g, a } = duel(17)
    const { action } = g
    action.equip(6)
    assert.equal(action.sidearm, 'bow')
    let loosed = 0
    for (let i = 0; i < 60 * 6 && a.hp; i++) {
      action.holdAim = aimed
      if (i > 30 && !action.bow.wait && action.ready) {
        action.press()
        loosed++
      }
      g.step(idle, dt)
    }
    assert.equal(a.hp, 0)
    assert.equal(loosed, aimed ? 1 : 2)
    assert.equal(g.state.stars, 0)
    const [arrow] = action.bow.arrows
    assert.equal(arrow.host, a)
    assert.ok(distance(arrow.at, a) < 1.4)
  }
})

test('The bow needs time to redraw and its arrows stay in the ground', () => {
  const { g, b } = duel(40, Math.PI)
  b.actor.active = false
  g.action.equip(6)
  g.pitch = 0.4
  g.action.press()
  g.step(idle, dt)
  assert.ok(Math.abs(g.action.bow.wait - bowInfo.recharge) < 0.05)
  assert.equal(g.action.ammo, 0)
  g.action.press()
  for (let i = 0; i < 70; i++) g.step(idle, dt)
  assert.equal(g.action.bow.arrows.length, 1)
  assert.ok(g.action.bow.arrows[0].stuck !== undefined && !g.action.bow.arrows[0].host)
  assert.equal(g.action.ammo, 1)
})

test('Bear spray stuns for exactly a second and a half, only inside the cone and only bears', () => {
  assert.equal(sprayStun, 1.5)
  const { g, a } = duel(4.5)
  const [, behind, far] = g.bears.pack
  for (const [b, gap, yaw] of [
    [behind, 4, Math.PI],
    [far, 12, 0],
  ]) {
    const p = forward(g.viewYaw + yaw, gap)
    b.actor.reset({ x: g.hero.x + p.x, z: g.hero.z + p.z, yaw: 0 })
    b.den = dens()[1]
    b.mood = 'warn'
    b.until = Infinity
  }
  g.action.equip(7)
  g.action.press()
  let first,
    last,
    peak = 0
  for (let i = 0; i < 60 * 3; i++) {
    g.step(idle, dt)
    peak = Math.max(peak, a.stunned)
    if (a.stunned) {
      first ??= g.time
      last = g.time
    }
    assert.ok(!behind.actor.stunned && !far.actor.stunned)
  }
  assert.ok(peak <= 1.5 && peak > 1.45)
  assert.ok(Math.abs(last - first - 1.5) < 0.06, 'stunned for ' + (last - first))
  assert.equal(a.hp, 100)
  assert.equal(g.action.spray.charge, sprayInfo.cells - 1)
})

test('An empty can refills itself. The kit stays on the mountain', () => {
  const { g, b } = duel(40, Math.PI)
  b.actor.active = false
  const { action } = g
  action.equip(7)
  for (let i = 0; i < 60 * 5 && action.spray.charge; i++) {
    if (i % 45 === 0) action.press()
    g.step(idle, dt)
  }
  assert.equal(action.spray.charge, 0)
  for (let i = 0; i < 60 * 4.5; i++) g.step(idle, dt)
  assert.equal(action.spray.charge, sprayInfo.cells)
  // From the last slot, the wheel comes round to bare hands.
  assert.equal(action.slot, 7)
  action.cycle(1)
  assert.equal(action.slot, 0)
  action.cycle(-1)
  assert.equal(action.slot, 7)
  g.hero.reset({ x: 2, z: 5, yaw: 0 })
  for (let i = 0; i < 2; i++) g.step(idle, dt)
  assert.equal(action.slot, 0)
  action.equip(6)
  assert.equal(action.slot, 0)
  for (let i = 0; i < 9; i++) {
    action.cycle(1)
    assert.ok(action.slot < 6)
  }
})

test('A loaded climb is slow. A lorry crawls, a rally car does not, and only an ARO gets up the grass', () => {
  const climb = (style, pose) => {
    const p = new Physics(),
      a = p.actor(style ? 'car' : 'dacia', pose, 0, style)
    const train = new Powertrain(),
      up = new Set(['ArrowUp'])
    for (let i = 0; i < 60 * 14; i++) {
      train.step(a, up, dt, false)
      p.step(dt)
      // Hold the car on one ramp to read its settled speed.
      a.body.setTransform({ x: pose.x, y: pose.z }, a.body.getAngle())
      a.sync()
    }
    return a.speed * 3.6
  }
  const ramp = lane(720, 1)
  const [dacia, lorry, porsche] = [0, 10, 21].map((style) => climb(style, ramp))
  assert.ok(dacia > 38 && dacia < 65, 'Dacia ' + dacia)
  assert.ok(lorry > 12 && lorry < 40, 'DAC ' + lorry)
  assert.ok(porsche > dacia * 1.8, 'Porsche ' + porsche)

  // Straight up the meadows beside the road, nine seconds from a standstill.
  const gained = (style) => {
    const gains = []
    for (let s = 500; s < 10300 && gains.length < 24; s += 37) {
      const at = passAt(s, 18)
      const x = (elevation(at.x + 2, at.z) - elevation(at.x - 2, at.z)) / 4,
        z = (elevation(at.x, at.z + 2) - elevation(at.x, at.z - 2)) / 4
      if (looseGround(at.x, at.z) < 1 || Math.hypot(x, z) < 0.1 || Math.hypot(x, z) > 0.45) continue
      const p = new Physics(),
        a = p.actor(style ? 'car' : 'dacia', { x: at.x, z: at.z, yaw: Math.atan2(-x, -z) }, 0, style)
      const train = new Powertrain(),
        up = new Set(['ArrowUp'])
      for (let i = 0; i < 540; i++) {
        train.step(a, up, dt, false)
        p.step(dt)
      }
      gains.push(elevation(a.x, a.z) - elevation(at.x, at.z))
    }
    return gains.sort((a, b) => a - b)[gains.length >> 1]
  }
  const [bogged, aro] = [gained(0), gained(15)]
  assert.ok(aro > 3 && aro > bogged * 2.5, 'ARO ' + aro + ' m, Dacia ' + bogged + ' m')
})

test('Every bear shares two skins, and the pack stays within budget', () => {
  const a = bear(),
    b = bear()
  const skins = (m) => m.root.children.filter((o) => o.isSkinnedMesh)
  const [near, far] = skins(a)
  assert.equal(near.skeleton, far.skeleton)
  assert.notEqual(near.skeleton, skins(b)[0].skeleton)
  assert.equal(near.geometry, skins(b)[0].geometry)
  assert.ok(near.geometry.index.count / 3 < 14000)
  assert.ok((far.geometry.index.count / 3) * packSize < 60000)
  for (const { geometry } of [near, far])
    for (const x of Object.values(geometry.attributes)) assert.ok(x.array.every(Number.isFinite))
  const pose = { speed: 0, rear: 0, punch: 0, paw: 1, roar: 0, daze: 0, hurt: 0, fall: 0, browse: 0 }
  const height = () => {
    a.root.updateMatrixWorld(true)
    return near.skeleton.bones.find((o) => o.name === 'Head').getWorldPosition(new T.Vector3()).y
  }
  a.animate(1, dt, { ...pose, speed: 7 })
  const run = height()
  a.animate(1, dt, { ...pose, rear: 1 })
  assert.ok(height() > run + 0.55, 'rears up')
  a.animate(1, dt, { ...pose, fall: 1 })
  assert.ok(height() < 0.8, 'lies down')
  for (const o of near.skeleton.bones) assert.ok(o.quaternion.toArray().every(Number.isFinite))
})
