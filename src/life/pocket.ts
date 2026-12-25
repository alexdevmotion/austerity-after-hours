import { sectorCount } from '../carpati/rally.ts'
import { bottleSites } from './places.ts'
import { roadVersion, storage } from '../storage.ts'
import { emptyPile, readPile } from '../pile/state.ts'
import { atHome, department, rack, radioPrice, enamelPrice } from './unirea.ts'
import type { Wardrobe } from '../models/people.ts'

// Prices, pay and serving sizes are game values. A paid shift advances the
// supply cycle. Walking out, saving or opening a new outing never restocks it.
export const pocketKey = 'after-hours:pocket:v1'
export const spannerPrice = 54
export const signalKitPrice = 65
export const flarePrice = 12
export const flareCapacity = 12
export const goods = {
  bread: { name: 'Pâine', unit: 'Loaf of bread', price: 4, hp: 18 },
  milk: { name: 'Lapte', unit: 'Glass bottle', price: 5, hp: 14 },
  orange: { name: 'Portocală', unit: 'Orange', price: 7, hp: 12 },
  oil: { name: 'Ulei', unit: 'Sunflower oil', price: 17, hp: 0 },
  tinned: { name: 'Mazăre', unit: 'Tinned peas', price: 9, hp: 15 },
  cake: { name: 'Amandină', unit: 'Chocolate sponge', price: 6, hp: 28 },
  fizz: { name: 'Brifcor', unit: 'Orange soda', price: 3, hp: 8 },
  coffee: { name: 'Nechezol', unit: 'Coffee substitute', price: 2, hp: 5 },
  pork: { name: 'Pomana porcului', unit: 'Pork & polenta', price: 0, hp: 50 },
  kit: { name: 'Trusă auto', unit: 'Repair kit', price: 38, hp: 0 },
} as const
export type Item = keyof typeof goods
export const items = Object.keys(goods) as Item[]
export type Basket = Partial<Record<Item, number>>
export type Delivery = 'ration' | 'fruit'
type Entry = { label: string; lei: number }
const empty = (): Record<Item, number> => Object.fromEntries(items.map((id) => [id, 0])) as Record<Item, number>
const init = () => ({
  lei: 75,
  bag: empty(),
  empties: 0,
  collected: 0,
  ration: false,
  fruit: false,
  shifts: 0,
  checks: 0,
  spanner: false,
  signal: false,
  flares: 0,
  papers: 0,
  visits: 0,
  prints: 0,
  travelPrints: 0,
  metro: 0,
  parcel: 0,
  returned: 0,
  baskets: 0,
  ignat: false,
  portions: 0,
  savings: 0,
  passbook: 0,
  outfits: atHome,
  dressed: false,
  wearing: 'courier' as Wardrobe,
  radio: false,
  pot: false,
  tuned: false,
  packed: false,
  dinners: 0,
  performances: 0,
  bestConcert: 0,
  sundays: 0,
  holiday: false,
  forum: false,
  hotelKey: 0,
  swimTime: 0,
  lakeTime: 0,
  seaTime: 0,
  volleyWins: 0,
  mates: 0,
  dance: 0,
  summer: false,
  requests: 0,
  // Hagi: best free-kick round, bit 0 a won round and bit 1 the long lob.
  freeKicks: 0,
  hagi: 0,
  // Nadia: best beam score in thousandths, so 10000 is a perfect ten.
  beam: 0,
  // Dracula: story progress and the number of nights survived.
  castle: 0,
  castleNights: 0,
  // The wreck: eight finds, the photograph and the bell at sunrise. Then
  // the best jump from the bow, in tenths of a mark.
  epava: 0,
  leap: 0,
  // One strip of cumulative split stamps per A.C.R. stage. The last is
  // the finish time. Empty strips leave older household saves eligible.
  rallyRecords: Array.from({ length: 4 }, () => [] as number[]),
  road: roadVersion,
  trailBook: 0,
  salvage: 0,
  rescueReturn: false,
  crossings: 0,
  samplers: 0,
  dispatches: 0,
  cheese: false,
  letter: 0,
  illustrated: false,
  answered: false,
  // The New Year's table, what is on its way there and who has noticed.
  pile: emptyPile(),
  history: [{ label: 'Avans · pay advance', lei: 75 }] as Entry[],
})
type Ledger = ReturnType<typeof init>
const valid = (value: number, limit = 99999999) => Number.isSafeInteger(value) && value >= 0 && value <= limit

