import { Bears } from './carpati/bears.ts'
import { viewpoint } from './photo/viewpoints.ts'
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
import { fountainStops } from './city/riverPath.ts'
import {
  beats,
  destination,
  next,
  onAir,
  readStory,
  reports,
  stages,
  storyBeat,
  storyPay,
  type Stage,
  type WaterSupply,
} from './story.ts'
import { roadVersion } from './storage.ts'
import type { Sound } from './audio.ts'
import { Physics, panels, type Actor, type Impact, type Damage } from './physics.ts'
import type { Blow, Wound } from './collisions.ts'
import type { Hit } from './dynamics/contract.ts'
import { remember, share, unpackHits } from './dynamics/crash.ts'
import { Powertrain, Transfer, doorPoint, doorClear, hailSpeed, pressed } from './motor.ts'
import { moveOnFoot } from './locomotion.ts'
import { Action, type CueEvent, type CueKind } from './action.ts'
import { contacts, scatterCargo } from './obstacles.ts'
import { Dacia1310, DaciaRally, isCivilian, vanStyle, vehicleFor, type DriveMode } from './fleet.ts'
import { AirPatrol } from './aircraft.ts'
import { Traffic, type PatrolType } from './streets/traffic.ts'
import { outerParking } from './outer.ts'
import { PoleField } from './poles.ts'
import { equipment, type Broken } from './scenery.ts'
import { holdDuration, validCheckpoint, validPose } from './checkpoint.ts'
import { waterDepth } from './water.ts'
import { swimmerAt } from './litoral/waters.ts'
import { knockOver } from './streets/fall.ts'
import { counters, queueLife } from './city/queue-life.ts'
import {
  atWindow,
  fineSlip,
  presentFile,
  windowPrompt,
  windows,
  type Progress,
  type Receipt,
} from './paperwork.ts'
import { Plan } from './plan/activity.ts'
import { Pocket } from './life/pocket.ts'
import { peco, pecoLane } from './peco-site.ts'
import { Life } from './life/life.ts'
import type { SundayCheckpoint } from './life/sunday.ts'
import { rentalFee } from './life/hire.ts'
import { isOuting, lifeStart, stations, type Outing } from './life/places.ts'
import { Nightlife } from './night/club.ts'
import { isChallenge, nightStart, type Challenge } from './night/venues.ts'
import { Archive } from './plan/archive.ts'
import { rendezvous, type Job } from './plan/districts.ts'
import type { Feat } from './achievements/profile.ts'

export const barrier: Box = { ...afi(15.42, 26), w: 1.18, d: 4.12, kind: 'gate', height: 3.85 }
export { holdDuration }
const pose = (p: Point) => ({ x: p.x, z: p.z, yaw: 0 })
/** A paw, a bullet or a crate marks one spot. It never folds a whole side. */
function dimple(car: Actor, at: Point, panel: string, severity: number): Hit {
  const c = Math.cos(car.yaw),
    s = Math.sin(car.yaw)
  const x = (at.x - car.x) * c - (at.z - car.z) * s,
    z = (at.x - car.x) * s + (at.z - car.z) * c
  const end = panel === 'front' ? -1 : panel === 'rear' ? 1 : 0,
    flank = panel === 'left' ? -1 : panel === 'right' ? 1 : 0
  return {
    x: flank ? (flank * car.w) / 2 : clamp(x, -car.w / 2, car.w / 2),
    y: 0.62,
    z: end ? (end * car.d) / 2 : clamp(z, -car.d / 2, car.d / 2),
    dx: -flank,
    dz: -end,
    crush: Math.min(0.14, 0.3 * severity),
    radius: 0.3,
    scrape: 0,
  }
}
/** How much of the closing speed a vehicle takes up itself, for whatever rides in the boot. */
function give(car: Actor, hit: Actor, broken: boolean) {
  if (hit.prop) return 0.065
  if (hit.person) return hit.kind === 'bear' ? 0.34 : 0.095
  if (hit.motor) return clamp((1.37 * hit.body.getMass()) / (car.body.getMass() + hit.body.getMass()), 0.12, 1)
  return broken ? 0.56 : 1
}
type Stowed = { pose: Pose; integrity: number; damage: Damage }
function readDamage(raw: Damage | undefined, hp: number) {
  const damage = panels()
  for (const zone of ['front', 'rear', 'left', 'right'] as const) {
    const value = raw?.[zone]
    damage[zone] = typeof value === 'number' && Number.isFinite(value) ? clamp(value, 0, 1) : (100 - hp) / 100
  }
  const hits = unpackHits(raw?.hits)
  if (hits) damage.hits = hits
  return damage
}
const fresh = () => ({
  hero: pose(start),
  car: pose(garage),
  style: 0,
  patrol: false as PatrolType | false,
  prize: false,
  hired: false,
  original: null as Stowed | null,
  stage: 'brief' as Stage,
  driving: false,
  upstairs: false,
  stars: 0,
  hacked: [] as number[],
  file: 0 as Progress,
  best: 0,
  road: roadVersion,
  health: 100,
  integrity: 100,
  signal: 0,
  broadcastCut: 0,
  damage: panels(),
  /** Seconds spent on the story, or -1 in a save from before they were counted. */
  clock: 0,
  arrests: 0,
})
export type Save = ReturnType<typeof fresh> & { refuel?: SundayCheckpoint; metro?: number; supply?: WaterSupply }
type Input = Set<string>
type Cue = Parameters<Sound['cue']>[0]
const copyPose = (p: Pose, a: Actor) => {
  p.x = a.x
  p.z = a.z
  p.yaw = a.yaw
}
const noInput = new Set<string>()
const inOffice = (p: Point) => p.x > -283 && p.x < -267 && p.z > 215 && p.z < 239

/** How the story ends, in seconds: the wheel turns, the news and the cheering
 * follow, then Mama calls. Her longer line takes 5.5. */
const valveTime = 1.25
export const newsTime = 5.2
export const phoneTime = 6

