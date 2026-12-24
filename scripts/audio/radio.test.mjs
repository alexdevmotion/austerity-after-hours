import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { beats, onAir, reports, storyBeat } from '../../src/story.ts'
import test from 'node:test'
import { Wireless } from '../../src/life/wireless.ts'
import { Gloria } from '../../src/audio/wireless.ts'
import { RadioPlan } from '../../src/audio/program.ts'
import { Neighbours } from '../../src/audio/dialogue.ts'
import { bottleTake } from '../../src/audio/bottles.ts'
import { equipmentRate } from '../../src/audio/equipment.ts'
import { Bottles } from '../../src/life/bottles.ts'
import { queueEnglish, queueReply, queueScript } from '../../src/audio/queue-lines.ts'
import { Receiver } from '../../src/audio/tape.ts'
import { Neighbourhood } from '../../src/audio/neighbourhood.ts'
import { CharacterMusic, streetCue } from '../../src/audio/signatures.ts'
import { eveningFlight } from '../../src/outer.ts'
import { linePlace, soundPlaces, stations } from '../../src/life/places.ts'
import { Home, programmeDuration, programmeMinutes, programmeStart } from '../../src/life/home.ts'
import { kiosks } from '../../src/world.ts'

const json = (name) => JSON.parse(readFileSync(new URL('../../src/audio/' + name + '.json', import.meta.url)))
const tracks = json('plan'),
  extras = { ...json('tricolor'), ...json('shortwave'), ...json('nina'), ...json('story') },
  shoppers = json('shoppers'),
  voices = json('voices'),
  bank = json('field')

function studio() {
  const events = []
  const loops = {}
  const param = () => ({
    value: 0,
    setTargetAtTime(v) {
      this.value = v
    },
  })
  const node = () => ({ gain: param(), pan: param(), Q: param(), frequency: param(), connect() {} })
  return {
    ctx: { currentTime: 0, createStereoPanner: node, createBiquadFilter: node },
    radioReady: true,
    shoppersReady: true,
    storyReady: true,
    ready: true,
    bus: node,
    fader: node,
    background: node(),
    events,
    loops,
    loop: (key) => (level, rate, pan) => {
      loops[key] = { level, rate, pan }
    },
    shot(key, at, level, pan, rate, _, duration = Infinity, sources, offset = 0) {
      const cut = tracks[key] ?? bank[key] ?? shoppers[key] ?? extras[key]
      assert.ok(cut, key)
      const length = Math.min(duration, (cut[1] / (cut[2] ?? 1) - offset) / rate)
      assert.ok(length > 0 && level > 0 && at >= 0 && Math.abs(pan) <= 1, key)
      const entry = { key, at, level, pan, rate, length, offset }
      events.push(entry)
      sources?.push({
        stop: (t) => {
          entry.stop = t
        },
      })
      return length
    },
    note(wave, at, hz) {
      events.push({ key: wave, at, hz })
    },
    burst(at, hz) {
      events.push({ key: 'noise', at, hz })
    },
  }
}
function clock(f, time) {
  f.ctx.currentTime = time
}

test('Radio Plan and the city use distinct, padded cuts and exact Romanian captions', () => {
  let end = 0
  for (const [key, [start, length]] of Object.entries(tracks)) {
    assert.equal(bank[key], undefined, key)
    assert.ok(start - end > 0.1 && length > 0.2 && length < 90, key)
    end = start + length
  }
  assert.equal(Object.keys(voices).length, 63)
  for (const [key, words] of Object.entries(voices)) {
    const length = tracks[key][1] / (tracks[key][2] ?? 1)
    assert.ok(length > 1 && length < 10 && words.length >= 15, key)
  }
  // 80 kbit/s constant bitrate with at most a few MP3 frames of encoder padding.
  const bytes = readFileSync(new URL('../../src/audio/plan.mp3', import.meta.url)).length
  assert.ok(Math.abs(bytes / 10000 - end) < 0.3)
  assert.ok(tracks.march[1] + tracks.pop[1] + tracks.folk[1] + tracks.anthem[1] > 262)
})

test('spoken lines match the actual queue and shop texts and fit between customers', () => {
  const source = (name) => readFileSync(new URL('../../src/life/' + name + '.ts', import.meta.url), 'utf8')
  const queue = source('queue')
  const counters = source('counters')
  const visits = source('life')
  const guests = source('places')
  const home = source('home')
  const interval = Number(queue.match(/ration:\s*([0-9.]+)/)[1])
  const chatter = Array.from(queue.matchAll(/['"]((?:Rodica|Tanti Mioara|Doina)\|[^'"\n]+)['"]/g), (s) => s[1])
  assert.equal(chatter.length, 10)
  for (const [i, line] of chatter.entries()) {
    const key = 'line' + i
    assert.equal(voices[key], line)
    const duration = tracks[key][1] / tracks[key][2]
    assert.ok(duration < (i === 8 ? 6.6 : interval - 0.15), key)
  }
  for (const [clip, text] of Object.entries(voices)) {
    const [speaker, words] = text.split('|')
    if (clip.startsWith('shop')) assert.ok(counters.includes(speaker) && counters.includes(words), clip)
    if (clip.startsWith('visit')) assert.ok(visits.includes(text), clip)
    if (clip.startsWith('guest')) assert.ok(guests.includes(speaker) && guests.includes(words), clip)
    if (clip.startsWith('apt')) assert.ok(home.includes(speaker) && home.includes(words), clip)
  }
  assert.ok(tracks.aptThanks[1] / tracks.aptThanks[2] < 6.6)
})

