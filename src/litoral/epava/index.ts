import { swell } from '../waters.ts'
import { angle, clamp, distance, type Pose } from '../../world.ts'
import { direction } from '../../controller/input.ts'
import type { Aquatics } from '../aquatics.ts'
import type { Form } from '../../life/counters.ts'
import { heading, toShip, toWorld, turnAboard, turnAshore } from './frame.ts'
import { allFinds, camp, extras, finds, found, notes, patrol, remarks, verdict, type Spot } from './finds.ts'
import { breach, deckAt, inboard, ladders, level, roomAt, type Room, type RoomId } from './plan.ts'
import { footing, throughBreach, Walker, type Foothold } from './walker.ts'

const rope = ladders[0]
const { hypot, abs, exp, sin, cos, round } = Math
const rungs = 'W S   /   Climb   ·   Space   /   Let go'
export type Tread = 'plate' | 'grate' | 'wood' | 'sand' | 'water' | 'rung'
export type Cue =
  | { kind: 'step'; on: Tread; loud: number }
  | { kind: 'land'; on: Tread; loud: number }
  | { kind: 'splash'; loud: number }
  | { kind: 'bell' | 'whistle' | 'shutter' | 'telegraph' | 'creak' | 'find' }
export type Leap = {
  /** Height above the sea and run-up when the feet left the plating. */
  from: number
  speed: number
  time: number
  tuck: number
  tucked: boolean
  bow: boolean
}
const tread = (under: Foothold | undefined, wading: number): Tread =>
  wading > 0.08
    ? 'water'
    : (under?.box as { kind?: string } | undefined)?.kind === 'plank' || under?.floor?.kind === 'wood'
      ? 'wood'
      : under?.floor?.kind === 'grate' || under?.floor?.kind === 'stair'
        ? 'grate'
        : under?.floor?.kind === 'sand'
          ? 'sand'
          : 'plate'

/** A visit to the wreck. The street, the sea and the beach carry on around
 * it: only the feet of the bather in charge are borrowed. Leaving always
 * ends in the water or on the sand, and a save never knows about the ship. */
export class Epava {
  private readonly sport: Aquatics
  readonly walker = new Walker()
  aboard = false
  /** The boat, tied up under the ladder until its owner comes back. */
  moored?: Pose
  room?: Room
  /** Rooms seen on this outing. */
  readonly seen = new Set<RoomId>()
  readonly cues: Cue[] = []
  leap?: Leap
  /** Seconds left of the self-timer, and the last mark with its age. */
  portrait = 0
  mark?: { value: number; at: number }
  /** Clapper of the bell: 1 when struck. */
  ringing = 0
  time = 0
  /** Open air by day brings the lifeguards. */
  private exposed = 0
  private called = 0
  private greeting = 0
  private stride = 0
  private target?: Spot
  constructor(sport: Aquatics) {
    this.sport = sport
  }
  private get g() {
    return this.sport.sim
  }
  private get book() {
    return this.g.pocket.book.epava
  }
  get count() {
    return found(this.book)
  }
  has(id: string) {
    return !!(this.book & (1 << finds.findIndex((f) => f.id === id)))
  }
  get audible(): Epava | undefined {
    return this.aboard || this.cues.length ? this : undefined
  }
  /** Below the open decks, with steel between Ilie and the sky. */
  get sheltered() {
    return this.aboard && !!this.room && this.room.zone !== 'deck'
  }
  /** Romică's launch, circling while somebody is up on deck. */
  get launch(): { x: number; z: number; yaw: number } | undefined {
    if (this.exposed < 9 || this.exposed > 62) return
    const t = (this.exposed - 9) / 53
    const turn = 1.9 + t * 3.1,
      far = 24 + 46 * abs(2 * t - 1) ** 3
    const x = 30 * cos(turn) * 1.4,
      z = far * 0.6 + 13 + 6 * sin(turn)
    const [wx, , wz] = toWorld(x, 0, z)
    const [ax, , az] = toWorld(30 * cos(turn + 0.03) * 1.4, 0, far * 0.6 + 13 + 6 * sin(turn + 0.03))
    return { x: wx, z: wz, yaw: Math.atan2(wx - ax, wz - az) }
  }
  reset() {
    this.aboard = false
    this.moored = this.room = this.leap = this.mark = this.target = undefined
    this.portrait = this.exposed = this.called = this.greeting = this.stride = this.ringing = 0
    this.seen.clear()
    this.cues.length = 0
  }

