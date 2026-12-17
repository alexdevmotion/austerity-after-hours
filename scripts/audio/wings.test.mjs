import assert from 'node:assert/strict'
import test from 'node:test'
import { Wings, wingbeats } from '../../src/audio/wings.ts'

test('the returning wing is quieter than the downstroke and the loop closes at zero', () => {
  const wave = wingbeats()
  assert(wave[0] === 0)
  assert(wave.at(-1) === 0)
  assert(wave.every((x) => Number.isFinite(x) && Math.abs(x) < 1))
  const energy = (start) => wave.subarray(start, start + 1800).reduce((sum, x) => sum + x * x, 0)
  for (let i = 0; i < wave.length; i += 3600) assert(energy(i) > 3 * energy(i + 1800))
})

test('one takeoff fans out on the correct side, slows down, fades and releases every loop', () => {
  const starts = [],
    handles = [],
    gains = []
  const param = () => ({
    setValueAtTime(value) {
      this.start = value
    },
    linearRampToValueAtTime(value) {
      this.end = value
    },
    exponentialRampToValueAtTime(value) {
      this.end = value
    },
  })
  const f = {
    bus() {
      const gain = param()
      gains.push(gain)
      return { gain }
    },
    ctx: {
      createBuffer(_, length) {
        return { getChannelData: () => new Float32Array(length) }
      },
      createBufferSource() {
        const node = {
          playbackRate: param(),
          connect(side) {
            this.side = side
          },
          start(t) {
            starts.push(t)
          },
          stop(t) {
            this.end = t
          },
        }
        handles.push(node)
        return node
      },
      createStereoPanner() {
        return { pan: param(), connect() {} }
      },
    },
  }
  const flock = new Wings(f)
  flock.play(1, 1, -0.75)
  flock.play(1.02, 1, -0.75)
  flock.play(3, 0.2, 0.75)
  assert.equal(starts.length, 10)
  assert(Math.abs(gains[5].start / gains[0].start - 0.2) < 1e-8)
  for (const [i, bird] of handles.entries()) {
    assert(bird.loop && bird.end > starts[i] && bird.end < starts[i] + 1.2)
    assert.equal(bird.buffer, handles[0].buffer)
    assert(bird.playbackRate.end < bird.playbackRate.start)
    assert(gains[i].end < gains[i].start * 0.02)
    assert(Math.abs(bird.side.pan.end) <= 1)
    assert.equal(Math.sign(bird.side.pan.end), i < 5 ? -1 : 1)
  }
})
