import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import './radio.test.mjs'
import './tricolor.test.mjs'
import './metro.test.mjs'
import './peco.test.mjs'
import './family.test.mjs'
import './iron.test.mjs'
import './flare.test.mjs'
import './wings.test.mjs'
import './summer.test.mjs'
import './water.test.mjs'
import './menu.test.mjs'
import './mixer.test.mjs'
import { Announcer, ident } from '../../src/audio/broadcast.ts'
import { Score } from '../../src/audio/score.ts'
import { Dispatch } from '../../src/audio/dispatch.ts'
import { EquipmentSounds } from '../../src/audio/equipment.ts'
import { EngineMix } from '../../src/audio/engine-mix.ts'
import { engineHz, engineReading, fleet } from '../../src/audio/engines.ts'
import { Receiver, activitySound, dubbed, typewriter } from '../../src/audio/tape.ts'
import { Turbo } from '../../src/audio/turbo.ts'
import { tapes, jobs, coda } from '../../src/plan/districts.ts'
import { DaciaRally, vehicles } from '../../src/fleet.ts'

const json = (name) => JSON.parse(readFileSync(new URL('../../src/audio/' + name + '.json', import.meta.url)))
const clips = json('field')
const bulletins = json('bulletins')
const scripts = json('airwaves')
const duration = (key) => clips[key][1] / (clips[key][2] ?? 1)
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
    ['sport', { ...city, vehicle: 16 }, true, 12],
    ['russian', { ...city, vehicle: 17 }, true, 12],
    ['french', { ...city, vehicle: 18 }, true, 12],
    ['delegation', { ...city, vehicle: 19 }, true, 12],
    ['indicator', { ...city, vehicle: 20 }, true, 12],
    ['tractor', { ...city, vehicle: 21 }, true, 12],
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
    assert.ok(duration(clip) > 3 && duration(clip) < 8)
    heard.push(clip)
  }
  assert.deepEqual(heard.sort(), Object.keys(bulletins).sort())
})

test('the earned receiver switches between walking and driving, preserving the previous preset', () => {
  const radio = new Receiver()
  assert.equal(radio.cycle(0, true), 'Radio oprit')
  assert.equal(radio.station, 'Radio Plan')
  assert.equal(radio.mix(true, false), 'plan')
  assert.equal(radio.mix(false, false), 'city')
  assert.deepEqual(
    [1, 2, 3, 3.5, 3.75].map((t) => radio.cycle(t, false)),
    ['Ce Ne Enervează', 'Nocturna 94.7', 'Radio oprit', 'Radio Plan', 'Ce Ne Enervează']
  )
  radio.cycle(4, false)
  radio.unlock(5, true, true)
  assert.equal(radio.station, 'Radio 89,9')
  assert.equal(radio.mix(true, false), 'pirate')
  assert.equal(radio.mix(false, false), 'pirate')
  assert.equal(radio.mix(false, true), 'hora')
  assert.equal(radio.cycle(6, true), 'Radio oprit')
  assert.equal(radio.station, 'Nocturna 94.7')
  assert.equal(radio.mix(true, false), 'nocturne')
  assert.equal(radio.select(8), undefined)
  assert.equal(radio.cycle(9, false), 'Radio oprit')
  assert.equal(radio.mix(true, false), 'silent')
  assert.equal(radio.cycle(10, false), 'Radio 89,9')
  radio.unlock(11, false, false)
  assert.equal(radio.station, 'Radio oprit')
  assert.equal(radio.cycle(12, false), 'Radio Plan')
  assert.equal(radio.cycle(13, false), 'Ce Ne Enervează')
  assert.equal(radio.cycle(14, false, true), 'Radio Plan')
})

