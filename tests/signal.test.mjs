import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { trajectory, afterglow } from '../src/combat/signal.ts'
import { Pocket, signalKitPrice, flarePrice } from '../src/life/pocket.ts'
import { routes, stations } from '../src/life/places.ts'
import { distance } from '../src/world.ts'

const idle = new Set()
function play(g, n) {
  for (let i = 0; i < n; ++i) g.step(idle, 1 / 60)
}
function scene(blocks = []) {
  const g = new Simulation(
    blocks,
    () => {},
    () => {}
  )
  g.hero.place({ x: 0, z: 0, yaw: 0 })
  g.viewYaw = g.pitch = 0
  g.pocket.findSignal()
  const a = g.action
  a.equip(5)
  function tick(n) {
    for (let i = 0; i < n; i++) {
      g.time += 1 / 60
      a.update(1 / 60)
    }
  }
  return { g, a, tick, inspector: (x, z) => g.space.actor('inspector', { x, z, yaw: Math.PI }) }
}

test('A completed patrol takeover yields the kit. A cancelled approach and re-entering the same car do not', () => {
  const g = new Simulation(
    [],
    () => {},
    () => {}
  )
  g.load(null)
  assert.ok(g.availableCar === g.traffic.watch)
  g.vehicle()
  play(g, 4)
  g.vehicle()
  assert.equal(g.pocket.book.signal, false)
  g.vehicle()
  for (let i = 0; i < 260 && g.transfer; i++) play(g, 1)
  assert.equal(g.state.patrol, 'cruiser')
  assert.ok(g.pocket.book.signal)
  assert.equal(g.pocket.book.flares, 4)
  assert.equal(g.pocket.lei, 75)
  const press = g.pocket.fireSignal()
  assert.ok(press)
  g.vehicle()
  play(g, 127)
  assert.equal(g.state.driving, false)
  g.vehicle()
  play(g, 165)
  assert.equal(g.state.driving, true)
  assert.equal(g.pocket.book.flares, 3)
})

test('The independent signal slot handles a missing spanner, automatic reload, one round per press and empty stock', () => {
  const { g, a, tick } = scene()
  const log = () => g.events.filter((e) => e.type === 'action').map((e) => e.kind)
  assert.equal(a.slot, 5)
  a.cycle(1)
  assert.equal(a.slot, 0)
  a.cycle(-1)
  assert.equal(a.slot, 5)
  a.cycle(-1)
  assert.equal(a.slot, 3)
  a.equip(5)
  a.press()
  assert.equal(a.ammo, 3)
  assert.equal(a.firing, false)
  tick(6)
  assert.equal(a.signalReload, 0)
  tick(9)
  assert.ok(a.signalReload > 0.9 && a.signalReload < 1)
  a.press()
  assert.equal(a.ammo, 3)
  a.equip(2)
  assert.equal(a.ammo, 5)
  assert.equal(a.signal, false)
  a.equip(5)
  assert.ok(a.reload > 1)
  tick(143)
  assert.equal(a.ammo, 3)
  assert.equal(a.reload, 0)
  for (let i = 0; i < 3; i++) {
    a.press()
    tick(120)
  }
  assert.equal(a.ammo, 0)
  a.press()
  assert.equal(a.launcher.shots.length, 1)
  assert.equal(log().filter((k) => k === 'flareFire').length, 4)
  assert.equal(log().filter((k) => k === 'flareLoad').length, 3)
  assert.equal(log().at(-1), 'empty')
  tick(190)
  assert.equal(a.launcher.shots.length, 0)
  assert.equal(g.pocket.findSignal(), true)
  assert.equal(a.ammo, 1)
  assert.equal(g.pocket.findSignal(), false)
})

test('Putting the signal pistol away leaves no induction wrist pose on the fists or spanner', () => {
  const { g, a, tick } = scene()
  assert.ok(g.pocket.buySpanner())
  for (const slot of [0, 4]) {
    a.equip(5)
    a.holdAim = true
    tick(15)
    assert.ok(a.aim > 0.9)
    a.equip(slot)
    assert.equal(a.slot, slot)
    assert.equal(a.aim, 0)
    assert.equal(a.holdAim, false)
  }
})

