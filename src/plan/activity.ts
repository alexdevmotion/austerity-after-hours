import { ParadeVolga } from '../fleet.ts'
import type { Simulation } from '../simulation.ts'
import { distance, type Point, type Pose } from '../world.ts'
import { windows } from '../paperwork.ts'
import { pressed } from '../motor.ts'
import { Archive, sample, stamp, type Run } from './archive.ts'
import { Cinema } from './cinema.ts'
import { paceAt, rallySplits } from './pace.ts'
import { Press, Switchboard } from './boards.ts'
import { bayRadius, boardingSpeed, Cab } from './taxi.ts'
import {
  jobs,
  offices,
  papers,
  tapes,
  copies,
  copyLines,
  stops,
  routes,
  type Job,
  type Tape,
  type StreetJob,
} from './districts.ts'

type Monitor =
  { kind: 'press'; press: Press } | { kind: 'power'; board: Switchboard } | { kind: 'cache'; tape: Tape }
type Ride = {
  id: StreetJob
  index: number
  time: number
  started: boolean
  penalty: number
  tape: number
  run: Run
}
export const limits = { taxi: 145, video: 75, rally: 180 }
const repeatFee = 8
export const finishLine = (r: Ride) => r.id === 'video' && r.index === copies.length
export function tips(r: Ride) {
  return Math.max(1, Math.round((limits.taxi - r.time) * 1.25 + 90 - r.penalty))
}
export type Tracking = Job | Tape

