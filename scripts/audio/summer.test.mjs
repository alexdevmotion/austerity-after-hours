import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import test from 'node:test'
import { beachSpeakers, coast } from '../../src/litoral.ts'
import { Summer, beachMix, beachSlot } from '../../src/audio/beach.ts'
import { summerScript, summerEnglish } from '../../src/audio/summer-lines.ts'
import { VolleyAudio, volleyTake } from '../../src/audio/volley.ts'
import cuts from '../../src/audio/summer.json' with { type: 'json' }
import notices from '../../src/audio/summer-notices.json' with { type: 'json' }

test('the Costinești PA, Ring and the two sides of the breakwater are distinct spaces', () => {
  for (const pole of beachSpeakers) assert(beachMix(pole, 0).pa > 0.8)
  for (const p of [coast.arrival, coast.court, coast.obelisk, coast.dj]) {
    const { pa, ring } = beachMix(p, 0)
    assert(pa > 0.5)
    assert.equal(ring, 0)
  }
  assert.equal(beachMix(coast.dance, 0).ring, 1)
  assert.equal(beachMix(coast.dance, 0).pa, 0)
  for (const p of [coast.lake, { x: 984, z: 596 }, { x: 624, z: 984 }, { x: 0, z: 0 }]) {
    const { pa, sea, ring } = beachMix(p, 0)
    assert.equal(pa + sea + ring, 0)
  }
  const east = { x: 1096, z: 906 },
    west = { x: 624, z: 906 }
  assert(beachMix(east, 0).waterPan > 0.85)
  assert(beachMix(west, 0).waterPan < -0.85)
  assert.equal(beachMix(west, 0).pa, 0)
  assert(beachMix(east, -Math.PI / 2).sea > 2 * beachMix(east, Math.PI / 2).sea)
  assert(beachMix(coast.obelisk, 0).pan < 0 && beachMix(coast.obelisk, Math.PI).pan > 0)
  for (let z = 730; z < 1070; z += 0.5) {
    const a = beachMix({ x: 1039, z }, Math.PI / 2),
      b = beachMix({ x: 1039, z: z + 0.5 }, Math.PI / 2)
    assert(Math.abs(a.pan - b.pan) < 0.08 && Math.abs(a.pa - b.pa) < 0.08)
  }
})

test('the local bank and translated cues agree with the recorded presenter and both choruses', () => {
  assert(statSync(new URL('../../src/audio/summer.mp3', import.meta.url)).size < 1_500_000)
  let end = 0
  for (const [clip, [start, length, rate = 1]] of Object.entries(cuts)) {
    assert(start > end + 0.1)
    end = start + length
    if (clip in summerScript) {
      assert.equal(notices[clip], summerScript[clip][0])
      assert.equal(summerEnglish(notices[clip]), summerScript[clip][1])
      assert(length / rate > 2 && length / rate < 6)
    }
  }
  assert(end * 24000 * 4 < 14 * 1024 ** 2)
  assert.equal(cuts.summerTrain[1], 88)
  assert.equal(cuts.summerRing[1], 30)
  assert.equal(beachSlot(9)?.clip, 'summerLost')
  assert.equal(beachSlot(9, true)?.clip, 'summerFound')
  assert.equal(beachSlot(9, true, true), undefined)
  for (const start of [16, 64]) {
    const titles = []
    for (let i = 0; i < 4; i++) {
      const t = start + i * 4 + 0.1
      const slot = beachSlot(t)
      assert(!slot.clip && summerEnglish(slot.text).startsWith('♪'))
      assert.equal(beachSlot(t, true), slot)
      titles.push(slot.text)
    }
    assert.equal(titles[0], titles[2])
    assert.equal(new Set(titles).size, 3)
  }
})

