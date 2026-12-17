import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  CoDriver,
  StationStrip,
  crossedSaddle,
  crossingAt,
  rideDuration,
  stationCall,
} from '../src/audio/mountain/calls.ts'
import { aboard, ear } from '../src/audio/mountain/landscape.ts'
import { calls } from '../src/audio/mountain/lines.ts'
import { Relay, pitches } from '../src/audio/mountain/panou.ts'
import { hillMix, underRock } from '../src/audio/mountain/portal.ts'
import { Cable } from '../src/audio/mountain/lift.ts'
import { paceNote, paceLines, routeNotes } from '../src/carpati/notes.ts'
import { Panou } from '../src/carpati/panou.ts'
import { mountainStops } from '../src/carpati/places.ts'
import { Rally, courses } from '../src/carpati/rally.ts'
import { passAt, tunnel, turnbacks } from '../src/carpati/terrain.ts'
import { lineAt, saddles } from '../src/render/carpati/cabins/line.ts'

const asset = (file) => readFileSync(new URL('../src/audio/mountain/' + file, import.meta.url))
const cuts = JSON.parse(asset('pass.json'))
const words = JSON.parse(asset('pass-lines.json'))
const duration = (id) => cuts[id][1] / (cuts[id][2] ?? 1)

test('Alpine voice takes match the route book and both terminal signs, with space around every cut', () => {
  assert.deepEqual(words, { ...paceLines, ...calls })
  assert.ok(asset('pass.mp3').byteLength >= 850000)
  let end = 0.09
  for (const [id, [offset, length, pitch = 1]] of Object.entries(cuts)) {
    assert.ok(length > 0 && offset >= end + 0.115, id)
    assert.ok(pitch === 1 || pitch === 0.5)
    end = offset + length
  }
  for (const id of Object.keys(words)) assert.ok(duration(id) > 0.32 && duration(id) < 5.5, id)
  for (const id of ['passWind', 'passFalls', 'passCable']) assert.ok(duration(id) > 5, id)
  assert.ok(7.15 + duration('passSong') < 40)
})

test('All surveyed bends turn the way the co-driver says. Correct hairpin notes leave extra braking distance', () => {
  let last = 0
  for (const [at, turn, severity, voice] of routeNotes) {
    assert.ok(at > last)
    last = at
    assert.ok(words[voice])
    if (turn === 'straight') continue
    const a = passAt(at),
      b = passAt(at + 42)
    const signed = Math.sin(b.yaw - a.yaw)
    assert.equal(signed > 0 ? 'left' : 'right', turn, voice + ' at ' + at)
    if (severity === 'hairpin') {
      assert.ok(turnbacks.some((q) => q.start === at))
      const position = { s: at - 178, start: 0, end: 10600, countdown: 0, seconds: 0 }
      assert.equal(paceNote(position, 36)?.voice, voice)
      assert.equal(paceNote(position, 8), undefined)
    }
  }
})

test('Each rally calls three, two, one and a finish. The spoken lines fit without overlapping a later turn', () => {
  for (const v of [18, 31, 53, 78])
    for (const id of courses.keys()) {
      const stage = new Rally(id, 0, []),
        driver = new CoDriver()
      const ids = []
      let busy = -1
      const dt = 1 / 25
      for (let i = 0; i < 16500 && !stage.finished; i++) {
        const speed = Math.max(1, Math.min(v, stage.seconds * 6))
        const line = driver.update(stage, speed)
        if (line) {
          ids.push(line)
          if (line !== 'go') {
            assert.ok(i * dt >= busy, `${stage.course.name} · ${line} starts too early at ${v} m/s`)
            busy = i * dt + duration(line)
          }
        }
        if (stage.countdown > 0) stage.launch(dt)
        else stage.advance(passAt(stage.s + speed * dt, 3.18), dt)
      }
      assert.equal(stage.finished, true)
      const expected = routeNotes.filter(([at]) => at >= stage.start && at < stage.end - 82).map((q) => q[3])
      assert.deepEqual(ids, ['passThree', 'passTwo', 'passOne', 'go', ...expected, 'passFinish'])
    }
})

test('A missed gate and a reverse manoeuvre cannot read the next valley or repeat the current instruction', () => {
  const stage = new Rally(2, 0, []),
    driver = new CoDriver()
  stage.countdown = 0
  stage.s = turnbacks[0].start - 60
  assert.equal(driver.update(stage, 20), 'passBrakeLeft')
  assert.equal(driver.update(stage, 5), undefined)
  stage.s -= 15
  assert.equal(driver.update(stage, -4), undefined)
  stage.valid = false
  stage.s = turnbacks[3].start - 55
  assert.equal(driver.update(stage, 30), undefined)
  stage.valid = true
  stage.s = turnbacks[1].start - 55
  assert.equal(driver.update(stage, 30), 'passBrakeRight')
  driver.update(undefined, 0)
  assert.equal(driver.update(stage, 30), 'passBrakeRight')
})

// Note and gate timing use the simulation. The speaker and score heads
// use the audio clock. A short field double keeps those clocks independent.
function field() {
  const shots = [],
    notes = [],
    stops = [],
    loops = []
  const value = { setTargetAtTime() {} }
  return {
    ctx: { currentTime: 0 },
    mountainReady: true,
    shots,
    notes,
    loops,
    stops,
    bus: () => ({ gain: value }),
    loop: (id) => (level, rate, pan) => loops.push({ id, level, rate, pan }),
    note: (wave, at, tone) => notes.push({ wave, at, tone }),
    shot(id, at, level, pan, rate, bus, length, sources, offset = 0) {
      const source = { stop: (now) => stops.push({ id, now }) }
      sources?.push(source)
      shots.push({ id, at, level, pan, rate, offset })
      return cuts[id] ? duration(id) - offset : 0
    },
  }
}

