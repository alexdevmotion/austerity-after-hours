import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chapters, lengths, Night, tasks, turnAt, turnFor, wellFor } from '../src/legends/dracula/night.ts'
import { Dracula, castleChapter, castleStage } from '../src/legends/dracula/index.ts'
import {
  cutAt,
  entry,
  exit,
  Memory,
  memoryLengths,
  oathAt,
  rounds,
  standable,
  stores,
} from '../src/legends/dracula/memory.ts'
import { nearest, nodes, plaques, roomOf } from '../src/legends/dracula/plan.ts'
import { turning, turnLength } from '../src/models/legends/vlad-turn.ts'
import { Buttons } from '../src/controller/pad.ts'
import { PlayerKeys } from '../src/controller/input.ts'
import { Pocket } from '../src/life/pocket.ts'
import { careful, recall, trail } from './dracula/players.mjs'

const dt = 1 / 60
const none = new Set()
const run = (it, seconds, keys = none) => {
  for (let i = 0; i < seconds * 60 && !it.over; i++) it.tick(keys, dt)
  return it
}
/** The legend with a real pocket and no street around it. */
function castle(byte = 0, hour = 18) {
  let raw = null
  const pocket = new Pocket(null, (next) => (raw = next))
  if (byte) pocket.post('', 0, {}, { castle: byte })
  const place = () => {}
  const g = {
    pocket,
    player: { x: 0, z: 0 },
    car: { x: 0, z: 0, place },
    hero: { place },
    state: { hero: {}, car: {} },
    action: { clear() {} },
    lines: [],
    cue() {},
    line: (text) => g.lines.push(text),
    notice() {},
    save() {},
    waypoint: null,
  }
  const life = {
    g,
    hour,
    show: (page) => (life.panel = page),
    close: () => (life.panel = undefined),
    setClock: (h) => (life.hour = h),
    trackStation: (id) => (g.waypoint = id),
  }
  return { g, life, guest: new Dracula(life), byte: () => pocket.book.castle, raw: () => raw }
}
/** In front of the portrait with the duster, everything else done. */
function dusting(lived = false) {
  const night = new Night('shift', 1, false, 7, false, false, lived)
  night.step = 3
  Object.assign(night.hero, { x: 1.1, z: 10.6, room: roomOf.get('gallery') })
  return night
}
const skipAll = (it, limit = 60) => {
  for (let i = 0; i < limit * 60 && (it.memory ?? it).scene; i++) {
    it.tick(none, dt)
    ;(it.memory ?? it).skip()
  }
}

