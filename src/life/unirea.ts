import type { Wardrobe } from '../models/people.ts'

/** Bit order is stable across saves. The courier jacket, winter coat, beach and trail outfits are always owned. */
export const rack = ['courier', 'cojoc', 'salopeta', 'trening', 'tribuna', 'palton', 'vacanta', 'munte'] as const
export const atHome =
  1 | (1 << rack.indexOf('palton')) | (1 << rack.indexOf('vacanta')) | (1 << rack.indexOf('munte'))
export const department: Record<Wardrobe, { name: string; detail: string; price: number }> = {
  munte: { name: 'De munte', detail: 'Windbreaker, hiking boots & canvas rucksack', price: 0 },
  vacanta: { name: 'Vacanță', detail: 'Beach outfit · sport shoes & shorts', price: 0 },
  palton: { name: 'Palton de iarnă', detail: 'Wool overcoat, flat cap & knitted scarf', price: 0 },
  courier: { name: 'Curier', detail: 'Ilie’s original jacket & scarf', price: 0 },
  cojoc: { name: 'Cojoc', detail: 'Sheepskin with a warm collar', price: 148 },
  salopeta: { name: 'Salopetă', detail: 'Work jacket · blue cotton drill', price: 52 },
  trening: { name: 'Trening', detail: 'Zip tracksuit · petrol blue', price: 86 },
  tribuna: { name: 'La tribună', detail: 'Stadium jacket & supporter scarf', price: 116 },
}
export const radioPrice = 96
export const enamelPrice = 45
export const unireaHints =
  'Go through the central doors. Try on clothes to your right or shop for radios and homewares to the left.'