  // -- From the water ---------------------------------------------------------
  /** What a swimmer or a rower can take hold of here. */
  get approach(): 'ladder' | 'breach' | 'boat' | undefined {
    const { sport, g } = this
    if (!sport.sea || sport.trial || this.aboard) return
    const reach = sport.boat ? 4.6 : 2.5
    const [x, , z] = toShip(g.hero.x, 0.3, g.hero.z)
    if (!sport.boat && this.moored && distance(this.moored, g.hero) < 2.6) return 'boat'
    if (hypot(x - rope.x, z - rope.z) < reach) return 'ladder'
    if (z > 0 && abs(x - (breach.x0 + breach.x1) / 2) < reach * 0.8 && abs(z - 8.6) < reach) return 'breach'
    return
  }
  get invitation() {
    const at = this.approach
    return at === 'ladder'
      ? 'E|Climb the rope ladder'
      : at === 'breach'
        ? 'E|Slip in through the breach'
        : at === 'boat'
          ? 'E|Climb into the boat'
          : ''
  }
  board() {
    const at = this.approach,
      { sport, g, walker: w } = this
    if (!at) return false
    if (at === 'boat') {
      const p = this.moored!
      g.hero.place(p)
      g.viewYaw = p.yaw
      this.moored = undefined
      sport.embark()
      g.sound('pushboat', g.hero)
      return true
    }
    if (sport.boat) {
      const { x, z, yaw } = g.hero
      this.moored = { x, z, yaw }
      sport.boat = false
    }
    this.aboard = true
    this.leap = this.mark = undefined
    if (at === 'ladder') {
      w.put(rope.x, -0.4, rope.z + 0.3, 0)
      w.mount(rope, -0.35)
      g.notice(rungs, 3)
    } else {
      w.put(16, level.water - 0.6, 7.7, 0)
      w.grounded = false
      this.cues.push({ kind: 'splash', loud: 0.25 })
      g.notice('WASD   /   Wade   ·   V   /   Crouch   ·   E   /   Look closer', 3)
    }
    g.viewYaw = angle(w.yaw + heading)
    g.pitch = 0.05
    this.follow()
    return true
  }

  /** Straight to a spot aboard, in the ship's metres and her own heading. The
   * feet find the nearest floor. Scenes and tests start here, a visitor
   * comes over the side. */
  enter(x: number, y: number, z: number, yaw = 0) {
    if (!this.sport.sea) this.sport.visit()
    this.aboard = true
    this.leap = this.mark = undefined
    for (const reach of [0.2, 1]) {
      const at = footing(x, z, y + reach)
      if (!at || at.y < y - 0.4) continue
      y = at.y
      break
    }
    this.walker.put(x, y, z, yaw)
    this.room = roomAt(x, y + 0.3, z)
    this.g.viewYaw = angle(yaw + heading)
    this.follow()
  }

