import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Receiver } from '../src/audio/tape.ts'
import { RecorderRadio, recorderLines, recorderStation } from '../src/audio/recorder.ts'
import { Dacia1310, vanStyle } from '../src/fleet.ts'
import { coast } from '../src/litoral.ts'
import cuts from '../src/audio/recorder.json' with { type: 'json' }

const city = { player: { x: 0, z: 0 }, yaw: 0 }
const radio = () => new RecorderRadio()
const first = (scene, driving = false, speed = 0, stars = 0, local) =>
  radio().select(20, { ...city, ...scene }, driving, speed, stars, 'Radio Plan', local)

test('street reactions and the original radio cues have captions and isolated bank regions', () => {
  const cases = [
    ['cneOrder', {}, false, 0, 0, 'La coadă'],
    ['cneOfficials', {}, false, 0, 0, 'La ghișeu'],
    ['cneDacia', { vehicle: Dacia1310 }, true, 12],
    ['cneBeach', { player: coast.hotel }],
    ['cneNorth', { snow: true }],
    ['cneDark', { flat: true, blackout: true }],
    ['cneDisaster', { integrity: 24 }, true, 15],
    ['cneInspect', { indoors: true, shift: { line: 'inspection', index: 0 } }],
    ['cneWhistle', { vehicle: vanStyle }, true, 31],
    ['cneArmy', {}, false, 0, 5],
    ['cneFuel', { peco: { phase: 'drive' } }, true],
    ['cneQueue', {}, false, 0, 0, 'Clienți'],
    ['cneHoliday', {}, false, 0, 0, 'Cofetărie'],
    ['cneStability', {}, false, 0, 0, 'La uzină'],
    ['cneBlessing', {}, false, 0, 0, 'La masă'],
  ]
  for (const [expected, ...args] of cases) assert.equal(first(...args), expected)
  assert.equal(first({ vehicle: vanStyle }, true, 12), undefined)
  assert.equal(first({ vehicle: vanStyle }, true, 12, 3), 'cneOrder')
  assert.equal(first({ vehicle: vanStyle, searching: true }, true, 12, 3), undefined)
  assert.equal(first({ flat: true, blackout: true, wireless: {} }), undefined)
  assert.equal(first({ dialogue: true, snow: true }), undefined)
  assert.equal(first({ beach: true, player: coast.hotel }), undefined)

  const keys = Object.keys(cuts)
  assert.deepEqual(Object.keys(recorderLines), keys)
  const original = [
    'Order',
    'Exact',
    'Dark',
    'Yes',
    'Dacia',
    'North',
    'Whistle',
    'Disaster',
    'Government',
    'Stability',
    'Georgescu',
    'Officials',
    'Explosions',
    'Society',
    'Army',
    'Road',
    'Inspect',
    'Refusal',
    'Beach',
    'Blessing',
  ]
  for (const name of original) assert.ok(keys.includes('cne' + name), name)
  assert.ok(keys.length >= 50)
  let end = 0
  for (const [id, [at, duration]] of Object.entries(cuts)) {
    assert.ok(recorderLines[id] && at > end + 0.1 && duration > 0.55 && duration < 8.3, id)
    end = at + duration
  }
  const bytes = readFileSync(new URL('../src/audio/recorder.mp3', import.meta.url)).length
  assert.ok(Math.abs(bytes / 12000 - end) < 0.3)
})

test('the car preset rotates the archive without repeats and respects radio off, nocturne and pirate', () => {
  const dial = new Receiver()
  const archive = radio()
  const select = (now) => archive.select(now, city, true, 0, 0, dial.station)
  assert.equal(select(0), undefined)
  assert.equal(dial.cycle(0, false), recorderStation)
  const played = []
  let now = 0
  for (let i = 0; i < Object.keys(cuts).length; i++) {
    const key = select(now)
    assert.ok(key)
    played.push(key)
    now += cuts[key][1]
    assert.equal(select(now + 6), undefined)
    now += 7
  }
  assert.deepEqual(played.sort(), Object.keys(cuts).sort())
  dial.unlock(now, true, false)
  for (const name of ['Nocturna 94.7', 'Radio oprit', 'Radio 89,9']) {
    assert.equal(dial.cycle(now, false), name)
    assert.equal(archive.select(now + 10, city, true, 35, 3, name), undefined)
  }
})

