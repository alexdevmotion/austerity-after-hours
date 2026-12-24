import { extras, found } from '../litoral/epava/finds.ts'
import { courses as roadTrials } from '../carpati/rally.ts'
import { readStory, stages } from '../story.ts'
import { courses, type Trial } from '../litoral/waters.ts'
import type { Simulation } from '../simulation.ts'
import type { Archive } from '../plan/archive.ts'
import type { Point } from '../world.ts'

export const meritKey = 'after-hours:achievements:v1'
export const trials = ['swimTime', 'lakeTime', 'seaTime'] as const satisfies readonly Trial[]
export const goldTime = (id: Trial) => Math.round(courses[id].gold * 100)

export const medals = {
  shift: {
    title: 'Avizierul',
    goal: 'Read Mara’s bill outside the Ministry in Cotroceni.',
    hint: 'Start a story and follow the gold marker on foot.',
  },
  backup: {
    title: 'Citire la distanță',
    goal: 'Get the stolen meter through the cordon.',
    hint: 'Drive 180 m with the meter aboard.',
  },
  broadcast: {
    title: 'Going live',
    goal: 'Show the Party pool on state television.',
    hint: 'Hold the signal at the television tower.',
  },
  house: {
    title: 'S-a dat apă!',
    goal: 'Divert the Party’s hot water.',
    hint: 'Open the valves at the first-floor dispatch console.',
  },
  combo: {
    title: 'In triplicate',
    goal: 'Land the finisher in a three-hit combo.',
    hint: 'Chain quick strikes with J or the left mouse button.',
  },
  parry: {
    title: 'Counteroffer',
    goal: 'Deflect an incoming strike with a timed guard.',
    hint: 'Press G just before the hit lands.',
  },
  spectrum: {
    title: 'Full spectrum',
    goal: 'Land a hit with each weapon on the street or in Sound check.',
    total: 3,
  },
  contender: {
    title: 'Main event',
    goal: 'Win all three rounds at Luna Park.',
    hint: 'Choose The night shift in After dark to enter the ring.',
  },
  takeover: {
    title: 'Hot seat',
    goal: 'Take the wheel from a civilian driver.',
    hint: 'Walk up to traffic at a red light and press F.',
  },
  patrol: {
    title: 'State property',
    goal: 'Take a patrol car or van from its driver.',
    hint: 'Press F by a patrol car or try Motorcade in After dark.',
  },
  redline: {
    title: 'Redline',
    goal: 'Reach 160 km/h behind the wheel.',
    hint: 'Try a sports car from the Garage on a long boulevard.',
  },
  getaway: {
    title: 'Off the radar',
    goal: 'Escape a five-star Garage pursuit.',
    hint: 'Choose Pursuit in the Garage and lose all five stars.',
  },
  paper: {
    title: 'I exist',
    goal: 'Obtain a certificate of existence.',
    hint: 'Open the map and press G to follow Dosar cu șină.',
    total: 3,
  },
  relays: {
    title: 'Air pirate',
    goal: 'Pirate all six radio relays.',
    hint: 'Track the closest relay from the City tab on the map.',
    total: 6,
  },
  tapes: {
    title: 'Please rewind',
    goal: 'Recover all eight lost video tapes.',
    hint: 'Open the map and press V for tape locations.',
    total: 8,
  },
  jobs: {
    title: 'Moonlighting',
    goal: 'Recover the five annexes of Planul cincinal.',
    hint: 'Complete every assignment under Street jobs.',
    total: 5,
  },
  journey: {
    title: 'Grand tour',
    goal: 'Visit all four stops on the outer ring.',
    total: 4,
  },
  midnight: {
    title: 'Night rider',
    goal: 'Finish the midnight circuit.',
    hint: 'Track the chequered flag from the City tab on the map.',
  },
  rally: {
    title: 'Gold standard',
    goal: 'Beat the 57-second state rally record.',
    hint: 'Choose the fifth assignment in Street jobs.',
  },
  circuit: {
    title: 'Outer limits',
    goal: 'Finish the outer circuit.',
    hint: 'Start at Băneasa Airport and follow the gates around the ring road.',
  },
  provisions: {
    title: 'Rândul meu',
    goal: 'Wait your turn and buy a ration parcel.',
    hint: 'Start at Alimentara in București ’89. Press E at the back of the milk queue.',
  },
  norm: {
    title: 'Fruntaș',
    goal: 'Handle all eight pieces correctly in one factory shift.',
    hint: 'Check the tolerance and count the holes, or try the press next door.',
  },
  calendar: {
    title: 'Time capsule',
    goal: 'Date all four newspapers from tomorrow.',
    hint: 'Look for Vasile’s newsstand at Universitate.',
    total: 4,
  },
  feast: {
    title: 'Poftă bună',
    goal: 'Serve all three neighbours at the Ignat meal.',
    hint: 'Visit Veta in Satul Nou and follow the table markers.',
    total: 3,
  },
  tuning: {
    title: 'Pe recepție',
    goal: 'Find the evening signal on the television at home.',
    hint: 'Use the tuning dial in No. 16 when the power is on.',
  },
  supper: {
    title: 'Buni vecini',
    goal: 'Cook for two and take a plate to the neighbour at No. 17.',
    hint: 'Take milk and bread to the stove in Scara B, just behind the fruit stand.',
  },
  festival: {
    title: 'Muzicant',
    goal: 'Earn a prize on the țambal at Sala Palatului.',
    hint: 'Take the bus to the hall, then join the musicians. Score at least 45%.',
  },
  album: {
    title: 'La vedere',
    goal: 'Collect all eight landmark postcards.',
    hint: 'Open your bag and choose Vederi din București to find missing cards.',
    total: 8,
  },
  subway: {
    title: 'Magistrala II',
    goal: 'Visit all four underground stations.',
    hint: 'Follow a blue M to the stairs and board a train. One fare covers the whole line.',
    total: 4,
  },
  property: {
    title: 'Obiecte pierdute',
    goal: 'Reunite four owners with their lost property.',
    hint: 'Check the bench beyond the ticket office. Follow the label to the correct station.',
    total: 4,
  },
  prints: {
    title: 'Foto Club',
    goal: 'Photograph the eight landmarks.',
    hint: 'Take the bus, press P, reframe with R and take a photo with Space.',
    total: 8,
  },
  prize: {
    title: '1-B-2436',
    goal: 'Collect the red Dacia 1300 from the savings draw.',
    hint: 'Find Dad’s green savings book beside the rotary phone at home. Ask Sanda at CEC about it.',
  },
  forumKey: {
    title: 'Camera 208',
    goal: 'Return the Hotel Forum key to Cătălin at the Obelisk.',
    hint: 'Search the sand opposite the wreck of the Evangelia, north of the volleyball court.',
  },
  doubles: {
    title: 'La fileu',
    goal: 'Team up with Dana and beat Ana and Mircea at beach volleyball.',
    hint: 'Head north from the Obelisk. Wait for Dana’s set before you spike.',
  },
  checkmate: {
    title: 'Mat pe lac',
    goal: 'Solve all three problems on the giant chessboard.',
    hint: 'Find the board on the north shore of Lake Costinești. Each position counts once.',
    total: 3,
  },
  ringDance: {
    title: 'Ora de bronz',
    goal: 'Score at least 65% on the floor at Discoteca Ring.',
    hint: 'Listen for eight beats before the first step. Follow the arrows in time with the music.',
  },
  swimTime: {
    title: 'Înotător',
    goal: 'Finish Școala de înot at the Salvamar station.',
    event: 'Swim',
  },
  lakeTime: {
    title: 'Canotaj',
    goal: 'Complete Slalom pe lac at the lakeside boat club.',
    event: 'Lake',
  },
  seaTime: {
    title: 'Regata',
    goal: 'Start at Salvamar and row the regatta around the wreck.',
    event: 'Sea',
  },
  tripleGold: {
    title: 'Triplu aur',
    goal: 'Match or beat every gold time on the water.',
    total: 3,
  },
  cable: {
    title: 'Deasupra văii',
    goal: 'Ride the red cable car across the valley.',
    hint: 'Board at Bâlea Lac or Bâlea Cascadă.',
  },
  circuitBoard: {
    title: 'Lumini pe Argeș',
    goal: 'Finish a shift at the Vidraru exhibition.',
    hint: 'Repeat all three patterns on Lidia’s model. Space replays a pattern.',
  },
  saved: {
    title: 'Salvamont',
    goal: 'Find the hikers and call in their rescue.',
    hint: 'Collect a rescue case at the waterfall. Look below the road on the north shore of Bâlea Lac.',
  },
  mountainBook: {
    title: 'Carnet de drum',
    goal: 'Stamp the road book at all five turnouts.',
    hint: 'Visit the A.C.R. gate, Vidraru, Bâlea Lac, Bâlea Cascadă and Cârțișoara.',
    total: 5,
  },
  cheese: {
    title: 'De la stână',
    goal: 'Carry a village delivery to Cabana Bâlea Lac.',
    hint: 'Speak to Leana at the workshop in Cârțișoara.',
  },
  stageDriver: {
    title: 'Copilot',
    goal: 'Complete a timed mountain stage.',
    hint: 'The A.C.R. desk lends you a Dacia 1310 for free. T puts it back on the road for a five-second penalty.',
  },
  passDriver: {
    title: 'Drumul prin nori',
    goal: 'Finish the full Transfăgărășan rally.',
    hint: 'Choose the fourth event at Poarta A.C.R. Follow the road all the way to Cârțișoara.',
  },
  raceGold: {
    title: 'Campion A.C.R.',
    goal: 'Take gold on all three stages and the full rally.',
    hint: 'Enter from the gate. The times on your road book are personal bests.',
    total: 4,
  },
  freeKick: {
    title: 'Regele',
    goal: 'Win a round of free kicks against Hagi’s wall.',
    hint: 'Find the floodlit ground behind the boulevard at Universitate.',
  },
  longLob: {
    title: 'Columbia ’94',
    goal: 'Score from forty metres with the goalkeeper off his line.',
    hint: 'Win a round with Hagi first. Lift the ball from the left touchline.',
  },
  perfectTen: {
    title: '1.00',
    goal: 'Score a perfect ten on Nadia’s beam.',
    hint: 'Hit every element, stay on the line and hold the landing.',
  },
  nightPorter: {
    title: 'Portar de noapte',
    goal: 'Survive a night at Hotel Castel Dracula.',
    hint: 'Take the forest road northeast of the capital over the Borgo Pass.',
  },
  stowaway: {
    title: 'Inventar de epavă',
    goal: 'Find the eight things worth finding aboard the E. Evangelia.',
    hint: 'Swim or row to the wreck off Costinești. A rope ladder hangs at the stern.',
    total: 8,
  },
  morningBell: {
    title: 'Clopotul de dimineață',
    goal: 'Ring the ship’s bell at sunrise.',
    hint: 'It hangs over the forecastle of the wreck. Be there before seven.',
  },
  bowDive: {
    title: 'Trambulina',
    goal: 'Score nine or better for a jump from the bow of the wreck.',
    hint: 'Take a run past the windlass. Tuck in the air, open up before the water.',
  },
  wreckAlbum: {
    title: 'Vedere la mare',
    goal: 'Take a photograph on top of the wreck’s bridge.',
    hint: 'Climb from the chart room to the open deck above the wheel.',
  },
  pila: {
    title: 'Am o cunoștință',
    goal: 'Bring home something money could not buy and put it on the table.',
    hint: 'Open your bag and choose P.C.R. Every dish belongs to somebody you can help.',
  },
  tenEggs: {
    title: 'Zece din zece',
    goal: 'Get ten eggs from the village to No. 16 without breaking one.',
    hint: 'The bus is smooth but curious. A car is private but has springs from 1969.',
  },
  revelion: {
    title: 'Fără discurs',
    goal: 'Hold New Year’s Eve at No. 16.',
    hint: 'Seven dishes are enough. Whoever helped you has a chair.',
  },
  eleven: {
    title: 'Masa plină',
    goal: 'Put all eleven dishes on the table.',
    hint: 'P.C.R. in your bag lists at least two people for each dish.',
    total: 11,
  },
} as const