function parse(raw: string | null) {
  const clean = init()
  if (!raw) return clean
  try {
    const data: Ledger | null = JSON.parse(raw)
    if (!data || !valid(data.lei)) return clean
    clean.lei = data.lei
    for (const id of items) if (valid(data.bag?.[id], 99)) clean.bag[id] = data.bag[id]
    for (const k of [
      'ration',
      'fruit',
      'ignat',
      'radio',
      'pot',
      'packed',
      'tuned',
      'spanner',
      'signal',
      'holiday',
      'forum',
      'summer',
    ] as const)
      clean[k] = data[k] === true
    if (clean.signal && valid(data.flares, flareCapacity)) clean.flares = data.flares
    for (const k of [
      'shifts',
      'checks',
      'baskets',
      'savings',
      'dinners',
      'performances',
      'volleyWins',
      'requests',
      'swimTime',
      'lakeTime',
      'seaTime',
      'freeKicks',
      'castleNights',
    ] as const)
      if (valid(data[k])) clean[k] = data[k]
    if (valid(data.outfits, (1 << rack.length) - 1)) clean.outfits = data.outfits | atHome
    const style = rack.indexOf(data.wearing)
    if (style >= 0 && clean.outfits & (1 << style)) {
      clean.wearing = rack[style]
      // Old ledgers with purchases could already have switched back to
      // Curier. Preserve those choices alongside the two starting looks.
      clean.dressed =
        data.dressed === true || style > 0 || (data.dressed === undefined && clean.outfits !== atHome)
    }
    if (valid(data.empties)) clean.empties = data.empties
    if (valid(data.collected, (1 << bottleSites.length) - 1)) clean.collected = data.collected
    if (valid(data.papers, 15)) clean.papers = data.papers
    if (valid(data.sundays, 3)) clean.sundays = data.sundays
    if (valid(data.hotelKey, 2)) clean.hotelKey = data.hotelKey
    if (valid(data.hagi, 3)) clean.hagi = data.hagi
    if (valid(data.beam, 10000)) clean.beam = data.beam
    if (valid(data.castle, 255)) clean.castle = data.castle
    if (valid(data.epava, 1023)) clean.epava = data.epava
    if (valid(data.leap, 100)) clean.leap = data.leap
    if (valid(data.trailBook, 31)) clean.trailBook = data.trailBook
    if (valid(data.salvage, 3)) clean.salvage = data.salvage
    clean.rescueReturn = data.rescueReturn === true && clean.salvage === 3
    clean.cheese = data.cheese === true
    if (valid(data.letter, 4)) clean.letter = data.letter
    clean.answered = clean.letter > 0 && data.answered === true
    clean.illustrated = clean.letter > 0 && data.illustrated === true
    for (const k of ['crossings', 'samplers', 'dispatches'] as const) if (valid(data[k])) clean[k] = data[k]
    if (data.road === roadVersion && Array.isArray(data.rallyRecords))
      clean.rallyRecords.forEach((_, i) => {
        const strip = data.rallyRecords[i]
        if (
          Array.isArray(strip) &&
          strip.length === sectorCount(i) &&
          strip.every((t, j) => valid(t) && t > (j ? strip[j - 1] : 0))
        )
          clean.rallyRecords[i] = strip.slice()
      })
    if (valid(data.mates, 7)) clean.mates = data.mates
    if (valid(data.dance, 100)) clean.dance = data.dance
    if (valid(data.bestConcert, 100)) clean.bestConcert = data.bestConcert
    if (valid(data.visits, 255)) clean.visits = data.visits
    if (valid(data.prints, 255)) clean.prints = data.prints
    if (valid(data.travelPrints, 255)) clean.travelPrints = data.travelPrints
    if (valid(data.metro, 15)) clean.metro = data.metro
    if (valid(data.returned, 15)) clean.returned = data.returned
    if (valid(data.passbook, 4)) clean.passbook = data.passbook
    if (valid(data.parcel, 4) && data.parcel && !(clean.returned & (1 << (data.parcel - 1))))
      clean.parcel = data.parcel
    if (valid(data.portions, 7) && clean.ignat) clean.portions = data.portions
    clean.pile = readPile(data.pile)
    clean.history = Array.isArray(data.history)
      ? data.history
          .filter(
            (entry) =>
              entry &&
              typeof entry.label === 'string' &&
              entry.label.length <= 60 &&
              Number.isSafeInteger(entry.lei) &&
              Math.abs(entry.lei) <= 99999999
          )
          .slice(0, 7)
      : []
  } catch {
    // A bad pocket must not affect a story save, a tape or a garage time.
  }
  return clean
}

