import { dishes, goods, hands, strings, type DishId, type StringId } from './goods.ts'

/** Goods on the way home, and later the same goods on the table. */
export type Load = { id: DishId; from: string; left: number; seen: boolean }
export type Served = { id: DishId; from: string; left: number }
export type Note = { id: DishId; minute: number }
export const rumours = ['none', 'milk', 'fruit', 'glass'] as const
export type Rumour = (typeof rumours)[number]
export type PileBook = {
  table: Served[]
  loads: Load[]
  strings: Record<StringId, number>
  /** What the block administrator has written down since the last clean page. */
  notes: Note[]
  /** He has a chair at the table and no longer writes. */
  friend: boolean
  /** He looks the other way until morning. */
  blind: boolean
  /** Somebody has explained what a pilă is. */
  met: boolean
  /** Ilie sat down at Veta's table with the pig still in the pen. */
  spared: boolean
  rumour: Rumour
  evenings: number
}
export const emptyPile = (): PileBook => ({
  table: [],
  loads: [],
  strings: { kent: 0, bilet: 0, miere: 0 },
  notes: [],
  friend: false,
  blind: false,
  met: false,
  spared: false,
  rumour: 'none',
  evenings: 0,
})
const isDish = (id: unknown): id is DishId => dishes.some((k) => k === id)
const count = (n: unknown, limit: number): n is number => Number.isSafeInteger(n) && +n! >= 0 && +n! <= limit
const label = (v: unknown) => (typeof v === 'string' && /^[a-z]{2,20}$/.test(v) ? v : '')

/** Saves from before the table, and damaged ones, open with an empty table. */
export function readPile(raw: unknown): PileBook {
  const clean = emptyPile()
  if (!raw || typeof raw !== 'object') return clean
  const data = raw as Partial<PileBook>
  const once = new Set<DishId>()
  const lots = <T extends Served>(list: unknown, limit: number, make: (item: T) => T) =>
    (Array.isArray(list) ? list : [])
      .filter((item): item is T => {
        if (!item || !isDish(item.id) || once.has(item.id) || !label(item.from)) return false
        if (!count(item.left, goods[item.id as DishId].pieces) || !item.left) return false
        once.add(item.id)
        return true
      })
      .slice(0, limit)
      .map(make)
  clean.table = lots<Served>(data.table, dishes.length, ({ id, from, left }) => ({ id, from, left }))
  clean.loads = lots<Load>(data.loads, hands, ({ id, from, left, seen }) => ({
    id,
    from,
    left,
    seen: seen === true,
  }))
  for (const id of strings) if (count(data.strings?.[id], 9)) clean.strings[id] = data.strings![id]
  if (Array.isArray(data.notes))
    clean.notes = data.notes
      .filter((n) => n && isDish(n.id) && count(n.minute, 1439))
      .slice(-6)
      .map(({ id, minute }) => ({ id, minute }))
  for (const k of ['friend', 'blind', 'met', 'spared'] as const) clean[k] = data[k] === true
  if (rumours.some((r) => r === data.rumour)) clean.rumour = data.rumour!
  if (count(data.evenings, 9999)) clean.evenings = data.evenings
  return clean
}