test('eight transmissions, five job tags and the intercepted warnings have playable recordings', () => {
  const radio = new Receiver()
  radio.unlock(0, true, true)
  assert.equal(radio.select(0.25), undefined)
  const heard = new Set()
  for (let i = 0; i < 8; i++) {
    const now = 1 + i * 24
    heard.add(radio.select(now))
    assert.equal(radio.select(now + 12), undefined)
  }
  assert.equal(heard.size, 8)
  assert.equal(radio.select(193), 'balcony')
  radio.unlock(194, false, false)
  const signatures = new Set()
  for (const [i, job] of [...jobs, 'tape'].entries()) {
    const now = 215 + 17 * i
    const events = []
    const f = {
      note: (wave, t, hz) => events.push([wave, hz]),
      burst: (t, hz) => events.push(['noise', hz]),
      shot: (clip) => {
        assert.ok(clips[clip])
        events.push([clip])
      },
    }
    activitySound(f, job, now)
    assert.ok(events.length)
    signatures.add(JSON.stringify(events))
    if (job === 'tape') continue
    radio.report(job, now)
    assert.equal(radio.select(now + 0.3), undefined)
    assert.equal(radio.select(now + 1), job)
    assert.equal(radio.select(now + 2), undefined)
    heard.add(job)
  }
  assert.equal(signatures.size, 6)
  radio.report('video', 400)
  assert.equal(radio.select(413), undefined)
  radio.report('power', 421)
  radio.reset()
  assert.equal(radio.select(422), undefined)
  for (const key of ['chase', 'left', 'right', 'pa0', 'pa1', 'pa2', 'pa3', 'pa4', 'pa5']) heard.add(key)
  assert.deepEqual([...heard].sort(), Object.keys(scripts).sort())
  for (const key of heard) assert.ok(duration(key) > 1 && duration(key) < 9, key)
  assert.match(scripts.left, /stânga/)
  assert.match(scripts.right, /dreapta/)
  assert.ok(Math.max(duration('left'), duration('right')) < 3.4)
})

test('every archive tape maps to a distinct dubbed cut and the bank has no overlapping regions', () => {
  assert.deepEqual(
    [...tapes, coda].map((tape) => 'vhs' + tape.n),
    [...dubbed]
  )
  for (const key of dubbed) {
    assert.ok(duration(key) > 5 && duration(key) < 20, key)
    assert.equal(clips[key][2], 0.5)
  }
  let end = 0
  for (const [key, [start, length, pitch = 1]] of Object.entries(clips)) {
    assert.ok(start > end && length > 0 && (pitch === 0.5 || pitch === 1), key)
    end = start + length
  }
})

test('the compressor builds under load and releases once per lift or upshift', () => {
  const releases = [],
    levels = []
  const ctx = { currentTime: 0 }
  const turbo = new Turbo(
    {
      ctx,
      loop(clip) {
        assert.equal(clip, 'spool')
        return (level) => levels.push(level)
      },
      shot(clip) {
        releases.push(clip)
      },
    },
    {}
  )
  function run(boost, load, frames, shift = false) {
    for (let i = 0; i < frames; i++) {
      ctx.currentTime += 1 / 60
      turbo.update(1 / 60, boost, 28, 4370, load, shift && i === 0)
    }
  }
  run(0, 1, 120)
  assert.equal(levels.length, 0)
  run(0.31, 1, 32)
  assert.ok(levels.at(-1) > 0.1)
  run(0.31, 1, 32, true)
  run(0.31, 0, 100)
  assert.deepEqual(releases, ['flutter', 'flutter'])
  assert.ok(levels.at(-1) < 0.0001)
  run(0, 1, 1)
  assert.equal(levels.at(-1), 0)
})

