import assert from 'node:assert/strict'
import test from 'node:test'
import { equipmentRate } from '../../src/audio/equipment.ts'
import { SignalAudio, signalTake } from '../../src/audio/flare.ts'

function rms(samples, from, to) {
  const slice = samples.subarray(Math.round(from * equipmentRate), Math.round(to * equipmentRate))
  return Math.sqrt(slice.reduce((sum, n) => sum + n * n, 0) / slice.length)
}

test('signal recordings have clean edges, a falling flight, a rippling burst and a timed latch', () => {
  const takes = ['flareDraw', 'flareFire', 'flareBloom', 'flareLoad'].map(signalTake)
  const [draw, flight, bloom, load] = takes
  for (const samples of takes) {
    assert(samples.every((v) => Number.isFinite(v) && Math.abs(v) < 1))
    assert(samples[0] === 0 && samples.at(-1) === 0)
  }
  assert(takes.reduce((bytes, samples) => bytes + samples.byteLength, 0) < 450 * 1024)
  assert(rms(draw, 0.26, 0.33) > 5 * rms(draw, 0.38, 0.46))
  assert(rms(flight, 0, 0.03) > 3 * rms(flight, 0.15, 0.22))
  assert(rms(flight, 0.38, 0.46) > 3 * rms(flight, 0.85, 0.94))
  assert(rms(bloom, 0.26, 0.33) > 2 * rms(flight, 0.26, 0.33))
  assert(rms(bloom, 0.51, 0.64) > 0.02)
  assert.equal(load.length, Math.round(1.65 * equipmentRate))
  assert(rms(load, 0.15, 0.22) > 0.12)
  assert(rms(load, 1.41, 1.54) > 8 * rms(load, 1.24, 1.3))
  assert(rms(load, 1.58, 1.65) < 0.009)
})

test('a close burst interrupts only the whistle, and the chamber cannot ring out after pause', (t) => {
  const idle = [],
    sources = [],
    buffers = [],
    levels = [],
    sides = []
  t.mock.method(globalThis, 'setTimeout', (callback) => idle.push(callback))
  const connect = () => {}
  const ctx = {
    state: 'suspended',
    currentTime: 0,
    createBuffer(channels, length, rate) {
      assert.equal(channels, 1)
      assert.equal(rate, equipmentRate)
      const pcm = new Float32Array(length)
      buffers.push(pcm)
      return { getChannelData: () => pcm }
    },
    createBufferSource() {
      const source = {
        playbackRate: {},
        connect,
        start(at) {
          this.startAt = at
        },
        stop(at) {
          this.stopAt = at
        },
      }
      sources.push(source)
      return source
    },
    createStereoPanner() {
      const pan = {}
      sides.push(pan)
      return { pan, connect }
    },
    createBiquadFilter: () => ({ connect, Q: {}, frequency: {} }),
  }
  const space = {}
  const audio = new SignalAudio({
    ctx,
    space,
    bus(to, gain) {
      assert.equal(to, space)
      levels.push(gain)
      return { gain: { setTargetAtTime: () => {} } }
    },
  })
  audio.play('flareFire', 0, 1, 0, 0)
  assert.equal(sources.length + buffers.length + idle.length, 0)
  ctx.state = 'running'
  audio.play('flareFire', 1, 1, -0.3, 0)
  for (const render of idle) render()
  audio.play('flareLoad', 1.2, 1, 0.14, 0)
  audio.play('flareBloom', 1.5, 0.46, 0.82, 13)
  assert.deepEqual(
    sides.map((s) => s.value),
    [-0.3, 0.14, 0.82]
  )
  assert.equal(sources[1].playbackRate.value, 1)
  assert(sources[0].stopAt > 1.5 && sources[0].stopAt < 1.55)
  assert.equal(sources[1].stopAt, undefined)
  ctx.currentTime = 1.55
  audio.pause()
  assert(sources.every((source) => source.stopAt < 1.61))
  audio.play('flareFire', 2, 0.25, 0, 20)
  audio.play('flareBloom', 2, 1, 0, 1)
  assert.equal(levels[3] / levels[0], 0.25)
  assert.equal(sources[0].buffer, sources[3].buffer)
  assert(sources[3].stopAt > 2.08 && sources[3].stopAt < 2.12)
  audio.play('flareLoad', 2.2, 1, 0, 0)
  audio.play('flareDraw', 2.4, 1, 0, 0)
  assert(sources[5].stopAt > 2.4 && sources[5].stopAt < 2.45)
  assert.equal(sources[4].stopAt, undefined, 'holstering leaves the burst in the world')
  assert.equal(buffers.length, 4)
})
