import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PlayerKeys, direction } from '../src/controller/input.ts'
import {
  A,
  X,
  View,
  Menu,
  RT,
  LT,
  LB,
  RB,
  LS,
  Up,
  Down,
  Left,
  Buttons,
  findPad,
  strangePad,
  pedal,
  stick,
} from '../src/controller/pad.ts'
import { Controller, padMode } from '../src/controller/play.ts'
import { lapGates, venues } from '../src/night/venues.ts'
import { Simulation } from '../src/simulation.ts'

const raw = (axes = [0, 0, 0, 0], pressed = {}) => ({
  axes,
  connected: true,
  mapping: 'standard',
  index: 0,
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: (pressed[i] ?? 0) > 0.6, value: pressed[i] ?? 0 })),
})
const device = (...keys) => raw(undefined, Object.fromEntries(keys.map((i) => [i, 1])))
const game = () => {
  const sim = new Simulation(
    [],
    () => {},
    () => {}
  )
  sim.hero.place({ x: 0, z: 0, yaw: 0 })
  sim.viewYaw = sim.pitch = 0
  return { sim, hud: { map: false }, keys: new PlayerKeys() }
}
const near = (a, b, d = 0.00001) => assert.ok(Math.abs(a - b) < d, `${a} vs ${b}`)

