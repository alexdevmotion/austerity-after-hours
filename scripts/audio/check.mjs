import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Announcer, ident } from '../../src/audio/broadcast.ts'
import { Dispatch } from '../../src/audio/dispatch.ts'
import { engineHz, engineReading, fleet } from '../../src/audio/engines.ts'
import { vehicles } from '../../src/fleet.ts'

const json = (name) => JSON.parse(readFileSync(new URL('../../src/audio/' + name + '.json', import.meta.url)))
const clips = json('field')
const bulletins = json('bulletins')
const city = { player: { x: 0, z: 0 }, yaw: 0 }

test('all captions have separate recordings and deterministic context triggers', () => {
  const heard = []
  for (const [expected, scene, driving = false, speed = 0] of [
    ['queue', city],
    ['water', { player: { x: -290, z: 220 } }],
    ['train', { player: { x: -80, z: -310 } }],
    ['market', { player: { x: 220, z: 54 } }],
    ['protest', { player: { x: -210, z: -50 } }],
    ['parking', city, true],
    ['speeding', city, true, 28],
    ['runner', city, false, 6],
    ['municipal', { ...city, vehicle: 13 }, true, 12],
    ['lost', { ...city, vehicle: 11 }, true, 12],
    ['petition', city, true, 6],
    ['collision', { ...city, integrity: 78 }, true, 2],
  ]) {
    const pa = new Announcer()
    pa.defer(0)
    if (expected === 'petition') pa.horn(48.9)
    if (expected === 'collision') {
      pa.select(15, city, true, 10, 0)
      pa.select(16, scene, true, 8, 0)
    }
    const now = expected === 'collision' ? 18 : 50
    const clip = pa.select(now, scene, driving, speed, 0)
    assert.equal(clip, expected)
    assert.equal(pa.select(now + 7, scene, driving, speed, 0), undefined)
    assert.notEqual(pa.select(now + 55, scene, driving, speed, 0), clip)
    assert.ok(clips[clip][1] > 3 && clips[clip][1] < 8)
    heard.push(clip)
  }
  assert.deepEqual(heard.sort(), Object.keys(bulletins).sort())
})

test('a late reaction never displaces a priority address', () => {
  const pa = new Announcer()
  pa.defer(0)
  pa.horn(19)
  pa.discardReactions()
  assert.equal(pa.select(20, city, true, 8, 0), undefined)
  pa.horn(54)
  assert.equal(pa.select(55, city, true, 26, 4), 'pa4')
  pa.defer(57)
  assert.equal(pa.select(64, city, true, 26, 1), undefined)
})

test('broadcast bumper resolves within the 1.5 second picture cut without samples', () => {
  const ends = []
  ident(
    {
      note: (_, start, hz, duration) => ends.push(start + duration),
      burst: (start, hz, duration) => ends.push(start + duration),
    },
    0
  )
  assert.ok(Math.max(...ends) > 1.4 && Math.max(...ends) <= 1.5)
})

test('only active patrols can sound, nearest on each side, quieter during search and silent after escape', () => {
  const channels = []
  const dispatch = new Dispatch({
    ctx: {
      createBuffer(_, length) {
        const samples = new Float32Array(length)
        return { getChannelData: () => samples }
      },
    },
    loop(buffer) {
      const calls = []
      const pcm = buffer.getChannelData(0)
      assert.equal(pcm[0], 0)
      assert.equal(Math.abs(pcm.at(-1)), 0)
      assert.ok(pcm.some((v) => v > 0.4) && pcm.every((v) => Math.abs(v) <= 1))
      channels.push(calls)
      return (gain, rate, pan) => calls.push({ gain, rate, pan })
    },
  })
  const car = { kind: 'car', style: 8, x: -9, z: 0, speed: 10, reserved: true }
  const scene = { ...city, traffic: [car], searching: false }
  const frame = (stars) => dispatch.update(0.1, scene, stars, 1, (unit) => Math.sign(unit.x))
  frame(2)
  assert.equal(channels.length, 0)
  scene.patrols = [
    car,
    { ...car, x: 3, hp: 0 },
    { ...car, x: 5, active: false },
    { ...car, x: 14 },
    { ...car, x: 3, kind: 'inspector' },
    { ...car, x: 8, kind: 'van' },
  ]
  frame(2)
  assert.equal(channels.length, 1)
  assert.equal(channels[0][0].pan, -1)
  car.x = -7
  frame(3)
  assert.equal(channels.length, 2)
  assert.ok(channels[0][1].rate > 1)
  assert.equal(channels[1][0].pan, 1)
  scene.searching = true
  frame(3)
  for (const calls of channels) assert.ok(Math.abs(calls.at(-1).gain / calls.at(-2).gain - 0.28) < 0.001)
  frame(0)
  for (const calls of channels) assert.equal(calls.at(-1).gain, 0)
})

test('each car has ordered crossfade frequencies and reachable shifts over its speed range', () => {
  assert.equal(fleet.length, vehicles.length)
  for (const [style, profile] of fleet.entries()) {
    assert.equal(profile.shifts.length + 1, profile.gears.length)
    assert.ok(profile.layers.length <= 4 && clips[profile.passing])
    let previous = 0
    for (const key of profile.layers) {
      assert.ok(engineHz[key] > previous && clips[key]?.[1] > 0.9, key)
      previous = engineHz[key]
    }
    let gear = 0
    for (let speed = 0; speed < vehicles[style].top; speed += 0.1) {
      const state = engineReading(style, speed, 1, gear)
      assert.ok(state.rpm > 400 && state.rpm < 7000 && state.gear >= gear)
      gear = state.gear
    }
    assert.equal(gear, profile.shifts.length)
    assert.equal(engineReading(style, -1, 0, gear).gear, 0)
  }
})