export class Plan {
  tracking: Tracking | null = null
  panel: Monitor | null = null
  lastTape?: Tape
  cinema: Cinema
  cab: Cab
  ride: Ride | null = null
  /** The street job this session was opened for. */
  quick?: Job
  private failedUntil = 0
  private horns: number[] = []
  private gearTime = 0
  fruit = -30
  banners = -30
  fruitOrigin: Pose = { x: 0, z: 0, yaw: 0 }
  bannerOrigin: Pose = { x: 0, z: 0, yaw: 0 }
  videoHit = -30
  reveal?: { start: number; yaw: number; pitch: number }
  vhs = false
  sounds: (Job | 'tape')[] = []
  result?: { id: Job; score: string; best: boolean; until: number; reward: boolean }
  constructor(
    readonly g: Simulation,
    readonly archive: Archive
  ) {
    this.cab = new Cab(g)
    this.cinema = new Cinema(g, archive)
  }
  get active() {
    const t = this.tracking
    return (
      this.ride?.id ??
      (this.panel?.kind === 'cache' ? this.panel.tape.id : this.panel?.kind) ??
      (typeof t === 'string' ? t : t?.id) ??
      null
    )
  }
  /** Losing the job the session was opened for offers another go on the spot. */
  get retry() {
    return this.g.testDrive && !this.ride && this.g.time < this.failedUntil ? this.quick : undefined
  }
  get goal() {
    const r = this.ride
    if (r) return routes[r.id][r.index] ?? null
    const t = this.tracking
    if (!t) return null
    if (typeof t === 'string') return offices[t].goal
    // Resolve a distant search circle only when the player is close enough
    // to see the cassette. Clues and physical exploration both remain useful.
    return distance(this.g.player, t) < 15 ? t : t.near
  }
  private get targetTime() {
    return (this.archive.ghost?.splits ?? rallySplits)[4]
  }
  get pace() {
    const r = this.ride
    if (r?.id !== 'rally' || r.time > this.targetTime + 1.35) return null
    return paceAt(this.archive.ghost, r.time)
  }
  /** The current mission or event decides where the GPS points. */
  get routed() {
    const g = this.g
    return (
      !!g.night.active ||
      !!g.life.sunday.phase ||
      g.raceIndex >= 0 ||
      ['escape', 'evade', 'hold', 'gate', 'desk'].includes(g.state.stage) ||
      (g.driveMode === 'Pursuit' && !g.chaseResult)
    )
  }
  /** Nothing else can begin here. */
  get restricted() {
    return this.g.state.upstairs || this.routed
  }
  open(job?: Job) {
    this.quick = job
    this.failedUntil = 0
    if (job) this.track(job)
  }
  track(target: Tracking | null) {
    if (this.ride || this.g.raceIndex >= 0 || (target && this.routed)) return
    this.g.trackFile = false
    this.g.waypoint = null
    this.tracking = target
  }
  refresh() {
    const t = this.tracking
    if (t && typeof t !== 'string' && this.archive.done.has(t.id)) this.tracking = null
  }
  get nearby(): Tracking | null {
    const g = this.g
    if (g.state.upstairs || g.transfer || this.ride || g.raceIndex >= 0) return null
    const p = g.player
    if (!g.state.driving) {
      for (const tape of tapes) {
        if (!this.archive.done.has(tape.id) && distance(tape, p) < 2.35 && this.clear(tape)) return tape
      }
    }
    for (const id of jobs) {
      const o = offices[id]
      if (
        distance(p, o.goal) < (o.car ? 8.6 : g.state.driving ? 8 : 2.55) &&
        (o.car || g.state.driving || this.clear(o.goal))
      )
        return id
    }
    return null
  }
  private clear(at: Point) {
    return !this.g.space.trace({ ...this.g.player, y: 1.28 }, { ...at, y: 0.74 }, 0, (a) => a.person).actor
  }
  private blocked(id: Job) {
    const g = this.g,
      office = offices[id]
    if (this.restricted) return 'Finish the current chase or mission first'
    if (office.car && !g.state.driving) return 'Bring a car to the kerb'
    if (!office.car && g.state.driving) return 'Get out by the ' + office.label
    if (!office.car && g.state.stars) return 'Lose the Miliția first'
    if (office.car && g.car.speed > 1.8) return 'Stop to start ' + papers[id].name
    if (office.car && !g.car.hp) return 'Hold T to repair first'
    return ''
  }
  prompt() {
    const g = this.g,
      r = this.ride
    if (r) {
      if (r.id === 'taxi' && this.goal && distance(g.player, this.goal) <= bayRadius) {
        if (this.cab.busy) return '…|Passenger boarding'
        if (g.car.speed > boardingSpeed) return 'Space|Stop in the taxi bay'
        return 'H|' + (r.index === 3 ? 'Drop off the last passenger' : 'Call the next passenger')
      }
      return ''
    }
    if (this.cinema.prompt) return this.cinema.prompt
    const here = this.nearby
    if (!here) return ''
    if (typeof here !== 'string') return 'E|Play lost tape 0' + here.n
    const reason = this.blocked(here)
    if (reason) {
      if (offices[here].car && !g.state.driving && !g.availableCar)
        return 'E|' + papers[here].name + ' · Bring a car'
      if (offices[here].car && g.state.driving && g.car.speed > 1.8) return 'Space|Stop for ' + papers[here].name
      if (!offices[here].car && g.state.driving && g.car.speed < 1.8) return 'F|' + reason
      return ''
    }
    return 'E|' + (this.archive.done.has(here) ? 'Replay ' : '') + papers[here].name
  }
  interact() {
    const g = this.g
    if (this.ride || this.panel) return true
    if (this.cinema.interact()) return true
    const id = this.nearby
    if (!id) return false
    if (typeof id !== 'string') {
      this.lastTape = id
      this.archive.discover(id.id)
      this.sounds.push('tape')
      this.panel = { kind: 'cache', tape: id }
      if (this.tracking === id) this.tracking = null
      g.action.clear()
      return true
    }
    const reason = this.blocked(id)
    if (reason) {
      if (!g.state.driving && g.availableCar && offices[id].car) return false
      g.notice(reason)
      return true
    }
    this.track(null)
    this.result = undefined
    g.action.ground()
    g.toastEnd = g.lineEnd = 0
    g.cue('mission')
    if (id === 'press') this.panel = { kind: id, press: new Press() }
    else if (id === 'power') this.panel = { kind: id, board: new Switchboard(this.archive.done.has(id)) }
    else {
      if (id === 'taxi') this.cab.reset()
      this.ride = {
        id,
        index: 0,
        time: 0,
        started: false,
        penalty: 0,
        tape: 100,
        run: { style: g.state.style, samples: [], splits: [] },
      }
      g.line(
        id === 'video'
          ? 'Video Club|Să nu derulezi, Ilie. Pe primele minute sunt desene. După ele e lista de scutiri.'
          : id === 'taxi'
            ? 'Dispecerat|Prima clientă are o plasă de rafie. Claxonează când ai oprit, altfel urcă în tramvai.'
            : 'Automobil Club|Avem un timp oficial. A fost publicat ieri. Cursa începe azi.'
      )
    }
    return true
  }
  dismiss() {
    const p = this.panel
    this.panel = null
    if (p?.kind === 'cache') {
      this.g.notice(
        this.archive.radio
          ? 'Radio 89,9 unlocked  /  R in cars · U on foot'
          : this.archive.found + ' / 8 tapes  ·  M then V for clues',
        4
      )
    }
  }
  tickPanel(dt: number) {
    if (this.panel?.kind === 'press' && this.panel.press.tick(dt)) this.g.cue('fail')
  }
  rotate(index?: number) {
    if (this.panel?.kind !== 'power') return
    const b = this.panel.board
    const n = b.sockets.filter(Boolean).length
    if (b.rotate(index)) this.finish('power', b.moves)
    else this.g.cue(b.sockets.filter(Boolean).length > n ? 'ping' : 'tune')
  }
  key(code: string) {
    const p = this.panel
    if (!p) return
    if (code === 'Escape') {
      this.dismiss()
      return
    }
    if (p.kind === 'cache') {
      if (['KeyE', 'Enter', 'Space'].includes(code)) this.dismiss()
    } else if (p.kind === 'press') {
      const effect = p.press.type(code.startsWith('Key') ? code.slice(3) : '')
      if (effect === 'done') this.finish('press', p.press.elapsed + p.press.strikes * 0.65)
      else if (effect) this.g.cue(effect === 'line' ? 'newline' : effect === 'fail' ? 'fail' : 'key')
    } else {
      const b = p.board
      if (code === 'ArrowLeft' || code === 'KeyA') b.focus(-1, 0)
      if (code === 'ArrowRight' || code === 'KeyD') b.focus(1, 0)
      if (code === 'ArrowUp' || code === 'KeyW') b.focus(0, -1)
      if (code === 'ArrowDown' || code === 'KeyS') b.focus(0, 1)
      if (code === 'KeyE' || code === 'Space' || code === 'Enter') this.rotate()
    }
  }
  cancel(message = '') {
    this.reveal = undefined
    this.cinema.leave(true)
    const id = this.ride?.id
    if (id === 'taxi') this.cab.reset()
    this.ride = null
    this.panel = null
    if (id && message) {
      this.g.lineEnd = 0
      const again = this.g.testDrive && this.quick === id
      if (again) this.failedUntil = this.g.time + 8
      this.g.notice(message + (again ? '  /  Enter to try again' : '  /  M to reroute'), again ? 8 : 4)
      this.g.cue('fail')
    }
  }
  private finish(id: Job, n: number, run?: Run) {
    const g = this.g
    const reward = !this.archive.complete
    const reveal = id === 'power' && !this.archive.done.has('power')
    if (reveal) this.reveal = { start: g.time, yaw: g.viewYaw, pitch: g.pitch }
    // The desk jobs take seconds. Paying in full for every repeat would make
    // them the only work worth doing.
    const repeat = (id === 'press' || id === 'power') && this.archive.done.has(id)
    const best = this.archive.score(id, n, run)
    const fee = { press: 55, power: 80, video: 110, taxi: n, rally: 175 }[id]
    g.pocket.post(papers[id].name, repeat && !best ? repeatFee : fee)
    this.result = {
      id,
      best,
      score: stamp(id, n),
      until: g.time + (reveal ? 8 : 5),
      reward: reward && this.archive.complete,
    }
    this.ride = null
    this.panel = null
    this.sounds.push(id)
    g.line(papers[id].line)
    g.toastEnd = 0
  }
  horn() {
    const g = this.g,
      r = this.ride
    if (!g.state.driving || g.transfer) return
    if (r?.id === 'taxi' && this.goal && distance(g.car, this.goal) <= bayRadius) {
      if (g.car.speed > boardingSpeed) g.notice('Stop before you honk')
      else this.cab.horn()
      return
    }
    if (g.car.speed > 2) return
    this.horns = this.horns.filter((t) => g.time - t < 2.6)
    this.horns.push(g.time)
    if (this.horns.length === 3 && distance(g.car, windows[1]) < 27 && g.time - this.fruit > 14) {
      this.horns = []
      this.fruit = g.time
      this.fruitOrigin = { x: g.car.x, z: g.car.z, yaw: g.car.yaw }
      this.archive.discover('portocale')
      g.line('APROZAR|S-au băgat portocale! Vă rugăm să păstrați ordinea din 1986.')
      g.cue('win')
    }
    if (
      this.horns.length === 2 &&
      Math.abs(g.car.x) < 25 &&
      g.car.z < -382 &&
      [14, 19, ParadeVolga].includes(g.state.style) &&
      g.time - this.banners > 20
    ) {
      this.horns = []
      this.banners = g.time
      this.bannerOrigin = { x: g.car.x, z: g.car.z, yaw: g.car.yaw }
      this.archive.discover('protocol')
      g.line('Protocol|Să trăiți, domnule ministru! V-am adus covorul. Trotoarul e la licitație.')
      g.cue('stamp')
    }
  }
  damage(amount: number) {
    const r = this.ride
    if (!r || !r.started || amount <= 0) return
    if (r.id === 'video' && !finishLine(r)) {
      r.tape = Math.max(0, r.tape - amount * 1.14)
      if (amount > 3) this.videoHit = this.g.time
    } else if (r.id === 'taxi') r.penalty += amount * 1.28
  }
  update(keys: Set<string>, dt: number) {
    const g = this.g
    this.cinema.update(dt)
    this.cab.walkAway(dt)
    if (g.state.driving && !this.archive.done.has('viteza')) {
      this.gearTime = Math.abs(g.speed) * 3.6 >= 198.9 ? this.gearTime + dt : 0
      if (this.gearTime >= 0.25) {
        this.archive.discover('viteza')
        g.notice('198.9 km/h   /   Y to toggle VHS camera', 5)
        g.cue('ping')
      }
    }
    const r = this.ride
    if (!r) return
    if (!g.state.driving || this.restricted) {
      this.cancel('Run cancelled')
      return
    }
    if (!r.started) {
      if (!pressed(keys, 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS') && g.car.speed < 2) return
      r.started = true
      if (r.id === 'rally') sample(r.run.samples, g.car)
      if (r.id === 'video') g.heat(Math.max(3, g.state.stars))
    }
    r.time += dt
    if (finishLine(r)) {
      if (!g.state.stars) this.finish('video', r.time)
      return
    }
    if (r.time > limits[r.id] || r.tape <= 0) {
      this.cancel(!r.tape ? 'The tape snapped' : 'Out of time')
      return
    }
    if (r.id === 'rally' && r.time * 10 >= r.run.samples.length / 3) sample(r.run.samples, g.car)
    if (r.id === 'taxi') {
      if (!this.cab.update(r.index, dt)) return
      if (r.index === stops.length - 1) {
        this.finish('taxi', tips(r))
        return
      }
      g.line(stops[r.index].line)
    } else if (distance(g.car, this.goal!) > 12) return
    g.cue('ping')
    if (r.id === 'video') {
      g.heat(Math.max(g.state.stars, r.index < 2 ? 4 : 5))
      g.line(copyLines[r.index])
    } else if (r.id === 'rally') {
      const split = (this.archive.ghost?.splits ?? rallySplits)[r.index]
      const delta = r.time - split
      r.run.splits.push(Math.round(r.time * 100) / 100)
      g.notice(
        (delta > 0 ? '+' : '') +
          delta.toFixed(2) +
          ' s   /   ' +
          (this.archive.ghost ? 'Personal best' : 'State ghost'),
        1.8
      )
      if (r.index === routes.rally.length - 1) {
        this.finish('rally', r.time, r.run)
        return
      }
    }
    r.index++
  }
  get status() {
    const t = this.tracking,
      r = this.ride
    if (!r) {
      if (this.cinema.pinned)
        return {
          title: 'Cinema Popular',
          label: 'Programul II  /  Secret screening',
          hint: 'Cross to the projector on the pavement facing the Palace. Press E on foot.',
        }
      if (!t) return null
      if (typeof t === 'string')
        return {
          title: papers[t].name,
          label: 'Planul cincinal  /  0' + (jobs.indexOf(t) + 1),
          hint: papers[t].start,
        }
      return {
        title: 'Lost tape 0' + t.n,
        label: 'Casete  /  ' + this.archive.found + ' of 8',
        hint: distance(this.g.player, t) < 15 ? 'Signal locked. Walk up to the crate and press E.' : t.clue,
      }
    }
    const name = papers[r.id].name
    if (!r.started)
      return {
        title: name,
        label: 'Ready   /   ' + limits[r.id] + ' s',
        hint:
          'Accelerate to start. ' +
          (r.id === 'rally'
            ? this.archive.ghost
              ? 'Head east. Race your best time.'
              : 'Head east. The minister’s son gets a 12 m lead.'
            : r.id === 'taxi'
              ? 'Honk at a full stop in each bay.'
              : 'Drive north. Keep the tape intact.'),
      }
    if (finishLine(r))
      return {
        title: 'Lose the Miliția',
        label: name + '  /  3 copies safe',
        hint: 'Break contact. The clock keeps running for your record.',
      }
    const left = Math.max(0, limits[r.id] - r.time).toFixed(1) + ' s'
    if (r.id === 'taxi')
      return {
        title: tips(r) + ' lei  /  ' + left,
        label: name + '   ·   Stop ' + (r.index + 1) + ' of 4',
        hint: this.cab.busy
          ? 'Wait for the passenger door to close.'
          : 'Stop at the yellow bay and honk. Keep the right door clear.',
      }
    if (r.id === 'video')
      return {
        title: left + '   /   ' + Math.ceil(r.tape) + '% tape',
        label: name + '   ·   Copy ' + (r.index + 1) + ' of 3',
        hint: 'Drive through the cyan gate. Impacts damage the tape.',
      }
    const best = this.targetTime
    const turn = ['Left at the gate', 'Straight north', 'Left at the gate', 'Straight west', 'Finish ahead'][
      r.index
    ]
    return {
      title: r.time.toFixed(2) + ' s',
      label: name + '  /  ' + (r.index + 1) + ' of 5',
      hint: turn + '   ·   ' + (this.archive.ghost ? 'Best ' : 'State ghost ') + best.toFixed(2) + ' s',
    }
  }
}
