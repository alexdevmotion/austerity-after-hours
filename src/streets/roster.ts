import { passCourse } from '../carpati/motoring/course.ts'
import {
  Aro10,
  Aro240,
  Capri,
  DaciaCabrio,
  DaciaRally,
  Deux,
  Fiat125,
  Gaz21,
  Kadett,
  Lada1200,
  Lada2107,
  Man,
  Maluch,
  Moskvich,
  Niva,
  ParadeVolga,
  Renault4,
  roadSlot,
  Skoda,
  Sl280,
  Spider,
  Tourist,
  Tramp,
  Uaz,
} from '../fleet.ts'
import { atSea } from '../litoral.ts'
import { inCapital } from '../outer-capital.ts'
import { distance, type Point } from '../world.ts'
import { causeway, periodRegistration } from './capital.ts'
import { courseAt } from './courses.ts'
import { outside } from './orbital.ts'
import type { StreetCar } from './traffic.ts'

/** Traffic keeps the thirty places it was tuned for. A place belongs to the
 * model of that number and lends itself, one car at a time, to its visitors. */
export const BERTHS = DaciaRally

type Place = 'city' | 'ring' | 'capital' | 'coast' | 'pass' | 'borgo'
type Visitor = {
  style: number
  berths: readonly number[]
  /** How often it turns up, against 1 for the owner of the place. */
  at: Partial<Record<Place, number>>
  /** From across the Iron Curtain: rare away from the beaches in '89. */
  west?: boolean
}

// Export Ladas and Polish Fiats are everyday cars. Forest and farm vehicles
// belong to the hills, foreign tourists to the sea. The open Protocol Volga
// only leaves its garage for the capital.
const visitors: readonly Visitor[] = [
  {
    style: Lada1200,
    berths: [Moskvich, 1],
    at: { city: 1.7, ring: 1.4, capital: 1.6, coast: 0.8, pass: 0.7, borgo: 0.8 },
  },
  {
    style: Lada2107,
    berths: [Skoda, 3],
    at: { city: 1.7, ring: 1.4, capital: 1.6, coast: 0.9, pass: 0.6, borgo: 0.5 },
  },
  {
    style: Fiat125,
    berths: [Maluch, 5],
    at: { city: 1.7, ring: 1.4, capital: 1.6, coast: 1.1, pass: 0.5, borgo: 0.6 },
  },
  {
    style: Niva,
    berths: [Aro10, 6],
    at: { city: 0.4, ring: 0.5, capital: 0.2, coast: 0.2, pass: 1.4, borgo: 1.4 },
  },
  { style: Gaz21, berths: [14], at: { city: 1.1, ring: 0.8, capital: 1, coast: 0.4, pass: 0.4, borgo: 0.7 } },
  { style: ParadeVolga, berths: [14], at: { capital: 0.8 } },
  { style: Uaz, berths: [15], at: { city: 0.3, ring: 0.5, capital: 0.2, pass: 1.2, borgo: 1.4 } },
  { style: Aro240, berths: [15], at: { city: 0.3, ring: 0.4, capital: 0.2, coast: 0.9, pass: 0.8, borgo: 1 } },
  { style: Man, berths: [9], at: { city: 0.6, ring: 1.4, capital: 0.5, pass: 1 } },
  { style: DaciaCabrio, berths: [16], at: { city: 0.3, ring: 0.2, capital: 0.3, coast: 1.2 } },
  { style: Tramp, berths: [12], at: { city: 0.2, capital: 0.1, coast: 1.2, borgo: 0.3 } },
  {
    style: Renault4,
    berths: [2],
    at: { city: 0.2, ring: 0.2, capital: 0.2, coast: 1, pass: 0.4, borgo: 0.4 },
    west: true,
  },
  { style: Deux, berths: [2, 7], at: { ring: 0.1, capital: 0.1, coast: 1, pass: 0.3, borgo: 0.3 }, west: true },
  { style: Spider, berths: [16, 18], at: { capital: 0.1, coast: 1, pass: 0.2 }, west: true },
  { style: Sl280, berths: [Tourist, 19], at: { city: 0.1, capital: 0.4, coast: 0.5 }, west: true },
  {
    style: Kadett,
    berths: [1, 20],
    at: { city: 0.3, ring: 0.5, capital: 0.2, coast: 0.5, pass: 0.3, borgo: 0.2 },
    west: true,
  },
  {
    style: Capri,
    berths: [Tourist, 17],
    at: { city: 0.2, ring: 0.4, capital: 0.1, coast: 0.5, pass: 0.2 },
    west: true,
  },
]
const casts = Array.from({ length: BERTHS }, (_, i) => visitors.filter((v) => v.berths.includes(i + 1)))