test('Doina answers the landline with the actual milk and fruit stock, and Anica recognises supper', () => {
  const names = new Set()
  for (const ration of [false, true])
    for (const fruit of [false, true]) {
      const f = studio()
      const locals = new Neighbours(f, voices)
      const book = { ration, fruit, packed: false }
      const house = new Home({ g: { state: {}, pocket: { book } } })
      const { speaker, text: counter } = house.form('phone')
      assert.equal(locals.update({ speaker, counter }, false), true)
      names.add(f.events.at(-1).key)
      assert.equal(f.events[0].key, 'fxPhoneDown')
      locals.update(undefined, false)
      assert.equal(f.events.at(-1).key, 'fxPhoneDown')
      assert.ok(f.events[0].rate > f.events.at(-1).rate)
      for (const packed of [false, true]) {
        book.packed = packed
        const greet = house.form('neighbour')
        assert.equal(locals.update({ speaker: greet.speaker, counter: greet.text }, false), true)
        assert.equal(f.events.at(-1).key, packed ? 'aptStairs' : 'aptDark')
      }
    }
  assert.equal(names.size, 4)
})

test('both endings, all story beats, tower cuts and alerts have matching takes within the subtitle window', () => {
  const spoken = json('story-lines')
  const cuts = json('story')
  const lines = [
    ...Object.values(beats).map(({ line }) => line),
    storyBeat('free', 'block').line,
    ...onAir.map(([, line]) => line),
    ...reports,
    'Mara|Am strâns bani de amendă. Hai, Ilie, încă o dată!',
  ]
  assert.deepEqual(Object.values(spoken).sort(), lines.sort())
  assert.deepEqual(Object.keys(cuts), Object.keys(spoken))
  let end = 0
  for (const [key, line] of Object.entries(spoken)) {
    const [at, duration] = cuts[key]
    assert.ok(at - end > 0.1 && duration > 1 && duration <= (key.startsWith('storyAir') ? 5.85 : 6.36), key)
    end = at + duration
    const f = studio()
    const booth = new Neighbours(f, voices)
    const scene = { line, speaker: line.split('|')[0] }
    f.radioReady = false
    assert.equal(booth.update(scene, true), false)
    assert.equal(booth.update(scene, false), true)
    // A reply lets the sting before it ring out. The opening, a new wanted star and the ending speak at once.
    const pause = key === 'storyRetry' ? 1.1 : /^story(Brief|Air|Heat|Free|Block)/.test(key) ? 0 : 0.7
    assert.equal(f.events.length, pause ? 0 : 1, key)
    clock(f, pause)
    assert.equal(booth.update(scene, false), true)
    assert.equal(f.events.at(-1).key, key)
    assert.equal(booth.talking, true)
    assert.ok(pause + duration < 7.4, key + ' outlasts its subtitle')
    clock(f, pause + duration + 0.03)
    assert.equal(booth.update(scene, false), false)
    assert.equal(booth.update(scene, false), false)
    assert.equal(f.events.length, 1)
  }
  const bytes = readFileSync(new URL('../../src/audio/story.mp3', import.meta.url)).length
  assert.ok(Math.abs(bytes / 10000 - end) < 0.3)
})

test('a neighbour speaks once per turn and a new turn retires the previous source immediately', () => {
  const f = studio()
  const locals = new Neighbours(f, voices)
  const scene = { speaker: 'Tanti Mioara', line: voices.line0 }
  f.radioReady = false
  assert.equal(locals.update(scene, false), false)
  f.radioReady = true
  assert.equal(locals.update(scene, false), true)
  clock(f, 0.6)
  locals.update(scene, false)
  assert.equal(f.events.length, 1)
  assert.ok(f.background.gain.value < 0.7)
  clock(f, 1.21)
  const next = { speaker: 'Rodica', line: voices.line1 }
  assert.equal(locals.update(next, false), true)
  assert.equal(f.events[0].stop, 1.35)
  assert.equal(f.events.at(-1).key, 'line1')
  assert.equal(f.events.at(-1).offset, 0)
  clock(f, 3.68)
  assert.equal(locals.update(next, false), false)
  assert.equal(f.background.gain.value, 1)
  assert.equal(locals.update(next, false), false)
  assert.equal(f.events.length, 2)
})

