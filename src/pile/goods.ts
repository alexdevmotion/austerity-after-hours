/** The New Year's table. Ids are shared with the renderer and with saves. */
export const dishes = [
  'paine',
  'oua',
  'sarmale',
  'boeuf',
  'vin',
  'portocale',
  'cafea',
  'cozonac',
  'brad',
  'lumina',
  'muzica',
] as const
export type DishId = (typeof dishes)[number]
/** What changes hands instead of money. Nobody smokes the Kent. */
export const strings = ['kent', 'bilet', 'miere'] as const
export type StringId = (typeof strings)[number]

export type Good = {
  name: string
  en: string
  /** The same thing in the middle of an English sentence. */
  a: string
  /** Countable pieces that can break on the way. One means it always survives. */
  pieces: number
  piece: string
  fragile: boolean
  /** Conspicuous: the bus, the stairs and the militia notice it. */
  open: boolean
}
const whole = { pieces: 1, piece: '', fragile: false }
export const goods: Record<DishId, Good> = {
  paine: { name: 'Pâine', en: 'Bread', a: 'a loaf of bread', ...whole, open: false },
  oua: { name: 'Ouă', en: 'Eggs', a: 'ten eggs', pieces: 10, piece: 'eggs', fragile: true, open: true },
  sarmale: { name: 'Sarmale', en: 'Cabbage rolls', a: 'a pot of sarmale', ...whole, open: true },
  boeuf: {
    name: 'Salată de boeuf',
    en: 'Boeuf salad',
    a: 'boeuf salad',
    pieces: 2,
    piece: 'bowls',
    fragile: true,
    open: false,
  },
  vin: {
    name: 'Vin',
    en: 'Wine',
    a: 'two bottles of wine',
    pieces: 2,
    piece: 'bottles',
    fragile: true,
    open: true,
  },
  portocale: { name: 'Portocale', en: 'Oranges', a: 'two oranges', ...whole, open: false },
  cafea: { name: 'Cafea', en: 'Real coffee', a: 'real coffee', ...whole, open: true },
  cozonac: { name: 'Cozonac', en: 'Sweet bread', a: 'a cozonac', ...whole, open: false },
  brad: { name: 'Brad', en: 'Fir tree', a: 'a fir tree', ...whole, open: true },
  lumina: {
    name: 'Luminițe',
    en: 'String of lights',
    a: 'a string of lights',
    pieces: 12,
    piece: 'bulbs',
    fragile: true,
    open: false,
  },
  muzica: { name: 'Muzică', en: 'Music', a: 'music for the evening', ...whole, open: false },
}
export const stringGoods: Record<StringId, { name: string; en: string }> = {
  kent: { name: 'Pachet de Kent', en: 'Packet of Kent, unopened' },
  bilet: { name: 'Bilet la meci', en: 'Match ticket' },
  miere: { name: 'Borcan cu miere', en: 'Jar of honey' },
}
export const enough = 7
export const hands = 3