test('the typebar releases within 80 ms and the lever only sounds on a carriage return', () => {
  const events = []
  const recorder = {
    shot: (clip, t, level, pan, pitch, bus, duration) => events.push({ clip, end: t + duration }),
  }
  typewriter(recorder, 0, false)
  assert.deepEqual(
    events.map((e) => e.clip),
    ['fxKey']
  )
  assert.ok(events[0].end <= 0.08 && duration('fxKey') > events[0].end)
  events.length = 0
  typewriter(recorder, 0, true)
  assert.deepEqual(
    events.map((e) => e.clip),
    ['fxKey', 'fxLever']
  )
  assert.ok(events[1].end > 0.75 && events[1].end < 1 && duration('fxLever') > 0.9)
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

test('the news recording plays through the voice channel and resolves within the 1.5 s picture cut', () => {
  const voice = {}
  const events = []
  ident({ voice, shot: (key, at, level, pan, pitch, output) => events.push({ key, at, pitch, output }) }, 5)
  assert.deepEqual(events, [{ key: 'news', at: 5, pitch: 1, output: voice }])
  const length = json('score').news[1]
  assert.ok(length > 1.4 && length <= 1.5)
})

test('the score joins a single running station, makes space locally and follows heat without overriding off', () => {
  const cuts = json('score')
  const calls = []
  const f = {
    music: {},
    scoreReady: false,
    loop(key, bus, sync) {
      assert.equal(key, 'streets')
      assert.equal(bus, this.music)
      assert.equal(sync, true)
      return (level, pitch, pan, fade, name) => {
        if (level) assert.ok(cuts[name]?.[1] > 20, name)
        assert.ok(fade > 0.08 && pitch === 1 && pan === 0)
        calls.push({ level, name })
      }
    },
  }
  const score = new Score(f)
  score.update('city', 0)
  assert.equal(calls.length, 0)
  f.scoreReady = true
  score.update('city', 0)
  score.update('city', 0)
  assert.equal(calls.length, 1)
  assert.ok(calls[0].level > 0 && calls[0].name === 'streets')
  score.update('city', 1, 0.1)
  assert.ok(calls.at(-1).level < calls[0].level)
  score.update('city', 2, 0.4)
  assert.equal(calls.at(-1).level, 0)
  for (const [mix, heat, name] of [
    ['city', 3, 'pursuit'],
    ['avenue', 3, 'bulevard'],
    ['avenue', 4, 'pursuit'],
    ['nocturne', 1, 'nocturne'],
    ['pirate', 5, 'pirate'],
    ['hora', 5, 'hora'],
  ]) {
    score.update(mix, heat)
    assert.equal(calls.at(-1).name, name)
    assert.ok(calls.at(-1).level > 0)
  }
  score.update('silent', 5)
  assert.equal(calls.at(-1).level, 0)
})

test('every recording has one unambiguous bank and a guarded, nonempty cut', () => {
  const seen = new Set()
  for (const name of [
    'field',
    'plan',
    'recorder',
    'score',
    'story',
    'metro',
    'peco',
    'family',
    'shoppers',
    'tricolor',
    'nina',
    'summer',
    'shortwave',
    'mountain/pass',
  ]) {
    let end = 0
    for (const [clip, [at, length, pitch = 1]] of Object.entries(json(name))) {
      assert.ok(!seen.has(clip), clip)
      seen.add(clip)
      assert.ok(at > end && length > 0 && pitch > 0, name + '/' + clip)
      end = at + length
    }
  }
})

test('equipment plays only its own cut of the shared recording, with a unique source for each strike', () => {
  const buffer = {}
  const hits = []
  const f = {
    ready: true,
    ctx: {
      createBufferSource: () => ({
        connect() {},
        playbackRate: {},
        start(...args) {
          hits.push(args)
        },
      }),
      createStereoPanner: () => ({ connect() {}, pan: {} }),
    },
    bus: () => ({ gain: {} }),
    effect(clip) {
      assert.equal(clip, 'gear_ironHit')
      const [offset, duration] = clips[clip]
      return { buffer, offset, duration }
    },
  }
  const gear = new EquipmentSounds(f, () => assert.fail('recording available'), { ironHit: 0.6 })
  const a = gear.play('ironHit', 3, 1, 0, 0).source
  const b = gear.play('ironHit', 4, 1, 0, 0).source
  assert.notEqual(a, b)
  assert.equal(a.buffer, buffer)
  assert.equal(b.buffer, buffer)
  assert.deepEqual(hits, [
    [3, ...clips.gear_ironHit],
    [4, ...clips.gear_ironHit],
  ])
})

test('only active patrols can sound, nearest on each side, quieter during search and silent after escape', () => {
  const channels = []
  const dispatch = new Dispatch({
    ready: true,
    loop(clip) {
      const calls = []
      assert.equal(clip, channels.length % 2 ? 'sirenVan' : 'sirenCar')
      assert.ok(duration(clip) > 1)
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
  // The roof speaker has its own centred channel even with zero stars.
  scene.siren = 'cruiser'
  frame(0)
  assert.equal(channels.length, 3)
  assert.ok(channels[2][0].gain > 0 && !channels[2][0].pan)
  frame(3)
  assert.ok(channels[0].at(-1).gain > 0 && channels[1].at(-1).gain > 0)
  scene.siren = 'van'
  frame(0)
  assert.equal(channels[2].at(-1).gain, 0)
  assert.ok(channels[3][0].gain > 0 && !channels[3][0].pan)
  scene.siren = false
  frame(0)
  assert.equal(channels[3].at(-1).gain, 0)
})

function monitorEngine() {
  const voices = []
  const mix = new EngineMix((clip) => {
    const voice = { clip, gain: 0 }
    voices.push(voice)
    return (gain, rate, pan, fade, recording) => {
      voice.gain = gain
      voice.clip = recording ?? clip
    }
  })
  return { voices, mix }
}

test('each car has equal-power crossfades and reachable shifts over its speed range', () => {
  assert.equal(fleet.length, vehicles.length)
  for (const [style, profile] of fleet.entries()) {
    const { voices, mix } = monitorEngine()
    assert.equal(profile.shifts.length + 1, profile.gears.length)
    assert.ok(profile.layers.length >= 2 && clips[profile.passing])
    let previous = 0
    for (const key of profile.layers) {
      assert.ok(engineHz[key] > previous && clips[key]?.[1] > 0.9, key)
      previous = engineHz[key]
    }
    let gear = 0
    for (let speed = 0; speed < vehicles[style].top; speed += 0.1) {
      const state = engineReading(style, speed, 1, gear)
      assert.ok(state.rpm > 400 && state.rpm < 7000 && state.gear >= gear)
      mix.update(profile, state.hz, 1)
      const power = voices.reduce((sum, voice) => sum + voice.gain ** 2, 0)
      assert.ok(Math.abs(power - 1) < 1e-8, `style ${style} at ${speed} m/s`)
      assert.ok(voices.filter((voice) => voice.gain > 0).length <= 2)
      gear = state.gear
    }
    assert.equal(gear, profile.shifts.length)
    assert.equal(engineReading(style, -1, 0, gear).gear, 0)
  }
})

test('A.C.R. Dacia reaches the fifth high-rev recording and releases it on changing cars', () => {
  const { voices, mix } = monitorEngine()
  const rally = fleet[DaciaRally]
  const top = engineReading(DaciaRally, 42, 1, 4)
  mix.update(fleet[0], 80, 1)
  assert.equal(voices.length, 4)
  assert.equal(rally.layers.length, 5)
  assert.ok(top.hz > engineHz.sportRun)
  for (let i = 0; i < 2; i++) {
    mix.update(rally, top.hz, 0.85)
    assert.equal(voices.length, 5)
    assert.equal(voices[4].clip, 'sportRun')
    assert.deepEqual(
      voices.map((voice) => voice.gain),
      [0, 0, 0, 0, 0.85]
    )
    mix.update(fleet[0], 100, 1)
    assert.equal(voices[3].clip, 'high')
    assert.equal(voices[4].gain, 0)
  }
})
