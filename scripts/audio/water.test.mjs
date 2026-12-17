import assert from 'node:assert/strict'
import test from 'node:test'
import { equipmentRate } from '../../src/audio/equipment.ts'
import { WaterAudio, wreckPan } from '../../src/audio/water.ts'
import { waterTake } from '../../src/audio/water-sounds.ts'

function energy(x, from, to) {
  const values = x.subarray(Math.round(from * equipmentRate), Math.round(to * equipmentRate))
  return values.reduce((total, n) => total + n * n, 0) / values.length
}

test('the launch, bell, two whistle blasts and lifting blades have distinct envelopes and no clipped edges', () => {
  const names = [
    'lap',
    'sweep',
    'hand',
    'air',
    'blade',
    'lift',
    'timber',
    'plate',
    'pushboat',
    'landboat',
    'buoy',
    'lifeguard',
  ]
  const audio = Object.fromEntries(names.map((kind) => [kind, waterTake(kind)]))
  for (const [kind, samples] of Object.entries(audio)) {
    assert(
      samples.every((v) => Number.isFinite(v) && Math.abs(v) < 1),
      kind
    )
    assert(samples[0] === 0 && samples.at(-1) === 0, kind)
    assert(energy(samples, 0, 0.6) > 0.0001, kind)
  }
  assert(Object.values(audio).reduce((sum, x) => sum + x.byteLength, 0) < 1.1 * 1024 ** 2)
  const gap = energy(audio.lifeguard, 0.228, 0.305)
  assert(energy(audio.lifeguard, 0.034, 0.12) > 200 * gap)
  assert(energy(audio.lifeguard, 0.401, 0.79) > 200 * gap)
  assert(energy(audio.buoy, 0.72, 0.94) > 5 * energy(audio.buoy, 1.35, 1.65))
  assert(energy(audio.plate, 0.53, 1.01) > 10 * energy(audio.plate, 1.88, 2.32))
  assert(energy(audio.pushboat, 0.58, 0.69) > 0.017)
  assert(energy(audio.landboat, 0, 0.15) > 6 * energy(audio.landboat, 0.51, 0.79))
  assert(energy(audio.lift, 0.411, 0.62) > 0.0001)
})

const ocean = { x: 1173, z: 755 }
function rig(t) {
  t.mock.method(globalThis, 'setTimeout', () => {})
  const param = () => ({
    setTargetAtTime(value) {
      this.value = value
    },
  })
  const node = () => ({
    connect() {},
    frequency: param(),
    Q: param(),
    gain: param(),
    pan: param(),
    delayTime: param(),
  })
  const ctx = {
    state: 'running',
    currentTime: 0,
    createBiquadFilter: node,
    createStereoPanner: node,
    createDelay: node,
  }
  const wake = [],
    voices = []
  const water = new WaterAudio({
    ctx,
    bus: node,
    loop:
      () =>
      (...args) =>
        wake.push(args),
  })
  t.mock.method(water.bank, 'play', (kind, at, level, pan, distance, pitch) => {
    const source = {
      stop(time) {
        this.until = time
      },
    }
    const voice = { kind, at, level, pan, distance, pitch, source, gain: param() }
    voices.push(voice)
    return voice
  })
  const step = (time, phase, patch = {}, spot = ocean, yaw = 0) => {
    ctx.currentTime = time
    water.update({ kind: 'swim', effort: 1, speed: 1.68, phase, wreck: 0, fast: false, ...patch }, spot, yaw, time)
  }
  const sounds = (kind) => voices.filter((v) => v.kind === kind)
  return { ctx, water, wake, voices, sounds, step }
}

test('breaststroke pulls together, crawl alternates and repeating a frame cannot make another stroke', (t) => {
  const { step, sounds } = rig(t)
  step(0, 0)
  step(0.54, 0.38)
  assert.equal(sounds('sweep').length, 2)
  assert.equal(sounds('air').length, 0)
  step(0.56, 0.39)
  step(0.74, 0.52)
  assert.equal(sounds('air').length, 1)
  for (const [i, p] of [0.96, 0.02, 0.02, 0.38, 0.54, 0.79, 0.78, 0.96, 0.04].entries())
    step(1.3 + i * 0.14, p, { fast: true })
  assert.deepEqual(
    sounds('hand').map((v) => Math.sign(v.pan)),
    [1, -1, 1]
  )
  assert.equal(sounds('air').length, 2)
  step(3, 0.38, { effort: 0 })
  step(3.2, 0.72, { effort: 0 })
  step(3.6, 0.01, { effort: 0 })
  assert.equal(sounds('sweep').length, 2)
})

