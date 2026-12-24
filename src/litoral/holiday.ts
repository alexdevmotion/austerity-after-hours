import { atSea } from '../litoral.ts'
import { distance } from '../world.ts'
import type { Life } from '../life/life.ts'
import { stations, type Station } from '../life/places.ts'
import type { Choice, Form } from '../life/counters.ts'
import { Dance } from './ring.ts'
import { GardenChess, studies } from './chess.ts'
import { onCourt } from './beach.ts'
import { Volleyball } from './volleyball.ts'
import { finds, found } from './epava/finds.ts'

export const beachStops = [
  { id: 'seaClub', radius: 4.39, verb: 'Salvamar · Swimming & regatta' },
  { id: 'lakeClub', radius: 4.38, verb: 'Boats · Lake slalom' },
  { id: 'camp', radius: 5.18, verb: 'B.T.T. · Holiday desk' },
  { id: 'forum', radius: 3.64, verb: 'Hotel Forum · Check in' },
  { id: 'loudspeaker', radius: 4.65, verb: 'Radio Vacanța · Dedications' },
  { id: 'lostKey', radius: 2.66, verb: 'A brass key in the sand' },
  { id: 'catalin', radius: 3.61, verb: 'Cătălin · Meet at the Obelisk' },
  { id: 'discoteca', radius: 6.62, verb: 'Disco Ring · Dance' },
  { id: 'beach', radius: 5.21, verb: 'Join Dana · Beach volleyball' },
  { id: 'board', radius: 5.63, verb: 'Giant chess · Mate in two' },
] as const
export type HolidayPage =
  (typeof beachStops)[number]['id'] | 'holiday' | 'plaja' | 'verdict' | 'nauticalResult' | 'logbook'
const pass = 'Bilet la mare'

const arrowKeys: Record<string, string> = {
  KeyA: 'ArrowLeft',
  KeyW: 'ArrowUp',
  KeyD: 'ArrowRight',
  KeyS: 'ArrowDown',
}

/** Only durable outcomes belong to the family ledger. A game on the
 * beach borrows the camera and returns the hero to the same footprint. */
