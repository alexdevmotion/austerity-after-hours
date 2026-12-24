import type { Pocket } from '../life/pocket.ts'
import { leadById, type Line } from './leads.ts'

export const guestIds = [
  'mama',
  'anica',
  'mioara',
  'titi',
  'hagi',
  'nadia',
  'contele',
  'veta',
  'toma',
  'catalin',
  'cornel',
  'sandu',
  'tata',
] as const
export type GuestId = (typeof guestIds)[number]
export type Guest = {
  id: GuestId
  name: string
  /** One line at the table that remembers what Ilie did. */
  line: Line
  /** Why they are here, in English. */
  deed: string
}
export const seats = 9

type Book = Pocket['book']
type Chair = {
  name: string
  /** Leads whose goods this guest carried in person. */
  from: readonly string[]
  known: (b: Book) => boolean
  deed: string
  line: (b: Book) => Line
}
const chairs: Record<GuestId, Chair> = {
  mama: {
    name: 'Mama',
    from: [],
    known: () => true,
    deed: 'keeps the door open',
    line: (b) =>
      b.pile.table.length === 11
        ? [
            'Unsprezece feluri. Am numărat de două ori, a doua oară de plăcere.',
            'Eleven dishes. I counted twice, the second time for pleasure.',
          ]
        : [
            'Am pus și scaunele de la bucătărie. Nu m-am gândit că avem atâția oameni.',
            'I’ve put out the kitchen chairs too. I never knew we had so many people.',
          ],
  },
  anica: {
    name: 'Tanti Anica',
    from: ['anica'],
    known: () => true,
    deed: 'lives across the hall',
    line: (b) =>
      b.dinners
        ? [
            'Mi-ai adus de mâncare când n-aveam căldură. Azi am căldură de la oameni.',
            'You brought me supper when I had no heat. Tonight the people are the heat.',
          ]
        : [
            'Am bătut în țeavă și mi-ați răspuns cu tot cu masă.',
            'I knocked on the pipe and you answered with a whole dinner.',
          ],
  },
  mioara: {
    name: 'Tanti Mioara',
    from: ['mioara'],
    known: (b) => b.baskets > 0,
    deed: 'you did her shopping',
    line: () => [
      'Eu îi țineam locul la coadă, el îmi ducea sacoșa. Așa se face o familie.',
      'I kept his place in the queue, he carried my bag. That’s how you make a family.',
    ],
  },
  titi: {
    name: 'Nea Titi',
    from: [],
    known: (b) => b.pile.friend,
    deed: 'has closed the notebook',
    line: () => [
      'Notez: ora douăzeci și trei. Nimic de semnalat. Se râde.',
      'Entry: twenty-three hundred hours. Nothing to report. There is laughter.',
    ],
  },
  hagi: {
    name: 'Gheorghe Hagi',
    from: ['costel', 'hagi'],
    known: (b) => b.hagi > 0,
    deed: 'you took a round off him',
    line: (b) =>
      b.hagi & 1
        ? ['La masă nu dau revanșa. La primăvară, da.', 'No rematch at the table. In spring, yes.']
        : [
            'Ai tras bine. Zidul mai vorbește și azi de tine.',
            'You struck it well. The wall still talks about you.',
          ],
  },
  nadia: {
    name: 'Nadia Comăneci',
    from: ['nadia'],
    known: (b) => b.beam >= 7000,
    deed: 'you stayed on the beam',
    line: (b) => [
      b.beam >= 9500
        ? 'Masa asta e de zece. Să nu întrebați ce arată tabela.'
        : 'Pe bârnă te-ai clătinat, dar nu te-ai dat jos. Asta contează.',
      b.beam >= 9500
        ? 'This table is a ten. Don’t ask what the scoreboard says.'
        : 'You wobbled on the beam, but you didn’t get off. That’s what counts.',
    ],
  },
  contele: {
    name: 'Contele',
    from: ['contele'],
    known: (b) => (b.castle & 3) === 3,
    deed: 'you did his night shift',
    line: () => [
      'O masă plină la miezul nopții. În trei sute de ani, prima la care sunt invitat.',
      'A full table at midnight. In three hundred years, the first I’ve been invited to.',
    ],
  },
  veta: {
    name: 'Tanti Veta',
    from: ['veta', 'oala', 'ana'],
    known: (b) => b.portions === 7 || b.pile.spared,
    deed: 'you sat at her table',
    line: (b) =>
      b.pile.spared && !b.ignat
        ? [
            'Porcul e bine, sănătate. A rămas să păzească gospodăria.',
            'The pig is well, thank you. He stayed to mind the farm.',
          ]
        : [
            'La mine ai dus farfuriile. Acum stai jos, că le duc eu.',
            'At mine you carried the plates. Now sit down, I’ll do it.',
          ],
  },
  toma: {
    name: 'Toma',
    from: ['toma'],
    known: (b) => b.salvage === 3,
    deed: 'you found the hikers',
    line: () => [
      'Cei doi de la lac vă salută. Sunt la cald. Și noi la fel.',
      'The two from the lake send greetings. They’re warm. So are we.',
    ],
  },
  catalin: {
    name: 'Cătălin',
    from: ['catalin'],
    known: (b) => b.hotelKey === 2,
    deed: 'you found his key',
    line: () => [
      'Am venit cu cheia legată de gât. Nu mai risc.',
      'I’ve come with the key round my neck. I’m taking no chances.',
    ],
  },
  cornel: {
    name: 'Cornel',
    from: ['cornel'],
    known: (b) => b.bestConcert >= 45,
    deed: 'you played with the tram band',
    line: () => [
      'Ultimul tramvai a plecat gol. Toată lumea era deja la voi.',
      'The last tram left empty. Everybody was here already.',
    ],
  },
  sandu: {
    name: 'Maistrul Sandu',
    from: ['sandu', 'paula'],
    known: () => false,
    deed: 'signed the scrap note',
    line: () => [
      'Planul la mâncare: depășit. În sfârșit scriu și eu o cifră adevărată.',
      'Food plan: exceeded. At last I get to write a true figure.',
    ],
  },
  tata: {
    name: 'Tata',
    from: [],
    known: (b) => b.passbook === 4,
    deed: 'you brought his Dacia home',
    line: () => [
      'Dacia am așteptat-o doisprezece ani. Pe tine, până la opt.',
      'I waited twelve years for the Dacia. For you, only until eight.',
    ],
  },
}

/** Household first, then whoever put something on the table, then the other
 * people Ilie has helped. Beyond nine there are no chairs left. */
export function guestList(b: Book): Guest[] {
  const from = b.pile.table.map((s) => s.from)
  const brought = guestIds.filter((id) => chairs[id].from.some((lead) => from.includes(lead)))
  const known = guestIds.filter((id) => chairs[id].known(b))
  const order = new Set<GuestId>([
    'mama',
    'anica',
    ...(b.pile.friend ? (['titi'] as const) : []),
    ...brought,
    ...known,
  ])
  return [...order].slice(0, seats).map((id) => ({
    id,
    name: chairs[id].name,
    deed: chairs[id].deed,
    line: chairs[id].line(b),
  }))
}
/** People who sent something and are on shift tonight. */
export function absent(b: Book) {
  const here = new Set(guestList(b).map((g) => g.name))
  const names = b.pile.table.map((s) => leadById(s.from)?.who ?? '')
  return [...new Set(names)].filter((who) => who && !here.has(who) && who !== 'Disco Ring' && who !== 'Hagi')
}
/** Every line a guest can say, for the subtitles. */
export function* guestLines(books: Iterable<Book>) {
  for (const b of books) for (const id of guestIds) yield chairs[id].line(b)
}
