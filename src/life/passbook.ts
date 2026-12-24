import { surname } from '../cast.ts'
import type { Choice, Form } from './counters.ts'
import type { Life } from './life.ts'
import type { Station } from './places.ts'

export type BookPage = 'passbook' | 'cec' | 'draw'
export const bookNumber = '184 297'
export const agency = '24'
const results = [
  ['14', '184 297'],
  ['24', '184 279'],
  ['24', '148 297'],
  ['24', '184 297'],
  ['42', '184 297'],
  ['24', '184 927'],
]
const instructions = [
  'At home, check the papers beside the rotary phone in No. 16.',
  'Take Dad’s passbook to Sanda. Keep 200 lei in your own savings account until she hands over the keys.',
  'Vasile has the winning numbers at the newsstand across from the CEC branch.',
  'That’s our number! Bring the newspaper and the book back to Sanda.',
  'Dad is at the gate in Satul Nou. Stop nearby in the red 1300 and press E to take a family picture.',
]

function go(life: Life, id: Station, title: string, detail: string): Choice {
  return { title, detail, badge: 'GPS', select: () => life.trackStation(id) }
}

export function foundBook(life: Life) {
  if (!life.g.pocket.book.passbook && life.panel === 'phone') life.g.pocket.stampPassbook(1)
  life.show('passbook')
}

/** Dad's savings predate this story. Your deposit stays in your own
 * account. The newspaper is a repeatable comparison puzzle with one match. */
export function passbook(life: Life, page: BookPage): Form {
  const g = life.g,
    { passbook: step, savings } = g.pocket.book
  const toBank = go(life, 'bank', 'Agenția 24', 'Sanda · Universitate · B for the bus')
  const toPaper = go(life, 'paper', 'Difuzarea presei', 'Find the CEC results at the kiosk')
  const toFlat = go(life, 'phone', 'Acasă la bloc', 'Alimentara · Scara B · B for the bus')
  const father: Choice = {
    title: 'La tata',
    detail: 'Satul Nou · drive the red Dacia to the gate',
    badge: 'GPS',
    select: () => life.family.route(),
  }
  const back: Choice = {
    title: 'Operațiuni de cont',
    detail: 'Deposits and withdrawals',
    badge: savings + ' lei',
    select: () => life.show('bank'),
  }
  const error = (message: string) => {
    life.message = message
    g.cue('fail')
  }
  const car: Choice = {
    title: step === 4 ? 'Adu mașina' : 'Ridică mașina',
    detail: step === 4 ? 'Bring the Dacia to a nearby road' : 'Take the keys to your red 1300',
    badge: '1-B-2436',
    select: () => {
      if (step === 3 && savings < 200)
        return error('Deposit the missing ' + (200 - savings) + ' lei before collecting the car.')
      if (!g.collectDacia()) return error('Find a quiet spot outdoors, on foot, near a clear road.')
      life.close()
      g.plan.track(null)
      g.waypoint = g.state.car
      g.cue(step === 4 ? 'key' : 'applause')
      if (!life.family.portrait) life.family.invite()
      if (step === 3) g.line('Sanda|S-o stăpâniți sănătoși! Să-i spui lui taică-tău că e roșie, cum și-a dorit.')
    },
  }
  if (page === 'draw' && step === 2) {
    return {
      issuer: 'Scînteia   /   București  ·  Însemnări din Capitală',
      title: 'Lista libretelor cîștigătoare',
      text: 'Vasile a pus deoparte pagina cu rezultatele. Match both the agency number and the six digits on Dad’s book.',
      choices: [
        ...results.map(([branch, serial]) => ({
          title: serial,
          detail: 'Agenția nr. ' + branch,
          select: () => {
            if (branch !== agency) return error('The number matches, but check the issuing branch.')
            if (serial !== bookNumber) return error('Right agency. Check both groups of three digits.')
            if (!g.pocket.stampPassbook(3))
              return error('Keep 200 lei on deposit. Take the paper back to the bank.')
            g.cue('stamp')
            life.show('passbook')
          },
        })),
        { title: 'La chioșc', detail: 'Read the other papers', select: () => life.show('paper') },
      ],
    }
  }
  const register: Choice = {
    title: 'Înscrie libretul',
    detail: 'Register the family entry · keep your deposit',
    badge: 'CEC',
    select: () => {
      if (!g.pocket.stampPassbook(2)) return error('Deposit another ' + (200 - savings) + ' lei first.')
      g.cue('stamp')
      life.show('cec')
    },
  }
  if (page === 'cec')
    return {
      issuer: 'CEC   /   Agenția 24',
      title: step === 3 ? 'Cheile sunt aici' : 'Cîștiguri în autoturisme',
      speaker: 'Sanda',
      text:
        step === 1
          ? '„Îl știu pe tatăl tău. În ziua de leafă era primul la ghișeu.” You need 200 lei on deposit.'
          : step === 3
            ? '„Verificat. Îi scriu eu numărul pe hârtie, să nu uite unde a lăsat-o.” Your savings are still yours.'
            : instructions[step],
      choices: [
        step === 0
          ? toFlat
          : step === 1 && savings < 200
            ? back
            : step === 1
              ? register
              : step === 2
                ? toPaper
                : car,
        step === 1 && savings < 200
          ? go(life, 'inspection', 'Schimb la uzină', 'Earn the missing ' + (200 - savings) + ' lei at 23 August')
          : back,
      ],
    }
  return {
    issuer: `Familia ${surname}   /   Blocul 32`,
    title: step === 3 ? 'Am câștigat!' : step === 4 ? 'Dacia tatei' : 'Libretul tatei',
    text:
      step === 1
        ? '„Ilie, cînd aduce Vasile ziarele, vezi și de noi. Eu nu mai văd cifrele alea mărunte.”  ' +
          instructions[1]
        : instructions[step],
    choices: [
      step === 0 ? toFlat : step === 2 ? toPaper : step === 4 ? (g.state.driving ? father : car) : toBank,
      ...(step === 4 && !g.state.driving ? [father] : []),
      { title: 'Sacoșa mea', detail: 'Back to your bag', select: () => life.show('bag') },
    ],
  }
}

export function savingsCard(step: number) {
  const marks = ['', '5 000 LEI', 'ÎNSCRIS', 'VERIFICAT', 'PREDAT']
  return !step
    ? ''
    : `<div class="savings-card"><strong>CEC</strong><div><small>Libret de economii &nbsp; / &nbsp; Agenția ${agency}</small><b>Nr. ${bookNumber}</b></div><i>${marks[step]}</i></div>`
}