export type Medal = keyof typeof medals
export const ids = Object.keys(medals) as Medal[]
export const groups = [
  'Story',
  'Combat',
  'Vehicles',
  'City life',
  'Routes',
  'București ’89',
  'Timp liber',
  'Amintiri',
  'Litoral',
  'Nautic',
  'Munții Făgăraș',
  'Transfăgărășan',
  'Legende',
  'Evangelia',
  'Revelion',
]
export const groupSize = ids.length / groups.length
export const tools = ['pulse', 'scatter', 'arc'] as const
export type Feat =
  | 'combo'
  | 'parry'
  | 'contender'
  | 'takeover'
  | 'patrol'
  | 'circuit'
  | 'provisions'
  | 'norm'
  | 'freeKick'
  | 'longLob'
  | 'perfectTen'
  | 'nightPorter'
  | (typeof tools)[number]

export function target(id: Medal) {
  const entry = medals[id]
  return 'total' in entry ? entry.total : 1
}

type Collection = 'spectrum' | 'journey' | 'relays' | 'tripleGold'
const isSet = (id: Medal) => id === 'spectrum' || id === 'journey' || id === 'relays' || id === 'tripleGold'
type Times = Pick<Simulation['pocket']['book'], Trial> & Partial<Simulation['pocket']['book']>
type Milestones = Pick<Simulation['state'], 'stage' | 'hacked' | 'file' | 'best'>

