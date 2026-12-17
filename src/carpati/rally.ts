import { arch, nearestPass, passAt, terraces } from './terrain.ts'
import { paceNote } from './notes.ts'
import type { Point } from '../world.ts'

/** One continuous A.C.R. route. Stage times are in seconds, records and
 * the split tape use centiseconds to keep the printed totals exact. */
const gate = terraces.gate.s + 60
const dam = arch.end + 88
const climb = terraces.summit.s - 88
const descent = terraces.summit.s + 95
export const courses = [
  { name: 'Pe baraj', description: 'Pines & the dam', start: gate, end: dam, gold: 56, silver: 74, prize: 38 },
  {
    name: 'Tunelul Capra',
    description: 'The climb to Bâlea',
    start: dam,
    end: climb,
    gold: 125,
    silver: 171,
    prize: 65,
  },
  {
    name: 'Patru ace',
    description: 'All four hairpins',
    start: descent,
    end: terraces.falls.s - 90,
    gold: 155,
    silver: 204,
    prize: 76,
  },
  {
    name: 'Transfăgărășan',
    description: 'Full rally to Cârțișoara',
    start: gate,
    end: terraces.village.s - 110,
    gold: 382,
    silver: 514,
    prize: 162,
  },
] as const
export const sectorCount = (id: number) => Math.ceil((courses[id].end - courses[id].start) / 465)
export const km = (m: number) => (m / 1000).toFixed(2) + ' km'
export function rallyClock(cs: number) {
  const ticks = Math.max(0, Math.round(cs))
  return (
    Math.floor(ticks / 6000) +
    ':' +
    String(Math.floor(ticks / 100) % 60).padStart(2, '0') +
    '.' +
    String(ticks % 100).padStart(2, '0')
  )
}
export const gradeOf = (cs: number, id: number) =>
  !cs ? '' : cs <= courses[id].gold * 100 ? 'Aur' : cs <= courses[id].silver * 100 ? 'Argint' : 'Bronz'

export class Rally {
  readonly course: (typeof courses)[number]
  readonly start: number
  readonly end: number
  readonly gates: number[]
  readonly tape: number[] = []
  readonly car: number
  readonly id: number
  readonly best: number[]
  s: number
  high: number
  /** The only reversible progress is the current position. Missing a
   * time control requires crossing it on the road before the next counts. */
  valid = true
  seconds = 0
  penalty = 0
  countdown = 3.25
  split = 0
  difference?: number
  away = 0
  constructor(id: number, car: number, previous: readonly number[]) {
    this.id = id
    this.car = car
    this.course = courses[id]
    this.start = this.high = this.s = this.course.start
    this.end = this.course.end
    this.best = previous.slice()
    const count = sectorCount(id)
    this.gates = Array.from({ length: count }, (_, i) => this.start + (this.end - this.start) * ((i + 1) / count))
  }
  get progress() {
    return Math.max(0, Math.min(1, (this.s - this.start) / (this.end - this.start)))
  }
  get wrong() {
    return this.high - this.s > 29 || !this.valid
  }
  get next() {
    return this.gates[this.tape.length] ?? this.end
  }
  get total() {
    return Math.max(1, Math.round((this.seconds + this.penalty) * 100))
  }
  get finished() {
    return this.tape.length === this.gates.length
  }
  get respawn() {
    return passAt(Math.max(this.start, Math.min(this.high, this.next - 10)), 3.18)
  }
  note(speed: number) {
    return this.wrong ? undefined : paceNote(this, speed)
  }
  launch(dt: number) {
    this.countdown = Math.max(0, this.countdown - dt)
  }
  resetToRoad() {
    this.penalty += 5
    this.high = this.s = this.respawn.s
    this.away = 0
    this.valid = true
  }
  advance(p: Point, dt: number) {
    if (this.finished || this.countdown > 0) return
    this.seconds += dt
    this.split = Math.max(0, this.split - dt)
    const spot = nearestPass(p.x, p.z)
    const before = this.s
    this.s = spot.s
    // A high-speed car cannot jump to the neighbouring leg of a hairpin.
    // Return to the last legal stretch or use the five-second recovery.
    this.valid = spot.distance <= 10.5 && spot.s < this.high + 12 + dt * 80
    if (!this.valid) {
      this.away += dt
      return
    }
    this.away = 0
    this.high = Math.max(this.s, this.high)
    const gate = this.next
    if (this.s < gate || before >= gate) return
    const overrun = dt * Math.min(1, (this.s - gate) / Math.max(0.0001, this.s - before))
    const stamp = Math.max(1, Math.round((this.seconds - overrun + this.penalty) * 100))
    const last = this.best[this.tape.length]
    this.difference = last ? stamp - last : undefined
    this.tape.push(stamp)
    if (this.finished) this.seconds -= overrun
    else this.split = 3.5
  }
}
