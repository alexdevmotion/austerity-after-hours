import test from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { sites, kiosks } from '../src/world.ts'
import { stations, stopByKey } from '../src/life/places.ts'
import { basins, fountainStops, halfChannel, riverZ } from '../src/city/riverPath.ts'
import { beats, meterSerial, onAir, storyBeat } from '../src/story.ts'
import { Announcer } from '../src/audio/broadcast.ts'
import { speakerName } from '../src/cast.ts'
import { presentFile } from '../src/paperwork.ts'

test('Campaign credits and the certificate use the same names without changing recorded cues', () => {
  const name = (line) => speakerName(line.split('|')[0])
  assert.equal(name(beats.load.line), 'Ilie Bolojănescu')
  assert.equal(presentFile(0, 2).paper.name, 'ILIE BOLOJĂNESCU')
  assert.equal(name(beats.hold.line), 'Ilie Bolojănescu · în direct')
  assert.equal(beats.nicu.title, 'Find Nicușor Dănescu')
  assert.match(beats.evade.line, /^Nicu, antenistul\|/)
  assert.equal(name(beats.evade.line), 'Nicușor Dănescu, antenistul')
  assert.equal(speakerName('Mara · administrator de bloc'), 'Mara Scărescu · administrator de bloc')
  assert.equal(speakerName('Canal 0'), 'Canal 0')
})

function session() {
  const saved = [],
    cues = []
  const g = new Simulation(
    [],
    (c) => cues.push(c),
    (s) => saved.push(JSON.stringify(s)),
    false
  )
  const walk = (p) => {
    Object.assign(g.state.hero, p)
    g.hero.place(g.state.hero, +g.state.upstairs)
  }
  const run = (seconds) => {
    const keys = new Set()
    for (let i = 0; i < Math.round(60 * seconds); i++) g.step(keys, 1 / 60)
  }
  function finish(choice) {
    g.state.stage = 'lift'
    g.syncStory()
    walk(sites.lift)
    g.interact()
    walk(sites.desk)
    g.interact()
    assert.equal(g.life.panel, 'valves')
    g.life.key(choice)
    assert.equal(g.state.stage, 'free')
    walk(sites.down)
    g.interact()
    assert(!g.state.upstairs)
  }
  return { g, walk, run, finish, saved, cues }
}

test('the 2039 campaign accepts the old fire-stair save and completed games without resetting progress', () => {
  const { g } = session()
  const legacy = { ...g.state, stage: 'server', hacked: [0, 4], best: 62, file: 2 }
  g.load(JSON.stringify(legacy))
  assert.equal(g.state.stage, 'meter')
  assert.deepEqual(g.state.hacked, [0, 4])
  assert.equal(g.state.best, 62)
  assert.equal(g.state.file, 2)
  assert.equal(g.dialogue, beats.meter.line)
  assert.equal(g.state.supply, undefined)
  for (const [stage, supply, expected] of [
    ['brief', 'block', undefined],
    ['hold', 'city', undefined],
    ['free', undefined, 'city'],
    ['free', 'invalid', 'city'],
    ['free', 'block', 'block'],
  ]) {
    g.load(JSON.stringify({ ...legacy, stage, supply }))
    assert.equal(g.state.supply, expected)
    assert.equal(g.state.stage, stage)
  }
})

test('the bill and roll can be closed and reopened, both decoys keep the original checkpoint', () => {
  const { g, saved, walk } = session()
  walk({ ...sites.brief, x: sites.brief.x - 1.5 })
  g.interact()
  const oldBill = g.life.form.choices[0].select
  g.life.key('Escape')
  oldBill()
  assert.equal(g.state.stage, 'brief')
  assert.equal(saved.length, 0)
  g.interact()
  g.life.key('Enter')
  assert.equal(g.state.stage, 'meter')
  oldBill()
  assert.equal(saved.length, 1)
  g.state.stage = 'alex'
  walk({ ...sites.alex, x: sites.alex.x + 1.75 })
  g.interact()
  assert.equal(g.life.form.choices[1].badge, 'Seria ' + meterSerial)
  for (const digit of ['Digit1', 'Digit3']) {
    g.life.key(digit)
    assert.ok(g.life.message.length > 10)
    assert.equal(g.life.panel, 'register')
    assert.equal(g.state.stage, 'alex')
    assert.equal(saved.length, 1)
  }
  g.life.key('Escape')
  g.interact()
  g.life.key('ArrowDown')
  g.life.key('Enter')
  assert.equal(g.state.stage, 'nicu')
  assert.equal(g.state.stars, 2)
  assert.equal(saved.length, 2)
})