test('counter recordings require the named speaker and resume through interruption at the audible position', () => {
  const f = studio()
  const locals = new Neighbours(f, voices)
  const [speaker, counter] = voices.shopWelcome.split('|')
  const scene = { speaker, counter, line: voices.line0 }
  assert.equal(locals.update({ ...scene, speaker: 'Geta' }, false), false)
  assert.equal(locals.update({ ...scene, counter: counter + '!' }, false), false)
  assert.equal(locals.update(scene, false), true)
  clock(f, 3.008)
  assert.equal(locals.update(scene, true), false)
  assert.equal(f.background.gain.value, 1)
  clock(f, 9.1)
  assert.equal(locals.update(scene, false), true)
  assert.equal(f.events.length, 2)
  assert.equal(f.events[1].offset, 3)
  assert.equal(f.events[1].length, f.events[0].length - 3)
  assert.equal(locals.update(undefined, false), false)
  assert.ok(f.events[1].stop < 9.3)
  assert.equal(f.background.gain.value, 1)
})

test('Nina loads at her counter only, cancels cleanly and never speaks after a late download', () => {
  const f = studio()
  f.radioReady = false
  f.ninaReady = false
  let loads = 0
  f.prepareNina = () => loads++
  const locals = new Neighbours(f, voices)
  const bottles = new Bottles({ g: { player: { x: 0, z: 0 }, pocket: { book: { empties: 6, collected: 0 } } } })
  const { speaker, text: counter } = bottles.form(true)
  const scene = { speaker, counter }
  assert.equal(json('nina-lines').shopReturns, speaker + '|' + counter)
  assert.equal(locals.update({ counter: bottles.form(false).text }, false), false)
  assert.equal(locals.update({ speaker: 'Irina', counter }, false), false)
  assert.equal(locals.update({ speaker, counter: counter + '!' }, false), false)
  assert.equal(locals.update(scene, true), false)
  assert.equal(loads, 0)
  for (let i = 0; i < 10; i++) assert.equal(locals.update(scene, false), false)
  assert.equal(loads, 1)
  clock(f, 1.4)
  f.ninaReady = true
  assert.equal(locals.update(scene, false), false)
  locals.update(undefined, false)
  assert.equal(locals.update(undefined, false), false)
  assert.equal(f.events.length, 0)
  clock(f, 2)
  assert.ok(locals.update(scene, false))
  assert.equal(f.events[0].key, 'shopReturns')
  assert(f.events[0].length > 4 && f.events[0].length < 5.5)
  clock(f, 2.8)
  locals.pause()
  assert.equal(f.background.gain.value, 1)
  clock(f, 6)
  assert.ok(locals.update(scene, false))
  assert(Math.abs(f.events[1].offset - 0.792) < 0.001)
  assert.equal(locals.update(undefined, false), false)
  assert.ok(f.events[1].stop < 6.2)
  assert.equal(f.background.gain.value, 1)
  assert.ok(readFileSync(new URL('../../src/audio/nina.mp3', import.meta.url)).length < 32 * 1024)
})

test('glass rings in a short cluster on pickup, with a second coin attack at the window', () => {
  const pickup = bottleTake('bottles')
  const paid = bottleTake('returns')
  const rms = (x, a, b) => {
    const span = x.subarray(Math.round(a * equipmentRate), Math.round(b * equipmentRate))
    return Math.sqrt(span.reduce((sum, n) => sum + n * n, 0) / span.length)
  }
  for (const x of [pickup, paid]) {
    assert.ok(x.every((n) => Number.isFinite(n) && Math.abs(n) < 1))
    assert.equal(Math.abs(x[0]) + Math.abs(x.at(-1)), 0)
  }
  assert.ok(rms(pickup, 0.04, 0.29) > 10 * rms(pickup, 0.48, 0.58))
  assert.ok(rms(paid, 0.52, 0.68) > 3 * rms(paid, 0.47, 0.52))
  assert.ok(rms(paid, 0.52, 0.68) > 8 * rms(pickup, 0.52, 0.68))
})