test('A near-side flare lights the pavement. Thin cover and the upper floor block the dazzle', () => {
  const { g, a, tick, inspector } = scene([{ x: 0, z: -5, w: 8, d: 0.045, height: 3 }])
  const open = inspector(-1.6, -4),
    hidden = inspector(0, -6),
    far = inspector(15, -3)
  const above = inspector(-2.2, -4)
  above.floor = 1
  const bystander = g.space.actor('friend', { x: 3.1, z: -3.2, yaw: 0 })
  a.camera = { x: 1.64, y: 1.6, z: 1 }
  a.press()
  const f = a.launcher.shots[0]
  assert.equal(f.burst, undefined)
  tick(15)
  assert.ok(f.at.z > -5 && f.at.z < -4.8)
  assert.equal(f.count, 1)
  assert.ok(open.stunned > 2.9)
  assert.equal(a.hitConfirm > 0, true)
  for (const p of [hidden, above, far, bystander]) assert.equal(p.stunned, 0)
  for (const p of [open, hidden, above, far, bystander]) assert.equal(p.hp, 100)
  assert.equal(g.state.stars, 1)
  assert.ok(g.events.some((e) => e.kind === 'flareBloom'))
})

test('Sky shots burst in flight and expire. A downward shot is swept to the surface without sinking', () => {
  for (const pitch of [-0.86, 0.64, 0.02]) {
    const { g, a, tick } = scene()
    g.pitch = pitch
    a.attack()
    const f = a.launcher.shots[0]
    tick(3)
    const p = trajectory(f, f.time, {})
    assert.ok(distance(p, f.at) < 0.01)
    tick(79)
    assert.ok(f.burst > 0 && f.burst < 1.35)
    if (pitch < 0) assert.ok(f.at.y > 14)
    else assert.ok(f.at.y > 0.06 && f.at.y < 0.07)
    tick(Math.ceil(afterglow * 60))
    assert.equal(a.launcher.shots.length, 0)
  }
})

test('A service car moving across a shot is stunned, without damaging it, the parked player car or a civilian vehicle', () => {
  const { g, a, tick } = scene()
  const unit = g.traffic.watch
  unit.reset({ x: 3, z: -9, yaw: 1.57 })
  const civilian = g.traffic.cars[4].actor
  civilian.reset({ x: -2.7, z: -8, yaw: 0.4 })
  g.car.place({ x: 2.4, z: -7, yaw: 0.08 })
  a.press()
  for (let i = 0; i < 23; i++) {
    unit.place({ x: 3 - i * 0.17, z: -9, yaw: 1.57 })
    tick(1)
  }
  assert.ok(unit.stunned > 3)
  assert.equal(unit.hp, 100)
  assert.equal(g.car.stunned, 0)
  assert.equal(civilian.stunned, 0)
  assert.equal(a.launcher.shots[0].count, 1)
})

test('Shop stock and cash are atomic and older pockets do not inherit flares', () => {
  let raw = '{"lei":98,"flares":999,"signal":"true"}'
  const p = new Pocket(raw, (v) => {
    raw = v
  })
  const g = new Simulation(
    [],
    () => {},
    () => {},
    true,
    undefined,
    p
  )
  g.driveFromGarage(routes.promenade.style, 'Sunset', 'promenade')
  g.action.equip(5)
  assert.equal(g.action.signal, false)
  assert.equal(p.book.flares, 0)
  g.hero.place(stations.parts)
  Object.assign(g.state.hero, stations.parts)
  g.life.show('parts')
  g.life.select(3)
  assert.ok(g.action.signal)
  assert.equal(p.lei, 98 - signalKitPrice)
  assert.equal(p.book.flares, 4)
  g.life.show('parts')
  g.life.select(3)
  assert.equal(p.lei, 98 - signalKitPrice - flarePrice)
  assert.equal(p.book.flares, 7)
  const saved = new Pocket(raw)
  assert.equal(saved.book.flares, 7)
  assert.ok(saved.buySignal())
  const balance = saved.lei
  assert.ok(!saved.buySignal())
  assert.equal(saved.lei, balance)
  assert.equal(saved.book.flares, 10)
})