test('Scara B can share later, only after three different relays, without losing the relay records', () => {
  const { g, walk, finish, saved } = session()
  finish('Digit2')
  assert.equal(g.state.supply, 'block')
  assert.equal(g.dialogue, storyBeat('free', 'block').line)
  const after = saved.at(-1)
  g.load(after)
  assert.equal(g.state.supply, 'block')
  walk({ x: basins[0], z: riverZ(basins[0]) + halfChannel + 1 })
  assert.equal(g.life.near, undefined)
  walk(stations.landing)
  g.interact()
  assert.equal(g.life.panel, 'landing')
  g.life.key('Digit1')
  assert.equal(g.life.energy, g.time + 120)
  g.interact()
  g.life.key('Digit2')
  assert.equal(g.state.supply, 'block')
  assert.match(g.life.message, /relay/i)
  g.life.key('Escape')
  for (let i = 0; i < 3; i++) {
    walk(kiosks[i])
    g.interact()
    g.interact()
    assert.equal(g.state.hacked.length, i + 1)
  }
  walk(stations.landing)
  g.interact()
  g.life.key('Digit2')
  assert.equal(g.state.supply, 'city')
  assert.equal(g.life.panel, undefined)
  const shared = saved.at(-1)
  g.load(shared)
  assert.equal(g.state.supply, 'city')
  assert.deepEqual(g.state.hacked, [0, 1, 2])
})

test('both banks at all four fountains work after a city victory and respect the sip cooldown', () => {
  const { g, walk, run, finish, saved } = session()
  finish('Digit1')
  const after = saved.at(-1)
  for (const x of basins)
    for (const side of [-1, 1]) {
      g.load(after)
      walk({ x, z: riverZ(x) + (halfChannel + 1.3) * side })
      assert.match(g.prompt(), /Warm up by the fountain/)
      g.interact()
      assert.equal(g.life.energy, g.time + 60)
      assert.equal(g.life.near, undefined)
      run(3.2)
      assert.match(g.prompt(), /Warm up by the fountain/)
      walk({ x: x + 7, z: riverZ(x) + (halfChannel + 1.3) * side })
      assert.doesNotMatch(g.prompt(), /fountain/)
    }
})

test('the live cut-ins play only once across a signal loss and a reload', () => {
  const { g, walk, run } = session()
  g.state.stage = 'hold'
  g.state.signal = onAir[0][0] - 0.1
  walk(sites.tower)
  run(0.25)
  assert.equal(g.dialogue, onAir[0][1])
  walk(sites.brief)
  run(1.5)
  assert(g.state.signal < onAir[0][0])
  g.load(JSON.stringify(g.state))
  g.line('Ilie|test')
  walk(sites.tower)
  run(2)
  assert.equal(g.dialogue, 'Ilie|test')
  g.load(JSON.stringify(g.state))
  run(0.2)
  assert.equal(g.dialogue, beats.hold.line)
  run(7)
  assert.equal(g.dialogue, onAir[1][1])
})

test('the opening broadcast does not immediately repeat itself on the Cotroceni radio', () => {
  const station = new Announcer()
  station.defer(0)
  assert.equal(station.opening(0), 'water')
  assert.notEqual(station.select(49, { player: sites.brief }, false, 1, 0), 'water')
  assert.equal(station.select(175, { player: sites.brief }, false, 1, 0), 'water')
})

test('legacy duplicates cannot unlock the community valve, food cannot shorten a warm-up', () => {
  const { g, walk } = session()
  g.load(JSON.stringify({ ...g.state, stage: 'free', supply: 'block', hacked: [5, 5, 5] }))
  assert.deepEqual(g.state.hacked, [5])
  walk(stations.landing)
  g.interact()
  g.life.key('Digit2')
  assert.equal(g.state.supply, 'block')
  g.life.key('Digit1')
  const expiry = g.life.energy
  assert.ok(g.pocket.post('', 0, { coffee: 1, fizz: 1 }))
  for (const id of ['coffee', 'fizz']) {
    g.life.use(id)
    assert.equal(g.life.energy, expiry)
  }
})

