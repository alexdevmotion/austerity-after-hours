import assert from 'node:assert/strict'
import test from 'node:test'
import { Sharpness, shares } from '../src/render/sharpness.ts'

/** Play for a while. `cost` is how long one frame takes at a share of the pixels. */
function play(seconds, cost, sharpness = new Sharpness()) {
  const seen = [sharpness.share]
  for (let time = 0, frame = 0; time < seconds; frame++) {
    const dt = cost(sharpness.share, time, frame)
    sharpness.sample(dt)
    time += dt
    if (sharpness.share !== seen.at(-1)) seen.push(sharpness.share)
  }
  return { seen, end: sharpness.share, sharpness }
}
/** A screen shows a frame at its next refresh. */
const at = (hertz) => (work) => Math.max(1, Math.ceil(work * hertz - 1e-6)) / hertz

test('a slow graphics card gets fewer pixels until the game keeps up', () => {
  const work = (share) => 0.004 + 0.029 * share
  const { end } = play(60, (share) => at(60)(work(share)))
  assert.ok(end < 1)
  assert.equal(at(60)(work(end)), 1 / 60, 'sixty frames a second')
})
test('a fast card, a fast screen and a single long stall change nothing', () => {
  assert.deepEqual(play(120, () => 1 / 60).seen, [1])
  assert.deepEqual(play(120, () => 1 / 144).seen, [1])
  assert.deepEqual(play(120, (_, _t, frame) => (frame % 600 === 599 ? 0.7 : 1 / 60)).seen, [1])
})
test('fewer pixels are given back when they gain nothing', () => {
  const { seen, end } = play(300, () => 1 / 30)
  assert.deepEqual(seen, [...shares, 1], 'one try, then full detail for good')
  assert.equal(end, 1)
})
test('the finer picture returns once the slow part is over', () => {
  const { seen, end } = play(180, (share, time) => at(60)(time < 30 ? 0.004 + 0.024 * share : 0.009))
  assert.ok(Math.min(...seen) < 1)
  assert.equal(end, 1)
})
test('a card that can almost manage it is not asked over and over', () => {
  const { seen } = play(1800, (share) => at(60)(0.004 + 0.014 * share))
  assert.equal(at(60)(0.004 + 0.014 * 0.75), 1 / 60)
  assert.ok(seen.length < 12, seen.length + ' changes in half an hour')
})
test('a busy spell now and then does not blur the picture for longer each time', () => {
  let blurred = 0
  const { end } = play(7200, (share, time) => {
    const dt = time % 300 < 5 ? 1 / 40 : 1 / 60
    if (share < 1) blurred += dt
    return dt
  })
  assert.ok(blurred > 0 && blurred < 7200 * 0.2, Math.round(blurred) + ' of 7200 seconds')
  assert.equal(end, 1)
})
test('a 50 Hz screen gets its detail back, and a hitch alone never takes it', () => {
  const { seen, end } = play(600, (_, time, frame) =>
    time > 60 && time < 66 ? 1 / 35 : frame % 700 === 699 ? 0.15 : 1 / 50
  )
  assert.ok(Math.min(...seen) < 1)
  assert.equal(end, 1)
  assert.deepEqual(play(600, (_, _t, frame) => (frame % 700 === 699 ? 0.15 : 1 / 50)).seen, [1])
})
test('a new setting starts from full detail', () => {
  const { sharpness } = play(30, (share) => 0.004 + 0.029 * share)
  assert.ok(sharpness.share < 1)
  sharpness.reset()
  assert.equal(sharpness.share, 1)
})
