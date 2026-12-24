import type { ElementId } from './elements.ts'

/** What Nadia says from the edge of the mat, with its English subtitle. */
export type Line = readonly [ro: string, en: string]
export type Moment =
  | 'start'
  | 'demo'
  | 'clean'
  | 'good'
  | 'late'
  | 'missed'
  | 'wrong'
  | 'sway'
  | 'spot'
  | 'fall'
  | 'again'
  | 'flight'
  | 'stuck'
  | 'stepped'
  | 'sat'
  | 'ten'
  | 'high'
  | 'fair'
  | 'low'
  | 'shown'
  | 'bye'

export const lines: Record<Moment, readonly Line[]> = {
  start: [
    ['Umerii jos. Bârna nu mușcă, doar așteaptă.', 'Shoulders down. The beam does not bite, it only waits.'],
    [
      'Zece centimetri lățime. Trotuarul tău e mai îngust când ninge.',
      'Ten centimetres wide. Your pavement is narrower when it snows.',
    ],
    [
      'Ascultă pianul. El știe când, tu trebuie să știi cum.',
      'Listen to the piano. It knows when, you must know how.',
    ],
    ['Cretă pe tălpi, nu pe față, Ilie.', 'Chalk on your soles, not on your face, Ilie.'],
  ],
  demo: [
    ['Privește întâi. Pe urmă te plângi.', 'Watch first. Complain afterwards.'],
    [
      'Încet arată ușor. Ușor vine după zece mii de repetări.',
      'Slow looks easy. Easy comes after ten thousand repeats.',
    ],
  ],
  clean: [
    ['Curat.', 'Clean.'],
    ['Așa. Exact așa.', 'Like that. Exactly like that.'],
    [
      'Frumos. Nu te uita la mine, uită-te la capătul bârnei.',
      'Lovely. Do not look at me, look at the end of the beam.',
    ],
    ['Vezi? Corpul învață mai repede decât capul.', 'You see? The body learns faster than the head.'],
    ['Pe asta aș arăta-o și altora.', 'That one I would show to others.'],
  ],
  good: [
    ['Bun. Se poate și fără grabă.', 'Good. It can also be done without hurrying.'],
    ['Bun. Mai lungă linia, până în vârful degetelor.', 'Good. A longer line, down to the fingertips.'],
    ['Aproape pe muzică. Aproape.', 'Almost on the music. Almost.'],
  ],
  late: [
    [
      'Te-ai gândit. Pe bârnă nu te gândești, pe bârnă numeri.',
      'You were thinking. On the beam you do not think, you count.',
    ],
    ['Pianul a plecat fără tine.', 'The piano left without you.'],
    ['Târziu, ca troleibuzul 90.', 'Late, like trolleybus 90.'],
  ],
  missed: [
    ['Pe asta o facem din nou mâine. Și poimâine.', 'We will do that one again tomorrow. And the day after.'],
    ['Arbitrii au clipit. Poate n-au văzut.', 'The judges blinked. Perhaps they missed it.'],
  ],
  wrong: [
    ['Aia era altă figură. Frumoasă, dar alta.', 'That was a different element. A pretty one, but different.'],
  ],
  sway: [
    ['Brațele! Cu brațele, nu cu gura.', 'Your arms! Use your arms, not your mouth.'],
    ['Strânge genunchii. Respiră.', 'Knees together. Breathe.'],
    ['Nu te lupta cu ea. Stai pe ea.', 'Do not fight it. Stand on it.'],
    ['Privirea la capăt. Restul vine după ochi.', 'Eyes on the end. The rest follows the eyes.'],
  ],
  spot: [
    ['Te țin. O dată.', 'I have you. Once.'],
    ['Te țin. La concurs nu mai am voie.', 'I have you. At the meet I am not allowed.'],
  ],
  fall: [
    [
      'Toată lumea cade. Contează cât de repede urci.',
      'Everybody falls. What counts is how quickly you climb back.',
    ],
    ['Saltea bună. Pregătită pentru toată lumea.', 'A good mat. It is there for everyone.'],
    ['Cinci zecimi. Le punem la loc cu aterizarea.', 'Five tenths. We will win them back on the landing.'],
    [
      'Și eu am căzut din ea. De mai multe ori decât crezi.',
      'I have fallen off it too. More often than you think.',
    ],
  ],
  again: [
    ['Sus. Pianul te așteaptă.', 'Up. The piano is waiting for you.'],
    ['Respiră, cretă, sus.', 'Breathe, chalk, up.'],
  ],
  flight: [['Strâns... și deschide!', 'Tight... and open!']],
  stuck: [
    ['Nici un milimetru. Acum brațele sus.', 'Not a millimetre. Now, arms up.'],
    ['Bătută în cuie. Salută arbitrii.', 'Nailed. Salute the judges.'],
  ],
  stepped: [
    ['Un pas. Îl vede toată sala, dar și-l iartă.', 'One step. The whole hall sees it, and forgives it.'],
    ['Aterizarea se ține, nu se plimbă.', 'You hold a landing, you do not take it for a walk.'],
  ],
  sat: [['Ai aterizat. Acum învățăm și pe picioare.', 'You have landed. Next we learn to do it on your feet.']],
  ten: [
    ['Unu virgulă zero zero. Știu tabela asta.', 'One point zero zero. I know this board.'],
    [
      'Tabela n-a fost făcută pentru așa ceva. Tu, se pare, da.',
      'The board was not built for this. You, it seems, were.',
    ],
  ],
  high: [
    ['Asta e notă de podium. Mâine o facem mai bună.', 'That is a podium score. Tomorrow we make it better.'],
  ],
  fair: [
    [
      'Notă cinstită. Bârna e tot aici mâine, la șapte.',
      'An honest score. The beam is still here tomorrow, at seven.',
    ],
  ],
  low: [
    [
      'Ai început. E mai mult decât au făcut cei din tribună.',
      'You have started. That is more than the ones in the stands did.',
    ],
  ],
  shown: [
    [
      'Unu virgulă zero zero. Tabela are doar trei cifre.',
      'One point zero zero. The board only has three digits.',
    ],
  ],
  bye: [
    [
      'Sala e deschisă. Și pantofii de stradă rămân la ușă.',
      'The hall is open. And street shoes stay at the door.',
    ],
  ],
}