test('Only standard pads take control, disconnected and inactive slots do not displace a live device', () => {
  const unbound = { ...device(A), mapping: '' },
    two = { ...device(RT), index: 1 }
  assert.equal(findPad([unbound, null], -1), undefined)
  assert.equal(findPad([raw(), two], 0), two)
  assert.equal(findPad([{ ...two, connected: false }], 0), undefined)
  assert.equal(findPad([device(A), two], 1), two)
  assert.equal(findPad([raw()], -1), undefined)
  assert.equal(findPad([raw([], { 0: 1 })], -1), undefined)
})
test('A pad without the standard layout is noticed when a button is pressed, not when an axis rests off centre', () => {
  const odd = { ...raw([1, -1, 0, 0]), mapping: '' }
  assert.ok(!strangePad([null, odd]))
  assert.ok(strangePad([null, { ...device(A), mapping: '' }]))
  assert.ok(strangePad([{ ...device(A), buttons: device(A).buttons.slice(0, 10) }]))
  assert.ok(!strangePad([{ ...device(A), mapping: '', connected: false }]))
  assert.ok(!strangePad([device(A)]))
})
test('Circular dead zone, independent triggers, diagonal speed cap and keyboard override', () => {
  assert.deepEqual(stick(0.1, 0.1), { x: 0, y: 0 })
  const v = stick(0.87, -0.87)
  near(Math.hypot(v.x, v.y), 1)
  near(v.x, -v.y)
  assert.ok(stick(0.4, 0).x > 0.08 && stick(0.4, 0).x < 0.3)
  near(pedal(0.05), 0)
  near(pedal(1), 1)
  const k = new PlayerKeys()
  k.x = 0.13
  k.z = 0.61
  k.repair = k.brake = true
  assert.ok(k.has('KeyW') && k.has('KeyD') && k.has('KeyT') && k.has('Space') && k.size)
  assert.deepEqual(direction(k), { x: 0.13, z: 0.61 })
  k.add('ArrowDown')
  assert.deepEqual(direction(k, true), { x: 0, z: -1 })
  assert.deepEqual(direction(k), { x: 0.13, z: 0.61 })
  k.clear()
  assert.equal(k.size, 0)
  assert.ok(!k.has('KeyT') && !k.has('Space'))
})
test('The closing broadcast uses skip controls until the game returns to the street', () => {
  const h = game()
  h.transmission = { ending: true }
  assert.equal(padMode(h), 'intro')
  h.transmission = undefined
  assert.equal(padMode(h), 'street')
})
test('Menu pauses instead of cancelling an activity at a workbench or on stage', () => {
  for (const activity of ['concert', 'shift']) {
    const g = game()
    const state = { time: 12, score: 3 }
    g.sim.life[activity] = state
    g.pause = () => {
      g.paused = true
    }
    const p = new Buttons()
    p.read(device(Menu), 100)
    assert.equal(padMode(g), 'modal')
    new Controller().play(g, p, 1 / 60)
    assert.ok(g.paused)
    assert.equal(g.sim.life[activity], state)
  }
})
test('The outer circuit finish card leaves the wheel, pedals and handbrake live', () => {
  const h = game()
  const g = h.sim
  g.driveFromGarage(venues.circuit.style, 'Sunset', 'circuit')
  const driver = new Controller()
  const p = new Buttons()
  const turn = raw([1, 0, 0, 0], { [LT]: 1, [X]: 1 })
  const drive = () => {
    p.read(turn, g.time * 1000)
    driver.play(h, p, 1 / 60)
    assert.equal(padMode(h), 'car')
    assert.equal(h.keys.x, 1)
    assert.equal(h.keys.z, -1)
    assert.equal(h.keys.brake, true)
  }
  drive()
  g.night.circuit.launched = true
  for (const gate of lapGates) {
    g.car.place(gate)
    Object.assign(g.state.car, gate)
    g.time += 4.13
    g.night.update(1 / 60)
  }
  assert.ok(g.night.result.won && g.night.canRetry)
  drive()
  g.night.quick = undefined
  assert.ok(!g.night.canRetry)
  drive()
})
test('Opening a menu while walking preserves its initial selection until a fresh input', () => {
  const p = new Buttons()
  const ahead = [0, -1, 0, 0]
  p.read(raw(ahead, { [Up]: 1 }), 0)
  p.suppress()
  p.read(raw(ahead), 15)
  assert.equal(p.arrow, '')
  assert.equal(p.movement.y, -1)
  p.read(raw(ahead), 750)
  assert.equal(p.arrow, '')
  p.read(raw(ahead, { [Down]: 1 }), 800)
  assert.equal(p.arrow, 'ArrowDown')
  p.read(raw(ahead), 830)
  assert.equal(p.arrow, '')
  p.read(raw(), 860)
  p.read(raw(ahead), 890)
  assert.equal(p.arrow, 'ArrowUp')
  p.clear()
  assert.ok(p.centered)
})
test('View taps, long holds and shortcuts are exclusive. Stick repeat has an initial delay.', () => {
  const p = new Buttons()
  p.read(device(View), 0)
  p.read(raw(), 140)
  assert.equal(p.map, true)
  p.read(device(RT), 150)
  p.read(device(RT, View), 160)
  p.read(device(RT), 210)
  assert.equal(p.map, true)
  p.read(raw(), 220)
  p.read(device(View), 240)
  p.read(device(View, A), 326)
  assert.ok(p.shortcuts && p.hit(A))
  p.read(device(View, A), 341)
  assert.ok(!p.hit(A))
  p.read(raw(), 360)
  assert.equal(p.map, false)
  p.read(device(View), 372)
  p.read(device(View, Left), 381)
  assert.ok(p.shortcuts && p.hit(Left))
  p.read(raw(), 390)
  assert.equal(p.map, false)
  p.read(device(View), 400)
  p.read(raw(), 950)
  assert.equal(p.map, false)
  for (const [now, arrow] of [
    [1000, 'ArrowDown'],
    [1250, ''],
    [1400, 'ArrowDown'],
    [1500, ''],
    [1535, 'ArrowDown'],
  ]) {
    p.read(raw([0.38, 0.83, 0, 0]), now)
    assert.equal(p.arrow, arrow)
  }
})
test('An analog step, a run and a precise diagonal evade use their real stick direction', () => {
  const h = game(),
    driver = new Controller(),
    p = new Buttons(),
    g = h.sim
  const motion = raw([0.33, -0.44, 0, 0])
  for (let i = 0; i < 48; i++) {
    p.read(motion, i * 16)
    driver.play(h, p, 1 / 60)
    g.step(h.keys, 1 / 60)
  }
  near(g.hero.speed, 4.1 * Math.hypot(p.movement.x, p.movement.y), 0.08)
  near(g.hero.x / -g.hero.z, 0.75, 0.03)
  const fast = raw([0, -1, 0, 0], { [LS]: 1 })
  for (let i = 0; i < 35; i++) {
    p.read(fast, 800 + i * 16)
    driver.play(h, p, 1 / 60)
    g.step(h.keys, 1 / 60)
  }
  assert.ok(g.hero.speed > 7)
  p.read(motion, 1510)
  driver.play(h, p, 1 / 60)
  g.action.evade(h.keys)
  near(g.action.dodgeYaw, g.viewYaw - Math.atan2(0.33, 0.44))
})
test('Leaving photo mode requires a fresh squeeze of each pedal, even below the digital threshold', () => {
  const p = new Buttons()
  p.read(raw(undefined, { [LT]: 0.26, [RT]: 1 }), 0)
  assert.ok(p.reverse > 0 && p.supply === 1)
  p.suppress()
  p.read(raw(undefined, { [LT]: 0.51, [RT]: 0.14 }), 16)
  assert.equal(p.reverse, 0)
  assert.equal(p.supply, 0)
  assert.ok(!p.centered && !p.hit(LT))
  p.read(raw(undefined, { [LT]: 0.05, [RT]: 0.14 }), 32)
  assert.ok(!p.centered)
  p.read(device(LT, RT), 48)
  assert.equal(p.reverse, 1)
  assert.equal(p.supply, 0)
  assert.ok(p.hit(LT) && !p.hit(RT))
  p.read(raw(), 64)
  assert.ok(p.centered)
  p.read(device(RT), 80)
  assert.equal(p.supply, 1)
})

