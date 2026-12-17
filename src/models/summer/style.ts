import type { Boxer } from '../boxing/cut.ts'
import type { Resident } from '../residents.ts'

export type WaterKit = 'swim' | 'row'

export type Style = {
  kit?: WaterKit
  build: Boxer
  cut: 'court' | 'polo' | 'camp' | 'dress' | 'uniform'
  hat: 'cap' | 'ribbon' | 'straw' | 'visor' | 'none'
  number?: number
  top: number
  edge: number
  accent: number
  pants: number
  brim: number
  complexion: number
  crest?: boolean
  shades?: boolean
  print?: boolean
}

const cream = 0xffefd7
const navy = 0x203965
const marine = 0x0d7884
const orange = 0xf27636
const gold = 0xffc246

export const ilie: Style = {
  build: 'Ilie',
  cut: 'polo',
  hat: 'cap',
  top: cream,
  edge: marine,
  accent: orange,
  pants: navy,
  brim: cream,
  complexion: 0xb87654,
  crest: true,
}

export function resort(profile: Resident, seed: number): Style {
  const { key, coat, accent, outfit } = profile
  const build =
    key === 'ana' || key === 'ema' || key === 'vera'
      ? 'Vera'
      : key === 'doru'
        ? 'Doru'
        : key === 'worker'
          ? 'Ilie'
          : 'Anton'
  const complexion =
    key === 'anton'
      ? 0xc58b66
      : key === 'doru'
        ? 0xaf6e49
        : key === 'ana'
          ? 0xd09572
          : key === 'worker'
            ? 0xaf6e49
            : 0xbf7c57
  const hat = key === 'vera' ? 'ribbon' : key === 'ana' ? 'visor' : key === 'doru' ? 'none' : 'cap'
  if (outfit === 'btt')
    return {
      build,
      cut: 'uniform',
      hat: 'none',
      top: coat,
      edge: navy,
      accent,
      pants: navy,
      brim: cream,
      complexion,
    }
  if (outfit === 'sportiv') {
    const rival = seed % 4 === 1 || seed % 4 === 2
    return {
      build,
      cut: 'court',
      hat,
      number: seed % 4 < 2 ? 1 : 2,
      top: coat,
      edge: cream,
      accent: rival ? gold : orange,
      brim: rival ? 0xce3830 : marine,
      pants: rival ? 0x88292f : navy,
      complexion,
    }
  }
  const i = seed % 8
  const dress = i === 0 || i === 6
  const polo = i === 1 || i === 4 || i === 5
  const wide = i === 0 || i === 5
  return {
    build,
    cut: dress ? 'dress' : polo ? 'polo' : 'camp',
    hat: wide ? 'straw' : i === 1 || i === 7 ? 'cap' : i === 4 ? 'visor' : i === 3 ? 'none' : 'ribbon',
    top: coat,
    edge: cream,
    accent,
    pants: i === 1 || i === 3 || i === 4 ? 0xf0dbaf : i === 7 ? 0x4478a2 : navy,
    brim: wide ? 0xf0c277 : i === 1 ? navy : accent,
    complexion,
    shades: i === 3 || i === 5,
    print: i === 2 || i === 7,
  }
}
