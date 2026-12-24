import { stations } from '../life/places.ts'
import type { Choice, Form, Page } from '../life/counters.ts'
import type { Life } from '../life/life.ts'
import { distance } from '../world.ts'
import { bruise } from './cargo.ts'
import { dishes, enough, goods, hands, type DishId } from './goods.ts'
import { guestList, type Guest } from './guests.ts'
import { advise, bagged, due, errand, inHand, missing, thing, wanted, type Next } from './advice.ts'
import { dishOf, leads, stringOf, type Lead } from './leads.ts'
import { broken, bus, dark, ditch, first, lost, mended, morning, peephole, welcome } from './lines.ts'
import { pilePage, type PilePage } from './pages.ts'
import { evening } from './revelion.ts'
import { knocks, midnight, Scene, shutterAt } from './scenes.ts'
import type { Load, PileBook, Rumour } from './state.ts'
import { keepRevelionPrint, revelionPrint } from '../photo/album.ts'

export const pilePages = ['pcr', 'fire', 'masa', 'caiet', 'filtru'] as const
/** Pages that close a piece of play and owe the player an answer to "so what". */
const results = new Set<Page>([
  'slip',
  'waybill',
  'review',
  'verdict',
  'hagiResult',
  'nadiaResult',
  'draculaResult',
  'rallyResults',
  'generator',
  'nauticalResult',
])
const morningHour = 6.5

/** Pile, cunoștințe, relații: everything between wanting a dish and putting
 * it on the table. Goods, favours and the table are one ledger entry. */
export class Pile {
  scene?: Scene
  followed?: Next
  /** The capital's own notice line, until this moment on the street clock. */
  private news = -100
  private wasInside = false
  private wasDriving = false
  private wasDown = false
  private lastHour = 0
  private seenRevision = -1
  private signature = ''
  private count = 0
  private crowd: Guest[] = []
  constructor(readonly life: Life) {}

  get book(): Readonly<PileBook> {
    return this.life.g.pocket.book.pile
  }
  get table() {
    return this.book.table
  }
  get loads() {
    return this.book.loads
  }
  get evenings() {
    return this.book.evenings
  }
  get guests(): readonly Guest[] {
    this.look()
    return this.crowd
  }
  /** Rises when the table, the guests or the goods on the way change. */
  get revision() {
    this.look()
    return this.count
  }
  private look() {
    const { pocket } = this.life.g
    if (pocket.revision === this.seenRevision) return
    this.seenRevision = pocket.revision
    this.crowd = guestList(pocket.book)
    const { table, loads } = this.book
    const next = JSON.stringify([table, loads, this.crowd.map((g) => [g.id, g.line[0]])])
    if (next !== this.signature) this.count++
    this.signature = next
  }
  get active() {
    return !!this.scene
  }
  /** The loop belongs to the open city. The story has its own errands. */
  get open() {
    const g = this.life.g
    return !!this.life.quick || g.state.stage === 'free'
  }
  get ready() {
    return this.table.length >= enough
  }
  get portrait() {
    return revelionPrint()
  }
  has(id: DishId) {
    return this.table.some((s) => s.id === id)
  }
  carries(id: DishId) {
    return this.loads.some((s) => s.id === id)
  }
  get bagged() {
    return bagged(this.life.g.pocket.book)
  }
  get missing() {
    return missing(this.life.g.pocket.book)
  }

  private write(change: Partial<PileBook>, basket = {}, label = '') {
    const { pocket } = this.life.g
    // Another tab may have moved the ledger on. Its entry wins, ours is
    // rebuilt on top of it by the caller's next press.
    return pocket.post(label, 0, basket, { pile: { ...this.book, ...change } })
  }

  // Leads

