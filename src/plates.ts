import { vanStyle } from './fleet.ts'

// Keep the numbers on the painted plates and the ones read at PECO together.
// The order follows the saved vehicle style, independent of the garage lineup.
export const standardPlates = [
  'B 130 APA',
  'B 82 WEB',
  'B 42 DFC',
  'IL 51 ARP',
  'B 15 DNV',
  'IF 88 ARO',
  'B 01 INA',
  'B 107 PAC',
  'B 64 NBR',
]
export const truckPlates = ['B 82 CTB', 'B 71 PAN'] as const
export const periodPlates = ['TM 50 AER', 'B 60 DDR', 'B 06 DOS', '1-B-1']
export const forestryPlate = 'IF 44 LEM'
export const sportPlates = ['AG 89 UAP', 'B 05 CAE', 'B 05 RPR', 'B 500 PCR', 'B 30 SRL', 'B 930 CAP']
export const classicPlates = ['1-AG-1968', '31-B-0642', '1-AG-104', '2-B-126', '1-BV-353', '2-IF-412', '2-B-0120']
// Lada 1200 to Trabant Tramp. They keep one number in every year. Series 12
// went to foreigners living here. Visitors drive to the sea on plates from home:
// Odessa, Kraków, Bohemia, Hamburg, Hungary, Salzburg and East Berlin.
export const eastWestPlates = [
  '3-B-1742',
  'я 2107 ОД',
  '1-HR-3402',
  'KRB 1255',
  '1-B-2160',
  '1-B-0023',
  'AHC 04-38',
  'HH-KE 602',
  '12-B-1966',
  '12-B-0281',
  'ZD-49-79',
  'S 80.743',
  '2-SB-4690',
  '21-BV-1928',
  '1-AG-2400',
  '1-AG-1410',
  'IBM 6-01',
]
export const holidayPlate = '1-B-8588'
export const rallyPlate = '1-AG-2323'
export const prizePlate = '1-B-2436'
export const cruiserPlate = '4-B-4712'
export const vanPlate = 'MAI 0719'
// These customers can queue alongside a player driving the very same model.
export const waitingPlates = ['2-B-3748', '1-B-5261', '1-B-6295']

const plates = [
  ...standardPlates,
  ...truckPlates,
  ...periodPlates,
  forestryPlate,
  ...sportPlates,
  ...classicPlates,
  holidayPlate,
  rallyPlate,
  vanPlate,
  ...eastWestPlates,
]
const editions = { prize: prizePlate, cruiser: cruiserPlate, van: vanPlate }

// A change of year never changes the car's Sunday. Keep the final digit
// of the printed serial, including the lorries and the Ministry fleet.
const outingPlates: Readonly<Partial<Record<number, string>>> = {
  0: '1-B-8130',
  1: '2-B-6382',
  2: '2-DJ-6242',
  6: '31-B-7301',
  8: '3-B-4864',
  9: '21-B-1482',
  10: '21-B-8571',
  11: '1-TM-4950',
  12: '3-B-3760',
  15: '9-B-15444',
  16: '1-AG-3789',
  [vanStyle]: '31-B-0719',
}

/** The family Dacia, the patrol car and the civilian 1300 share style 8. */
export function registration(
  style: number,
  special?: 'prize' | 'cruiser' | 'van' | false,
  outing = false
): string {
  if (outing && (!special || special === 'van')) {
    const number = outingPlates[special === 'van' ? vanStyle : style]
    if (number) return number
  }
  if (special) return editions[special]
  return plates[style] ?? ''
}