/** From behind the green baize, once the board has said 1.00. */
export const desk: Line = [
  'Unu? Unu din câte? Mai numără o dată, tovarășe.',
  'One? One out of how many? Count again, comrade.',
]

/** One sentence before each element in training, said as the ring appears. */
export const tips: Partial<Record<ElementId, Line>> = {
  urcare: [
    'Palmele pe capăt și un salt mic. SPAȚIU, când se închide inelul.',
    'Palms on the end and a small jump. SPACE, as the ring closes.',
  ],
  mers: ['Trei pași pe vârfuri, unul pe fiecare timp.', 'Three steps on your toes, one on every beat.'],
  cumpana: [
    'Un picior sus și ții. Lasă tasta abia la al doilea inel.',
    'One leg up and hold. Let go only at the second ring.',
  ],
  intoarcere: ['Pe vârf, umerii odată cu șoldul.', 'Up on your toes, shoulders together with the hips.'],
  saritura: ['Împinge bârna în jos și deschide în aer.', 'Push the beam down and open in the air.'],
  drept: [
    'Alergi până la capăt, sus, și genunchii moi la sol.',
    'Run to the end, up, and soft knees on the ground.',
  ],
}

/** Talk by the mat when nobody is on the beam. */
export const asides: readonly Line[] = [
  ['Doamna Viorica știe un singur vals. Îl știe perfect.', 'Mrs Viorica knows one waltz. She knows it perfectly.'],
  [
    'La lot ne trezeam la șase. Aici e lux, începem la șapte.',
    'With the squad we got up at six. This is luxury, we start at seven.',
  ],
  ['Creta e raționalizată. Gravitația, nu.', 'Chalk is rationed. Gravity is not.'],
  [
    'Paralelele sunt pentru umeri. Bârna e pentru caracter.',
    'The bars are for the shoulders. The beam is for character.',
  ],
  ['Calorifer avem. Căldura vine cu delegația.', 'We have a radiator. The heat arrives with the delegation.'],
]

const english = new Map<string, string>([...Object.values(lines).flat(), ...Object.values(tips), ...asides, desk])
/** Subtitle for a line of hers, with the speaker already taken off. */
export const nadiaEnglish = (text: string) => english.get(text)
/** Pages quote marks, so their text is only known once written. */
export function page(...parts: Line[]) {
  const text = parts.map(([ro]) => ro).join(' ')
  english.set(text, parts.map(([, en]) => en).join(' '))
  return text
}