test('Real car acceleration follows trigger pressure, with partial steering and a released handbrake', () => {
  function cross(pressure) {
    const h = game(),
      driver = new Controller(),
      p = new Buttons(),
      g = h.sim
    g.driveFromGarage(2)
    assert.equal(padMode(h), 'car')
    const drive = raw([0.43, 0, 0, 0], { [RT]: pressure })
    for (let i = 0; i < 150; i++) {
      p.read(drive, i * 16)
      driver.play(h, p, 1 / 60)
      g.step(h.keys, 1 / 60)
    }
    const before = g.speed
    assert.ok(!h.keys.brake)
    near(g.steer, stick(0.43, 0).x, 0.01)
    p.read(device(LT), 2600)
    driver.play(h, p, 1 / 60)
    for (let i = 0; i < 12; i++) g.step(h.keys, 1 / 60)
    assert.ok(g.speed < before)
    return before
  }
  const short = cross(0.41),
    full = cross(1)
  // On the floor the front wheels are at the limit of their grip.
  assert.ok(short > 2 && full > short * 1.4)
})
test('Held throttle cannot leak into a shot, controller release neutralises aim, trigger and guard', () => {
  const h = game(),
    driver = new Controller(),
    p = new Buttons(),
    g = h.sim
  g.action.equip(1)
  const cells = g.action.ammo
  p.read(device(RT), 0)
  p.suppress()
  p.read(device(RT), 16)
  driver.play(h, p, 1 / 60)
  assert.equal(g.action.ammo, cells)
  p.read(raw(), 32)
  driver.play(h, p, 1 / 60)
  p.read(device(LT, RT), 48)
  driver.play(h, p, 1 / 60)
  assert.equal(g.action.ammo, cells - 1)
  assert.ok(g.action.firing && g.action.holdAim)
  p.read(device(LT, LB), 64)
  driver.play(h, p, 1 / 60)
  assert.ok(!g.action.firing && g.action.guarding)
  driver.release()
  assert.ok(!g.action.firing && !g.action.guarding && !g.action.holdAim)
})
test('An armed parry offers a heavy counter on release without spending another cell', () => {
  const h = game(),
    driver = new Controller(),
    p = new Buttons(),
    g = h.sim,
    a = g.action
  const enemy = g.space.actor('inspector', { x: 0, z: -1.12, yaw: Math.PI })
  a.equip(2)
  const cells = a.ammo
  p.read(device(LB), 12)
  driver.play(h, p, 1 / 60)
  a.defend(20, enemy)
  assert.ok(a.riposte && !a.primaryFires)
  p.read(raw(), 26)
  driver.play(h, p, 1 / 60)
  assert.ok(a.primaryFires)
  p.read(device(RB), 45)
  driver.play(h, p, 1 / 60)
  for (let i = 0; i < 18; i++) g.step(h.keys, 1 / 60)
  assert.equal(a.feedback.result, 'Counter')
  assert.equal(a.ammo, cells)
  assert.equal(enemy.hp, 1)
})

