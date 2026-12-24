import assert from 'node:assert/strict'
import test from 'node:test'
import { chart } from '../src/life/concert.ts'
import { inside } from '../src/carpati/places.ts'
import { trailStop } from '../src/carpati/terrain/line.ts'
import { Pocket } from '../src/life/pocket.ts'
import { linePlace, numberAhead, place, routes, stations } from '../src/life/places.ts'
import { dishes, goods, hands } from '../src/pile/goods.ts'
import { choreography, steps } from '../src/litoral/ring.ts'
import { Simulation } from '../src/simulation.ts'
import { distance } from '../src/world.ts'

const none = new Set()
const mountain = new Set(['workshop', 'chalet', 'rescue', 'hydro', 'villageBread', 'cableLow', 'cableHigh'])

/** Somebody with an empty profile who only ever does what the notebook says.
 * They walk up to the real counter, press the real keys and wait their turn.
 * Only the way between two places is cut short, and measured instead. */
class Visitor {
  seconds = 0
  metres = 0
  presses = 0
  titi = 0
  front = 0
  trips = []
  constructor(ledger) {
    this.raw = ledger
    this.purse = new Pocket(ledger, (s) => (this.raw = s))
    const g = (this.g = new Simulation(
      [],
      () => {},
      () => {},
      true,
      undefined,
      this.purse
    ))
    g.driveFromGarage(routes.line.style, 'Sunset', 'line')
    this.life = g.life
    this.pile = g.life.pile
    this.step()
  }
  get panel() {
    return this.life.panel
  }
  step(frames = 1) {
    for (let i = 0; i < frames; i++) this.g.step(none, 1 / 60)
    this.seconds += frames / 60
  }
  until(done, seconds, what) {
    for (let i = 0; i < seconds * 60; i++) {
      if (done()) return
      this.step()
    }
    assert.ok(done(), what + ', page ' + this.panel)
  }
  press(code) {
    this.presses++
    this.life.key(code)
  }
  walk(at) {
    if (this.panel) this.life.close()
    this.metres += distance(this.g.player, at)
    this.g.hero.place({ ...at })
    Object.assign(this.g.state.hero, at)
    this.step(2)
  }
  open(id) {
    this.walk(
      id === 'hiker'
        ? trailStop
        : id === 'pen'
          ? place('village', -10.61, 16.9)
          : mountain.has(id)
            ? inside(stations[id], 0.1, -0.28)
            : id in numberAhead
              ? linePlace(id, numberAhead[id])
              : stations[id]
    )
    // Nea Titi may be waiting on the landing. Inviting him ends the notebook.
    if (this.panel === 'caiet') {
      this.titi++
      if (!this.pick(/Poftiți la masă/, true)) this.pick(/Citiți-mi/)
      this.step(2)
    }
    assert.ok(this.g.prompt().startsWith('E|'), [id, 'has no prompt', this.panel, ...this.trips].join(' '))
    this.presses++
    this.g.interact()
  }
  pick(title, optional = false) {
    const i =
      this.life.form?.choices.findIndex((c) => (title instanceof RegExp ? title.test(c.title) : title(c))) ?? -1
    if (i < 0 && optional) return false
    assert.ok(i >= 0, title + ' is not on ' + this.panel)
    this.presses++
    this.life.select(i)
    return true
  }
  /** Whatever this person owes Ilie. */
  collect() {
    while (this.pile.loads.length < hands && this.pick((c) => c.pile === 'take', true));
  }
}

