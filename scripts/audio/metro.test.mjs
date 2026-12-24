import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Underground, turnstile } from '../../src/audio/metro.ts'
import { AradTrain } from '../../src/audio/metro-train.ts'
import { MetroPA } from '../../src/audio/metro-pa.ts'
import { trainWheelbase } from '../../src/city/metro/train-layout.ts'
import { Pocket } from '../../src/life/pocket.ts'
import { Metro } from '../../src/metro/journey.ts'
import { parcels } from '../../src/metro/lost.ts'
import { metroStops, platform } from '../../src/metro-stops.ts'

const asset = (name) => readFileSync(new URL('../../src/audio/' + name, import.meta.url))
const cuts = JSON.parse(asset('metro.json'))
const texts = JSON.parse(asset('metro-lines.json'))
const existing = { ...JSON.parse(asset('field.json')), ...JSON.parse(asset('plan.json')) }
const span = ([, seconds, rate = 1]) => seconds / rate

function field() {
  const events = [],
    loops = [],
    captions = []
  const param = (value = 0) => ({
    value,
    setTargetAtTime(v) {
      this.value = v
    },
  })
  const node = () => ({
    gain: param(),
    pan: param(),
    frequency: param(),
    Q: param(),
    delayTime: param(),
    connect() {},
  })
  const f = {
    game: node(),
    surface: node(),
    metroReady: true,
    ctx: { currentTime: 0, createBiquadFilter: node, createDelay: node, createStereoPanner: node },
    bus(_, v) {
      return { ...node(), gain: param(v) }
    },
    fader: node,
    prepareMetro() {},
    loop(clip) {
      assert(cuts[clip] || existing[clip], clip)
      const l = { clip, level: 0 }
      loops.push(l)
      return (level, rate = 1, pan = 0) => {
        if (!(level >= 0 && rate > 0 && Math.abs(pan) <= 1)) assert.fail(clip)
        Object.assign(l, { level, rate, pan })
      }
    },
    shot(clip, at, level, pan, rate, bus, limit = Infinity) {
      const cut = cuts[clip] ?? existing[clip]
      assert(cut, clip)
      assert(Number.isFinite(at) && level > 0 && rate > 0 && Math.abs(pan) <= 1, clip)
      if (!this.metroReady && cuts[clip]) return 0
      const length = Math.min(limit, span(cut) / rate)
      events.push({ clip, at, length, bus, level, pan })
      return length
    },
    burst(at, _, length, level, pan, bus) {
      events.push({ clip: 'noise', at, length, level, pan, bus })
    },
    note(_, at, frequency, length, level, pan, _g, _a, bus) {
      events.push({ clip: 'tone', at, length, level, frequency, pan, bus })
    },
  }
  const caption = (text, duration) => captions.push({ text, duration, at: f.ctx.currentTime })
  return { f, events, loops, captions, caption }
}

test('the M2 bank stays separate, padded and synchronized with stop names and the four owners', () => {
  let end = 0
  for (const [clip, cut] of Object.entries(cuts)) {
    assert.equal(existing[clip], undefined, clip)
    assert(cut[0] - end > 0.11 && cut[1] > 0.12, clip)
    assert.equal(cut[2], texts[clip] ? 0.5 : undefined, clip)
    end = cut[0] + cut[1]
  }
  for (const [i, stop] of metroStops.entries()) {
    assert.equal(texts['m2At' + i], 'Stația ' + stop.name + '.')
    assert.equal(texts['m2Next' + i], 'Urmează stația ' + stop.name + '.')
    const a = 'm2Owner' + i + 'A',
      b = 'm2Owner' + i + 'B'
    assert.equal(texts[a] + ' ' + texts[b], parcels[i].line)
    assert(span(cuts[a]) + span(cuts[b]) < 6)
  }
  for (const clip of ['m2Close', 'm2CloseB']) {
    assert.equal(texts[clip], 'Atenție, se închid ușile!')
    assert(span(cuts[clip]) < 2.5)
  }
  const bytes = asset('metro.mp3').length
  assert(Math.abs(bytes / 10000 - end) < 0.3 && bytes < 512 * 1024)
})

