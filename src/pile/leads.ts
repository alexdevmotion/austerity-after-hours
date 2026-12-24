import type { Page } from '../life/counters.ts'
import type { Station } from '../life/places.ts'
import type { Basket, Pocket } from '../life/pocket.ts'
import type { DishId, StringId } from './goods.ts'

export type Line = readonly [string, string]
type Book = Pocket['book']
/** Somebody who has something, and what they would like for it.
 *
 * `earned` only reads what the ledger already remembers, so a favour done
 * before there was a table still counts and nothing is stored twice. */
export type Lead = {
  id: string
  who: string
  /** Short district name for a list row. */
  area: string
  gives: { dish: DishId } | { string: StringId }
  /** Pages where the goods change hands. Empty: they arrive in the bag. */
  pages: readonly Page[]
  /** Where to go now. It moves on when a step is done. */
  at: (b: Book) => Station
  /** What to do there, in plain English. */
  task: (b: Book) => string
  /** The favour, once it is done. */
  deed: string
  earned: (b: Book) => boolean
  basket?: Basket
  string?: StringId
  ask: Line
  give: Line
}
const coupon = (b: Book, used: boolean, open: Station): Station => (used ? 'inspection' : open)
const oilFirst = (b: Book) => (b.bag.oil ? undefined : coupon(b, b.ration, 'ration'))
const supper = ({ bag, pot }: Book) => (bag.tinned && (bag.oil || pot)) || (bag.bread && bag.milk)
const farm = (b: Book): Station => (b.ignat ? 'table' : 'host')