  // -- Aboard -----------------------------------------------------------------
  get status() {
    const n = this.count
    return {
      label: 'E. Evangelia   /   ' + (this.room?.name ?? (this.walker.ladder ? 'Pe scară' : 'În aer')),
      title: n < finds.length ? n + ' din ' + finds.length : 'Toate găsite',
      hint: this.walker.ladder ? 'W S climb   ·   Space let go' : 'Shift run   ·   Space jump   ·   V crouch',
    }
  }
  get hint() {
    const w = this.walker
    if (this.portrait > 0) return ''
    if (w.ladder) return 'W|Climb   ·   S to go down'
    if (!w.grounded) return this.leap?.bow ? (this.leap.tucked ? 'V|Open up before the water' : 'V|Tuck') : ''
    const l = w.reachable()
    if (l) {
      const up = w.y < l.y1 - 1.5
      return 'E|' + (l.id === 'rope' && !up ? 'Climb down to the sea' : up ? 'Climb the ladder' : l.name)
    }
    if (this.target) return 'E|' + this.target.verb
    if (this.dive) return 'Space|Jump from the plank   ·   V to tuck'
    return 'X|Back to the beach'
  }
  private get dive() {
    const { x, z } = this.walker
    return x > 61.4 && x < 63.6 && z > 3
  }
  private look() {
    const w = this.walker
    this.target = undefined
    if (w.ladder || !w.grounded) return
    let best = Infinity
    const face = [-sin(w.yaw), -cos(w.yaw)]
    for (const s of [...finds, ...notes] as readonly Spot[]) {
      if (abs(s.y - w.y) > 0.9) continue
      const dx = s.x - w.x,
        dz = s.z - w.z,
        d = hypot(dx, dz)
      if (d > (s.radius ?? 1.6)) continue
      const off = d < 0.5 ? 0 : 1 - (dx * face[0] + dz * face[1]) / d
      const score = d + 0.8 * off + (this.has(s.id) ? 0.4 : 0)
      if (score < best) {
        best = score
        this.target = s
      }
    }
  }
  key(k: string) {
    const w = this.walker
    if (this.portrait > 0) return
    if (k === 'KeyV' || k === 'KeyR') {
      if (this.leap) this.leap.tucked = !this.leap.tucked
      else if (w.crouched) w.stand()
      else if (w.grounded) w.crouched = true
    } else if (k === 'KeyE' || k === 'KeyJ') {
      if (w.ladder) return
      const l = w.reachable()
      if (l) {
        w.mount(l)
        this.cues.push({ kind: 'step', on: 'rung', loud: 0.6 })
      } else if (this.target) this.use(this.target)
    }
  }
  private use(s: Spot) {
    const { g } = this
    const bit = finds.findIndex((f) => f.id === s.id)
    if (s.id === 'bell') {
      this.ringing = 1
      this.cues.push({ kind: 'bell' })
      const { hour } = g.life
      if (hour > 5.4 && hour < 7.1 && !(this.book & extras.sunrise)) {
        this.keep(extras.sunrise)
        g.line(camp.sunrise)
        return this.collect(bit, false)
      }
    }
    if (s.id === 'telegraph') this.cues.push({ kind: 'telegraph' })
    if (s.id === 'camp') {
      g.line(camp.hello[this.greeting++ % camp.hello.length])
      return
    }
    if (s.id === 'portrait') {
      this.portrait = 4.2
      this.walker.vx = this.walker.vz = 0
      return
    }
    if (bit >= 0) this.collect(bit, true)
    else if (s.line) g.line(s.line)
    if (s.id === 'log') g.life.show('logbook')
  }
  private keep(bits: number, label = '', lei = 0) {
    const { pocket } = this.g
    pocket.refresh()
    return pocket.post(label, lei, {}, { epava: pocket.book.epava | bits })
  }
  private collect(i: number, speak: boolean) {
    const { g } = this,
      f = finds[i]
    if (speak && 'line' in f) g.line(f.line)
    if (this.book & (1 << i)) return
    const last = ((this.book | (1 << i)) & allFinds) === allFinds
    this.keep(1 << i, last ? 'Epava · inventar complet' : '', last ? 40 : 0)
    this.cues.push({ kind: 'find' })
    g.notice(
      last
        ? 'E. Evangelia   /   Everything found   ·   +40 lei'
        : f.title + '   /   ' + this.count + ' of ' + finds.length,
      last ? 5 : 2.6
    )
    if (last) g.cue('applause')
  }
  /** The page Ilie holds up to the light. */
  page(): Form {
    return {
      issuer: 'E. Evangelia · Ημερολόγιο γέφυρας',
      title: '15 Οκτωβρίου 1968',
      speaker: 'Ilie',
      text:
        '«Άνεμος νότιος. Ορατότης καλή. Φώτα στην ξηρά. Ο πλοίαρχος λέγει ότι είναι η Κωνστάντζα. Δεν είναι η Κωνστάντζα.» ' +
        '„Vânt de sud. Vin, bun. Lumini pe uscat. Comandantul zice că e Constanța.” Pauză. „Nu e Constanța.” ' +
        'Ilie’s Greek stops at menus: “South wind. Wine, good. Lights ashore. The captain says it’s Constanța. It isn’t Constanța.”',
      stamp: '1968',
      choices: [
        {
          title: 'Pune-l la loc',
          detail: 'Leave the page where the captain left it',
          select: () => this.g.life.close(),
        },
      ],
    }
  }