/** Collections use one bit per distinct item. All other marks store a high
 * water mark so a new campaign never undoes previously earned progress. */
export class Profile {
  private marks: Partial<Record<Medal, number>> = {}
  private lastArchive?: Archive
  private archiveSize = -1
  private dirty = false
  readonly pending: Medal[] = []
  readonly times: Partial<Record<Trial, number>> = {}
  last?: Medal
  constructor(
    raw?: string | null,
    private readonly save?: (raw: string) => void,
    private readonly reload?: () => string | null
  ) {
    if (!raw) return
    try {
      const data = JSON.parse(raw)
      for (const id of ids) {
        const n = data?.[id]
        const max = isSet(id) ? (1 << target(id)) - 1 : target(id)
        if (Number.isInteger(n) && n > 0 && n <= max) this.marks[id] = n
      }
      if (ids.includes(data?.last) && this.earned(data.last)) this.last = data.last
    } catch {
      // A damaged collection is independent of the story and street records.
    }
  }
  get count() {
    return ids.filter((id) => this.earned(id)).length
  }
  progress(id: Medal) {
    const n = this.marks[id] ?? 0
    if (!isSet(id)) return n
    let bits = n,
      count = 0
    while (bits) {
      bits &= bits - 1
      count++
    }
    return count
  }
  has(id: Collection, index: number) {
    return !!((this.marks[id] ?? 0) & (1 << index))
  }
  earned(id: Medal) {
    return this.progress(id) === target(id)
  }
  private mark(id: Medal, n = 1) {
    if (n <= (this.marks[id] ?? 0)) return
    this.marks[id] = n
    this.dirty = true
    if (this.earned(id)) {
      this.last = id
      this.pending.push(id)
    }
  }
  private collect(id: Collection, index: number) {
    if (Number.isInteger(index) && index >= 0 && index < target(id))
      this.mark(id, (this.marks[id] ?? 0) | (1 << index))
  }
  private persist() {
    if (!this.dirty) return
    // Another tab may have earned more since this one opened.
    const other = this.reload && new Profile(this.reload())
    for (const id of ids) {
      const n = other?.marks[id]
      if (n) this.marks[id] = isSet(id) ? (this.marks[id] ?? 0) | n : Math.max(this.marks[id] ?? 0, n)
    }
    this.save?.(JSON.stringify({ ...this.marks, last: this.last }))
    this.dirty = false
  }
  earn = (feat: Feat) => {
    if (feat === 'pulse' || feat === 'scatter' || feat === 'arc') this.collect('spectrum', tools.indexOf(feat))
    else this.mark(feat)
    this.persist()
  }
  private records(s: Milestones, campaign: boolean) {
    // A Garage run starts at the 'alex' checkpoint without playing Act I.
    if (campaign) {
      const stage = stages.indexOf(s.stage)
      if (stage >= stages.indexOf('meter')) this.mark('shift')
      if (stage >= stages.indexOf('alex')) this.mark('backup')
      if (stage >= stages.indexOf('gate')) this.mark('broadcast')
      if (s.stage === 'free') this.mark('house')
    }
    if (Number.isInteger(s.file) && s.file <= 3) this.mark('paper', s.file)
    if (Array.isArray(s.hacked)) for (const i of s.hacked) this.collect('relays', i)
    if (Number.isFinite(s.best) && s.best > 0) this.mark('midnight')
  }
  private archive(a: Archive) {
    if (a !== this.lastArchive || a.done.size !== this.archiveSize) {
      this.lastArchive = a
      this.archiveSize = a.done.size
      this.mark('jobs', a.count)
      this.mark('tapes', a.found)
    }
    // A faster rally replay can earn gold without adding another annex.
    if (a.medal) this.mark('rally')
  }
  // The ticket office keeps the best times. Store just the four awards
  // here so a new personal best never reissues a certificate.
  private nautical(data: Times) {
    for (let i = 0; i < trials.length; i++) {
      const id = trials[i],
        time = data[id]
      if (!Number.isSafeInteger(time) || time <= 0 || time >= (this.times[id] ?? Infinity)) continue
      this.times[id] = time
      this.mark(id)
      if (time <= goldTime(id)) this.collect('tripleGold', i)
    }
  }
  private wreck({ epava = 0, leap = 0 }: Partial<Simulation['pocket']['book']>) {
    this.mark('stowaway', found(epava))
    if (epava & extras.sunrise) this.mark('morningBell')
    if (epava & extras.portrait) this.mark('wreckAlbum')
    if (leap >= 90) this.mark('bowDive')
  }
  private summit(book: Partial<Simulation['pocket']['book']>) {
    if (book.crossings) this.mark('cable')
    if (book.samplers) this.mark('circuitBoard')
    if (book.salvage === 3) this.mark('saved')
    if (book.trailBook) this.mark('mountainBook', (book.trailBook & 31).toString(2).replaceAll('0', '').length)
    if (book.dispatches) this.mark('cheese')
    let gold = 0
    roadTrials.forEach((stage, id) => {
      const tape = book.rallyRecords?.[id]
      if (tape?.length !== Math.ceil((stage.end - stage.start) / 465)) return
      const time = tape.at(-1)!
      if (!Number.isSafeInteger(time) || time <= 0) return
      this.mark('stageDriver')
      if (id === 3) this.mark('passDriver')
      if (time <= stage.gold * 100) gold++
    })
    this.mark('raceGold', gold)
  }
  /** Backfill older players' records without replaying past unlocks. */
  restore(story: string | null, archive: Archive, escaped: boolean, times?: Times) {
    if (story) {
      try {
        const s = readStory(story)
        if (stages.includes(s?.stage) && s.hero && s.car && typeof s.driving === 'boolean') this.records(s, true)
      } catch {
        // The archive and pursuit times still count without a checkpoint.
      }
    }
    this.archive(archive)
    if (escaped) this.mark('getaway')
    if (times) {
      this.nautical(times)
      this.wreck(times)
      this.summit(times)
    }
    this.pending.length = 0
    this.persist()
  }
  observe(g: Simulation, stops: readonly Point[]) {
    this.records(g.state, !g.testDrive)
    this.archive(g.plan.archive)
    if (g.pocket) {
      const { papers, portions, checks, ration, baskets } = g.pocket.book
      const count = (n: number) => +!!(n & 1) + +!!(n & 2) + +!!(n & 4) + +!!(n & 8)
      this.mark('calendar', count(papers))
      this.mark('feast', count(portions))
      const { tuned, dinners, bestConcert, visits, metro, returned, prints, passbook } = g.pocket.book
      if (tuned) this.mark('tuning')
      if (dinners) this.mark('supper')
      if (bestConcert >= 45) this.mark('festival')
      this.mark('album', count(visits) + count(visits >> 4))
      this.mark('subway', count(metro))
      this.mark('property', count(returned))
      this.mark('prints', count(prints) + count(prints >> 4))
      if (passbook === 4) this.mark('prize')
      const { hotelKey, volleyWins, mates, dance } = g.pocket.book
      if (hotelKey === 2) this.mark('forumKey')
      if (volleyWins > 0) this.mark('doubles')
      if (Number.isInteger(mates) && mates >= 0 && mates <= 7) this.mark('checkmate', count(mates))
      if (dance >= 65) this.mark('ringDance')
      this.nautical(g.pocket.book)
      this.wreck(g.pocket.book)
      this.summit(g.pocket.book)
      const { table, evenings } = g.pocket.book.pile
      if (table.some((s) => s.id !== 'paine' && s.id !== 'portocale')) this.mark('pila')
      if (table.some((s) => s.id === 'oua' && s.left === 10)) this.mark('tenEggs')
      if (evenings) this.mark('revelion')
      this.mark('eleven', table.length)
      if (checks) this.mark('norm')
      if (ration || baskets) this.mark('provisions')
    }
    if (g.state.driving && g.speed * 3.6 >= 160) this.mark('redline')
    if (g.chaseResult?.escaped) this.mark('getaway')
    if (!this.earned('journey') && !g.state.upstairs) {
      const { x, z } = g.player
      for (let i = 0; i < stops.length; i++) {
        const p = stops[i]
        // Include each roadside venue as well as the timing gate on the ring.
        if ((x - p.x) ** 2 + (z - p.z) ** 2 <= 95 ** 2) this.collect('journey', i)
      }
    }
    this.persist()
  }
}
