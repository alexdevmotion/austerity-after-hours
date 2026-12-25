import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chapters, Night, tasks, cells } from '../src/legends/dracula/night.ts'
import { Dracula, castleChapter, castleStage } from '../src/legends/dracula/index.ts'
import {
  clear,
  extent,
  heightAt,
  nearest,
  nodes,
  nooks,
  pieces,
  reach,
  roomOf,
  rooms,
  route,
  shutters,
} from '../src/legends/dracula/plan.ts'
import { draculaEnglish, script } from '../src/legends/dracula/script.ts'
import { draculaStart, draculaStations } from '../src/legends/dracula/places.ts'
import { Buttons } from '../src/controller/pad.ts'
import { PlayerKeys } from '../src/controller/input.ts'
import { Pocket } from '../src/life/pocket.ts'
import { preferences } from '../src/preferences.ts'
import { careful, noisy } from './dracula/players.mjs'

const dt = 1 / 60
const run = (night, seconds, keys = new Set()) => {
  for (let i = 0; i < seconds * 60 && !night.over; i++) night.tick(keys, dt)
  return night
}
/** The little of the game a night needs, with a real pocket. */
function street(hour = 18) {
  let raw = null
  const pocket = new Pocket(null, (next) => (raw = next))
  const g = {
    pocket,
    player: { x: 0, z: 0 },
    car: {
      ...draculaStations.castleGate,
      place(p) {
        Object.assign(this, p)
      },
    },
    hero: {
      place(p) {
        Object.assign(g.player, p)
      },
    },
    state: { hero: {}, car: {} },
    action: { clear() {} },
    lines: [],
    feats: [],
    saves: 0,
    cue() {},
    line: (text) => g.lines.push(text),
    notice() {},
    save: () => g.saves++,
    onFeat: (id) => g.feats.push(id),
    waypoint: null,
    get raw() {
      return raw
    },
  }
  const life = {
    g,
    hour,
    panel: undefined,
    show: (page) => (life.panel = page),
    close: () => (life.panel = undefined),
    setClock: (h) => (life.hour = h),
    trackStation: (id) => {
      life.panel = undefined
      g.waypoint = id
    },
  }
  const guest = new Dracula(life)
  return { g, life, guest }
}
const choose = (guest, page, title) => {
  const choice = guest.page(page).choices.find((c) => c.title.startsWith(title))
  assert.ok(choice, `${page} offers "${title}"`)
  choice.select()
}

