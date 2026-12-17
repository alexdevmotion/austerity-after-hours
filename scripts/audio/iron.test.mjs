import assert from 'node:assert/strict'
import test from 'node:test'
import { forge, ironRate, SpannerAudio } from '../../src/audio/iron.ts'

const rms = (x) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length)
const band = (x, start, end) => rms(x.subarray(Math.round(start * ironRate), Math.round(end * ironRate)))

test('the spanner seats, swings, strikes and deflects with distinct attacks and clean releases', () => {
  const [draw, swing, hit, guard] = ['ironDraw', 'ironSwing', 'ironHit', 'ironGuard'].map(forge)
  for (const x of [draw, swing, hit, guard]) {
    assert(x.every((v) => Number.isFinite(v) && Math.abs(v) < 1))
    assert(x[0] === 0 && x.at(-1) === 0 && rms(x) > 0.05)
  }
  assert(band(draw, 0.24, 0.28) > 3 * band(draw, 0.2, 0.23))
  assert(band(swing, 0.095, 0.15) > 3 * band(swing, 0.18, 0.24))
  assert(band(hit, 0, 0.07) > band(guard, 0, 0.07))
  assert(band(guard, 0.27, 0.34) > 2 * band(hit, 0.27, 0.34))
})

test('each strike shares the cached take but has independent pan, level and distance filtering', (t) => {
  const idle = [],
    levels = [],
    sources = [],
    filters = [],
    sides = []
  t.mock.method(globalThis, 'setTimeout', (callback) => idle.push(callback))
  const node = () => ({
    connect(to) {
      this.to = to
    },
  })
  const f = {
    space: {},
    bus(to, level) {
      levels.push(level)
      return { to }
    },
    ctx: {
      createBuffer(_, length) {
        const samples = new Float32Array(length)
        return { getChannelData: () => samples }
      },
      createBufferSource() {
        const source = {
          ...node(),
          playbackRate: {},
          start(at) {
            this.at = at
          },
        }
        sources.push(source)
        return source
      },
      createStereoPanner() {
        const side = { ...node(), pan: {} }
        sides.push(side)
        return side
      },
      createBiquadFilter() {
        const filter = { ...node(), frequency: {}, Q: {} }
        filters.push(filter)
        return filter
      },
    },
  }
  const iron = new SpannerAudio(f)
  iron.play('ironHit', 1, 1, -0.75, 0)
  for (const render of idle) render()
  iron.play('ironHit', 2, 0.2, 0.81, 24)
  assert.equal(sources[0].buffer, sources[1].buffer)
  assert.equal(sources[0].to, sides[0])
  assert.equal(sources[1].to, filters[0])
  assert.equal(filters[0].to, sides[1])
  assert.equal(sides[1].to.to, f.space)
  assert.deepEqual(
    sources.map((s) => s.at),
    [1, 2]
  )
  assert.deepEqual(
    sides.map((s) => s.pan.value),
    [-0.75, 0.81]
  )
  assert.equal(levels[1] / levels[0], 0.2)
  assert(filters[0].frequency.value < 6000)
})
