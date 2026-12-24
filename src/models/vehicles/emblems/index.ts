import type * as T from 'three'
import { Relief, enamel, jet, plastic, silver } from './relief.ts'
import { daciaShield, loganShield, pinned, plaque, uapShield, type Plaque } from './dacia.ts'
import { aro, cast, lastun, lion, man, oltcit } from './romania.ts'
import * as east from './east.ts'
import * as west from './west.ts'
import { wornBy } from './roster.ts'

type Draw = (r: Relief) => void
const sign =
  (text: string, w: number, h: number, look?: Plaque): Draw =>
  (r) =>
    plaque(r, text, w, h, look)
const letters =
  (text: string, w: number, h: number, look?: Parameters<typeof pinned>[4]): Draw =>
  (r) =>
    pinned(r, text, w, h, look)
const hand =
  (d: string, w: number, weight: number): Draw =>
  (r) =>
    east.script(r, d, w, weight)
const slate = plastic(0x1d1f21),
  red = enamel(0xb5151a)
const dull = { ink: silver, rim: false } as const

/** Every emblem and lettering in the fleet, in millimetres. */
export const emblems = {
  'uap 1300': (r) => uapShield(r, true),
  'uap 1310': (r) => uapShield(r, false),
  'dacia 1990': (r) => daciaShield(r, false),
  'dacia 2004': (r) => loganShield(r),
  aro: (r) => aro(r),
  oltcit: (r) => oltcit(r),
  lastun: (r) => lastun(r, 46),
  man: (r) => man(r),
  lion: (r) => lion(r, 138),
  roman: (r) => cast(r, 'ROMAN', 92, 760),
  dac: (r) => cast(r, 'DAC', 110, 480),
  tv: (r) => cast(r, 'TV', 70, 150),
  lada: (r) => east.lada(r),
  'lada black': (r) => east.lada(r, 58, true),
  gaz: (r) => east.gaz(r),
  stag: (r) => east.stagMascot(r),
  moskvich: (r) => east.moskvich(r),
  uaz: (r) => east.uaz(r),
  sachsenring: (r) => east.sachsenring(r),
  wartburg: (r) => east.wartburg(r),
  skoda: (r) => east.skoda(r),
  'polski fiat': (r) => east.polskiFiat(r),
  renault: (r) => west.renault(r),
  'renault early': (r) => west.renaultEarly(r),
  citroen: (r) => west.citroen(r),
  star: (r) => west.star(r),
  'star 190': (r) => west.star(r, 190, 9),
  'star mascot': (r) => west.starMascot(r),
  bmw: (r) => west.bmw(r),
  porsche: (r) => west.porsche(r),
  alfa: (r) => west.alfa(r),
  opel: (r) => west.opel(r),
  ford: (r) => west.ford(r),
  daewoo: (r) => west.daewoo(r),
  fiat: (r) => west.fiatTiles(r),

  'DACIA 1300': sign('DACIA 1300', 168, 25),
  BREAK: sign('BREAK', 92, 25),
  'DACIA 1310': sign('DACIA 1310', 190, 34, { ...dull, cap: 0.62, weight: 0.23 }),
  TX: sign('TX', 72, 34, { ...dull, cap: 0.62, weight: 0.25 }),
  'DACIA 1410': sign('DACIA 1410', 190, 34, { ...dull, cap: 0.62, weight: 0.23 }),
  SPORT: sign('SPORT', 112, 34, { ink: red, rim: false, cap: 0.62, weight: 0.24, lean: 0.2 }),
  'DACIA 1325': sign('DACIA 1325', 190, 34, { ...dull, cap: 0.62, weight: 0.23 }),
  LIBERTA: letters('LIBERTA', 150, 22, { ink: slate, lean: 0.2 }),
  'DACIA 1100': letters('DACIA 1100', 205, 20),
  'DACIA D6': letters('DACIA D6', 190, 26),
  'DACIA 500': sign('DACIA 500', 160, 26),
  LĂSTUN: letters('LĂSTUN', 128, 20, { ink: slate }),
  NOVA: letters('NOVA', 128, 24, { ink: silver }),
  GTi: letters('GTi', 62, 24, { ink: red, lean: 0.2, weight: 0.23 }),
  DACIA: letters('DACIA', 150, 24, { ink: silver, weight: 0.24 }),
  'DACIA tailgate': letters('DACIA', 520, 78, { ink: slate, weight: 0.2 }),
  'no 1304': sign('1304', 100, 34, { ...dull, cap: 0.62 }),
  LOGAN: letters('LOGAN', 150, 24, { ink: silver, weight: 0.22 }),
  OLTCIT: letters('OLTCIT', 190, 27, { ink: slate, weight: 0.26 }),
  'Club 11 R': letters('Club 11 R', 186, 27, { ink: slate, weight: 0.2 }),
  'ARO 244': letters('ARO 244', 190, 28),
  'ARO 240': letters('ARO 240', 190, 28),
  'ARO 10': letters('ARO 10.4', 170, 26, { ink: silver }),
  'no 244': letters('244', 82, 28),
  'no 240': letters('240', 82, 28),
  '4×4': letters('4×4', 88, 30, { ink: slate, weight: 0.22 }),
  DIESEL: letters('DIESEL', 330, 52, { ink: silver }),
  '19.280': letters('19.280', 215, 42, { ink: silver, weight: 0.22 }),

  'LADA 1200': sign('LADA 1200', 190, 24, { lean: 0.22 }),
  'LADA 2107': sign('LADA 2107', 190, 24, { lean: 0.22 }),
  LADA: sign('LADA', 104, 24, { lean: 0.22 }),
  NIVA: sign('NIVA', 104, 24, { lean: 0.22 }),
  VFTS: letters('VFTS', 112, 30, { ink: slate, lean: 0.2, weight: 0.24 }),
  volga: hand(east.scripts.volga, 205, 6.5),
  'ГАЗ-24': letters('ГАЗ-24', 118, 22),
  'moskvich script': hand(east.scripts.moskvich, 205, 5.6),
  'no 412': letters('412', 72, 26),
  УАЗ: letters('УАЗ', 230, 52, { ink: silver }),
  'УАЗ-469': letters('УАЗ-469', 240, 40, { ink: silver }),
  'trabant script': hand(east.scripts.trabant, 178, 5.6),
  '601 S': letters('601 S', 92, 24),
  Tramp: letters('Tramp', 118, 30, { ink: slate, lean: 0.2, weight: 0.17 }),
  'wartburg script': hand(east.scripts.wartburg, 215, 5.6),
  '353 W': letters('353 W', 98, 24),
  TOURIST: letters('TOURIST', 150, 20),
  ŠKODA: letters('ŠKODA', 150, 22, { weight: 0.22 }),
  '120 L': letters('120 L', 98, 24),
  '126p': letters('126p', 92, 24, { ink: silver }),
  '125p': letters('125p', 98, 24, { ink: silver }),

  'RENAULT 5': letters('RENAULT 5', 250, 26, { ink: silver, weight: 0.24 }),
  RENAULT: letters('RENAULT', 210, 26, { ink: silver, weight: 0.24 }),
  turbo: letters('turbo', 190, 44, { ink: red, lean: 0.24, weight: 0.25 }),
  '4 GTL': letters('4 GTL', 96, 22, { ink: silver, weight: 0.22 }),
  CITROËN: letters('CITROËN', 150, 18, { ink: silver, weight: 0.2 }),
  '2CV 6': letters('2CV 6', 94, 24, { ink: silver }),
  '500 E': letters('500 E', 132, 28, { weight: 0.17 }),
  '280 SL': letters('280 SL', 150, 28, { weight: 0.17 }),
  m3: (r) => west.m3(r),
  PORSCHE: letters('PORSCHE', 430, 34, { ink: slate, weight: 0.24 }),
  'turbo 930': letters('turbo 3.3', 190, 34, { lean: 0.24, weight: 0.17 }),
  'ALFA ROMEO': letters('ALFA ROMEO', 230, 22, { weight: 0.18 }),
  Spider: letters('Spider 2.0', 170, 26, { lean: 0.22, weight: 0.15 }),
  OPEL: letters('OPEL', 118, 24, { ink: silver, weight: 0.24 }),
  KADETT: letters('KADETT', 150, 24, { ink: silver, weight: 0.24 }),
  Capri: letters('Capri', 130, 30, { lean: 0.22, weight: 0.17 }),
  DAEWOO: letters('DAEWOO', 160, 22, { weight: 0.22 }),
  Cielo: letters('Cielo', 118, 27, { lean: 0.22, weight: 0.16 }),
  Tico: letters('Tico', 98, 27, { lean: 0.22, weight: 0.17 }),
} satisfies Record<string, Draw>
export type EmblemName = keyof typeof emblems

const shelf = new Map<string, T.BufferGeometry>()
/** One emblem in metres, its foot at the origin, facing +Z. Shared, so never change it. */
export function drawEmblem(name: EmblemName, fine: boolean) {
  const key = name + (fine ? '' : ' far')
  let made = shelf.get(key)
  if (!made) {
    const r = new Relief(fine)
    emblems[name](r)
    shelf.set(key, (made = r.build()))
  }
  return made
}
/** The badges of a style and the sockets they belong to. */
export const emblemsFor = (style: number, detail: 'near' | 'traffic') =>
  wornBy(style).map((worn) => ({ ...worn, geometry: drawEmblem(worn.name, detail === 'near') }))
export const gallery = (fine: boolean) =>
  (Object.keys(emblems) as EmblemName[]).map((name) => ({ name, geometry: drawEmblem(name, fine) }))
