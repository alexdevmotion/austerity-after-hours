import { cast } from './cast.ts'
import { distance, pos, type Point } from './world.ts'

/** These are the ticket machine and the open side of the produce counter,
 * not the centres of the two solid kiosks. */
export const windows = [pos(-283.3, 246.24), pos(-220.14, -56.61)]
export type Progress = 0 | 1 | 2 | 3
export function atWindow(player: Point) {
  return windows.findIndex((p) => distance(p, player) < 2.06)
}

export const fileSteps = [
  'Take a number at Ghișeul Unic, south of AFI Park 1.',
  'Pick up a dosar cu șină at APROZAR in Piața Victoriei.',
  'Bring the file back to Ghișeul Unic at AFI.',
  'Approved! Hold T to repair cars twice as fast.',
]
export const windowPrompt = [
  ['Take a number', 'Read your ticket', 'Submit the file', 'Request a duplicate'],
  ['Check the price of bananas', 'Get a dosar cu șină', 'Check the receipt', 'Ask about the bananas'],
]
const ticket = {
  office: 'GHIȘEUL UNIC  •  S6',
  id: 'A 090',
  name: 'BON DE ORDINE',
  copy: 'Pentru a dovedi că existați, vă rugăm să vă prezentați personal.',
  stamp: 'LIPSĂ DOSAR',
}
const invoice = {
  office: 'APROZAR  •  VICTORIEI',
  id: '0,00 lei',
  name: 'DOSAR CU ȘINĂ  ×  1',
  copy: 'Se dă câte unul de persoană. Șina se aduce de acasă.',
  stamp: 'CONFORM',
}
const certificate = {
  office: 'GHIȘEUL UNIC  •  S6',
  id: 'EXISTĂ',
  name: cast.ilie.toUpperCase(),
  copy: 'Se adeverește că titularul a fost văzut personal. De două ori.',
  stamp: 'APROBAT',
}
const bananas = {
  office: 'APROZAR  •  VICTORIEI',
  id: 'BANANE',
  name: 'STOC SCRIPTIC  •  1 KG',
  copy: 'Bananele sunt pe drum. Persoanele care le așteaptă din 1986 au prioritate.',
  stamp: 'EPUIZAT',
}
const duplicate = {
  office: 'GHIȘEUL UNIC  •  S6',
  id: 'COPIE',
  name: 'CERERE DE DUPLICAT',
  copy: 'În caz de pierdere, prezentați în original documentul pierdut.',
  stamp: 'RESPINS',
}
export type Receipt = typeof ticket

/** Handed over in the street, away from any office window. */
export const overleaf: Receipt = {
  office: 'REGISTRU DE CONSUM  •  VERSO',
  id: '2436',
  name: 'BAZIN DE PROTOCOL',
  copy: 'Consumă: Primăverii. Plătește: Scara B, ap. 16. Motivare: are apometru.',
  stamp: 'INDESCIFRABIL',
}
export const redone: Receipt = {
  office: 'BLOCUL 32  •  SCARA B',
  id: '38 °C',
  name: 'AVIZ REFĂCUT',
  copy: 'S-a dat apă la toată lumea. Semnătura a fost refăcută.',
  stamp: 'CITEȚ',
}
const offences = [
  'Fapta: apă caldă. Martori: tot blocul. N-a văzut nimeni nimic.',
  'Fapta: aceeași. Formularul s-a scumpit.',
  'Fapta se cunoaște. Veniți cu pixul dumneavoastră.',
]
export const fineSlip = (count: number): Receipt => ({
  office: 'MILIȚIA CAPITALEI  •  S6',
  id: 'NR. ' + count,
  name: 'PROCES-VERBAL',
  copy: offences[Math.min(count, offences.length) - 1],
  stamp: 'ACHITAT DE VECINI',
})
/** Only first-time visits in order advance the file. Reprints are free. */
export function presentFile(index: number, progress: Progress): { paper: Receipt; next: Progress } {
  const office = index === 0
  if (progress === 0 && office) return { paper: ticket, next: 1 }
  if (progress === 1 && !office) return { paper: invoice, next: 2 }
  if (progress === 2 && office) return { paper: certificate, next: 3 }
  const paper = office ? (progress === 3 ? duplicate : ticket) : progress === 2 ? invoice : bananas
  return { paper, next: progress }
}
