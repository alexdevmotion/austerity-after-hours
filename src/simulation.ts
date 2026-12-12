import {
  afi,
  angle,
  clamp,
  distance,
  forward,
  garage,
  kiosks,
  pos,
  race,
  sites,
  start,
  street,
  type Box,
  type Point,
  type Pose,
} from './world.ts'
import { beats, destination, next, reports, stages, type Stage } from './story.ts'
import type { Sound } from './audio.ts'
import { Physics, panels, type Actor, type Impact, type Damage } from './physics.ts'
import { Powertrain, Transfer, doorPoint, doorClear, pressed } from './motor.ts'
import { Action, type CueEvent, type CueKind } from './action.ts'
import { contacts, scatterCargo } from './obstacles.ts'
import { fleetCount, vehicleFor, type DriveMode } from './fleet.ts'
import { AirPatrol } from './aircraft.ts'
import { Traffic } from './streets/traffic.ts'
import { PoleField } from './poles.ts'
import { equipment, type Broken } from './scenery.ts'
import { perimeterLimit } from './fringe.ts'
import { waterDepth } from './water.ts'
import { knockOver } from './streets/fall.ts'
import { counters, queueLife } from './city/queue-life.ts'
import { atWindow, presentFile, windowPrompt, windows, type Progress, type Receipt } from './paperwork.ts'
import { Plan } from './plan/activity.ts'
import { Archive } from './plan/archive.ts'
import { rendezvous, type Job } from './plan/districts.ts'

export const barrier: Box = { ...afi(15.42, 26), w: 1.18, d: 4.12, kind: 'gate', height: 3.85 }
export const holdDuration = 25
const pose = (p: Point) => ({ x: p.x, z: p.z, yaw: 0 })
type Stowed = { pose: Pose; integrity: number; damage: Damage }
const validPose = (p: Pose) =>
  !!p && [p.x, p.z, p.yaw].every(Number.isFinite) && Math.max(Math.abs(p.x), Math.abs(p.z)) <= perimeterLimit
function readDamage(raw: Damage | undefined, hp: number) {
  const damage = panels()
  for (const zone of Object.keys(damage) as (keyof Damage)[]) {
    const value = raw?.[zone]
    damage[zone] = typeof value === 'number' && Number.isFinite(value) ? clamp(value, 0, 1) : (100 - hp) / 100
  }
  return damage
}
const fresh = () => ({
  hero: pose(start),
  car: pose(garage),
  style: 0,
  original: null as Stowed | null,
  stage: 'brief' as Stage,
  driving: false,
  upstairs: false,
  stars: 0,
  hacked: [] as number[],
  file: 0 as Progress,
  best: 0,
  health: 100,
  integrity: 100,
  signal: 0,
  damage: panels(),
})
type Save = ReturnType<typeof fresh>
type Input = Set<string>
type Cue = Parameters<Sound['cue']>[0]
const copyPose = (p: Pose, a: Actor) => {
  p.x = a.x
  p.z = a.z
  p.yaw = a.yaw
}
const noInput = new Set<string>()
const inOffice = (p: Point) => p.x > -283 && p.x < -267 && p.z > 215 && p.z < 239

