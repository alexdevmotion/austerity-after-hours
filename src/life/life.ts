import { basins, fountainStops, halfChannel, riverZ } from '../city/riverPath.ts'
import { viewpoint, views } from '../photo/viewpoints.ts'
import { inPass } from '../carpati.ts'
import { inBorgo } from '../borgo.ts'
import { mountainInterior } from '../carpati/places.ts'
import { Mountain } from '../carpati/mountain.ts'
import { Aquatics } from '../litoral/aquatics.ts'
import { Beach } from '../litoral/beach.ts'
import { Holiday, beachStops } from '../litoral/holiday.ts'
import { Legends, legendStops } from '../legends/index.ts'
import { atSea } from '../litoral.ts'
import { navigation } from '../trails.ts'
import { angle, clamp, distance, sites, start, type Pose, type Point } from '../world.ts'
import { circus } from '../outer.ts'
import { landmarks, lots } from '../outer-capital.ts'
import type { Simulation } from '../simulation.ts'
import type { Actor } from '../physics.ts'
import { Risers } from './risers.ts'
import { counter, type Form, type Page } from './counters.ts'
import {
  goods,
  orders,
  cost,
  spannerPrice,
  signalKitPrice,
  flarePrice,
  flareCapacity,
  type Delivery,
  type Item,
} from './pocket.ts'
import { editions } from './press.ts'
import {
  routes,
  place,
  stations,
  outings,
  neighbours,
  isOuting,
  stopByKey,
  countersOnMap,
  stops,
  sights,
  type Outing,
  type Station,
} from './places.ts'
import { lineName, Shift, type Line } from './shift.ts'
import { boardingPlaces } from '../transit-stops.ts'
import { Bottles } from './bottles.ts'
import { Residents } from './residents.ts'
import { Sunday } from './sunday.ts'
import { Homecoming, homecoming } from './homecoming.ts'
import { Home } from './home.ts'
import { Pile } from '../pile/index.ts'
import { Concert, concertTitle } from './concert.ts'
import { Convertible } from './convertible.ts'
import { Directions } from './footpath.ts'
import { rainfall, snowCover } from './weather.ts'
import { Metro } from '../metro/journey.ts'
import { metroStops } from '../metro-stops.ts'
import { Queue } from './queue.ts'
import type { Wardrobe } from '../models/people.ts'
import { department, rack, radioPrice, enamelPrice, unireaHints } from './unirea.ts'

type Spot = { id: Station; radius: number; verb: string }
const contacts: Spot[] = [
  ...beachStops,
  ...legendStops,
  { id: 'peco', radius: 3.8, verb: 'PECO · Sunday deliveries' },
  { id: 'marquee', radius: 5.2, verb: 'Circul de Stat · Show times' },
  { id: 'circus', radius: 4.65, verb: 'Watch the acrobats' },
  { id: 'concert', radius: 4.65, verb: 'Play țambal · Hora tramvaielor' },
  { id: 'landing', radius: 3.45, verb: 'Scara B · Read your note' },
  { id: 'stove', radius: 3.31, verb: 'Cook supper for two' },
  { id: 'neighbour', radius: 3.32, verb: 'Knock at No. 17' },
  { id: 'phone', radius: 2.19, verb: 'Telephone · Libret CEC' },
  { id: 'wireless', radius: 1.86, verb: 'Gloria 3 · Tune the radio' },
  { id: 'masa', radius: 1.5, verb: 'Masa de Revelion' },
  { id: 'television', radius: 3.65, verb: 'TV · Evening programme' },
  { id: 'clothes', radius: 4.8, verb: 'Confecții · Try on clothes' },
  { id: 'fitting', radius: 3.2, verb: 'Changing room' },
  { id: 'electro', radius: 4.25, verb: 'Electrice · Portable radios' },
  { id: 'pots', radius: 4.05, verb: 'Shop for kitchenware' },
  { id: 'returns', radius: 2.35, verb: 'Nina · Return empty bottles' },
  { id: 'shelf', radius: 2.85, verb: 'Buy tinned food' },
  { id: 'basket', radius: 2.7, verb: 'Talk to Mioara' },
  { id: 'foreman', radius: 3.3, verb: 'Meet the foreman' },
  { id: 'inspection', radius: 4.65, verb: 'Take a shift · Quality control' },
  { id: 'press', radius: 4.65, verb: 'Take a shift · Mechanical press' },
  { id: 'paper', radius: 4.85, verb: 'Vasile · Newspapers from tomorrow' },
  { id: 'cafe', radius: 4.2, verb: 'Order at the cofetărie' },
  { id: 'parts', radius: 3.45, verb: 'Buy car supplies' },
  { id: 'hire', radius: 3.45, verb: 'Hire a car' },
  { id: 'bank', radius: 3.25, verb: 'CEC · Savings account' },
  { id: 'host', radius: 4.65, verb: 'Talk to Veta' },
  { id: 'pen', radius: 3.65, verb: 'Visit the pig pen' },
  { id: 'table', radius: 3.8, verb: 'Visit the family table' },
]
export const homeStop = {
  key: 'afi',
  name: 'AFI Park 1',
  label: 'Cotroceni',
  landing: { ...start, yaw: 0.135 },
  ...start,
}
const stationList = Object.values(stations)
const angleTo = (a: Pose, b: Pose) => Math.atan2(a.x - b.x, a.z - b.z)
type Event = { verb: string; act: () => void; postcard?: boolean; focus?: Actor }
type Transition = {
  name: string
  place: Pose
  duration: number
  at: number
  kind: 'bus' | 'ignat'
  key?: string
  cut: boolean
  onward?: Point
}
export const bitCount = (n: number) => {
  let total = 0
  while (n) {
    n &= n - 1
    total++
  }
  return total
}

export class Life {
  readonly mountain = new Mountain(this)
  readonly aquatics = new Aquatics(this)
  readonly holiday = new Holiday(this)
  readonly beach = new Beach(this)
  readonly legends = new Legends(this)
  readonly bottles = new Bottles(this)
  readonly home = new Home(this)
  readonly family = new Homecoming(this)
  readonly sunday = new Sunday(this)
  readonly convertible: Convertible
  readonly pile = new Pile(this)
  metro?: Metro
  quick?: Outing
  panel?: Page
  form?: Form
  private formRevision = -1
  readonly risers = new Risers()
  panelTime = 0
  readonly residents = new Residents()
  approaching?: { line: Line | 'concert' | 'circus'; until: number }
  selected = 0
  broadcast = false
  rotation = 0
  message = ''
  edition = 0
  atKiosk = false
  shift?: Shift
  result?: Shift
  audience?: number
  concert?: Concert
  review?: Concert
  plate = -1
  moving?: Transition
  energy = 0
  fed = -10
  seated = false
  private clockedIn = Infinity
  drink = -100
  contactUntil = 0
  readonly lines: Queue[]
  constructor(readonly g: Simulation) {
    this.lines = [new Queue(g, 'ration'), new Queue(g, 'fruit')]
    this.convertible = new Convertible(g)
  }