  wanted(l: Lead) {
    return wanted(this.life.g.pocket.book, l)
  }
  due(l: Lead) {
    return due(this.life.g.pocket.book, l)
  }
  take(l: Lead) {
    const life = this.life,
      g = life.g
    if (!this.wanted(l) || !this.due(l)) return false
    const dish = dishOf(l)
    if (dish && this.loads.length >= hands) {
      life.error('You are carrying three things already. Take them home first.')
      return false
    }
    const string = stringOf(l)
    const bag = { ...this.book.strings }
    if (l.string) bag[l.string]--
    if (string) bag[string]++
    const loads: Load[] = dish
      ? [...this.loads, { id: dish, from: l.id, left: goods[dish].pieces, seen: false }]
      : [...this.loads]
    if (!this.write({ strings: bag, loads, met: true }, l.basket)) {
      life.error('Check your bag and try again.')
      return false
    }
    if (this.followed?.lead?.id === l.id) this.followed = undefined
    const page = life.panel
    if (page) life.show(page)
    g.cue('till')
    life.message = l.give[0]
    this.news = g.time + 7
    g.save(g.state)
    return true
  }
  /** What Ilie can put on the table right now. */
  get inHand() {
    return inHand(this.life.g.pocket.book)
  }
  next(limit = 3, away?: Page) {
    const g = this.life.g
    return advise(g.pocket.book, g.player, limit, away)
  }
  private memo?: { key: string; list: Next[] }
  /** The same three suggestions until the ledger or the district changes. */
  get suggestions() {
    const { pocket, player } = this.life.g
    const key = pocket.revision + ' ' + Math.round(player.x / 80) + ' ' + Math.round(player.z / 80)
    if (this.memo?.key !== key) this.memo = { key, list: this.next(3) }
    return this.memo.list
  }
  get pins() {
    return this.open ? this.suggestions.map((n) => stations[n.at]) : []
  }
  /** Everybody who could help with one of the missing dishes. */
  get threads() {
    return leads.filter((l) => this.wanted(l))
  }
  thread(l: Lead) {
    return errand(this.life.g.pocket.book, l)
  }
  /** After a restart the marker still knows why it is there. */
  recall() {
    const pin = this.life.g.waypoint
    this.followed = pin ? this.next(5).find((n) => stations[n.at] === pin) : undefined
  }
  follow(next: Next) {
    const life = this.life,
      g = life.g
    life.trackStation(next.at)
    if (g.waypoint) this.followed = next
    if (!this.book.met) this.write({ met: true })
    if (life.panel) return
    const far = distance(g.player, stations[next.at]) > 260
    g.notice(next.title + (far ? '   /   B   Bus   ·   F   Car' : '   /   Marked on the map'), 4.5)
  }

  // Pages

  /** One seam for every counter in the country: hand over what is owed, and
   * finish each result page with two places to go. */
  extend(page: Page, form: Form): Form {
    if (!this.open || pilePages.some((p) => p === page)) return form
    const extra: Choice[] = []
    const result = results.has(page)
    // One question per dish. The notebook has the rest.
    const asked = new Set(leads.filter((l) => l.pages.includes(page) && this.due(l)).map(thing))
    for (const l of leads) {
      if (!l.pages.includes(page) || !this.wanted(l)) continue
      if (this.due(l))
        extra.push({
          title: thing(l),
          detail: 'From ' + l.who + ', for ' + l.deed,
          badge: 'P.C.R.',
          pile: 'take',
          select: () => this.take(l),
        })
      else if (!result && !asked.has(thing(l))) {
        asked.add(thing(l))
        extra.push({
          title: thing(l),
          detail: l.task(this.life.g.pocket.book),
          badge: 'P.C.R.',
          pile: 'ask',
          select: () => {
            this.life.message = l.ask[0]
            if (!this.book.met) this.write({ met: true })
            this.life.g.cue('key')
          },
        })
      }
    }
    if (result) extra.push(...this.opens(page))
    return extra.length ? { ...form, choices: [...form.choices, ...extra] } : form
  }
  private opens(page: Page): Choice[] {
    return this.next(2, page).map((n, i) => ({
      title: n.title,
      detail: n.detail,
      badge: i ? 'GPS' : 'G · GPS',
      pile: 'next',
      select: () => this.follow(n),
    }))
  }
  page(page: PilePage): Form {
    return pilePage(this, page)
  }
  /** G on a page follows the first lead printed on it. */
  key(code: string) {
    if (code !== 'KeyG') return false
    const choice = this.life.form?.choices.find((c) => c.pile === 'next')
    choice?.select()
    return !!choice
  }

  // The way home