// The transport uses the sound card's clock. This double captures exactly
// which source was started, its seek position, and when it was retired.
function beachRig() {
  const sources = [],
    captions = [],
    loops = {}
  const param = () => ({
    setTargetAtTime(value) {
      this.value = value
    },
  })
  const node = () => ({
    connect() {},
    frequency: param(),
    Q: param(),
    pan: param(),
    gain: param(),
    delayTime: param(),
  })
  const f = {
    ctx: { currentTime: 0, createBiquadFilter: node, createDelay: node, createStereoPanner: node },
    requests: 0,
    radioReady: true,
    summerReady: false,
    prepareSummer() {
      this.requests++
    },
    loop(clip) {
      return (level) => {
        loops[clip] = level
      }
    },
    burst() {},
    bus: node,
    shot(clip, at, level, pan, rate, bus, duration, voices, offset = 0) {
      const s = {
        clip,
        at,
        offset,
        stop() {
          this.stopped = true
        },
      }
      sources.push(s)
      voices.push(s)
      const [, length, pitch = 1] = cuts[clip] ?? [0, 4.42]
      return length / pitch - offset
    },
  }
  const audio = new Summer(f, (text, seconds) => captions.push({ text, seconds }))
  const step = (time, override = {}, allowed = true, busy = false) => {
    f.ctx.currentTime = time
    return audio.update({ player: coast.arrival, yaw: 0, ...override }, allowed, busy)
  }
  return { audio, f, sources, captions, loops, step }
}

test('the PA makes one request per visit and yields to pause, personal radios and play on the court', () => {
  const { audio, f, sources, captions, loops, step } = beachRig()
  step(0)
  step(1)
  assert.equal(f.requests, 1)
  assert(!sources.length && !captions.length)
  audio.pause()
  step(2)
  assert.equal(f.requests, 2)
  f.summerReady = true
  step(2.5, {}, true, true)
  assert(!sources.length)
  step(3)
  step(3.55)
  assert.deepEqual(
    sources.map((s) => s.clip),
    ['summerTrain', 'summerID']
  )
  assert.equal(captions.at(-1).text, notices.summerID)
  step(4.5)
  audio.pause()
  assert(!audio.audible && sources.every((s) => s.stopped))
  assert.equal(captions.at(-1).text, '')
  step(14.5)
  assert(Math.abs(sources.at(-2).offset - 1.492) < 0.001)
  assert(Math.abs(sources.at(-1).offset - 0.984) < 0.001)
  step(15, { beach: true }, true, true)
  assert(sources.at(-1).stopped && !sources.at(-2).stopped)
  assert.equal(captions.at(-1).text, '')
  step(15.1)
  assert.equal(sources.length, 4)
  step(16, {}, false)
  assert(sources.every((s) => s.stopped))
  step(19, { player: coast.dance })
  assert(loops.summerRing > 0 && sources.length === 4)
  audio.pause()
  assert.equal(loops.summerRing, 0)
})

test('a late hand-in gets one thank-you in a break, never over the chorus or as a stale request', () => {
  const { audio, f, sources, captions, step } = beachRig()
  f.summerReady = true
  step(0)
  step(8.42)
  assert.equal(sources.at(-1).clip, 'summerLost')
  const returned = { keyReturned: true }
  step(17.1, returned)
  assert(captions.at(-1).text.startsWith('♪'))
  step(32.4, returned)
  assert.equal(sources.at(-1).clip, 'summerFound')
  step(40.44, returned)
  step(48.4, returned)
  assert.equal(sources.at(-1).clip, 'summerCourt')
  audio.interrupt()
  assert.equal(captions.at(-1).text, '')
  step(49, returned)
  assert.equal(captions.at(-1).text, '')
  step(68.1, returned)
  step(88.1, returned)
  step(96.6, returned)
  assert.deepEqual(
    sources.map((s) => s.clip),
    ['summerTrain', 'summerLost', 'summerFound', 'summerCourt', 'summerTrain']
  )
})

test('surf follows the shore and only looking out to sea invites the gulls', () => {
  const { audio, f, sources, loops, step } = beachRig()
  f.summerReady = true
  const p = { player: { x: 624, z: 906 }, yaw: Math.PI / 2 }
  step(0, p)
  step(8, { ...p, yaw: -Math.PI / 2 })
  assert(loops.summerSea > 0 && !sources.length)
  step(9, p)
  step(11, p)
  assert.deepEqual(
    sources.map((s) => s.clip),
    ['gulls']
  )
  audio.pause()
  assert(sources[0].stopped && !loops.summerSea)
})

