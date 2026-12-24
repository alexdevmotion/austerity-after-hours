import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { FamilyPortrait } from '../../src/audio/family.ts'
import { familyCaptions, familyDuration, familySpeechEnd } from '../../src/audio/family-lines.ts'

const asset = (name) => readFileSync(new URL('../../src/audio/' + name, import.meta.url))

function gate(ready = true) {
  const starts = [],
    stops = []
  const param = (value) => ({
    value,
    setTargetAtTime(v) {
      this.value = v
    },
  })
  const f = {
    ctx: { currentTime: 0 },
    surface: { gain: param(1) },
    familyReady: ready,
    loads: 0,
    prepareFamily() {
      this.loads++
    },
    bus(to, level) {
      return { gain: param(level), to }
    },
    fader(_, to) {
      return { gain: param(1), to }
    },
    shot(clip, at, level, pan, rate, bus, duration, sources, offset) {
      assert.equal(clip, 'winterPortrait')
      assert.equal(rate, 1)
      assert(offset >= 0 && offset < familyDuration)
      starts.push(offset)
      sources.push({
        stop(t) {
          stops.push(t)
        },
      })
      return familyDuration - offset
    },
  }
  const score = new FamilyPortrait(f)
  const frame = (now, time, take = 1) => {
    f.ctx.currentTime = now
    score.update(time === undefined ? undefined : { take, time }, true)
  }
  return { f, score, frame, starts, stops }
}

test('the photograph uses one stereo cut and its last caption leaves room for the open fifth', () => {
  const { winterPortrait } = JSON.parse(asset('family.json'))
  assert.deepEqual(winterPortrait, [0.21, familyDuration])
  const bytes = asset('family.mp3').length
  assert(bytes < 256 * 1024 && Math.abs(bytes / 12000 - familyDuration - 0.27) < 0.2)
  let end = 0
  for (const line of familyCaptions) {
    assert(line.start > end && line.text && line.end > line.start)
    end = line.end
  }
  assert.equal(end, familySpeechEnd)
  assert(end < familyDuration - 2)
})

test('slow frames and a long final pose play one take, then leave the village audible', () => {
  for (const hz of [6, 30, 60]) {
    const { frame, starts, f } = gate()
    for (let i = 0; i < hz * 28; i++) {
      const t = i / hz
      frame(t + Math.sin(t) * 0.006, Math.min(t, familyDuration))
      assert.equal(f.surface.gain.value < 1, t < familySpeechEnd)
    }
    assert.deepEqual(starts, [0])
  }
})

test('pause, unmute, skip, abort and replay seek to the picture and retire all previous audio', () => {
  const { frame, score, starts, stops, f } = gate()
  frame(0, 0)
  frame(3, 3)
  score.pause()
  assert.equal(f.surface.gain.value, 1)
  frame(7, 3)
  frame(8, 12)
  frame(9, 0, 2)
  frame(9.1, undefined)
  assert.deepEqual(starts, [0, 3, 12, 0])
  assert.equal(stops.length, starts.length)
  assert.equal(f.surface.gain.value, 1)
})

test('a late or unavailable recording cannot start an old line or leave the street muted', () => {
  const { frame, starts, f } = gate(false)
  frame(0, undefined)
  frame(1, undefined)
  assert.equal(f.loads, 1)
  for (let i = 0; i < 80; i++) frame(i + 2, i / 10)
  assert.equal(f.loads, 2)
  assert.equal(f.surface.gain.value, 1)
  assert.deepEqual(starts, [])
  f.familyReady = true
  frame(82, 8)
  assert.deepEqual(starts, [8])
  frame(83, undefined)
  assert.equal(f.surface.gain.value, 1)
})
