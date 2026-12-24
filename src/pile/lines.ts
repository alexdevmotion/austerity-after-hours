import type { DishId } from './goods.ts'
import { leads, type Line } from './leads.ts'
import type { Rumour } from './state.ts'

type Said = { by: string; line: Line }
const say = (by: string, ro: string, en: string): Said => ({ by, line: [ro, en] })

/** What is said when a dish reaches the table. */
export const welcome: Record<DishId, Said> = {
  paine: say('Mama', 'Taie-o subțire, să fim mai mulți.', 'Slice it thin, then there’ll be more of us.'),
  oua: say(
    'Mama',
    'Zece din zece! Nici la școală n-ai luat atât.',
    'Ten out of ten! You never got that at school.'
  ),
  sarmale: say(
    'Mama',
    'Nu ridica capacul, că se adună scara.',
    'Don’t lift the lid, or the whole stairwell will be here.'
  ),
  boeuf: say(
    'Mama',
    'Îi scriem numele cu gogoșari. Boeuful tot nu vine.',
    'We’ll write its name in peppers. The beef still isn’t coming.'
  ),
  vin: say(
    'Mama',
    'Astea le deschidem la doisprezece. La unu, dacă se dă ora înapoi.',
    'We open these at twelve. At one, if they change the clocks.'
  ),
  portocale: say(
    'Mama',
    'Pune-le în mijloc. Miroase a iarnă adevărată.',
    'Put them in the middle. It smells like a proper winter.'
  ),
  cafea: say(
    'Mama',
    'Cafea? Cafea cafea? Închide geamul, să nu iasă mirosul.',
    'Coffee? Coffee coffee? Shut the window before the smell gets out.'
  ),
  cozonac: say('Mama', 'Are nucă! Cineva ține la noi.', 'There are walnuts in it! Somebody likes us.'),
  brad: say(
    'Mama',
    'E strâmb. Îl punem cu strâmbul la perete și e drept.',
    'It’s crooked. Put the crooked side to the wall and it’s straight.'
  ),
  lumina: say(
    'Mama',
    'Pe asta o aprindem noi când vrem. Să vezi ce senzație.',
    'This one we switch on when we like. Imagine the feeling.'
  ),
  muzica: say(
    'Mama',
    'Să cânte încet până la zece. Pe urmă cântă toată scara.',
    'Quietly until ten. After ten the whole staircase sings.'
  ),
}
/** The same, for goods that did not enjoy the journey. */
export const mended: Partial<Record<DishId, Said>> = {
  oua: say(
    'Mama',
    'Restul îl facem omletă. Pe drum ai făcut jumătate din treabă.',
    'The rest is an omelette. You did half the work on the road.'
  ),
  boeuf: say('Mama', 'Un castron a venit gata amestecat.', 'One bowl arrived ready mixed.'),
  vin: say(
    'Mama',
    'Una. Portbagajul să fie sănătos, că a băut-o.',
    'One. Good health to the boot, it drank the other.'
  ),
  lumina: say(
    'Mama',
    'Unele becuri fac economie. Le știu de la televizor.',
    'Some of the bulbs are saving energy. They heard it on television.'
  ),
}

/** Radio Șanț is what everybody listens to and nobody broadcasts. */
export const ditch: Record<Exclude<Rumour, 'none'>, { said: Said; en: string }> = {
  milk: {
    said: say(
      'Radio Șanț',
      'Mâine bagă lapte. Am auzit de la cineva care a auzit.',
      'Milk tomorrow. I heard it from somebody who heard it.'
    ),
    en: 'Milk and bread at Alimentara tomorrow',
  },
  fruit: {
    said: say(
      'Radio Șanț',
      'Mâine bagă portocale. Să nu spui la nimeni, că știe toată lumea.',
      'Oranges tomorrow. Don’t tell anyone, everybody knows.'
    ),
    en: 'Oranges at Fructe tomorrow',
  },
  glass: {
    said: say(
      'Radio Șanț',
      'Mâine ies toate sticlele la poartă. Nina a primit lăzi.',
      'All the empties go out tomorrow. Nina has new crates.'
    ),
    en: 'Empty bottles outside again tomorrow',
  },
}

export const broken: Record<'oua' | 'boeuf' | 'vin' | 'lumina', Line> = {
  oua: ['S-au bătut între ele. Eu doar am condus.', 'They beat each other. I was only driving.'],
  boeuf: ['Acum e salată și pe covoraș.', 'Now there’s salad on the mat as well.'],
  vin: ['Miroase a Revelion în portbagaj.', 'The boot smells of New Year already.'],
  lumina: ['Unele au căzut la datorie.', 'Some of them fell in the line of duty.'],
}
export const lost: Line = [
  'S-a dus tot. Mă întorc și mai cer o dată. Frumos.',
  'All gone. I’ll go back and ask again. Nicely.',
]

