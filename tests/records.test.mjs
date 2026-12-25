import { test } from 'node:test'
import assert from 'node:assert/strict'

const disk = new Map()
globalThis.localStorage = {
  getItem: (k) => disk.get(k) ?? null,
  setItem: (k, v) => disk.set(k, v),
  removeItem: (k) => disk.delete(k),
}
const { bestEscape, recordEscape } = await import('../src/storage.ts')
const { Archive } = await import('../src/plan/archive.ts')
const { Pocket } = await import('../src/life/pocket.ts')
const { Profile } = await import('../src/achievements/profile.ts')
const { Simulation } = await import('../src/simulation.ts')
const { courses, sectorCount } = await import('../src/carpati/rally.ts')

const session = () =>
  new Simulation(
    [],
    () => {},
    () => {}
  )
const tape = Array.from({ length: sectorCount(0) }, (_, i) => 1000 * (i + 1))
const ghost = { style: 20, samples: Array(300).fill(0), splits: [1, 3, 5, 7, 10] }

// The shapes the game wrote before the realistic driving model.
const oldArchive = JSON.stringify({
  done: ['press', 'taxi', 'rally'],
  best: { press: 12, taxi: 80, rally: 10 },
  ghost,
  serviceStyle: 31,
})
const oldPocket = JSON.stringify({ lei: 55, dinners: 2, swimTime: 4100, rallyRecords: [tape, [], [], []] })

test('Driving times from the old cars read as unset, and everything else in the saves stays', () => {
  disk.set('after-hours:pursuit:v1:7', '26.1')
  assert.equal(bestEscape(7), 0)

  const archive = new Archive(oldArchive)
  assert.deepEqual([...archive.done], ['press', 'taxi', 'rally'])
  assert.deepEqual(archive.best, { press: 12, taxi: 80 })
  assert.equal(archive.ghost, undefined)
  assert.equal(archive.medal, false)

  const { book } = new Pocket(oldPocket)
  assert.deepEqual([book.lei, book.dinners, book.swimTime], [55, 2, 4100])
  assert.deepEqual(book.rallyRecords, [[], [], [], []])

  const g = session()
  const { road, ...old } = { ...g.state, stage: 'free', file: 3, best: 41 }
  g.load(JSON.stringify(old))
  assert.equal(g.state.best, 0)
  assert.equal(g.state.stage, 'free')
  assert.equal(g.state.file, 3)
})

test('Times set with the new cars survive a reload', () => {
  assert.ok(recordEscape(7, 48.2))
  assert.equal(bestEscape(7), 48.2)

  let raw = oldArchive
  const archive = new Archive(
    raw,
    (v) => (raw = v),
    () => raw
  )
  // Slower than the old time, and still the first record on the new road.
  assert.ok(archive.score('rally', 70, undefined))
  assert.equal(new Archive(raw).best.rally, 70)
  assert.equal(new Archive(raw).best.taxi, 80)

  let ledger = oldPocket
  const pocket = new Pocket(ledger, (v) => (ledger = v))
  assert.ok(pocket.post(courses[0].name, 0, {}, { rallyRecords: [tape, [], [], []] }))
  assert.deepEqual(new Pocket(ledger).book.rallyRecords[0], tape)

  const g = session()
  g.load(JSON.stringify({ ...g.state, best: 96 }))
  assert.equal(g.state.best, 96)
})

test('Achievements earned with the old cars are kept', () => {
  let raw = JSON.stringify({ rally: 1, midnight: 1, getaway: 1, stageDriver: 1, raceGold: 3 })
  const profile = new Profile(raw, (v) => (raw = v))
  profile.restore(null, new Archive(oldArchive), false, new Pocket(oldPocket).book)
  for (const id of ['rally', 'midnight', 'getaway', 'stageDriver']) assert.ok(profile.earned(id), id)
  assert.equal(profile.progress('raceGold'), 3)
})