export class Holiday {
  private readonly life: Life
  dedication = 0
  disc?: Dance
  match?: Volleyball
  chess?: GardenChess
  private result?: Form
  constructor(life: Life) {
    this.life = life
  }
  get active() {
    return !!(this.disc || this.match || this.chess)
  }
  get time() {
    return this.disc?.time ?? this.match?.time ?? this.chess?.time ?? 0
  }
  get fee() {
    return this.life.g.pocket.book.shifts ? 28 : 62
  }
  get stamps() {
    const b = this.life.g.pocket.book
    return +b.forum + +(b.hotelKey === 2) + +(b.mates === 7) + +(b.volleyWins > 0) + +(b.dance >= 65)
  }
  reset() {
    this.disc = undefined
    this.match = undefined
    this.chess = undefined
    this.result = undefined
  }
  /** The fifth stamp closes the summer, once its card is put away. The ledger
   * remembers it, so a reload in between still pays and nothing pays twice. */
  farewell() {
    const g = this.life.g
    if (this.stamps < 5 || g.pocket.book.summer || !atSea(g.player)) return
    if (!g.pocket.post('Bilet la mare · complet', 55, {}, { summer: true })) return
    g.cue('applause')
    g.notice('Bilet la mare   /   Five stamps complete   ·   +55 lei', 6)
    g.line('Radio Vacanța|Tovarășul Ilie are biletul complet. Ne vedem la anul!')
  }
  private voucher() {
    const l = this.life,
      p = l.g.pocket
    if (l.panel !== 'camp' || p.book.holiday || distance(l.g.player, stations.camp) > 5.2) return
    if (!p.post('B.T.T. · Costinești', -this.fee, {}, { holiday: true }))
      return l.error('Not enough lei. A paid shift at 23 August brings the price down to 28 lei.')
    l.show('camp')
    l.message = 'Paid · Your room and Dacia are covered.'
    l.g.cue('till')
  }
  private takeKey() {
    const l = this.life,
      g = l.g
    if (g.pocket.book.hotelKey || distance(g.player, stations.lostKey) > 2.7) return
    if (!g.pocket.post('', 0, {}, { hotelKey: 1 })) return
    l.trackStation('catalin')
    g.cue('key')
    g.notice('Forum 208   /   Meet Cătălin at the Obelisk')
    g.save(g.state)
  }
  private handOver() {
    const l = this.life,
      g = l.g
    if (g.pocket.book.hotelKey !== 1 || distance(g.player, stations.catalin) > 3.7) return
    if (!g.pocket.post('Cheia de la 208', 24, {}, { hotelKey: 2 })) return
    l.show('catalin')
    l.message = 'Key returned   /   +24 lei'
    g.cue('delivered')
    g.save(g.state)
  }
  private request() {
    const l = this.life,
      g = l.g,
      p = g.pocket
    if (!l.beach.atRadio && (l.panel !== 'loudspeaker' || distance(g.player, stations.loudspeaker) > 4.7)) return
    if (!p.post('Radio Vacanța · dedicație', -1, {}, { requests: p.book.requests + 1 }))
      return l.error('You need 1 leu for a request.')
    this.dedication++
    l.close()
    g.notice('For Dana   /   Listen to the loudspeaker')
  }
  private sleepUntil(hour: number) {
    const l = this.life,
      g = l.g,
      p = g.pocket
    if (l.panel !== 'forum' || distance(g.player, stations.forum) > 3.7) return
    const cost = p.book.holiday ? 0 : 12
    if (!p.post('Hotel Forum · cazare', -cost, {}, { forum: true }))
      return l.error('You need 12 lei or a B.T.T. pass.')
    l.close()
    l.setClock(hour)
    g.hero.hp = g.state.health = 100
    l.energy = Math.max(l.energy, g.time + 60)
    g.cue('door')
    g.notice('Forum   /   ' + l.clockText + '   ·   Full health & a minute of sprint')
    g.save(g.state)
  }
  private recall() {
    const l = this.life
    if (!l.g.summerCar()) return l.error('No safe parking place. Move onto the street and try again.')
    l.close()
  }
  page(page: HolidayPage): Form {
    const l = this.life,
      g = l.g,
      p = g.pocket,
      b = p.book
    const to = (id: Station, title: string, detail: string, badge = 'GPS'): Choice => ({
      title,
      detail,
      badge,
      select: () => l.trackStation(id),
    })
    const guide = (title = 'Programul taberei', detail = 'Find the beach, hotel and late shows'): Choice => ({
      title,
      detail,
      select: () => l.show('holiday'),
    })
    const key =
      b.hotelKey === 1
        ? to('catalin', 'Camera 208', 'Bring the key to Cătălin at the Obelisk')
        : b.hotelKey === 0
          ? to('lostKey', 'Cheia din nisip', 'Look north, opposite the wreck of the Evangelia')
          : to('loudspeaker', 'Radio Vacanța', 'Ask Gelu for a dedication · 1 leu')
    const car: Choice = {
      title: 'Dacia 1310 TX',
      detail: 'Call the blue car with the luggage rack',
      badge: 'B.T.T.',
      select: () => this.recall(),
    }
    const bed = to('forum', 'Hotel Forum', 'Rest until sunrise, noon or the evening dance')
    const ball = to('beach', 'Volei pe plajă', 'Play a doubles match with Dana', b.volleyWins ? 'Won' : 'GPS')
    const club = to('discoteca', 'Disco Ring', 'Dance to Ora de bronz', b.dance ? b.dance + '%' : 'GPS')
    const pay = b.holiday ? 'Included' : '12 lei'
    switch (page) {
      case 'plaja':
        return l.beach.page(() => this.request())
      case 'seaClub':
      case 'lakeClub':
        return l.aquatics.page(page)
      case 'nauticalResult':
        return l.aquatics.receipt ?? this.page('holiday')
      case 'logbook':
        return l.aquatics.ship.page()
      case 'camp':
        return {
          issuer: 'Biroul de Turism pentru Tineret',
          title: b.holiday ? 'Bun venit la mare!' : pass,
          speaker: 'Nadia',
          text: b.holiday
            ? '„Cu biletul ăsta vă cazați la Forum.” Show your pass at the hotel. Ask me for the blue Dacia any time.'
            : b.shifts
              ? '„De la uzină? Vă trec la sindicat.” Your pay slip cuts the fare. A room, entry to Ring and the blue Dacia all summer.'
              : '„Cu sindicatul sau pe cont propriu?” A pass covers Hotel Forum, Disco Ring and the blue Dacia. Work a factory shift for a discount.',
          stamp: b.holiday ? 'B.T.T.' : undefined,
          choices: [
            b.holiday
              ? bed
              : {
                  title: b.shifts ? 'Bilet prin sindicat' : 'Pe cont propriu',
                  detail: b.shifts
                    ? 'Union rate · reduced from 62 lei'
                    : 'Buy the summer pass · 28 lei after a shift',
                  badge: this.fee + ' lei',
                  select: () => this.voucher(),
                },
            guide(),
            ball,
            b.hotelKey === 1 ? key : to('loudspeaker', 'Radio Vacanța', 'Hear the lost property notice'),
            ...(b.holiday ? [car] : [to('foreman', 'Uzina 23 August', 'Work a shift for the union rate')]),
          ],
        }
      case 'holiday':
        return {
          issuer: 'Costinești · August 1989',
          title: pass,
          stamp: this.stamps + ' / 5',
          text: 'Stay at Forum, find the lost key, beat the beach team, solve three diagrams and score 65% at Ring.',
          choices: [
            ...(b.holiday ? [car] : [to('camp', 'Biroul B.T.T.', 'Room, club and a Dacia', this.fee + ' lei')]),
            bed,
            ball,
            b.hotelKey === 0 ? to('loudspeaker', 'Anunț la radio', 'A room key is missing. Talk to Gelu.') : key,
            to(
              'board',
              'Șah la lac',
              'Three problems in the lakeside garden',
              [1, 2, 4].filter((i) => b.mates & i).length + ' / 3'
            ),
            club,
            to(
              'seaClub',
              'Salvamar',
              'Swim, race or row to the wreck',
              b.swimTime && b.seaTime ? 'Stamped' : 'GPS'
            ),
            to('lakeClub', 'Baza nautică', 'Try the slalom on the lagoon', b.lakeTime ? 'Stamped' : 'GPS'),
            to(
              'seaClub',
              'Epava E. Evangelia',
              'Row out, climb the rope ladder at the stern and look around',
              found(b.epava) + ' / ' + finds.length
            ),
            { title: 'Sacoșa mea', detail: 'Return to your bag', select: () => l.show('bag') },
          ],
        }
      case 'forum':
        return {
          issuer: 'Costinești · Recepție',
          title: 'Hotel Forum',
          speaker: 'Silvia',
          text: b.holiday
            ? '„V-am păstrat camera cu vedere la mare.” Rest as long as you like on your B.T.T. pass.'
            : '„Mai avem o cameră.” A bed costs 12 lei. A holiday pass covers every stay.',
          choices: [
            {
              title: 'Răsăritul',
              detail: '06:15 · Sunrise by the wreck',
              badge: pay,
              select: () => this.sleepUntil(6.25),
            },
            {
              title: 'La plajă',
              detail: '11:30 · A clear morning on the sand',
              badge: pay,
              select: () => this.sleepUntil(11.5),
            },
            {
              title: 'Seară de dans',
              detail: '20:15 · In time for Disco Ring',
              badge: pay,
              select: () => this.sleepUntil(20.25),
            },
            guide(),
          ],
        }
      case 'loudspeaker':
        return {
          issuer: 'Radio Vacanța · Stație de amplificare',
          title: 'La microfon',
          speaker: 'Gelu',
          text:
            b.hotelKey === 2
              ? '„Ați auzit? Și-a găsit cheia!” One leu for a dedication. Stand by a speaker and listen for your request.'
              : b.hotelKey === 1
                ? '„Ai găsit-o? E la Obelisc, cu gașca.” Take it to Cătălin from Brașov.'
                : '„Cătălin din Brașov a pierdut cheia.” He last had it by the shipwreck. Look for the wooden tag on the sand.',
          choices: [
            ...(b.hotelKey === 2 ? [] : [key]),
            {
              title: 'O dedicație pentru Dana',
              detail: 'Play “Ultimul tren spre mare” for your teammate',
              badge: '1 leu',
              select: () => this.request(),
            },
            ball,
            guide(),
          ],
        }
      case 'lostKey':
        return {
          issuer: 'Hotel Forum · 208',
          title: 'Cheia lui Cătălin',
          text: 'Sun-bleached wood, a brass key and a room number. The tag is still warm from the sand.',
          choices: [
            {
              title: 'Ia cheia',
              detail: 'Pick it up and find Cătălin by the Obelisk',
              select: () => this.takeKey(),
            },
          ],
        }
      case 'catalin':
        return {
          issuer: 'La Obelisc · Brașov',
          title: 'Camera 208',
          speaker: 'Cătălin',
          text:
            b.hotelKey === 2
              ? '„Să trăiești! Eu o căutam în mare.” Thanks for saving my deposit. We’re heading to Ring tonight.'
              : b.hotelKey === 1
                ? '„Asta e! Două sute opt!” That’s the one. I thought I’d have to sleep on the beach.'
                : '„Am scotocit nisipul toată ziua.” I had it with me this morning, opposite the wreck. Room 208. Can you look?',
          choices: [
            b.hotelKey === 1
              ? {
                  title: 'Poftim cheia',
                  detail: 'Give Cătălin his key',
                  badge: '+24 lei',
                  select: () => this.handOver(),
                }
              : key,
            club,
            guide(),
          ],
        }
      case 'discoteca':
        return {
          issuer: 'Disco Ring · 128 BPM',
          title: 'Ora de bronz',
          text: 'Follow the arrows on the beat with WASD or the cursor keys. Eight beats to warm up. Reach 65% to win 32 lei once.',
          choices: [
            {
              title: 'La dans!',
              detail: '30 seconds · watch the lit square',
              badge: b.holiday ? 'B.T.T.' : '3 lei',
              select: () => this.startDance(),
            },
            guide(),
          ],
        }
      case 'board':
        return {
          issuer: 'Șah în aer liber · Alb la mutare',
          title: 'Șah pe malul lacului',
          text: 'Mate as White. Choose a piece, then a lit square. H gives a hint. Each diagram pays 12 lei on the first solution.',
          choices: studies.map((study, i) => ({
            title: i + 1 + ' · ' + study.title,
            detail: 'Mate in ' + study.moves,
            badge: b.mates & (1 << i) ? 'Solved' : '+12 lei',
            select: () => this.startChess(i),
          })),
        }
      case 'beach':
        return {
          issuer: 'Cupa B.T.T. · 2 × 2',
          title: 'Volei pe plajă',
          text: 'Dana covers the right. Move with WASD or let Ilie chase the ball. Tap J to play it, then V for a spike on Dana’s set. First to five wins.',
          choices: [
            {
              title: 'Hai, Ilie!',
              detail: 'Play with Dana against Ana and Mircea',
              badge: b.volleyWins ? 'Rematch' : '+45 lei',
              select: () => this.startMatch(),
            },
            guide(),
          ],
        }
      case 'verdict':
        return this.result ?? this.page('holiday')
    }
  }
  private startChess(i: number) {
    if (distance(this.life.g.player, stations.board) > 5.7) return
    this.life.close()
    this.chess = new GardenChess(i)
  }
  private startDance() {
    const l = this.life,
      g = l.g,
      p = g.pocket
    if (distance(g.player, stations.discoteca) > 6.7) return
    if (!p.book.holiday && !p.post('Disco Ring', -3)) return l.error('Entry is 3 lei. A B.T.T. pass covers it.')
    if (!((l.hour >= 13 && l.hour < 15) || (l.hour >= 18 && l.hour < 22))) l.setClock(20.25)
    l.close()
    this.disc = new Dance()
  }
  private startMatch() {
    const l = this.life,
      g = l.g
    if (distance(g.player, stations.beach) > 5.3 && !onCourt(g.player)) return
    l.close()
    this.match = new Volleyball((event, p) => g.sound(event, p))
  }
  private finish(kind: 'board' | 'discoteca' | 'beach', title: string, text: string, won: boolean, stamp: string) {
    const l = this.life,
      g = l.g
    this.reset()
    this.result = {
      issuer: 'Costinești · B.T.T.',
      title,
      text,
      stamp,
      choices: [
        {
          title: kind === 'board' ? 'Altă problemă' : 'Încă o dată',
          detail: kind === 'board' ? 'Choose another diagram' : 'Play again',
          select: () => l.show(kind),
        },
        { title: 'Pe plajă', detail: 'Back to the beach', select: () => l.close() },
        { title: 'Programul taberei', detail: 'What else is on?', select: () => l.show('holiday') },
      ],
    }
    l.show('verdict')
    g.cue(won ? 'applause' : 'paper')
    g.save(g.state)
  }
  tick(keys: ReadonlySet<string>, dt: number) {
    const p = this.life.g.pocket
    const d = this.disc,
      c = this.chess,
      m = this.match
    if (d) {
      d.tick(dt)
      if (!d.done) return
      p.refresh()
      const win = d.score >= 65
      const prize = win && p.book.dance < 65 ? 32 : 0
      const paid = d.score > p.book.dance && p.post('Disco Ring · concurs', prize, {}, { dance: d.score })
      this.finish(
        'discoteca',
        win ? 'Regii ringului' : 'Ora de bronz',
        d.perfect +
          ' perfect · ' +
          d.good +
          ' on beat · ' +
          d.best +
          ' in a row. ' +
          (paid && prize ? 'First dance prize   +32 lei' : win ? 'Keep dancing!' : 'Reach 65% for the prize.'),
        win,
        d.score + '%'
      )
    } else if (c) {
      const prior = c.slide
      c.tick(dt)
      if (prior !== c.slide && c.slide) this.life.g.cue('key')
      if (!c.won || c.waiting) return
      p.refresh()
      const mask = 1 << c.index
      const paid = !(p.book.mates & mask) && p.post('Șah pe plajă', 12, {}, { mates: p.book.mates | mask })
      this.finish(
        'board',
        'Șah mat!',
        c.study.title + ' · ' + c.study.note + (paid ? ' First solution   +12 lei' : ''),
        true,
        'Mat'
      )
    } else if (m) {
      m.tick(keys, dt)
      if (!m.done) return
      p.refresh()
      const win = m.ours > m.theirs
      const paid =
        win && p.post('Volei pe plajă', p.book.volleyWins ? 0 : 45, {}, { volleyWins: p.book.volleyWins + 1 })
      this.finish(
        'beach',
        win ? 'Cupa e a noastră!' : 'Mai încercăm?',
        m.rallies +
          ' rallies · ' +
          m.spikes +
          ' spikes · ' +
          m.digs +
          ' digs. ' +
          (paid && p.book.volleyWins === 1
            ? 'First victory   +45 lei'
            : win
              ? 'The beach is yours.'
              : 'Try V when Dana sets the ball.'),
        win,
        m.ours + ' – ' + m.theirs
      )
    }
  }
  key(code: string) {
    if (code === 'Escape' || code === 'KeyX') {
      this.reset()
      return
    }
    const key = arrowKeys[code] ?? code
    if (this.disc) return this.disc.tap(key)
    if (this.match) return this.match.tap(code)
    const c = this.chess
    if (!c) return
    if (key === 'KeyR') c.restart()
    else if (key === 'KeyH') c.assist()
    else if (key === 'ArrowLeft') c.walk(-1, 0)
    else if (key === 'ArrowRight') c.walk(1, 0)
    else if (key === 'ArrowUp') c.walk(0, 1)
    else if (key === 'ArrowDown') c.walk(0, -1)
    else if (['Space', 'Enter', 'KeyE', 'KeyJ'].includes(key)) c.select()
    else return
    this.life.g.cue('key')
  }
}
