import { clamp, distance } from '../world.ts'
import { peco, pecoLane, pecoStyles } from '../peco-site.ts'
import { landmarks } from '../outer-capital.ts'
import { registration } from '../plates.ts'
import type { Actor } from '../physics.ts'
import type { Choice, Form } from './counters.ts'
import type { Life } from './life.ts'
import { rentalFee } from './hire.ts'

export type PecoPage = 'peco' | 'coupon' | 'waybill'
export const recipients = [
  { name: 'Bunica Ana', pos: { x: 313, z: 993.6, yaw: 0 } },
  { name: 'Tipograful Marin', pos: { x: -11, z: -993.6, yaw: Math.PI } },
]
export const runs = [
  {
    title: 'Satul Nou',
    cargo: 'Medicamente pentru bunica',
    detail: 'Take Grandma her parcel at the village gate.',
    target: landmarks.village.parking,
    word: 'pare',
    en: 'even',
    pay: 153,
    budget: 7,
  },
  {
    title: 'Casa Scînteii',
    cargo: 'Șpalturile de duminică',
    detail: 'Bring the proofs to the printer’s entrance.',
    target: landmarks.press.parking,
    word: 'impare',
    en: 'odd',
    pay: 177,
    budget: 8,
  },
] as const
const interval = 5

const ease = (t: number) => {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}
export function parity(plate: string) {
  return Number(plate.match(/\d(?=\D*$)/)?.[0] ?? 0) % 2
}
/** Each driver waits for the car ahead to pull away before taking
 * their place. Keep the queue on the same centreline as Ilie's wheels. */
export function carAt(index: number, age: number) {
  const away = age - index * interval - 2
  if (away > 0 && index < 3) return away < 2 ? 2 * away * away : 8 * (away - 1)
  let m = -6 * index
  for (let i = 0; i < index; i++) m += 6 * ease((age - interval * i - 2.66 - i * 0.04) / 2.26)
  return m
}
const cost = (litres: number) => Math.round(litres * 9)
export const allowance = 10
type Ticket = {
  base: number
  fuel: number
  clean: number
  family: number
  net: number
  kilometres: number
  left: number
  route: number
}
type Refuel = { age: number; litres: number; flow: boolean }
export type SundayCheckpoint =
  | Refuel
  | {
      litres: number
      metres: number
      remaining: number
      clean: boolean
      hp: number
    }

/** The coupon belongs to the consignment. It is settled out of the
 * delivery fee, so an exhausted coupon never immobilises free roam. */
