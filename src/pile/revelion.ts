import type { Pocket } from '../life/pocket.ts'
import { enough } from './goods.ts'
import { absent, guestList } from './guests.ts'
import type { Line } from './leads.ts'
import { teach } from './lines.ts'
import { midnight, revelionBeats, Scene, type Caption } from './scenes.ts'

type Book = Pocket['book']
const words = {
  welcome: [
    'Intrați, intrați! Încălțați, că parchetul oricum vine la anul.',
    'Come in, come in! Shoes on, the parquet only arrives next year.',
  ],
  chair: [
    'Lăsați și scaunul ăla. E pentru cine n-a mai ajuns.',
    'Leave that chair as well. It’s for those who didn’t get here.',
  ],
  fuse: ['N-au luat-o ei! A sărit siguranța. De la noi!', 'They didn’t cut it! The fuse blew. That was us!'],
  candles: [
    'Ani de zile am stat pe întuneric fără să ne vedem. Acum ne vedem.',
    'For years we sat in the dark and couldn’t see each other. Now we can.',
  ],
  wait: ['Cine zice discursul?', 'Who’s giving the speech?'],
  nobody: ['Nimeni. La mulți ani!', 'Nobody. Happy New Year!'],
  balcony: [
    'Uite și steagul, cu gaura în mijloc. Se vede lumina prin el.',
    'Look at the flag, with the hole in the middle. You can see light through it.',
  ],
  photo: ['Strângeți-vă! Și cine clipește, clipește.', 'Squeeze in! And if you blink, you blink.'],
  quiet: [
    'Farfuriile le spălăm mâine. Mâine avem de toate: farfurii.',
    'We’ll do the plates tomorrow. Tomorrow we’ll have plenty of everything: plates.',
  ],
} as const satisfies Record<string, Line>
const together: Line = [
  'Și un pahar pentru cine e de serviciu în seara asta.',
  'And a glass for everyone on shift tonight.',
]
teach([...Object.values(words), together])

export const ready = (b: Book) => b.pile.table.length >= enough

/** The whole evening for the people and dishes in this ledger. */
export function evening(b: Book) {
  const guests = guestList(b)
  const captions: Caption[] = [{ from: 1.2, to: 5.6, by: 'Mama', line: words.welcome, who: 'mama' }]
  const [open, close] = revelionBeats.table
  const talkers = guests.length + 1
  const each = (close - open) / talkers
  guests.forEach((g, i) =>
    captions.push({ from: open + i * each, to: open + (i + 1) * each - 0.12, by: g.name, line: g.line, who: g.id })
  )
  captions.push(
    { from: close - each, to: close - 0.12, by: 'Mama', line: words.chair, who: 'mama' },
    { from: 47.2, to: 51.6, by: 'Ilie', line: words.fuse },
    { from: 53.4, to: 58.4, by: 'Tanti Anica', line: words.candles, who: 'anica' },
    { from: 62.4, to: 64.9, by: 'Tanti Anica', line: words.wait, who: 'anica' },
    { from: midnight, to: 69, by: 'Mama', line: words.nobody, who: 'mama' },
    { from: 73.4, to: 79, by: 'Ilie', line: words.balcony },
    { from: 82.3, to: 86.6, by: 'Mama', line: words.photo, who: 'mama' },
    { from: 89.4, to: 94.6, by: 'Mama', line: words.quiet, who: 'mama' }
  )
  if (absent(b).length) captions.push({ from: 69.1, to: 72, by: 'Ilie', line: together })
  captions.sort((x, y) => x.from - y.from)
  teach(captions.map((c) => c.line))
  return new Scene('revelion', captions, guests)
}