export class Simulation {
  state = fresh()
  testDrive = false
  driveMode: DriveMode = 'Sunset'
  startStyle = 0
  private launchTime: number | null = null
  get onGrid() {
    return this.driveMode === 'Pursuit' && this.launchTime === null
  }
  get pursuitTime() {
    return this.launchTime === null ? 0 : this.time - this.launchTime
  }
  chaseResult: { escaped: boolean; seconds: number; record?: boolean } | null = null
  get canRetry() {
    return (
      this.testDrive &&
      this.driveMode === 'Pursuit' &&
      !!this.chaseResult &&
      this.pursuitTime - this.chaseResult.seconds < 12
    )
  }
  time = 0
  viewYaw = 0.135
  pitch = 0.1
  orbit = 0
  dragMode = false
  pressure = 0
  escape = 0
  shake = 0
  grace = 0
  pedestrianCooldown = 0
  toast = ''
  toastEnd = 0
  dialogue = ''
  lineEnd = 0
  raceIndex = -1
  raceStart = 0
  waypoint: Point | null = null
  readonly queues = counters.map(queueLife)
  readonly poles = new PoleField()
  get wading() {
    return this.state.driving ? this.car.immersion : this.hero.immersion
  }
  receipt?: { paper: Receipt; until: number }
  trackFile = false
  tuning = -1
  dial = 0
  frequency = [0.22, 0.72, 0.44]
  winEnd = 0
  repair = 0
  transfer: Transfer | null = null
  space: Physics
  hero: Actor
  car: Actor
  readonly dacia: Actor
  private preferCarUntil = 0
  gate: Actor
  server: Actor
  cast: Actor[]
  cargo: Actor[]
  traffic: Traffic | null
  motor = new Powertrain()
  air = new AirPatrol()
  action = new Action(this)
  readonly plan: Plan
  events: CueEvent[] = []
  constructor(
    readonly blocks: Box[],
    readonly cue: (c: Cue) => void,
    private readonly persist: (data: Save) => void,
    populate = true,
    archive = new Archive()
  ) {
    this.plan = new Plan(this, archive)
    this.space = new Physics(blocks)
    this.hero = this.space.actor('hero', this.state.hero)
    this.dacia = this.car = this.space.actor('dacia', this.state.car)
    this.state.damage = this.car.damage
    this.gate = this.space.wall(barrier)
    this.server = this.space.wall({
      ...afi(14.2, 17),
      w: 0.83,
      d: 1.34,
      height: 1.06,
      kind: 'metal',
      prop: { id: 'server', kind: 'cabinet' },
    })
    this.cast = contacts.map((p, i) => this.space.actor('friend', p, i < 3 ? 0 : 1))
    this.cargo = populate ? scatterCargo(this.space) : []
    this.traffic = populate ? new Traffic(this.space) : null
  }
  get speed() {
    return this.state.driving ? this.car.longitudinal : this.hero.active ? this.hero.speed : 0
  }
  get steer() {
    return this.motor.steer
  }
  get slip() {
    return this.motor.slip
  }
  get braking() {
    return this.motor.braking
  }
  get skid() {
    return this.motor.skid
  }
  get player() {
    return this.state.driving ? this.state.car : this.state.hero
  }
  get target() {
    if (this.testDrive) return null
    const s = this.state.stage
    if (s === 'brief') return this.cast[0]
    if (s === 'alex') return this.cast[1]
    if (s === 'nicu') return this.cast[2]
    return destination(s, this.state.car)
  }
  get goal() {
    if (this.plan.ride) return this.plan.goal
    return this.raceIndex >= 0 ? race[this.raceIndex] : (this.pin ?? this.target)
  }
  get pin() {
    if (this.plan.ride || this.plan.tracking) return this.plan.goal
    if (this.trackFile && this.state.file < 3) return windows[this.state.file === 1 ? 1 : 0]
    return this.waypoint
  }
  get window() {
    return this.state.driving || this.state.upstairs ? -1 : atWindow(this.player)
  }
  get distance() {
    return this.target ? distance(this.player, this.target) : Infinity
  }
  get onTask() {
    if (!this.target || this.distance >= (this.state.stage === 'gate' ? 3.8 : 3.05)) return false
    const hit = this.space.trace(
      { ...this.player, y: 1.25 },
      { ...this.target, y: 1.25 },
      this.hero.floor,
      (a) => a.person || a === this.server || a === this.gate || a === this.car || distance(a, this.target!) < 0.7
    )
    return !hit.actor
  }
  get kiosk() {
    return this.state.upstairs
      ? -1
      : kiosks.findIndex((k, i) => !this.state.hacked.includes(i) && distance(k, this.player) < 3.3)
  }
  get nearCar() {
    return !this.state.upstairs && distance(this.state.car, this.player) < 4.35
  }
  /** A cancelled approach must leave the player's saved car untouched. */
  get doorCar() {
    return this.transfer?.target ?? this.car
  }
  get carName() {
    return this.car === this.dacia ? 'Dacia' : vehicleFor(this.car).name
  }
  // Keep the story vehicle through the mission that depends on the Last Server.
  // After that a driver at a standstill can give up a different saloon.
  get availableCar() {
    if (this.state.upstairs || this.state.driving || this.transfer) return null
    let best: Actor | null = this.nearCar ? this.car : null
    if (!this.traffic || stages.indexOf(this.state.stage) < 4 || (best && this.preferCarUntil > this.time))
      return best
    let gap = best ? distance(this.hero, best) : 4.35
    const originalGap = distance(this.hero, this.dacia)
    if (this.car !== this.dacia && originalGap < gap) {
      best = this.dacia
      gap = originalGap
    }
    for (const c of this.traffic.cars) {
      const car = c.actor
      if (car === this.car || !car.active || car.speed > 1.8 || (!car.hp && !car.reserved)) continue
      const d = distance(car, this.hero)
      const reach = vehicleFor(car).heavy ? 4.33 : 3.86
      if (d < gap && d < reach) {
        best = car
        gap = d
      }
    }
    return best
  }
  get pursuers() {
    return this.traffic?.pursuers ?? []
  }
  get searching() {
    return this.state.stars > 0 && !!this.traffic?.dispatch.searching && !this.onGrid
  }
  get roadblock() {
    const b = this.traffic?.dispatch.intercept
    if (!b || !this.state.driving || this.state.stars < 3) return null
    const along = forward(b.yaw, 1),
      dx = b.x - this.car.x,
      dz = b.z - this.car.z
    return dx * along.x + dz * along.z >= 0 &&
      Math.abs(dx * along.z - dz * along.x) < 13 &&
      Math.abs(angle(this.car.yaw - b.yaw)) < 1.3
      ? b
      : null
  }
  get outpacing() {
    const dispatch = this.traffic?.dispatch
    return (
      this.state.driving &&
      !dispatch?.intercept &&
      Math.abs(this.speed) > 14 &&
      (dispatch?.closestMotor ?? Infinity) > (this.state.stars >= 4 ? 29 : 18)
    )
  }
  // Every save path, including pagehide, pause, recovery and circuit records,
  // goes through this guard. A garage session never becomes a story checkpoint.
  save(data: Save) {
    if (!this.testDrive) this.persist(data)
  }
  driveFromGarage(style: number, mode: DriveMode = 'Sunset', job?: Job) {
    if (!this.traffic || !Number.isInteger(style) || style < 0 || style > fleetCount)
      throw Error('Unknown vehicle')
    this.testDrive = true
    const at = job && mode !== 'Pursuit' ? rendezvous(job) : null
    this.startStyle = style
    this.driveMode = mode
    this.launchTime = null
    this.chaseResult = null
    this.load(
      JSON.stringify({
        ...fresh(),
        stage: 'alex',
        driving: at?.driving ?? true,
        hero: at?.hero ?? pose(start),
        style,
        stars: mode === 'Pursuit' ? 5 : 0,
        car: at?.car ?? { x: -298, z: 239, yaw: 0 },
        original: style ? { pose: pose(garage), integrity: 100, damage: panels() } : null,
      })
    )
    if (this.onGrid) this.traffic.lineup(this.car)
    if (at && job) this.plan.track(job)
    this.lineEnd = 0
    this.pitch = 0.16
    if (this.state.driving) this.cue('enter')
  }
  load(raw: string | null) {
    this.events.length = 0
    this.waypoint = null
    this.toastEnd = 0
    this.plan.cancel()
    this.plan.cab.reset()
    this.plan.tracking = null
    this.plan.result = undefined
    this.poles.reset()
    this.space.scenery.reset()
    this.space.water.reset()
    this.tuning = -1
    this.dial = 0
    let state = fresh()
    try {
      const s: Save = JSON.parse(raw || 'null')
      if (
        s &&
        stages.includes(s.stage) &&
        typeof s.driving === 'boolean' &&
        typeof s.upstairs === 'boolean' &&
        (!s.upstairs || (!s.driving && (s.stage === 'desk' || s.stage === 'free'))) &&
        (s.stage !== 'desk' || s.upstairs) &&
        Array.isArray(s.hacked) &&
        s.hacked.every((i) => Number.isInteger(i) && i >= 0 && i < kiosks.length) &&
        Number.isInteger(s.stars) &&
        s.stars >= 0 &&
        s.stars <= 5 &&
        Number.isFinite(s.best) &&
        Number.isFinite(s.signal) &&
        s.signal >= 0 &&
        s.signal <= holdDuration &&
        Number.isFinite(s.integrity) &&
        s.integrity >= 0 &&
        s.integrity <= 100 &&
        [s.hero, s.car].every(validPose)
      ) {
        state = s
        state.file = [1, 2, 3].includes(s.file) ? s.file : 0
        state.health = Number.isFinite(s.health) ? clamp(s.health, 0, 100) : 100
        if (state.upstairs && !inOffice(state.hero)) state.hero = { ...sites.down, yaw: -Math.PI / 2 }
        state.damage = readDamage(s.damage, s.integrity)
        const home = s.original
        if (
          this.traffic &&
          Number.isInteger(s.style) &&
          s.style > 0 &&
          s.style <= fleetCount &&
          stages.indexOf(s.stage) >= 4 &&
          home &&
          validPose(home.pose) &&
          Number.isFinite(home.integrity) &&
          home.integrity >= 0 &&
          home.integrity <= 100
        ) {
          state.original = {
            pose: home.pose,
            damage: readDamage(home.damage, home.integrity),
            integrity: home.integrity,
          }
        } else {
          state.style = 0
          state.original = null
        }
      }
    } catch {
      /* Corrupted saves fall back to the first playable street. */
    }
    this.state = state
    this.receipt = undefined
    this.trackFile = false
    this.traffic?.reset(true)
    this.preferCarUntil = 0
    this.syncStory()
    this.hero.reset(state.hero)
    this.hero.hp = state.health
    this.hero.floor = +state.upstairs
    this.hero.active = !state.driving
    this.car = state.style ? this.traffic!.cars[state.style - 1].actor : this.dacia
    if (state.original) {
      const original = state.original
      this.dacia.reset(original.pose)
      this.dacia.hp = original.integrity
      this.dacia.damage = original.damage
    }
    this.car.reset(state.car)
    this.car.reserved = !!state.style
    this.car.damage = state.damage
    this.car.hp = state.integrity
    this.transfer = null
    this.air = new AirPatrol()
    this.action = new Action(this)
    this.motor = new Powertrain()
    // Older save games can start inside a newly solid prop. Move just the
    // overlapping participant to the nearest vacant patch, preserving progress.
    if (this.space.water.resume(this.car, this.space)) {
      copyPose(state.car, this.car)
    } else if (
      !this.space.fits(this.car, this.car.w - 0.07, this.car.d - 0.07, this.car.yaw, false, 0, this.car, this.hero)
    )
      this.parkNearby(this.car)
    if (this.hero.active) {
      if (
        !this.space.water.resume(this.hero, this.space) &&
        !this.space.fitsPerson(this.hero, this.hero.floor, this.hero)
      ) {
        this.hero.place(this.safeFooting(this.hero))
      }
      copyPose(state.hero, this.hero)
      this.hero.lift = this.space.support(this.hero, Infinity, true)
    }
    this.viewYaw = state.driving ? state.car.yaw : state.hero.yaw + 0.09
    this.grace = 6
    if (!state.health) this.recover(true)
    else this.line(beats[state.stage].line)
    for (const queue of this.queues) queue.update(this)
    if (!this.testDrive) this.cue('start')
  }
  safeFooting(origin: Point) {
    for (let i = 0; i < 30; i++) {
      const n = 1 + i * 3
      for (let j = 0; j < n; j++) {
        const theta = (Math.PI * 2 * j) / n
        const p = pos(origin.x + Math.sin(theta) * i * 0.36, origin.z + Math.cos(theta) * i * 0.36)
        if ((!this.state.upstairs || inOffice(p)) && this.space.fitsPerson(p, this.hero.floor, this.hero)) return p
      }
    }
    return this.state.upstairs ? sites.down : start
  }
  syncStory() {
    const stage = this.state.stage
    this.gate.active = !['lift', 'desk', 'free'].includes(stage)
    this.cast[0].active = stage === 'brief' || stage === 'server'
    this.server.active = this.cast[0].active && !this.space.scenery.broken.has('server')
  }
  sound(kind: CueKind, at: Point = this.player) {
    this.events.push({ type: 'action', kind, at: pos(at.x, at.z) })
  }
  panic(at: Point, range: number) {
    for (const a of this.space.actors)
      if (a.kind === 'walker' && a.active && distance(at, a) < range) a.panic = 3.1
  }
  line(s: string) {
    this.dialogue = s
    this.lineEnd = this.time + 6.6
  }
  notice(s: string, duration = 2.7) {
    this.toast = s
    this.toastEnd = this.time + duration
  }
  heat(amount: number) {
    const count = clamp(amount, 0, 5)
    if (this.driveMode === 'Pursuit' && this.state.stars > 0 && !count && !this.chaseResult) {
      this.chaseResult = { escaped: true, seconds: this.pursuitTime }
      this.cue('win')
    }
    if (this.state.stars !== count && (this.time >= this.lineEnd || reports.includes(this.dialogue)))
      this.line(reports[count])
    this.state.stars = count
    this.escape = 0
  }
  lift(upstairs: boolean) {
    const s = this.state
    s.upstairs = upstairs
    this.viewYaw = upstairs ? -Math.PI / 2 : Math.PI / 2
    this.hero.floor = +upstairs
    this.action.ground()
    this.hero.place({ ...this.safeFooting(upstairs ? sites.down : sites.lift), yaw: this.viewYaw })
    copyPose(s.hero, this.hero)
    this.cue('door')
  }
  advance() {
    const s = this.state
    this.plan.tracking = null
    s.stage = next(s.stage)
    this.syncStory()
    const b = beats[s.stage]
    if (b.heat !== undefined) this.heat(b.heat)
    this.line(b.line)
    this.cue(s.stage === 'free' ? 'win' : 'mission')
    this.pressure = 0
    this.grace = 3.5
    this.waypoint = null
    this.trackFile = false
    if (s.stage === 'lift') {
      this.heat(0)
      this.traffic?.reset()
    }
    if (s.stage === 'desk') {
      this.lift(true)
      this.notice('01  /  Builders House')
    }
    if (s.stage === 'free') {
      this.winEnd = this.time + 5.2
      this.lineEnd = this.time + 10.2
    }
    if (s.stage === 'gate') this.notice('Evidence live  /  Signal hijacked')
    this.save(s)
  }
  get atLift() {
    return (
      this.state.stage === 'free' &&
      !this.state.driving &&
      distance(this.player, this.state.upstairs ? sites.down : sites.lift) < 2.7
    )
  }
  prompt(): string {
    const s = this.state
    if (this.plan.panel) return ''
    if (this.transfer?.approaching) return 'F|Cancel entry'
    if (this.tuning >= 0 || this.transfer || this.hero.down || this.hero.fall || this.action.airborne) return ''
    const available = this.availableCar
    if (!s.integrity && (s.driving || available === this.car)) return 'T|Hold to repair ' + this.carName
    if (this.atLift) return this.state.upstairs ? 'E|Lift to street' : 'E|Lift to Builders House'
    if (this.onTask && beats[s.stage].verb && !s.driving) return 'E|' + beats[s.stage].verb
    if (this.kiosk >= 0 && !s.driving) return 'E|Pirate state radio'
    if (this.window >= 0) return 'E|' + windowPrompt[this.window][s.file]
    const planPrompt = this.plan.prompt()
    if (planPrompt || this.plan.ride) return planPrompt
    if (s.driving && distance(this.player, race[0]) < 10 && this.raceIndex < 0)
      return 'E|Start the midnight circuit'
    if (s.driving && this.onTask && beats[s.stage].verb && Math.abs(this.speed) <= 1.8)
      return 'F|Leave the ' + this.carName
    if (available)
      return available === this.dacia
        ? 'F|Drive the Dacia'
        : (available.reserved ? 'F|Drive ' : 'F|Take ') + vehicleFor(available).name
    return ''
  }
  interact() {
    if (
      this.transfer ||
      this.hero.down ||
      this.hero.fall ||
      this.action.airborne ||
      this.plan.panel ||
      this.plan.ride
    )
      return
    const s = this.state
    this.restoreEquipment(true)
    if (this.tuning >= 0) {
      if (Math.abs(this.dial - this.frequency[this.tuning]) <= 0.085) {
        this.cue('ping')
        if (++this.tuning === 3) {
          this.tuning = -1
          this.advance()
        }
      } else {
        this.cue('fail')
        this.notice('Off frequency', 0.7)
      }
      return
    }
    if (this.atLift) {
      this.winEnd = 0
      this.lift(!s.upstairs)
      this.save(s)
      return
    }
    if (this.onTask && !s.driving && beats[s.stage].verb) {
      if (s.stage === 'tower') {
        this.action.clear()
        this.tuning = 0
        this.dial = 0
        this.cue('tune')
        return
      }
      if (s.stage === 'load') {
        this.vehicle()
        return
      }
      if (s.stage === 'desk' && !s.upstairs) return
      this.advance()
    } else if (!s.driving && this.kiosk >= 0) {
      s.hacked.push(this.kiosk)
      this.heat(Math.max(s.stage === 'gate' ? 5 : s.stage === 'hold' ? 4 : 0, s.stars - 2))
      this.notice(
        s.hacked.length === 6 ? 'Airwaves liberated  /  6 of 6' : 'Radio pirated  /  ' + s.hacked.length + ' of 6'
      )
      this.cue('ping')
      this.save(s)
    } else if (this.window >= 0) {
      if (this.receipt && this.time + 5.2 < this.receipt.until) return
      const index = this.window
      const { paper, next } = presentFile(index, s.file)
      this.queues[index].trigger(this)
      this.cue('stamp')
      this.receipt = { paper, until: this.time + 6.1 }
      if (s.file !== next) {
        s.file = next
        if (next === 3) this.trackFile = false
        this.save(s)
      }
    } else if (this.plan.interact()) return
    else if (s.driving && this.raceIndex < 0 && distance(this.player, race[0]) < 10) {
      this.plan.tracking = null
      this.raceIndex = 1
      this.raceStart = this.time
      this.trackFile = false
      this.cue('start')
      this.waypoint = null
    } else if (!s.driving && this.availableCar) this.vehicle()
    else if (s.driving && this.onTask) this.notice('Stop and press F to get out')
  }
  private selectCar(car: Actor) {
    if (car === this.car) return
    const s = this.state
    const d = this.dacia
    this.car = car
    this.motor = new Powertrain()
    this.repair = 0
    s.style = car.style
    s.original = car === d ? null : { pose: pose(d), integrity: d.hp, damage: d.damage }
    if (s.original) copyPose(s.original.pose, d)
    copyPose(s.car, car)
    s.damage = car.damage
    s.integrity = car.hp
  }
  vehicle(keys = noInput) {
    const s = this.state
    if (this.plan.panel || this.plan.cab.busy) return
    if (this.transfer?.approaching) {
      this.cancelApproach()
      return
    }
    if (
      this.transfer ||
      this.tuning >= 0 ||
      this.action.airborne ||
      this.hero.down ||
      this.hero.fall ||
      s.upstairs
    )
      return
    const car = s.driving ? this.car : this.availableCar
    if (!car) {
      this.notice('T  /  Call the ' + (this.testDrive ? this.carName : 'Dacia'))
      return
    }
    if (car.speed > 1.8) {
      this.notice('Slow down to use the door')
      return
    }
    const occupied = car !== this.dacia && !car.reserved
    const right = s.driving && pressed(keys, 'KeyD', 'ArrowRight') && !pressed(keys, 'KeyA', 'ArrowLeft')
    const policy = occupied ? 'takeover' : this.plan.cab.seated >= 0 ? 'driver' : right ? 'rightFirst' : 'nearest'
    const transfer = Transfer.plan(this.space, this.hero, car, !s.driving, policy)
    if (!transfer) {
      this.notice(
        occupied || policy === 'driver'
          ? 'Driver’s side blocked'
          : 'Doors obstructed  /  T to recover your vehicle'
      )
      return
    }
    if (occupied) this.traffic!.reserveDriver(car)
    this.transfer = transfer
    this.orbit = 0
    this.action.ground()
    if (s.driving) {
      this.car.protectDoor(transfer.side)
      this.sound('doorOpen')
    }
  }
  private cancelApproach() {
    this.traffic?.cancelTakeover()
    this.transfer = null
  }
  // Check again after each solver step. A moving car or someone arriving
  // halfway through the door motion must never eject a driver into traffic.
  checkDoor() {
    const t = this.transfer
    if (!t) return
    const car = this.doorCar
    const pull = this.traffic?.takeover
    const stopped = car.speed <= 1.8 && !this.hero.down && !this.hero.stunned && !this.hero.fall
    if (t.approaching) {
      if (!stopped || t.stalled) {
        this.cancelApproach()
        this.notice('Approach the door again')
      }
      return
    }
    if (stopped && doorClear(this.space, this.hero, car, t.side, { occupied: true, pair: !!pull })) return
    // A late impact can close the door after the driver has both feet on
    // the pavement. Don't put them back at the wheel on that last step.
    if (pull?.grounded && this.space.fitsPerson(pull.driver(), 0, car)) {
      this.traffic!.releaseDriver()
      this.selectCar(car)
    } else if (pull) this.traffic!.cancelTakeover()
    car.protectDoor(0)
    this.transfer = null
    if (t.entering) {
      const standing = this.safeFooting(doorPoint(car, t.side))
      this.hero.place({ ...standing, yaw: car.yaw })
      this.hero.active = true
      copyPose(this.state.hero, this.hero)
    }
    this.notice(t.entering ? 'Door blocked' : 'Exit blocked')
    this.sound('doorShut', car)
  }
  crossing(dt: number) {
    this.checkDoor()
    if (!this.transfer) return
    const t = this.transfer,
      s = this.state,
      car = this.doorCar,
      pull = this.traffic?.takeover
    if (t.approaching) {
      if (t.detour && this.orbit <= 0) {
        const ease = 1 - Math.exp(-dt * 6)
        const pan = angle(t.approachYaw(this.hero, car) - this.viewYaw) * ease
        this.viewYaw += clamp(pan, -4.8 * dt, 4.8 * dt)
        const tilt = (t.approachPitch(this.space, car) - this.pitch) * ease
        this.pitch += clamp(tilt, -1.85 * dt, 2.65 * dt)
      }
      t.approach(this.hero, dt)
      if (!t.approaching) {
        if (
          !doorClear(this.space, this.hero, car, t.side, { pair: !!pull }) ||
          distance(this.hero, doorPoint(car, t.side)) > 0.38
        ) {
          this.cancelApproach()
          this.notice('Door blocked')
          return
        }
        this.sound('doorOpen', car)
        this.hero.active = false
        car.protectDoor(t.side, !!pull)
        if (pull) {
          this.heat(Math.max(2, s.stars))
          this.panic(car, 8)
        }
      }
      return
    }
    const heavy = vehicleFor(car).heavy
    t.elapsed += dt / (heavy ? 1.64 : 1.16)
    if (pull && t.elapsed >= 0.31) {
      t.elapsed = 0.31
      const before = pull.phase
      pull.phase = Math.min(1, before + dt / (heavy ? 1.58 : 1.23))
      if (before < 0.18 && pull.phase >= 0.18) this.sound('scuffle', car)
      if (before < 0.71 && pull.phase >= 0.71) this.sound('land', pull.driver())
      if (pull.phase === 1) {
        this.traffic!.releaseDriver()
        this.selectCar(car)
      }
    }
    if (this.orbit <= 0) {
      // Frame both faces in profile as the driver clears the door.
      const pivot = pull ? 0.59 + 0.39 * clamp((pull.phase - 0.48) / 0.38, 0, 1) : 0.98
      const look = car.yaw + t.side * (t.entering ? 1 - t.seat : Math.sin(Math.PI * t.t)) * pivot
      this.viewYaw += angle(look - this.viewYaw) * (1 - Math.exp(-dt * 8))
      this.pitch += (0.16 - this.pitch) * dt * 6
    }
    if (t.elapsed < 1) return
    car.protectDoor(0)
    this.transfer = null
    this.sound('doorShut')
    if (t.entering) {
      this.selectCar(car)
      s.driving = true
      this.hero.active = false
      if (this.orbit <= 0) this.pitch = 0.15
      this.cue('enter')
      if (s.stage === 'load') this.advance()
      else this.notice(vehicleFor(this.car).name + '   /   Arrows to drive   /   Space to brake')
    } else {
      const p = doorPoint(this.car, t.side)
      if (!this.space.fitsPerson(p, 0, this.hero)) {
        this.notice('Exit blocked')
        return
      }
      this.hero.place({ ...p, yaw: this.car.yaw + t.side * 1.35 }, 0)
      this.hero.active = true
      copyPose(s.hero, this.hero)
      s.driving = false
      this.plan.cancel('Left the vehicle')
      this.cancelRace()
      this.cue('exit')
    }
  }
  cancelRace() {
    if (this.raceIndex >= 0) {
      this.raceIndex = -1
      this.notice('Circuit abandoned')
    }
  }
  private parkingSpot(origin: Point, car: Actor) {
    const a = street(origin)
    const vertical = a.x % 100 === 0
    const side = (vertical ? origin.x - a.x : origin.z - a.z) < 0 ? -1 : 1
    const choices: Pose[] = []
    for (const shift of [0, 3, -3, 6, -6, 9, -9, 12, -12, 16, -16, 20, -20, 26, -26]) {
      for (const lane of [side * 5.7, side * 2.35, -side * 5.7, -side * 2.35]) {
        const p = {
          x: a.x + (vertical ? lane : shift),
          z: a.z + (vertical ? shift : lane),
          yaw: (vertical ? 0 : -Math.PI / 2) + (lane < 0 ? Math.PI : 0),
        }
        if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 408) continue
        if (this.hero.active && distance(p, this.hero) < 2.65) continue
        choices.push(p)
      }
    }
    choices.sort((a, b) => distance(a, origin) - distance(b, origin))
    for (const p of choices) {
      if (!this.space.canSpawn(car, p)) continue
      if (![-1, 1].some((sign) => doorClear(this.space, this.hero, car, sign, { pose: p }))) continue
      return p
    }
    return null
  }
  parkNearby(origin: Point) {
    const p = this.parkingSpot(origin, this.car)
    if (!p) return false
    this.car.place(p)
    copyPose(this.state.car, this.car)
    return true
  }
  get canOrder() {
    return (
      this.plan.archive.complete &&
      !this.plan.cinema.watching &&
      !!this.traffic &&
      !this.plan.restricted &&
      !this.plan.ride &&
      !this.state.stars &&
      !this.transfer &&
      !this.state.driving &&
      !this.hero.fall &&
      !this.action.airborne &&
      stages.indexOf(this.state.stage) >= 4
    )
  }
  // The protocol registry lends out the actual fleet slot. Keep the current
  // vehicle parked and only release a slot after a legal space has been found.
  order(style: number) {
    if (!this.canOrder || !Number.isInteger(style) || style < 0 || style > fleetCount) return false
    const car = style ? this.traffic!.cars[style - 1].actor : this.dacia
    const spot = this.parkingSpot(this.player, car)
    if (!spot) return false
    if (car === this.dacia || car.reserved) car.place(spot)
    else {
      car.reset(spot)
      car.reserved = true
    }
    this.selectCar(car)
    copyPose(this.state.car, car)
    this.preferCarUntil = this.time + 6
    this.cue('horn')
    this.notice(vehicleFor(car).name + '   /   Protocol car delivered')
    this.save(this.state)
    return true
  }
  callCar() {
    if (
      this.state.upstairs ||
      this.transfer ||
      this.hero.down ||
      this.hero.fall ||
      this.plan.panel ||
      this.plan.cab.busy
    )
      return
    if (this.state.driving && this.car.speed > 1.25) {
      this.notice('Stop first to recover the car')
      return
    }
    if (!this.testDrive && !this.state.driving && !this.nearCar) this.selectCar(this.dacia)
    const blocked = ![-1, 1].some((side) => doorClear(this.space, this.hero, this.car, side))
    if (!this.nearCar || blocked || this.state.integrity === 100) this.recover()
    else this.notice('Hold T to repair', 1.8)
  }
  repairCar() {
    this.car.damage = this.state.damage = panels()
    this.car.hp = this.state.integrity = 100
    this.repair = 0
    this.sound('repair')
    this.notice(this.car === this.dacia ? 'Dacia repaired' : 'Car repaired')
    this.save(this.state)
  }
  recover(busted = false) {
    const s = this.state
    if (this.transfer || s.upstairs) return
    if (busted) this.plan.cancel()
    if (busted && this.traffic) {
      this.traffic.reset()
      this.traffic.regroup = this.time + 5
    }
    if (!this.parkNearby(this.player) && !busted) {
      this.notice('No room here  /  Move to a clear street')
      return
    }
    this.preferCarUntil = this.time + 3
    if (s.driving) this.viewYaw = s.car.yaw
    this.cancelRace()
    this.plan.cancel('Vehicle recovered')
    if (busted) {
      if (this.driveMode === 'Pursuit' && !this.chaseResult)
        this.chaseResult = { escaped: false, seconds: this.pursuitTime }
      this.action.ground()
      if (s.stage === 'hold') s.signal = Math.max(0, s.signal - 10)
      this.heat(s.stage === 'gate' ? 5 : s.stage === 'hold' ? 4 : s.stage === 'evade' ? 3 : 0)
      this.grace = 9
      this.pressure = 0
      this.state.health = this.hero.hp = 100
      this.hero.fallen = this.hero.down = this.hero.stunned = 0
      this.hero.fall = undefined
      this.cue('fail')
      if (!this.canRetry) this.notice('Detained   /   Crew paid your fine', 4)
      this.line('Mara|Am strâns bani de amendă. Hai, Ilie, încă o dată!')
    } else {
      this.cue('horn')
      this.notice(
        (this.car === this.dacia ? 'Dacia' : 'Car') +
          ' recovered' +
          (s.integrity < 100 ? '  /  Hold T nearby to repair' : '')
      )
    }
  }
  damageVehicle(vehicle: Actor, at: Point, severity: number) {
    const before = vehicle.hp
    const panel = vehicle.dent(at, severity)
    if (vehicle === this.car) {
      this.plan.damage(before - vehicle.hp)
      this.state.integrity = vehicle.hp
      if (!vehicle.hp) this.notice('Engine stalled  /  Hold T to repair', 4.5)
      else if (severity > 0.15)
        this.notice(panel + ' panel hit   /   ' + Math.ceil(vehicle.hp) + '% integrity', 1.8)
    }
    return panel
  }
  damageProp(a: Actor, speed: number) {
    if (!a.active) return
    if (a.kind === 'drum' || a.kind === 'cone') a.topple(speed)
    if (a.kind !== 'crate' && a.kind !== 'fence') return
    a.hp = Math.max(0, a.hp - Math.max(0, speed - 2.6) ** 1.5 * (a.kind === 'crate' ? 4.3 : 3.2))
    if (!a.hp) {
      this.events.push({
        type: 'debris',
        kind: a.kind,
        at: pos(a.x, a.z),
        yaw: a.yaw,
        vx: a.velocity.x,
        vz: a.velocity.y,
      })
      a.active = false
    }
  }
  // A mission never depends on a kiosk staying upright. Reset its hardware
  // on use or after leaving the block, only if the original footprint is free.
  private restoreEquipment(using: boolean) {
    const scenery = this.space.scenery
    for (const [id, f] of scenery.broken) {
      if (!equipment(id)) continue
      if (using ? distance(f, this.player) > 9 : distance(f, this.player) < 75) continue
      const joints = scenery.joints.get(id)!.bases
      if (joints.some((a) => this.space.occupied(a))) continue
      scenery.restore(id)
      if (id === 'server') this.syncStory()
    }
  }
  private snapped(base: Actor, part: Broken, at: Point) {
    const lamp = base.lamp !== undefined
    this.events.push({
      type: 'impact',
      kind: base.material,
      at: { x: at.x, z: at.z },
      speed: Math.max(4, part.speed),
      broken: lamp ? undefined : part.kind,
      dx: part.dx,
      dz: part.dz,
      part,
    })
  }
  strikeProp(base: Actor, at: Point, dx: number, dz: number, power: number) {
    const part = this.space.scenery.strike(base, this.time, dx, dz, power)
    if (!part) return
    this.poles.snap(base, part, this.time)
    this.snapped(base, part, at)
    if (!this.state.upstairs && !this.state.stars && (part.kind === 'signal' || part.kind === 'pole')) this.heat(1)
  }
  impact({ a, b, speed, at, broken }: Impact) {
    if (this.hero.floor || distance(at, this.player) > 62) return
    const involved = a === this.car || b === this.car
    const first = a.motor ? a : b,
      other = a.motor ? b : a
    if (first.motor && other.person && speed >= 3.3 && first.speed > 2.25 && !other.fall) {
      if (other === this.hero) {
        if (speed >= 5.4) {
          const height = this.hero.lift
          this.action.ground()
          this.hero.lift = height
        }
        this.action.hurt(Math.min(86, 5 + speed * 3.05), first)
      } else {
        other.stunned = 0.47
        other.panic = 4.3
        if (involved && this.state.driving && this.pedestrianCooldown <= 0) {
          this.heat(Math.max(other.kind === 'inspector' ? 3 : 2, this.state.stars + 1))
          this.pedestrianCooldown = 0.75
        }
      }
      knockOver(other, first, at, speed)
      this.panic(at, 12)
    }
    for (const [self, hit] of [
      [a, b],
      [b, a],
    ]) {
      if (self.kind === 'wall') continue
      if (self.person || self.prop) self.reaction = Math.min(1, speed * 0.14)
      if (self.prop) this.damageProp(self, speed)
      if (!self.motor || speed < 2.8 || (hit.person && self.speed <= 2.25)) continue
      const scale = broken
        ? broken.resistance
        : hit.prop
          ? 0.065
          : hit.person
            ? 0.095
            : hit.motor
              ? clamp((hit.body.getMass() / (self.body.getMass() + hit.body.getMass())) * 1.37, 0.12, 1)
              : hit.lamp !== undefined && !hit.active
                ? 0.56
                : 1
      const severity = clamp(((speed - 2.7) / 29) ** 1.37 * scale * (vehicleFor(self).heavy ? 0.72 : 1), 0, 1.14)
      if (self !== this.car && severity > 0.16) self.stunned = clamp(severity * 2, 0.35, 2.1)
      if (self === this.car && this.state.upstairs) continue
      this.damageVehicle(self, at, severity)
      if (self === this.car) {
        this.shake = Math.max(this.shake, Math.min(0.23, speed * 0.009))
        if (
          severity > 0.46 &&
          this.state.driving &&
          this.state.stage !== 'evade' &&
          this.state.stage !== 'lift' &&
          other !== this.gate
        )
          this.heat(this.state.stars + 1)
      }
    }
    if (involved && other === this.gate && this.state.stage === 'gate' && this.state.driving && speed >= 6.94) {
      this.advance()
      this.shake = 0.18
    }
    if (a.person && b.person && speed > 3.9) {
      if (a.kind === 'walker') a.panic = 1.6
      if (b.kind === 'walker') b.panic = 1.6
    }
    if ((a.person || b.person) && !a.motor && !b.motor && !(a.prop || b.prop || (a.person && b.person))) return
    if (broken) this.snapped(other, broken, at)
    else this.events.push({ type: 'impact', kind: other.material, at, speed })
  }
  walk(keys: Input, dt: number) {
    const a = this.action,
      h = this.hero
    const x = +keys.has('KeyD') - +keys.has('KeyA'),
      z = +keys.has('KeyW') - +keys.has('KeyS')
    const yaw = this.viewYaw - Math.atan2(x, z)
    const face = a.aiming || a.punch ? this.viewYaw : x || z ? yaw : h.yaw
    const pace =
      a.aiming || a.punch
        ? 2.36
        : this.state.stage === 'load'
          ? 3.3
          : keys.has('ShiftLeft') || keys.has('ShiftRight')
            ? 7.4
            : 4.1
    h.walk(yaw, x || z ? pace * (1 - h.immersion * 0.48) : 0, dt, face, !a.airborne)
  }
  step(keys: Input, dt: number) {
    if (this.plan.panel) {
      this.plan.tickPanel(dt)
      return
    }
    this.time += dt
    const s = this.state
    if (this.onGrid && (this.transfer || !s.driving || pressed(keys, 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'))) {
      this.launchTime = this.time
      this.grace = 3
    }
    if (this.tuning >= 0) {
      this.dial = 0.5 - 0.5 * Math.cos(this.time * (1.85 + 0.22 * this.tuning))
      return
    }
    this.shake = Math.max(0, this.shake - dt * 0.65)
    this.pedestrianCooldown -= dt
    this.orbit -= dt
    this.grace -= dt
    if (!s.driving) {
      const look = +keys.has('ArrowLeft') - +keys.has('ArrowRight')
      if (look) this.viewYaw += look * dt * 2.35
      const tilt = +keys.has('ArrowDown') - +keys.has('ArrowUp')
      if (tilt || !this.transfer?.detour) this.pitch = clamp(this.pitch + tilt * dt * 1.5, -0.89, 0.94)
    }
    if (
      keys.has('KeyT') &&
      !this.hero.down &&
      !this.hero.fall &&
      (s.driving || this.nearCar) &&
      !this.transfer &&
      this.car.speed < 1.25 &&
      s.integrity < 100
    ) {
      this.repair += dt / (s.file === 3 ? 1.25 : 2.5)
      if (this.repair >= 1) this.repairCar()
    } else this.repair = 0
    this.action.update(dt)
    if (this.transfer) this.crossing(dt)
    else if (!s.driving) this.walk(keys, dt)
    if (this.dacia !== this.car) this.dacia.seek(0, 0, 16, dt)
    this.motor.step(
      this.car,
      this.transfer ? noInput : keys,
      dt,
      !s.driving || !!this.transfer || !!this.repair || this.plan.cab.busy
    )
    if (s.driving && !this.transfer && this.orbit <= 0 && this.car.speed > 0.85) {
      this.viewYaw += angle(this.car.yaw + this.slip * 0.42 - this.viewYaw) * (1 - Math.exp(-dt * 5.3))
      this.pitch += (0.155 - this.pitch) * dt * 3
    }
    for (const [i, a] of this.cast.entries()) {
      if (!a.active) continue
      const p = contacts[i],
        d = distance(a, p)
      const facing =
        this.hero.active && a.floor === this.hero.floor && distance(a, this.hero) < 4
          ? Math.atan2(a.x - this.hero.x, a.z - this.hero.z)
          : p.yaw
      a.walk(Math.atan2(a.x - p.x, a.z - p.z), d < 0.04 ? 0 : Math.min(2.1, d * 3.6), dt, facing)
    }
    for (const queue of this.queues) queue.update(this)
    const pressure =
      this.traffic?.update(
        dt,
        this.time,
        s.driving ? this.car : this.hero,
        s.stars,
        s.stage === 'free',
        (a) => {
          if (this.grace <= 0 && !this.transfer) this.action.hurt(16, a)
        },
        this.car,
        this.onGrid
      ) ?? 0
    if (this.traffic?.dispatch.reacquired && !this.onGrid) this.cue('spotted')
    if (this.traffic?.dispatch.slipped && s.driving && s.stars >= 3 && s.stage !== 'hold' && s.stage !== 'gate') {
      this.heat(s.stars - 1)
      this.notice('Roadblock cleared   /   −1 star', 2.4)
      this.cue('ping')
    }
    const collisions = this.space.step(dt, this.time)
    for (const ev of this.space.water.events) {
      const { actor: a, at, speed } = ev
      const driver = s.driving && this.car === a
      if (ev.type === 'enter') {
        if (!s.upstairs && distance(this.player, at) < 49)
          this.events.push({
            type: 'impact',
            kind: 'water',
            at,
            speed,
            dx: a.velocity.x / Math.max(0.001, a.speed),
            dz: a.velocity.y / Math.max(0.001, a.speed),
          })
        if (driver) {
          this.shake = Math.max(this.shake, Math.min(0.2, speed * 0.005))
          // A car can back in or slide sideways. Sample the bank along its axis.
          const nose = forward(a.yaw, 1)
          const slope = waterDepth(a.x + nose.x, a.z + nose.z) - waterDepth(a.x - nose.x, a.z - nose.z)
          const escape =
            slope > 0.6 ? 'Reverse to shore' : slope < -0.6 ? 'Drive forward to shore' : 'Turn toward shore'
          this.notice('Deep water   /   ' + escape, 2.4)
        } else if (a === this.hero && waterDepth(at.x, at.z) > 0 && Math.max(Math.abs(at.x), Math.abs(at.z)) > 411)
          this.notice('Floodplain   /   Turn inland', 2.6)
      } else if (driver || a === this.hero) {
        if (driver) {
          this.cancelRace()
          this.plan.cancel('Vehicle recovered')
          this.viewYaw = a.yaw
          this.orbit = 0
          this.notice('Towed to dry ground   /   Tractări de stat', 3)
        } else {
          this.action.ground()
          this.viewYaw = a.yaw
          this.notice('Back on the bank   /   Apă adâncă', 3)
        }
      }
    }
    if (this.space.scenery.broken.size && this.time % 1 < dt) this.restoreEquipment(false)
    this.checkDoor()
    if (this.hero.active) copyPose(s.hero, this.hero)
    copyPose(s.car, this.car)
    for (const hit of collisions) {
      if (
        (this.poles.hit(hit, this.time) || hit.broken?.kind === 'signal' || hit.broken?.kind === 'pole') &&
        s.driving &&
        (hit.a === this.car || hit.b === this.car) &&
        !s.stars
      )
        this.heat(1)
      this.impact(hit)
    }
    if (s.original) {
      copyPose(s.original.pose, this.dacia)
      s.original.integrity = this.dacia.hp
    }
    this.respond(dt, pressure, this.pursuers)
    this.plan.update(keys, dt)
    this.air.update(this, dt)
    if (this.waypoint && !this.plan.cinema.pinned && distance(this.player, this.waypoint) < 12) {
      this.waypoint = null
      this.notice('Waypoint reached')
    }
    if (this.raceIndex >= 0 && distance(this.player, race[this.raceIndex]) < 12) {
      this.cue('ping')
      if (++this.raceIndex === race.length) {
        const seconds = this.time - this.raceStart
        const pb = !s.best || seconds < s.best
        if (pb) s.best = seconds
        this.raceIndex = -1
        this.notice((pb ? 'Personal best  /  ' : 'Finish  /  ') + seconds.toFixed(2) + ' s', 5)
        this.save(s)
      }
    }
    if (s.stage === 'escape' && s.driving && distance(this.player, sites.brief) >= 180) this.advance()
    else if (s.stage === 'hold' && this.hero.hp > 0) {
      s.signal = clamp(s.signal + (this.distance <= 55 ? dt : -dt * 0.7), 0, holdDuration)
      if (s.signal >= holdDuration) this.advance()
    }
  }
  respond(dt: number, pressure: number, pursuers: Point[]) {
    const s = this.state
    if (this.transfer || this.tuning >= 0) return
    if (this.grace > 0 || s.upstairs || this.onGrid) return
    this.pressure = clamp(this.pressure + dt * (pressure > 0.01 ? pressure / 7 : -0.27), 0, 1)
    if (this.pressure >= 1) {
      this.recover(true)
      return
    }
    if (s.stage === 'gate' || s.stage === 'hold') return
    if (s.stars > 0) {
      const clear = this.searching || this.outpacing || !pursuers.length
      this.escape = clamp(this.escape + dt * (clear ? (this.searching ? 1.72 : 1.25) : -0.68), 0, 5)
      if (this.escape >= 5) {
        this.heat(s.stars - 1)
        if (!s.stars) {
          this.cue('escaped')
          if (!this.canRetry) this.notice('Escaped  /  The patrol lost you', 3)
        }
      }
    }
    if (!s.stars && s.stage === 'evade') this.advance()
  }
}