// The capital also admits the 1991 Liberta. Leave it in ordinary play
// and review future models here before using them in 1989.
const outingPlace = (style: number) => style !== 5 && style !== DaciaRally && periodRegistration(style)
/** Whether a place on the street is filled at all in '89. */
export const outingBerth = (berth: number) => outingPlace(berth + 1)
/** The city streets of the ordinary campaign hold the first of the fleet. */
export const CITY = 21
const filled = (berth: number, place: Place, outing: boolean) =>
  outing
    ? outingBerth(berth)
    : place === 'city'
      ? berth < CITY
      : place !== 'capital' || periodRegistration(berth + 1)

export function placeOf(p: Point): Place {
  const road = courseAt(p)
  if (road) return road === passCourse ? 'pass' : 'borgo'
  if (atSea(p) || causeway(p)) return 'coast'
  return inCapital(p) ? 'capital' : outside(p) ? 'ring' : 'city'
}

/** Decides which registration fills each place in traffic. A change of car
 * happens only once the last one is out of sight for good. */
export class Roster {
  /** The car on duty in each place, in the order of the original fleet. */
  readonly street: StreetCar[]
  private readonly turns = new Uint32Array(BERTHS)
  private readonly drawn: (Place | undefined)[] = []
  constructor(private readonly cars: readonly StreetCar[]) {
    this.street = cars.slice(0, BERTHS)
  }
  reset() {
    this.turns.fill(0)
    this.drawn.length = 0
    for (let i = 0; i < BERTHS; i++) this.street[i] = this.cars[i]
  }

  /** Call before anything is spawned. A waiting car is replaced only when
   * the player has moved on to somewhere it would look out of place. */
  update(player: Point, outing: boolean) {
    if (!this.cars.length) this.street.length = 0
    const place = placeOf(player)
    const range = place === 'pass' || place === 'borgo' ? 184 : 158
    for (let i = 0; i < this.street.length; i++) {
      const last = this.street[i],
        a = last.actor
      if (a.reserved) continue
      if (a.active ? distance(a, player) <= range : this.drawn[i] === place) continue
      const next = this.draw(i, place, outing)
      this.drawn[i] = place
      if (next === last) continue
      this.street[i] = next
      // Hand over the old position too, out of sight as it is. An inactive
      // car would be taken for a fresh street and could appear in view.
      if (a.active && !next.actor.reserved) next.actor.reset(a)
      a.active = false
    }
  }

  private draw(berth: number, place: Place, outing: boolean) {
    const home = this.cars[berth]
    // An owner that is parked under the player's keys leaves its place empty.
    if (home.actor.reserved || !casts[berth].length || !filled(berth, place, outing)) return home
    const turn = this.turns[berth]++
    // Ordinary play opens on the street everyone remembers.
    if (!turn && place === 'city' && !outing) return home
    let total = 1
    const share = (v: Visitor) => {
      const car = this.cars[roadSlot(v.style)]
      const elsewhere = this.street[berth] !== car && (car.actor.active || this.street.includes(car))
      if (car.actor.reserved || elsewhere) return 0
      return (v.at[place] ?? 0) * (v.west && outing && place !== 'coast' ? 0.35 : 1)
    }
    for (const v of casts[berth]) total += share(v)
    // Golden steps visit the whole cast evenly instead of repeating a car.
    let at = ((berth * 0.7548776662 + turn * 0.6180339887 + 0.31) % 1) * total
    for (const v of casts[berth]) {
      at -= share(v)
      if (at < 0) return this.cars[roadSlot(v.style)]
    }
    return home
  }
}
