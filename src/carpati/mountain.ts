import { inPass } from '../carpati.ts'
import { clamp, distance } from '../world.ts'
import { DaciaRally } from '../fleet.ts'
import { stations } from '../life/places.ts'
import type { Life } from '../life/life.ts'
import { inside, mountainStops } from './places.ts'
import { passDistrict } from './district.ts'
import { passAt, trailStop } from './terrain.ts'
import { Rally, courses, gradeOf } from './rally.ts'
import { Panou } from './panou.ts'

export const signs = {
  control: ['Poarta A.C.R.', 'Enter the rally'],
  hydro: ['Barajul Vidraru', 'Work at the exhibition'],
  chalet: ['Cabana Bâlea Lac', 'Talk to the innkeeper'],
  cableHigh: ['Telecabină · Lac', 'Descend to the waterfall'],
  rescue: ['Salvamont', 'Call in at Salvamont'],
  cableLow: ['Telecabină · Cascadă', 'Ascend to the lake'],
  workshop: ['Cârțișoara', 'Visit the mechanic'],
  villageBread: ['Pâine cu cartofi', 'Visit the village baker'],
  villagePost: ['Oficiul P.T.T.R.', 'Send a postcard home'],
  hiker: ['Poteca de pe mal', 'Speak to the hikers'],
} as const

export type Desk = keyof typeof signs
export type MountainPage = Desk | 'postmark' | 'reply' | 'mountains' | 'rallyResults' | 'generator'
export const desks = Object.keys(signs) as Desk[]
const marks: Record<Exclude<Desk, 'hiker'>, number> = {
  villageBread: 16,
  villagePost: 16,
  control: 1,
  hydro: 2,
  chalet: 4,
  cableHigh: 4,
  cableLow: 8,
  rescue: 8,
  workshop: 16,
}
export const terminal = (s: Desk) => s === 'cableHigh' || s === 'cableLow'
type Report = { run: Rally; better: boolean; pay: number }
export type Ride = { t: number; ascending: boolean; view: number; look: number; pitch: number }

