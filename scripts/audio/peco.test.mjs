import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Forecourt } from '../../src/audio/peco.ts'

const asset = (name) => readFileSync(new URL('../../src/audio/' + name, import.meta.url))
const cuts = JSON.parse(asset('peco.json'))
const lines = JSON.parse(asset('peco-lines.json'))

function station({ muted = false, missing = false } = {}) {
  const captions = [],
    shots = [],
    motors = [],
    tones = []
  const param = (value) => ({
    value,
    setTargetAtTime(v) {
      this.value = v
    },
  })
  const f = {
    ctx: { currentTime: 0 },
    background: { gain: param(1) },
    pecoReady: !missing,
    loads: 0,
    preparePeco() {
      this.loads++
    },
    bus(to, level) {
      return { gain: param(level), to }
    },
    loop(clip) {
      assert.equal(clip, 'pecoMotor')
      return (level) => motors.push(level)
    },
    shot(clip, at, level, pan, rate, bus) {
      if (missing && cuts[clip]) return 0
      assert(level > 0 && rate > 0 && Math.abs(pan) <= 1)
      shots.push({ clip, at, bus, pan })
      return 1
    },
    note(_, at, frequency) {
      tones.push({ at, frequency })
    },
    burst() {},
  }
  const pump = new Forecourt((text) => captions.push(text))
  const frame = (time, scene) => {
    f.ctx.currentTime = time
    pump.update(scene, time, muted ? undefined : f)
  }
  return { f, pump, frame, captions, shots, tones, motors }
}

test('PECO cuts remain self-contained with one display line per voice and a separate motor loop', () => {
  const existing = Object.assign(
    {},
    ...['field', 'plan', 'metro'].map((bank) => JSON.parse(asset(bank + '.json')))
  )
  let end = 0
  for (const [name, [at, duration, pitch]] of Object.entries(cuts)) {
    assert(!existing[name] && at - end > 0.11 && duration > 0.1, name)
    assert.equal(pitch, lines[name] ? 0.5 : undefined)
    end = at + duration
  }
  assert.equal(Object.keys(lines).length, 6)
  assert(cuts.pecoMotor[1] > 2)
  assert(Object.keys(lines).every((key) => cuts[key][1] / cuts[key][2] < 3.6))
  const bytes = asset('peco.mp3').length
  assert(bytes < 128 * 1024 && Math.abs(bytes / 10000 - end) < 0.3)
})

test('queue, metering and handoff play once at six or sixty frames per second, even with no sound device', () => {
  for (const fps of [6, 60])
    for (const muted of [false, true]) {
      const { f, frame, pump, shots, captions, tones } = station({ muted })
      for (let i = 0; i <= 25 * fps; i++) {
        const t = i / fps
        if (t < 12) frame(t, { phase: 'queue', ahead: 3 - Math.floor(t / 4) })
        else if (t < 22) frame(t, { phase: 'pump', litres: t - 12, pan: -0.5 })
        else frame(t, { phase: 'drive', litres: 10, pan: -0.5, low: t > 24 })
      }
      assert.equal(f.loads, +!muted)
      assert.deepEqual(captions.filter(Boolean), Object.values(lines))
      assert.equal(captions.at(-1), '')
      assert.equal(pump.occupied, false)
      assert.equal(f.background.gain.value, 1)
      if (muted) {
        assert.equal(shots.length + tones.length, 0)
        continue
      }
      assert.deepEqual(
        shots.filter((s) => lines[s.clip]).map((s) => lines[s.clip]),
        Object.values(lines)
      )
      const clicks = shots.filter((s) => s.clip === 'pecoTick' || s.clip === 'pecoDigit')
      assert.equal(clicks.length, 40)
      assert.equal(clicks.filter((s) => s.clip === 'pecoDigit').length, 10)
      assert(clicks.every((s) => s.pan === -0.5))
      assert(!shots.some((s) => s.clip === 'indicator'), 'fuel warning must not play part of the traffic bulletin')
      assert.equal(tones.length, 2)
    }
})

test('advancing the line skips its unheard speakers and a slow draw never retriggers the handle', () => {
  const { frame, shots, captions } = station()
  frame(0, { phase: 'queue', ahead: 3 })
  frame(0.11, { phase: 'queue', ahead: 2 })
  frame(0.18, { phase: 'queue', ahead: 1 })
  frame(0.32, { phase: 'pump' })
  for (let i = 1; i < 10; i++) frame(0.32 + i / 3, { phase: 'pump', litres: i / 2 })
  assert.equal(shots.filter((s) => s.clip === 'pecoLatch').length, 1)
  assert.deepEqual(captions.filter(Boolean), [lines.pecoCoupon])
})

test('a stopped handle falls quiet, pause never replays old numbers, cancellation cuts the active voice', () => {
  const { f, frame, pump, shots, captions, motors } = station()
  const scene = { phase: 'pump', litres: 0 }
  frame(0, scene)
  frame(0.13, scene)
  assert.equal(captions.at(-1), lines.pecoCoupon)
  frame(0.21, { ...scene, litres: 0.25 })
  assert(motors.at(-1) > 0)
  frame(0.43, { ...scene, litres: 0.25 })
  assert.equal(motors.at(-1), 0)
  pump.pause()
  assert.equal(shots.find((s) => s.clip === 'pecoCoupon').bus.to.gain.value, 0)
  assert.equal(f.background.gain.value, 1)
  frame(0.44, { ...scene, litres: 0.25 })
  frame(0.49, { ...scene, litres: 0.25 })
  assert.equal(shots.filter((s) => s.clip === 'pecoTick').length, 1)
  assert.equal(shots.filter((s) => s.clip === 'pecoCoupon').length, 1)
  frame(0.5, undefined)
  assert.equal(captions.at(-1), '')
  assert.equal(f.background.gain.value, 1)
  assert.equal(pump.occupied, false)
  frame(3, { phase: 'queue', ahead: 3 })
  frame(3.41, { phase: 'queue', ahead: 3 })
  const last = shots.at(-1)
  assert.equal(last.clip, 'pecoLast')
  frame(3.5, undefined)
  assert.equal(last.bus.gain.value, 0)
  frame(7, undefined)
  assert.equal(captions.at(-1), '')
  assert(!shots.some((s) => s.clip === 'pecoAfter'))
})

test('no bank or a large frame skip still gives a legible pump without replaying the whole counter', () => {
  const { frame, captions, tones, f } = station({ missing: true })
  frame(0, { phase: 'pump' })
  frame(0.8, { phase: 'pump', litres: 10 })
  assert.equal(captions.at(-1), lines.pecoCoupon)
  assert(tones.length > 0 && tones.length <= 3)
  frame(0.9, { phase: 'drive' })
  frame(1.7, { phase: 'drive' })
  assert.equal(captions.at(-1), lines.pecoRoad)
  frame(4, undefined)
  assert.equal(f.background.gain.value, 1)
})