test('swimming out releases the beach presenter, leaving the distant gulls on the wreck', () => {
  const { f, sources, captions, step } = beachRig()
  f.summerReady = true
  const waterSport = { kind: 'swim', wreck: 0 }
  step(0)
  step(0.65)
  assert.equal(captions.at(-1).text, notices.summerID)
  const player = { x: 1108, z: 845 }
  assert(beachMix(player, 0).pa < 0.23 && beachMix(player, 0).pa > 0.16)
  step(1, { player, waterSport })
  assert.equal(captions.at(-1).text, '')
  assert(sources.every((s) => s.stopped))
  step(8.42, { player: { x: 1170, z: 753 }, waterSport: { ...waterSport, wreck: 0.92 } })
  assert.equal(sources.at(-1).clip, 'gulls')
  assert(!sources.some((s) => s.clip === 'summerLost'))
})

test('a paid request can still play by the swimming school while the ordinary PA is too quiet', () => {
  const { audio, f, sources, step } = beachRig()
  f.summerReady = true
  const scene = { player: { x: 1108, z: 845 }, waterSport: { kind: 'swim', wreck: 0 }, yaw: 0 }
  step(0, scene)
  assert.equal(sources.length, 0)
  const paid = { ...scene, dedication: 1 }
  assert(audio.sponsored(paid))
  step(1, paid)
  assert.equal(sources.at(-1).clip, 'summerDana')
  step(2, { ...paid, player: { x: 1147, z: 846 } })
  assert(sources.every((s) => s.stopped))
})

test('five short court recordings have distinct attacks, finite samples and click-free edges', () => {
  const takes = ['serveBall', 'setBall', 'spikeBall', 'sandBall', 'beachPoint'].map(volleyTake)
  const energy = (x) => x.reduce((n, v) => n + v * v, 0)
  assert(takes.reduce((total, t) => total + t.byteLength, 0) < 170000)
  for (const t of takes) {
    assert(t[0] === 0 && t.at(-1) === 0)
    assert(t.every((v) => Number.isFinite(v) && Math.abs(v) < 1))
    assert(energy(t) > 20)
  }
  assert.equal(new Set(takes.map(energy)).size, 5)
  assert(energy(takes[4].subarray(3600)) > 100 * energy(takes[2].subarray(3600)))
})

test('Ring follows the challenge clock after late decoding, pauses and a new take', () => {
  const { audio, f, sources, loops, step } = beachRig()
  const dance = (take, time) => ({ player: coast.dance, disc: { take, time } })
  step(0, dance(1, 0))
  assert.equal(sources.length, 0)
  f.summerReady = true
  step(0.42, dance(1, 0.42))
  assert.equal(sources[0].clip, 'summerRing')
  assert.equal(sources[0].offset, 0.42)
  step(0.72, dance(1, 0.734))
  assert.equal(sources.length, 1)
  step(7.5, dance(1, 7.5))
  audio.pause()
  assert(sources[0].stopped)
  step(14, dance(1, 7.5))
  assert.equal(sources.at(-1).offset, 7.5)
  step(15, dance(1, 8.5))
  step(15.05, dance(2, 0))
  assert.equal(sources.at(-1).offset, 0)
  assert.equal(sources.length, 3)
  step(23.05, dance(2, 7.5))
  assert.equal(sources.at(-1).offset, 7.5)
  step(45.55, dance(2, 30))
  assert(sources.every((s) => s.stopped))
  assert(!loops.summerRing)
  step(46, { player: coast.dance })
  assert(loops.summerRing > 0.5)
})

