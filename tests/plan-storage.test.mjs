import { test } from 'node:test'
import assert from 'node:assert/strict'
import { archiveKey, Archive } from '../src/plan/archive.ts'
import { Simulation } from '../src/simulation.ts'
import { validCheckpoint } from '../src/checkpoint.ts'
import { Profile } from '../src/achievements/profile.ts'
import { tapes } from '../src/plan/districts.ts'
import { stages } from '../src/story.ts'

const key = 'after-hours:story:v1'
async function profile(t) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const disk = new Map()
  const deny = { get: new Set(), set: new Set(), remove: new Set() }
  function check(action, name) {
    if (deny[action].has(name)) throw new Error('Rejected')
  }
  const adapter = {
    getItem(name) {
      check('get', name)
      return disk.get(name) ?? null
    },
    setItem(name, value) {
      check('set', name)
      disk.set(name, value)
    },
    removeItem(name) {
      check('remove', name)
      disk.delete(name)
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: adapter })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })
  const { storage } = await import('../src/storage.ts?case=' + encodeURIComponent(t.name))
  return { storage, disk, deny }
}

test('Storage quota for a Street Jobs record cannot mask or replace a campaign at the AFI gate', async (t) => {
  const { storage, disk, deny } = await profile(t)
  const campaign = new Simulation(
    [],
    () => {},
    () => {}
  )
  campaign.state.stage = 'gate'
  campaign.state.stars = 5
  const checkpoint = JSON.stringify(campaign.state)
  disk.set(key, checkpoint)
  assert.equal(storage.getItem(key), checkpoint)
  deny.set.add(archiveKey)
  const records = new Archive(storage.getItem(archiveKey), (json) => storage.setItem(archiveKey, json))
  const garage = new Simulation(
    [],
    () => {},
    () => assert.fail('Garage saved over story'),
    true,
    records
  )
  garage.driveFromGarage(21, 'Night', 'power')
  garage.interact()
  for (const n of [0, 0, 0, 2, 5, 5, 5, 6, 6, 7, 9, 11]) garage.plan.rotate(n)
  assert.equal(records.best.power, 12)
  garage.save(garage.state)
  assert.equal(storage.saved(archiveKey), false)
  assert.equal(storage.saved(key), true)
  assert.equal(new Archive(storage.getItem(archiveKey)).best.power, 12)
  assert.equal(storage.getItem(key), checkpoint)
  const resumed = new Simulation(
    [],
    () => {},
    (s) => storage.setItem(key, JSON.stringify(s))
  )
  resumed.load(storage.getItem(key))
  resumed.save(resumed.state)
  assert.equal(JSON.parse(disk.get(key)).stage, 'gate')
  assert.equal(JSON.parse(disk.get(key)).stars, 5)
  deny.set.clear()
  records.score('press', 14.3)
  assert.equal(storage.persistent, true)
  assert.equal(new Archive(disk.get(archiveKey)).best.power, 12)
})

test('Unread checkpoints survive permission failures, failed removal hides stale bytes, unrelated settings still save', async (t) => {
  const { storage, disk, deny } = await profile(t)
  disk.set(key, 'existing')
  deny.get.add(key)
  assert.equal(storage.getItem(key), null)
  storage.setItem(key, 'session only')
  assert.equal(storage.getItem(key), 'session only')
  storage.setItem('quality', '1')
  assert.equal(disk.get('quality'), '1')
  assert.equal(disk.get(key), 'existing')
  deny.get.clear()
  deny.remove.add(key)
  storage.removeItem(key)
  assert.equal(storage.getItem(key), null)
  assert.equal(disk.get(key), 'existing')
  storage.setItem(key, 'new after reset')
  assert.equal(storage.getItem(key), 'new after reset')
  assert.equal(disk.get(key), 'new after reset')
  assert.equal(storage.persistent, true)
})

test('Two open tabs add to one archive and one medal cabinet instead of replacing each other', () => {
  const disk = new Map()
  const shared = (Store, key) =>
    new Store(
      disk.get(key) ?? null,
      (raw) => disk.set(key, raw),
      () => disk.get(key) ?? null
    )
  const [first, second] = [shared(Archive, 'plan'), shared(Archive, 'plan')]
  first.discover(tapes[0].id)
  first.score('taxi', 80)
  first.score('press', 20)
  second.discover(tapes[1].id)
  second.score('taxi', 60)
  second.score('press', 12)
  const kept = new Archive(disk.get('plan'))
  assert.equal(kept.found, 2)
  assert.deepEqual(kept.best, { taxi: 80, press: 12 })

  const [older, newer] = [shared(Profile, 'merits'), shared(Profile, 'merits')]
  newer.earn('pulse')
  newer.earn('patrol')
  older.earn('arc')
  const cabinet = new Profile(disk.get('merits'))
  assert.equal(cabinet.progress('spectrum'), 2)
  assert.ok(cabinet.earned('patrol'))
})

test('A checkpoint with one bad number keeps its chapter', () => {
  for (const stage of stages) {
    const g = new Simulation(
      [],
      () => {},
      () => {}
    )
    g.load(null)
    g.load(JSON.stringify({ ...g.state, stage, integrity: null, stars: 99 }))
    assert.equal(g.state.stage, stage === 'desk' ? 'lift' : stage)
    assert.ok(validCheckpoint(g.state), stage)
    for (let i = 0; i < 30; i++) g.step(new Set(), 1 / 60)
  }
  const g = new Simulation(
    [],
    () => {},
    () => {}
  )
  for (const junk of ['{', '[]', '7', '{"stage":"moon"}']) {
    g.load(junk)
    assert.equal(g.state.stage, 'brief')
  }
})
