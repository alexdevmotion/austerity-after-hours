import { ministry, type MinistryPage } from './allocation.ts'
import { mountainDesk } from '../carpati/desks.ts'
import type { MountainPage } from '../carpati/mountain.ts'
import type { LegendPage } from '../legends/index.ts'
import type { HolidayPage } from '../litoral/holiday.ts'
import type { PecoPage } from './sunday.ts'
import type { PilePage } from '../pile/pages.ts'
import { garageName } from '../fleet.ts'
import { rentals, rentalFee } from './hire.ts'
import { landmarks } from '../outer-capital.ts'
import {
  type Basket,
  type Item,
  items,
  goods,
  orders,
  cost,
  spannerPrice,
  flarePrice,
  signalKitPrice,
} from './pocket.ts'
import { concertTitle } from './concert.ts'
import { passbook, type BookPage } from './passbook.ts'
import { editions, postcards } from './press.ts'
import { neighbours, sights } from './places.ts'
import { decisionsForPay, lineName } from './shift.ts'
import type { HouseholdPage } from './home.ts'
import type { Life } from './life.ts'
import { department, rack, radioPrice, enamelPrice } from './unirea.ts'

export type Page =
  | MinistryPage
  | 'pipes'
  | MountainPage
  | HolidayPage
  | HouseholdPage
  | BookPage
  | PecoPage
  | LegendPage
  | PilePage
  | 'marquee'
  | 'circus'
  | 'evening'
  | 'concert'
  | 'review'
  | 'bag'
  | 'statement'
  | 'collection'
  | 'article'
  | 'guide'
  | 'postcard'
  | 'ration'
  | 'fruit'
  | 'basket'
  | 'returns'
  | 'bottles'
  | 'shelf'
  | 'inspection'
  | 'press'
  | 'foreman'
  | 'slip'
  | 'cafe'
  | 'parts'
  | 'hire'
  | 'bank'
  | 'paper'
  | 'pen'
  | 'host'
  | 'table'
  | 'confirm'
  | 'clothes'
  | 'wardrobe'
  | 'electro'
  | 'pots'

export type Choice = {
  title: string
  detail: string
  badge?: string
  /** A row from the notebook: goods to take, a request to hear, a place to go next. */
  pile?: 'take' | 'ask' | 'next'
  select: () => void
}
export type Form = {
  issuer: string
  title: string
  text: string
  choices: Choice[]
  stamp?: string
  speaker?: string
}
const lei = (n: number) => n + (n === 1 ? ' leu' : ' lei')
export const names = (b: Basket) =>
  items
    .filter((id) => b[id])
    .map((id) => ((b[id] ?? 0) > 1 ? b[id] + '× ' : '') + goods[id].name)
    .join(' · ')
const use = (id: Item, pot: boolean) => {
  const heal = goods[id].hp * (id === 'tinned' && pot ? 2 : 1)
  if (id === 'kit') return 'Fully repair a parked car'
  if (id === 'oil') return 'Trade for bread at the village table'
  return '+' + heal + ' health' + (id === 'coffee' || id === 'fizz' ? ' · sprint boost' : '')
}