test('one conductor per train calls all three stops, including the forced exit at either end', () => {
  for (const [dir, fps] of [
    [1, 60],
    [-1, 6],
  ]) {
    const { f, events, captions, caption, loops } = field()
    const mixer = new Underground(f, caption)
    const silent = []
    const pa = new MetroPA((text, duration) => silent.push({ text, duration }))
    const savedStops = []
    const g = { pocket: new Pocket(), life: { quick: undefined }, save: () => savedStops.push(trip.station) }
    const start = dir === 1 ? 0 : 3
    const trip = new Metro(g, start, () => assert.fail('unexpected exit'))
    const keys = new Set()
    for (let frame = 0; frame < 115 * fps; frame++) {
      if (frame === 6 * fps) {
        trip.person.x = 2.3 * dir
        trip.person.z = 2.27 * dir
        trip.key('KeyE')
      }
      f.ctx.currentTime = frame / fps
      trip.step(keys, 1 / fps)
      const scene = trip.audio
      mixer.update(1 / fps, trip.walk, scene, trip.person, g.viewYaw)
      pa.update(
        scene,
        scene.trains.find((t) => t.aboard),
        0,
        trip.person,
        trip.time
      )
    }
    const expected = [dir === 1 ? 'm2Pipera' : 'm2Imgb']
    for (let i = 1; i <= 3; i++) {
      const station = start + i * dir
      expected.push(dir === 1 ? 'm2Close' : 'm2CloseB', 'm2Next' + station, 'm2At' + station)
    }
    assert.equal(trip.station, 3 - start)
    assert.deepEqual(savedStops, [start + dir, start + 2 * dir, start + 3 * dir])
    assert.equal(trip.aboard, undefined)
    assert.deepEqual(
      events.filter((e) => texts[e.clip]).map((e) => e.clip),
      expected
    )
    assert.deepEqual(
      captions.filter((e) => e.text).map((e) => e.text),
      expected.map((id) => texts[id])
    )
    assert.deepEqual(
      silent,
      captions.map(({ text, duration }) => ({ text, duration }))
    )
    assert.equal(f.surface.gain.value, 0)
    assert(events.some((e) => e.clip === 'm2Valve'))
    assert(events.some((e) => e.clip === 'm2Seal'))
    assert(events.some((e) => e.clip === 'm2Slide'))
    mixer.leave()
    assert.equal(f.surface.gain.value, 1)
    assert(loops.every((l) => !l.level))
  }
})

test('each wheel clears the platform once at the model’s actual axle spacing', () => {
  const { f, events, loops } = field()
  const stock = new AradTrain(f, f.game)
  const speed = 15
  const t = { speed, doors: 0, direction: 1 }
  for (let frame = 0; frame < 7 * 6; frame++) {
    f.ctx.currentTime = frame / 6
    stock.update(1 / 6, { ...t, offset: -53 + (speed * frame) / 6 }, 0, 0.6, 1, 0)
  }
  const hits = events.filter((e) => e.clip === 'm2Joint')
  assert.equal(hits.length, 16)
  assert(hits.every((e) => e.pan === 0.6))
  for (let i = 1; i < hits.length; i += 2)
    assert(Math.abs(hits[i].at - hits[i - 1].at - trainWheelbase / speed) < 1e-6)
  const motor = loops.find((l) => l.clip === 'm2Drive')
  const brake = loops.find((l) => l.clip === 'm2Brake')
  const previous = motor.rate
  stock.update(0.1, { ...t, offset: 51, speed: 4 }, 0, 0.6, 1, 0)
  assert(brake.level > 0 && motor.rate < previous)
  stock.stop()
  assert(loops.every((l) => !l.level))
})

test('jumping to a stop supersedes a moving announcement, and pausing does not repeat it', () => {
  const { f, captions, events, caption } = field()
  const pa = new MetroPA(caption, { f, room: f.game })
  const train = { direction: 1, aboard: true, offset: 0, doors: 0, speed: 22, next: 1 }
  const scene = { station: 0, trains: [train] }
  const update = () => pa.update(scene, train, 0, platform.waiting)
  update()
  const old = events.find((e) => e.clip === 'm2Next1')
  scene.station = 1
  Object.assign(train, { speed: 0, untilClose: 16, next: 2 })
  f.ctx.currentTime += 0.1
  update()
  assert.equal(old.bus.gain.value, 0)
  assert.equal(captions.at(-1).text, texts.m2At1)
  pa.pause()
  f.ctx.currentTime += 30
  update()
  assert.equal(captions.at(-1).text, '')
  assert.equal(events.filter((e) => e.clip === 'm2At1').length, 1)
})

