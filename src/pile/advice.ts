import { stations, type Station } from '../life/places.ts'
import type { Page } from '../life/counters.ts'
import type { Pocket } from '../life/pocket.ts'
import { distance, type Point } from '../world.ts'
import { dishes, enough, goods, stringGoods, type DishId } from './goods.ts'
import { dishOf, leads, stringOf, type Lead } from './leads.ts'

type Book = Pocket['book']
/** Somewhere to go and the reason, ready for a list row and the GPS. */
export type Next = { title: string; detail: string; at: Station; lead?: Lead }

const served = (b: Book, id: DishId) => b.pile.table.some((s) => s.id === id)
const carried = (b: Book, id: DishId) => b.pile.loads.some((s) => s.id === id)
/** Bread and oranges live in the shopping bag until they are served. */
export const bagged = (b: Book): DishId[] => [
  ...(b.bag.bread > 0 && !served(b, 'paine') ? (['paine'] as const) : []),
  ...(b.bag.orange > 1 && !served(b, 'portocale') ? (['portocale'] as const) : []),
]
export const inHand = (b: Book) => [...b.pile.loads.map((l) => l.id), ...bagged(b)]
export const missing = (b: Book) => dishes.filter((id) => !served(b, id) && !carried(b, id))

/** Still worth asking about: the dish is missing, or a string is needed. */
export function wanted(b: Book, l: Lead): boolean {
  const dish = dishOf(l)
  if (dish) return !served(b, dish) && !carried(b, dish) && !(l.pages.length === 0 && bagged(b).includes(dish))
  const id = stringOf(l)!
  return (
    !b.pile.strings[id] &&
    wanted(
      b,
      leads.find((o) => o.string === id)!
    )
  )
}
const affords = (b: Book, l: Lead) =>
  !l.basket || Object.entries(l.basket).every(([id, n]) => b.bag[id as keyof Book['bag']] + n >= 0)
/** The favour is done, and what they asked for is in the bag. */
export const due = (b: Book, l: Lead) =>
  l.pages.length > 0 && l.earned(b) && affords(b, l) && (!l.string || b.pile.strings[l.string] > 0)

export const thing = (l: Lead) => {
  const dish = dishOf(l)
  return dish ? goods[dish].name : stringGoods[stringOf(l)!].name
}
/** A string is only a step. Say to whom, and for what. */
const buys = (l: Lead) => {
  const trade = 'string' in l.gives && leads.find((o) => o.string === stringOf(l))
  return trade ? ' ' + trade.who + ' swaps it for ' + goods[dishOf(trade)!].a + '.' : ''
}
export const errand = (b: Book, l: Lead): Next => ({
  title: thing(l) + ' · ' + l.who,
  detail: l.task(b) + buys(l),
  at: l.at(b),
  lead: l,
})
type Amount = { id: DishId; left?: number }
/** The honest count after the drive home: ten eggs, 7 eggs, 1 bottle of wine. */
export const amount = ({ id, left }: Amount) => {
  const { a, pieces, piece } = goods[id]
  if (left === undefined || left === pieces) return a
  const what = id === 'vin' || id === 'boeuf' ? ' of ' + goods[id].en.toLowerCase() : ''
  return left + ' ' + (left === 1 ? piece.replace(/s$/, '') : piece) + what
}
export const list = (items: readonly Amount[]) => {
  const names = items.map(amount)
  return names.length < 2 ? (names[0] ?? '') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1)
}

function home(b: Book): Next | undefined {
  const hand = inHand(b)
  if (hand.length)
    return {
      title: 'Acasă, la masă',
      detail: 'Put ' + list([...b.pile.loads, ...bagged(b).map((id) => ({ id }))]) + ' on the table at No. 16.',
      at: 'masa',
    }
  if (b.pile.table.length >= enough && !b.pile.evenings)
    return {
      title: 'Revelionul',
      detail: b.pile.table.length + ' dishes on the table. Everyone is waiting for a word from you.',
      at: 'masa',
    }
}
/** The next few things worth doing from here, each with a different person
 * and a different dish: goods to carry home, favours to collect, then the
 * nearest open lead. A string is only worth a trip when it unlocks a dish.
 * `away` is the page this is printed on: nobody is sent to where they stand. */
export function advise(b: Book, from: Point, limit = 3, away?: Page): Next[] {
  const out: Next[] = []
  const table = home(b)
  // The first loaf goes straight home, so the table is met on the first evening.
  const { loads, table: laid } = b.pile
  if (table && (loads.length || !laid.length || laid.length >= enough)) out.push(table)
  const effort = (l: Lead) => {
    const collect = due(b, l)
    return (
      // Two doors on one street are equally near. The list decides there.
      Math.round(distance(from, stations[l.at(b)]) / 90) / 10 + (collect ? -4 : 0) + (stringOf(l) ? 0.7 : 0)
    )
  }
  const here = away ? leads.filter((l) => l.pages.includes(away) && wanted(b, l)) : []
  const open = leads
    // Without the string in hand, whoever has it comes first.
    .filter((l) => wanted(b, l) && !here.includes(l) && !(l.string && !b.pile.strings[l.string]))
    .map((l, order) => ({ l, order, effort: effort(l) }))
    .sort((x, y) => x.effort - y.effort || x.order - y.order)
  const used = new Set<string>(here.filter((l) => due(b, l)).map((l) => dishOf(l) ?? stringOf(l)!))
  for (const { l } of open) {
    if (out.length >= limit) break
    const gives = dishOf(l) ?? stringOf(l)!
    if (used.has(gives) || used.has(l.who) || used.has(l.area)) continue
    used.add(gives).add(l.who).add(l.area)
    out.push(errand(b, l))
  }
  if (table && !out.includes(table) && out.length < limit) out.push(table)
  return out.slice(0, limit)
}
/** What a district could still put on the table, for the city menu. */
export const localDishes = (b: Book, at: Point) => {
  const ids = leads
    .filter((l) => dishOf(l) && wanted(b, l) && distance(stations[l.pages.length ? deskOf(l) : l.at(b)], at) < 95)
    .map((l) => dishOf(l)!)
  return [...new Set(ids)]
}
/** The page where a lead is settled is also the name of its counter. */
const deskOf = (l: Lead) => (l.pages.find((p) => p in stations) ?? 'masa') as Station
