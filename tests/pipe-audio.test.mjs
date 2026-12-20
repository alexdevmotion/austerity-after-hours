import test from 'node:test'
import assert from 'node:assert/strict'
import { streetCue } from '../src/audio/signatures.ts'

function taps(cue) {
  const room = {},
    strikes = [],
    tones = []
  const field = {
    burst(at, hz, duration, level, pan, to, attack) {
      assert.equal(to, room)
      assert.ok(attack <= 0.002 && duration < 0.08)
      strikes.push({ at, pan })
    },
    shot(clip, at, level, pan, rate, to, duration) {
      assert.equal(to, room)
      assert.equal(clip, 'clang')
      assert.ok(duration < 0.15)
    },
    note(wave, at, hz, duration, level, pan, glide, attack, to) {
      assert.equal(to, room)
      assert.ok(attack <= 0.002 && duration <= 0.3)
      tones.push({ at, hz, level, pan })
    },
  }
  streetCue(field, {}, cue, 2, room)
  return strikes.map(({ at, pan }) => {
    const ring = tones.filter((n) => n.at === at && n.pan === pan)
    assert.ok(ring.length >= 2)
    return ring.sort((a, b) => b.level - a.level)[0]
  })
}

test('the two heating pipes answer immediately with repeatable low and high notes on opposite sides', () => {
  const left = taps('pipeLeft')
  const right = taps('pipeRight')
  assert.deepEqual(taps('pipeLeft'), left)
  assert.deepEqual(taps('pipeRight'), right)
  assert.equal(left.length, 1)
  assert.equal(right.length, 1)
  assert.equal(left[0].at, 2)
  assert.equal(right[0].at, 2)
  assert.ok(left[0].pan < 0 && right[0].pan > 0)
  assert.ok(Math.abs(right[0].hz / left[0].hz - 1.5) < 0.01)
})

test('the upstairs answer leaves room for the player, then the building replies on both risers', () => {
  const reply = taps('pipeReply')
  const vote = taps('pipeVote')
  const [local] = taps('pipeLeft')
  assert.equal(reply.length, 2)
  assert.ok(reply[0].at > local.at + 0.08 && reply[1].at + 0.3 < local.at + 0.55)
  assert.ok(reply.every((tap) => tap.level < local.level))
  assert.ok(vote.length > reply.length)
  assert.ok(vote.every((tap, i) => tap.at - (vote[i - 1] ?? local).at > 0.08))
  assert.ok(vote.some((tap) => tap.pan < 0) && vote.some((tap) => tap.pan > 0))
  assert.ok(vote.at(-1).hz > vote[0].hz && vote.at(-1).at + 0.3 < local.at + 1.1)
})