test('one programme head survives the shop, car, mute and map and announces each song once', () => {
  const f = studio()
  const plan = new RadioPlan(f)
  f.radioReady = false
  plan.update('dashboard')
  assert.equal(f.events.length, 0)
  f.radioReady = true
  plan.update(undefined, { level: 0.17, pan: -0.5 })
  clock(f, 1)
  assert.equal(plan.link(), undefined)
  plan.update('dashboard')
  assert.equal(plan.link(), 'marchLink')
  assert.equal(plan.link(), undefined)
  assert.equal(f.events.length, 1)
  clock(f, 2.1)
  plan.pause()
  assert.ok(f.events[0].stop < 2.3)
  clock(f, 11)
  plan.update('dashboard')
  assert.ok(Math.abs(f.events[1].offset - 2.092) < 0.001)
  assert.equal(plan.link(), undefined)
  clock(f, 18)
  assert.equal(plan.next(), 'Ultimul tramvai')
  plan.update('dashboard')
  clock(f, 19)
  assert.equal(plan.link(), 'popLink')
  clock(f, 100)
  plan.update('dashboard')
  clock(f, 101)
  assert.equal(plan.link(), 'folkLink')
  assert.deepEqual(
    f.events.map((e) => e.key),
    ['march', 'march', 'pop', 'folk']
  )
  clock(f, 170)
  plan.update('dashboard')
  assert.equal(plan.title, 'Planul la difuzor')
  assert.equal(plan.link(), 'anthemLink')
  assert.equal(plan.verse(), undefined)
  clock(f, 178.1)
  assert.match(plan.verse().text, /uzină/)
  clock(f, 186.1)
  assert.match(plan.verse().text, /lumina/)
  const left = plan.verse().seconds
  plan.pause()
  assert.equal(plan.verse(), undefined)
  clock(f, 188)
  plan.update('portable')
  assert.ok(Math.abs(plan.verse().seconds - left) < 0.01)
  clock(f, 198)
  assert.match(plan.verse().text, /crește-n difuzor/)
  clock(f, 210)
  plan.update('dashboard')
  assert.equal(plan.verse(), undefined)
  assert.equal(plan.title, 'Marșul schimbului doi')
  clock(f, 214)
  assert.equal(plan.link(), undefined)
})

test('Unirea portable uses one head and yields to the car preset, pirate station and party', () => {
  const receiver = new Receiver()
  receiver.cycle(0, false)
  assert.equal(receiver.mix(true, false, true), 'avenue')
  assert.equal(receiver.mix(false, false), 'city')
  assert.equal(receiver.mix(false, false, true), 'plan')
  assert.equal(receiver.mix(false, true, true), 'hora')
  receiver.unlock(1, true, true)
  assert.equal(receiver.mix(false, false, true), 'pirate')
  receiver.cycle(2, true)
  assert.equal(receiver.mix(false, false, true), 'plan')
  assert.equal(receiver.mix(true, false, true), 'avenue')
  const f = studio()
  const plan = new RadioPlan(f)
  plan.update('portable')
  assert.equal(plan.link(), 'marchLink')
  clock(f, 2)
  plan.update('dashboard')
  clock(f, 3)
  plan.update('portable')
  assert.equal(plan.link(), undefined)
  assert.equal(f.events.length, 1)
  plan.pause()
  clock(f, 12)
  plan.update('portable')
  assert.ok(Math.abs(f.events[1].offset - 2.992) < 0.001)
})

test('the portable set stays in time on the stairs and yields to the metro PA', () => {
  const f = studio()
  const plan = new RadioPlan(f)
  plan.update('portable')
  clock(f, 2)
  plan.update('underground')
  const station = plan.train.gain.value
  assert.ok(station > 0)
  assert.equal(plan.box.gain.value, 0)
  assert.equal(plan.dashboard.gain.value, 0)
  clock(f, 7)
  plan.update('underground', undefined, undefined, true)
  assert.ok(plan.train.gain.value < station / 2)
  clock(f, 10)
  plan.update('underground')
  assert.equal(plan.train.gain.value, station)
  clock(f, 14)
  plan.update('portable')
  assert.equal(plan.train.gain.value, 0)
  assert.ok(plan.box.gain.value > 0)
  assert.equal(f.events.length, 1)
  assert.equal(f.events[0].stop, undefined)
})

test('the opening catches up after decoder startup and cuts out on skip', () => {
  const f = studio(),
    plan = new RadioPlan(f)
  clock(f, 1.94)
  plan.update(undefined, undefined, 1.94)
  clock(f, 2.1)
  plan.update(undefined, undefined, 2.1)
  clock(f, 2.2)
  plan.update(undefined)
  assert.equal(f.events.length, 1)
  assert.equal(f.events[0].key, 'rooftops')
  assert.equal(f.events[0].offset, 1.94)
  assert.ok(f.events[0].stop < 2.4)
})

test('a cold garage start can schedule its dedication before the first long render', () => {
  const f = studio(),
    plan = new RadioPlan(f)
  plan.update('dashboard')
  assert.equal(plan.link(), 'marchLink')
  clock(f, 16)
  plan.update('dashboard')
  assert.equal(plan.link(), undefined)
  assert.equal(f.events.length, 1)
})