test('a deliberate tune-in gets the host even during a street cooldown and never interrupts a character', () => {
  const archive = radio()
  const select = (now, extra) => archive.select(now, { ...city, ...extra }, true, 18, 0, recorderStation)
  assert.equal(archive.select(3, city, false, 0, 0, 'Radio Plan', 'La coadă'), 'cneOrder')
  archive.tune(4)
  assert.equal(select(4.05), undefined)
  assert.equal(select(4.3, { dialogue: true }), undefined)
  assert.equal(select(5), 'cneIdent')
  archive.tune(6)
  assert.equal(select(6.5), 'cneDacia')
  assert.equal(select(20), 'cneWires')
})

test('new story, stationary ignition, collision, outcomes and pursuit changes have one timely reaction', () => {
  for (const [cue, expected, extra = {}, driving = false, stars = 0] of [
    ['brief', 'cneMorning', { stage: 'brief' }],
    ['enter', 'cneDacia', { vehicle: Dacia1310 }, true],
    ['spotted', 'cneApology', {}, false, 2],
    ['fail', 'cneRefusal'],
    ['win', 'cneSuccess'],
    ['delivered', 'cneBlessing'],
    ['stamp', 'cneExact'],
    ['till', 'cneMoney'],
    ['horn', 'cneOrder', {}, true],
  ]) {
    const archive = radio()
    archive.cue(cue, 1)
    assert.equal(archive.select(2, { ...city, ...extra }, driving, 0, stars, 'Radio Plan'), expected, cue)
    assert.equal(archive.select(3, city, driving, 0, stars, 'Radio Plan'), undefined)
  }
  const archive = radio()
  const driving = (now, integrity) => archive.select(now, { ...city, integrity }, true, 0, 0, 'Radio Plan')
  assert.equal(driving(0, 100), undefined)
  assert.equal(driving(2, 78), 'cneWires')
  assert.equal(driving(18, 78), undefined)
  archive.cue('win', 30)
  archive.cue('fail', 30.1)
  assert.equal(driving(31, 78), 'cneRefusal')
  archive.cue('stamp', 53)
  assert.equal(driving(60, 78), undefined)
})

test('a late escape or factory reaction never leaks into the next scene', () => {
  const archive = radio()
  const select = (now, scene = city) => archive.select(now, scene, false, 0, 0, 'Radio Plan')
  archive.cue('escaped', 8)
  assert.equal(select(8.15), undefined)
  assert.equal(select(8.7), 'cneRoad')
  archive.cue('escaped', 37)
  assert.equal(select(38), undefined)
  archive.cue('escaped', 202)
  assert.equal(select(209), undefined)
  const factory = { ...city, indoors: true, shift: { line: 'press', index: 2 } }
  archive.cue('partMiss', 212)
  assert.equal(select(212.1, factory), undefined)
  assert.equal(select(212.7), undefined)
  assert.equal(select(216, factory), undefined)
  archive.cue('partMiss', 220)
  assert.equal(select(220.5, factory), 'cneDisaster')
  assert.equal(select(221, { ...city, player: coast.arrival }), undefined)
})

test('a slow first draw cannot consume the opening greeting or carry it into a later stage', () => {
  for (const stage of ['brief', 'gate']) {
    const archive = radio()
    const select = (now, phase, dialogue) =>
      archive.select(now, { ...city, stage: phase, dialogue }, false, 0, 0, 'Radio Plan')
    archive.cue('brief', 3)
    assert.equal(select(40, 'brief', true), undefined)
    assert.equal(select(47, stage, false), stage === 'brief' ? 'cneMorning' : undefined)
    assert.equal(select(66, 'brief', false), undefined)
  }
})

test('only reserve the beach relay for a welcome that can actually play', () => {
  const archive = radio()
  assert.equal(archive.canWelcome(5), true)
  assert.equal(archive.select(5, { ...city, player: coast.arrival }, false, 0, 0, 'Radio Plan'), 'cneBeach')
  assert.equal(archive.canWelcome(25), false)
  assert.equal(archive.canWelcome(195), true)
  assert.equal(archive.select(195, city, false, 0, 0, 'Radio Plan', 'La coadă'), 'cneOrder')
  assert.equal(archive.canWelcome(196), false)
  assert.equal(archive.canWelcome(212), true)
})
