import { test } from 'node:test'
import assert from 'node:assert/strict'
import { archiveKey, Archive } from '../src/plan/archive.ts'
import { Simulation } from '../src/simulation.ts'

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