test('the kitchen TV follows the evening schedule, loses power and leaves a battery receiver alone', () => {
  const f = studio()
  const street = new Neighbourhood(f)
  const scene = {
    player: { x: 591, z: 5 },
    yaw: 0,
    flat: true,
    tv: true,
    tvHour: 18.97,
    indoors: true,
    places: soundPlaces,
  }
  const update = (time, portable = false) => {
    clock(f, time)
    const speaker = street.update(1 / 60, time, scene, false, !portable, 0)
    assert.equal(speaker, undefined)
    assert.equal(f.loops.chatter.level, 0)
    return street.select()?.clip
  }
  assert.equal(update(0), undefined)
  assert.ok(f.loops.receiver.level > 0 && f.loops.kitchen.level > 0)
  assert.equal(update(2), undefined)
  scene.tvHour = 19
  assert.equal(update(3), 'tvJournal')
  assert.equal(update(16), undefined)
  scene.tvHour = 19 + 39 / 60
  assert.equal(update(16.1), 'tvReport')
  scene.tvHour = 20 + 32 / 60
  assert.equal(update(16.2, true), undefined)
  assert.equal(street.source, undefined)
  assert.equal(update(16.3), 'tvSavings')
  scene.blackout = true
  scene.tvHour = 20 + 39 / 60
  assert.equal(update(17), undefined)
  assert.equal(f.loops.receiver.level, 0)
  assert.equal(f.loops.kitchen.level, 0)
  assert.equal(street.source, undefined)
  scene.blackout = false
  scene.tvHour = 20 + 51 / 60
  assert.equal(update(18), undefined)
  assert.equal(update(20), undefined)
  scene.tvHour = 20 + 55 / 60
  assert.equal(update(48), 'tvNight')
  scene.tvHour = 21.7
  assert.equal(update(68), 'tvWeather')
  scene.tvHour = 21 + 53 / 60
  assert.equal(update(88), 'tvClose')
  scene.tvHour = 22.01
  assert.equal(update(109), undefined)
  assert.equal(street.source, undefined)
  scene.flat = false
  street.update(1 / 60, 110, scene, false, true, 0)
  assert.equal(f.loops.receiver.level, 0)
  assert.equal(f.loops.kitchen.level, 0)
})

test('the aerial controls hiss and every picture change selects the matching broadcast', () => {
  const f = studio()
  const house = new Home({ hour: programmeStart })
  const street = new Neighbourhood(f)
  house.power = true
  const update = (t) => {
    clock(f, t)
    street.update(
      1 / 60,
      t,
      {
        player: stations.television,
        yaw: 0,
        flat: true,
        indoors: true,
        tv: true,
        tvHour: house.life.hour,
        tvSignal: house.signal,
        blackout: house.blackout,
      },
      false,
      true,
      0
    )
    return street.select()?.clip
  }
  assert.equal(update(0), undefined)
  const staticLevel = f.loops.receiver.level
  house.dial = 6
  assert.equal(update(1), undefined)
  assert.ok(f.loops.receiver.level < staticLevel)
  house.dial = 7
  const links = ['tvJournal', 'tvReport', 'tvSavings', 'tvNight', 'tvWeather', 'tvClose']
  for (const [i, min] of programmeMinutes.entries()) {
    house.life.hour = programmeStart + min / 60
    assert.equal(update(2 + i * 0.6), links[i])
    assert.equal(street.telecast, links[house.segment])
  }
  house.life.hour = programmeStart + programmeDuration / 60
  assert.equal(update(7), undefined)
  assert.equal(street.telecast, undefined)
})

test('village bells, hens and two dogs occupy different positions and give way to dialogue', () => {
  const f = studio(),
    street = new Neighbourhood(f)
  const scene = { player: { x: 304, z: 1010 }, yaw: 0, places: soundPlaces }
  const update = (t) => {
    clock(f, t)
    street.update(1 / 60, t, scene, false, true, 0)
  }
  const count = (clip) => f.events.filter((e) => e.key === clip)
  update(0)
  assert.equal(count('dogYard').length, 1)
  assert.equal(count('dogReply').length, 1)
  assert.ok(count('dogReply')[0].at > count('dogYard')[0].at)
  scene.player = { x: 316, z: 1022 }
  update(2.4)
  assert.equal(count('hens').length + count('cluck').length, 1)
  assert.ok(f.events.find((e) => e.key === 'hens' || e.key === 'cluck').pan > 0)
  scene.dialogue = true
  update(4)
  assert.equal(count('belfry').length, 0)
  scene.dialogue = false
  update(4.2)
  assert.ok(count('belfry')[0].pan < 0)
  scene.yaw = Math.PI
  update(6)
  assert.ok(count('belfry')[1].pan > 0)
  assert.equal(count('dogYard').length, 1)
})

test('colind stays by the church and resumes from the same vowel after a map or radio interruption', () => {
  const f = studio()
  const street = new Neighbourhood(f)
  const scene = { player: { x: 268, z: 1053 }, yaw: 0 }
  const update = (t, radio = false) => {
    clock(f, t)
    street.update(1 / 60, t, scene, false, !radio, 0)
  }
  const singing = () => f.events.filter((e) => e.key === 'colind')
  update(0)
  assert.ok(street.music > 0.22)
  assert.equal(singing().length, 1)
  update(1.81)
  street.pause()
  update(8.7)
  assert.ok(Math.abs(singing()[1].offset - 1.802) < 0.001)
  update(10, true)
  assert.equal(street.music, 0)
  update(12)
  assert.ok(Math.abs(singing()[2].offset - 3.094) < 0.001)
  update(39)
  assert.equal(street.music, 0)
  update(53)
  assert.equal(singing().length, 3)
  scene.player = stations.press
  update(140)
  assert.equal(singing().length, 3)
  assert.equal(street.quietZone, false)
})