export const bus: Line = [
  'Tot autobuzul m-a întrebat unde se dă.',
  'The entire bus asked me where they were selling it.',
]
export const dark: Line = ['Pe întuneric, toate sacoșele sunt la fel.', 'In the dark, all bags look the same.']
/** Nea Titi, administrator of Scara B, behind the first door. He writes
 * because somebody once gave him a notebook. */
export const peephole: readonly Line[] = [
  ['Eu nu mă uit. Vizorul se uită.', 'I’m not looking. The peephole is.'],
  ['Notez doar ora. Și sacoșa. Și ce e în sacoșă.', 'I only write the time. And the bag. And what’s in the bag.'],
  ['Mergeți, mergeți. Am terminat pixul la dumneavoastră.', 'Go on, go on. I’ve used up a whole pen on you.'],
]
export const caiet = {
  open: [
    'Trei rânduri pe săptămână la dumneavoastră. La ceilalți scriu «idem».',
    'Three lines a week on you. For everybody else I write “ditto”.',
  ],
  read: [
    'Citez: „Suspectul zâmbea.” Conspirativ se scrie cu un singur „n”? Mulțumesc. Rup foaia, are ștersături.',
    'I quote: “The suspect was smiling.” Is conspiratorial spelt with one “n”? Thank you. I’ll tear the page out, it has crossings-out.',
  ],
  share: ['Pentru mine? Atunci azi n-a trecut nimeni pe scară.', 'For me? Then nobody came up the stairs today.'],
  kent: ['Kent… Mi s-a încețoșat vizorul până mâine.', 'Kent… My peephole has steamed up until tomorrow.'],
  music: [
    'Stați, că asta o știu! Notez cântecul. Pe dumneavoastră vă notez data viitoare.',
    'Wait, I know this one! I’ll write down the song. You I’ll write down next time.',
  ],
  guest: [
    'La masă? Eu? De douăzeci de ani scriu cine urcă la cine. La mine nu urcă nimeni.',
    'To dinner? Me? For twenty years I’ve written down who visits whom. Nobody visits me.',
  ],
} as const satisfies Record<string, Line>
export const filtru = {
  open: ['Bună seara. Ce transportăm în portbagaj?', 'Good evening. What are we carrying in the boot?'],
  show: [
    'Frumos. Eu n-am văzut nimic, dar trebuie să scriu că m-am uitat.',
    'Very nice. I saw nothing, but I have to write that I looked.',
  ],
  kent: ['Triunghiul reflectorizant e în regulă. Drum bun!', 'The warning triangle is in order. Safe journey!'],
  truth: [
    'De Revelion? Și eu sunt de serviciu. Să ciocniți unul și pentru mine.',
    'For New Year? And I’m on duty. Raise one for me too.',
  ],
} as const satisfies Record<string, Line>
export const morning: Line = [
  'Bună dimineața. A nins, și nu s-a cerut cartelă.',
  'Good morning. It snowed, and nobody asked for a coupon.',
]
export const first: Line = [
  'De Revelion vreau masă, nu miting. Începe cu o pâine și întreabă lumea. Ai cunoștințe!',
  'For New Year I want a dinner, not a rally. Start with a loaf and ask around. You know people!',
]
export const second: Line = [
  'Bani am mai văzut. Ouă, nu. Du-te la Veta, că ea are găini.',
  'Money I’ve seen before. Eggs, no. Go to Veta, she has hens.',
]
export const third: Line = [
  'Se umple masa. Acum ne trebuie scaune.',
  'The table is filling up. Now we need chairs.',
]

const everything = [
  ...Object.values(welcome),
  ...Object.values(mended),
  ...Object.values(ditch).map((d) => d.said),
].map((s) => s.line)
const english = new Map<string, string>([
  ...everything,
  ...leads.flatMap((l) => [l.ask, l.give]),
  ...Object.values(broken),
  ...peephole,
  ...Object.values(caiet),
  ...Object.values(filtru),
  lost,
  bus,
  dark,
  morning,
  first,
  second,
  third,
])
export const teach = (lines: Iterable<Line>) => {
  for (const [ro, en] of lines) english.set(ro, en)
}
/** Subtitle for anything said in this folder, with the speaker taken off. */
export const pileEnglish = (text: string) => english.get(text)
