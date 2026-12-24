import type { Choice, Form } from '../life/counters.ts'
import { dishes, enough, goods, stringGoods, strings, type DishId } from './goods.ts'
import { ditch, caiet, filtru, first, second } from './lines.ts'
import { list, type Next } from './advice.ts'
import type { Pile, pilePages } from './index.ts'

export type PilePage = (typeof pilePages)[number]
const quote = (line: readonly [string, string]) => '„' + line[0] + '”'

export function pilePage(pile: Pile, page: PilePage): Form {
  const life = pile.life,
    g = life.g
  const book = pile.book
  const close = (title: string, detail: string): Choice => ({ title, detail, select: () => life.close() })
  const go = (n: Next): Choice => ({
    title: n.title,
    detail: n.detail,
    badge: 'GPS',
    pile: 'next',
    select: () => pile.follow(n),
  })
  const bag: Choice = { title: 'Sacoșa mea', detail: 'Back to your bag', select: () => life.show('bag') }
  const stamp = pile.table.length + ' / ' + dishes.length
  switch (page) {
    case 'pcr': {
      const next = pile.next(3)
      const owned = strings.filter((id) => book.strings[id]).map((id) => stringGoods[id].en.toLowerCase())
      const carrying = pile.loads.length
        ? 'With you: ' + list(pile.loads.map((l) => l.id)) + '. '
        : owned.length
          ? 'In your pocket: ' + owned.join(', ') + '. '
          : ''
      return {
        issuer: 'Carnet · Pile, cunoștințe, relații',
        title: 'P.C.R.',
        speaker: 'Mama',
        text:
          quote(pile.table.length || pile.loads.length ? second : first) +
          ' ' +
          carrying +
          (pile.ready
            ? 'There is enough for a Revelion. Everything else is a bonus.'
            : 'Seven dishes make a New Year’s table.'),
        choices: [
          ...next.map(go),
          ...(pile.threads.length > next.length
            ? [
                {
                  title: 'Toate cunoștințele',
                  detail: 'Everyone who can help, dish by dish',
                  badge: String(pile.threads.length),
                  select: () => life.show('fire'),
                },
              ]
            : []),
          bag,
          close('Închide carnetul', 'Back to the street. The table can wait.'),
        ],
      }
    }
    case 'fire': {
      const order = [...pile.threads].sort((a, b) => key(a) - key(b))
      return {
        issuer: 'Carnet · Pile, cunoștințe, relații',
        title: 'Cunoștințe',
        stamp,
        text: 'There are at least two people for every dish. Pick whoever you would rather visit.',
        choices: [
          ...order.map((l) => ({ ...go(pile.thread(l)), badge: pile.due(l) ? 'Collect' : l.area })),
          { title: 'P.C.R.', detail: 'Back to the notebook', select: () => life.show('pcr') },
        ],
      }
    }
    case 'masa': {
      const gone = pile.missing.length
      const hand = pile.inHand
      const rumour = book.rumour
      return {
        issuer: 'Blocul 32 · Ap. 16   /   ' + life.clockText,
        title: 'Masa de Revelion',
        text:
          (pile.table.length
            ? 'On the table: ' + list(pile.table.map((s) => s.id)) + '. '
            : 'A clean cloth, eleven plates and nothing on them yet. ') +
          (pile.ready
            ? gone
              ? 'It is enough for everybody. You can still look for the rest.'
              : 'All eleven. The block has not smelled like this since 1974.'
            : enough - pile.table.length + ' more and you can invite everyone.') +
          (rumour === 'none' ? '' : ' Radio Șanț: ' + ditch[rumour].en + '.'),
        choices: [
          ...hand.map((id) => ({
            title: goods[id].name,
            detail: 'Put ' + brought(pile, id) + ' on the table',
            badge: 'P.C.R.',
            pile: 'take' as const,
            select: () => void pile.serve(id),
          })),
          ...(pile.ready
            ? [
                {
                  title: pile.evenings ? 'Încă o dată Revelionul' : 'Cheamă-i pe toți',
                  detail: pile.evenings
                    ? 'Live the evening again · ' + pile.guests.length + ' guests'
                    : 'Begin New Year’s Eve · ' + pile.guests.length + ' guests',
                  badge: '31 dec.',
                  select: () => void pile.host(),
                },
              ]
            : []),
          ...pile
            .next(2)
            .filter((n) => n.at !== 'masa')
            .map(go),
          {
            title: 'Culcă-te',
            detail:
              rumour === 'none'
                ? 'Sleep until 06:30 · full health, a clean page in the notebook'
                : 'Sleep until 06:30 and see whether Radio Șanț was right',
            badge: '06:30',
            select: () => pile.sleep(),
          },
          close('Mai târziu', 'Leave the table for now'),
        ],
      }
    }
    case 'caiet': {
      const bite = (['cake', 'bread', 'tinned', 'orange'] as const).find((id) => g.pocket.book.bag[id])
      const settle = (line: readonly [string, string], change = {}, basket = {}) => {
        if (!pile.settle(change, basket)) return life.error('Try again in a moment.')
        life.close()
        g.line('Nea Titi|' + line[0])
        g.save(g.state)
      }
      return {
        issuer: 'Scara B · Caietul de evidență',
        title: 'Nea Titi, administrator',
        speaker: 'Nea Titi',
        text:
          quote(caiet.open) +
          ' ' +
          book.notes.map((n) => clock(n.minute) + ' · ' + goods[n.id].en.toLowerCase()).join(', ') +
          '. He is lonelier than he is dangerous.',
        choices: [
          ...(pile.table.length >= 3
            ? [
                {
                  title: 'Poftiți la masă',
                  detail: 'Invite him for New Year. He will not need the notebook.',
                  badge: '31 dec.',
                  select: () => settle(caiet.guest, { friend: true }),
                },
              ]
            : []),
          ...(bite
            ? [
                {
                  title: 'Împarte cu el',
                  detail: 'Share something from your bag. He sees nothing until morning.',
                  badge: '1 ×',
                  select: () => settle(caiet.share, { blind: true }, { [bite]: -1 }),
                },
              ]
            : []),
          ...(book.strings.kent
            ? [
                {
                  title: 'Pachetul de Kent',
                  detail: 'The usual currency. He sees nothing until morning.',
                  badge: 'Kent',
                  select: () =>
                    settle(caiet.kent, { blind: true, strings: { ...book.strings, kent: book.strings.kent - 1 } }),
                },
              ]
            : []),
          {
            title: 'Pune radioul mai tare',
            detail: 'Turn up the music from No. 16 and walk past',
            select: () => {
              g.cue('tune')
              settle(caiet.music)
            },
          },
          {
            title: 'Citiți-mi și mie',
            detail: 'Let him read the page aloud',
            select: () => settle(caiet.read),
          },
        ],
      }
    }
    case 'filtru': {
      const answer = (line: readonly [string, string], note: boolean, kent = false) => {
        if (!pile.checked(note)) return life.error('Try again in a moment.')
        if (kent)
          g.pocket.post(
            '',
            0,
            {},
            { pile: { ...pile.book, strings: { ...book.strings, kent: book.strings.kent - 1 } } }
          )
        life.close()
        g.line('Plutonierul|' + line[0])
      }
      return {
        issuer: 'Miliția · Filtru rutier',
        title: 'Un control de rutină',
        speaker: 'Plutonierul',
        text:
          quote(filtru.open) + ' Somebody on your staircase writes very neatly. Nothing will be taken from you.',
        choices: [
          {
            title: 'E pentru Revelion',
            detail: 'Tell him the truth',
            select: () => answer(filtru.truth, false),
          },
          {
            title: 'Deschide portbagajul',
            detail: 'Show ' + list(pile.loads.map((l) => l.id)) + '. He has to write it down.',
            select: () => answer(filtru.show, true),
          },
          ...(book.strings.kent
            ? [
                {
                  title: 'Pachetul de Kent',
                  detail: 'Leave it next to the warning triangle',
                  badge: 'Kent',
                  select: () => answer(filtru.kent, false, true),
                },
              ]
            : []),
        ],
      }
    }
  }
}
/** The honest count after the drive home. */
const brought = (pile: Pile, id: DishId) => {
  const left = pile.loads.find((l) => l.id === id)?.left ?? goods[id].pieces
  const { a, pieces, piece } = goods[id]
  return left === pieces ? a : left + ' ' + (left === 1 ? piece.replace(/s$/, '') : piece)
}
const key = (l: { gives: object }) => {
  const dish = 'dish' in l.gives ? dishes.indexOf(l.gives.dish as (typeof dishes)[number]) : dishes.length
  return dish
}
const clock = (minute: number) =>
  String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0')