test('skipping the wait after boarding closes retires the previous train’s warning', () => {
  const { f, events, captions, caption } = field()
  const pa = new MetroPA(caption, { f, room: f.game })
  const trip = new Metro({ pocket: new Pocket(), life: { quick: undefined } }, 0, () =>
    assert.fail('unexpected exit')
  )
  const update = () => pa.update(trip.audio, undefined, 0, trip.person)
  trip.trains[0].phase = 13.95
  update()
  const old = events.find((e) => e.clip === 'm2Close')
  assert.equal(old.bus.gain.value, 1)
  trip.step(new Set(), 1.25)
  f.ctx.currentTime += 1.25
  trip.key('Space')
  update()
  assert.equal(old.bus.gain.value, 0)
  assert.equal(captions.at(-1).text, '')
})

test('lost property uses new receipts only, pauses between sentences and stops at the exit', () => {
  for (let owner = 0; owner < parcels.length; owner++) {
    const { f, events, caption, captions } = field()
    const pa = new MetroPA(caption, { f, room: f.game })
    const station = parcels[owner].to
    const train = { direction: station === 3 ? -1 : 1, offset: 0, doors: 1, speed: 0 }
    const scene = { station, trains: [train], returned: (1 << owner) - 1 }
    const tick = (p) => pa.update(scene, undefined, 0, p)
    tick(platform.booth)
    assert.equal(events.length, 0)
    const a = 'm2Owner' + owner + 'A',
      b = 'm2Owner' + owner + 'B'
    const warning = station === 3 ? 'm2CloseB' : 'm2Close'
    const lead = span(cuts[warning]) + 0.58
    const due = lead + span(cuts[a]) + 0.86
    scene.returned |= 1 << owner
    for (let frame = 0; frame < 600; frame++) {
      const now = (f.ctx.currentTime = frame / 60)
      train.untilClose = due >= now ? due - now : undefined
      tick(platform.booth)
    }
    const heard = events.filter((e) => texts[e.clip])
    assert.deepEqual(
      heard.map((e) => e.clip),
      [a, warning, b]
    )
    assert(heard[0].at + heard[0].length <= heard[1].at)
    assert(heard[1].at + heard[1].length <= heard[2].at)
    assert.deepEqual(
      captions.filter((e) => e.text).map((e) => e.text),
      [texts[warning]]
    )
    pa.stop()
    tick(platform.booth)
    assert.equal(events.filter((e) => texts[e.clip]).length, 3)
    const other = { ...scene, returned: 0, trains: [] }
    pa.update(other, undefined, 0, platform.booth)
    scene.returned = 1 << owner
    pa.update(scene, undefined, 0, platform.booth)
    f.ctx.currentTime += 0.52
    tick(platform.booth)
    const repeated = events.filter((e) => e.clip === a)
    assert.equal(repeated.length, 2)
    assert.equal(repeated.at(-1).bus.gain.value, 1)
    tick(platform.stairs)
    assert.equal(repeated.at(-1).bus.gain.value, 0)
  }
})

test('the receipt settles before any owner speaks', () => {
  const { f, events, caption } = field()
  const mixer = new Underground(f, caption)
  mixer.receipt(0)
  assert.equal(events.filter((e) => e.clip === 'tone').length, 3)
  assert(events.some((e) => e.clip === 'paperFold'))
  assert(events.every((e) => e.bus === mixer.room && e.at + e.length <= 0.36))
})

test('the coin release spans the surface fade and the PA captions survive a missing sound bank', () => {
  const { f, events, caption, captions } = field()
  turnstile(f, 0)
  assert(events.every((ev) => ev.bus === f.game))
  assert.equal(events.filter((ev) => ev.clip === 'unlatch').length, 1)
  f.metroReady = false
  const pa = new MetroPA(caption, { f, room: f.game })
  const train = { direction: 1, doors: 1, untilClose: 2.05 }
  pa.update({ station: 1, trains: [train] }, undefined, 0, platform.waiting)
  assert.equal(captions[0].text, texts.m2Close)
  assert(captions[0].duration > 1)
  pa.stop()
  assert.equal(captions.at(-1).text, '')
})
