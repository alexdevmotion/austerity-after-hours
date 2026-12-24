import { metroStops } from '../metro-stops.ts'
import type { Pocket } from '../life/pocket.ts'

export const leftBehind = { x: 0.42, z: 20 }
export const parcels = [
  {
    name: 'Cutia de prânz',
    short: 'Lunch pail',
    to: 1,
    en: 'A shift worker’s lunch pail. A tram ticket is tucked beneath the handle.',
    line: 'Iar am plecat fără sufertaș. Noroc că ai venit înainte de pauza de masă!',
  },
  {
    name: 'Radioul de buzunar',
    short: 'Pocket radio',
    to: 2,
    en: 'A biro on the back reads “For Dad. Take me to the match.”',
    line: 'Merge! Ține-l cu antena spre geam. Ai să auzi cum se umple stadionul.',
  },
  {
    name: 'Sacoșa de rafie',
    short: 'Shopping bag',
    to: 3,
    en: 'A string bag with two empty bottles. Someone has been up since four.',
    line: 'Am crezut că am pierdut și laptele, și sticlele. Te-aș fi pus să stai cu mine la coadă!',
  },
  {
    name: 'Valiza de carton',
    short: 'Fibreboard case',
    to: 0,
    en: 'A paper tag tied with red wool. Someone is waiting at the other end of the line.',
    line: 'La noi pe peron, toate geamantanele sunt la fel. Pe ăsta l-am legat cu lână de-acasă.',
  },
] as const
export const parcelAt = (i: number) => parcels[i]
export function carried(p: Pocket) {
  return parcelAt(p.book.parcel - 1)
}
export const objectStation = (p: Pocket) => metroStops[carried(p)?.to]?.name
export const missing = (p: Pocket, i: number) => !p.book.parcel && !(p.book.returned & (1 << i))
