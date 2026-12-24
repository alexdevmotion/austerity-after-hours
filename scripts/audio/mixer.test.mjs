import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import test from 'node:test'

// Vite turns recordings into URLs and reads JSON without an import attribute.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.endsWith('?url'))
      return { url: `data:text/javascript,export default "${/\w+(?=\.mp3)/.exec(specifier)}"`, shortCircuit: true }
    const found = next(specifier, context)
    return specifier.endsWith('.json') ? { ...found, importAttributes: { type: 'json' } } : found
  },
})
const { Field } = await import('../../src/audio/field.ts')
const { preferences } = await import('../../src/preferences.ts')

function mixer() {
  const param = (value = 0) => ({
    value,
    setTargetAtTime(v) {
      this.value = v
    },
  })
  const node = (gain) => ({ gain: gain && param(1), outputs: [], connect(to) { this.outputs.push(to) } }) // prettier-ignore
  const destination = node()
  const f = new Field({
    destination,
    sampleRate: 100,
    currentTime: 0,
    createGain: () => node(true),
    createConvolver: () => node(),
    createDynamicsCompressor: () => ({ ...node(), threshold: {}, knee: {}, ratio: {}, attack: {}, release: {} }),
    createBiquadFilter: () => ({ ...node(), frequency: {}, Q: {} }),
    createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }),
    decodeAudioData: async () => ({ sampleRate: 100, getChannelData: () => new Float32Array(100) }),
  })
  f.master.gain.value = 1
  /** How loud something played into this bus comes out, over every route. */
  const heard = (bus) =>
    bus === destination ? 1 : (bus.gain?.value ?? 1) * bus.outputs.reduce((sum, to) => sum + heard(to), 0)
  return { f, heard }
}
const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-9, `${message}: ${a} instead of ${b}`)
const full = { master: 1, music: 1, voices: 1, effects: 1 }
const routes = {
  music: (f) => [f.music, f.tunes, f.direct.music],
  voices: (f) => [f.voice, f.direct.voices],
  effects: (f) => [f.street, f.space, f.outside, f.direct.effects],
}

test('full volume keeps the original balance and the echo off the buildings', () => {
  Object.assign(preferences.levels, full)
  const { f, heard } = mixer()
  for (const bus of [f.space, f.music, f.tunes, f.outside]) near(heard(bus), 1.38, 'with echo')
  for (const bus of [f.street, f.voice, ...Object.values(f.direct)]) near(heard(bus), 1, 'without echo')
  f.scene.gain.value = 0.5
  near(heard(f.space), 0.69, 'an announcement lowers the street')
  near(heard(f.music), 0.69, 'and its music')
  near(heard(f.voice), 1, 'but not the announcement')
})

test('each volume slider moves every route of its own channel and no other', () => {
  for (const slider of Object.keys(routes)) {
    Object.assign(preferences.levels, full)
    const { f, heard } = mixer()
    const before = Object.fromEntries(Object.entries(routes).map(([id, of]) => [id, of(f).map(heard)]))
    for (const level of [0.5, 0]) {
      preferences.levels[slider] = level
      f.balance()
      for (const [id, of] of Object.entries(routes))
        for (const [i, bus] of of(f).entries())
          near(heard(bus), before[id][i] * (id === slider ? level ** 2 : 1), `${id} with ${slider} at ${level}`)
    }
  }
  Object.assign(preferences.levels, full)
})

const settle = () => new Promise((resolve) => setTimeout(resolve))
function network(t) {
  const asked = []
  const down = new Set()
  t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async (file) => {
    asked.push(file)
    if (down.has(file)) throw Error('offline')
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }
  })
  return { asked, down }
}

test('only the opening jingle competes with the city for the connection', async (t) => {
  const { asked } = network(t)
  const { f } = mixer()
  let arrive
  f.request(new Promise((resolve) => (arrive = resolve)))
  await settle()
  assert.deepEqual(asked, ['score'])
  assert.ok(f.scoreReady && !f.ready)
  assert.ok(f.radioPending, 'the radio hisses until its songs arrive')
  arrive()
  await settle()
  assert.deepEqual(
    asked.slice(0, 3),
    ['score', 'field', 'story'],
    'the street and the story come before the radio'
  )
  assert.deepEqual(asked.slice(3).sort(), ['plan', 'recorder', 'tricolor'])
  assert.ok(f.ready && f.storyReady && f.radioReady && f.recorderReady)
})

test('a recording that failed to download is asked for again when play resumes, and no other', async (t) => {
  const { asked, down } = network(t)
  const { f } = mixer()
  for (const file of ['field', 'story', 'plan']) down.add(file)
  f.request()
  await settle()
  assert.ok(!f.ready && !f.storyReady && !f.radioReady && !f.radioPending)
  down.clear()
  asked.length = 0
  f.request()
  await settle()
  assert.deepEqual(asked, ['field', 'story', 'plan'])
  assert.ok(f.ready && f.storyReady && f.radioReady)
  f.request()
  await settle()
  assert.equal(asked.length, 3)
})