export class Simulation {
  onFeat?: (feat: Feat) => void
  onOuting?: (state: Save) => void
  state: Save = fresh()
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
  firstPerson = false
  strolling = false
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
  private driveTip = false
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
  /** A `loose` slip is in Ilie's hand. The others stay at their window. */
  receipt?: { paper: Receipt; until: number; loose?: boolean }
  trackFile = false
  tuning = -1
  dial = 0
  readonly frequency = [0.22, 0.72, 0.44]
  private scan = 0
  get inBand() {
    return this.tuning >= 0 && Math.abs(this.dial - this.frequency[this.tuning]) <= 0.085
  }
  winEnd = 0
  /** The ending has played and its notice is still to be read. */
  epilogue = false
  repair = 0
  prizeCar?: Actor
  transfer: Transfer | null = null
  space: Physics
  hero: Actor
  car: Actor
  readonly dacia: Actor
  private preferCarUntil = 0
  private guideCarUntil = 0
  /** Show the pickup briefly, without replacing the address on the map. */
  get pickup() {
    if (
      this.time >= this.guideCarUntil ||
      this.state.driving ||
      this.transfer ||
      this.state.upstairs ||
      this.life.active ||
      this.night.active ||
      this.plan.ride ||
      this.nearCar
    )
      return null
    return this.state.car
  }
  gate: Actor
  meter: Actor
  cast: Actor[]
  cargo: Actor[]
  traffic: Traffic | null
  motor = new Powertrain()
  air = new AirPatrol()
  readonly night = new Nightlife(this)
  readonly life = new Life(this)
  action = new Action(this)
  readonly plan: Plan
  readonly bears: Bears
  events: CueEvent[] = []
  constructor(
    readonly blocks: Box[],
    readonly cue: (c: Cue) => void,
    private readonly persist: (data: Save) => void,
    populate = true,
    archive = new Archive(),
    readonly pocket = new Pocket()
  ) {
    this.plan = new Plan(this, archive)
    this.space = new Physics(blocks)
    this.hero = this.space.actor('hero', this.state.hero)
    this.dacia = this.car = this.space.actor('dacia', this.state.car)
    this.state.damage = this.car.damage
    this.gate = this.space.wall(barrier)
    this.meter = this.space.wall({
      ...afi(14.2, 17),
      w: 0.83,
      d: 1.34,
      height: 1.17,
      kind: 'metal',
      prop: { id: 'meter', kind: 'cabinet' },
    })
    this.cast = contacts.map((p, i) => this.space.actor('friend', p, i < 3 ? 0 : 1))
    this.cargo = populate ? scatterCargo(this.space) : []
    this.traffic = populate ? new Traffic(this.space, () => this.transfer) : null
    this.bears = new Bears(this.space)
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
    return destination(s, this.state.car, stations.neighbour, this.state.driving)
  }
  get goal() {
    if (this.life.sunday.phase) return this.life.sunday.goal
    if (this.night.active) return this.night.goal ?? null
    if (this.plan.ride) return this.plan.goal
    return this.raceIndex >= 0 ? race[this.raceIndex] : (this.pin ?? this.target)
  }
  get pin() {
    if (this.life.sunday.phase) return this.life.sunday.goal
    if (this.night.active) return this.night.goal ?? null
    if (this.plan.ride || this.plan.tracking) return this.plan.goal
    if (this.trackFile && this.state.file < 3) return windows[this.state.file === 1 ? 1 : 0]
    return this.waypoint ?? this.life.bagPin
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
      (a) => a.person || a === this.meter || a === this.gate || a === this.car || distance(a, this.target!) < 0.7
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
    return this.car === this.dacia ? 'Dacia' : this.vehicleName(this.car)
  }
  vehicleName(car: Actor) {
    if (car === this.prizeCar) return 'Dacia 1300 · 1-B-2436'
    return this.traffic?.patrolType(car) === 'cruiser' ? 'Miliția cruiser' : vehicleFor(car).name
  }
  get policeCar() {
    return !!this.state.patrol
  }
  private sounding = false
  get siren() {
    return this.sounding && this.state.driving && this.car.hp > 0 && !this.transfer && this.state.patrol
  }
  toggleSiren() {
    if (!this.state.driving || !this.policeCar || this.transfer || !this.car.hp) return
    this.sounding = !this.sounding
    this.notice(this.sounding ? 'Siren on   /   Civilian traffic will try to give way' : 'Siren off', 2)
  }
  // Measure from the doors, not the centre of a long vehicle. Looking at a
  // car helps choose it inside a queue, but never requires precise aiming.
  get availableCar(): Actor | null {
    if (this.state.upstairs || this.state.driving || this.transfer) return null
    const hero = this.hero,
      aim = forward(this.viewYaw, 1)
    let best: Actor | null = null,
      score = Infinity
    const consider = (car: Actor) => {
      if (!car.active || (!car.hp && !car.reserved && car !== this.dacia)) return
      const dx = car.x - hero.x,
        dz = car.z - hero.z
      if (dx * dx + dz * dz > 9.5 ** 2 || car.speed > hailSpeed) return
      const d = Math.hypot(dx, dz)
      const gap = Math.min(distance(hero, doorPoint(car, -1)), distance(hero, doorPoint(car, 1)))
      if (gap > 5.85 && d > 5.4) return
      const face = (dx * aim.x + dz * aim.z) / Math.max(d, 0.1)
      const value = 0.66 * gap + 0.34 * d + (1 - face) * 0.94 - (car === this.car ? 0.28 : 0)
      if (value >= score) return
      const hit = this.space.trace(
        { x: hero.x, z: hero.z, y: 1.25 + hero.lift },
        { x: car.x, z: car.z, y: 1.12 },
        0,
        (a) => a === car || a.person
      )
      if (hit.actor) return
      best = car
      score = value
    }
    if (this.night.heist && !this.night.heist.seated) {
      consider(this.night.heist.van)
      return best
    }
    // T and deliveries should win over a closer occupied car for the
    // normal door reach, including an off-centre truck cab. Still test
    // speed and line of sight before offering that particular door.
    if (this.preferCarUntil > this.time) {
      consider(this.car)
      if (best) return best
    }
    consider(this.dacia)
    if (this.traffic) for (const car of this.traffic.roadVehicles) consider(car)
    return best
  }
  get pursuers() {
    return this.traffic?.pursuers ?? []
  }
  /** Anyone or anything after the player, wanted or not. */
  get threats() {
    const bears = this.bears.hunting
    return bears.length ? [...this.pursuers, ...bears] : this.pursuers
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
    if (this.testDrive && !this.life.quick) return
    // The ticket already covers this journey, including the first frames
    // of the bus transition before the street actor changes location.
    const trip = this.life.moving
    if (trip?.kind === 'bus' && !trip.cut) data = { ...data, hero: { ...trip.place } }
    if (!this.testDrive && this.life.metro) data = { ...data, metro: this.life.metro.station }
    if (this.life.aquatics.home) data = { ...data, hero: { ...this.life.aquatics.home } }
    const mountain = this.life.mountain
    if (mountain.ride) data = { ...data, hero: mountain.landing(mountain.ride).pose }
    const refuel = this.life.sunday.checkpoint
    const checkpoint = refuel
      ? { ...data, car: this.life.sunday.waiting ? { ...peco.start } : data.car, refuel }
      : this.night.bout
        ? { ...data, health: this.night.bout.health }
        : data
    if (this.testDrive) this.onOuting?.(checkpoint)
    else this.persist(checkpoint)
  }
  driveFromGarage(style: number, mode: DriveMode = 'Sunset', job?: Job | Challenge | Outing) {
    if (!this.traffic || !isCivilian(style)) throw Error('Unknown vehicle')
    this.testDrive = true
    const at =
      job && mode !== 'Pursuit'
        ? isOuting(job)
          ? lifeStart(job)
          : isChallenge(job)
            ? nightStart(job)
            : rendezvous(job)
        : null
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
    this.lineEnd = 0
    this.pitch = 0.16
    if (at && job) {
      if (isOuting(job)) this.life.ready(job)
      else if (isChallenge(job)) this.night.ready(job)
      else this.plan.open(job)
    }
    if (this.state.driving) this.cue('enter')
  }
  load(raw: string | null, outing?: Outing) {
    this.sounding = false
    this.night.reset()
    this.life.reset()
    this.events.length = 0
    this.waypoint = null
    this.toastEnd = 0
    this.plan.cancel()
    this.plan.open()
    this.plan.cab.reset()
    this.plan.tracking = null
    this.plan.result = undefined
    this.poles.reset()
    this.space.scenery.reset()
    this.space.water.reset()
    this.tuning = -1
    this.dial = 0
    this.winEnd = 0
    this.epilogue = false
    let state: Save = fresh()
    try {
      const s = readStory(raw)
      if (validCheckpoint(s)) {
        state = s
        state.hacked = [...new Set(state.hacked)]
        if (state.road !== roadVersion) state.best = 0
        state.road = roadVersion
        if (state.stage === 'free') state.supply = state.supply === 'block' ? 'block' : 'city'
        else delete state.supply
        // A detention costs airtime, but it doesn't rewind the programme.
        const heard = Number.isInteger(state.broadcastCut) ? clamp(state.broadcastCut, 0, onAir.length) : 0
        state.broadcastCut = Math.max(heard, onAir.filter(([at]) => at <= state.signal).length)
        state.file = [1, 2, 3].includes(s.file) ? s.file : 0
        state.health = Number.isFinite(s.health) ? clamp(s.health, 0, 100) : 100
        state.clock = Number.isFinite(s.clock) && s.clock >= 0 ? s.clock : -1
        state.arrests = Number.isSafeInteger(s.arrests) && s.arrests > 0 ? s.arrests : 0
        if (state.upstairs && !inOffice(state.hero)) state.hero = { ...sites.down, yaw: -Math.PI / 2 }
        state.damage = readDamage(s.damage, s.integrity)
        // Patrol 1300s use the same proportions and engine as the civilian
        // 1300. A separate service tag keeps those identities distinct.
        // The first two expansions put civilian cars ahead of the service
        // van. Only translate styles explicitly tagged as a van. It has
        // kept 31 since, and later cars are numbered after it.
        if (s.patrol === 'van' && (s.style === 22 || s.style === 29 || s.style === 30)) s.style = vanStyle
        state.patrol =
          (s.patrol === 'cruiser' && s.style === 8) || (s.patrol === 'van' && s.style === vanStyle)
            ? s.patrol
            : false
        const home = s.original
        if (
          this.traffic &&
          s.style !== 0 &&
          (isCivilian(s.style) || state.patrol === 'van') &&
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
          state.patrol = false
          state.original = null
        }
      } else if (stages.includes(s?.stage)) {
        // Keep the chapter when something else in the checkpoint is damaged.
        state.stage = s.stage === 'desk' ? 'lift' : s.stage
        if (state.stage === 'free') state.supply = s.supply === 'block' ? 'block' : 'city'
        if (Array.isArray(s.hacked)) state.hacked = [...kiosks.keys()].filter((i) => s.hacked.includes(i))
      }
    } catch {
      /* Corrupted saves fall back to the first playable street. */
    }
    this.state = state
    this.receipt = undefined
    this.trackFile = false
    this.traffic?.reset(true)
    this.bears.reset()
    this.preferCarUntil = 0
    this.guideCarUntil = 0
    this.syncStory()
    this.hero.reset(state.hero)
    this.hero.hp = state.health
    this.hero.floor = +state.upstairs
    this.hero.active = !state.driving
    this.car = state.patrol
      ? this.traffic!.restorePatrol(state.patrol)
      : state.style
        ? this.traffic!.car(state.style)
        : this.dacia
    if (state.original) {
      const original = state.original
      this.dacia.reset(original.pose)
      this.dacia.hp = original.integrity
      this.dacia.damage = original.damage
    }
    this.car.reset(state.car)
    this.car.reserved = !!state.style
    state.prize = state.prize === true && state.style === 8 && !state.patrol && this.pocket.book.passbook === 4
    state.hired =
      state.hired === true &&
      !state.patrol &&
      (state.style === 6 ||
        state.style === DaciaRally ||
        (state.style === Dacia1310 && this.pocket.book.holiday) ||
        rentalFee(state.style, 0) !== undefined)
    this.prizeCar = state.prize ? this.car : undefined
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
    if (!this.testDrive) this.traffic?.station()
    // At the AFI gate frame both Mara on the right and the cruiser on
    // the left. Restored saves away from the gate keep their usual view.
    const opening = state.stage === 'brief' && this.traffic?.stationed && distance(state.hero, start) < 0.01
    this.viewYaw = state.driving ? state.car.yaw : state.hero.yaw + (opening ? 0.34 : 0.09)
    this.grace = 6
    const refuel = state.refuel
    delete state.refuel
    const metro = state.metro
    delete state.metro
    if (outing && this.testDrive) this.life.quick = outing
    if (refuel && state.health && (!this.testDrive || this.life.quick)) this.life.sunday.restore(refuel)
    if (!state.health) this.recover(true)
    else if (this.testDrive || !this.life.resumeMetro(metro)) this.line(storyBeat(state.stage, state.supply).line)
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
    this.cast[0].active = stage === 'brief' || stage === 'meter'
    this.meter.active = this.cast[0].active && !this.space.scenery.broken.has('meter')
  }
  sound(kind: CueKind, at: Point = this.player) {
    this.events.push({ type: 'action', kind, at: pos(at.x, at.z) })
  }
  panic(at: Point, range: number) {
    for (const a of this.space.actors)
      if (a.kind === 'walker' && a.active && !a.dead && distance(at, a) < range) a.panic = 3.1
  }
  hand(paper: Receipt, seconds = 9) {
    this.receipt = { paper, until: this.time + seconds, loose: true }
  }
  line(s: string) {
    this.dialogue = s
    this.lineEnd = this.time + 7.4
  }
  notice(s: string, duration = 2.7) {
    this.driveTip = false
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
    const b = storyBeat(s.stage, s.supply)
    const pay = storyPay(s.stage, s.supply)
    if (pay) this.pocket.post(...pay)
    if (b.heat !== undefined) this.heat(s.stage === 'load' ? Math.max(s.stars, b.heat) : b.heat)
    this.line(b.line)
    this.cue(s.stage === 'free' ? 'waterOn' : s.stage === 'tower' ? 'pipeVote' : 'mission')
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
      this.notice('Etajul 01  /  Dispecerat termic')
    }
    if (s.stage === 'free') {
      this.winEnd = this.time + valveTime + newsTime
      this.lineEnd = this.winEnd + phoneTime
      this.epilogue = true
    }
    if (s.stage === 'gate') this.notice('Bazinul de protocol  /  Transmis în direct')
    this.save(s)
  }
  /** The building notice goes up once Mama has said her line and hung up. Any
   * other document or event silences her, so the end of the news counts too. */
  get noticeDue() {
    return (
      this.epilogue &&
      this.time >= Math.max(this.lineEnd, this.winEnd + phoneTime) &&
      !this.state.driving &&
      !this.transfer &&
      !this.life.active &&
      !this.night.active &&
      !this.plan.panel &&
      !this.plan.ride
    )
  }
  /** How far the last valve is open, from 0 to 1. */
  get valve() {
    if (this.state.stage !== 'free') return 0
    return clamp(1 - (this.winEnd - newsTime - this.time) / valveTime, 0, 1)
  }
  /** There is water, which is when Canal 0 cuts in and the cheering starts. */
  get flowing() {
    return this.valve === 1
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
    if (this.life.aquatics.active) return this.life.aquatics.hint
    if (this.life.metro) return this.life.metro.prompt
    if (this.plan.panel || this.life.busy) return ''
    if (this.transfer?.approaching) return this.transfer.entering ? 'F|Cancel entry' : 'F|Cancel exit'
    if (this.tuning >= 0 || this.transfer || this.hero.down || this.hero.fall || this.action.airborne) return ''
    const available = this.availableCar
    if (!s.integrity && (s.driving || available === this.car)) return 'T|Hold to repair ' + this.carName
    if (this.atLift) return this.state.upstairs ? 'E|Lift to street' : 'E|Lift to dispatch'
    if (this.onTask && beats[s.stage].verb && !s.driving) return 'E|' + beats[s.stage].verb
    if (this.kiosk >= 0 && !s.driving) return 'E|Pirate the radio relay'
    if (this.window >= 0) return 'E|' + windowPrompt[this.window][s.file]
    if (this.life.sunday.phase) return this.life.sunday.prompt
    if (this.night.active || this.night.near) return this.night.prompt()
    const atShop = this.life.prompt(!!available)
    if (atShop) return atShop
    const planPrompt = this.plan.prompt()
    if (planPrompt || this.plan.ride) return planPrompt
    if (s.driving && distance(this.player, race[0]) < 10 && this.raceIndex < 0)
      return 'E|Start the midnight circuit'
    if (s.driving && this.onTask && beats[s.stage].verb && Math.abs(this.speed) <= 1.8)
      return 'F|Leave the ' + this.carName
    if (available)
      return available === this.dacia
        ? 'F|Drive the Dacia'
        : (available.reserved ? 'F|Drive ' : 'F|Take ') + this.vehicleName(available)
    return ''
  }
  interact() {
    if (this.life.panel) return
    if (this.life.metro) return this.life.metro.key('KeyE')
    if (this.life.sunday.phase) return this.life.sunday.interact()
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
      if (this.inBand) {
        this.cue('ping')
        if (++this.tuning === 3) {
          this.tuning = -1
          this.advance()
        }
      } else {
        this.cue('partMiss')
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
      if (s.stage === 'brief') return this.life.show('bill')
      if (s.stage === 'alex') return this.life.show('register')
      if (s.stage === 'petition') return this.life.show('pipes')
      if (s.stage === 'desk') {
        if (s.upstairs) this.life.show('valves')
        return
      }
      if (s.stage === 'tower') {
        this.action.clear()
        this.tuning = 0
        this.scan = this.dial = 0
        this.cue('tune')
        return
      }
      if (s.stage === 'load') {
        // E belongs to the displayed mission marker, even if a passing
        // vehicle is better aligned with the camera. F still follows aim.
        this.useDoor(noInput, this.car)
        return
      }
      if (s.stage === 'meter') this.cue('seal')
      this.advance()
    } else if (!s.driving && this.kiosk >= 0) {
      if (this.waypoint === kiosks[this.kiosk]) this.waypoint = null
      s.hacked.push(this.kiosk)
      this.heat(Math.max(s.stage === 'gate' ? 5 : s.stage === 'hold' ? 4 : 0, s.stars - 2))
      this.notice(
        s.hacked.length === 6 ? 'Airwaves liberated  /  6 of 6' : 'Relay pirated  /  ' + s.hacked.length + ' of 6'
      )
      this.cue('ping')
      this.save(s)
    } else if (this.window >= 0) {
      if (this.receipt && !this.receipt.loose && this.time + 5.2 < this.receipt.until) return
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
    } else if (this.night.interact() || this.life.interact() || this.plan.interact()) return
    else if (s.driving && this.raceIndex < 0 && distance(this.player, race[0]) < 10) {
      this.plan.tracking = null
      this.raceIndex = 1
      this.raceStart = this.time
      this.trackFile = false
      this.cue('start')
      this.waypoint = null
    } else if (!s.driving && this.availableCar === this.car) this.vehicle()
    else if (s.driving && this.onTask) this.notice('Stop and press F to get out')
  }
  private selectCar(car: Actor) {
    if (car === this.car) return
    this.sounding = false
    const s = this.state
    const d = this.dacia
    this.car = car
    this.motor = new Powertrain()
    this.repair = 0
    s.style = car.style
    s.patrol = this.traffic?.patrolType(car) ?? false
    s.prize = car === this.prizeCar
    s.hired = false
    s.original = car === d ? null : { pose: pose(d), integrity: d.hp, damage: d.damage }
    if (s.original) copyPose(s.original.pose, d)
    copyPose(s.car, car)
    s.damage = car.damage
    s.integrity = car.hp
  }
  vehicle(keys = noInput) {
    this.useDoor(keys, this.state.driving ? this.car : this.availableCar)
  }
  private useDoor(keys: Input, car: Actor | null) {
    const s = this.state
    if (this.life.sunday.phase) this.notice('X   /   End the PECO run first')
    if (this.night.bout || this.night.gallery || this.life.active) return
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
    if (!car) {
      if (this.night.heist) return this.notice('Move closer to the blue van')
      if (this.pickup)
        return this.notice(
          this.carName + '   /   ' + Math.round(distance(this.player, this.car)) + ' m   ·   F by the door'
        )
      this.notice('T  /  Call the ' + (this.testDrive || s.hired || s.prize ? this.carName : 'Dacia'))
      return
    }
    if (car.speed > (s.driving ? 5.5 : hailSpeed)) {
      this.notice('Slow down to use the door')
      return
    }
    const occupied = car !== this.dacia && !car.reserved
    const right = s.driving && pressed(keys, 'KeyD', 'ArrowRight') && !pressed(keys, 'KeyA', 'ArrowLeft')
    const policy = occupied
      ? this.traffic!.patrolType(car)
        ? 'patrol'
        : 'takeover'
      : this.plan.cab.seated >= 0
        ? 'driver'
        : right
          ? 'rightFirst'
          : 'nearest'
    const braking = car.speed > 0.38 || !!this.hero.stunned
    const transfer = braking
      ? new Transfer(!s.driving, right ? 1 : -1, [], car)
      : Transfer.plan(this.space, this.hero, car, !s.driving, policy)
    if (!transfer) {
      this.notice(
        occupied || policy === 'driver'
          ? 'Driver’s side blocked  /  Move to a clear door'
          : 'Doors obstructed  /  T to recover your vehicle'
      )
      return
    }
    transfer.braking = braking
    if (occupied) this.traffic!.reserveDriver(car, transfer.side)
    this.transfer = transfer
    this.orbit = 0
    this.action.ground()
    if (s.driving && !braking) {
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
    if (t.braking) {
      // Another bumper can keep the chassis pivoting after the wheels
      // stop. Keep the exit request latched briefly, with the door shut.
      const settling = !t.entering && car.speed <= 0.38 && Math.abs(car.body.getAngularVelocity()) <= 0.45
      if (
        t.elapsed > (settling ? 1.7 : 1.2) ||
        !car.active ||
        car.speed > hailSpeed + 0.5 ||
        this.hero.fall ||
        this.hero.down
      ) {
        this.cancelApproach()
        this.notice('Couldn’t stop safely')
      }
      return
    }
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
    if (t.braking) {
      t.elapsed += dt
      if (t.entering) this.hero.walk(this.hero.yaw, 0, dt, Math.atan2(this.hero.x - car.x, this.hero.z - car.z))
      if (car.speed > 0.16 || Math.abs(car.body.getAngularVelocity()) > 0.1 || this.hero.stunned) return
      const policy = pull
        ? pull.person.kind === 'inspector'
          ? 'patrol'
          : 'takeover'
        : this.plan.cab.seated >= 0
          ? 'driver'
          : t.side > 0
            ? 'rightFirst'
            : 'nearest'
      const stopped = Transfer.plan(this.space, this.hero, car, t.entering, policy)
      if (!stopped) {
        this.cancelApproach()
        this.notice('Doors blocked  /  Try the other side')
        return
      }
      this.transfer = stopped
      if (pull) pull.side = stopped.side
      if (!stopped.entering) {
        car.protectDoor(stopped.side)
        this.sound('doorOpen')
      }
      return
    }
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
        const door = doorPoint(car, t.side)
        const ready = doorClear(this.space, this.hero, car, t.side, { pair: !!pull })
        if (!ready && car.claimed && t.waiting < 0.72) {
          // Give a pedestrian at the sill time to step clear. Keep both
          // bodies physical and the door latched until the sweep is free.
          t.waiting += dt
          t.path.push(door)
          return
        }
        if (!ready || distance(this.hero, door) > 0.38) {
          this.cancelApproach()
          this.notice('Door blocked')
          return
        }
        this.sound('doorOpen', car)
        this.hero.active = false
        car.protectDoor(t.side, !!pull)
        if (pull) {
          this.heat(Math.max(pull.person.kind === 'inspector' ? 3 : 2, s.stars))
          this.panic(car, 8)
        }
      }
      return
    }
    const heavy = vehicleFor(car).heavy || car.kind === 'van'
    t.elapsed += dt / (t.takeover ? (heavy ? 1.35 : 0.92) : heavy ? 1.64 : 1.16)
    if (pull && t.elapsed >= 0.31) {
      t.elapsed = 0.31
      const before = pull.phase
      const duration = (heavy ? 1.48 : 1.12) + (t.side > 0 ? 0.24 : 0)
      pull.phase = Math.min(1, before + dt / duration)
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
      this.guideCarUntil = 0
      s.driving = true
      this.life.family.entered()
      this.hero.active = false
      if (this.orbit <= 0) this.pitch = 0.15
      if (t.takeover) {
        this.pressure = 0
        this.grace = Math.max(this.grace, 2.8)
        this.onFeat?.(s.patrol ? 'patrol' : 'takeover')
      }
      this.cue('enter')
      const signal = t.takeover && s.patrol && this.pocket.findSignal()
      if (s.stage === 'load') this.advance()
      else {
        if (signal)
          this.notice(
            (this.pocket.book.flares === 4 ? 'Signal pistol found' : 'Spare flare') +
              '   /   6 on foot   ·   W Drive',
            4.2
          )
        else this.notice(this.vehicleName(this.car) + '   /   WASD to drive   /   Space for handbrake')
        this.driveTip = true
      }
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
      if (this.driveTip) this.toastEnd = 0
      this.sounding = false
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
  private streetParking(origin: Point) {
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
        choices.push(p)
      }
    }
    return choices.sort((a, b) => distance(a, origin) - distance(b, origin))
  }
  private parkingSpot(origin: Point, car: Actor) {
    const choices =
      Math.max(Math.abs(origin.x), Math.abs(origin.z)) > 450 ? outerParking(origin) : this.streetParking(origin)
    for (const p of choices) {
      if (this.hero.active && distance(p, this.hero) < 2.65) continue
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
      stages.indexOf(this.state.stage) >= stages.indexOf('alex')
    )
  }
  // The protocol registry lends out the actual fleet slot. Keep the current
  // vehicle parked and only release a slot after a legal space has been found.
  order(style: number) {
    return this.canOrder && this.deliverCar(style)
  }
  hire(style: number, fee: number) {
    return (
      this.life.panel === 'hire' &&
      this.canReceiveCar &&
      !this.pocket.refresh() &&
      rentalFee(style, this.pocket.book.savings) === fee &&
      this.deliverCar(style, false, fee)
    )
  }
  private get canReceiveCar() {
    return (
      !!this.traffic &&
      !this.state.upstairs &&
      !this.state.driving &&
      !this.transfer &&
      !this.state.stars &&
      !this.plan.ride &&
      !this.plan.restricted &&
      !this.hero.fall &&
      !this.action.airborne &&
      !this.hero.down &&
      !this.night.active &&
      this.raceIndex < 0 &&
      !this.wading
    )
  }
  /** A timekeeper between stages may move the registered car to the
   * closed start. Visiting on foot also qualifies for the club 1310. */
  startPass(bay: Pose, club: boolean, again = false) {
    const traffic = this.traffic
    if (!traffic || this.transfer || this.state.stars || this.wading || this.life.sunday.phase) return false
    if (
      again ? !this.life.mountain.rally || !this.state.driving : !this.canReceiveCar || !this.life.mountain.ready
    )
      return false
    const car = club ? traffic.car(DaciaRally) : this.car
    if (!club && (car.hp < 20 || this.state.patrol)) return false
    const s = this.state
    traffic.reset()
    if (!this.space.canSpawn(car, bay)) return false
    if (club && !car.reserved) car.reset(bay)
    else car.place(bay)
    car.active = true
    car.reserved = true
    this.selectCar(car)
    if (club) {
      car.hp = 100
      car.damage = panels()
      s.hired = true
    }
    s.integrity = car.hp
    s.damage = car.damage
    s.driving = true
    this.hero.active = false
    copyPose(s.car, car)
    this.action.ground()
    this.motor = new Powertrain()
    this.guideCarUntil = this.orbit = this.shake = this.repair = 0
    this.waypoint = null
    this.viewYaw = bay.yaw
    this.pitch = 0.16
    this.grace = 3.5
    this.sounding = false
    this.cue('enter')
    return true
  }
  summerCar() {
    return (
      this.canReceiveCar &&
      !this.pocket.refresh() &&
      this.pocket.book.holiday &&
      (this.life.panel === 'holiday' || this.life.panel === 'camp') &&
      this.deliverCar(Dacia1310, false, 0)
    )
  }
  collectDacia() {
    if (!this.canReceiveCar || this.pocket.refresh()) return false
    const desk = this.life.panel === 'cec' && distance(this.hero, stations.bank) <= 3.26
    const book = this.pocket.book.passbook
    if (!(desk && book === 3) && !(book === 4 && (desk || this.life.panel === 'passbook'))) return false
    return this.deliverCar(8, true)
  }
  pecoCar(style: number, family = false) {
    if (
      !this.canReceiveCar ||
      this.life.panel !== 'peco' ||
      distance(this.hero, peco.window) > 3.81 ||
      this.pocket.refresh()
    )
      return false
    if (family ? style !== 8 || this.pocket.book.passbook !== 4 : ![0, 6, 22].includes(style)) return false
    const lane = this.life.sunday
    const fee = style === 6 || style === 22 ? lane.fee(style) : undefined
    const car = style ? this.traffic!.car(style) : this.dacia
    if (lane.clearLane(car)) {
      if (car === this.car && this.state.hired && distance(car, peco.start) < 0.9) return true
      return this.deliverCar(style, family, fee, peco.start)
    }
    // At an exchange the previous pickup moves to a free parking space.
    // Another driver's vehicle or an obstruction anywhere ahead blocks the sale.
    const old = this.car
    if (
      old === car ||
      this.state.patrol ||
      old.speed > 0.25 ||
      distance(old, peco.start) > 0.9 ||
      !lane.clearLane(car, old)
    )
      return false
    const spare = [peco.parking, pecoLane(-24), pecoLane(-30)].find((p) => this.space.canSpawn(old, p, car))
    return !!spare && this.deliverCar(style, family, fee, peco.start, spare)
  }
  private deliverCar(style: number, family = false, fee?: number, bay?: Pose, repark?: Pose) {
    if (!isCivilian(style)) return false
    const car = style ? this.traffic!.car(style) : this.dacia
    const spot = bay ?? this.parkingSpot(this.player, car)
    if (!spot) return false
    // The award is recorded only after a valid parking spot has been
    // found. Recalls keep any dents sustained since the first delivery.
    const first = family && this.pocket.book.passbook === 3
    if (first && !this.pocket.stampPassbook(4)) return false
    if (fee !== undefined && fee > 0 && !this.pocket.post('Închirieri auto', -fee)) return false
    if (repark) this.car.place(repark)
    if (family) this.prizeCar = car
    if (!first && (car === this.dacia || car.reserved)) car.place(spot)
    else {
      car.reset(spot)
      car.reserved = true
    }
    this.selectCar(car)
    this.state.prize = car === this.prizeCar
    this.state.hired = fee !== undefined
    this.state.integrity = car.hp
    this.state.damage = car.damage
    copyPose(this.state.car, car)
    this.preferCarUntil = this.time + 6
    this.guideCarUntil = this.time + 14
    this.cue('horn')
    this.notice(
      this.vehicleName(car) +
        '   /   ' +
        (family
          ? 'CEC · Mașina tatei'
          : style === Dacia1310 && fee === 0
            ? 'B.T.T. · Vacanță'
            : this.life.panel === 'hire'
              ? 'Hire car delivered'
              : 'Protocol car delivered')
    )
    this.save(this.state)
    return true
  }
  callCar() {
    if (this.life.mountain.rally) return this.life.mountain.recover()
    if (this.life.sunday.phase) this.notice('X   /   End the PECO run first')
    if (this.life.active) return
    if (!this.state.driving && this.space.water.leave(this.hero)) return
    if (this.night.active) {
      this.notice('X   /   Leave the event to recover a vehicle')
      return
    }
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
    // A borrowed traffic car falls back to the crew Dacia at a distance.
    // Rentals and the family award keep their keys until the player swaps.
    if (!this.testDrive && !this.state.driving && !this.nearCar && !this.state.hired && !this.state.prize)
      this.selectCar(this.dacia)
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
    this.life.mountain.abandon(false)
    const s = this.state
    if (this.transfer || s.upstairs) return
    this.sounding = false
    const event = this.night.active
    const mauled = busted && this.bears.rescue(this)
    if (busted) this.night.lose('Caught by the Miliția')
    else this.night.cancel()
    this.life.sunday.stop()
    if (busted) {
      this.plan.cancel(this.plan.quick && (mauled ? 'Mauled' : 'Detained'))
      this.life.cancel()
    }
    if (busted && this.traffic) {
      this.traffic.reset()
      this.traffic.regroup = this.time + 5
    }
    if (!this.parkNearby(this.player) && !busted) {
      this.notice('No room here  /  Move to a clear street')
      return
    }
    this.preferCarUntil = this.time + 3
    this.guideCarUntil = busted || s.driving ? 0 : this.time + 14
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
      if (!mauled) this.cue('arrest')
      // A lost event or street job has already sounded, and says more.
      if (!event && !this.plan.retry) {
        this.cue('fail')
        if (!this.canRetry)
          this.notice(
            mauled
              ? 'Salvamont drove the bears off   /   7  Bow   ·   8  Bear spray'
              : 'Detained   /   The neighbours paid your fine',
            mauled ? 6 : 4
          )
      }
      if (!this.testDrive && !mauled) this.hand(fineSlip(++s.arrests))
      if (mauled)
        this.line('Mara|Ți-am zis să nu dai mâncare la urși! Salvamontul te-a cules de pe jos. Hai, sus!')
      else if (!this.life.quick) this.line('Mara|Am strâns bani de amendă. Hai, Ilie, încă o dată!')
    } else {
      this.cue('horn')
      this.notice(
        this.carName +
          (s.driving
            ? ' recovered'
            : '   /   ' + Math.round(distance(this.hero, this.car)) + ' m   ·   F by the door') +
          (s.integrity < 100 ? '  /  Hold T nearby to repair' : '')
      )
    }
  }
  damageVehicle(vehicle: Actor, at: Point, severity: number) {
    const before = vehicle.hp
    const panel = vehicle.dent(at, severity)
    if (severity > 0.03) remember(vehicle.damage, dimple(vehicle, at, panel, severity), vehicle.w, vehicle.d)
    this.assess(vehicle, before, panel, severity > 0.15)
    return panel
  }
  /** Steel that gave way in a crash. The panel totals, the integrity and the
   * remembered dents all come from the same energy. */
  private crushed({ actor, side, hit, lost }: Wound, rub: boolean) {
    const before = actor.hp
    remember(actor.damage, hit, actor.w, actor.d)
    actor.damage[side] = clamp(actor.damage[side] + share(lost), 0, 1)
    actor.hp = clamp(before - lost, 0, 100)
    this.assess(actor, before, side, !rub && lost > 7)
  }
  private assess(vehicle: Actor, before: number, panel: string, tell: boolean) {
    if (vehicle !== this.car) return
    this.plan.damage(before - vehicle.hp)
    this.state.integrity = vehicle.hp
    if (!vehicle.hp && before) this.notice('Engine stalled  /  Hold T to repair', 4.5)
    else if (tell && vehicle.hp)
      this.notice(panel + ' panel hit   /   ' + Math.ceil(vehicle.hp) + '% integrity', 1.8)
  }
  private announce(blow: Blow, at: Point, normal: Point, own: boolean) {
    const { energy, closing, sliding, struck } = blow
    const y = blow.wounds[0]?.hit.y ?? 0.55
    this.events.push({
      type: 'crash',
      x: at.x,
      y,
      z: at.z,
      nx: normal.x,
      nz: normal.z,
      energy,
      closing,
      sliding,
      struck,
      own,
    })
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
      if (!equipment(id) && (using || !id.startsWith('plaja:') || distance(f, this.player) < 225)) continue
      if (using ? distance(f, this.player) > 9 : distance(f, this.player) < 75) continue
      const joints = scenery.joints.get(id)!.bases
      if (joints.some((a) => this.space.occupied(a))) continue
      scenery.restore(id)
      if (id === 'meter') this.syncStory()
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
  impact({ a, b, speed, at, normal, broken, blow }: Impact) {
    if (a.dead || b.dead || this.hero.floor || distance(at, this.player) > 62) return
    if (blow) this.announce(blow, at, normal, (a === this.car || b === this.car) && this.state.driving)
    if (blow?.rub) {
      for (const wound of blow.wounds) this.crushed(wound, true)
      return
    }
    if (a.kind === 'ball' || b.kind === 'ball') {
      this.life.beach.bounce(a.kind === 'ball' ? a : b, speed)
      return
    }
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
        if (other.kind === 'bear') {
          this.sound('bearHurt', other)
          this.bears.provoke(other, this.time)
        } else if (involved && this.state.driving && this.pedestrianCooldown <= 0) {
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
      const wound = blow?.wounds.find((w) => w.actor === self)
      let lost = wound?.lost ?? 0
      if (!wound) {
        // Flesh, crates and cones mark the paint without folding any steel.
        const scale = hit.prop ? 0.065 : hit.kind === 'bear' ? 0.34 : hit.person ? 0.095 : 0
        const severity = ((speed - 2.7) / 29) ** 1.37 * scale * (vehicleFor(self).heavy ? 0.72 : 1)
        lost = severity * 53
        if (self !== this.car || !this.state.upstairs) this.damageVehicle(self, at, severity)
      }
      if (wound && self !== this.car) {
        self.reel(clamp(0.35 + lost * 0.04, 0.4, 2.2))
        if (lost > 6) self.stunned = clamp(lost / 26, 0.35, 2.1)
      }
      if (self === this.car && this.state.upstairs) continue
      if (wound) this.crushed(wound, false)
      if (self === this.car) {
        if (this.state.driving) this.life.pile.jolt(speed * give(self, hit, !!broken))
        this.shake = Math.max(this.shake, Math.min(0.23, speed * 0.009))
        if (
          speed > 19 &&
          lost > 20 &&
          other.kind !== 'bear' &&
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
    if (this.life.aquatics.step(keys, dt)) return
    if (this.life.follow(keys, dt)) return
    moveOnFoot(
      this.hero,
      keys,
      this.action,
      this.viewYaw,
      this.state.stage === 'load',
      dt,
      this.life.energy > this.time,
      this.strolling,
      this.firstPerson
    )
  }
  step(keys: Input, dt: number) {
    if (this.life.mountain.cut(dt, keys)) return
    if (this.life.holiday.active) return this.life.holiday.tick(keys, dt)
    const guest = this.life.legends.active
    if (guest) return guest.tick(keys, dt)
    if (this.life.family.active) return this.life.family.tick(dt)
    if (this.life.pile.active) return this.life.pile.play(dt)
    if (this.life.metro) return this.life.metro.step(keys, dt)
    if (this.life.panel) return this.life.advancePanel(dt)
    if (this.life.moving) return this.life.transition(dt)
    if (this.plan.panel) {
      this.plan.tickPanel(dt)
      return
    }
    this.time += dt
    const s = this.state
    if (s.clock >= 0 && s.stage !== 'free') s.clock += dt
    if (this.onGrid && (this.transfer || !s.driving || pressed(keys, 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'))) {
      this.launchTime = this.time
      this.grace = 3
    }
    if (this.tuning >= 0) {
      // Preserve the phase between channels. A switch of frequency must
      // never teleport the needle, even on a long-running save.
      this.scan += dt * (1.62 + 0.14 * this.tuning) * (this.inBand ? 0.67 : 1)
      this.dial = 0.5 - 0.5 * Math.cos(this.scan)
      return
    }
    this.shake = Math.max(0, this.shake - dt * 0.65)
    this.pedestrianCooldown -= dt
    this.orbit -= dt
    this.grace -= dt
    if (!s.driving) {
      const look = this.life.aquatics.boat ? 0 : +keys.has('ArrowLeft') - +keys.has('ArrowRight')
      if (look) this.viewYaw += look * dt * 2.35
      const tilt = this.life.aquatics.boat ? 0 : +keys.has('ArrowDown') - +keys.has('ArrowUp')
      if (look || tilt) this.orbit = 1.65
      if (tilt || !this.transfer?.detour)
        this.pitch = clamp(
          this.pitch + tilt * dt * 1.5,
          this.firstPerson ? -1.27 : -0.89,
          this.firstPerson ? 1.31 : 0.94
        )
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
      const withTool = this.pocket.hasSpanner
      if (withTool && !this.repair) this.sound('ironDraw', this.car)
      this.repair += dt / ((s.file === 3 ? 1.25 : 2.5) * (withTool ? 0.55 : 1))
      if (this.repair >= 1) this.repairCar()
    } else this.repair = 0
    this.action.update(dt)
    this.action.frameOpponent(keys, dt)
    this.night.update(dt)
    this.life.tick(dt)
    if (this.transfer) this.crossing(dt)
    else if (!s.driving) this.walk(keys, dt)
    if (this.dacia !== this.car && !this.dacia.adrift) this.dacia.seek(0, 0, 16, dt)
    this.motor.step(
      this.car,
      this.transfer || this.life.sunday.waiting ? noInput : keys,
      dt,
      !s.driving || !!this.transfer || !!this.repair || this.plan.cab.busy
    )
    if (s.driving && !this.transfer && this.orbit <= 0 && this.car.speed > 0.85) {
      // At speed a slow chase camera keeps looking down the previous straight.
      const follow = 5.3 + clamp((this.car.speed - 12) * 0.18, 0, 3.6)
      this.viewYaw += angle(this.car.yaw + this.slip * 0.42 - this.viewYaw) * (1 - Math.exp(-dt * follow))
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
          if (this.grace <= 0 && !this.transfer) this.action.defend(16, a)
        },
        this.car,
        this.onGrid,
        s.driving && !this.transfer && keys.has('KeyB') ? this.car.yaw + Math.PI : this.viewYaw,
        this.siren ? this.car : undefined,
        !!this.life.quick,
        !!this.life.mountain.rally
      ) ?? 0
    this.traffic?.sidearms.update(this, dt)
    this.bears.update(this, dt)
    if (this.traffic?.dispatch.reacquired && !this.onGrid) this.cue('spotted')
    if (this.traffic?.dispatch.slipped && s.driving && s.stars >= 3 && s.stage !== 'hold' && s.stage !== 'gate') {
      this.heat(s.stars - 1)
      this.notice('Roadblock cleared   /   −1 star', 2.4)
      this.cue('ping')
    }
    const collisions = this.space.step(dt, this.time)
    this.life.mountain.drive(dt)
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
        } else if (
          a === this.hero &&
          !swimmerAt(at) &&
          waterDepth(at.x, at.z) > 0 &&
          Math.max(Math.abs(at.x), Math.abs(at.z)) > 411
        )
          this.notice('Floodplain   /   Turn inland', 2.6)
      } else if (driver || a === this.hero) {
        this.night.cancel()
        if (driver) {
          this.cancelRace()
          this.plan.cancel('Vehicle recovered')
          this.life.sunday.stop()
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
    if (this.waypoint && !this.plan.cinema.pinned) {
      const errand = this.life.errand
      // A drive-by is not a visit to a relay or a river fountain.
      const walkUp = kiosks.includes(this.waypoint) || fountainStops.includes(this.waypoint)
      if (
        !(walkUp && s.driving) &&
        distance(this.player, this.waypoint) < (errand || walkUp ? 2.4 : this.night.tracked ? 4 : 12) &&
        (!errand ||
          !this.space.trace(
            { ...this.player, y: 0.85 },
            { ...this.waypoint, y: 0.85 },
            0,
            (a) => a.kind !== 'wall'
          ).actor)
      ) {
        const view = viewpoint(this.waypoint)
        this.waypoint = null
        if (view) this.notice(view.name + '   /   P · Camera   R · Frame')
        else if (!errand) this.notice('Waypoint reached')
      }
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
    // A mountain rally seats the player without using a door.
    if (s.stage === 'load' && s.driving && !this.transfer && !this.life.mountain.rally) this.advance()
    else if (s.stage === 'escape' && s.driving && distance(this.player, sites.brief) >= 180) this.advance()
    else if (s.stage === 'hold' && this.hero.hp > 0) {
      s.signal = clamp(s.signal + (this.distance <= 55 ? dt : -dt * 0.7), 0, holdDuration)
      const cut = onAir[s.broadcastCut]
      if (cut && s.signal >= cut[0]) {
        this.line(cut[1])
        s.broadcastCut++
      }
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