export const counter = (life: Life, page: Page): Form => life.pile.extend(page, desk(life, page))
function desk(life: Life, page: Page): Form {
  const g = life.g,
    pocket = g.pocket,
    b = pocket.book
  const to = (next: Page, title: string, detail: string, badge?: string): Choice => ({
    title,
    detail,
    badge,
    select: () => life.show(next),
  })
  const close = (title: string, detail: string): Choice => ({ title, detail, select: () => life.close() })
  const buy = (id: Item): Choice => ({
    title: goods[id].name,
    detail: goods[id].unit + ' · ' + use(id, b.pot),
    badge: lei(goods[id].price),
    select: () => life.purchase(id),
  })
  const food = (id: Item): Choice => ({
    title: goods[id].name,
    detail: use(id, b.pot),
    badge: '× ' + b.bag[id],
    select: () => life.use(id),
  })
  const go = (key: string, title: string, detail: string): Choice => ({
    title,
    detail,
    badge: 'GPS',
    select: () => {
      life.close()
      life.pin(key)
    },
  })
  const table = () => {
    const next = neighbours.findIndex((_, i) => !(b.portions & (1 << i)))
    const guest = neighbours[next]
    return guest
      ? {
          title: 'Serve ' + guest.name,
          detail: 'Find the guest ' + guest.hint,
          badge: next + 1 + ' / 3',
          select: () => life.takePlate(next),
        }
      : close('Sit with the family', 'Enjoy the rest of the afternoon')
  }
  if (life.legends.hosts(page)) return life.legends.page(page)
  switch (page) {
    case 'pcr':
    case 'fire':
    case 'masa':
    case 'caiet':
    case 'filtru':
      return life.pile.page(page)
    case 'pipes':
      return life.risers.form(life)
    case 'bill':
    case 'register':
    case 'valves':
    case 'aviz':
      return ministry(life, page)
    case 'control':
    case 'hydro':
    case 'rescue':
    case 'hiker':
    case 'cableLow':
    case 'cableHigh':
    case 'workshop':
    case 'chalet':
    case 'villagePost':
    case 'villageBread':
    case 'postmark':
    case 'reply':
    case 'mountains':
    case 'rallyResults':
    case 'generator':
      return mountainDesk(life.mountain, page)
    case 'plaja':
    case 'seaClub':
    case 'lakeClub':
    case 'nauticalResult':
    case 'logbook':
    case 'holiday':
    case 'camp':
    case 'forum':
    case 'loudspeaker':
    case 'lostKey':
    case 'catalin':
    case 'discoteca':
    case 'beach':
    case 'board':
    case 'verdict':
      return life.holiday.page(page)
    case 'peco':
    case 'coupon':
    case 'waybill':
      return life.sunday.page(page)
    case 'passbook':
    case 'draw':
    case 'cec':
      return passbook(life, page)
    case 'evening':
      return {
        issuer: 'Bilete · Decembrie',
        title: 'Program de seară',
        text: 'Tonight the circus is at Luna Park. Across the city, a band of tram drivers takes to the stage.',
        choices: [
          {
            title: 'Circul de Stat',
            detail: 'Acrobats · north of Alimentara',
            badge: '2 lei',
            select: () => life.trackStation('marquee'),
          },
          {
            title: concertTitle,
            detail: 'Play țambal · Sala Palatului',
            badge: 'GPS',
            select: () => life.trackStation('concert'),
          },
          to('bag', 'Înapoi', 'Back to your bag'),
        ],
      }
    case 'marquee':
      return {
        issuer: 'Circul de Stat · Luna Park',
        title: 'La mare înălțime',
        text: 'The acrobats are next. Walk into the tent and take a seat to your right. The usher collects two lei at your seat.',
        choices: [
          {
            title: 'Rândul I',
            detail: 'Find a front-row seat',
            badge: 'GPS',
            select: () => life.trackStation('circus'),
          },
          close('Mai târziu', 'Back to the street'),
        ],
      }
    case 'circus':
      return {
        issuer: 'Circul de Stat · Rândul I',
        title: 'La mare înălțime',
        text: 'The best view is from the front row. Watch the aerial number and stay for the curtain call.',
        choices: [
          {
            title: 'Ia loc',
            detail: 'Take your seat · 24 seconds',
            badge: '2 lei',
            select: () => life.clockIn('circus'),
          },
          close('Mai târziu', 'Stand up'),
        ],
      }
    case 'concert':
      return {
        issuer: 'Sala Palatului · Cîntarea României',
        title: concertTitle,
        text: 'The tram drivers have a whole orchestra and nobody on țambal. Join in after four clicks. Tap A, S, D or Space when the matching note reaches its key.',
        stamp: b.performances ? 'Best · ' + b.bestConcert + '%' : 'I.T.B. · 44 seconds',
        choices: [
          {
            title: 'Urcă pe scenă',
            detail: 'Score 45% to win a prize · extra taps cost points',
            badge: '30 – 135 lei',
            select: () => life.clockIn('concert'),
          },
          close('Mai târziu', 'Back to the square'),
        ],
      }
    case 'review': {
      const s = life.review!
      return {
        issuer: 'Sala Palatului · Rezultate',
        title: s.rating,
        text:
          s.hits +
          ' of ' +
          s.total +
          ' notes · ' +
          s.perfect +
          ' perfect · ' +
          s.best +
          ' in a row · ' +
          s.slips +
          ' wrong keys. ' +
          (s.prize ? 'The festival committee has paid your prize.' : 'Try again and reach 45% for a prize.'),
        stamp: s.percent + '% · ' + (s.prize ? '+' + lei(s.prize) : 'No prize'),
        choices: [
          close('Mulțumesc', 'Back to the square'),
          {
            title: 'Bis!',
            detail: 'Play again · best ' + b.bestConcert + '%',
            badge: '44 s',
            select: () => life.clockIn('concert'),
          },
        ],
      }
    }
    case 'neighbour':
    case 'broadcast':
    case 'wireless':
    case 'stove':
    case 'television':
    case 'landing':
    case 'phone':
      return life.home.form(page)
    case 'returns':
    case 'bottles':
      return life.bottles.form(page === 'returns')
    case 'bag': {
      const inventory = items.filter((id) => b.bag[id] > 0)
      return {
        issuer: 'Gospodărie · seria B ' + String(b.shifts + 1).padStart(4, '0'),
        title: 'Sacoșa mea',
        text:
          b.salvage === 1
            ? 'The orange Salvamont case is packed. Open the Carnet de drum to find the hikers.'
            : b.cheese
              ? 'Leana’s brânză de burduf is wrapped for Aurel at the chalet. Find the route in the Carnet de drum.'
              : inventory.length || b.empties
                ? 'Use a purchase or open the family records.'
                : 'The bag is empty. Try the milk queue or visit the cake shop at Universitate.',
        choices: [
          to(
            'pcr',
            'P.C.R.',
            'Pile, cunoștințe, relații · the New Year’s table',
            life.pile.table.length + ' / 11'
          ),
          ...inventory.map(food),
          to('holiday', 'Bilet la mare', 'Costinești · hotel, music & games', life.holiday.stamps + ' / 5'),
          to(
            'mountains',
            'Carnet de drum',
            'Transfăgărășan · rally & cable car',
            life.mountain.stampCount + ' / 5'
          ),
          to('bottles', 'Sticle și borcane', 'Empties for cash or bread · Alimentara', '× ' + b.empties),
          {
            title: 'Acasă la bloc',
            detail: b.packed ? 'Deliver Anica’s supper · No. 17' : 'Scara B · behind the fruit stand',
            badge: 'GPS',
            select: () => life.trackStation(b.packed ? 'neighbour' : 'landing'),
          },
          to('statement', 'Carnet de economii', 'Cash, receipts & savings', lei(b.savings)),
          to(
            'passbook',
            b.passbook === 4 ? 'Dacia tatei' : 'Libretul tatei',
            b.passbook === 4 ? 'Red Dacia 1300 · visit Dad' : 'Dad’s savings book · Dacia draw',
            b.passbook === 4 ? '1-B-2436' : 'CEC'
          ),
          to(
            'wardrobe',
            'Dulapul meu',
            department[life.outfit].name + ' · outfits & equipment',
            rack.filter((k) => pocket.owns(k)).length + ' / ' + rack.length
          ),
          to(
            'collection',
            'Ziare de mâine',
            'Newspapers from the kiosk',
            editions.filter((_, i) => b.papers & (1 << i)).length + ' / 4'
          ),
          to('evening', 'Program de seară', 'Acrobats & an open-air concert'),
          {
            title: 'Duminică la PECO',
            detail: 'Sunday deliveries · 23 August works',
            badge: (b.sundays & 1) + (b.sundays >> 1) + ' / 2',
            select: () => life.trackStation('peco'),
          },
          to(
            'guide',
            'Vederi din București',
            'Postcards & your photos',
            sights.filter((_, i) => b.visits & (1 << i)).length + ' / 8'
          ),
        ],
      }
    }
    case 'clothes':
    case 'wardrobe': {
      const shop = page === 'clothes'
      const list = shop ? rack : rack.filter((k) => pocket.owns(k))
      return {
        issuer: shop ? 'Magazinul Unirea · Confecții' : 'Gospodărie · Confecții',
        title: shop ? 'Cabina de probă' : 'Dulapul meu',
        text: shop
          ? `Click a row or press 1–${rack.length} for a free fitting. Drag Ilie or use ← → to turn.`
          : 'Wear a coat you own. ' +
            (b.radio ? 'H plays Radio Plan on foot. ' : '') +
            (b.pot ? 'Your pot stretches the peas into a hot meal.' : ''),
        choices: [
          ...list.map((k) => ({
            title: department[k].name,
            detail: department[k].detail,
            badge: k === life.outfit ? 'Wearing' : pocket.owns(k) ? 'Owned' : lei(department[k].price),
            select: () => life.wear(k),
          })),
          ...(shop
            ? []
            : [
                pocket.hasSpanner
                  ? {
                      title: 'Cheie franceză',
                      detail: 'Equip spanner · faster repairs',
                      badge: '5',
                      select: () => life.equipSpanner(),
                    }
                  : {
                      title: 'Tehnometal',
                      detail: 'Get a spanner or earn one on a perfect shift',
                      badge: 'GPS',
                      select: () => life.trackStation('parts'),
                    },
                {
                  title: 'Pistol de semnalizare',
                  detail: b.signal
                    ? b.flares
                      ? 'Signal pistol · ' + b.flares + ' flares'
                      : 'Out of flares · mark Tehnometal'
                    : 'Take a police car or visit Tehnometal',
                  badge: b.signal && b.flares ? '6' : 'GPS',
                  select: () => (b.signal && b.flares ? life.equipSignal() : life.trackStation('parts')),
                },
                go('see-unirea', 'Magazinul Unirea', 'Try on new outfits or buy a radio'),
                to('bag', 'Sacoșa mea', 'Return to your bag'),
              ]),
        ],
      }
    }
    case 'electro':
      return {
        issuer: 'Magazinul Unirea · Electrice',
        title: 'Radio portabil',
        text: b.radio
          ? 'Your radio goes wherever you do. H plays Radio Plan on foot. Shift + H skips a song.'
          : 'Take the factory brass band, dance hall and morning bulletin with you. Listen on foot with H.',
        choices: [
          b.radio
            ? {
                title: life.broadcast ? 'Oprește radioul' : 'Ascultă Radio Plan',
                detail: 'Toggle the radio',
                select: () => {
                  life.toggleRadio()
                  life.close()
                },
              }
            : {
                title: 'Radio cu tranzistori',
                detail: 'Portable receiver · batteries included',
                badge: lei(radioPrice),
                select: () => life.household('radio'),
              },
          {
            title: 'Confecții',
            detail: 'Try on a coat across the aisle',
            badge: 'GPS',
            select: () => life.trackStation('clothes'),
          },
        ],
      }
    case 'pots':
      return {
        issuer: 'Magazinul Unirea · Menaj',
        title: 'Menaj',
        text: 'One enamel pot and a little patience. Tinned peas restore 30 health instead of 15 once you own a pot.',
        choices: [
          b.pot
            ? close('Am deja una', 'Your enamel pot is in the cupboard')
            : {
                title: 'Cratiță emailată',
                detail: 'Cream enamel · blue rim',
                badge: lei(enamelPrice),
                select: () => life.household('pot'),
              },
          {
            title: 'Electrice',
            detail: 'Listen to the transistor radios',
            badge: 'GPS',
            select: () => life.trackStation('electro'),
          },
        ],
      }
    case 'statement':
      return {
        issuer: 'Casa de Economii și Consemnațiuni',
        title: 'Extras de cont',
        text: 'Cash ' + lei(b.lei) + '   ·   CEC ' + lei(b.savings) + '   ·   Paid shifts ' + b.shifts,
        choices: [to('bag', 'Sacoșa mea', 'Return to your bag')],
      }
    case 'collection':
      return {
        issuer: 'Raftul cu ziare',
        title: 'Ziare de mâine',
        text: 'Read a clipping again or visit Vasile at Universitate.',
        choices: [
          ...editions.flatMap((e, i) =>
            b.papers & (1 << i)
              ? [
                  {
                    title: e.headline,
                    detail: e.day,
                    badge: String(e.year),
                    select: () => life.openPaper(i, false),
                  },
                ]
              : []
          ),
          go('promenade', 'La chioșc', 'Locate the newsstand'),
          to('bag', 'Sacoșa mea', 'Return to your bag'),
        ],
      }
    case 'guide':
      return {
        issuer: 'O.N.T. Carpați',
        title: 'Vederi din București',
        text: 'Walk up for a postcard. Press P in the street to photograph it. The club pays 10 lei per view, plus 45 for the whole set.',
        choices: [
          ...sights.map((id, i) =>
            b.visits & (1 << i)
              ? {
                  title: landmarks[id].name,
                  detail: b.prints & (1 << i) ? 'Postcard & your print' : 'Postcard · photo missing',
                  badge: '✓',
                  select: () => life.openCard(i, false),
                }
              : go(
                  id === 'village' ? 'ignat' : 'see-' + id,
                  landmarks[id].name,
                  b.prints & (1 << i) ? 'Printed · mark on your map' : 'Mark on your map'
                )
          ),
          to('bag', 'Sacoșa mea', 'Return to your bag'),
        ],
      }
    case 'postcard': {
      const id = sights[life.edition]
      return {
        issuer: 'Carte poștală · ' + postcards[id].mark,
        title: landmarks[id].name,
        text: postcards[id].caption,
        choices: [
          ...(id === 'concert'
            ? [
                {
                  title: concertTitle,
                  detail: 'Play țambal with the I.T.B. orchestra',
                  badge: 'GPS',
                  select: () => life.trackStation('concert'),
                },
              ]
            : []),
          ...(id === 'unirea'
            ? [
                {
                  title: 'Confecții',
                  detail: 'Through the central doors and to your right',
                  badge: 'GPS',
                  select: () => life.trackStation('clothes'),
                },
                {
                  title: 'Electrice',
                  detail: 'Portable radios · first counter on the left',
                  badge: 'GPS',
                  select: () => life.trackStation('electro'),
                },
                {
                  title: 'Menaj',
                  detail: 'Enamel cookware · behind the radios',
                  badge: 'GPS',
                  select: () => life.trackStation('pots'),
                },
              ]
            : []),
          to('guide', 'Open the album', 'Eight stops around the city'),
          close('Înapoi', 'Back to the street'),
        ],
      }
    }
    case 'article': {
      const e = editions[life.edition]
      return {
        issuer: e.day + ' ' + e.year + ' · Arhiva familiei',
        title: e.headline,
        text: e.column,
        choices: [
          life.atKiosk
            ? to('paper', 'Next clipping', 'Vasile’s bundle')
            : to('collection', 'More editions', 'Open the file'),
          close('Închide ziarul', 'Fold the paper'),
        ],
      }
    }
    case 'ration':
    case 'fruit': {
      const fruit = page === 'fruit'
      return {
        issuer: 'Cartelă de familie · B ' + String(b.shifts + 1).padStart(4, '0'),
        title: fruit ? 'Fructe și legume' : 'Alimentara',
        speaker: fruit ? 'Rodica' : 'Doina',
        text: fruit
          ? 'Am scos ultima lădiță. Aveți și bani mărunți?'
          : 'Arătați cartela, vă rog. Următoarea aprovizionare, după schimbul doi.',
        stamp: 'One parcel per shift',
        choices: orders[page].map((parcel, i) => ({
          title: names(parcel),
          detail: fruit
            ? 'Fresh oranges'
            : ['The neighbours need these', 'Extra bread & cooking oil', 'The full allocation'][i],
          badge: lei(cost(parcel)),
          select: () => life.purchaseOrder(page, i),
        })),
      }
    }
    case 'basket':
      return {
        issuer: 'Scara B · etajul 4',
        title: 'Un drum pentru doi',
        speaker: 'Tanti Mioara',
        text: 'Eu stau la rând și pentru vecina de la patru. Îmi aduci o pâine, o sticlă cu lapte și o portocală?',
        choices: [
          {
            title: 'Deliver the groceries',
            detail: 'Bread ×1 · milk ×1 · orange ×1',
            badge: '+42 lei',
            select: () => life.deliver(),
          },
          close('Mai târziu', 'Both queues are on this street'),
          {
            title: 'Scara B',
            detail: 'Find your flat beside the fruit stall',
            badge: 'GPS',
            select: () => life.trackStation('landing'),
          },
        ],
      }
    case 'shelf':
      return {
        issuer: 'Alimentara · Raionul conserve',
        title: 'Conserve',
        speaker: 'Irina',
        text: 'Muștar de Bârlad pe trei rafturi. În spate am și mazăre. Cu aia pot să te servesc fără cartelă.',
        choices: [
          buy('tinned'),
          {
            title: 'Acasă la bloc',
            detail: 'Cook on the stove behind the fruit stand',
            badge: 'GPS',
            select: () => life.trackStation('landing'),
          },
        ],
      }
    case 'inspection':
    case 'press': {
      const inspect = page === 'inspection'
      return {
        issuer: 'Întreprinderea 23 August · fișă de pontaj',
        title: lineName[page],
        speaker: inspect ? 'Nelu' : 'Paula',
        text: inspect
          ? 'Eight parts. Accept only 62–66 mm hubs with four holes. They want six approved, even on a bad batch.'
          : 'Stamp eight blanks. Strike while the needle is inside the brass band. The first cycle waits for you.',
        stamp:
          'Handle at least ' +
          decisionsForPay +
          ' parts · 24 lei base · 7 per correct part' +
          (pocket.hasSpanner ? ' + bonuses' : ' · 8/8 wins a spanner'),
        choices: [
          {
            title: 'Start shift',
            detail: inspect ? 'A pass · D return' : 'Space to stamp',
            badge: '8 pcs',
            select: () => life.clockIn(page),
          },
          close('Mai târziu', 'A paid shift refreshes food coupons'),
        ],
      }
    }
    case 'foreman':
      return {
        issuer: 'Întreprinderea 23 August',
        title: 'Biroul maistrului',
        speaker: 'Maistrul Sandu',
        text: 'Vrei la control sau la presă? La șase piese bune ai și primă. Eu nu știu ce ne-au trimis ăia azi.',
        choices: [
          {
            title: 'Control tehnic',
            detail: 'Inspect the hubs on the left',
            select: () => life.trackStation('inspection'),
          },
          {
            title: 'Presa mecanică',
            detail: 'Time each stroke on the right',
            select: () => life.trackStation('press'),
          },
          {
            title: 'PECO',
            detail: 'Earn extra with a Sunday delivery',
            badge: 'GPS',
            select: () => life.trackStation('peco'),
          },
        ],
      }
    case 'slip': {
      const work = life.result!,
        net = work.salary.net
      return {
        issuer: 'Stat de plată · 23 August',
        title: net ? 'Salariu net' : 'Schimb incomplet',
        text:
          work.perfect && !b.spanner && b.checks === 1
            ? 'Bonus · Cheie franceză. Press 5 to equip your spanner. Repairs are now faster. Both queues have new stock.'
            : net
              ? 'Both food counters have a new delivery. Bring your ration card.'
              : 'You need to handle at least four of the eight parts to get paid.',
        stamp: net ? 'Achitat' : 'Anulat',
        choices: [
          close('Ieșire din tură', 'Return to the factory floor'),
          { title: 'Another shift', detail: lineName[work.line], select: () => life.clockIn(work.line) },
          go('line', 'Alimentara', 'Mark both queues on your map'),
          {
            title: 'PECO',
            detail: 'Take a Sunday delivery by car',
            badge: 'GPS',
            select: () => life.trackStation('peco'),
          },
        ],
      }
    }
    case 'cafe':
      return {
        issuer: 'Cofetăria · Universitate',
        title: 'Casa Dulce',
        speaker: 'Geta',
        text: 'Amandinele le-am făcut azi. Dacă vreți cafea, am numai amestec.',
        choices: [buy('cake'), buy('fizz'), buy('coffee')],
      }
    case 'parts':
      return {
        issuer: 'Cooperativa · Piese și accesorii',
        title: 'Tehnometal',
        speaker: 'Emil',
        text: 'Trusa o ții în portbagaj. Dacă n-ai timp de pierdut, te scoate din încurcătură.',
        choices: [
          buy('kit'),
          {
            title: 'Închirieri auto',
            detail: 'Hire a car from the next counter',
            badge: 'GPS',
            select: () => life.trackStation('hire'),
          },
          {
            title: 'Cheie franceză',
            detail: 'Spanner · heavy sweep & faster repairs',
            badge: pocket.hasSpanner ? 'Equip · 5' : lei(spannerPrice),
            select: () => life.equipSpanner(),
          },
          {
            title: b.signal ? 'Rachete de semnalizare' : 'Pistol de semnalizare',
            detail: b.signal
              ? 'Three flares · ' + b.flares + ' on hand'
              : 'Signal pistol · four flares to dazzle patrols',
            badge: lei(b.signal ? flarePrice : signalKitPrice),
            select: () => life.equipSignal(),
          },
        ],
      }
    case 'bank':
      return {
        issuer: 'Casa de Economii și Consemnațiuni',
        title: 'Agenția CEC',
        speaker: 'Sanda',
        text: 'Keep 200 lei in savings for complimentary car hire. You have ' + lei(b.savings) + ' on deposit.',
        choices: [
          ...[50, 200, -50, -b.savings]
            .filter((v, i, a) => v && a.indexOf(v) === i && v >= -b.savings)
            .map((n) => ({
              title: n > 0 ? 'Depunere' : 'Restituire',
              detail: n > 0 ? 'Deposit cash' : 'Withdraw savings',
              badge: lei(Math.abs(n)),
              select: () => life.bank(n),
            })),
          to(
            'cec',
            'Libretul tatei',
            b.passbook >= 3 ? 'Collect the red 1300' : 'Enter Dad’s book in the Dacia draw',
            'CEC'
          ),
        ],
      }
    case 'hire':
      return {
        issuer: 'Oficiul național de turism',
        title: 'Închirieri auto',
        speaker: 'Ileana',
        text: 'T calls your rental until you change cars. Save 200 lei at CEC for free hire.',
        choices: rentals.map(({ id, detail }) => {
          const fee = rentalFee(id, b.savings)!
          return {
            title: garageName(id),
            detail,
            badge: fee ? lei(fee) : 'CEC',
            select: () => life.rent(id, fee),
          }
        }),
      }
    case 'paper': {
      const i = life.nextPaper
      if (i < 0)
        return {
          issuer: 'Difuzarea presei',
          title: 'Dosar complet',
          text: 'All four editions have dates. The clippings are in your bag.',
          choices: [
            to('collection', 'Arhiva familiei', 'Read the four papers again'),
            go('see-press', 'Casa Scînteii', 'Find the printing works'),
          ],
        }
      const e = editions[i]
      return {
        issuer: 'Difuzarea presei · ' + e.day,
        title: e.headline,
        speaker: 'Vasile',
        text: e.column,
        stamp: 'Which year?   +6 lei',
        choices: e.years.map((year, j) => ({
          title: String(year),
          detail: 'File this edition',
          select: () => life.datePaper(i, j),
        })),
      }
    }
    case 'host':
      return {
        issuer: 'Satul Nou · 20 decembrie',
        title: 'Acasă la Veta',
        speaker: 'Tanti Veta',
        text: b.ignat
          ? 'Nu-i lăsa pe oameni să aștepte. Mai sunt porții la masă.'
          : 'Pe toți i-am chemat de Ignat. Petre s-a dus după lemne. Tu te-ai hotărât ce facem cu porcul?',
        choices: [
          {
            title: b.ignat ? 'Masa de Ignat' : 'Go to the pen',
            detail: b.ignat ? 'Find the family meal' : 'Visit the pig and choose what to do',
            select: () => life.trackStation(b.ignat ? 'table' : 'pen'),
          },
          close('Mai stau puțin', 'Explore the courtyard'),
        ],
      }
    case 'pen':
      return {
        issuer: 'Satul Nou · 20 decembrie',
        title: 'Ignatul',
        speaker: 'Nea Petre',
        text: 'The family is ready for the traditional meal. You may feed the pig or take part in the sacrifice off screen.',
        choices: [
          { title: 'Feed the pig', detail: 'Leave a piece of bread', badge: '1 loaf', select: () => life.feed() },
          to('confirm', 'Sacrifice the pig', 'Continue to the family’s decision'),
          close('Leave the pen', 'Come back another time'),
        ],
      }
    case 'confirm':
      return {
        issuer: 'Satul Nou · ziua de Ignat',
        title: 'La masa familiei',
        text: 'This will sacrifice the pig and skip ahead to pomana porcului. The pig will be gone from the pen on future visits.',
        choices: [
          close('Keep the pig', 'Return to the yard'),
          { title: 'Sacrifice the pig', detail: 'Fade to the shared winter meal', select: () => life.celebrate() },
        ],
      }
    case 'table':
      return {
        issuer: 'Satul Nou · bucătăria de vară',
        title: b.ignat ? 'Pomana porcului' : 'Masa din curte',
        speaker: 'Tanti Veta',
        text: b.ignat
          ? 'Ia și du-le oamenilor porțiile. Uite, două sunt pentru tine.'
          : 'La schimb pentru o sticlă de ulei îți dau două pâini, din cuptorul nostru.',
        choices: [
          ...(b.ignat
            ? [table()]
            : life.fed > 0 && !life.seated
              ? [
                  {
                    title: 'Stai la masă',
                    detail: 'Sit down with the family. The pig stays in the pen.',
                    select: () => life.sitDown(),
                  },
                ]
              : []),
          {
            title: 'Trade for bread',
            detail: 'One bottle of oil for two fresh loaves',
            select: () => life.trade(),
          },
          ...(b.ignat
            ? []
            : [{ title: 'La coteț', detail: 'Visit the pig pen', select: () => life.trackStation('pen') }]),
        ],
      }
  }
}