test('press follows the visible ram and waits at rest, inspection sends a rejected part into the tray', () => {
  const f = studio(),
    street = new Neighbourhood(f)
  const scene = { player: stations.press, yaw: 0, places: soundPlaces, indoors: true }
  const update = (t) => {
    clock(f, t)
    street.update(1 / 60, t, scene, false, true, 0)
  }
  const count = (clip) => f.events.filter((e) => e.key === clip).length
  update(0.5)
  assert.equal(count('bang'), 0)
  update(0.88)
  update(0.95)
  assert.equal(count('bang'), 1)
  scene.shift = { line: 'press', progress: 0 }
  update(2)
  update(3.61)
  assert.equal(count('bang'), 1)
  scene.shift.verdict = 'stamp'
  scene.shift.progress = 0.37
  update(3.87)
  assert.equal(count('bang'), 2)
  scene.player = stations.inspection
  scene.shift = { line: 'inspection', progress: 0, verdict: 'return' }
  update(4.1)
  scene.shift.progress = 0.71
  update(4.6)
  assert.equal(count('bump'), 1)
})

test('shop conversations follow the listener, respect cooldown and switch to supper after Ignat', () => {
  const f = studio(),
    scene = { player: linePlace('ration', 5), yaw: 0, places: soundPlaces }
  const street = new Neighbourhood(f)
  const update = (driving = false) => street.update(1 / 60, 0, scene, driving, !driving, 0)
  const speaker = update()
  assert.ok(speaker.level > 0 && f.loops.chatter.level > 0)
  assert.equal(street.select(), undefined)
  clock(f, 2)
  assert.equal(street.select(), undefined)
  clock(f, 3.31)
  assert.equal(street.select().clip, 'lastInLine')
  assert.equal(street.select(), undefined)
  clock(f, 21)
  assert.equal(street.select().clip, 'bottles')
  clock(f, 38)
  scene.dialogue = true
  update()
  clock(f, 38.24)
  scene.dialogue = false
  update()
  assert.equal(street.select(), undefined)
  clock(f, 40.94)
  assert.equal(street.select(), undefined)
  update(true)
  assert.equal(street.source, undefined)
  scene.player = stations.press
  update()
  assert.equal(street.source, 'La uzină')
  assert.ok(f.loops.mill.level > 0.1)
  scene.player = stations.pen
  update()
  const pig = () => f.events.filter((e) => e.key === 'pigGrass' || e.key === 'pigSnuffle')
  assert.equal(pig().length, 1)
  assert.equal(f.loops.pan.level, 0)
  scene.feast = true
  street.supper()
  assert.equal(street.celebrating, true)
  clock(f, 47)
  assert.equal(street.celebrating, false)
  update()
  assert.equal(pig().length, 1)
  scene.player = stations.table
  update()
  clock(f, 50.4)
  assert.equal(street.select().source, 'La masă')
  assert.ok(f.loops.pan.level > 0.12)
  assert.ok(f.loops.fire.level > 0.1)
  assert.ok(f.events.some((e) => e.key === 'supper'))
})

test('kiosk music follows camera direction and falls silent after the kiosk is pirated', () => {
  const f = studio(),
    street = new Neighbourhood(f)
  const scene = { player: { x: kiosks[1].x - 3, z: kiosks[1].z }, yaw: 0 }
  const update = () => street.update(1 / 60, 0, scene, false, true, 0)
  assert.ok(update().pan > 0.9)
  scene.yaw = Math.PI
  assert.ok(update().pan < -0.9)
  scene.hacked = [1]
  assert.equal(update(), undefined)
  scene.hacked = []
  scene.liberated = true
  assert.equal(update(), undefined)
})

test('the Băneasa flyby pans and shifts pitch on opposite sides of its closest point', () => {
  const f = studio(),
    street = new Neighbourhood(f)
  const scene = { player: { x: eveningFlight(5).x, z: -692 }, yaw: 0 }
  const fly = (t) => {
    street.update(0.1, t, scene, false, true, 0)
    return f.loops.turboprop
  }
  fly(3.9)
  const a = fly(4),
    top = fly(5)
  fly(5.9)
  const b = fly(6)
  assert.ok(a.pan > 0 && b.pan < 0 && a.rate > 1 && b.rate < 1)
  assert.ok(top.level > a.level && top.level > b.level)
  scene.player = { x: 0, z: 0 }
  assert.equal(fly(7).level, 0)
})