export class Sunday {
  phase?: 'queue' | 'pump' | 'drive'
  route = 0
  private age = 0
  private flow = false
  litres = 0
  remaining = 0
  metres = 0
  private hp = 0
  private damaged = false
  private car?: Actor
  private previous = { x: 0, z: 0 }
  receipt?: Ticket
  private others: Actor[] = []
  private refillAt = 0
  readonly positions = [Infinity, Infinity, Infinity]
  constructor(readonly life: Life) {}
  get g() {
    return this.life.g
  }
  get customers(): readonly Actor[] {
    return this.others
  }
  get sound() {
    if (!this.phase) return
    return {
      phase: this.phase,
      ahead: this.ahead,
      litres: this.litres,
      low: this.remaining <= 1.5 && this.phase === 'drive',
      pan: 0.48,
    }
  }
  get plate() {
    const { style, prize, patrol } = this.g.state
    return registration(style, prize ? 'prize' : patrol, !!this.life.quick)
  }
  get empty() {
    return this.remaining <= 0.00001
  }
  get ahead() {
    return this.phase === 'queue' ? Math.max(1, 3 - Math.floor(this.age / interval)) : 0
  }
  get flowing() {
    return this.flow
  }
  get trip() {
    return runs[this.route]
  }
  get goal() {
    return this.phase === 'drive' ? this.trip.target : null
  }
  get waiting() {
    return this.phase === 'queue' || this.phase === 'pump'
  }
  get checkpoint(): SundayCheckpoint | undefined {
    if (this.phase === 'drive')
      return {
        litres: this.litres,
        metres: this.metres,
        remaining: this.remaining,
        clean: this.clean,
        hp: this.hp,
      }
    if (this.waiting) return { age: this.age, litres: this.litres, flow: this.flow }
  }
  get cost() {
    return cost(this.litres)
  }
  get clean() {
    return !!this.car && !this.damaged && Math.round(this.car.hp) >= this.hp
  }
  get status() {
    const phase = this.phase
    if (!phase) return
    const trip = this.trip
    const label = 'PECO   /   ' + this.plate
    if (phase === 'queue')
      return {
        label,
        title: this.ahead + ' ahead of you',
        hint: 'The line moves on its own. C for the driver’s seat.',
      }
    if (phase === 'pump')
      return {
        label,
        title: 'Bon de benzină',
        hint: this.flow
          ? 'E to stop at about ' + trip.budget + ' L. A full tank buys a detour.'
          : 'E to start. Fuel costs 9 lei/L from the delivery fee.',
      }
    return {
      label: trip.cargo,
      title: trip.title,
      hint: this.arrived ? 'Stop by the kerb and press E.' : trip.detail + ' Ease off to save fuel.',
    }
  }
  get arrived() {
    return this.phase === 'drive' && distance(this.g.player, this.trip.target) < 13
  }
  get entry() {
    const g = this.g
    if (
      this.phase ||
      !g.state.driving ||
      g.transfer ||
      g.night.active ||
      g.plan.ride ||
      g.plan.restricted ||
      g.raceIndex >= 0 ||
      g.state.stars ||
      g.onGrid
    )
      return false
    const { x, z } = g.player
    return Math.abs(x - peco.start.x) < 10.5 && Math.abs(z - peco.start.z) < 6.8
  }
  fee(style: 6 | 22) {
    const g = this.g
    if (g.state.hired && g.car.style === style && distance(g.car, peco.start) < 0.9) return 0
    return style === 6 ? 26 : rentalFee(style, g.pocket.book.savings)!
  }
  /** The cashier and the queue must agree that this vehicle can reach the pump. */
  clearLane(car: Actor, exchange?: Actor) {
    const except = exchange ? [...this.others, exchange] : this.others
    for (let i = -18; i <= 4; i++) if (!this.g.space.canSpawn(car, pecoLane(i), ...except)) return false
    return true
  }
  get prompt() {
    if (this.phase === 'pump')
      return 'E|' + (this.flow ? 'Stop at ' + this.litres.toFixed(2) + ' L' : 'Start the pump')
    if (this.phase === 'queue') return 'Space|Next place'
    if (this.phase === 'drive')
      return this.arrived ? (this.g.car.speed < 2 ? 'E|Hand over the parcel' : '↓|Stop to deliver') : ''
    if (this.entry) return this.g.car.speed > 4.5 ? '↓|Slow down for PECO' : 'E|PECO · Sunday delivery'
    return ''
  }
  interact() {
    if (this.phase === 'queue') {
      this.advance()
      return true
    }
    if (this.phase === 'pump') {
      if (!this.flow) {
        this.flow = true
        this.g.cue('key')
      } else if (this.litres < 5) this.g.notice('Minimum 5 L   /   ' + this.trip.budget + ' L recommended')
      else this.drive()
      return true
    }
    if (this.phase === 'drive') {
      if (this.arrived && this.g.car.speed < 2) this.deliver()
      else this.g.notice(this.arrived ? 'Stop to deliver' : 'Take the parcel to ' + this.trip.title)
      return true
    }
    if (!this.entry) return false
    if (this.g.car.speed > 4.5) this.g.notice('Slow down at the end of the line')
    else if (this.g.car.d > 5.54 || this.g.state.patrol)
      this.g.notice('Private cars only   /   Borrow a Dacia at the PECO window')
    else if (this.g.car.hp <= 0) this.g.notice('Repair first   /   Hold T')
    else this.life.show('coupon')
    return true
  }
  private error(message: string) {
    this.life.message = message
    this.g.cue('fail')
  }
  private start(route: number) {
    const g = this.g,
      car = g.car
    if (
      this.life.panel !== 'coupon' ||
      !this.entry ||
      car.hp <= 0 ||
      car.d > 5.54 ||
      g.state.patrol ||
      car.speed > 4.5
    )
      return
    if (route !== parity(this.plate))
      return this.error(
        'The last digit on ' + this.plate + ' is ' + runs[1 - route].en + '. Pick the other Sunday.'
      )
    // A previous hire can still be parked in a numbered berth. Never
    // displace another vehicle to make room for an automatic sequence.
    if (!this.clearLane(car))
      return this.error('The lane is blocked. Clear the approach before joining the queue.')
    this.life.close()
    g.plan.track(null)
    this.join(route, { age: 0, litres: 0, flow: false })
    g.cue('stamp')
  }
  restore(wait: SundayCheckpoint) {
    if (typeof wait !== 'object' || !wait) return
    const g = this.g
    if (!g.state.driving || g.state.stars || g.state.patrol || g.car.hp <= 0 || g.car.d > 5.54) return
    if ('remaining' in wait) {
      const { remaining, litres, metres, clean, hp } = wait
      if (
        ![remaining, litres, metres, hp].every(Number.isFinite) ||
        typeof clean !== 'boolean' ||
        remaining < 0 ||
        remaining > litres ||
        litres < 5 ||
        litres > allowance ||
        hp < 0 ||
        hp > 100 ||
        metres < 0 ||
        metres > litres / 0.00232 + 10
      )
        return
      this.age = interval * 3 + 34
      this.car = g.car
      this.route = parity(this.plate)
      this.hp = hp
      this.damaged = !clean
      this.litres = litres
      this.metres = metres
      this.remaining = remaining
      this.previous = { x: g.car.x, z: g.car.z }
      this.phase = 'drive'
      this.receipt = undefined
      return
    }
    // The checkpoint vehicle starts at the back. Reject malformed or stale
    // meter readings without ever placing a vehicle between other customers.
    const { age, litres, flow } = wait
    if (
      !this.entry ||
      distance(g.car, peco.start) > 0.1 ||
      !Number.isFinite(age) ||
      age < 0 ||
      typeof flow !== 'boolean' ||
      !Number.isFinite(litres) ||
      litres < 0 ||
      litres >= allowance ||
      (age < interval * 3 && flow) ||
      (!flow && litres !== 0) ||
      !this.clearLane(g.car)
    )
      return
    this.join(parity(this.plate), { age: Math.min(age, interval * 3 + 34), litres, flow })
  }
  private join(route: number, wait: Refuel) {
    const g = this.g,
      car = g.car
    this.car = car
    this.hp = Math.round(car.hp)
    this.damaged = false
    this.route = route
    this.age = wait.age
    this.litres = wait.litres
    this.remaining = this.metres = 0
    this.flow = wait.flow
    this.phase = this.age < interval * 3 ? 'queue' : 'pump'
    this.refillAt = 0
    this.receipt = undefined
    this.park()
    this.forecourt()
    g.viewYaw = peco.start.yaw
    g.pitch = 0.17
    g.orbit = 0
  }
  advance() {
    if (this.phase !== 'queue') return
    this.age = Math.min(interval * 3, interval * (Math.floor(this.age / interval) + 1))
    this.park()
    this.forecourt()
    if (this.age >= interval * 3) this.phase = 'pump'
  }
  private park(dt = 0) {
    const from = carAt(3, this.age - dt)
    const pose = pecoLane(from)
    const car = this.g.car
    car.place(pose)
    if (dt) car.body.setLinearVelocity({ x: (from - carAt(3, this.age)) / dt, y: 0 })
    Object.assign(this.g.state.car, pose)
  }
  private drive() {
    this.flow = false
    this.phase = 'drive'
    this.litres = Math.round(this.litres * 100) / 100
    this.remaining = this.litres
    this.previous = { x: this.g.car.x, z: this.g.car.z }
    this.g.cue('stamp')
    this.g.notice(this.trip.title + '   /   ' + this.litres.toFixed(1) + ' L   ·   ' + this.cost + ' lei')
  }
  private deliver() {
    const g = this.g
    if (!this.car || this.car !== g.car || !g.state.driving || this.phase !== 'drive') return
    const base = this.trip.pay,
      clean = this.clean ? 25 : 0,
      family = g.state.prize ? 24 : 0
    const net = base + clean + family - this.cost
    if (!g.pocket.finishSunday(this.route, net)) {
      g.notice('Check your wallet and press E again.')
      return
    }
    this.receipt = {
      base,
      fuel: this.cost,
      clean,
      family,
      net,
      kilometres: this.metres / 1000,
      left: this.remaining,
      route: this.route,
    }
    this.reset()
    g.cue('delivered')
    g.save(g.state)
    this.life.show('waybill')
  }
  stop(text = 'Delivery cancelled') {
    if (!this.phase) return
    this.reset()
    this.g.notice(text + '   /   No fuel charge', 4.4)
  }
  reset(fresh = false) {
    this.phase = undefined
    this.car = undefined
    this.flow = false
    this.refillAt = fresh ? 0 : this.g.time + 12
    for (const a of this.others) a.active = false
    this.positions.fill(Infinity)
  }
  private forecourt() {
    const g = this.g
    const gap = distance(g.player, peco.pump)
    if (gap > 111 || (this.phase === 'drive' && this.age > 34) || g.time < this.refillAt) {
      for (const actor of this.others) actor.active = false
      this.positions.fill(Infinity)
      return
    }
    // An undelivered car may still be parked in a numbered space after
    // cancelling. Never refill the lane around it, even on an older save.
    const c = g.car
    if (
      !this.phase &&
      !this.others.some((a) => a.active) &&
      c.x > peco.pump.x - 4 &&
      c.x < peco.start.x - 3 &&
      Math.abs(c.z - peco.pump.z) < 2.5
    )
      return
    for (let i = 0; i < 3; i++) {
      const m = carAt(i, this.phase ? this.age : 0)
      const p = pecoLane(m)
      let a = this.others[i]
      if (!a) {
        a = this.others[i] = g.space.actor('car', p, 0, pecoStyles[i])
        a.body.setType('kinematic')
        a.active = false
      }
      if (m > 21) a.active = false
      else if (!a.active && g.space.canSpawn(a, p)) a.active = true
      if (a.active) a.place(p)
      this.positions[i] = a.active || (m > 21 && m < 132) ? m : Infinity
    }
  }
  tick(dt: number) {
    const g = this.g
    if (this.phase && (!g.state.driving || this.car !== g.car || g.state.stars > 0 || !g.car.hp))
      this.stop(g.state.stars ? 'Delivery interrupted' : 'Delivery cancelled')
    if (this.phase) this.age += dt
    if (this.phase === 'queue') {
      this.park(dt)
      if (this.age >= interval * 3) this.phase = 'pump'
    } else if (this.phase === 'pump' && this.flow) {
      this.litres = Math.min(allowance, this.litres + dt * 1.52)
      if (this.litres === allowance) this.drive()
    } else if (this.phase === 'drive') {
      // Score visible condition loss for the whole trip. A repair restores
      // the car but cannot bring back a lost delivery bonus.
      if (Math.round(g.car.hp) < this.hp) this.damaged = true
      const d = distance(this.previous, g.car)
      if (d > 10) return this.stop('Delivery interrupted')
      this.previous.x = g.car.x
      this.previous.z = g.car.z
      this.metres += d
      const fast = Math.max(0, g.car.speed - 15)
      this.remaining = Math.max(
        0,
        this.remaining -
          d * (0.00232 + fast * fast * 0.0000028 + Math.abs(g.slip) * 0.0014 + g.motor.load * 0.00038)
      )
      if (this.empty && !this.arrived) this.stop('Coupon spent. Back to free roam')
    }
    if (this.phase || distance(g.player, peco.pump) < 111 || this.positions.some(Number.isFinite)) this.forecourt()
  }
  page(page: PecoPage): Form {
    const g = this.g,
      l = this.life
    if (page === 'waybill' && this.receipt) {
      const bill = this.receipt,
        rural = bill.route === 0
      return {
        issuer: 'Foaie de parcurs  /  ' + this.plate,
        speaker: recipients[bill.route].name,
        title: rural ? 'Pachetul bunicii' : 'Bun de tipar',
        text: rural
          ? '„Să nu uitați plasa în portbagaj! V-am pus și niște mere în ea.”'
          : '„Tocmai la timp, tovarășe. În zece minute intrăm la tipar.”',
        stamp: 'Livrat · ' + bill.net + ' lei',
        choices: [
          { title: 'Drum bun!', detail: 'Back to free roam', select: () => l.close() },
          {
            title: 'Altă duminică',
            detail: 'Return to PECO by the factory',
            badge: 'GPS',
            select: () => l.trackStation('peco'),
          },
        ],
      }
    }
    if (page === 'coupon') {
      const seen = g.pocket.book.sundays
      return {
        issuer: 'PECO   /   Auto particular  ·  ' + this.plate,
        title: 'Duminică pe șosea',
        text: 'Only cars with the right last digit can travel each Sunday. Match your plate to a day. Wait for fuel and pay for what you take out of the fee.',
        choices: [
          ...runs.map((run, i) => ({
            title: 'Numere ' + run.word + (seen & (1 << i) ? '   ✓' : ''),
            detail: run.en + ' plates · ' + run.title,
            badge: run.pay + ' lei',
            select: () => this.start(i),
          })),
          { title: 'Altă dată', detail: 'Drive away', select: () => l.close() },
        ],
      }
    }
    const plateFor = (style: number) => registration(style, false, !!this.life.quick)
    const bring = (style: number, entry: string, plate: string, fee: number, family = false): Choice => ({
      title: entry,
      detail: plate + '  /  ' + runs[parity(plate)].en + ' · ' + runs[parity(plate)].title,
      badge: fee ? fee + ' lei' : 'Chei',
      select: () => {
        if (g.pocket.lei < fee) return this.error('You need ' + (fee - g.pocket.lei) + ' more lei.')
        if (!g.pecoCar(style, family)) return this.error('The pick-up bay is busy. Move your parked car first.')
        l.close()
        g.plan.track(null)
        g.waypoint = g.state.car
        g.notice('Find ' + plate + '   /   F to drive · E to join the line', 6)
      },
    })
    return {
      issuer: 'PECO   /   23 August',
      title: 'La benzinărie',
      speaker: 'Cora',
      text: '„Un drum duminică?” Pick a car for the parcel run. Take the wheel and press E at the tail of the petrol queue.',
      choices: [
        ...(g.pocket.book.passbook === 4 ? [bring(8, 'Dacia tatei', registration(8, 'prize'), 0, true)] : []),
        bring(0, 'Dacia mea', plateFor(0), 0),
        bring(6, 'Dacia Papuc', plateFor(6), this.fee(6)),
        bring(22, 'Dacia 1100', plateFor(22), this.fee(22)),
        { title: 'Pe cont propriu', detail: 'Bring your own car to the queue', select: () => l.close() },
      ],
    }
  }
}