test('rowlocks follow the paired catch and .46 extraction at low frame rates, while coasting leaves only wash', (t) => {
  const { step, sounds, wake } = rig(t)
  const row = { kind: 'boat', speed: 3.2 }
  const phases = [0, 0.28, 0.46, 0.49, 0.79, 0.99, 0.05]
  for (const [i, p] of phases.entries()) step(i * 0.35, p, row)
  assert.equal(sounds('blade').length, 4)
  const [left, right] = sounds('lift')
  assert.equal(sounds('lift').length, 2)
  assert(left.at > 0.69 && left.at < 0.72 && left.at < right.at)
  assert(left.pan < -0.6 && right.pan > 0.6 && right.pitch !== left.pitch)
  step(2.4, 0.51, { ...row, effort: 0 })
  assert.equal(sounds('lift').length, 2)
  const speed = wake.at(-1)
  step(3, 0.92, { ...row, effort: 0, speed: 0 })
  assert(speed[0] > wake.at(-1)[0] && speed[1] > wake.at(-1)[1])
})

test('a moored boat starts from rest on the first pull and the stereo image follows a look back', (t) => {
  const { step, sounds } = rig(t)
  const boat = { kind: 'boat', effort: 0, speed: 0 }
  const facing = { ...ocean, yaw: 0 }
  step(0, 0, boat, facing)
  step(0.7, 0, boat, facing)
  assert.equal(sounds('blade').length, 0)
  step(0.74, 0.005, { ...boat, effort: 0.13 }, facing)
  step(0.78, 0.019, { ...boat, effort: 0.24 }, facing)
  step(1.7, 0.46, { ...boat, effort: 1 }, facing, Math.PI)
  assert.deepEqual(
    sounds('blade').map((v) => Math.sign(v.pan)),
    [-1, 1]
  )
  assert.deepEqual(
    sounds('lift').map((v) => Math.sign(v.pan)),
    [1, -1]
  )
})

test('a sheltered lake is quieter than the sea and the ship reflects on the near side of its hull', (t) => {
  const { ctx, water, step, wake, sounds } = rig(t)
  step(0, 0, { effort: 0, speed: 0 }, { x: 910, z: 933 })
  const sheltered = wake.at(-1)[0]
  step(0, 0, { effort: 0, speed: 0 })
  assert(wake.at(-1)[0] > sheltered)
  assert(wreckPan(ocean, 0) > 0.9 && wreckPan(ocean, Math.PI) < -0.9)
  assert(wreckPan({ x: 1173, z: 790 }, 0) > 0.9)
  assert(wreckPan({ x: 1225, z: 790 }, 0) < -0.9)
  step(0.3, 0.18, { wreck: 0.5 })
  const farther = water.echo.delayTime.value
  assert(water.send.value > 0 && water.side.pan.value > 0)
  step(0.6, 0.45, { wreck: 1 }, ocean, Math.PI)
  assert(water.send.value > 0.3 && water.side.pan.value < 0 && water.echo.delayTime.value < farther)
  assert.equal(sounds('plate').length, 1)
  ctx.currentTime = 0.72
  water.update(undefined, ocean, 0, 0.72)
  assert.equal(water.send.value, 0)
  assert.equal(wake.at(-1)[0], 0)
})

test('one contact cannot ring every frame and pause retires even the delayed second oar', (t) => {
  const { ctx, water, step, voices, sounds, wake } = rig(t)
  ctx.state = 'suspended'
  water.play('pushboat', 0, 1, 0, 1)
  assert.equal(voices.length, 0)
  ctx.state = 'running'
  step(1, 0, { kind: 'boat' })
  for (let i = 0; i < 8; i++) {
    for (const cue of ['pushboat', 'landboat', 'buoy', 'lifeguard']) water.play(cue, 1 + i * 0.012, 0.63, 0.4, 9)
  }
  for (const cue of ['pushboat', 'landboat', 'buoy', 'lifeguard']) {
    assert.equal(sounds(cue).length, 1)
    const v = sounds(cue)[0]
    assert.equal(v.distance, 9)
    assert.equal(v.pan, 0.4)
    assert.equal(v.level, 0.63)
  }
  water.pause()
  assert(voices.every((v) => v.source.until <= 1.05 && v.gain.value === 0))
  assert.equal(wake.at(-1)[0], 0)
  assert.equal(water.active.size, 0)
  step(5, 0, { kind: 'boat' })
  assert.equal(sounds('blade').length, 2)
  step(5.1, 0.76, { kind: 'boat' })
  assert.equal(sounds('lift').length, 0)
})
