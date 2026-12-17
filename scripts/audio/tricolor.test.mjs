import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const asset = (name) => fileURLToPath(new URL('../../src/audio/' + name, import.meta.url))
const rate = 24000
const banks = { tricolor: 28.8, shortwave: 20.6 }

test('the two independent receiver cuts match their 24 kHz mono banks', () => {
  for (const [name, seconds] of Object.entries(banks)) {
    const index = JSON.parse(readFileSync(asset(name + '.json'), 'utf8'))
    assert.deepEqual(index, { [name]: [0.21, seconds] })
    const data = readFileSync(asset(name + '.mp3'))
    // 80 kbps CBR, calibration lead, end pad and a few frames of MP3 padding.
    assert.ok(Math.abs(data.length / 10000 - seconds - 0.27) < 0.15)
    const info = data.indexOf('Info')
    assert.ok(info >= 13)
    // An MPEG-2 Layer III mono frame has nine bytes of side information.
    assert.equal(data.readUInt32BE(info - 13) >>> 6, 0xfff394c0 >>> 6)
  }
})

function rms(x, a, b) {
  const part = x.subarray(Math.round(a * rate), Math.round(b * rate))
  return Math.sqrt(part.reduce((sum, sample) => sum + sample * sample, 0) / part.length)
}

test('the radio aligns both cuts, with a drum call, held cadence and a pause before sign-off', (t) => {
  for (const [name, duration] of Object.entries(banks)) {
    const decoded = spawnSync('ffmpeg', ['-v', 'error', '-i', asset(name + '.mp3'), '-f', 'f32le', 'pipe:1'], {
      maxBuffer: 4 * 1024 * 1024,
    })
    if (decoded.error?.code === 'ENOENT') return t.skip('Install FFmpeg to check decoded audio')
    assert.equal(decoded.status, 0, decoded.stderr?.toString())
    const { stdout } = decoded
    const pcm = new Float32Array(stdout.buffer, stdout.byteOffset, stdout.length / 4)
    assert.equal(pcm.length, Math.round((duration + 0.27) * rate))
    let mark = 0
    for (let i = 1; i < 0.12 * rate; i++) if (Math.abs(pcm[i]) > Math.abs(pcm[mark])) mark = i
    assert.ok(Math.abs(mark - 0.05 * rate) <= 1 && Math.abs(pcm[mark]) > 0.45)
    const music = pcm.subarray(Math.round(0.21 * rate))
    assert.ok(music.every((s) => Number.isFinite(s) && Math.abs(s) < 0.95))
    assert.ok(rms(music, duration - 0.15, duration) < 0.002)
    if (name === 'tricolor') {
      assert.ok(rms(music, 0.15, 1.8) > 0.02)
      assert.ok(rms(music, 24.9, 26.9) > 0.08)
    } else {
      for (const [a, b] of [
        [0.3, 2.46],
        [3.13, 8.34],
        [8.9, 13.61],
        [14.14, 17.01],
        [18.08, 20],
      ]) {
        assert.ok(rms(music, a, b) > 0.075)
        assert.ok(rms(music, a - 0.25, a - 0.04) < 0.001)
      }
      assert.ok(rms(music, 17.08, 18.02) < 0.001)
    }
  }
})