  step(keys: ReadonlySet<string>, dt: number) {
    const { g, walker: w, sport } = this
    const a = g.hero
    this.time += dt
    // Nobody listens while the sound is off.
    if (this.cues.length > 24) this.cues.splice(0, 12)
    this.ringing *= exp(-dt * 0.55)
    if (a.fall || a.down || !a.active || g.state.driving) {
      sport.reset()
      return false
    }
    const move = direction(keys)
    const yaw = g.viewYaw - heading
    if (this.portrait > 0) this.pose(dt)
    else {
      const was = w.grounded,
        y = w.y
      if (keys.has('Space') && !this.held) {
        if (w.ladder) w.release(w.ladder.id === 'rope' ? 1.6 : 0.6)
        else w.jump()
      }
      this.held = keys.has('Space')
      const run = keys.has('ShiftLeft') || keys.has('ShiftRight')
      const wx = cos(yaw) * move.x - sin(yaw) * move.z,
        wz = -sin(yaw) * move.x - cos(yaw) * move.z
      if (w.grounded && !w.ladder && (wx || wz)) this.grab(wx, wz)
      w.step(wx, wz, run && !w.crouched, move.z, dt)
      if (was && !w.grounded && !w.ladder) this.takeOff(y)
      // The hint about rungs ends with the rungs.
      if (!w.ladder && g.toast === rungs) g.toastEnd = Math.min(g.toastEnd, g.time)
      if (!w.ladder) {
        const speed = hypot(w.vx, w.vz)
        if (g.firstPerson) w.yaw = angle(yaw)
        else if (speed > 0.15 && (wx || wz))
          w.yaw = angle(w.yaw + angle(Math.atan2(-wx, -wz) - w.yaw) * (1 - exp(-dt * 12)))
      }
    }
    if (this.touchdown(dt)) return true
    this.room = roomAt(w.x, w.y + 0.3, w.z) ?? (w.ladder ? undefined : this.room)
    this.wander(dt)
    this.footsteps(dt)
    this.look()
    this.follow()
    return true
  }
  private held = false
  /** Walking up against the foot of a ladder takes hold of it. */
  private grab(wx: number, wz: number) {
    const w = this.walker
    const l = w.reachable()
    if (!l || w.y > l.y1 - 1.5 || wx * -l.nx + wz * -l.nz < 0.7) return
    if (hypot(w.x - l.x - l.nx * 0.3, w.z - l.z - l.nz * 0.3) < 0.36) w.mount(l)
  }
  private takeOff(from: number) {
    const w = this.walker
    this.leap = {
      from,
      speed: hypot(w.vx, w.vz),
      time: 0,
      tuck: 0,
      tucked: false,
      bow: w.x > 55 && from > 7,
    }
  }
  private touchdown(dt: number) {
    const { walker: w, sport, g } = this
    const [x, y, z] = toWorld(w.x, w.y, w.z)
    const surface = swell(x, z, sport.time, true)
    const { leap } = this
    if (leap) {
      leap.time += dt
      if (leap.tucked) leap.tuck += dt
    }
    if (w.ladder?.id === 'rope' && w.vy < 0 && w.y <= rope.y0 + 0.02) {
      this.swim(0)
      return true
    }
    if (w.landing) {
      const { speed, wet } = w.landing
      const on = tread(w.under, w.wading)
      if (wet) this.cues.push({ kind: 'splash', loud: clamp(speed / 9, 0.1, 1) })
      if (speed > 1.5) this.cues.push({ kind: 'land', on, loud: clamp(speed / 8, 0.15, 1) })
      if (speed > 7) {
        g.shake = Math.max(g.shake, 0.16)
        g.line('Ilie|Am coborât. Repede.')
      }
      this.leap = undefined
    }
    const out = w.overboard || throughBreach(w)
    if (out && !w.ladder && !w.grounded && y < surface - 0.35) {
      this.swim(-w.vy)
      return true
    }
    if (throughBreach(w) && inboard(w.x, w.y + 0.5, w.z) < -0.3) {
      this.swim(0)
      return true
    }
    return false
  }
  /** Hand the body back to the sea, clear of the plating. */
  private swim(fall: number) {
    const { walker: w, sport, g } = this
    let { z } = w
    const side = z < 0 ? -1 : 1
    for (let i = 0; i < 40 && inboard(w.x, 0.5, z) > -1; i++) z += side * 0.1
    const [x, , zz] = toWorld(w.x, 0, z)
    const [dx, dz] = turnAshore(w.vx, w.vz)
    const yaw = fall > 1 && hypot(dx, dz) > 0.4 ? Math.atan2(-dx, -dz) : angle(w.yaw + heading)
    this.aboard = false
    this.room = w.ladder = undefined
    g.hero.place({ x, z: zz, yaw })
    Object.assign(g.state.hero, { x, z: zz, yaw })
    g.viewYaw = angle(g.viewYaw)
    sport.surface(Math.min(2.4, hypot(dx, dz)), fall)
    this.cues.push({ kind: 'splash', loud: clamp(fall / 11, 0.12, 1) })
    if (this.leap && fall > 7) this.score(this.leap)
    this.leap = undefined
  }
  /** Height, run-up and a tuck that opens in time. The students are strict
   * about the last one. */
  private score(l: Leap) {
    const { g } = this
    if (!l.bow) return
    const bomb = l.tucked
    const tuck = bomb ? -14 : l.tuck > 0.3 ? 22 : l.tuck > 0.08 ? 8 : 0
    const value = clamp(round(34 + 2.6 * (l.from - 1) + 5.2 * Math.min(4.6, l.speed) + tuck), 10, 100)
    this.mark = { value, at: this.time }
    g.line(verdict(value, bomb))
    const best = value > g.pocket.book.leap
    g.notice(
      'Trambulina   /   ' + (value / 10).toFixed(1).replace('.', ',') + (best ? '   ·   New best' : ''),
      3.4
    )
    if (best) {
      g.pocket.refresh()
      g.pocket.post('', 0, {}, { leap: value })
    }
    if (value >= 88) g.cue('applause')
  }
  private pose(dt: number) {
    const before = this.portrait,
      w = this.walker
    this.portrait = Math.max(0, before - dt)
    w.step(0, 0, false, 0, dt)
    // Facing the compass, with the resort behind.
    const want = Math.atan2(w.x - 4.2, w.z)
    w.yaw = angle(w.yaw + angle(want - w.yaw) * (1 - exp(-dt * 7)))
    if (before > 1.3 && this.portrait <= 1.3) this.cues.push({ kind: 'shutter' })
    if (this.portrait) return
    const { g } = this
    const first = !(this.book & extras.portrait)
    if (first) this.keep(extras.portrait)
    g.notice(first ? 'Album de familie   /   One for the front page' : 'Album de familie   /   Another one', 3)
    g.line('Ilie|Pentru albumul de familie. „Tata, comandant de cursă scurtă.”')
  }
  private wander(dt: number) {
    const { g, room } = this
    if (room && !this.seen.has(room.id)) {
      this.seen.add(room.id)
      const line = remarks[room.id]
      if (line && g.lineEnd <= g.time) g.line(line)
    }
    const day = g.life.hour > 7.5 && g.life.hour < 20
    if (room?.zone === 'deck' && day) this.exposed += dt
    else if (this.exposed && this.exposed < 9) this.exposed = 0
    else if (this.exposed) this.exposed += dt
    const due = this.exposed > 15 && !this.called ? 1 : this.exposed > 33 && this.called === 1 ? 2 : 0
    if (due) {
      this.called = due
      this.cues.push({ kind: 'whistle' })
      g.line(patrol[due - 1])
    }
  }
  private footsteps(dt: number) {
    const w = this.walker
    const on = w.ladder ? 'rung' : tread(w.under, w.wading)
    const { speed } = w
    if ((!w.grounded && !w.ladder) || speed < 0.25) return
    const before = this.stride
    this.stride += (speed * dt) / (w.ladder ? 0.31 : 0.52 + 0.075 * speed)
    if (Math.floor(before) === Math.floor(this.stride)) return
    this.cues.push({ kind: 'step', on, loud: w.crouched ? 0.25 : clamp(0.3 + speed / 7, 0.3, 1) })
  }
  /** Carry the hero's body along, over water the street believes in. */
  private follow() {
    const { walker: w, g } = this
    const [x, , z] = toWorld(w.x, w.y, w.z)
    const yaw = angle(w.yaw + heading)
    g.hero.place({ x, z, yaw })
    const [dx, dz] = turnAshore(w.vx, w.vz)
    this.drift.x = dx
    this.drift.z = dz
    Object.assign(g.state.hero, { x, z, yaw })
  }
  /** World velocity in plan, for the gait. */
  readonly drift = { x: 0, z: 0 }
  /** Feet in the world, easing over steps. */
  get feet() {
    const w = this.walker
    return toWorld(w.x, w.foot, w.z)
  }
  /** Where the sign and the rope ladder are seen from a boat. */
  static readonly ladderAt = toWorld(rope.x, 0, rope.z + 0.6)
}
export { deckAt, turnAboard }