export class Mountain {
  life: Life
  rally?: Rally
  report?: Report
  ride?: Ride
  game?: Panou
  panelPay = 0
  club = true
  illustration = 0
  constructor(life: Life) {
    this.life = life
  }
  get g() {
    return this.life.g
  }
  get b() {
    return this.g.pocket.book
  }
  get cargo() {
    if (!inPass(this.g.player) || this.g.state.driving || this.ride) return
    if (this.b.salvage === 1) return 'rescue'
    if (this.b.cheese) return 'cheese'
  }
  get active() {
    return !!(this.ride || this.game)
  }
  get stampCount() {
    return this.b.trailBook.toString(2).replaceAll('0', '').length
  }
  get ready() {
    const l = this.life
    return (
      (l.panel === 'control' || l.panel === 'chalet' || l.panel === 'hydro' || l.panel === 'rescue') &&
      distance(this.g.hero, stations[l.panel]) < 4
    )
  }
  get pinned() {
    return desks.find((id) => stations[id] === this.g.waypoint)
  }
  get contact() {
    if (!inPass(this.g.hero)) return
    const id = desks.find(
      (d) =>
        (d !== 'hiker' || this.b.salvage !== 3) &&
        distance(this.g.hero, stations[d]) < (d === 'hiker' ? 3.88 : 3.26)
    )
    if (id) return { verb: signs[id][1], act: () => this.visit(id) }
  }
  get target() {
    return this.goalFrom(this.g.player)
  }
  goalFrom(p: { x: number; z: number }): Desk | undefined {
    const b = this.b
    const below = distance(p, mountainStops.cableLow) < distance(p, trailStop)
    if (b.salvage === 1) return below ? 'cableLow' : 'hiker'
    if (b.salvage === 2 || b.cheese)
      return below && distance(p, mountainStops.cableLow) < 190 ? 'cableLow' : 'chalet'
    if (b.rescueReturn && distance(p, trailStop) < 350) return 'cableHigh'
  }
  get status() {
    const g = this.g
    const id = this.pinned
    if (
      !id &&
      (!inPass(g.player) || g.waypoint || g.night.active || g.state.stars || g.plan.ride || g.raceIndex >= 0)
    )
      return
    const name = passDistrict(g.player.x, g.player.z)
    const station = id ?? this.target
    const hint =
      station === 'hiker'
        ? 'Look below the road, beside the trail marker.'
        : station === 'chalet' && this.b.salvage === 2
          ? 'Tell the innkeeper the pair are safe.'
          : station === 'cableLow' && this.b.salvage === 1
            ? 'Ride up for free with the rescue case.'
            : station === 'cableLow' && this.b.salvage === 2
              ? 'Ride up and report to the innkeeper.'
              : station === 'cableHigh' && this.b.rescueReturn
                ? 'Show the ticket clerk your stamped return.'
                : station
                  ? signs[station][1] + '   /   E at the marker'
                  : name === 'Poarta A.C.R.'
                    ? 'Enter the rally here or take the road to Vidraru.'
                    : 'I   /   Carnet de drum · stops & stage times'
    return {
      label: this.life.quick ? 'Munții Făgăraș   /   Octombrie 1989' : 'Munții Făgăraș   /   Transfăgărășan',
      title: station ? signs[station][0] : name,
      hint,
    }
  }
  visit(id: Desk) {
    const l = this.life,
      g = this.g
    if (distance(g.hero, stations[id]) > 4 || g.state.driving) return
    if (g.waypoint === stations[id] || (id === 'control' && l.tracked?.key === 'pass')) g.waypoint = null
    if (id !== 'hiker') {
      const bit = marks[id]
      if (!(this.b.trailBook & bit)) {
        const book = this.b.trailBook | bit
        if (g.pocket.post(book === 31 ? 'Carnet de drum' : '', book === 31 ? 55 : 0, {}, { trailBook: book }))
          g.cue('stamp')
      }
    }
    l.show(id)
  }
  /** Stage and commuter traffic share the actual selected vehicle. The only
   * loaned car here is a period 1310, returned to the player after the run. */
  launch(id: number, club = this.club) {
    const l = this.life,
      g = this.g
    if (!Number.isInteger(id) || !courses[id]) return
    const after = l.panel === 'rallyResults' && !!this.report
    if (!after && !this.ready) return
    const run = new Rally(id, club ? DaciaRally : g.state.style, this.b.rallyRecords[id])
    const bay = passAt(run.start, 3.18)
    if (!g.startPass(bay, club, after)) return l.error('Start blocked. Try the club Dacia or move the parked car.')
    this.club = club
    l.close()
    this.report = undefined
    this.rally = run
    g.lineEnd = g.toastEnd = 0
    g.save(g.state)
  }
  get eligible() {
    const g = this.g
    return !g.state.patrol && g.car.hp >= 20 && g.car.w < 2.1 && g.car.d < 5.4
  }
  get holding() {
    return (this.rally?.countdown ?? 0) > 0
  }
  recover() {
    const r = this.rally,
      g = this.g
    if (!r || this.holding || r.finished || g.transfer) return
    const a = r.respawn
    if (!g.space.canSpawn(g.car, a)) return g.notice('Road blocked   /   Try again')
    g.car.place(a)
    Object.assign(g.state.car, { x: a.x, z: a.z, yaw: a.yaw })
    g.viewYaw = a.yaw
    g.orbit = 0
    g.pitch = 0.16
    r.resetToRoad()
    g.notice('Back on the road   /   +5 s')
    g.cue('door')
  }
  abandon(announce = true) {
    if (!this.rally) return
    this.report = this.rally = undefined
    if (announce) this.g.notice('A.C.R.   /   Stage abandoned')
  }
  drive(dt: number) {
    const r = this.rally,
      g = this.g
    if (!r || this.holding || r.finished) return
    if (!g.state.driving || g.state.stars || g.transfer || g.car.hp <= 0 || g.car.style !== r.car)
      return this.abandon()
    const n = r.tape.length
    r.advance(g.car, dt)
    if (r.tape.length === n) return
    if (!r.finished) {
      g.cue('ping')
      return
    }
    const id = r.id
    const score = gradeOf(r.total, id)
    const best = r.best.at(-1) ?? 0
    const better = !best || r.total < best
    const premium = score === 'Aur' ? 1 : score === 'Argint' ? 0.67 : 0.42
    let pay = Math.round(r.course.prize * premium) + (better && best ? 12 : 0)
    const records = this.b.rallyRecords.slice()
    if (better) records[id] = r.tape.slice()
    if (!g.pocket.post('A.C.R. · ' + r.course.name, pay, {}, { rallyRecords: records })) pay = 0
    this.report = { run: r, better: better && !!pay, pay }
    this.life.show('rallyResults')
    g.cue('win')
    g.save(g.state)
  }
  get freeRide() {
    return this.b.salvage === 1 || this.b.salvage === 2 || (this.life.panel === 'cableHigh' && this.b.rescueReturn)
  }
  board() {
    const g = this.g,
      l = this.life,
      p = l.panel
    if (!p || !(p === 'cableLow' || p === 'cableHigh') || g.state.driving || distance(g.hero, stations[p]) > 3.5)
      return
    const asc = p === 'cableLow'
    if (
      !g.pocket.post(
        'Telecabină · Bâlea',
        this.freeRide ? 0 : -5,
        {},
        { crossings: this.b.crossings + 1, rescueReturn: this.b.rescueReturn && asc }
      )
    )
      return l.error('A ticket is 5 lei. The road is free.')
    l.close()
    this.ride = { t: 0, ascending: asc, view: 0, look: 0, pitch: 0 }
    g.cue('door')
    g.lineEnd = g.toastEnd = 0
    g.action.ground()
    g.save(g.state)
  }
  /** A ticket buys the complete crossing. Even a save made with the car
   * halfway along the rope puts the player safely outside the far booth. */
  landing(trip: Ride) {
    const to = trip.ascending ? 'cableHigh' : 'cableLow'
    const p = inside(mountainStops[to], 0, -3.95, Math.PI)
    const safe = this.g.safeFooting(p)
    const pose = { x: safe.x, z: safe.z, yaw: p.yaw }
    const next: Desk | undefined =
      !this.g.waypoint || this.g.waypoint === stations[to] ? (trip.ascending ? 'chalet' : 'rescue') : undefined
    const target = this.goalFrom(pose) ?? next
    return { pose, target }
  }
  arrive() {
    const trip = this.ride
    if (!trip) return
    const g = this.g,
      l = this.life
    this.ride = undefined
    const { pose, target } = this.landing(trip)
    g.hero.place(pose)
    Object.assign(g.state.hero, { x: g.hero.x, z: g.hero.z, yaw: g.hero.yaw })
    g.viewYaw = g.hero.yaw
    g.pitch = 0.095
    g.orbit = 0
    g.grace = 3
    if (target) l.trackStation(target)
    g.cue('door')
    g.notice(trip.ascending ? 'Bâlea Lac   /   Cabana' : 'Bâlea Cascadă   /   Salvamont')
    g.save(g.state)
  }
  look(dx: number, dy: number) {
    const r = this.ride
    if (!r) return
    r.look = clamp(r.look + dx, -1.34, 1.34)
    r.pitch = clamp(r.pitch + dy, -0.83, 1.04)
  }
  key(code: string) {
    const ride = this.ride
    if (ride) {
      if (code === 'KeyC') {
        ride.view = 1 - ride.view
        ride.look = ride.pitch = 0
      }
      if (code === 'KeyX' || code === 'Escape') this.arrive()
      return
    }
    const game = this.game
    if (!game) return
    if (code === 'Escape' || code === 'KeyX') {
      this.game = undefined
      return
    }
    if (code === 'Space' || code === 'KeyR') {
      game.replay()
      return
    }
    let id = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'].indexOf(code)
    if (id < 0) id = ['KeyA', 'KeyW', 'KeyS', 'KeyD'].indexOf(code)
    if (/^Digit[1-4]$/.test(code)) id = +code.at(-1)! - 1
    const result = game.press(id)
    if (result === 'finish') {
      this.game = undefined
      const ok = this.g.pocket.post('Vidraru · machetă', game.pay, {}, { samplers: this.b.samplers + 1 })
      this.panelPay = ok ? game.pay : 0
      this.life.show('generator')
      this.g.cue('shift')
    } else if (result === 'miss' || result === 'round') this.g.cue(result === 'miss' ? 'partMiss' : 'stamp')
  }
  cut(dt: number, keys: ReadonlySet<string>) {
    const r = this.rally
    if (r && this.holding) {
      r.launch(dt)
      return true
    }
    if (this.game) {
      this.game.tick(dt)
      return true
    }
    if (!this.ride) return false
    this.look(
      (+keys.has('ArrowLeft') - +keys.has('ArrowRight')) * dt * 1.52,
      (+keys.has('ArrowDown') - +keys.has('ArrowUp')) * dt
    )
    this.g.time += dt
    this.ride.t = Math.min(1, this.ride.t + dt / 46)
    if (this.ride.t >= 1) this.arrive()
    return true
  }
  reset() {
    this.rally = this.report = this.ride = this.game = undefined
    this.club = true
  }
}
