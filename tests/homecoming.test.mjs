import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { Pocket } from '../src/life/pocket.ts'
import { homecoming } from '../src/life/homecoming.ts'
import { familyDuration, familyCaptions } from '../src/audio/family-lines.ts'
import { familyKey, familyPrint, keepFamilyPrint, reelSlot } from '../src/photo/album.ts'

const thumb = 'data:image/webp;base64,UkxFVA=='
const other = 'data:image/jpeg;base64,WWVzIQ=='
const values = new Map()
globalThis.localStorage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }

function atGate() {
  const cash = new Pocket('{"lei":17,"passbook":4,"savings":200}')
  const g = new Simulation(
    [],
    () => {},
    () => {},
    true,
    undefined,
    cash
  )
  g.driveFromGarage(1, 'Sunset', 'ignat')
  const l = g.life,
    f = l.family
  l.bag()
  l.select(l.form.choices.findIndex((c) => c.title === 'Dacia tatei'))
  l.select(0)
  assert.equal(g.state.prize, true)
  const position = { ...homecoming, z: homecoming.z + 1.79 }
  g.hero.place(position)
  Object.assign(g.state.hero, position)
  g.car.place(homecoming)
  Object.assign(g.state.car, homecoming)
  return { g, l, f }
}

test('A quiet stop with the winning car is required. A nearby citizen or car alone cannot start the meeting', () => {
  const { g, f } = atGate()
  assert.match(g.prompt(), /Show Dad/)
  g.state.stars = 1
  assert(!f.start())
  g.state.stars = 0
  g.state.prize = false
  assert(!f.start())
  g.state.prize = true
  g.hero.place({ ...homecoming, z: homecoming.z + 5 })
  assert(!f.start())
  g.hero.place({ ...homecoming, z: homecoming.z + 2 })
  g.car.body.setLinearVelocity({ x: 4, y: 0 })
  assert.match(f.prompt, /Stop/)
  g.interact()
  assert(!f.active)
  g.car.body.setLinearVelocity({ x: 0, y: 0 })
  g.interact()
  assert(f.active)
  assert.equal(g.prompt(), '')
  assert(!g.life.travel('works'))
  g.life.key('Escape')
  assert(!g.life.active)
})

test('Street time and dents stay put. Replay, skip and a retake do not duplicate savings or stamps', () => {
  const { g, l, f } = atGate()
  const t = g.time,
    p = { ...g.state.car },
    ledger = JSON.stringify(g.pocket.book)
  g.car.hp = 47
  g.interact()
  const take = f.sound.take
  for (const line of familyCaptions) {
    g.step(new Set(['KeyW']), line.start - f.time + 0.1)
    assert.equal(f.line?.text, line.text)
  }
  assert(!f.ready)
  l.key('KeyR')
  assert.equal(f.time, 0)
  assert.equal(f.sound.take, take + 1)
  l.key('Space')
  assert(f.ready && !f.shutter)
  assert.equal(f.time, familyDuration)
  l.key('KeyA')
  assert.equal(f.angle, 2)
  l.key('ArrowRight')
  assert.equal(f.angle, 0)
  l.key('KeyF')
  assert.equal(f.stock, 1)
  f.expose(thumb)
  assert(!f.captured)
  l.key('Space')
  assert(f.shutter)
  f.expose(thumb)
  assert(f.saved && f.captured)
  assert.equal(familyPrint(), thumb)
  assert.equal(reelSlot(), 8)
  l.key('Space')
  assert(!f.captured && !f.shutter)
  l.key('Space')
  f.expose(other)
  l.key('Enter')
  assert(f.download)
  l.key('KeyE')
  assert(!f.active && !f.download)
  assert.equal(g.time, t)
  assert.equal(g.car.hp, 47)
  assert.deepEqual(g.state.car, p)
  assert.equal(JSON.stringify(g.pocket.book), ledger)
  assert.equal(atGate().f.portrait, other)
  assert.equal(f.sound, undefined)
  const back = atGate()
  assert.match(back.f.prompt, /Retake/)
  assert.match(back.f.status.hint, /radio/)
  back.g.interact()
  assert(back.f.active && back.f.ready)
  assert.equal(back.f.portrait, other)
  back.l.key('KeyR')
  assert(!back.f.ready)
  assert.equal(back.f.time, 0)
})

test('Return to a suspended story picks up the new picture. Invalid markup and oversized photos cannot enter a form', () => {
  values.delete(familyKey)
  const { l, f } = atGate()
  l.show('passbook')
  const initial = l.form
  assert.equal(f.portrait, undefined)
  assert.equal(keepFamilyPrint(thumb), true)
  l.refresh()
  assert.equal(f.portrait, thumb)
  assert.notEqual(initial, l.form)
  assert.equal(keepFamilyPrint(other + '" onload="bad'), undefined)
  assert.equal(keepFamilyPrint(other + 'a'.repeat(98000)), undefined)
  assert.equal(familyPrint(), thumb)
  values.set(familyKey, other + '" onload="bad')
  l.refresh()
  assert.equal(f.portrait, undefined)
})

test('The previous portrait survives a bad capture, and full storage reports a session-only print', (t) => {
  const { g, l, f } = atGate()
  const write = globalThis.localStorage.setItem
  t.after(() => {
    globalThis.localStorage.setItem = write
  })
  g.interact()
  l.key('Space')
  l.key('Space')
  f.expose(thumb)
  assert(f.saved)
  l.key('Space')
  l.key('Space')
  f.expose('invalid')
  assert(!f.captured && f.error)
  assert.equal(familyPrint(), thumb)
  globalThis.localStorage.setItem = () => {
    throw new Error('full')
  }
  f.key('Space')
  f.expose(other)
  assert(!f.saved && f.captured)
  assert.equal(familyPrint(), other)
  assert.equal(values.get(familyKey), thumb)
  assert.equal(g.pocket.lei, 17)
})