  /** A knock to whatever is carrying the goods, as a change of speed in m/s. */
  jolt(change: number) {
    if (!this.loads.some((l) => goods[l.id].fragile)) return
    const { loads, hit } = bruise(this.loads, change)
    if (!hit) return
    const g = this.life.g
    if (!this.write({ loads })) return
    const { name, piece } = goods[hit.id]
    g.sound('glass', g.player)
    this.news = g.time + 6
    if (!hit.left) {
      g.notice(name + '   /   All broken', 4)
      g.line('Ilie|' + lost[0])
    } else {
      g.notice(
        name + '   /   ' + hit.left + ' ' + (hit.left === 1 ? piece.replace(/s$/, '') : piece) + ' left',
        3.4
      )
      if (hit.first) g.line('Ilie|' + broken[hit.id as keyof typeof broken][0])
    }
  }
  private get exposed() {
    return this.loads.filter((l) => goods[l.id].open && !l.seen)
  }
  /** Nobody can write in the dark: during the power cut, or late at night. */
  get dark() {
    const { hour, home } = this.life
    return home.blackout || hour >= 23 || hour < 5
  }
  private noted(items: readonly Load[]) {
    const minute = Math.floor(this.life.hour * 60) % 1440
    return [...this.book.notes, ...items.map(({ id }) => ({ id, minute }))].slice(-6)
  }
  private see(items: readonly Load[], write: boolean) {
    const loads = this.loads.map((l) => (items.includes(l) ? { ...l, seen: true } : l))
    return this.write({ loads, notes: write ? this.noted(items) : this.book.notes })
  }
  /** The bus is quick, and the whole bus looks into the bag. */
  rode() {
    const items = this.exposed
    if (!items.length || this.book.friend || this.book.blind) return
    if (this.see(items, true)) this.life.g.line('Ilie|' + bus[0])
  }
  private climbed() {
    const items = this.exposed,
      life = this.life,
      g = life.g
    const { friend, blind, notes } = this.book
    if (items.length) {
      if (friend || blind) this.see(items, false)
      else if (this.dark) {
        if (this.see(items, false)) g.line('Ilie|' + dark[0])
      } else if (this.see(items, true) && this.book.notes.length < 3)
        g.line('Nea Titi|' + peephole[(notes.length + this.table.length) % peephole.length][0])
    }
    if (this.book.notes.length >= 3 && !friend && !life.active) life.show('caiet')
  }
  /** A clean page, whichever answer Ilie gave. */
  settle(change: Partial<PileBook>, basket = {}) {
    return this.write({ notes: [], ...change }, basket)
  }
  private parked() {
    const life = this.life,
      g = life.g
    if (this.book.notes.length < 2 || this.book.friend || this.dark || life.active || g.state.stars) return
    if (distance(g.hero, stations.landing) > 46 || !this.exposed.length) return
    life.show('filtru')
  }
  /** Whatever the militia man was told, he has looked in the boot once. */
  checked(note: boolean) {
    return this.see(this.exposed, note)
  }

  // The table

