import { angle, clamp, distance, forward, type Point, type Pose } from '../world.ts'
import { direction } from '../controller/input.ts'
import type { Life } from '../life/life.ts'
import type { Choice, Form } from '../life/counters.ts'
import type { WaterSport } from '../audio.ts'
import { stations } from '../life/places.ts'
import { hullDistance } from '../city/litoral/hulls.ts'
import { Epava } from './epava/index.ts'
import {
  berth,
  channelDepth,
  clearance,
  courses,
  elapsed,
  swimmerAt,
  type Berth,
  type Trial,
  type Waterway,
} from './waters.ts'

const tau = 2 * Math.PI
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-dt * k))

export type Plunge = { x: number; z: number; at: number; force: number }

/** One continuous player body. Only its means of propulsion changes.
 * A ticket is checked on dry land. Saves use the last shore position,
 * never an empty rowboat in the middle of the shipping channel. */
export class Aquatics {
  private readonly l: Life
  /** The last fall into the water, for what it throws up. */
  plunge?: Plunge
  /** The wreck, once somebody has climbed out of the water. */
  readonly ship: Epava
  constructor(life: Life) {
    this.l = life
    this.ship = new Epava(this)
  }
  private get g() {
    return this.l.g
  }
  get sim() {
    return this.l.g
  }
  region?: Waterway
  home?: Pose
  boat = false
  trial?: Trial
  phase = 0
  effort = 0
  fast = false
  blend = 0
  steer = 0
  started = false
  timer = 0
  index = 0
  auto = false
  flip = false
  chain = 0
  impact = 0
  timing = ''
  private cycle = 0
  private struck = -1
  private pulse = 0
  private drive = 0
  private warning = 0
  private result?: Form
  get active() {
    return !!this.region
  }
  get sea() {
    return this.region === 'sea'
  }
  /** Keep the walking lens until the shoulders lower into a swim. */
  get dive() {
    if (this.ship.aboard) return 0
    if (this.boat) return 1
    const t = clamp((this.blend - 0.314) / 0.535, 0, 1)
    return t * t * (3 - 2 * t)
  }
  get course() {
    return this.trial ? courses[this.trial] : undefined
  }
  get mark() {
    return this.course?.marks[this.index]
  }
  get time() {
    return this.g.time + this.l.holiday.time
  }
  get row() {
    return { phase: this.flip ? (1.46 - this.phase) % 1 : this.phase, effort: this.effort }
  }
  get stroke() {
    return this.phase <= 0.161 || this.phase >= 0.89
  }
  get audio(): WaterSport | undefined {
    if (!this.active || this.ship.aboard) return
    const a = this.g.hero
    const wreck = this.sea ? clamp(1 - hullDistance(a.x, a.z, true) / 36, 0, 1) : 0
    return {
      kind: this.boat ? 'boat' : 'swim',
      speed: a.speed,
      phase: this.boat ? this.row.phase : this.phase,
      effort: this.effort,
      fast: this.fast,
      wreck,
    }
  }
  get status() {
    if (this.ship.aboard) return this.ship.status
    const c = this.course
    if (c)
      return {
        label: c.name + '   /   ' + (this.index + 1) + ' of ' + c.marks.length,
        title: this.started ? elapsed(this.timer) : 'Ready to go',
        hint: this.started
          ? 'Gold   ' + elapsed(c.gold) + '   /   ' + (this.auto ? 'Guided' : 'Manual')
          : 'W to start   ·   Hold Shift for speed',
      }
    return {
      label: this.sea ? 'Costinești   /   Marea Neagră' : 'Agrement   /   Lacul Costinești',
      title: this.boat ? 'Cu barca' : 'La înot',
      hint: this.boat
        ? 'W row   ·   A D steer   ·   Shift power   ·   X return'
        : 'WASD swim   ·   Shift crawl   ·   X return',
    }
  }
  get hint() {
    if (this.ship.aboard) return this.ship.hint
    if (this.mark) return this.auto ? 'E|Steer by hand' : 'E|Follow the buoys'
    if (this.ship.approach) return this.ship.invitation
    return this.boat ? 'X|Back to the boat club' : 'X|Back to the beach'
  }
  get receipt() {
    return this.result
  }
  reset() {
    if (this.region) this.g.space.water.bather = undefined
    this.region = this.home = this.trial = undefined
    this.boat = this.fast = this.started = this.auto = this.flip = false
    this.timer = this.phase = this.steer = this.index = this.blend = this.effort = this.drive = this.warning = 0
    this.chain = this.pulse = this.cycle = this.impact = 0
    this.timing = ''
    this.struck = -1
    this.result = this.plunge = undefined
    this.ship.reset()
  }
  page(where: Berth): Form {
    const sea = where === 'seaClub',
      b = this.g.pocket.book
    const sail: Trial = sea ? 'seaTime' : 'lakeTime'
    const study = (id: Trial): Choice => {
      const c = courses[id],
        best = b[id]
      return {
        title: c.name,
        detail:
          c.marks.length + ' buoys · ' + (best ? 'Best ' + elapsed(best * 0.01) : 'Gold at ' + elapsed(c.gold)),
        badge: best ? (best <= c.gold * 100 ? 'Aur' : 'Stamped') : '+' + c.pay + ' lei',
        select: () => this.leaveDock(where, id),
      }
    }
    const back: Choice = {
      title: sea ? 'Baza de pe lac' : 'La Salvamar',
      detail: sea ? 'Find the lagoon slalom' : 'Find the sea regatta and swimming school',
      badge: 'GPS',
      select: () => this.l.trackStation(sea ? 'lakeClub' : 'seaClub'),
    }
    return {
      issuer: sea ? 'Salvamar · Costinești' : 'B.T.T. · Sporturi nautice',
      speaker: sea ? 'Romică' : 'Corina',
      title: sea ? 'Bucurie, turism, tinerețe' : 'Bărci de agrement',
      text:
        (sea
          ? '„Ai grijă la geamanduri!” Swim, row or race round the wreck.'
          : '„În jurul bărcilor cu pânze.” Weave between the sailboats.') +
        (b.holiday ? ' Your B.T.T. pass covers the boat.' : ' Boat hire is 3 lei. The trials are free.'),
      choices: [
        {
          title: sea ? 'Până la epavă' : 'O plimbare pe lac',
          detail: 'Free rowing · W to row, A and D to turn',
          badge: b.holiday ? 'B.T.T.' : '3 lei',
          select: () => this.leaveDock(where),
        },
        study(sail),
        ...(sea ? [study('swimTime')] : []),
        back,
        {
          title: 'Programul taberei',
          detail: 'Back to the summer programme',
          select: () => this.l.show('holiday'),
        },
      ],
    }
  }
  private leaveDock(where: Berth, trial?: Trial) {
    const { g, l } = this,
      at = stations[where]
    if (
      l.panel !== where ||
      distance(g.hero, at) > 4.47 ||
      g.state.stars ||
      g.transfer ||
      g.state.driving ||
      this.active
    )
      return
    if (trial && courses[trial].ticket !== where) return
    g.pocket.refresh()
    if (!trial && !g.pocket.book.holiday && !g.pocket.post('Barcă cu rame', -3))
      return l.error('Boat hire is 3 lei. The trials are free.')
    l.close()
    const region = where === 'seaClub' ? 'sea' : 'lake'
    this.begin(region, trial !== 'swimTime', { x: g.hero.x, z: g.hero.z, yaw: g.hero.yaw }, trial)
    this.launch()
    g.save(g.state)
  }
  private launch() {
    const g = this.g
    const p = this.course?.start ?? berth[this.region!]
    g.hero.place(p)
    Object.assign(g.state.hero, p)
    g.viewYaw = p.yaw
    g.pitch = 0.173
    g.orbit = 0
    this.timer = this.phase = this.effort = this.index = this.drive = this.steer = 0
    this.started = this.flip = this.fast = false
    this.chain = this.pulse = this.cycle = this.impact = 0
    this.struck = -1
    this.timing = ''
    this.blend = 1
    g.sound(this.boat ? 'pushboat' : 'buoy', g.hero)
    if (this.trial) g.notice('Follow the buoys   /   E for steering help', 2.4)
  }
  private begin(region: Waterway, boat: boolean, home: Pose, trial?: Trial) {
    this.reset()
    this.region = region
    this.boat = boat
    this.home = home
    this.trial = trial
    this.g.action.ground()
    this.g.space.water.bather = this.g.hero
    this.g.waypoint = null
  }
  /** Enter while walking without a kiosk, a fade, or a button press. */
  private crossSand() {
    const g = this.g,
      a = g.hero
    if (
      a.x < 844 ||
      a.z < 638 ||
      g.state.upstairs ||
      g.transfer ||
      g.state.driving ||
      !a.active ||
      a.down ||
      a.fall ||
      g.action.airborne ||
      g.night.active ||
      g.plan.ride ||
      g.plan.restricted ||
      this.l.active ||
      this.l.plate >= 0
    )
      return
    const region = swimmerAt(a)
    if (!region || channelDepth(a, region === 'sea') < 0.82) return
    const p = g.safeFooting(a)
    if (distance(p, a) > 11) return
    this.begin(region, false, { x: p.x, z: p.z, yaw: a.yaw })
    this.drive = a.speed
    this.effort = clamp(a.speed / 3.05, 0, 1)
    g.notice('WASD   /   Swim   ·   Shift   /   Crawl   ·   X   /   Shore', 3.2)
  }
  /** Out at sea without the swim, with the beach behind. */
  visit() {
    const { x, z } = stations.seaClub
    this.begin('sea', false, { x, z, yaw: 0 })
    this.blend = 1
  }
  /** Back into the boat that waited by the wreck. */
  embark() {
    this.boat = true
    this.phase = this.effort = this.drive = this.steer = 0
    this.flip = this.fast = false
    this.blend = 1
  }
  /** Metres under after a fall: down at once, up in his own time. */
  get under() {
    const { plunge } = this
    if (!plunge) return 0
    const t = (this.time - plunge.at) / (0.5 + 0.9 * plunge.force)
    return t < 1 ? 1.9 * plunge.force * Math.sin(Math.PI * t ** 0.7) : 0
  }
  /** Out of the wreck and into the sea beside it, `fall` metres a second. */
  surface(speed: number, fall = 0) {
    const { x, z } = this.g.hero
    this.plunge = fall > 2 ? { x, z, at: this.time, force: clamp(fall / 11, 0, 1) } : undefined
    this.boat = this.fast = this.flip = false
    this.phase = this.effort = this.steer = 0
    this.drive = speed
    this.blend = 1
    this.g.hero.immersion = 1
  }
  returnToLand() {
    if (!this.region || !this.home) return
    const g = this.g,
      home = this.home,
      boat = this.boat
    const p = g.safeFooting(home)
    this.reset()
    g.hero.place({ ...p, yaw: home.yaw })
    Object.assign(g.state.hero, p, { yaw: home.yaw })
    g.viewYaw = home.yaw
    g.pitch = 0.081
    g.orbit = 0
    g.action.ground()
    if (boat) g.sound('landboat', g.hero)
    g.save(g.state)
  }
  key(k: string) {
    if (!this.active) return
    if (k === 'KeyX') return this.returnToLand()
    if (this.ship.aboard) return this.ship.key(k)
    if (k === 'KeyE' && this.ship.board()) return
    if (k === 'KeyR' && this.trial) return this.launch()
    if (k === 'KeyJ' && this.started) {
      const which = this.cycle + Number(this.phase >= 0.89)
      if (this.struck === which || this.effort < 0.23 || this.flip) return
      this.struck = which
      this.impact = 0.52
      if (this.stroke) {
        this.chain++
        this.pulse = this.boat ? 1.09 : 0.82
        this.timing = 'Bravo!' + (this.chain > 1 ? ' ×' + this.chain : '')
      } else {
        this.chain = 0
        this.timing = this.phase < 0.48 ? 'Late' : 'Early'
      }
    }
    if (k === 'KeyE' && this.mark) {
      this.auto = !this.auto
      this.g.notice(this.auto ? 'W   /   Follow the line of buoys' : 'A D   /   Manual steering', 1.8)
    }
  }
  private finish() {
    const trial = this.trial!
    const c = courses[trial],
      g = this.g,
      p = g.pocket
    const time = Math.max(1, Math.round(this.timer * 100))
    const gold = time <= c.gold * 100
    p.refresh()
    const old = p.book[trial]
    const award = old ? 0 : c.pay
    const prize = award + (gold && (!old || old > c.gold * 100) ? 15 : 0)
    const paid = (!old || time < old) && p.post(c.name, prize, {}, { [trial]: time })
    this.returnToLand()
    this.result = {
      title: c.name,
      issuer: 'B.T.T. · ' + c.medal,
      stamp: gold ? 'Aur' : 'Bravo!',
      text:
        elapsed(time * 0.01) +
        '   /   ' +
        c.marks.length +
        ' buoys. ' +
        (paid && prize
          ? 'Prize   +' + prize + ' lei. '
          : paid
            ? 'New personal best. '
            : 'Best   ' + elapsed(p.book[trial] * 0.01) + '. ') +
        (gold ? 'Gold standard.' : 'Gold at ' + elapsed(c.gold) + ' for an extra 15 lei.'),
      choices: [
        {
          title: 'Încă o dată',
          detail: 'Return to the start',
          select: () => {
            this.l.show(c.ticket)
            this.leaveDock(c.ticket, trial)
          },
        },
        { title: 'Baza nautică', detail: 'Choose another activity', select: () => this.l.show(c.ticket) },
        { title: 'La mal', detail: 'Back to the beach', select: () => this.l.close() },
      ],
    }
    this.l.show('nauticalResult')
    g.cue('applause')
  }
  private next() {
    const c = this.course,
      p = this.mark
    if (!this.started || !c || !p || distance(this.g.hero, p) > c.radius) return false
    this.index++
    if (this.mark) {
      this.g.sound('buoy', p)
      return false
    }
    this.finish()
    this.g.sound('buoy')
    return true
  }
  private constrain(v: Point, dt: number) {
    const a = this.g.hero,
      sea = this.sea,
      boat = this.boat
    const gap = (x: number, z: number) => clearance(x, z, sea, boat)
    const d = gap(a.x, a.z)
    this.warning -= dt
    if (d > Math.max(0.34, Math.hypot(v.x, v.z) * dt + 0.12)) return
    let x = gap(a.x + 0.04, a.z) - gap(a.x - 0.04, a.z),
      z = gap(a.x, a.z + 0.04) - gap(a.x, a.z - 0.04)
    const len = Math.max(0.001, Math.hypot(x, z))
    x /= len
    z /= len
    const inward = x * v.x + z * v.z
    if (d <= 0.12 && inward < 0.12 && this.warning <= 0) {
      this.warning = 4.5
      const edge = sea && (a.x > 1270 || a.z < 639 || a.z > 1142)
      if (edge) {
        this.g.sound('lifeguard', { x: a.x + x * 9, z: a.z + z * 9 })
        this.g.notice('Salvamar   /   Turn back at the red floats', 2.45)
      } else this.g.sound('buoy', a)
    }
    const rebound = Math.max(0, Math.min(0.73, (0.103 - d) * 4) - inward)
    v.x += x * rebound
    v.z += z * rebound
  }
  step(keys: ReadonlySet<string>, dt: number) {
    if (!this.active) this.crossSand()
    if (!this.active || dt <= 0) return false
    if (this.ship.aboard) return this.ship.step(keys, dt)
    const g = this.g,
      a = g.hero
    const depth = channelDepth(a, this.sea)
    if (!this.boat && depth < 0.17) {
      this.reset()
      a.immersion = 0
      return false
    }
    if (a.fall || a.down || !a.active || g.state.driving) {
      this.reset()
      return false
    }
    this.blend = this.boat ? 1 : clamp((depth - 0.226) / 2.43, 0, 1)
    if (this.next()) return true
    const move = direction(keys, this.boat)
    const power = Math.min(1, Math.hypot(move.x, move.z))
    if (power > 0.01) this.started = true
    if (this.started) this.timer += dt
    this.fast = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && !!power
    const gate = this.auto ? this.mark : undefined
    const heading = gate ? Math.atan2(a.x - gate.x, a.z - gate.z) : 0
    let previous = this.phase
    const v = { x: 0, z: 0 }
    if (this.boat) {
      const thrust = keys.has('Space') ? 0 : move.z
      const steering = gate && thrust > 0 && !move.x ? clamp(angle(heading - a.yaw) * 2.65, -1, 1) : -move.x
      this.steer = damp(this.steer, steering, 9.3, dt)
      a.yaw = angle(a.yaw + this.steer * (1.71 - 0.088 * Math.min(6, a.speed)) * dt)
      this.effort = damp(this.effort, Math.max(Math.abs(thrust), Math.abs(this.steer) * 0.48), 5.41, dt)
      // Reverse through the same grip, including on partial strokes. The
      // mirrored phase is not a new catch on the timing bar.
      if (thrust && this.flip !== thrust < 0) {
        this.phase = previous = (1.46 - this.phase) % 1
        this.flip = thrust < 0
      }
      const cadence = (this.fast ? 1 / 1.37 : 1 / 2.05) * Math.pow(this.effort, 0.49)
      this.phase = (this.phase + dt * cadence) % 1
      const push = this.phase < 0.46 ? Math.sin((Math.PI * this.phase) / 0.46) : 0
      const pace = this.fast ? 5.2 : 3.2
      this.drive = damp(
        this.drive,
        thrust * (thrust < 0 ? 1.89 : pace) * (0.58 + 1.434 * push),
        thrust ? 1.74 : keys.has('Space') ? 4.6 : 0.93,
        dt
      )
      Object.assign(v, forward(a.yaw, this.drive))
      if (g.orbit <= 0) {
        g.viewYaw = angle(g.viewYaw + angle(a.yaw - g.viewYaw) * (1 - Math.exp(-dt * 5.48)))
        g.pitch = damp(g.pitch, 0.136, 3.54, dt)
      }
    } else {
      const swimming = power > 0.005
      const look = gate && move.z > 0 && !move.x ? heading : g.viewYaw - Math.atan2(move.x, move.z)
      this.effort = damp(this.effort, power, 5.79, dt)
      this.phase = (this.phase + dt * (this.fast ? 1 / 0.98 : (0.57 + 0.43 * power) / 1.42)) % 1
      if (swimming) a.yaw = angle(a.yaw + angle(look - a.yaw) * (1 - Math.exp(-dt * 8.15)))
      else if (g.firstPerson) a.yaw = g.viewYaw
      if (gate && swimming && g.orbit <= 0)
        g.viewYaw = angle(g.viewYaw + angle(a.yaw - g.viewYaw) * (1 - Math.exp(-dt * 5.7)))
      const pulse = 1 + 0.192 * Math.cos((this.phase - 0.312) * tau * (this.fast ? 2 : 1))
      const pace = this.fast ? 2.66 : 1.68
      this.drive = damp(this.drive, (1 - this.blend) * 3.04 * power + this.blend * pace * pulse * power, 4.27, dt)
      Object.assign(v, forward(a.yaw, this.drive))
    }
    if (this.phase < previous) this.cycle++
    if (this.phase > 0.16 && this.cycle !== this.struck) this.chain = 0
    this.impact = Math.max(0, this.impact - dt)
    this.pulse = Math.max(0, this.pulse - dt)
    // Assistance follows the middle of the course at a measured pace.
    // A good catch can make up that pace. Steering remains independent.
    const pace =
      (this.auto ? 0.838 : 1) * (1 + Math.min(1, this.pulse * 1.72) * (0.25 + 0.015 * Math.min(6, this.chain)))
    v.x *= pace
    v.z *= pace
    this.constrain(v, dt)
    // Resolve the tangent at the hull before Planck handles contact with
    // the shore. A scrape must retain sideways travel instead of wedging.
    a.seek(v.x, v.z, 800, dt)
    a.immersion = this.boat ? 0 : damp(a.immersion, this.blend, 15, dt)
    return true
  }
}