test('Both cable directions hit every physical tower once and play one uninterrupted cabin score across camera changes', () => {
  for (const ascending of [true, false]) {
    const f = field(),
      cable = new Cable(f)
    const events = [],
      news = []
    const strip = new StationStrip((text) => news.push(text))
    let previous = ascending ? 0 : 1
    for (let frame = 0; frame < rideDuration * 17; frame++) {
      const now = (f.ctx.currentTime = frame / 17)
      const ride = { t: now / rideDuration, ascending, view: Math.floor(now / 4) % 2 }
      const location = crossingAt(ride)
      const tower = crossedSaddle(previous, location)
      if (tower) events.push(tower)
      cable.update(ride, true)
      strip.update(ride)
      previous = location
    }
    const markers = saddles.slice(1, -1).map((a) => a.t)
    assert.deepEqual(events, ascending ? markers : markers.reverse())
    assert.equal(f.shots.filter((q) => q.id === 'passCarriage' && q.level > 0.2).length, 4)
    assert.equal(f.shots.filter((q) => q.id === 'passSong').length, 1)
    assert.equal(f.shots.filter((q) => q.id === 'passDoors' && q.level > 0.2).length, 2)
    assert.deepEqual(news, [
      ascending ? calls.passUp : calls.passDown,
      '',
      ascending ? calls.passTop : calls.passBottom,
      '',
    ])
    assert.ok(f.loops.every((q) => q.rate > 0 && q.level >= 0))
    cable.pause()
    assert.equal(f.loops.at(-1).level, 0)
  }
})

test('Muted cabin notices follow simulation time. A mid-trip seek resumes at the right bar and a skip closes all heads', () => {
  const f = field(),
    cable = new Cable(f)
  const messages = [],
    strip = new StationStrip((...args) => messages.push(args))
  const ride = { t: 1 / rideDuration, ascending: false, view: 0 }
  strip.update(ride)
  strip.update(ride)
  assert.equal(messages.length, 1)
  assert.equal(messages[0][0], calls.passDown)
  assert.ok(messages[0][1] < duration('passDown'))
  assert.ok(stationCall(ride).offset > 0.61)
  strip.update(null)
  assert.deepEqual(messages.at(-1), ['', 0])
  ride.t = 0.5
  cable.update(ride, true)
  const song = f.shots.find((q) => q.id === 'passSong')
  assert.ok(Math.abs(song.offset - 15.85) < 0.0001)
  assert.equal(f.shots.length, 1)
  cable.pause()
  assert.ok(f.stops.some((q) => q.id === 'passSong'))
  assert.equal(f.loops.at(-1).level, 0)
})

test('Relay tones follow all three Vidraru patterns and register two identical fast replies individually', () => {
  const f = field(),
    relay = new Relay(),
    game = new Panou(7)
  const sequence = []
  game.pattern[0] = game.pattern[1]
  relay.update(game, f)
  for (let n = 0; n < 3; n++) {
    const expected = game.pattern.slice(0, game.length)
    sequence.push(...expected, ...expected)
    while (game.calling) {
      game.tick(0.048)
      f.ctx.currentTime += 0.048
      relay.update(game, f)
    }
    for (const id of expected) {
      game.press(id)
      f.ctx.currentTime += 0.084
      relay.update(game.done ? undefined : game, f)
    }
  }
  relay.update(undefined, f)
  assert.equal(game.done, true)
  assert.deepEqual(
    f.notes.filter((q) => q.wave === 'sine').map((q) => q.tone),
    sequence.map((id) => pitches[id])
  )
})

test('The cabin listener travels along the line. Tunnel reflections stay within the portals and the engine holds load uphill', () => {
  const ride = { t: 0.5, view: 0, ascending: false }
  const { p, listen } = ear(mountainStops.cableLow, 0, ride)
  const half = lineAt(0.5)
  const scene = { player: mountainStops.cableLow, yaw: 0, traffic: [{}], pedestrians: [{}] }
  const passenger = aboard(scene, ride)
  assert.equal(passenger.traffic, undefined)
  assert.equal(passenger.pedestrians, undefined)
  assert.equal(scene.traffic.length, 1)
  assert.deepEqual(passenger.player, p)
  const turn = aboard(scene, { ...ride, look: 0.75 })
  assert.ok(Math.abs(turn.yaw - passenger.yaw - 0.75) < 1e-6)
  assert.ok(Math.hypot(p.x - half.x, p.z - half.z) < 0.00001)
  assert.ok(listen({ x: p.x - 12, z: p.z }, 24).pan < 0)
  assert.ok(listen({ x: p.x + 12, z: p.z }, 24).pan > 0)
  assert.equal(listen({ x: p.x, z: p.z + 100 }, 24).gain, 0)
  const centre = (tunnel.start + tunnel.end) / 2
  assert.equal(underRock(passAt(centre)), 1)
  assert.equal(underRock(passAt(centre, 15)), 0)
  assert.equal(underRock(passAt(tunnel.start - 8)), 0)
  assert.equal(underRock(passAt(tunnel.end + 8)), 0)
  assert.ok(underRock(passAt(tunnel.start)) > 0 && underRock(passAt(tunnel.start)) < 1)
  assert.equal(underRock({ x: 0, z: 0 }), 0)
  assert.ok(hillMix(0.08, 1, 0) > 0.6)
  assert.equal(hillMix(-0.08, 0, 0), 0)
})