test('Dana only airs after payment, with her own pickup, once the listener can hear it', () => {
  const { f, sources, step, audio, captions } = beachRig()
  f.summerReady = true
  const paid = { dedication: 1 }
  step(0)
  step(56.3)
  assert(!beachSlot(56.3))
  assert.deepEqual(
    sources.map((s) => s.clip),
    ['summerTrain']
  )
  step(64.42, paid, true, true)
  step(65.42, paid)
  step(67.52, { ...paid, player: coast.lake })
  assert.equal(sources.length, 1)
  step(73.52, paid)
  assert.equal(sources.at(-2).offset, 56)
  assert.equal(sources.at(-1).clip, 'summerDana')
  assert.equal(captions.at(-1).text, notices.summerDana)
  step(74.52, paid)
  audio.pause()
  step(93.52, paid)
  assert.equal(sources.at(-1).clip, 'summerDana')
  assert(sources.at(-1).offset > 0.95)
  step(99, paid)
  step(100.65, paid)
  assert(captions.at(-1).text.startsWith('♪'))
  step(121, paid)
  step(122, paid)
  assert.equal(sources.filter((s) => s.clip === 'summerDana').length, 2)
  step(123, { dedication: 2 })
  assert.equal(sources.filter((s) => s.clip === 'summerDana').length, 3)
})

test('a booth request waits for the receipt and repeats an interrupted link without a second fee', () => {
  const { f, sources, captions, step } = beachRig()
  const paid = { dedication: 1 }
  f.summerReady = true
  step(0, paid, true, true)
  assert.equal(sources.length, 0)
  step(1, paid)
  assert.deepEqual(
    sources.map((s) => s.clip),
    ['summerTrain', 'summerDana']
  )
  step(2, paid, true, true)
  assert.equal(captions.at(-1).text, '')
  assert(sources.at(-1).stopped)
  step(3, paid)
  assert.equal(sources.at(-1).clip, 'summerDana')
  assert.equal(sources.at(-1).offset, 0)
})

test('a paid chorus borrows the foreground only within hearing distance and gives it back at the coda', () => {
  const { f, step, audio } = beachRig()
  const request = { player: coast.radio, yaw: 0, dedication: 1 }
  assert(!audio.sponsored(request))
  f.summerReady = true
  assert(!audio.sponsored({ ...request, dedication: 0 }))
  assert(audio.sponsored(request))
  step(0, request)
  step(6, request)
  assert(audio.sponsored(request))
  assert(!audio.sponsored({ ...request, player: coast.lake }))
  step(18, request)
  assert(audio.sponsored(request))
  f.ctx.currentTime = 24.02
  assert(!audio.sponsored(request))
  assert(audio.sponsored({ ...request, dedication: 2 }))
})

test('resetting the request counter or changing games cancels an interrupted paid line', () => {
  const { f, step, audio, captions } = beachRig()
  f.summerReady = true
  step(0, { dedication: 1 })
  assert.equal(captions.at(-1).text, notices.summerDana)
  step(0.5, { dedication: 1 })
  audio.pause()
  step(9, { dedication: 0 })
  assert.equal(captions.at(-1).text, '')
  step(10, { dedication: 1 })
  assert.equal(captions.at(-1).text, notices.summerDana)
})

test('a same-tick point follows the landing and a pause cancels the queued whistle', (t) => {
  t.mock.method(globalThis, 'setTimeout', () => {})
  const sources = []
  const connect = () => {}
  const ctx = {
    state: 'running',
    currentTime: 1,
    createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }),
    createStereoPanner: () => ({ connect, pan: {} }),
    createBufferSource: () => {
      const source = {
        connect,
        playbackRate: {},
        start(at) {
          this.at = at
        },
        stop(at) {
          this.end = at
        },
      }
      sources.push(source)
      return source
    },
  }
  const court = new VolleyAudio({ ctx, bus: () => ({ gain: { setTargetAtTime() {} } }) })
  court.play('sandBall', 1, 1, 0.1, 3)
  court.play('beachPoint', 1, 1, 0, 1)
  assert.equal(sources[0].at, 1)
  assert(sources[1].at > 1.1 && sources[1].at < 1.2)
  ctx.currentTime = 1.025
  court.pause()
  assert(sources.every((s) => s.end < sources[1].at))
  ctx.state = 'suspended'
  court.play('serveBall', 2, 1, 0, 1)
  assert.equal(sources.length, 2)
})