type Changes = Partial<Omit<Ledger, 'lei' | 'bag' | 'history'>>
export const cost = (basket: Basket) => items.reduce((n, k) => n + (basket[k] || 0) * goods[k].price, 0)
export const familyBasket = { bread: -1, milk: -1, orange: -1 } as const
export const orders = {
  ration: [
    { bread: 1, milk: 1 },
    { bread: 2, oil: 1 },
    { bread: 1, milk: 1, oil: 1 },
  ],
  fruit: [{ orange: 2 }, { orange: 1 }],
} satisfies Record<Delivery, Basket[]>

/** One pocket follows the player from the story into free roam and back.
 * A receipt and its goods, coupons and milestones are one storage write. */
export class Pocket {
  private data: Ledger
  revision = 0
  constructor(
    private raw: string | null = null,
    private write?: (raw: string) => void,
    private reload?: () => string | null
  ) {
    this.data = parse(raw)
  }
  static open() {
    const read = () => storage.getItem(pocketKey)
    return new Pocket(read(), (raw) => storage.setItem(pocketKey, raw), read)
  }
  /** Tabs and suspended campaigns share one passbook. Re-read only at a
   * session boundary or transaction, never on a frame-by-frame HUD read. */
  refresh() {
    if (!this.reload) return false
    const next = this.reload()
    if (this.raw === next) return false
    this.raw = next
    this.data = parse(next)
    this.revision++
    return true
  }
  get book(): Readonly<Ledger> {
    return this.data
  }
  get lei() {
    return this.data.lei
  }
  get count() {
    return items.reduce((n, id) => n + this.data.bag[id], 0)
  }
  get hasBasket() {
    return this.canPost(0, familyBasket)
  }
  get hasScrapbook() {
    return this.data.papers === 15
  }
  canPost(lei: number, change: Basket = {}) {
    return valid(this.lei + lei) && items.every((id) => valid(this.data.bag[id] + (change[id] ?? 0), 99))
  }
  post(label: string, lei: number, change: Basket = {}, flags: Changes = {}) {
    // Simple debits and credits can be applied to the new balance. A change
    // calculated from previous stamps or savings must be priced again.
    if (this.refresh() && Object.keys(flags).length) return false
    if (!this.canPost(lei, change) || !valid(flags.empties ?? this.data.empties)) return false
    const bag = { ...this.data.bag }
    for (const id of items) bag[id] += change[id] ?? 0
    if ((flags.packed ?? this.data.packed) && bag.orange > 97 && (change.orange ?? 0) > 0) return false
    const history = label ? [{ label, lei }, ...this.data.history].slice(0, 7) : this.data.history
    this.data = { ...this.data, ...flags, lei: this.lei + lei, bag, history }
    this.raw = JSON.stringify(this.data)
    this.write?.(this.raw)
    this.revision++
    return true
  }
  eat(id: Item) {
    if (id === 'oil' || id === 'kit') return false
    const bottle = id === 'milk' || id === 'fizz'
    return this.post('', 0, { [id]: -1 }, bottle ? { empties: this.data.empties + 1 } : {})
  }
  collectGlass(index: number) {
    if (!valid(index, bottleSites.length - 1) || this.data.collected & (1 << index)) return false
    return this.post(
      '',
      0,
      {},
      { empties: this.data.empties + bottleSites[index].count, collected: this.data.collected | (1 << index) }
    )
  }
  /** Whole lei only. A single odd bottle stays in the bag for next time. */
  returnGlass(forBread: boolean) {
    const n = forBread ? 6 : this.data.empties - (this.data.empties % 2)
    if (!n || n > this.data.empties) return false
    return this.post(
      forBread ? 'Sticle · o pîine' : 'Sticle și borcane',
      forBread ? 0 : n / 2,
      forBread ? { bread: 1 } : {},
      { empties: this.data.empties - n }
    )
  }
  buy(id: Item) {
    if (goods[id].price === 0) return false
    return this.post(goods[id].name, -goods[id].price, { [id]: 1 })
  }
  collect(delivery: Delivery, index: number) {
    const parcel = orders[delivery][index]
    if (!parcel || this.data[delivery]) return false
    const label = delivery === 'ration' ? 'Alimentara' : 'Fructe și legume'
    return this.post(label, -cost(parcel), parcel, { [delivery]: true })
  }
  owns(style: Wardrobe) {
    return !!(this.data.outfits & (1 << rack.indexOf(style)))
  }
  wear(style: Wardrobe, shop = false) {
    const id = rack.indexOf(style)
    if (id < 0 || (!shop && !this.owns(style))) return false
    const fee = this.owns(style) ? 0 : department[style].price
    if (this.data.dressed && style === this.data.wearing && !fee) return true
    return this.post(
      fee ? 'Unirea · ' + department[style].name : '',
      -fee,
      {},
      {
        dressed: true,
        wearing: style,
        outfits: this.data.outfits | (1 << id),
      }
    )
  }
  household(id: 'pot' | 'radio') {
    if (this.data[id]) return false
    return this.post(
      id === 'radio' ? 'Radio portabil' : 'Cratiță emailată',
      -(id === 'radio' ? radioPrice : enamelPrice),
      {},
      { [id]: true }
    )
  }
  /** Older saves already carry the worker's perfect-shift stamps. */
  get hasSpanner() {
    return this.data.spanner || this.data.checks > 0
  }
  buySpanner() {
    if (this.hasSpanner) return false
    return this.post('Tehnometal · cheie', -spannerPrice, {}, { spanner: true })
  }
  /** The first occupied service vehicle has a complete emergency kit.
   * Further takeovers can supply a reserve shot when the belt is empty. */
  findSignal() {
    this.refresh()
    if (this.data.signal && this.data.flares) return false
    return this.post('', 0, {}, { signal: true, flares: this.data.signal ? 1 : 4 })
  }
  buySignal() {
    if (!this.data.signal)
      return this.post('Tehnometal · semnalizare', -signalKitPrice, {}, { signal: true, flares: 4 })
    if (this.data.flares > flareCapacity - 3) return false
    return this.post('Tehnometal · rachete', -flarePrice, {}, { flares: this.data.flares + 3 })
  }
  fireSignal() {
    return this.data.signal && this.data.flares > 0 && this.post('', 0, {}, { flares: this.data.flares - 1 })
  }
  work(label: string, net: number, perfect: boolean, sequence?: number) {
    if (!valid(net) || !net) return false
    this.refresh()
    if (sequence !== undefined && this.data.shifts !== sequence) return false
    return this.post(
      label,
      net,
      {},
      {
        shifts: this.data.shifts + 1,
        checks: this.data.checks + +perfect,
        ration: false,
        fruit: false,
        collected: 0,
      }
    )
  }
  deliver() {
    if (!this.hasBasket) return false
    return this.post('Coș pentru vecini', 42, familyBasket, { baskets: this.data.baskets + 1 })
  }
  saveAtCec(amount: number) {
    if (!amount || !valid(this.data.savings + amount)) return false
    return this.post(
      amount > 0 ? 'CEC · depunere' : 'CEC · restituire',
      -amount,
      {},
      { savings: this.data.savings + amount }
    )
  }
  /** The family register, entry, published result and handover are a
   * single sequence. None of the four stamps debits the player's savings. */
  stampPassbook(step: 1 | 2 | 3 | 4) {
    if (step !== this.data.passbook + 1 || (step > 1 && this.data.savings < 200)) return false
    return this.post(
      ['', 'Libretul tatei', 'CEC · înscris', 'Tragerea la sorți', 'Dacia 1300 · 1-B-2436'][step],
      0,
      {},
      { passbook: step }
    )
  }
  read(index: number) {
    if (!valid(index, 3) || this.data.papers & (1 << index)) return false
    return this.post('Ziare de mâine', 6, {}, { papers: this.data.papers | (1 << index) })
  }
  visit(index: number) {
    if (!valid(index, 7) || this.data.visits & (1 << index)) return false
    return this.post('', 0, {}, { visits: this.data.visits | (1 << index) })
  }
  photograph(index: number) {
    // Film slots 8–11 hold personal exposures, never paid commissions.
    const roll = index >= 12 ? 'travelPrints' : 'prints'
    const frame = index >= 12 ? index - 12 : index
    if (!valid(index, 19) || !valid(frame, 7) || this.data[roll] & (1 << frame)) return 0
    const prints = this.data[roll] | (1 << frame)
    const award = prints === 255 ? 55 : 10
    return this.post(
      prints === 255 ? 'Fotoclub · seria completă' : 'Fotoclub · vedere',
      award,
      {},
      { [roll]: prints }
    )
      ? award
      : 0
  }
  reachMetro(index: number, enter = false) {
    if (!valid(index, 3)) return false
    const visit = this.data.metro | (1 << index)
    if (!enter && visit === this.data.metro) return true
    return this.post(enter ? 'Metrou · Magistrala II' : '', enter ? -1 : 0, {}, { metro: visit })
  }
  recoverParcel(index: number) {
    if (!valid(index, 3) || this.data.parcel || this.data.returned & (1 << index)) return false
    return this.post('', 0, {}, { parcel: index + 1 })
  }
  returnParcel(destination: number) {
    const parcel = this.data.parcel
    if (!parcel || destination !== parcel % 4) return 0
    const returned = this.data.returned | (1 << (parcel - 1))
    const bonus = returned === 15 ? 63 : 23
    return this.post('Obiecte pierdute', bonus, {}, { parcel: 0, returned }) ? bonus : 0
  }
  finishSunday(route: number, net: number) {
    if (!valid(route, 1) || !valid(net, 230)) return false
    this.refresh()
    return this.post(
      route ? 'Casa Scînteii · șpalturi' : 'Satul Nou · pachet',
      net,
      {},
      { sundays: this.data.sundays | (1 << route) }
    )
  }
  prepare(peas: boolean) {
    if (this.data.packed || this.data.bag.orange > 97) return false
    const ingredients: Basket = peas ? { tinned: -1, oil: this.data.pot ? 0 : -1 } : { bread: -1, milk: -1 }
    return this.post('Cină pentru doi', 0, ingredients, {
      packed: true,
      empties: this.data.empties + (peas && this.data.pot ? 0 : 1),
    })
  }
  share() {
    if (!this.data.packed) return false
    return this.post('Vecina de la 17', 0, { orange: 2 }, { packed: false, dinners: this.data.dinners + 1 })
  }
  feast() {
    if (this.data.ignat) return false
    return this.post('Ignat · 20 decembrie', 0, { pork: 2 }, { ignat: true })
  }
  serve(index: number) {
    if (!this.data.ignat || !valid(index, 2) || this.data.portions & (1 << index)) return false
    const portions = this.data.portions | (1 << index)
    return this.post(portions === 7 ? 'Masa de Ignat' : '', 0, portions === 7 ? { pork: 1 } : {}, { portions })
  }
}
