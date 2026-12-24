import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chart, Concert, concertDuration, countIn, keys, windowSeconds } from '../src/life/concert.ts'
import { LiveBand } from '../src/audio/concert-live.ts'

const cuts = JSON.parse(readFileSync(new URL('../src/audio/plan.json', import.meta.url), 'utf8'))

test('Hora tramvaielor leaves a count-in and never asks for overlapping hits', () => {
  assert.equal(chart.length, 60)
  assert.equal(concertDuration, 44)
  assert.equal(cuts.tramHora[1], concertDuration)
  assert.equal(chart[0].time, countIn)
  assert.equal(chart.at(-1).time, 41)
  assert.deepEqual(
    chart.slice(0, 4).map((n) => n.lane),
    [0, 1, 2, 3]
  )
  for (const [i, note] of chart.entries()) {
    assert.ok(note.pitch > note.bass && note.pitch < 80)
    if (i) assert.ok(note.time - chart[i - 1].time > 2 * windowSeconds)
  }
})

function performance(hits, wrong = 0) {
  const show = new Concert()
  for (const [i, note] of chart.entries()) {
    show.tick(note.time - show.time)
    if (i < wrong) show.tap(keys[(note.lane + 1) % 4])
    if (i < hits) assert.equal(show.tap(keys[note.lane]), true)
  }
  assert.equal(show.prize, 0, 'a cancelled performance never awards cash')
  show.tick(concertDuration - show.time)
  return show
}

test('whole performances, keyboard mashing, empty sets and each cash boundary', () => {
  for (const [hits, expected] of [
    [0, 0],
    [26, 0],
    [27, 30],
    [38, 30],
    [39, 60],
    [50, 60],
    [51, 100],
    [59, 100],
    [60, 135],
  ]) {
    const show = performance(hits)
    assert.equal(show.hits, hits)
    assert.equal(show.perfect, hits)
    assert.equal(show.best, hits)
    assert.equal(show.index, 60)
    assert.equal(show.prize, expected)
  }
  assert.equal(performance(27, 1).prize, 0)
  assert.equal(performance(60, 1).prize, 100)
  const show = new Concert()
  for (const note of chart) {
    show.tick(note.time - show.time)
    for (const code of keys) show.tap(code)
  }
  show.tick(4)
  assert.equal(show.prize, 0)
  assert.equal(show.percent, 0)
})

test('a missed note costs the streak, early and late taps still play, and a replay starts clean', () => {
  const show = new Concert()
  show.tap('KeyA')
  show.tap('Enter')
  assert.equal(show.slips, 0)
  show.tick(1.82)
  assert.equal(show.tap('KeyA'), true)
  assert.equal(show.last.result, 'early')
  assert.equal(show.tap('KeyA'), false)
  assert.equal(show.streak, 0)
  show.tick(1.38)
  assert.equal(show.tap('KeyS'), true)
  assert.equal(show.last.result, 'late')
  show.tick(1.05)
  assert.equal(show.last.result, 'miss')
  assert.equal(show.index, 3)
  assert.equal(show.streak, 0)
  show.tick(0.75)
  assert.equal(show.tap('Space'), true)
  assert.equal(show.perfect, 1)
  show.tick(60)
  assert.equal(show.complete, true)
  const again = new Concert()
  assert.equal(again.time, 0)
  assert.equal(again.index, 0)
  assert.equal(again.hits, 0)
})

function feed() {
  const cues = []
  const node = () => ({ gain: { setTargetAtTime() {} } })
  return {
    ctx: { state: 'running', currentTime: 0, baseLatency: 0.01, outputLatency: 0.02 },
    cues,
    radioReady: true,
    bus: node,
    fader: node,
    background: node(),
    shot(key, at, level, pan, rate, output, duration = Infinity, refs, offset = 0) {
      const cue = { key, at, level, pan, rate, offset }
      cues.push(cue)
      refs?.push({
        stop: (at) => {
          cue.stop = at
        },
      })
      return Math.min(cuts[key][1] - offset, duration) / rate
    },
  }
}

test('between slow draws keydown hears the output head, mute uses simulation time, and pause freezes it', () => {
  const f = feed(),
    band = new LiveBand(f),
    show = new Concert()
  show.tick(0.144)
  band.update(show)
  band.update(show)
  assert.equal(f.cues.length, 1, 'slow startup does not restart the music')
  assert.equal(f.cues[0].offset, 0, 'first rim click survives a slow opening draw')
  f.ctx.currentTime = 2.038
  assert.ok(show.tap('KeyA'))
  assert.equal(show.perfect, 1)
  assert.equal(f.cues[1].key, 'course57')
  f.ctx.currentTime = 2.62
  band.pause()
  const entered = show.time
  assert.ok(Math.abs(entered - 2.582) < 0.00001)
  assert.ok(f.cues[0].stop < 2.8)
  f.ctx.currentTime = 32
  assert.equal(show.time, entered)
  show.tick(3 - entered)
  assert.ok(show.tap('KeyS'))
  assert.equal(f.cues.length, 2, 'silent hits do not leak audio')
  band.update(show)
  assert.equal(f.cues.at(-1).offset, 3)
  f.ctx.currentTime += 2.038
  assert.ok(show.tap('Space'))
  assert.equal(show.streak, 1, 'the intervening D was missed')
  assert.equal(f.cues.filter((c) => c.key.startsWith('course')).length, 5)
  f.ctx.currentTime += 38
  band.update(show)
  band.update(show)
  assert.equal(f.cues.filter((c) => c.key === 'crowd').length, 2)
  band.update()
  const end = show.time
  f.ctx.currentTime += 100
  assert.equal(show.time, end)
})

test('deferred decoding never blocks the score and joins at the playing position', () => {
  const f = feed(),
    band = new LiveBand(f),
    show = new Concert()
  f.radioReady = false
  band.update(show)
  show.tick(4.01)
  assert.ok(show.tap('KeyD'))
  assert.equal(f.cues.length, 0)
  f.radioReady = true
  band.update(show)
  assert.equal(f.cues[0].offset, 4.01)
  f.ctx.state = 'suspended'
  show.tick(0.99)
  assert.ok(show.tap('Space'))
  f.ctx.state = 'running'
  band.update(show)
  assert.equal(f.cues.at(-1).offset, 5)
})