const shift = (v) => {
  v.open('press')
  v.pick(/./)
  const work = v.life.shift
  assert.ok(work)
  while (!work.complete && v.life.shift) {
    v.until(() => work.linedUp || work.complete || !v.life.shift, 5, 'press')
    if (work.linedUp) v.press('Space')
    v.step(44)
  }
  assert.equal(v.panel, 'slip')
  v.collect()
}
const queue = (id, parcel) => (v) => {
  v.open(id)
  v.until(() => v.panel === id, 40, 'queue')
  v.presses++
  v.life.select(parcel)
}
/** One real way of doing what each address asks for. */
const errands = {
  masa(v) {
    v.open('masa')
    while (v.pile.inHand.length) {
      if (v.panel !== 'masa') v.open('masa')
      v.pick((c) => c.pile === 'take')
      v.until(() => !v.pile.scene, 8, 'a dish on the table')
    }
    if (!v.pile.ready || v.pile.evenings) return
    v.open('masa')
    v.pick(/Cheamă-i pe toți/)
    v.until(() => !v.pile.scene, 130, 'the evening')
  },
  ration: queue('ration', 2),
  fruit: queue('fruit', 0),
  inspection: shift,
  press: shift,
  foreman(v) {
    v.open('foreman')
    v.collect()
  },
  host(v) {
    v.open('host')
    v.collect()
    const { book } = v.purse
    if (book.ignat || book.pile.spared || v.pile.has('sarmale') || v.pile.carries('sarmale')) return
    v.open('pen')
    v.pick(/Feed/)
    v.open('table')
    v.pick(/Stai la masă/)
    if (v.panel !== 'table') v.open('table')
    v.collect()
    assert.ok(!v.purse.book.ignat, 'the pig lives')
  },
  stove(v) {
    v.open('stove')
    v.pick(v.purse.book.bag.tinned ? /Mazăre/ : /Lapte/)
  },
  neighbour(v) {
    v.open('neighbour')
    v.press('Enter')
  },
  workshop(v) {
    v.open('workshop')
    v.pick(/Până/)
  },
  rescue(v) {
    v.open('rescue')
    v.pick(/Trusa/)
  },
  hiker(v) {
    v.open('hiker')
    v.presses++
    v.life.select(0)
  },
  chalet(v) {
    for (const word of [/Brânză/, /stație/]) {
      v.open('chalet')
      v.pick(word, true)
    }
    v.open('chalet')
    v.collect()
  },
  lostKey(v) {
    v.open('lostKey')
    v.press('KeyE')
  },
  catalin(v) {
    v.open('catalin')
    if (v.purse.book.hotelKey === 1) v.press('KeyE')
    if (v.panel !== 'catalin') v.open('catalin')
    v.collect()
  },
  hydro(v) {
    v.open('hydro')
    v.presses++
    v.life.select(0)
    const job = v.life.mountain.game
    const keys = ['ArrowLeft', 'KeyW', 'ArrowDown', 'KeyD']
    while (!job.done) {
      v.until(() => !job.calling, 10, 'lamps')
      for (const n of job.pattern.slice(0, job.length)) v.press(keys[n])
    }
    assert.equal(v.panel, 'generator')
    v.collect()
  },
  concert(v) {
    v.open('concert')
    if (v.panel === 'concert') (v.presses++, v.life.select(0))
    v.until(() => v.life.concert, 8, 'orchestra')
    const show = v.life.concert
    const keys = ['KeyA', 'KeyS', 'KeyD', 'Space']
    for (const note of chart) {
      v.until(() => show.time >= note.time - 1 / 120, 9, 'note')
      v.press(keys[note.lane])
    }
    v.until(() => v.panel === 'review', 12, 'review')
    v.collect()
  },
  discoteca(v) {
    v.open('discoteca')
    v.press('Digit1')
    const { disc } = v.life.holiday
    for (const note of choreography) {
      v.until(() => disc.time >= note.time, 9, 'step')
      v.press(steps[note.lane])
    }
    v.until(() => v.panel === 'verdict', 6, 'verdict')
    v.collect()
  },
  villageBread(v) {
    v.open('villageBread')
    v.collect()
  },
  cafe(v) {
    v.open('cafe')
    v.collect()
  },
}

test('an empty profile reaches the full table by doing only what the notebook says', () => {
  const v = new Visitor()
  let evening
  for (let round = 0; round < 60 && v.pile.table.length < dishes.length; round++) {
    // The front page first, then the full list of people behind it.
    const front = v.pile.next(3).find((n) => errands[n.at])
    const next = front ?? v.pile.threads.map((l) => v.pile.thread(l)).find((n) => errands[n.at])
    if (front) v.front++
    assert.ok(next, 'nowhere to go with ' + v.pile.table.map((s) => s.id))
    const before = v.raw
    v.trips.push(next.at)
    errands[next.at](v)
    if (v.panel) v.life.close()
    assert.ok(v.raw !== before, next.at + ' changed nothing: ' + next.detail)
    if (!evening && v.pile.evenings) evening = { ...v, trips: [...v.trips], table: v.pile.table.length }
  }
  assert.equal(v.pile.table.length, dishes.length, v.trips.join(' '))
  assert.ok(evening.table < dishes.length, 'the evening comes before the last dish, and the city goes on')
  assert.equal(v.purse.book.pile.evenings, 1)
  for (const { id, left } of v.pile.table) assert.equal(left, goods[id].pieces)
  assert.ok(v.purse.lei > 0, 'nobody had to sell anything')
  // The next morning the save still knows the table.
  const later = new Pocket(v.raw)
  assert.equal(later.book.pile.table.length, dishes.length)
  const note = (s) =>
    s.trips.length +
    ' trips (' +
    s.front +
    ' from the front page), ' +
    s.presses +
    ' presses, ' +
    Math.round(s.seconds) +
    ' s of play, ' +
    (s.metres / 1000).toFixed(1) +
    ' km'
  console.log('good table and the evening:', note(evening))
  console.log('all eleven:', note(v), '/', v.trips.join(' '))
})

test('a used-up save from before the table still has somewhere to go', () => {
  const { pile, ...old } = new Pocket().book
  assert.ok(pile)
  const v = new Visitor(
    JSON.stringify({
      ...old,
      lei: 0,
      shifts: 6,
      checks: 6,
      ration: true,
      fruit: true,
      ignat: true,
      portions: 7,
      dinners: 1,
    })
  )
  const owed = v.pile.next(3)
  assert.equal(owed.length, 3)
  for (const n of owed) assert.match(n.detail, /Collect|left/, n.detail)
  errands.foreman(v)
  v.open('table')
  v.collect()
  assert.deepEqual(
    v.pile.loads.map((l) => l.id),
    ['boeuf', 'sarmale']
  )
})