test('A car collision, hard counter and scatter discharge play distinct pulses once each', async () => {
  const { Haptics, vibrations } = await import('../src/controller/haptics.ts')
  const h = game().sim,
    effects = []
  let reset = 0
  const pad = {
    async playEffect(type, params) {
      effects.push({ type, ...params })
    },
    async reset() {
      reset++
    },
  }
  const motor = new Haptics()
  h.driveFromGarage(10)
  motor.update(pad, h, 0)
  h.state.integrity -= 18
  motor.update(pad, h, 17)
  motor.update(pad, h, 24)
  h.action.feedback = { result: 'Counter', until: 1, at: { x: 1, y: 1, z: 1 } }
  motor.update(pad, h, 260)
  motor.update(pad, h, 293)
  h.action.weapon = 'scatter'
  h.action.nextShot = 2
  h.action.flash = 0.1
  motor.update(pad, h, 880)
  assert.equal(effects.length, 3)
  assert.ok(
    effects.every(
      (e) => e.type === 'dual-rumble' && e.strongMagnitude <= 1 && e.weakMagnitude <= 1 && e.duration < 160
    )
  )
  assert.equal(new Set(effects.map((e) => e.duration)).size, 3)
  const before = vibrations.on
  try {
    vibrations.on = false
    motor.update(pad, h, 890)
    motor.update(pad, h, 924)
    assert.equal(reset, 1)
  } finally {
    vibrations.on = before
  }
  motor.update(pad, h, 960)
  assert.equal(effects.length, 3)
})
test('Unsupported actuators stop getting requests after the first rejection', async () => {
  const { Haptics } = await import('../src/controller/haptics.ts')
  const h = game().sim,
    motor = new Haptics()
  let calls = 0
  const pad = {
    async playEffect() {
      calls++
      throw Error('unsupported')
    },
    reset() {
      throw Error('unsupported')
    },
  }
  for (let i = 0; i < 5; i++) {
    h.hero.hp -= 6
    motor.update(pad, h, 900 * i)
    await Promise.resolve()
  }
  motor.stop()
  assert.equal(calls, 1)
})

test('A reconnect with the old steering or a held confirm waits for complete neutral', () => {
  const p = new Buttons()
  const held = raw([0.24, -0.83, 0, 0], { [A]: 1, [LS]: 1 })
  p.read(held, 20)
  p.suppress()
  for (let i = 0; i < 20; i++) {
    p.read(held, 40 + i * 18)
    assert.equal(p.centered, false)
    assert.equal(p.hit(A), false)
  }
  p.read(raw([0, 0, 0.07, 0], { [A]: 1 }), 420)
  assert.equal(p.centered, false)
  p.read(raw([0, 0, 0.07, 0]), 430)
  assert.equal(p.centered, true)
  p.read(device(A), 470)
  assert.equal(p.hit(A), true)
})

test('The paper pointer anchors the chosen road while zooming, pans beyond the margin and resets', async () => {
  const { paperCursor, zoomMap, mapPoint } = await import('../src/cartography.ts')
  const map = {}
  const start = mapPoint(map, 0.5, 0.5)
  const { u, v } = paperCursor(map, 0.125, 0.093)
  const selected = mapPoint(map, u, v)
  zoomMap(map, 3, u, v)
  const after = mapPoint(map, u, v)
  near(after.x, selected.x)
  near(after.z, selected.z)
  const edge = paperCursor(map, 0.5, 0)
  assert.equal(edge.u, 0.979)
  const one = mapPoint(map, edge.u, edge.v)
  const two = paperCursor(map, 0.167, 0)
  assert.ok(mapPoint(map, two.u, two.v).x > one.x)
  assert.deepEqual(paperCursor(map, 0, 0, true), { u: 0.5, v: 0.5 })
  assert.deepEqual(mapPoint(map, 0.5, 0.5), start)
})