test('the last few metres to a fountain or a relay stay marked until the interaction is reachable', () => {
  for (const stop of [kiosks[0], fountainStops[0]]) {
    const { g, walk, run } = session()
    Object.assign(g.state, { stage: 'free', supply: 'city' })
    g.syncStory()
    g.waypoint = stop
    walk({ x: stop.x + 8, z: stop.z })
    run(0.1)
    assert.equal(g.pin, stop)
    walk({ x: stop.x + 2.7, z: stop.z })
    assert.match(g.prompt(), /fountain|Pirate/)
    g.interact()
    assert.equal(g.pin, null)
  }
})

test('the tower scan starts at zero and the needle moves continuously across all three channels', () => {
  const { g, walk, run } = session()
  g.time = 411.35
  g.state.stage = 'tower'
  walk(sites.tower)
  g.interact()
  assert.equal(g.dial, 0)
  for (const channel of [0, 1, 2]) {
    assert.equal(g.tuning, channel)
    let frames = 0
    for (let i = 0; i < 300; i++) {
      const was = g.dial
      run(1 / 60)
      assert(Math.abs(g.dial - was) < 0.02)
      if (g.inBand && ++frames === 10) break
    }
    assert.equal(frames, 10)
    g.interact()
  }
  assert.equal(g.state.stage, 'hold')
})

test('Anica keeps the signatures already collected and rejects a stale or distant tap', () => {
  const { g, walk, cues } = session()
  const l = g.life
  g.state.stage = 'petition'
  g.syncStory()
  assert.equal(l.connection?.key, 'line')
  walk(stations.neighbour)
  g.interact()
  assert.equal(l.panel, 'pipes')
  l.key('ArrowLeft')
  l.key('ArrowRight')
  assert.equal(l.risers.floor, 1)
  const old = l.form.choices[1]
  l.key('KeyD')
  old.select()
  assert.equal(l.risers.note, 1)
  l.key('KeyA')
  assert.match(l.message, /liftul/)
  assert.equal(l.risers.note, 0)
  assert.equal(l.risers.floor, 1)
  l.key('Escape')
  old.select()
  assert.equal(l.panel, undefined)
  g.interact()
  assert.equal(l.risers.floor, 1)
  const distant = l.form.choices[1]
  walk(stations.ration)
  distant.select()
  assert.equal(l.risers.note, 0)
  walk(stations.neighbour)
  for (const n of '2211121') l.key('Numpad' + n)
  assert.equal(g.state.stage, 'tower')
  assert.equal(l.panel, undefined)
  assert.equal(cues.filter((c) => c === 'pipeReply').length, 2)
  assert.deepEqual(cues.slice(-2), ['pipeLeft', 'pipeVote'])
  assert.equal(l.connection?.key, 'afi')
  assert.equal(l.risers.floor, 0)
  old.select()
  assert.equal(g.state.stage, 'tower')
})

test('the story bus suggestion never takes priority over a player pin or a suspended outing', () => {
  const { g, walk } = session()
  g.state.stage = 'petition'
  g.syncStory()
  assert.equal(g.life.connection?.key, 'line')
  g.waypoint = stopByKey('works')
  assert.equal(g.life.connection?.key, 'works')
  g.waypoint = undefined
  walk(stations.neighbour)
  g.state.stage = 'tower'
  g.syncStory()
  assert.equal(g.life.connection?.key, 'afi')
  g.waypoint = stopByKey('pass')
  assert.equal(g.life.connection?.key, 'pass')
  g.load(null)
  assert.equal(g.life.connection, undefined)
})

test('a closed wall between the hero and the pipes prevents remote signatures', () => {
  const near = stations.neighbour
  const g = new Simulation(
    [{ x: near.x + 1.3, z: near.z, w: 0.28, d: 6, height: 3, kind: 'brick' }],
    () => {},
    () => {},
    false
  )
  g.state.stage = 'petition'
  g.syncStory()
  Object.assign(g.state.hero, near, { x: near.x + 2.4 })
  g.hero.place(g.state.hero, 0)
  assert(g.distance < 3)
  assert.equal(g.onTask, false)
  g.interact()
  assert.notEqual(g.life.panel, 'pipes')
  const path = g.life.walkRoute(g.goal)
  assert(path && path.length > 2)
})