  advancePanel(dt: number) {
    this.panelTime += dt
    if (this.panel === 'broadcast' || this.panel === 'wireless') this.clockOrigin += dt
    this.home.listening?.tick(dt)
  }
  // At normal speed each second advances the household clocks by a minute.
  // Watching the evening programme can advance these clocks without aging
  // a held queue place, a pursuit, or a timed event.
  private clockOrigin = 16 * 60 + 17
  get hour() {
    const evening = this.pile?.hour
    if (evening !== undefined) return evening
    return ((((this.clockOrigin + this.g.time + (this.metro?.elapsed ?? 0)) % 1440) + 1440) % 1440) / 60
  }
  get clockText() {
    const n = Math.floor(this.hour * 60 + 0.00001)
    return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
  }
  setClock(hour: number) {
    this.clockOrigin = hour * 60 - this.g.time
  }
  get busy() {
    return !!(
      this.family.active ||
      this.pile.active ||
      this.mountain.active ||
      this.holiday.active ||
      this.legends.active ||
      this.approaching ||
      this.shift ||
      this.audience !== undefined ||
      this.concert ||
      this.moving ||
      this.panel
    )
  }
  get active() {
    return (
      this.aquatics.active ||
      !!this.mountain.rally ||
      !!this.sunday.phase ||
      this.busy ||
      !!this.queue ||
      !!this.holding?.returning ||
      !!this.metro
    )
  }
  get queue() {
    return this.lines.find((line) => line.waiting)
  }
  get holding() {
    return this.lines.find((line) => line.status === 'held')
  }
  /** Small targets in the same yard stay pinned right up to a handoff. */
  private readonly directions = new Directions()
  private lineEnd?: Pose
  get errand() {
    const pin = this.g.waypoint
    return !!(
      pin &&
      (this.tracked ||
        this.trackedMetro ||
        pin === this.g.state.car ||
        pin === homecoming ||
        viewpoint(pin) ||
        this.bottles.pinned >= 0 ||
        pin === this.lineEnd ||
        stationList.some((p) => p === pin))
    )
  }
  get bagPin() {
    return (!this.queue && this.holding?.goal) || null
  }
  /** Show the other counter without replacing the GPS route back to the
   * moving milk line. Once the seller calls, the bag takes priority. */
  get fruitLead() {
    const milk = this.holding
    if (!milk || milk.id !== 'ration' || milk.ready || this.queue || this.g.waypoint || this.g.pocket.book.fruit)
      return
    const fruit = this.lines.find((line) => line.id === 'fruit')!
    if (fruit.active || distance(this.g.player, stations.ration) > 30) return
    return fruit.goal
  }
  get travelWarning() {
    const place = this.holding
    if (!place) return ''
    return this.lines.every((line) => line.active)
      ? 'Leaving will cost you both places in line.'
      : 'Leaving will cost you your place at ' + place.name + '.'
  }
  walkRoute(goal: Point | null) {
    const g = this.g
    if (!goal || g.state.upstairs || g.state.driving || g.night.active || g.plan.ride || this.busy) return
    if (
      (goal === g.waypoint && (this.errand || g.night.tracked || fountainStops.includes(goal))) ||
      this.bagPin ||
      goal === g.state.car
    )
      return this.directions.route(g.space, g.player, goal, g.time)
    if (goal !== g.target) return
    // Walk to the exposed face of solid mission props. A route to their
    // centre would fail the clearance check and fall back to a straight line.
    const face =
      goal === sites.gate || goal === sites.meter || goal === sites.tower ? { x: goal.x - 1.65, z: goal.z } : goal
    if (distance(g.player, goal) < 72) {
      if (g.onTask) return [g.player, goal]
      const path = this.directions.route(g.space, g.player, face, g.time)
      return face === goal || !path ? path : [...path, goal]
    }
    // A long route begins on a street. Walk out through the actual door
    // before following the street network to the next district.
    const p = g.player
    // A diamond over a far-away building is misleading on foot. Keep it
    // on the next turn, skipping the projection directly under our feet.
    const path = navigation(p, goal, g.viewYaw)
    let i = 1
    // Across the ring road seam the route can start at the last inner
    // intersection, several metres behind the player. Skip that backtrack.
    while (i < path.length - 1) {
      const gap = distance(p, path[i])
      if (gap > 5.2 && (gap > 12 || distance(p, path[i + 1]) >= gap)) break
      i++
    }
    if (i > 1) path.splice(1, i - 1)
    if (path.length > 2 && distance(p, path[1]) > 6.5) {
      // The projection onto a road slips a little with each step in a
      // courtyard. Keep the route to that street stable between replans.
      const first = this.directions.route(g.space, p, path[1], g.time, 3.5)
      if (first && first.length > 2) path.splice(1, 0, ...first.slice(1, -1))
    }
    return path
  }
  get tracked() {
    return this.g.waypoint === homeStop ? homeStop : stops.find((s) => s === this.g.waypoint)
  }
  /** Pick a stop for a pinned front door. The address itself should
   * remain the destination when changing from bus to walking. */
  get connection() {
    const pinned = this.tracked
    if (pinned) return pinned
    const target = this.g.waypoint
    if (!target && !this.g.pin) {
      if (this.g.state.stage === 'petition') return stopByKey('line')
      if (this.g.state.stage === 'tower' && this.currentLot === 'line') return homeStop
    }
    if (!target || (!this.errand && !this.g.night.tracked)) return
    if (inPass(target)) return stopByKey('pass')
    if (inBorgo(target)) return stopByKey('dracula')
    if (atSea(target)) return stopByKey('sea')
    let best: (typeof stops)[number] | typeof homeStop = homeStop
    for (const s of stops) if (distance(s.landing, target) < distance(best.landing, target)) best = s
    return best
  }
  get trackedMetro() {
    return metroStops.find((s) => s.landing === this.g.waypoint)
  }
  get nextPaper() {
    return [2, 0, 3, 1].find((i) => !(this.g.pocket.book.papers & (1 << i))) ?? -1
  }
  get currentLot() {
    const p = this.g.player
    if (Math.max(Math.abs(p.x), Math.abs(p.z)) < 525) return
    return outings.find((id) => distance(p, lots[routes[id].lot]) < (id === 'ignat' ? 85 : 46))
  }
  get winter() {
    if (this.family.active) return 1
    const { x, z } = this.g.player
    // A band of sleet along the avenue, a still winter inside the village.
    return snowCover(x, z)
  }
  get indoors() {
    if (this.metro) return true
    const { x, z } = this.g.player
    if (this.legends.all.some((l) => l.indoors(this.g.player))) return true
    if (inPass(this.g.player)) return !!this.mountain.ride || mountainInterior(x, z)
    if ((x - circus.tent.x) ** 2 + (z - circus.tent.z) ** 2 < circus.tent.radius ** 2) return true
    if (Math.abs(x) < 32 && z > 1049 && z < 1090) return true
    const id = this.currentLot
    if (id !== 'line' && id !== 'works' && id !== 'promenade') return false
    const l = lots[routes[id].lot]
    const depth = l.x - this.g.player.x
    return (
      depth > (id === 'works' ? 7 : 12) &&
      depth < 30 &&
      Math.abs(l.z - this.g.player.z) < (id === 'promenade' ? 33 : 24)
    )
  }
  get outfit() {
    const b = this.g.pocket.book
    if (b.dressed) return b.wearing
    if (inPass(this.g.player)) return 'munte'
    if (atSea(this.g.player)) return 'vacanta'
    return this.quick ? 'palton' : b.wearing
  }
  get wardrobe() {
    return this.panel === 'clothes' ? (rack[this.selected] ?? this.outfit) : this.outfit
  }
  get task() {
    if (this.shift) return 'work'
    if (this.g.time < this.contactUntil) return 'serve'
  }
  get phase() {
    if (this.shift) return this.shift.progress
    if (this.g.time < this.contactUntil) return clamp(1 - (this.contactUntil - this.g.time) / 0.89, 0, 1)
  }
  get status() {
    if (this.aquatics.active) return this.aquatics.status
    const g = this.g
    if (this.sunday.phase) return this.sunday.status
    const home = this.family.status
    if (home) return home
    if (this.sunday.entry)
      return {
        label: 'Uzinele Roșii   /   PECO',
        title: 'Duminică la drum',
        hint: 'Stop behind the last car. Press E to match your plate to a Sunday.',
      }
    if (this.approaching?.line === 'circus')
      return { label: 'Circul de Stat', title: 'Rândul I', hint: 'Taking your seat. X to cancel.' }
    if (this.approaching?.line === 'concert')
      return { label: 'Sala Palatului', title: concertTitle, hint: 'Joining the orchestra. X to cancel.' }
    if (this.approaching)
      return {
        label: 'Uzina 23 August',
        title: lineName[this.approaching.line],
        hint: 'Taking your place at the line. X to cancel.',
      }
    const line = this.queue ?? this.holding
    if (line?.returning)
      return {
        label: line.name + '   /   ' + line.secondsLeft + ' s',
        title: 'Back to your bag',
        hint: 'Walking to your place. Move to take over.',
      }
    if (line)
      return {
        label: line.name + (line.status === 'held' ? '   /   Bag left' : '   /   La coadă'),
        title: line.ahead ? line.ahead + ' ahead of you' : 'Your turn',
        hint: this.fruitLead
          ? 'Oranges at Fructe. Return to your bag in ' + line.secondsLeft + ' s.'
          : this.queue && this.holding
            ? this.holding.name + ' holds your place for ' + this.holding.secondsLeft + ' s.'
            : line.tip,
      }
    const lot = this.currentLot
    if (this.plate >= 0 && lot === 'ignat') {
      const guest = neighbours[this.plate]
      return {
        label: 'Pomana porcului   /   ' + (this.plate + 1) + ' of 3',
        title: 'Find ' + guest.name,
        hint: 'Bring the plate to the guest ' + guest.hint + '.',
      }
    }
    const s = this.tracked
    const id = s?.key ?? lot
    if (g.plan.tracking || g.plan.ride || g.plan.restricted || g.trackFile) return
    const train = this.trackedMetro
    if (train)
      return {
        label: 'Metrou   /   Magistrala II',
        title: train.name,
        hint: 'Find the blue M. Press E at the stairs with one leu.',
      }
    if (
      g.waypoint &&
      (g.waypoint === this.lineEnd || g.waypoint === stations.ration || g.waypoint === stations.fruit)
    )
      return {
        label: 'Alimentara   /   Cartierul Est',
        title:
          distance(g.waypoint, stations.ration) < distance(g.waypoint, stations.fruit)
            ? 'Lapte și pâine'
            : 'Portocale',
        hint: 'Go to the back of the queue outside.',
      }
    const errand = this.pile.status
    if (errand) return errand
    const pass = this.mountain.status
    if (pass) return pass
    const glass = this.bottles.status
    if (glass) return glass
    const guest = this.legends.status
    if (guest) return guest
    const task = contacts.find((c) => stations[c.id] === g.waypoint)
    if (task?.id === 'basket' && g.pocket.hasBasket)
      return {
        label: 'Alimentara   /   +42 lei',
        title: 'Un drum pentru doi',
        hint: 'Take the groceries outside to Tanti Mioara by the stool.',
      }
    if (task && (task.id === 'clothes' || task.id === 'pots' || task.id === 'electro'))
      return { label: 'Magazinul Unirea   /   Parter', title: task.verb, hint: unireaHints }
    if (task && beachStops.some((s) => s.id === task.id))
      return {
        label: 'Costinești   /   Litoral',
        title: task.verb,
        hint:
          task.id === 'lostKey'
            ? 'Look in the sand opposite the wreck.'
            : task.id === 'forum'
              ? 'Go through the doors facing the sea.'
              : 'E at the marker   ·   I for your ticket',
      }
    if (task)
      return {
        label: 'București   /   Pe jos',
        title: task.verb,
        hint:
          task.id === 'peco'
            ? g.state.driving
              ? 'Take the lane from Centura at the PECO sign.'
              : 'Ask at the kiosk, or drive up behind the queue.'
            : task.id === 'concert'
              ? 'Join the musicians in front of Sala Palatului.'
              : task.id === 'landing'
                ? 'Take the entrance just past the fruit stand.'
                : task.id === 'wireless'
                  ? 'In No. 16, on the shelf to the left of the TV.'
                  : task.id === 'stove'
                    ? 'Through No. 16, past the sofa and into the kitchen.'
                    : task.id === 'neighbour'
                      ? 'At the far end of the hall, across from your flat.'
                      : 'Press E when you reach the marker.',
      }
    if (this.home.flat && !g.waypoint)
      return {
        label: 'Scara B   /   ' + this.clockText,
        title:
          g.pocket.book.letter && !g.pocket.book.answered
            ? 'Scrisoare de la Anica'
            : this.home.blackout
              ? 'Pană de curent'
              : this.home.inside
                ? 'Apartamentul 16'
                : 'Blocul 32',
        hint:
          g.pocket.book.letter && !g.pocket.book.answered
            ? 'A reply at the entrance. Press E at the noticeboard.'
            : g.pocket.book.packed
              ? 'Take Anica her meal at the far end of the hall.'
              : this.home.blackout
                ? 'Power returns at 20:51. The clock still works.'
                : this.home.inside
                  ? 'Find the stove, radio, rotary phone or television.'
                  : 'Take the first door on the left for home.',
      }
    if (s?.key === 'afi') return { label: 'Cotroceni', title: 'AFI Park 1', hint: 'X to clear GPS.' }
    if (
      id === 'see-unirea' ||
      (!g.waypoint && (distance(g.player, stations.clothes) < 51 || distance(g.player, landmarks.unirea) < 80))
    )
      return {
        label: 'Magazinul Unirea   /   Parter',
        title: 'Confecții • Electrice • Menaj',
        hint: unireaHints,
      }
    if (distance(g.player, circus.seat) < 36 && !g.waypoint)
      return {
        label: 'Luna Park',
        title: 'Circul de Stat',
        hint: 'Under the big top, find the front row on the right.',
      }
    if (
      id === 'see-concert' ||
      (!g.waypoint && (distance(g.player, stations.concert) < 65 || distance(g.player, landmarks.concert) < 80))
    )
      return {
        label: 'Sala Palatului',
        title: concertTitle,
        hint: 'The I.T.B. orchestra needs a țambal player. Look for the festival stage.',
      }
    if (s && !isOuting(id))
      return { label: 'Vederi din București', title: s.name, hint: 'E for a postcard. P to take a photo.' }
    if (g.waypoint && !s) return
    if (atSea(g.player) && (!g.waypoint || id === 'sea')) {
      const b = g.pocket.book
      return {
        label: this.quick ? 'Litoral   /   August 1989' : 'Litoral   /   Marea Neagră',
        title: 'Costinești',
        hint:
          b.hotelKey === 1
            ? 'Cătălin is waiting beside the Obelisk.'
            : !b.holiday && distance(g.player, stations.camp) < 35
              ? 'Visit the B.T.T. counter for a summer pass.'
              : 'I   /   Bilet la mare · games, radio & hotel',
      }
    }
    if (isOuting(id)) {
      const r = routes[id]
      let hint = r.hint
      const book = g.pocket.book
      if (id === 'ignat' && book.ignat)
        hint =
          book.portions === 7 ? 'Everyone has eaten. B for the bus home.' : 'Meet the family at the long table.'
      else if (id === 'ignat' && this.fed > 0)
        hint = this.seated
          ? 'The pig is spared. B for the bus home.'
          : 'The pig is fed. Veta kept you a place at the long table.'
      else if (id === 'ignat' && book.visits & 128) hint = 'Choose what happens at the pen. There is no hurry.'
      if (id === 'works' && book.shifts > this.clockedIn)
        hint = 'Shift paid. B for the bus to the restocked shops.'
      if (id === 'promenade' && book.papers) hint = 'Try the cake shop, the car hire desk or the metro.'
      if (id === 'line' && g.pocket.book.ration)
        hint = g.pocket.hasBasket
          ? 'Take groceries to Mioara by the stool.'
          : !g.pocket.book.fruit
            ? 'Fresh oranges by the striped awning.'
            : 'Work a shift for a new delivery.'
      return { label: (this.quick ? 'București ’89' : 'București') + '   /   ' + r.label, title: r.title, hint }
    }
    if (this.quick && !g.state.stars && !g.night.near)
      return (
        this.pile.idle ?? {
          label: 'Orașul liber   /   București ’89',
          title: 'Around the capital',
          hint: 'B for the bus map. I for your bag.',
        }
      )
  }
  reset() {
    this.mountain.reset()
    this.aquatics.reset()
    this.holiday.reset()
    this.legends.reset()
    this.sunday.reset(true)
    this.metro = undefined
    this.clockOrigin = this.g.driveMode === 'Sunset' ? 16 * 60 + 17 : 20 * 60 + 35
    this.lineEnd = undefined
    this.approaching = undefined
    this.concert = this.review = undefined
    this.audience = undefined
    this.home.reset()
    this.family.reset()
    this.pile.reset()
    this.residents.clear()
    this.beach.clear()
    this.panelTime = 0
    this.risers.reset()
    this.quick = this.shift = this.result = this.moving = this.panel = this.form = undefined
    this.bottles.last = undefined
    this.energy = this.contactUntil = 0
    this.plate = -1
    this.broadcast = false
    this.fed = -10
    this.seated = false
    this.drink = -100
    for (const q of this.lines) q.reset()
  }
  ready(id: Outing) {
    this.quick = id
    this.clockedIn = this.g.pocket.book.shifts
    this.setClock(
      {
        line: 6.42,
        works: 15.22,
        promenade: 16.05,
        ignat: 16.18,
        sea: 10.33,
        pass: 9.25,
        hagi: 17.05,
        nadia: 15.5,
        dracula: 16.8,
      }[id]
    )
    const g = this.g
    g.pitch = id === 'line' ? -0.042 : id === 'works' ? 0.079 : id === 'ignat' ? 0.131 : -0.036
    g.viewYaw = g.player.yaw
    if (id === 'ignat' && g.pocket.book.ignat) this.trackStation('table')
    if (id === 'line') this.pile.greet()
  }
  pin(key: string) {
    const g = this.g
    if (g.plan.ride || g.plan.restricted || this.active) return false
    const view = key.startsWith('view-') && views.find((v) => 'view-' + v.id === key)
    if (view) {
      g.plan.track(null)
      g.waypoint = view.pin
      return true
    }
    const desk = countersOnMap.find((d) => d.key === key)
    if (desk) {
      this.trackStation(desk.id)
      return true
    }
    const stop =
      key === 'afi' ? homeStop : (stopByKey(key) ?? metroStops.find((s) => 'metro-' + s.key === key)?.landing)
    if (!stop) return false
    if (this.connection === stop) return true
    g.plan.track(null)
    g.waypoint = stop
    return true
  }
  get cannotTravel() {
    const g = this.g
    if (g.state.driving || g.transfer) return 'Step out of the vehicle first.'
    if (g.state.stars) return 'Lose the patrols first.'
    if (
      this.active ||
      g.plan.ride ||
      g.plan.restricted ||
      g.plan.panel ||
      g.plan.cinema.watching ||
      g.hero.stunned ||
      g.hero.down ||
      g.hero.fall ||
      g.action.airborne ||
      g.tuning >= 0 ||
      g.wading > 0
    )
      return 'Get to a quiet street first.'
    return ''
  }
  travel(key: string) {
    const g = this.g
    const stop = key === 'afi' ? homeStop : stopByKey(key)
    if (!stop || this.cannotTravel) return false
    const onward = this.connection === stop && !this.tracked ? (g.waypoint ?? undefined) : undefined
    if (g.pocket.lei) g.pocket.post('Bilet I.T.B.', -1)
    g.lineEnd = g.toastEnd = 0
    for (const q of this.lines) q.cancel()
    this.plate = -1
    g.action.ground()
    g.plan.track(null)
    this.moving = {
      kind: 'bus',
      key,
      name: stop.name,
      place: stop.landing,
      duration: 3,
      at: 0,
      cut: false,
      onward,
    }
    g.save(g.state)
    g.cue('door')
    return true
  }
  private arrival(p: Pose) {
    const g = this.g
    g.action.ground()
    const foot = g.safeFooting(p)
    g.hero.place({ ...foot, yaw: p.yaw })
    Object.assign(g.state.hero, { ...foot, yaw: p.yaw })
    g.viewYaw = p.yaw
    g.pitch = p === routes.line.hero ? -0.042 : p === routes.promenade.hero ? -0.036 : 0.112
    g.orbit = g.shake = 0
    g.grace = 4
    g.save(g.state)
  }
  private enterMetro(index: number) {
    const g = this.g
    if (this.cannotTravel || !metroStops[index] || distance(g.hero, metroStops[index].landing) > 3.36) return
    if (!g.pocket.reachMetro(index, true)) return g.notice('You need a one-leu coin   /   B   Free bus to work')
    for (const q of this.lines) q.cancel()
    this.plate = -1
    g.action.ground()
    g.plan.track(null)
    g.cue('ticket')
    g.lineEnd = g.toastEnd = 0
    this.platform(index)
    g.save(g.state)
  }
  resumeMetro(index?: number) {
    const g = this.g
    if (
      index === undefined ||
      !Number.isInteger(index) ||
      !metroStops[index] ||
      !(g.pocket.book.metro & (1 << index)) ||
      !g.hero.hp ||
      this.cannotTravel
    )
      return false
    g.lineEnd = g.toastEnd = 0
    this.platform(index, true)
    return true
  }
  /** A ticket already covers the whole underground journey, including a
   * session restart at the last platform reached. */
  platform(index: number, resumed = false) {
    const g = this.g
    this.metro = new Metro(g, index, (stop) => {
      this.clockOrigin += this.metro?.elapsed ?? 0
      this.metro = undefined
      const street = metroStops[stop].landing
      this.arrival({ ...street, yaw: angle(street.yaw + Math.PI) })
      g.notice(metroStops[stop].name + '   /   Ieșire')
      g.cue('door')
    })
    if (resumed) this.metro.say('Magistrala II   /   ' + metroStops[index].name + '   ·   Ticket valid')
  }
  trackStation(id: Station) {
    if (this.g.plan.routed || this.g.plan.ride)
      return this.error('Finish your current mission before changing the route.')
    this.close()
    this.g.plan.track(null)
    if (id === 'ration' || id === 'fruit') {
      const q = this.lines.find((line) => line.id === id)!
      this.lineEnd = q.available ? q.goal : stations[id]
      this.g.waypoint = this.lineEnd
    } else this.g.waypoint = stations[id]
  }
  warmUp(home: boolean) {
    const g = this.g
    const boost = g.state.supply === 'block' ? 120 : 60
    this.close()
    if (!home && g.waypoint && fountainStops.includes(g.waypoint) && distance(g.player, g.waypoint) < 8)
      g.waypoint = null
    this.drink = g.time
    this.energy = Math.max(this.energy, g.time + boost)
    this.contactUntil = g.time + 0.895
    g.cue('well')
    g.notice('Apă caldă   /   ' + boost + ' s sprint boost')
    g.line(
      home
        ? 'Mama|Lasă și ușa deschisă, mamă, să se încălzească și pe hol.'
        : 'Ilie|Au dat drumul și la fântâni. Mâine vin cu covorul.'
    )
  }
  get near(): Event | undefined {
    if (this.aquatics.active) return
    const g = this.g,
      h = g.hero
    if (
      g.state.upstairs ||
      g.state.driving ||
      g.transfer ||
      g.plan.ride ||
      g.night.active ||
      this.moving ||
      this.approaching ||
      g.raceIndex >= 0 ||
      g.state.stars ||
      g.plan.restricted ||
      g.action.airborne ||
      this.metro
    )
      return
    const entry = metroStops.findIndex((s) => distance(s.landing, h) < 3.35)
    if (entry >= 0 && !this.cannotTravel)
      return {
        verb: 'M2 · ' + metroStops[entry].name + ' · 1 leu' + (this.holding ? ' · Leave queue' : ''),
        act: () => this.enterMetro(entry),
      }
    if (Math.max(Math.abs(h.x), Math.abs(h.z)) < 525) {
      if (
        g.state.supply === 'city' &&
        g.time - this.drink > 3.12 &&
        basins.some((x) => Math.abs(h.x - x) <= 6 && Math.abs(h.z - riverZ(x)) <= halfChannel + 3)
      )
        return { verb: 'Warm up by the fountain', act: () => this.warmUp(false) }
      return
    }
    const waiting = this.queue
    const bag = this.holding
    if (bag?.returning) return { verb: 'Stop walking', act: () => bag.stopWalking() }
    if (waiting?.ready)
      return {
        verb: 'Collect your parcel',
        act: () => {
          if (distance(h, waiting.goal) < 1.9) this.checkout(waiting)
        },
      }
    if (waiting)
      return {
        verb: waiting.id === 'ration' ? 'Leave bottles to hold this place' : 'Leave a bag to hold this place',
        act: () => waiting.leave(),
      }
    if (this.plate >= 0) {
      const guest = neighbours[this.plate]
      if (distance(h, stations[guest.id]) < 3.45) return { verb: 'Serve ' + guest.name, act: () => this.serve() }
      return
    }
    const desk = this.mountain.contact
    if (desk) return desk
    if (distance(h, stations.well) < 2.488 && this.g.time - this.drink > 3.12)
      return {
        verb: 'Draw water from the well',
        act: () => {
          this.drink = g.time
          this.contactUntil = g.time + 0.895
          g.cue('well')
          const boost = g.time > this.energy
          this.energy = Math.max(this.energy, g.time + 16)
          g.notice(boost ? 'Apă rece   /   16 s sprint boost' : 'Apă rece   /   Cold well water')
          g.line('Lenuța|Vezi să nu verși pe jos. Se face polei până diseară.')
        },
      }
    if (distance(h, lots.alimentara) < 33) {
      for (const line of this.lines) {
        const d = distance(h, line.goal)
        if (!line.available && d > 3 && distance(h, stations[line.id]) > 2.65) continue
        if (d < (line.active ? 3.5 : 3.85) || (!line.available && distance(h, stations[line.id]) < 2.65)) {
          if (!line.available && bag) return { verb: 'Walk back to your bag', act: () => bag.walkBack() }
          if (!line.available && g.waypoint === stations.basket && g.pocket.hasBasket) continue
          const verb = !line.available
            ? 'Restock with a paid shift'
            : line.status === 'held'
              ? 'Take your place back'
              : line.id === 'ration'
                ? 'Queue for milk and bread'
                : 'Queue for oranges'
          return {
            verb,
            act: () => {
              if (line.join()) g.plan.track(null)
              else {
                this.pin('works')
                g.notice('Card stamped   /   Factory marked on the map')
              }
            },
          }
        }
      }
    }
    const glass = this.bottles.nearby()
    if (glass) return glass
    let closest: Spot | undefined,
      gap = Infinity
    for (const spot of contacts) {
      if (spot.id === 'lostKey' && g.pocket.book.hotelKey) continue
      if ((spot.id === 'pen' || spot.id === 'host') && g.pocket.book.ignat) continue
      const d = distance(h, stations[spot.id])
      if (d > spot.radius || d >= gap) continue
      const p = stations[spot.id]
      if ((spot.id === 'inspection' || spot.id === 'press') && h.x < p.x - 0.32) continue
      if (g.space.trace({ x: h.x, y: 1.42, z: h.z }, { ...p, y: 1.42 }, 0, (a) => a.person).actor) continue
      closest = spot
      gap = d
    }
    if (closest) {
      const { id, verb } = closest
      return {
        verb,
        act: () => {
          if (id === 'host' && g.pocket.visit(7) && g.pocket.post('', 0, { bread: 1 }))
            g.notice('Veta gave you a loaf   /   I   Open bag', 5)
          if (id === 'concert') g.pocket.visit(3)
          if (id === 'clothes' || id === 'fitting' || id === 'electro' || id === 'pots') g.pocket.visit(6)
          if (g.waypoint === stations[id] || (this.tracked && distance(g.player, this.tracked) < 10))
            g.plan.track(null)
          this.show(
            id === 'fitting' ? 'clothes' : id === 'paper' && g.pocket.book.passbook === 2 ? 'draw' : (id as Page)
          )
        },
      }
    }
    const sand = this.beach.near()
    if (sand) return sand
    const i = sights.findIndex((id) => distance(h, landmarks[id]) < (id === 'village' ? 7 : 14))
    if (i >= 0)
      return { verb: 'Postcard · ' + landmarks[sights[i]].name, postcard: true, act: () => this.openCard(i, true) }
  }
  get boarding() {
    const g = this.g
    if (g.state.driving || this.active || g.state.upstairs || g.state.stars || g.plan.ride || g.night.active)
      return
    return boardingPlaces.find((p) => Math.abs(p.x - g.player.x) < 3.5 && distance(g.player, p) < 3.5)
  }
  prompt(atDoor = false) {
    if (this.sunday.phase || this.sunday.entry) return this.sunday.prompt
    const family = this.family.prompt
    if (family) return family
    const spot = this.near
    if (spot && !spot.postcard) return 'E|' + spot.verb
    if (atDoor) return ''
    if (spot) return 'E|' + spot.verb
    const platform = this.boarding
    return platform ? 'B|I.T.B.  /  ' + platform.name : ''
  }
  interact() {
    if (this.aquatics.active) {
      this.aquatics.key('KeyE')
      return true
    }
    if (this.busy || this.sunday.interact() || this.family.start()) return true
    const spot = this.near
    if (!spot) return false
    spot.act()
    return true
  }
  show(page: Page) {
    const g = this.g
    this.selected =
      page === 'clothes'
        ? rack.indexOf(this.outfit)
        : page === 'wireless'
          ? Math.max(0, this.home.wireless.channel - 1)
          : page === 'valves' || page === 'aviz' // Both open under a key that may still be in use.
            ? -1
            : 0
    this.panelTime = 0
    this.rotation = 0.15
    this.message = ''
    this.panel = page
    this.form = counter(this, page)
    this.formRevision = g.pocket.revision
    g.action.clear()
    g.lineEnd = g.toastEnd = 0
    if (page === 'neighbour' || page === 'pipes') g.cue('knock')
    else if (page === 'phone') g.cue('dial')
    else if (page === 'broadcast') return
    else if (
      [
        'bill',
        'aviz',
        'register',
        'paper',
        'article',
        'postcard',
        'bag',
        'statement',
        'passbook',
        'draw',
        'mountains',
        'reply',
      ].includes(page)
    )
      g.cue('paper')
    else g.cue('key')
  }
  close() {
    if (this.panel === 'rallyResults') this.mountain.abandon(false)
    if (this.panel === 'ration' || this.panel === 'fruit') this.queue?.leave()
    this.form = this.panel = undefined
    this.panelTime = 0
    this.g.action.clear()
  }
  /** Outings share cash, coupons and guests with the suspended story. A
   * receipt can survive that trip, a stale price or queue ticket cannot. */
  refresh() {
    const newPrint = this.family.refresh()
    this.g.pocket.refresh()
    this.bottles.refresh()
    const b = this.g.pocket.book
    for (const q of this.lines) q.tick(0)
    if (this.plate >= 0 && b.portions & (1 << this.plate)) {
      this.plate = -1
      this.g.plan.track(null)
    }
    if (
      !this.panel ||
      (this.formRevision === this.g.pocket.revision &&
        !(newPrint && (this.panel === 'passbook' || this.panel === 'phone')))
    )
      return
    const page = this.panel
    if (
      ((page === 'ration' || page === 'fruit') && !this.queue?.ready) ||
      (page === 'lostKey' && !!b.hotelKey) ||
      ((page === 'confirm' || page === 'host' || page === 'pen') && b.ignat)
    ) {
      this.close()
      return
    }
    this.form = counter(this, page)
    this.formRevision = this.g.pocket.revision
    this.selected = 0
    this.message = ''
  }
  bag() {
    const g = this.g
    if (
      this.active ||
      g.plan.panel ||
      g.plan.cinema.watching ||
      g.transfer ||
      g.hero.down ||
      g.hero.fall ||
      g.action.airborne ||
      g.night.active ||
      g.tuning >= 0 ||
      g.plan.ride ||
      g.raceIndex >= 0 ||
      !!this.mountain.rally ||
      (g.state.driving && g.car.speed > 1)
    ) {
      g.notice('Stop somewhere safe to open your bag')
      return
    }
    this.show('bag')
  }
  select(index: number, confirm = false) {
    this.g.pocket.refresh()
    if (this.form && this.formRevision !== this.g.pocket.revision) {
      this.refresh()
      return
    }
    const choice = this.form?.choices[index]
    if (!choice) return
    this.selected = index
    // Choosing an item on the rail is always a free fitting, including
    // number keys, mouse clicks and touch. Only the till can charge.
    if (this.panel === 'clothes' && !confirm) {
      this.message = ''
      return
    }
    choice.select()
  }
  key(code: string) {
    if (this.mountain.active) return this.mountain.key(code)
    if (this.holiday.active) return this.holiday.key(code)
    const guest = this.legends.active
    if (guest) return code === 'KeyX' || code === 'Escape' ? guest.cancel() : guest.press(code)
    if (this.family.active) return this.family.key(code)
    if (this.pile.active) return this.pile.press(code)
    const trip = this.moving
    if (trip) {
      if (
        trip.kind === 'bus' &&
        (code === 'Space' || code === 'Escape' || (trip.at > 0.22 && ['KeyE', 'Enter'].includes(code)))
      )
        this.transition(trip.duration)
      return
    }
    if (this.approaching) {
      if (code === 'KeyX' || code === 'Escape') this.cancel()
      return
    }
    if (this.audience !== undefined) {
      if (['KeyE', 'KeyX', 'Escape', 'Space'].includes(code)) this.cancel()
      return
    }
    if (this.concert) {
      if (code === 'KeyX' || code === 'Escape') this.cancel()
      else this.concert.tap(code)
      return
    }
    if (this.shift) {
      if (code === 'KeyX' || code === 'Escape') this.cancel()
      else if (this.shift.line === 'inspection') {
        if (code === 'KeyA' || code === 'ArrowLeft') this.decide('pass')
        else if (code === 'KeyD' || code === 'ArrowRight') this.decide('return')
      } else if (code === 'Space' || code === 'KeyE' || code === 'Enter') this.decide('stamp')
      return
    }
    if (this.panel === 'broadcast') return this.home.key(code)
    if (!this.panel || !this.form) return
    if (code === 'Escape' || code === 'KeyX' || code === 'KeyI') return this.close()
    if (this.panel === 'pipes') {
      if (code === 'ArrowLeft' || code === 'KeyA') return this.select(0)
      if (code === 'ArrowRight' || code === 'KeyD') return this.select(1)
    }
    if (/^(Digit|Numpad)[1-9]$/.test(code)) return this.select(Number(code.at(-1)) - 1)
    if (['Enter', 'NumpadEnter', 'KeyE', 'Space'].includes(code)) return this.select(this.selected, true)
    if (this.panel === 'clothes' && ['KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight'].includes(code)) {
      this.rotation += (code === 'KeyA' || code === 'ArrowLeft' ? -1 : 1) * Math.PI * 0.25
      return
    }
    if (this.pile.key(code)) return
    const n = this.form.choices.length
    const d = ['KeyW', 'KeyA', 'ArrowUp', 'ArrowLeft'].includes(code)
      ? -1
      : ['KeyS', 'KeyD', 'ArrowDown', 'ArrowRight'].includes(code)
        ? 1
        : 0
    if (d) {
      // With nothing chosen yet, up starts at the last row and down at the first.
      this.selected = (Math.max(this.selected, d < 0 ? 0 : -1) + n + d) % n
      this.g.cue('key')
    }
  }
  cancel() {
    if (this.mountain.active) return this.mountain.key('KeyX')
    if (this.holding?.returning) return this.holding.stopWalking()
    if (this.holiday.active) return this.holiday.reset()
    if (this.legends.active) return this.legends.active.cancel()
    if (this.family.active) return this.family.finish()
    if (this.pile.active) return this.pile.finish()
    if (this.sunday.phase) return this.sunday.stop()
    this.approaching = undefined
    if (this.panel) this.close()
    if (this.audience !== undefined) {
      this.audience = undefined
    } else if (this.concert) {
      this.concert = undefined
      this.g.notice('Rehearsal ended   /   E to play again')
    } else if (this.shift) {
      // The final answer locks in the pay. Let the player skip the last
      // conveyor animation without losing or repeating the payment.
      if (this.shift.graded) {
        this.shift.tick(this.shift.slide)
        this.clockOut()
        return
      }
      this.shift = undefined
      this.g.notice('Clocked out early   /   No pay')
    } else if (this.plate >= 0) {
      this.plate = -1
      this.g.plan.track(null)
    } else (this.queue ?? this.holding)?.cancel()
  }
  error(text: string) {
    this.message = text
    this.g.cue('fail')
  }
  private paid(cost: number) {
    if (this.g.pocket.lei < cost) {
      this.error('You need ' + (cost - this.g.pocket.lei) + ' more lei. Try a shift at 23 August.')
      return false
    }
    return true
  }
  private receipt(text: string) {
    this.close()
    this.g.cue('till')
    this.g.notice(text, 3.8)
    this.contactUntil = this.g.time + 0.89
  }
  checkout(line: Queue) {
    if (!this.panel && line.waiting && line.ready) this.show(line.id)
  }
  purchaseOrder(id: Delivery, i: number) {
    const parcel = orders[id][i],
      q = this.queue,
      g = this.g
    if (!parcel || !q?.ready || q.id !== id || !this.paid(cost(parcel))) return
    if (!g.pocket.collect(id, i)) return this.error('No room for this parcel')
    q.close()
    if (id === 'ration') g.onFeat?.('provisions')
    this.receipt('Cartelă ștampilată   /   −' + cost(parcel) + ' lei   ·   I   Bag')
    if (g.waypoint) g.plan.track(null)
    if (g.pocket.hasBasket) {
      g.waypoint = stations.basket
      g.line('Tanti Mioara|Când ai de toate, adu-mi și mie sacoșa!')
    }
  }
  wear(style: Wardrobe) {
    const p = this.g.pocket,
      shop = this.panel === 'clothes'
    if (!shop && this.panel !== 'wardrobe') return
    const fee = p.owns(style) ? 0 : department[style].price
    if (!this.paid(fee)) return
    if (!p.wear(style, shop)) return this.error('Visit the Confecții counter at Unirea')
    this.close()
    this.g.cue(fee ? 'till' : 'key')
    this.g.notice(
      department[style].name + (fee ? '   /   −' + fee + ' lei   ·   I   Wardrobe' : '   /   Equipped')
    )
  }
  household(id: 'radio' | 'pot') {
    const fee = id === 'radio' ? radioPrice : enamelPrice
    if ((id === 'radio' ? this.panel !== 'electro' : this.panel !== 'pots') || !this.paid(fee)) return
    if (!this.g.pocket.household(id)) return
    if (id === 'radio') this.broadcast = true
    this.receipt(
      (id === 'radio' ? 'Radio Plan   /   H   On or off' : 'Menaj   /   Peas restore 30 health') +
        '   ·   −' +
        fee +
        ' lei'
    )
  }
  toggleRadio(on = !this.broadcast) {
    const g = this.g
    if (!g.pocket.book.radio) return false
    this.broadcast = on
    g.cue('tune')
    g.notice(on ? 'Radio Plan   /   Shift H   Next song' : 'Radio oprit')
    return true
  }
  equipSignal() {
    const g = this.g
    if (this.panel !== 'parts' && this.panel !== 'wardrobe') return
    if (g.state.driving) return this.error('Step out to equip it.')
    const { signal, flares } = g.pocket.book
    if (this.panel === 'parts') {
      if (distance(g.hero, stations.parts) > 3.45) return
      if (flares > flareCapacity - 3) return this.error('Make room on the belt for three flares.')
      if (!this.paid(signal ? flarePrice : signalKitPrice)) return
      if (!g.pocket.buySignal()) return this.error('Check your wallet and try again')
      g.cue('till')
    } else if (!signal) return
    this.close()
    g.action.equip(5)
    g.notice('Pistol de semnalizare   /   Dazzles patrols in sight', 3.2)
  }
  equipSpanner() {
    const g = this.g
    if (this.panel !== 'parts' && this.panel !== 'wardrobe') return
    if (g.state.driving) return this.error('Step out to equip it. Faster repairs already apply.')
    const owned = g.pocket.hasSpanner
    if (!owned) {
      if (this.panel !== 'parts' || distance(g.hero, stations.parts) > 3.45 || !this.paid(spannerPrice)) return
      if (!g.pocket.buySpanner()) return this.error('Check your balance and try again')
      g.cue('till')
    }
    this.close()
    g.action.equip(4)
    g.notice(
      'Cheie franceză' +
        (owned ? '' : '   /   −' + spannerPrice + ' lei') +
        '   ·   V   Sweep   /   T   Faster repairs',
      3.3
    )
  }
  purchase(id: Item) {
    if (!this.paid(goods[id].price)) return
    if (!this.g.pocket.buy(id)) return this.error('Bag full')
    this.receipt(goods[id].name + '   /   −' + goods[id].price + ' lei   ·   I   Bag')
  }
  use(id: Item) {
    const g = this.g
    if (id === 'oil') {
      this.close()
      this.pin('ignat')
      g.notice('Trade oil for bread at the village table')
      return
    }
    if (id === 'kit') {
      if (g.car.speed > 1 || !(g.state.driving || g.nearCar) || g.state.integrity >= 100)
        return this.error('Stand by a damaged, stationary car')
      if (!g.pocket.post('', 0, { kit: -1 })) return
      this.close()
      g.repairCar()
      return
    }
    const boost = id === 'coffee' || id === 'fizz'
    if (g.hero.hp >= 100 && !boost) return this.error('You are at full health')
    if (!g.pocket.eat(id)) return
    this.close()
    const recovered = Math.min(100 - g.hero.hp, goods[id].hp * (id === 'tinned' && g.pocket.book.pot ? 2 : 1))
    g.state.health = g.hero.hp += recovered
    if (boost) this.energy = Math.max(this.energy, g.time + 45)
    g.cue('bite')
    g.notice(
      goods[id].name +
        (recovered ? '   /   +' + Math.round(recovered) + ' health' : '') +
        (boost ? '   ·   45 s sprint boost' : '')
    )
    g.save(g.state)
  }
  deliver() {
    if (!this.g.pocket.deliver()) return this.error('Bring bread, milk and an orange from the two queues.')
    this.receipt('Coș pentru vecini   /   +42 lei')
    this.g.plan.track(null)
    this.g.line('Tanti Mioara|Mulțumesc, maică! Stai să-ți dau și banii de drum.')
  }
  bank(n: number) {
    const g = this.g
    if (!g.pocket.saveAtCec(n)) return this.error(n > 0 ? 'Not enough cash' : 'Not enough on deposit')
    this.show('bank')
    g.cue('stamp')
    this.message = (n > 0 ? 'Deposited ' : 'Withdrew ') + Math.abs(n) + ' lei'
  }
  rent(style: number, fee: number) {
    const g = this.g
    if (!this.paid(fee)) return
    if (!g.hire(style, fee)) return this.error('The street is full. Try again when clear.')
    this.receipt(g.carName + ' delivered   /   ' + (fee ? '−' + fee + ' lei' : 'CEC'))
    g.plan.track(null)
    g.waypoint = g.state.car
  }
  openPaper(i: number, atKiosk: boolean) {
    this.edition = i
    this.atKiosk = atKiosk
    this.show('article')
  }
  datePaper(i: number, j: number) {
    const e = editions[i]
    if (e.years[j] !== e.year) return this.error(e.clue)
    if (!this.g.pocket.read(i)) return
    this.openPaper(i, true)
    this.message = 'Filed   /   +6 lei'
  }
  openCard(i: number, newVisit: boolean) {
    this.edition = i
    if (newVisit) {
      const g = this.g
      if (g.pocket.visit(i)) g.cue('stamp')
      if (this.tracked) g.plan.track(null)
    }
    this.show('postcard')
  }
  private finishConcert() {
    const g = this.g,
      review = this.concert!
    this.review = review
    this.concert = undefined
    const book = g.pocket.book
    const posted = g.pocket.post(
      review.prize ? 'Premiu · ' + concertTitle : '',
      review.prize,
      {},
      {
        performances: book.performances + 1,
        bestConcert: Math.max(book.bestConcert, review.percent),
      }
    )
    this.show('review')
    if (!posted) this.error('No room for the prize in your wallet.')
    else if (review.prize) g.cue('applause')
  }
  clockIn(line: Line | 'concert' | 'circus') {
    const g = this.g
    const point = stations[line]
    const d = distance(g.hero, point)
    if (d > 5 || g.state.stars || g.state.driving || g.plan.restricted) return
    if (line === 'circus' && !this.paid(2)) return
    if (!g.space.fitsPerson(point, 0, g.hero)) return this.error('Wait for a clear space first.')
    this.close()
    g.plan.track(null)
    g.action.ground()
    if (d > 0.14) {
      this.approaching = { line, until: g.time + 3.4 }
      return
    }
    this.startWork(line)
  }
  private startWork(line: Line | 'concert' | 'circus') {
    const g = this.g,
      point = stations[line]
    this.approaching = undefined
    g.viewYaw = point.yaw
    g.pitch = 0.162
    if (line === 'circus') {
      if (!g.pocket.post('Bilet la circ', -2)) return
      this.audience = 0
      g.cue('paper')
      return
    }
    if (line === 'concert') {
      this.concert = new Concert()
      return
    }
    g.cue('whistle')
    this.shift = new Shift(line, g.pocket.book.shifts)
  }
  private decide(key: 'pass' | 'return' | 'stamp') {
    const result = this.shift?.decide(key)
    if (result === undefined) return
    this.g.cue(result ? 'partPass' : 'partMiss')
    this.g.shake = Math.max(this.g.shake, this.shift?.line === 'press' ? 0.058 : 0.017)
  }
  private clockOut() {
    const work = this.shift!,
      g = this.g
    this.result = work
    this.shift = undefined
    if (g.pocket.work(lineName[work.line], work.salary.net, work.perfect, work.sequence)) {
      g.cue('shift')
      if (work.perfect) g.onFeat?.('norm')
    } else {
      g.cue('fail')
      if (work.salary.net) {
        this.result = undefined
        g.notice(
          g.pocket.book.shifts !== work.sequence
            ? 'This shift was paid in another session'
            : 'Wallet full  /  No pay posted',
          5
        )
        return
      }
    }
    this.show('slip')
    if (this.quick) g.save(g.state)
  }
  feed() {
    if (!this.g.pocket.post('', 0, { bread: -1 }))
      return this.error(
        this.g.pocket.book.visits & 128 ? 'Bring a loaf from Alimentara' : 'Ask Veta for a loaf at the gate'
      )
    this.close()
    this.fed = this.g.time
    this.g.cue('bite')
    this.g.line('Nea Petre|Îți mai dăm o bucată, să nu zici că te-am uitat.')
    if (!this.g.pocket.book.ignat) this.g.waypoint = stations.table
  }
  /** The pig is spared: the family meal closes the visit without the sacrifice. */
  sitDown() {
    const g = this.g
    if (this.panel !== 'table' || this.fed <= 0 || g.pocket.book.ignat) return
    this.close()
    g.plan.track(null)
    g.state.health = g.hero.hp = 100
    this.seated = true
    g.pocket.post('', 0, {}, { pile: { ...g.pocket.book.pile, spared: true } })
    g.cue('applause')
    g.notice('Masa din curte   /   Full health   ·   B for the bus home', 6)
    g.line('Tanti Veta|Lasă-l să mai crească. Azi mâncăm fasole.')
    g.save(g.state)
  }
  trade() {
    if (!this.g.pocket.post('Schimb · sat', 0, { oil: -1, bread: 2 }))
      return this.error('Bring oil from the milk queue or make room in your bag')
    this.receipt('Two loaves   /   I   Open bag')
  }
  celebrate() {
    const g = this.g
    if (g.pocket.book.ignat || this.panel !== 'confirm') return
    if (!g.pocket.canPost(0, { pork: 2 })) return this.error('Make room in your bag')
    this.close()
    g.plan.track(null)
    g.action.ground()
    this.moving = {
      kind: 'ignat',
      name: 'Pomana porcului',
      duration: 4.15,
      at: 0,
      place: place('village', 3.3, 16.9, -0.15),
      cut: false,
    }
  }
  takePlate(i: number) {
    if (this.g.pocket.book.portions & (1 << i)) return
    this.close()
    this.plate = i
    this.trackStation(neighbours[i].id)
  }
  private serve() {
    const i = this.plate,
      g = this.g,
      guest = neighbours[i]
    if (!g.pocket.serve(i)) return
    g.line(guest.name + '|' + guest.response)
    this.contactUntil = g.time + 0.89
    if (g.pocket.book.portions === 7) {
      this.plate = -1
      g.plan.track(null)
      g.cue('applause')
      g.notice('Poftă bună   /   One extra portion for the road', 5)
      g.state.health = g.hero.hp = 100
      g.save(g.state)
    } else {
      this.plate = neighbours.findIndex((_, j) => !(g.pocket.book.portions & (1 << j)))
      g.cue('bite')
      g.waypoint = stations[neighbours[this.plate].id]
    }
  }
  transition(dt: number) {
    const m = this.moving!,
      g = this.g
    m.at += dt
    if (m.at >= m.duration * (m.kind === 'bus' ? 0.055 : 0.5) && !m.cut) {
      m.cut = true
      if (m.kind === 'ignat') {
        g.pocket.feast()
        g.cue('ignat')
      } else g.cue('door')
      this.arrival(m.place)
      if (m.onward) g.waypoint = m.onward
    }
    if (m.at >= m.duration) {
      this.moving = undefined
      if (m.kind === 'bus') this.pile.rode()
      this.residents.update(g, 0)
      for (const queue of this.lines) queue.tick(0)
      if (m.kind === 'ignat') {
        g.line('Tanti Veta|Hai la masă! Am pus o farfurie și pentru tine.')
        g.waypoint = stations.table
      }
    }
  }
  tick(dt: number) {
    this.g.motor.rain = rainfall(this.g)
    this.holiday.farewell()
    this.home.listening?.tick(dt)
    this.pile.tick()
    this.sunday.tick(dt)
    this.convertible.tick(dt)
    this.residents.update(this.g, dt)
    this.beach.tick(dt)
    for (const l of this.legends.all) l.roam(dt)
    for (const q of this.lines) q.tick(dt)
    if (this.audience !== undefined) {
      const g = this.g
      if (g.state.stars || g.hero.down || g.hero.fall || distance(g.hero, circus.seat) > 1.3) return this.cancel()
      const curtain = circus.duration - 3
      if (this.audience < curtain && this.audience + dt >= curtain) g.cue('applause')
      this.audience += dt
      if (this.audience >= circus.duration) this.cancel()
    }
    if (this.concert) {
      const g = this.g
      if (g.state.stars || g.hero.down || g.hero.fall || distance(g.hero, stations.concert) > 1.3)
        return this.cancel()
      this.concert.tick(dt)
      if (this.concert.complete) this.finishConcert()
    }
    if (this.shift) {
      const g = this.g
      if (g.state.stars || g.hero.down || g.hero.fall || distance(g.hero, stations[this.shift.line]) > 1.3)
        return this.cancel()
      if (this.shift.tick(dt) === false) g.cue('partMiss')
      if (this.shift.complete) this.clockOut()
    }
    if (this.plate >= 0 && (this.g.state.driving || distance(this.g.player, stations.table) > 78)) this.cancel()
  }
  follow(keys: ReadonlySet<string>, dt: number) {
    const bag = this.holding
    if (bag?.returning) return bag.returnStep(keys, dt)
    if (this.approaching) {
      const g = this.g,
        h = g.hero,
        line = this.approaching.line,
        p = stations[line]
      if (g.time > this.approaching.until || g.state.stars || h.down || h.fall) {
        this.approaching = undefined
        g.notice(
          line === 'concert' ? 'Try again in front of the stage' : 'Line interrupted   /   Approach from the aisle'
        )
        return false
      }
      const d = distance(h, p),
        yaw = angleTo(h, p)
      h.walk(yaw, Math.min(3.21, d * 6.23), dt, d < 0.5 ? p.yaw : yaw)
      g.viewYaw += angle(p.yaw - g.viewYaw) * dt * 4.8
      if (d < 0.094) this.startWork(line)
      return true
    }
    if (this.audience !== undefined || this.shift || this.concert) {
      const p = this.audience !== undefined ? circus.seat : stations[this.shift?.line ?? 'concert'],
        h = this.g.hero
      h.walk(angleTo(h, p), Math.min(1.65, distance(h, p) * 5), dt, p.yaw)
      return true
    }
    const q = this.queue
    if (!q) return false
    const g = this.g
    if (g.orbit <= 0) {
      g.viewYaw += angle(q.goal.yaw - g.viewYaw) * dt * 2.7
      g.pitch += (0.157 - g.pitch) * dt * 2.2
    }
    return q.follow(keys, dt)
  }
}