test('Every room, job, hiding place and battery in the castle can be walked to', () => {
  const start = nearest({ x: -12.2, z: 4.7, room: roomOf.get('vestibule') })
  for (const [i, n] of nodes.entries()) {
    assert.ok(route(start, i).length, `${n.room.id} node ${i} is reachable`)
    assert.equal(reach(n.room, n.x, n.z)?.id, n.room.id, `${n.room.id} node ${i} stands on floor`)
  }
  assert.equal(new Set(nodes.map((n) => n.room.id)).size, rooms.length)
  const spots = [...Object.values(tasks).flatMap((t) => t.spots), ...cells, ...nooks]
  for (const s of spots) {
    const room = roomOf.get(s.room)
    const n = nodes[nearest({ ...s, room })]
    assert.ok(Math.hypot(n.x - s.x, n.z - s.z) < 7.5, `${s.room} ${s.x},${s.z} is near a route`)
    const night = careful.walk(n, { ...s, room })
    assert.ok(night < 1.2, `${s.room} ${s.x},${s.z} can be reached on foot, ended ${night.toFixed(2)} m away`)
  }
})
test('Stairs meet the floors they join and furniture stays inside its room', () => {
  const pairs = [
    ['service', 1.3, 23.4, 'pantry'],
    ['stairs', 13.6, -11.3, 'hall'],
    ['stairs', 4.4, -11.3, 'landing'],
    ['climb', 1.6, -22, 'tower'],
    ['descent', -9.6, -11.4, 'cellar'],
    ['secret', -23, 0.3, 'passage'],
  ]
  for (const [a, x, z, b] of pairs)
    assert.ok(Math.abs(heightAt(roomOf.get(a), x, z) - heightAt(roomOf.get(b), x, z)) < 0.02, `${a} meets ${b}`)
  for (const p of pieces) {
    const r = roomOf.get(p.room),
      e = extent(p)
    assert.ok(
      p.x - e.x > r.x0 - 0.35 && p.x + e.x < r.x1 + 0.35 && p.z - e.z > r.z0 - 0.35 && p.z + e.z < r.z1 + 0.35,
      `${p.kind} fits the ${p.room}`
    )
  }
})
test('A careful porter finishes the night, ordinary and strict', () => {
  for (const hard of [false, true])
    for (let seed = 1; seed <= 12; seed++) {
      const night = careful(new Night('shift', 0, hard, seed * 7919))
      assert.equal(night.over, 'won', `seed ${seed} hard ${hard} stopped in chapter ${night.chapter}`)
      assert.ok(night.time > 180 && night.time < 420, `a night of ${night.time.toFixed(0)} s`)
      assert.ok(night.open.every((o) => o === 1))
    }
})
test('A porter who runs about with the light on ends up a donor', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const night = noisy(new Night('shift', 2, false, seed * 101))
    assert.equal(night.over, 'lost', `seed ${seed}`)
  }
})
test('The same night plays the same way twice', () => {
  const a = careful(new Night('shift', 0, false, 77)),
    b = careful(new Night('shift', 0, false, 77))
  assert.deepEqual([a.time, a.hero.x, a.count.x, a.battery], [b.time, b.hero.x, b.count.x, b.battery])
})
test('Every hour struck can be picked up again and won', () => {
  for (let c = 0; c < chapters.length; c++)
    for (const seed of [3, 11, 29]) {
      const night = careful(new Night('shift', c, false, seed * 1009))
      assert.equal(night.over, 'won', `from chapter ${c}, seed ${seed}`)
    }
})
test('Before midnight the Count is harmless, and nothing happens without the work', () => {
  const night = new Night('shift', 0)
  run(night, 260)
  assert.equal(night.over, undefined)
  assert.equal(night.chapter, 0)
  assert.ok(night.count.capped && !night.count.hungry)
  assert.ok(night.minutes < 23 * 60, 'the clock waits for the porter')
})
test('The Count bows first and cannot touch anybody in the sun', () => {
  const night = run(new Night('shift', 5, false, 5), 0.6)
  night.skip()
  assert.ok(night.dawn && !night.scene)
  const { hero, count } = night
  Object.assign(hero, { x: 12, z: shutters[2] + 0.24 * 4, room: roomOf.get('hall') })
  night.open[2] = 1
  assert.ok(night.sunlit(hero))
  Object.assign(count, { x: 12.4, z: shutters[2] + 3.2, room: roomOf.get('hall') })
  count.become('chase')
  run(night, 6)
  assert.equal(night.over, undefined)
  // One step out of the light, and with him this close there is one bow.
  const two = new Night('shift', 2, false, 5)
  Object.assign(two.hero, { x: 8, z: -5, room: roomOf.get('hall') })
  Object.assign(two.count, { x: 8, z: -3.4, room: roomOf.get('hall') })
  two.count.become('chase')
  run(two, 0.6)
  assert.equal(two.scene, undefined)
  run(two, 3)
  assert.equal(two.scene?.name, 'caught')
})
test('Garlic, a mirror and a steady torch each turn him away', () => {
  const meet = (gap) => {
    const night = new Night('shift', 2, false, 9)
    Object.assign(night.hero, { x: 8, z: -5, room: roomOf.get('hall'), yaw: 0 })
    Object.assign(night.count, { x: 8, z: -5 - gap, room: roomOf.get('hall'), scatter: 0 })
    night.count.become('chase')
    night.yaw = 0
    return night
  }
  const garlic = meet(2)
  garlic.ward()
  assert.equal(garlic.count.mood, 'recoil')
  assert.equal(garlic.garlic, 2)
  const torch = meet(3.4)
  Object.assign(torch.count, { z: -8.4 })
  torch.torch = true
  run(torch, 1.8)
  assert.equal(torch.count.reason, 'light')
  assert.equal(torch.over, undefined)
  const glass = new Night('shift', 2, false, 9)
  Object.assign(glass.count, { x: 1.7, z: 11, room: roomOf.get('gallery'), scatter: 0 })
  Object.assign(glass.hero, { x: 1.7, z: 4, room: roomOf.get('gallery') })
  glass.count.become('chase')
  run(glass, 1.4)
  assert.equal(glass.count.reason, 'mirror')
})
test('Behind a curtain he walks past, unless he saw it move', () => {
  const night = new Night('shift', 2, false, 4)
  Object.assign(night.hero, { x: 0.62, z: -1.3, room: roomOf.get('gallery') })
  night.use()
  assert.ok(night.hidden)
  Object.assign(night.count, { x: 1.7, z: 1.4, room: roomOf.get('gallery'), scatter: 0 })
  night.count.become('patrol')
  run(night, 3, new Set(['Space']))
  assert.ok(night.hidden && !night.scene)
  night.use()
  assert.equal(night.hidden, undefined)
})
test('The story runs from the inn to the certificate and on to the prize', () => {
  const { g, life, guest } = street()
  choose(guest, 'innkeeper', 'Iau usturoiul')
  assert.equal(castleStage(g.pocket.book.castle), 1)
  assert.equal(g.waypoint, 'castleGate')
  choose(guest, 'castleGate', 'Traversez')
  choose(guest, 'count', 'Semnez')
  assert.ok(guest.active && guest.night.scene?.name === 'arrival')
  assert.equal(guest.place, 'castle')
  guest.night.chapter = 3
  guest.tick(new Set(), dt)
  assert.equal(castleChapter(g.pocket.book.castle), 3)
  guest.night.over = 'lost'
  guest.tick(new Set(), dt)
  assert.ok(!guest.active && life.panel === 'draculaResult')
  assert.equal(guest.place, 'inn')
  assert.match(guest.page('draculaResult').title, /donator/)
  assert.equal(g.player.x, draculaStart.hero.x)
  assert.equal(g.car.x, draculaStart.car.x)
  // The certificate also works from a cold start, straight from the save.
  const reopened = new Pocket(g.raw)
  assert.equal(castleChapter(reopened.book.castle), 3)
  choose(guest, 'draculaResult', 'Mă întorc la ora 02:00')
  assert.equal(guest.night.chapter, 3)
  const before = g.pocket.lei
  guest.night = careful(guest.night)
  guest.tick(new Set(), dt)
  assert.equal(life.panel, 'draculaResult')
  assert.ok(g.pocket.lei >= before + 180)
  assert.deepEqual([castleStage(g.pocket.book.castle), castleChapter(g.pocket.book.castle)], [3, 0])
  assert.equal(g.pocket.book.castleNights, 1)
  assert.deepEqual(g.feats, ['nightPorter'])
  choose(guest, 'draculaResult', 'Mă plimb')
  assert.equal(guest.night.mode, 'visit')
  assert.ok(guest.night.day)
  guest.cancel()
  assert.ok(!guest.active)
  choose(guest, 'count', 'Tură de noapte')
  assert.ok(guest.night.hard && guest.night.garlic === 2)
})
test('Leaving asks once, keeps the hour, and works at every moment', () => {
  for (let c = 0; c < chapters.length; c++)
    for (const wait of [0, 4, 30]) {
      const { g, guest } = street()
      guest.start(c, false)
      for (let i = 0; i < wait * 60 && guest.active; i++) guest.tick(new Set(), dt)
      if (!guest.active) continue
      guest.cancel()
      assert.ok(guest.active && guest.asking > 0)
      guest.cancel()
      assert.ok(!guest.active)
      assert.equal(castleChapter(g.pocket.book.castle), guest.chapter)
      assert.ok(guest.chapter >= c)
      choose(guest, 'count', guest.chapter ? 'De la ora' : 'Semnez')
      assert.ok(guest.active)
      guest.reset()
      assert.ok(!guest.active)
    }
})
test('The castle is open to a friend by day and by night, and shut to nobody', () => {
  for (const hour of [11, 21]) {
    const { g, guest, life } = street(hour)
    g.pocket.post('', 0, {}, { castle: 3 })
    life.hour = hour
    guest.visit()
    const { night } = guest
    assert.equal(night.day, hour === 11)
    const keys = new Set(['KeyW'])
    for (let i = 0; i < 60 * 40; i++) guest.tick(keys, dt)
    assert.equal(night.over, undefined)
    assert.ok(!night.count.hungry && night.count.capped)
    Object.assign(night.hero, { x: -12.4, z: 4.7, room: roomOf.get('vestibule') })
    assert.match(night.prompt, /courtyard/)
    guest.press('KeyE')
    assert.ok(!guest.active)
  }
})
test('Keyboard and controller reach every action', () => {
  const { guest } = street()
  guest.start(1, false)
  const { night } = guest
  const pad = new Buttons()
  const press = (i) => {
    pad.mask = 1 << i
    guest.pad(pad, new PlayerKeys())
    pad.mask = 0
  }
  press(2)
  assert.equal(night.torch, false)
  press(4)
  assert.equal(night.crouching, true)
  press(3)
  assert.equal(night.garlic, 2)
  pad.movement = { x: 0, y: 1 }
  pad.look = { x: 1, y: 0 }
  const keys = new PlayerKeys(),
    { yaw } = night
  guest.pad(pad, keys)
  guest.tick(new Set(), dt)
  assert.ok(keys.has('KeyW') && night.yaw !== yaw)
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'ArrowLeft']) assert.ok(guest.holds(k))
  for (const k of ['KeyE', 'KeyF', 'KeyG', 'KeyC']) assert.ok(!guest.holds(k))
  // Arrow keys alone can look around, so no mouse is needed.
  const before = night.yaw
  run(night, 0.5, new Set(['ArrowLeft']))
  assert.ok(Math.sin(night.yaw - before) > 0.5)
})
test('The right stick turns by time, look speed and inversion, whatever the screen', () => {
  const chosen = { ...preferences }
  const turned = (polls, more = {}, seconds = 0.5) => {
    Object.assign(preferences, chosen, more)
    const { guest } = street()
    guest.start(1, false)
    run(guest.night, 1)
    const pad = new Buttons(),
      { yaw, pitch } = guest.night
    pad.look = { x: 0.4, y: 0.4 }
    for (let i = 0; i < seconds * 60; i++) {
      for (let k = 0; k < polls; k++) guest.pad(pad, new PlayerKeys())
      guest.tick(new Set(), dt)
    }
    const at = [guest.night.yaw - yaw, guest.night.pitch - pitch]
    // The pad is put down for the keyboard: nobody polls it any more.
    for (let i = 0; i < 60; i++) guest.tick(new Set(), dt)
    return [...at, guest.night.yaw - yaw]
  }
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.001, `${a} vs ${b}`)
  try {
    const [yaw, pitch, later] = turned(1)
    assert.ok(yaw < -0.4 && pitch > 0.25)
    assert.ok(yaw - later < 0.15, 'a pad nobody holds lets go')
    const screen = turned(4)
    near(screen[0], yaw)
    near(screen[1], pitch)
    near(turned(1, { lookSpeed: 0.5 })[0], yaw / 2)
    near(turned(1, { invertLook: true })[1], -pitch)
  } finally {
    Object.assign(preferences, chosen)
  }
})
test('A thumb on the glass walks him like a stick', () => {
  const { guest } = street()
  guest.start(1, false)
  const { hero } = guest.night
  const from = { x: hero.x, z: hero.z }
  guest.thumb.z = 0.9
  for (let i = 0; i < 40; i++) guest.tick(new Set(), dt)
  assert.ok(Math.hypot(hero.x - from.x, hero.z - from.z) > 0.6)
  guest.thumb.neutral()
  for (let i = 0; i < 40; i++) guest.tick(new Set(), dt)
  assert.ok(hero.speed < 0.05)
})

test('Everything said in the castle has a subtitle and proper letters', () => {
  for (const [ro, en] of Object.values(script)) {
    assert.match(ro, /^(Contele|Vlad|Portarul|Ilie|Hermina|Căpitanul|Boierii|Străjerul|Plăcuța)\|/)
    assert.doesNotMatch(ro, /[şţŞŢ]/, 'comma below, not a cedilla')
    assert.equal(draculaEnglish(ro), en)
    assert.equal(draculaEnglish(ro.split('|')[1]), en)
  }
})
test('Straight walks agree with the walls', () => {
  const hall = roomOf.get('hall'),
    library = roomOf.get('library')
  assert.ok(clear({ x: 1.5, z: -6.3, yaw: 0, room: hall }, { x: -2.4, z: -6.3, room: library }))
  assert.ok(!clear({ x: 1.5, z: 0, yaw: 0, room: hall }, { x: -3, z: 0, room: library }))
})