test('The camp of 1462 can be crossed, and nobody stands inside a tent', () => {
  for (const [x, z] of rounds.flat()) assert.ok(standable('camp', x, z), `sentry post ${x}, ${z}`)
  for (const p of [entry, exit, ...stores.map((s) => s.at)]) {
    assert.ok(standable('camp', p.x, p.z), `${p.x}, ${p.z} is free`)
    assert.ok(p === entry || trail('camp', entry, p).length > 4, `${p.x}, ${p.z} is reached on foot`)
  }
})
test('A patient voivode lights three fires, walks the wall and swears, the same way twice', () => {
  const a = recall(new Memory()),
    b = recall(new Memory())
  assert.equal(a.over, 'told')
  assert.equal(a.lapses, 0)
  assert.deepEqual([a.lit, a.act], [3, 'hall'])
  assert.ok(a.time > 110 && a.time < 190, `${a.time.toFixed(0)} s, between two and three minutes`)
  assert.deepEqual([a.time, a.guards.map((g) => g.x)], [b.time, b.guards.map((g) => g.x)])
})
test('A reckless one is told it did not happen like that, and still gets to the end', () => {
  const memory = new Memory()
  const keys = new Set(['KeyW', 'ShiftLeft'])
  let path = [],
    n = 0
  while (!memory.over && memory.time < 500) {
    const { hero, goal } = memory
    if (n++ % 30 === 0) path = trail(memory.act, hero, goal)
    while (path.length > 1 && Math.hypot(path[0].x - hero.x, path[0].z - hero.z) < 0.7) path.shift()
    memory.crouching = false
    if (!memory.torch && !memory.scene) memory.light()
    if (memory.prompt) memory.use()
    if (path[0]) memory.look(Math.atan2(hero.x - path[0].x, hero.z - path[0].z) - memory.yaw, 0)
    memory.tick(memory.work ? none : keys, dt)
  }
  assert.equal(memory.over, 'told')
  assert.ok(memory.lapses > 0, 'the light and the noise were noticed')
})
test('A sentry calls, takes one answer, and seizes nobody who has gone', () => {
  const meet = () => {
    const memory = new Memory()
    skipAll(memory)
    run(memory, 1.6)
    const [guard] = memory.guards
    Object.assign(memory.hero, { x: guard.x + 3, z: guard.z })
    memory.crouching = false
    memory.hero.crouch = 0
    guard.yaw = -Math.PI / 2
    return { memory, guard }
  }
  const { memory, guard } = meet()
  for (let i = 0; i < 240 && !memory.asked; i++) memory.tick(none, dt)
  assert.equal(memory.asked, guard)
  assert.match(memory.prompt, /Answer/)
  memory.use()
  assert.equal(guard.mood, 'calm')
  assert.ok(guard.told && !memory.prompt)
  // Left without an answer, he comes over. There is no fight, only a lapse.
  const two = meet()
  run(two.memory, 12)
  assert.equal(two.memory.lapses, 1)
  run(two.memory, memoryLengths.lapse)
  assert.ok(!two.memory.scene && Math.hypot(two.memory.hero.x - entry.x, two.memory.hero.z - entry.z) < 0.1)
  // After a lit store, he starts again from there.
  const three = meet()
  Object.assign(three.memory.hero, stores[0].at)
  three.memory.use()
  run(three.memory, 1.7)
  assert.equal(three.memory.lit, 1)
  three.memory.play('lapse')
  run(three.memory, memoryLengths.lapse + 0.1)
  assert.ok(Math.hypot(three.memory.hero.x - stores[0].at.x, three.memory.hero.z - stores[0].at.z) < 0.1)
  assert.equal(three.memory.lit, 1)
})
test('Skipping a scene of 1462 leaves everything as if it had been watched', () => {
  const state = (m) => [m.act, m.lit, m.raid, m.over, m.scene?.name, m.crouching, m.hero.x, m.hero.z]
  const upTo = {
    open: () => new Memory(),
    raid: () => {
      const m = new Memory()
      skipAll(m)
      m.lit = 2
      Object.assign(m.hero, stores[2].at)
      m.guards.forEach((g) => (g.z = -22))
      m.use()
      return run(m, 1.7)
    },
    talk: () => {
      const m = upTo.raid()
      skipAll(m)
      Object.assign(m.hero, exit)
      m.tick(none, dt)
      Object.assign(m.hero, { x: -1.2 })
      m.tick(none, dt)
      return m
    },
    oath: () => {
      const m = upTo.talk()
      skipAll(m)
      Object.assign(m.hero, { x: 9.2 })
      m.use()
      Object.assign(m.hero, { x: 9.2, z: -2.7 })
      m.use()
      return m
    },
  }
  for (const [name, make] of Object.entries(upTo)) {
    const watched = make(),
      skipped = make()
    assert.equal(watched.scene?.name, name)
    const first = watched.scene
    while (watched.scene === first) watched.tick(none, dt)
    run(skipped, 0.6)
    skipped.skip()
    assert.deepEqual(state(skipped), state(watched), name)
  }
  const end = upTo.oath()
  skipAll(end)
  assert.equal(end.over, 'told')
})
test('The castle waits while the portrait talks, and the porter is there when it stops', () => {
  const night = dusting()
  night.use()
  run(night, 1.8)
  assert.equal(night.scene?.name, 'recall')
  run(night, lengths.recall)
  assert.ok(night.memory && !night.memory.lived)
  const { time, progress, count } = night
  const from = [count.x, count.z]
  run(night, 20)
  assert.deepEqual([night.time, night.progress, count.x, count.z], [time, progress, ...from])
  night.memory.over = 'told'
  night.tick(none, dt)
  assert.ok(!night.memory && night.lived)
  assert.equal(night.scene?.name, 'wake')
  assert.ok(count.room.id === 'gallery' && count.turn === 0 && count.capped)
  // Then midnight, without a further errand.
  skipAll(night)
  run(night, 9)
  assert.equal(night.scene?.name, 'midnight')
})
test('Told once, it may be cut short at any moment. The first time, X only offers the way out', () => {
  for (const wait of [0, 0.4, 3, 12, 40]) {
    const { guest, byte } = castle(2 | (1 << 3) | 4)
    guest.start(1, false)
    guest.night.memory = new Memory(guest.night.lived)
    for (let i = 0; i < wait * 60; i++) guest.tick(none, dt)
    guest.cancel()
    guest.tick(none, dt)
    assert.ok(guest.active && !guest.night.memory, `cut short after ${wait} s`)
    assert.equal(guest.night.scene?.name, 'wake')
    assert.ok(byte() & 4)
  }
  const { guest, byte } = castle(2 | (1 << 3))
  guest.start(1, false)
  guest.night.memory = new Memory(guest.night.lived)
  guest.tick(none, dt)
  guest.cancel()
  assert.ok(guest.night.memory && guest.asking > 0)
  guest.cancel()
  assert.ok(!guest.active)
  assert.equal(byte() & 4, 0)
  assert.equal(castleChapter(byte()), 1, 'the hour is kept')
})
test('A repeat night has no time for portraits', () => {
  const night = new Night('shift', 1, true)
  assert.deepEqual([...night.duties], ['linen', 'vent', 'bed'])
  assert.deepEqual([...new Night('shift', 1).duties], ['linen', 'vent', 'bed', 'portrait'])
})
test('At midnight Vlad becomes the Count, once, and the keys are back within ten seconds', () => {
  assert.equal(turnFor, turnLength)
  assert.ok(lengths.midnight <= 10 && turnAt.midnight + turnFor < lengths.midnight)
  assert.ok(wellFor < turnAt.finale && turnAt.finale + turnFor < lengths.finale)
  const night = dusting()
  assert.equal(night.count.turn, 0)
  night.step = 4
  run(night, 9)
  assert.equal(night.scene?.name, 'midnight')
  let was = 0,
    seconds = 0
  while (night.scene) {
    night.tick(none, dt)
    seconds += dt
    assert.ok(night.count.turn >= was, 'he never wavers')
    was = night.count.turn
  }
  assert.ok(seconds < 10)
  assert.deepEqual([night.count.turn, night.count.capped, night.count.hungry], [1, false, true])
  // Skipped, resumed or watched, the same man walks the house.
  const quick = dusting()
  quick.step = 4
  run(quick, 9)
  quick.skip()
  assert.deepEqual([quick.count.turn, quick.count.capped, quick.scene], [1, false, undefined])
  for (let c = 0; c < chapters.length; c++) assert.equal(new Night('shift', c).count.turn, c > 1 ? 1 : 0)
  // The curves begin with Vlad and end with the Count, also in calm motion.
  for (const calm of [false, true]) {
    const [a, b] = [turning(0, calm), turning(1, calm)]
    for (const k of ['shadow', 'drain', 'cloth', 'hair', 'moustache', 'eyes'])
      assert.deepEqual([a[k], b[k]], [0, 1], k)
    assert.ok(b.struggle < 1e-6 && Math.abs(b.flame - 1) < 1e-6)
  }
})
test('At dawn the cup has to reach the well, and then he is himself again', () => {
  const night = new Night('shift', 5, false, 5)
  skipAll(night)
  assert.equal(night.task, 'shutters')
  night.count.become('still')
  night.open.fill(1)
  night.open[5] = 0
  Object.assign(night.hero, { x: 15, z: tasks.shutters.spots[5].z, room: roomOf.get('hall') })
  night.use()
  run(night, 2)
  assert.ok(!night.scene && night.task === 'well', 'six shutters alone do not end the night')
  Object.assign(night.hero, { x: -12.4, z: 4.7, room: roomOf.get('vestibule') })
  night.use()
  run(night, 0.6)
  assert.equal(night.scene?.name, 'finale')
  let was = 1
  while (night.scene) {
    night.tick(none, dt)
    assert.ok(night.count.turn <= was)
    was = night.count.turn
  }
  assert.deepEqual([night.over, night.count.turn, night.count.shield], ['won', 0, 0])
  const quick = new Night('shift', 5, false, 5)
  skipAll(quick)
  quick.play('finale')
  run(quick, 0.6)
  quick.skip()
  assert.deepEqual([quick.over, quick.count.turn], ['won', 0])
})
test('The last dash to the well is won by day and by the strict book', () => {
  for (const hard of [false, true])
    for (let seed = 40; seed < 60; seed++) {
      const night = careful(new Night('shift', 5, hard, seed * 7907))
      assert.equal(night.over, 'won', `seed ${seed}, hard ${hard}`)
    }
})
test('Passbooks from before the oath still open where they stopped', () => {
  // Every value the old build could write: stage, hour struck, repeat.
  for (let stage = 0; stage < 4; stage++)
    for (let chapter = 0; chapter < chapters.length; chapter++)
      for (const hard of [0, 64]) {
        const { guest, byte, raw, life } = castle(stage | (chapter << 3) | hard)
        for (const page of ['innkeeper', 'castleGate', 'castleWell', 'count', 'draculaResult'])
          assert.ok(guest.page(page).choices.length, `${page} at ${byte()}`)
        assert.ok(!guest.lived)
        assert.equal(guest.page('castleWell').stamp === 'Inventariat', stage === 3)
        if (!chapter) continue
        const resume = guest.page('count').choices.find((c) => c.title.startsWith('De la ora'))
        resume.select()
        assert.deepEqual([guest.night.chapter, guest.night.hard], [chapter, !!hard])
        assert.equal(castleChapter(new Pocket(raw()).book.castle), chapter)
        guest.reset()
        life.panel = undefined
      }
})
test('What the portrait told is kept through a lost night and a won one', () => {
  const { guest, byte, raw } = castle(2 | (1 << 3))
  guest.start(1, false)
  guest.night.lived = true
  guest.tick(none, dt)
  assert.ok(guest.lived)
  guest.night.over = 'lost'
  guest.tick(none, dt)
  assert.ok(guest.lived && castleChapter(byte()) === 1)
  guest.start(1, false)
  assert.ok(guest.night.lived)
  guest.night.over = 'won'
  guest.tick(none, dt)
  assert.deepEqual([castleStage(byte()), castleChapter(byte()), guest.lived], [3, 0, true])
  assert.equal(new Pocket(raw()).book.castle, 7)
  assert.match(guest.page('draculaResult').speaker, /^Vlad Țepeș/)
})
test('Vlad by day and in the evening, the Count between midnight and morning', () => {
  for (const [hour, turn, who] of [
    [11, 0, /^Vlad/],
    [21, 0, /^Vlad/],
    [0.5, 1, /^Contele/],
    [4, 1, /^Contele/],
  ]) {
    const { guest } = castle(7, hour)
    assert.match(guest.page('count').speaker, who)
    guest.visit()
    const { night } = guest
    assert.equal(night.count.turn, turn)
    assert.match(night.caption, who)
    run(night, 30)
    assert.ok(!night.count.hungry && night.count.capped && night.count.turn === turn)
    guest.cancel()
    assert.ok(!guest.active)
  }
})
test('A visitor may ask the portrait or the slab again, and comes back to the same spot', () => {
  for (const [room, x, z, prompt] of [
    ['gallery', 1.2, 10.7, /portrait/],
    ['crypt', -31.4, 1.1, /slab/],
  ]) {
    const { guest } = castle(7, 11)
    guest.visit()
    const { night } = guest
    Object.assign(night.hero, { x, z, room: roomOf.get(room) })
    assert.match(night.prompt, prompt)
    guest.press('KeyE')
    run(night, lengths.recall + 0.1)
    assert.ok(night.memory?.lived)
    run(night, 2)
    guest.cancel()
    guest.tick(none, dt)
    assert.ok(guest.active && !night.memory && !night.scene)
    assert.deepEqual([night.hero.x, night.hero.z], [x, z])
    assert.match(night.caption, /^Vlad/)
  }
})
test('Every museum card can be read where it hangs, and none hides a job', () => {
  for (const p of plaques) {
    const room = roomOf.get(p.room)
    const body = { x: p.x, z: p.z, yaw: 0, room }
    assert.ok(careful.walk(nodes[nearest(body)], body) < 0.8, `${p.line} is reached`)
    const night = new Night('visit', 0, false, 1431, true)
    Object.assign(night.hero, body)
    night.count.place(12, -5, roomOf.get('hall'))
    if (!/portrait|slab/.test(night.prompt)) {
      assert.equal(night.prompt, 'Read the plaque')
      night.use()
      assert.match(night.caption, /^Plăcuța\|„/)
    }
  }
  assert.equal(dusting().prompt, 'Dust the portrait')
})
test('The controller, one thumb and the arrow keys all work in 1462', () => {
  const { guest } = castle(2 | (1 << 3))
  guest.start(1, false)
  const memory = (guest.night.memory = new Memory())
  const pad = new Buttons()
  const press = (i) => {
    pad.mask = 1 << i
    guest.pad(pad, new PlayerKeys())
    pad.mask = 0
  }
  for (let i = 0; i < 40; i++) guest.tick(none, dt)
  press(0)
  assert.ok(!memory.scene, 'A skips the opening')
  press(2)
  assert.ok(memory.torch)
  press(4)
  assert.equal(memory.crouching, false)
  const { hero } = memory,
    from = hero.z
  guest.thumb.z = 0.9
  for (let i = 0; i < 40; i++) guest.tick(none, dt)
  guest.thumb.neutral()
  assert.ok(from - hero.z > 0.6)
  const yaw = memory.yaw
  for (let i = 0; i < 20; i++) guest.tick(new Set(['ArrowLeft']), dt)
  assert.ok(memory.yaw > yaw + 0.3)
  guest.look(-0.2, 0.1)
  assert.ok(memory.yaw < yaw + 0.9)
})
test('The oath is sworn before the bell, and five centuries pass inside one shot', () => {
  assert.ok(oathAt > 3 && oathAt < memoryLengths.oath - 7)
  assert.ok(cutAt > 3 && cutAt < memoryLengths.well - 3)
})