test('the line, till and factory sound different, and named character cues do not repeat per line', () => {
  const f = studio(),
    street = new Neighbourhood(f)
  const play = (cue) => {
    f.events.length = 0
    streetCue(f, street, cue, 1)
    return f.events.map((e) => e.key)
  }
  for (const cue of [
    'whistle',
    'bite',
    'paper',
    'till',
    'applause',
    'queue',
    'shift',
    'partPass',
    'partMiss',
    'ignat',
    'tvOn',
    'tvOff',
    'knock',
    'tin',
    'well',
  ]) {
    assert.ok(play(cue).length, cue)
  }
  assert.notDeepEqual(play('partPass'), play('partMiss'))
  assert.ok(play('queue').includes('glassMilk'))
  assert.ok(play('till').includes('cash'))
  assert.ok(play('well').includes('wet6'))
  assert.ok(play('tin').includes('pan'))
  assert.equal(play('knock').filter((clip) => clip === 'fxKnock').length, 3)
  const cast = new CharacterMusic()
  f.events.length = 0
  cast.update(f, 'Mara')
  const count = f.events.length
  assert.ok(count > 0)
  clock(f, 8)
  cast.update(f, 'Mara')
  cast.update(f)
  cast.update(f, 'Mara')
  assert.equal(f.events.length, count)
  cast.update(f, 'Tanti Veta')
  assert.ok(f.events.length > count)
  const phrases = new Set()
  const speakers = ['Nelu', 'Emil', 'Doina', 'Irina', 'Sanda', 'Ileana', 'Paula', 'Maistrul Sandu']
  for (const [i, name] of speakers.entries()) {
    clock(f, 20 + i * 6)
    f.events.length = 0
    cast.update(f, name)
    assert.ok(f.events.length >= 3, name)
    phrases.add(f.events.map((e) => e.key + ' ' + e.rate).join(','))
  }
  assert.equal(phrases.size, speakers.length)
})

test('the shutter and film wind bypass the paused street but follow the effects volume', () => {
  const f = studio()
  f.direct = { effects: {} }
  for (const [action, outputIndex] of [
    ['burst', 5],
    ['note', 8],
    ['shot', 5],
  ]) {
    const play = f[action]
    f[action] = (...args) => {
      assert.equal(args[outputIndex], f.direct.effects, action)
      play(...args)
    }
  }
  streetCue(f, {}, 'shutter', 1)
  assert.deepEqual(
    f.events.map((e) => e.key),
    ['fxCamera']
  )
  assert.ok(f.events[0].length > 0.6 && f.events[0].length < 0.85)
})

test('the rotary return and ringback finish before Doina answers, and hanging up cancels them', () => {
  const f = studio()
  const locals = new Neighbours(f, voices)
  const [speaker, counter] = voices.phoneMilkFruit.split('|')
  const call = () => {
    const ring = streetCue(f, {}, 'dial', f.ctx.currentTime)
    assert.ok(ring && ring.end > f.ctx.currentTime + 1)
    locals.dial(ring)
    assert.ok(locals.update({ speaker, counter }, false))
    const bell = f.events.findLast((e) => e.key === 'fxPhone')
    assert.ok(bell && bell.at + bell.length < ring.end)
    return ring
  }
  const speech = () => f.events.filter((e) => e.key === 'phoneMilkFruit')
  const cancelled = call()
  clock(f, 0.41)
  locals.update(undefined, false)
  assert.equal(cancelled.gain.value, 0)
  assert.equal(speech().length, 0)
  clock(f, 2)
  const connected = call()
  clock(f, connected.end - 0.01)
  locals.update({ speaker, counter }, false)
  assert.equal(speech().length, 0)
  clock(f, connected.end + 0.01)
  locals.update({ speaker, counter }, false)
  assert.equal(speech().length, 1)
  assert.ok(speech()[0].at > connected.end)
})

test('Nae and Viorica give the right directions and leave a gap for the clerk in each rotation', () => {
  const script = json('shoppers-lines')
  const seen = new Set()
  let end = 0
  for (const [cut, [at, duration, pitch]] of Object.entries(shoppers)) {
    assert(at - end > 0.1 && duration / pitch < 2.26 && duration / pitch > 1, cut)
    assert.equal(script[cut], queueScript[cut][0])
    assert.equal(queueEnglish(script[cut]), queueScript[cut][1])
    end = at + duration
  }
  const bytes = readFileSync(new URL('../../src/audio/shoppers.mp3', import.meta.url)).length
  assert(bytes < 145000 && Math.abs(bytes / 10000 - end) < 0.3)
  for (const [turn, fruit, expected] of [
    [0, false, ['Cold', 'Paper', 'Oranges', 'Place', 'Bottles']],
    [3, true, ['Cold', 'Paper', 'Lucky', 'Tree', 'Peel']],
    [1, false, ['Dark', 'Film', 'Stairs', 'Corner', 'Carry']],
  ]) {
    const f = studio()
    const locals = new Neighbours(f, voices)
    for (let ahead = 8; ahead > 0; ahead--) {
      clock(f, (8 - ahead) * 2.48)
      const reply = queueReply(ahead, turn, fruit)
      const cut = expected[7 - ahead]
      assert.equal(reply, cut ? script['milk' + cut] : undefined)
      if (reply) seen.add(reply)
      const line = reply ?? voices['line' + (8 - ahead)]
      assert(queueEnglish(line))
      assert(locals.update({ line, speaker: line.split('|')[0] }, false))
      assert(f.background.gain.value <= 0.32)
      if (reply) assert.equal(Math.sign(locals.pan.pan.value), ahead % 2 ? -1 : 1)
    }
    assert.deepEqual(
      f.events.map((e) => e.key),
      ['line0', ...expected.map((cut) => 'milk' + cut), 'line6', 'line7']
    )
  }
  assert.equal(seen.size, Object.keys(queueScript).length)
  for (let i = 0; i < 10; i++) {
    assert(queueEnglish(voices['line' + i]))
    assert.equal(queueReply(i, 2, false), undefined)
  }
  assert.equal(queueEnglish('Viorica|Unrelated'), undefined)
})