export const leads: readonly Lead[] = [
  {
    id: 'doina',
    who: 'Doina',
    area: 'Alimentara',
    gives: { dish: 'paine' },
    pages: [],
    at: (b) => coupon(b, b.ration, 'ration'),
    task: (b) =>
      b.ration
        ? 'The coupon is stamped. A paid shift brings the next delivery.'
        : 'Stand in the milk and bread queue.',
    deed: 'the queue',
    earned: (b) => b.bag.bread > 0,
    ask: ['Una de casă. Pentru musafiri vă mai așezați o dată.', 'One per household. For guests, queue again.'],
    give: ['E de azi. De dimineață, dar de azi.', 'It’s today’s. This morning’s, but today’s.'],
  },
  {
    id: 'nina',
    who: 'Nina',
    area: 'Recuperări',
    gives: { dish: 'paine' },
    pages: [],
    at: () => 'returns',
    task: (b) =>
      b.empties >= 6
        ? 'Swap six empty bottles for a loaf.'
        : 'Collect six empty bottles and swap them for a loaf.',
    deed: 'six empty bottles',
    earned: (b) => b.bag.bread > 0,
    ask: ['Șase sticle, o pâine. Borcanele le spălați acasă.', 'Six bottles, one loaf. Wash the jars at home.'],
    give: [
      'Poftim. Nu întrebați cum a ajuns pâinea la sticle.',
      'There. Don’t ask how the bread got to the bottle desk.',
    ],
  },
  {
    id: 'veta',
    who: 'Tanti Veta',
    area: 'Satul Nou',
    gives: { dish: 'oua' },
    pages: ['host', 'table'],
    at: (b) => oilFirst(b) ?? farm(b),
    task: (b) =>
      b.bag.oil
        ? 'Swap your bottle of oil for ten eggs.'
        : b.ration
          ? 'She wants cooking oil. A paid shift brings the next delivery.'
          : 'She wants cooking oil. Take the parcel with oil at the milk queue.',
    deed: 'a bottle of oil',
    earned: () => true,
    basket: { oil: -1 },
    ask: [
      'Ouă am, că găinile nu citesc ziarul. Ulei n-am.',
      'Eggs I have, the hens don’t read the paper. Oil I haven’t.',
    ],
    give: [
      'Zece, numărate. Să nu pui frână până la București.',
      'Ten, I counted them. Don’t touch the brakes before Bucharest.',
    ],
  },
  {
    id: 'ana',
    who: 'Bunica Ana',
    area: 'Satul Nou',
    gives: { dish: 'oua' },
    pages: ['waybill', 'host', 'table'],
    at: (b) => (b.sundays & 1 ? farm(b) : 'peco'),
    task: (b) =>
      b.sundays & 1
        ? 'Granny left ten eggs for you at Veta’s house.'
        : 'Pick up Granny’s parcel at the PECO queue and drive it to the village.',
    deed: 'the Sunday parcel',
    earned: (b) => !!(b.sundays & 1),
    ask: ['Cine-mi aduce pachetul nu pleacă cu mâna goală.', 'Nobody who brings my parcel leaves empty-handed.'],
    give: [
      'Le-am învelit în Scînteia. În sfârșit e bună la ceva.',
      'I wrapped them in the Party paper. Good for something at last.',
    ],
  },
  {
    id: 'oala',
    who: 'Tanti Veta',
    area: 'Satul Nou',
    gives: { dish: 'sarmale' },
    pages: ['host', 'table'],
    at: farm,
    task: (b) =>
      b.portions === 7 || b.pile.spared
        ? 'Collect the pot from Veta’s kitchen.'
        : b.ignat
          ? 'Serve the three guests at Veta’s table.'
          : 'Spend Ignat with Veta’s family and sit down to eat. The pig may stay alive.',
    deed: 'the meal on Ignat',
    earned: (b) => b.portions === 7 || b.pile.spared,
    ask: ['Cine stă la masă cu noi pleacă și cu oala.', 'Whoever eats with us leaves with the pot.'],
    give: ['Oala o vreau înapoi. Sarmalele, nu.', 'I want the pot back. Not the sarmale.'],
  },
  {
    id: 'mioara',
    who: 'Tanti Mioara',
    area: 'Scara B',
    gives: { dish: 'sarmale' },
    pages: ['basket'],
    at: (b) =>
      b.baskets || (b.bag.bread && b.bag.milk && b.bag.orange)
        ? 'basket'
        : !b.bag.bread || !b.bag.milk
          ? coupon(b, b.ration, 'ration')
          : coupon(b, b.fruit, 'fruit'),
    task: (b) =>
      b.baskets
        ? 'She rolled a pot of sarmale for you. Collect it on the stool side of the queue.'
        : 'Bring her bread, milk and an orange.',
    deed: 'her shopping',
    earned: (b) => b.baskets > 0,
    ask: [
      'Foi de varză am. Carne e puțină, răbdare e multă.',
      'Cabbage leaves I have. Not much meat, plenty of patience.',
    ],
    give: [
      'Sunt mici, ca să fie multe. Să nu le numeri în lift.',
      'They’re small, so there are many. Don’t count them in the lift.',
    ],
  },
  {
    id: 'paula',
    who: 'Paula',
    area: '23 August',
    gives: { dish: 'boeuf' },
    pages: ['slip', 'press', 'foreman'],
    at: (b) => (b.shifts ? 'foreman' : 'press'),
    task: (b) => (b.shifts ? 'Collect two bowls from the works canteen.' : 'Finish one paid shift at the works.'),
    deed: 'a shift at the press',
    earned: (b) => b.shifts > 0,
    ask: [
      'La cantină e salată de boeuf. Boeuful e la export.',
      'The canteen has boeuf salad. The beef went for export.',
    ],
    give: [
      'Două castroane. Dacă găsești carne, adu-o înapoi, e a altcuiva.',
      'Two bowls. If you find any meat, bring it back, it’s somebody else’s.',
    ],
  },
  {
    id: 'irina',
    who: 'Irina',
    area: 'Alimentara',
    gives: { dish: 'boeuf' },
    pages: ['shelf'],
    at: () => 'shelf',
    task: () => 'Swap a packet of Kent for what is under the counter.',
    deed: 'a packet of Kent',
    earned: () => true,
    string: 'kent',
    ask: [
      'Muștar am pentru toată lumea. Maioneză am pentru prieteni.',
      'Mustard I have for everyone. Mayonnaise I have for friends.',
    ],
    give: [
      'N-ai luat-o de aici. Aici e raionul de muștar.',
      'You didn’t get it here. This is the mustard department.',
    ],
  },
  {
    id: 'contele',
    who: 'Contele',
    area: 'Castel',
    gives: { dish: 'vin' },
    pages: ['draculaResult', 'count'],
    at: (b) => ((b.castle & 3) === 3 ? 'count' : 'castleGate'),
    task: (b) =>
      (b.castle & 3) === 3 ? 'Collect two bottles from the cellar.' : 'Get through one night shift at the castle.',
    deed: 'a night shift',
    earned: (b) => (b.castle & 3) === 3,
    ask: [
      'Eu nu beau niciodată… vin. Pivnița, în schimb, apare la inventar.',
      'I never drink… wine. The cellar, however, is on the inventory.',
    ],
    give: [
      'Două sticle, dragă colega. Treceți-le la evaporare.',
      'Two bottles, dear colleague. Enter them under evaporation.',
    ],
  },
  {
    id: 'catalin',
    who: 'Cătălin',
    area: 'Costinești',
    gives: { dish: 'vin' },
    pages: ['catalin'],
    at: (b) => (b.hotelKey ? 'catalin' : 'lostKey'),
    task: (b) =>
      b.hotelKey === 2
        ? 'Collect two bottles of Murfatlar at the Obelisk.'
        : b.hotelKey
          ? 'Give Cătălin his room key at the Obelisk.'
          : 'Find his hotel key in the sand opposite the wreck.',
    deed: 'his room key',
    earned: (b) => b.hotelKey === 2,
    ask: [
      'Dacă găsesc cheia, găsesc și Murfatlarul. E în cameră.',
      'If I find the key, I find the Murfatlar. It’s in the room.',
    ],
    give: [
      'Una e de la mine, una e de la cine a stat înainte în cameră.',
      'One is from me, one is from whoever had the room before.',
    ],
  },
  {
    id: 'rodica',
    who: 'Rodica',
    area: 'Fructe și legume',
    gives: { dish: 'portocale' },
    pages: [],
    at: (b) => coupon(b, b.fruit, 'fruit'),
    task: (b) =>
      b.fruit
        ? 'The crate is empty. A paid shift brings the next one.'
        : 'Join the short queue under the striped awning.',
    deed: 'the queue',
    earned: (b) => b.bag.orange > 1,
    ask: ['Portocale se dau o dată pe an. Azi e o dată.', 'Oranges come once a year. Today is once.'],
    give: ['Cojile nu le aruncați. Se pun în dulap.', 'Don’t throw the peel away. It goes in the wardrobe.'],
  },
  {
    id: 'anica',
    who: 'Tanti Anica',
    area: 'Scara B',
    gives: { dish: 'portocale' },
    pages: [],
    at: (b) => (b.packed ? 'neighbour' : supper(b) ? 'stove' : coupon(b, b.ration, 'ration')),
    task: (b) =>
      b.packed
        ? 'Take the second portion to No. 17.'
        : supper(b)
          ? 'Cook supper for two at home and take her a portion.'
          : b.ration
            ? 'Supper for two needs bread and milk. A paid shift brings the next delivery.'
            : 'Supper for two needs bread and milk. Join the queue, then cook at home.',
    deed: 'a hot supper',
    earned: (b) => b.bag.orange > 1,
    ask: [
      'Dacă-ți rămâne o porție, bate la mine. Am și eu ceva pus bine.',
      'If there’s a portion left, knock. I’ve got something put by too.',
    ],
    give: [
      'Două. Le țineam pentru o ocazie. Tu ești ocazia.',
      'Two. I was keeping them for an occasion. You’re the occasion.',
    ],
  },
  {
    id: 'nadia',
    who: 'Nadia Comăneci',
    area: 'Sala de gimnastică',
    gives: { dish: 'cafea' },
    pages: ['nadia', 'nadiaResult'],
    at: () => 'nadia',
    task: (b) => (b.beam >= 7000 ? 'She has kept a packet of coffee for you.' : 'Score 7.00 on the beam.'),
    deed: 'the training on the beam',
    earned: (b) => b.beam >= 7000,
    ask: [
      'Am o cafea bună, de la un concurs. O dau cui coboară frumos.',
      'I have good coffee from a competition. It goes to whoever lands well.',
    ],
    give: ['Beți-o cu cineva. Singur nu are gust.', 'Drink it with somebody. It has no taste alone.'],
  },
  {
    id: 'aurel',
    who: 'Aurel',
    area: 'Cabana Bâlea',
    gives: { dish: 'cafea' },
    pages: ['chalet'],
    at: (b) => (b.dispatches || b.cheese ? 'chalet' : 'workshop'),
    task: (b) =>
      b.dispatches
        ? 'Collect the coffee at the chalet.'
        : b.cheese
          ? 'Deliver Leana’s cheese to the chalet.'
          : 'Take cheese from Leana’s workshop up to the chalet.',
    deed: 'the cheese from Leana',
    earned: (b) => b.dispatches > 0,
    ask: [
      'Un turist a uitat aici un kil de cafea. Îl aștept din ’86.',
      'A tourist forgot a kilo of coffee here. I’ve been expecting him since ’86.',
    ],
    give: ['Ia-o tu. Dacă se întoarce, îi facem ness.', 'You have it. If he comes back, we’ll make him instant.'],
  },
  {
    id: 'geta',
    who: 'Geta',
    area: 'Casa Dulce',
    gives: { dish: 'cozonac' },
    pages: ['cafe'],
    at: () => 'cafe',
    task: () => 'Bring Geta a jar of honey for the dough.',
    deed: 'a jar of honey',
    earned: () => true,
    string: 'miere',
    ask: [
      'Cozonac fac, dacă vii cu îndulcitorul. Zahărul e pe cartelă, albinele nu.',
      'I’ll bake a cozonac if you bring the sweetener. Sugar is rationed, bees aren’t.',
    ],
    give: ['A crescut. E singurul care a crescut anul ăsta.', 'It rose. It’s the only thing that did this year.'],
  },
  {
    id: 'marin',
    who: 'Marin',
    area: 'Casa Scînteii',
    gives: { dish: 'cozonac' },
    pages: ['waybill', 'paper'],
    at: (b) => (b.sundays & 2 ? 'paper' : 'peco'),
    task: (b) =>
      b.sundays & 2
        ? 'The printer left a cozonac with Vasile at the newsstand.'
        : 'Pick up the printer’s proofs at the PECO queue and drive them to Casa Scînteii.',
    deed: 'the Sunday proofs',
    earned: (b) => !!(b.sundays & 2),
    ask: [
      'Nevastă-mea a făcut doi. Unul e pentru cine ajunge la timp.',
      'My wife baked two. One is for whoever arrives on time.',
    ],
    give: [
      'E învelit în ziarul de mâine. Citește-l înainte să-l mănânci.',
      'It’s wrapped in tomorrow’s paper. Read it before you eat it.',
    ],
  },
  {
    id: 'toma',
    who: 'Toma',
    area: 'Salvamont',
    gives: { dish: 'brad' },
    pages: ['rescue', 'chalet'],
    at: (b) => (b.salvage === 1 ? 'hiker' : b.salvage === 2 ? 'chalet' : 'rescue'),
    task: (b) =>
      b.salvage === 3 ? 'Collect the fir tree from the patrol.' : 'Help the mountain patrol find two hikers.',
    deed: 'the two hikers',
    earned: (b) => b.salvage === 3,
    ask: [
      'Avem un brad rupt de zăpadă. Nu l-am tăiat noi, l-a tăiat iarna.',
      'We have a fir the snow brought down. We didn’t cut it, winter did.',
    ],
    give: ['Leagă-l bine pe capotă. Și el a fost salvat.', 'Tie it on properly. It’s been rescued too.'],
  },
  {
    id: 'sandu',
    who: 'Maistrul Sandu',
    area: '23 August',
    gives: { dish: 'brad' },
    pages: ['foreman'],
    at: () => 'foreman',
    task: () => 'Swap a match ticket for a fir tree refused for export.',
    deed: 'a match ticket',
    earned: () => true,
    string: 'bilet',
    ask: [
      'Am un brad refuzat la export. Are vârful strâmb. Îmi lipsește un bilet la meci.',
      'I have a fir refused for export. Crooked tip. What I lack is a match ticket.',
    ],
    give: [
      'Trece-l la rebut. E cel mai frumos rebut din fabrică.',
      'Book it as scrap. It’s the finest scrap in the works.',
    ],
  },
  {
    id: 'costel',
    who: 'Costel',
    area: 'Stadion',
    gives: { dish: 'lumina' },
    pages: ['hagi', 'hagiResult'],
    at: () => 'hagi',
    task: (b) =>
      b.hagi & 1
        ? 'The floodlight man has a spare string of bulbs for you.'
        : 'Win a free-kick round against Hagi.',
    deed: 'the round against Hagi',
    earned: (b) => !!(b.hagi & 1),
    ask: [
      'Eu țin nocturna. Dacă-l bați pe Hagi, ai și tu o noapte cu lumină.',
      'I run the floodlights. Beat Hagi and you’ll have a night with light too.',
    ],
    give: [
      'E de rezervă. La stadion curentul nu se ia niciodată.',
      'It’s the spare. At the stadium the power never goes.',
    ],
  },
  {
    id: 'lidia',
    who: 'Lidia',
    area: 'Vidraru',
    gives: { dish: 'lumina' },
    pages: ['hydro', 'generator'],
    at: () => 'hydro',
    task: (b) =>
      b.samplers ? 'Collect the string of lamps at the dam.' : 'Match three lamp patterns at the Vidraru dam.',
    deed: 'the panel at the dam',
    earned: (b) => b.samplers > 0,
    ask: [
      'Curentul pleacă de aici spre toată țara. Uneori și ajunge.',
      'The power leaves here for the whole country. Sometimes it arrives.',
    ],
    give: ['Becuri de panou. Clipesc, dar cu experiență.', 'Panel bulbs. They flicker, but with experience.'],
  },
  {
    id: 'cornel',
    who: 'Cornel, de la I.T.B.',
    area: 'Sala Palatului',
    gives: { dish: 'muzica' },
    pages: ['review', 'concert'],
    at: () => 'concert',
    task: (b) =>
      b.bestConcert >= 45
        ? 'Carry the tram driver’s accordion home. He follows after his shift.'
        : 'Play țambal with the tram drivers and score 45%.',
    deed: 'the concert',
    earned: (b) => b.bestConcert >= 45,
    ask: [
      'Cine ține ritmul cu noi are orchestră de Revelion.',
      'Whoever keeps time with us has a band for New Year.',
    ],
    give: [
      'Du tu acordeonul. Dacă mă vede lumea cu el în tramvai, cânt până la Militari.',
      'You carry the accordion. If I’m seen with it on the tram, I’m playing all the way to Militari.',
    ],
  },
  {
    id: 'ring',
    who: 'Disco Ring',
    area: 'Costinești',
    gives: { dish: 'muzica' },
    pages: ['discoteca', 'verdict'],
    at: () => 'discoteca',
    task: (b) =>
      b.dance >= 65 ? 'Collect the tape from the DJ at Ring.' : 'Score 65% on the floor at Disco Ring.',
    deed: 'the dance at Ring',
    earned: (b) => b.dance >= 65,
    ask: [
      'Caseta merge la cine o poate dansa până la capăt.',
      'The tape goes to whoever can dance it to the end.',
    ],
    give: [
      'Pe ea scrie „Curs de limba rusă”. Lecția a doua e Italo disco.',
      'The label says “Russian course”. Lesson two is Italo disco.',
    ],
  },
  {
    id: 'pierdute',
    who: 'Obiecte pierdute',
    area: 'Metrou',
    gives: { string: 'kent' },
    pages: ['paper'],
    at: () => 'paper',
    task: (b) =>
      b.returned
        ? 'A grateful passenger left you a packet of Kent at the newsstand.'
        : 'Return one lost parcel on the metro, then ask Vasile at the newsstand.',
    deed: 'a lost parcel on the metro',
    earned: (b) => b.returned > 0,
    ask: [
      'Cine găsește un pachet în metrou și-l duce înapoi se trezește cu unul la mine.',
      'Find a parcel on the metro, take it back, and one turns up here for you.',
    ],
    give: [
      'Kent, nedesfăcut. Să nu-l fumezi, că n-ai bani de fumat moneda.',
      'Kent, unopened. Don’t smoke it, you can’t afford to smoke currency.',
    ],
  },
  {
    id: 'dana',
    who: 'Dana',
    area: 'Costinești',
    gives: { string: 'kent' },
    pages: ['verdict', 'beach'],
    at: () => 'beach',
    task: (b) => (b.volleyWins ? 'Dana kept your half of the prize.' : 'Win a volleyball match with Dana.'),
    deed: 'the match on the beach',
    earned: (b) => b.volleyWins > 0,
    ask: ['Dacă batem Brașovul, premiul e la pachet.', 'If we beat Brașov, the prize comes in a packet.'],
    give: [
      'Premiul e Kent. Partea bună e că nu fumăm niciunul.',
      'The prize is Kent. Luckily neither of us smokes.',
    ],
  },
  {
    id: 'hagi',
    who: 'Hagi',
    area: 'Stadion',
    gives: { string: 'bilet' },
    pages: ['hagi', 'hagiResult'],
    at: () => 'hagi',
    task: (b) =>
      b.freeKicks || b.hagi ? 'Hagi has a spare ticket for you.' : 'Score a free kick in a round with Hagi.',
    deed: 'the free kicks',
    earned: (b) => b.freeKicks > 0 || b.hagi > 0,
    ask: ['Întâi tragi la poartă. Pe urmă vorbim de bilete.', 'First you shoot. Then we talk about tickets.'],
    give: [
      'Tribuna a doua, rândul întâi. Să vină cineva care strigă.',
      'Second stand, front row. Send somebody who shouts.',
    ],
  },
  {
    id: 'floarea',
    who: 'Tanti Floarea',
    area: 'Cârțișoara',
    gives: { string: 'miere' },
    pages: ['villageBread'],
    at: (b) => (b.bag.orange > 1 ? 'villageBread' : coupon(b, b.fruit, 'fruit')),
    task: (b) =>
      b.bag.orange > 1
        ? 'Swap two oranges for a jar of mountain honey.'
        : 'She wants two oranges for the children. Rodica and Anica have them.',
    deed: 'two oranges',
    earned: () => true,
    basket: { orange: -2 },
    ask: [
      'Miere am. Portocale n-au văzut ai mei decât în abecedar.',
      'Honey I have. My children have only seen oranges in the reading book.',
    ],
    give: [
      'Uite borcanul. Să știi că ăl mic o mănâncă cu coajă.',
      'Here’s the jar. The little one is eating it peel and all.',
    ],
  },
  {
    id: 'raliu',
    who: 'Mircea',
    area: 'A.C.R.',
    gives: { string: 'miere' },
    pages: ['rallyResults', 'control'],
    at: () => 'control',
    task: (b) =>
      b.rallyRecords.some((t) => t.length)
        ? 'Collect your finisher’s jar from the timekeeper.'
        : 'Finish any rally stage on the Transfăgărășan.',
    deed: 'a rally stage',
    earned: (b) => b.rallyRecords.some((t) => t.length),
    ask: ['Cupe nu mai avem. Avem miere.', 'We’re out of cups. We have honey.'],
    give: [
      'Pe diplomă scrie locul. Pe borcan scrie „salcâm”.',
      'The diploma has your place. The jar says “acacia”.',
    ],
  },
]
export type LeadId = string
export const leadById = (id?: string) => leads.find((l) => l.id === id)
export const dishOf = (l: Lead) => ('dish' in l.gives ? l.gives.dish : undefined)
export const stringOf = (l: Lead) => ('string' in l.gives ? l.gives.string : undefined)