  serve(id: DishId) {
    const life = this.life,
      g = life.g
    if (this.has(id) || !this.inHand.includes(id)) return false
    const load = this.loads.find((l) => l.id === id)
    const b = g.pocket.book
    const from = load?.from ?? (id === 'paine' ? 'doina' : b.dinners ? 'anica' : 'rodica')
    const left = load?.left ?? 1
    const whole = left === goods[id].pieces
    const table = [...this.table, { id, from, left }]
    const rumour: Rumour = b.ration ? 'milk' : b.fruit ? 'fruit' : 'glass'
    const basket = load ? {} : id === 'paine' ? { bread: -1 } : { orange: -2 }
    if (!this.write({ table, loads: this.loads.filter((l) => l !== load), rumour, met: true }, basket))
      return false
    life.close()
    if (g.waypoint === stations.masa) g.plan.track(null)
    this.followed = undefined
    const said = (!whole && mended[id]) || welcome[id]
    this.scene = new Scene(
      'dish',
      [{ from: 1.3, to: 4.6, by: said.by, line: said.line, who: 'mama' }],
      this.guests,
      id,
      from,
      left
    )
    g.cue('bite')
    g.save(g.state)
    return true
  }
  host() {
    if (!this.ready || this.scene) return false
    const life = this.life
    life.close()
    this.followed = undefined
    this.scene = evening(life.g.pocket.book)
    life.g.cue('knock')
    return true
  }
  /** Sleep, or 05:00 on the street: whatever was whispered comes true. */
  dawn() {
    const { rumour } = this.book
    const life = this.life,
      g = life.g
    const change = { pile: { ...this.book, rumour: 'none' as const, notes: [], blind: false } }
    const stock =
      rumour === 'milk'
        ? { ration: false }
        : rumour === 'fruit'
          ? { fruit: false }
          : rumour === 'glass'
            ? { collected: 0 }
            : {}
    if (!g.pocket.post('', 0, {}, { ...change, ...stock })) return false
    if (rumour !== 'none') g.notice('Radio Șanț   /   ' + ditch[rumour].en.replace(' tomorrow', ' today'), 5)
    return true
  }
  sleep() {
    const life = this.life,
      g = life.g
    if (!this.dawn()) return life.error('Try again in a moment.')
    life.close()
    life.setClock(morningHour)
    this.lastHour = morningHour
    g.state.health = g.hero.hp = 100
    g.cue('tune')
    g.line('Mama|' + morning[0])
    g.save(g.state)
  }
  press(code: string) {
    const s = this.scene
    if (!s) return
    if (s.time > 0.4 && ['Space', 'Enter', 'NumpadEnter', 'KeyE', 'KeyX', 'Escape'].includes(code)) this.finish()
  }
  /** Skipping keeps everything the scene would have given. */
  finish() {
    const s = this.scene,
      g = this.life.g
    if (!s) return
    this.scene = undefined
    if (s.kind === 'dish') {
      const { rumour } = this.book
      if (rumour !== 'none') g.line('Radio Șanț|' + ditch[rumour].said.line[0])
      const n = this.table.length
      g.notice(
        n === enough
          ? 'Masa de Revelion   /   ' + n + ' dishes. You can invite everyone now.'
          : 'Masa de Revelion   /   ' + n + ' of ' + dishes.length,
        5
      )
      return
    }
    this.write({ evenings: this.evenings + 1 })
    this.life.setClock(0.5)
    this.lastHour = 0.5
    g.notice('La mulți ani!   /   The city stays open', 6)
    g.save(g.state)
  }
  expose(thumb: string) {
    const s = this.scene
    if (!s?.shutter) return
    s.shutter = false
    s.captured = true
    if (keepRevelionPrint(thumb) !== undefined) this.life.g.cue('shutter')
  }
  failed() {
    const s = this.scene
    if (!s) return
    s.shutter = false
    s.captured = true
  }
  /** The scene clock. The street, its traffic and its patrols stand still. */
  play(dt: number) {
    const s = this.scene
    if (!s) return
    const g = this.life.g
    const before = s.time
    // The photograph waits a moment for the renderer, never longer.
    if (s.shutter && (s.waited += dt) < 2) return
    if (s.shutter) this.failed()
    s.time += dt
    if (s.kind === 'revelion') {
      if (knocks(s, before)) g.cue('knock')
      if (before < midnight && s.time >= midnight) g.cue('applause')
      if (before < 46 && s.time >= 46) g.cue('tvOff')
      if (before < shutterAt && s.time >= shutterAt && !s.captured) s.shutter = true
    }
    if (s.over) this.finish()
  }
  /** Evening light for a scene, or nothing to keep the street's own hour. */
  get hour() {
    const s = this.scene
    if (s?.kind !== 'revelion') return
    return s.time < midnight ? 20.9 + (3.1 * s.time) / midnight : (0.5 * (s.time - midnight)) / 30
  }
  reset() {
    this.scene = this.followed = undefined
    this.news = -100
    this.wasInside = this.wasDriving = this.wasDown = false
    this.lastHour = this.life.hour
  }
  /** Somebody at home says what the day is for. Once per profile. */
  greet() {
    if (this.book.met || this.table.length || this.loads.length) return
    this.life.g.line('Mama|' + first[0])
  }
  tick() {
    const life = this.life,
      g = life.g
    const { hour } = life
    if (this.lastHour < 5 && this.lastHour > 4 && hour >= 5 && hour < 5.5 && this.open) this.dawn()
    this.lastHour = hour
    const inside = life.home.flat && !g.state.driving
    if (inside && !this.wasInside) this.climbed()
    this.wasInside = inside
    const driving = g.state.driving && !g.transfer
    if (!driving && this.wasDriving && !g.state.driving && !g.transfer) this.parked()
    this.wasDriving = g.state.driving
    const down = !!g.hero.down
    if (down && !this.wasDown) this.jolt(5)
    this.wasDown = down
    const f = this.followed
    if (f && g.waypoint !== stations[f.at] && !(f.at === 'ration' || f.at === 'fruit')) this.followed = undefined
    if (f && !g.waypoint) this.followed = undefined
  }
  get status() {
    const life = this.life,
      g = life.g
    if (!this.open || g.state.stars) return
    const f = this.followed
    if (f && g.waypoint) {
      const lead = f.lead
      return {
        label: 'P.C.R.   /   ' + (lead ? lead.area : 'Scara B'),
        title: f.title,
        hint: lead ? lead.task(g.pocket.book) : f.detail,
      }
    }
    if (g.waypoint) return
    const { flat } = life.home,
      hand = flat ? this.inHand : this.loads.map((l) => l.id)
    if (hand.length)
      return {
        label: 'P.C.R.   /   ' + (flat ? 'Ap. 16' : hand.length + ' of ' + hands + ' carried'),
        title: hand.map((id) => goods[id].name).join(' · '),
        hint: flat
          ? 'The table is in front of the sofa.'
          : 'Take it home. Everyone on the bus looks, everything in a car shakes.',
      }
  }
  /** For the open street, where there used to be only a bus map. */
  get idle() {
    const n = this.suggestions[0]
    if (!n) return
    return {
      label: 'Masa de Revelion   /   ' + this.table.length + ' of ' + dishes.length,
      title: n.title,
      hint: n.detail + ' I for the notebook.',
    }
  }
  /** A line on the street while something is being carried or has just changed. */
  get strip() {
    const g = this.life.g
    if (!this.open || !this.loads.length || this.life.busy) return
    return { loads: this.loads, fresh: g.time < this.news }
  }
}