test('shoppers load only on a visit, skip a missed reply, resume on pause and yield to the counter', () => {
  const f = studio()
  let loads = 0
  f.shoppersReady = false
  f.prepareShoppers = () => loads++
  const locals = new Neighbours(f, voices)
  const scene = (ahead) => ({ line: queueReply(ahead, 0, false) ?? voices.line0 })
  locals.update(undefined, false)
  locals.update(scene(8), true)
  assert.equal(loads, 0)
  assert(locals.update(scene(8), false))
  clock(f, 2.48)
  assert.equal(locals.update(scene(7), false), false)
  clock(f, 3.02)
  f.shoppersReady = true
  assert.equal(locals.update(scene(7), false), false)
  assert.equal(loads, 1)
  clock(f, 4.96)
  f.radioReady = false
  assert(locals.update(scene(6), false))
  clock(f, 5.57)
  locals.pause()
  clock(f, 9.02)
  assert(locals.update(scene(6), false))
  assert(Math.abs(f.events.at(-1).offset - 0.602) < 0.002)
  f.radioReady = true
  const [speaker, counter] = voices.shopCoupons.split('|')
  assert(locals.update({ ...scene(6), speaker, counter }, false))
  assert.equal(f.background.gain.value, 0.52)
  assert.deepEqual(
    f.events.map((e) => e.key),
    ['line0', 'milkPaper', 'milkPaper', 'shopCoupons']
  )
  assert(f.events.at(-2).stop && f.events.at(-1).offset === 0)
  f.shoppersReady = false
  locals.update(undefined, false)
  locals.update(scene(8), false)
  assert.equal(loads, 2)
})

test('Radio Plan includes the historic melody when its independent bank decoded', () => {
  const f = studio(),
    plan = new RadioPlan(f)
  for (const present of [false, true]) {
    f.tricolorReady = present
    plan.update('dashboard')
    const heard = [plan.title]
    for (let i = 0; i < 4; i++) {
      heard.push(plan.next())
      plan.update('dashboard')
    }
    assert.equal(heard[4], present ? 'Cântecul tricolorului' : heard[0])
    if (present) {
      assert.equal(f.events.at(-1).key, 'tricolor')
      assert.equal(plan.link(), undefined)
      assert.equal(plan.verse(), undefined)
      clock(f, 30)
      plan.update('dashboard')
      assert.equal(plan.title, heard[0])
    }
  }
})

test('Six stations on the shelf follow the output head, resume once and end without looping the news', () => {
  const f = studio(),
    radio = new Wireless(),
    speaker = new Gloria(f)
  f.ctx.state = 'running'
  f.shortwaveReady = f.tricolorReady = true
  const ear = { d: 1.75, pan: -0.7 }
  for (let i = 1; i <= 6; i++) {
    radio.tune(i)
    speaker.update(radio, ear)
    speaker.update(radio, ear)
    const cuts = f.events.filter((e) => e.key === radio.station.music)
    assert.equal(cuts.length, 1, radio.station.music)
    assert.equal(cuts[0].length, radio.duration)
  }
  assert.ok(f.events.find((e) => e.key === 'tricolor').stop < 0.2)
  clock(f, 4.14)
  assert.match(radio.caption[0], /Timișoara/)
  speaker.pause()
  const t = radio.time
  clock(f, 19)
  assert.equal(radio.time, t)
  speaker.update(radio, ear)
  assert.ok(Math.abs(f.events.at(-1).offset - t) < 0.001)
  clock(f, 24.5)
  assert.match(radio.caption[1], /Opera House/)
  clock(f, 36.03)
  speaker.update(radio, ear)
  assert.equal(radio.time, 20.6)
  assert.ok(radio.finished)
  assert.equal(f.events.filter((e) => e.key === 'shortwave').length, 2)
  radio.tune(6)
  speaker.update(radio, ear)
  assert.equal(f.events.filter((e) => e.key === 'shortwave').length, 3)
  speaker.update(undefined, ear)
  assert.ok(f.events.findLast((e) => e.key === 'shortwave').stop < 36.25)
})
