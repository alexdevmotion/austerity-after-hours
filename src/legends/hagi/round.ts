import { clamp } from '../../world.ts'
import { Attempt, runUp, type Kicker, type Verdict } from './attempt.ts'
import { advance, Ball, half } from './ball.ts'
import type { Nerve } from './keeper.ts'
import type { Topic, Voice } from './lines.ts'
import { meter, release, solve, solveLob, strike, sweet, type Launch, type Shape, type Target } from './strike.ts'

/** What a view or a speaker may want to react to. */
export interface Cue {
  id: number
  kind: string
  power: number
  x: number
  z: number
}
export type Phase = 'meet' | 'demo' | 'aim' | 'run' | 'after' | 'replay' | 'guest' | 'done'
export interface Spot {
  x: number
  z: number
  men: number
  nerve: Nerve
  /** Half width of the clean band on the meter. */
  band: number
  /** Metres of the flight drawn ahead of the ball. */
  hint: number
}
/** Rising: further out, a taller wall, a wider awake keeper, less help. */
export const spots: readonly Spot[] = [
  { x: 2.2, z: -17.8, men: 3, nerve: { react: 0.34, dive: 4.4, eye: 0.05 }, band: 0.115, hint: 17 },
  { x: -6.6, z: -19.4, men: 4, nerve: { react: 0.34, dive: 4.4, eye: 0.08 }, band: 0.1, hint: 14 },
  { x: 8, z: -21.6, men: 4, nerve: { react: 0.34, dive: 4.35, eye: 0.1 }, band: 0.087, hint: 11.5 },
  { x: -2.8, z: -24, men: 5, nerve: { react: 0.34, dive: 4.35, eye: 0.12 }, band: 0.076, hint: 9.5 },
  { x: 10.5, z: -24.4, men: 5, nerve: { react: 0.34, dive: 4.35, eye: 0.14 }, band: 0.067, hint: 8 },
]
/** Out by the left touchline, where everybody crosses. */
export const lobSpot: Spot = {
  x: 23.5,
  z: -32.5,
  men: 0,
  nerve: { react: 0.53, dive: 4, eye: 1 },
  band: 0.085,
  hint: 15,
}
export const lobBalls = 3
export const reach = { x: 4.9, low: 0.12, high: 3.2 } as const
export const points = { goal: 10, corner: 5, under: 5 } as const
export const worth = (v: Verdict) =>
  v.outcome === 'goal' ? points.goal + (v.corner ? points.corner : 0) + (v.under ? points.under : 0) : 0
export const pathMax = 64
const afterTime = 2.1
const replayRate = 0.3

/** Deterministic dice: the same round and kick always fall the same way. */
export function dice(seed: number, n: number) {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(n + 0x7f4a7c15, 0xc2b2ae35)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h ^= h >>> 13
  return ((Math.imul(h, 0x297a2d39) ^ (h >>> 16)) >>> 0) / 4294967296
}

/** His repertoire: where, and with which part of the left boot. */
type Idea = readonly [x: number, y: number, bend: number, loft: number]
function ideas(cover: number): readonly Idea[] {
  const near = Math.sign(cover)
  return [
    [near * 3.2, 2.05, near > 0 ? -0.2 : 0.75, 0.85],
    [near * -3.25, 1.75, near > 0 ? 0.9 : -0.6, 0.05],
    [near * 2.95, 2.0, near > 0 ? -0.75 : 1, 0.6],
    [near * -3.3, 0.55, near > 0 ? 0.5 : -0.4, -0.55],
    [near * 3.1, 1.9, near > 0 ? 0.35 : 0.95, 0.95],
  ]
}
export type Sticks = { x: number; y: number; bend: number; loft: number }
export type Hold = 'open' | 'held'

/** A duel of five free kicks each, or three tries at the long lob. The
 * class holds the whole game and touches nothing outside itself. */
export class Round {
  phase: Phase = 'meet'
  /** Seconds in this phase, and since the round began. */
  clock = 0
  time = 0
  kick = 0
  readonly attempt = new Attempt()
  kicker: Kicker = 'hagi'
  readonly aim: Target = { x: 0, y: 1.4 }
  readonly shape: Shape = { bend: 0, loft: 0 }
  readonly ilie: number[] = []
  readonly hagi: number[] = []
  readonly verdicts: Verdict[] = []
  /** Seconds the power key has been down, −1 when it is up. */
  held = -1
  planned: Launch = { yaw: 0, pitch: 0.2, speed: 25 }
  /** The drawn part of the flight, x y z each. */
  readonly path = new Float32Array(pathMax * 3)
  pathCount = 0
  /** The drawn flight runs into the wall, or would if they jumped. */
  blocked = false
  tight = false
  last?: { verdict: Verdict; points: number; kicker: Kicker; clean: boolean }
  clean = false
  over = false
  won = false
  /** 1 while the crowd is on its feet, and which way they feel about it. */
  roar = 0
  sigh = 0
  /** Slow clapping before a kick. */
  tension = 0
  readonly cues: Cue[] = []
  private cueId = 0
  private armed = false
  private guess = 0
  private roll = 0
  private replayed = false
  private readonly probe = new Ball()
  private speedX = 0
  private speedY = 0

  constructor(
    readonly mode: 'round' | 'lob',
    readonly voice: Voice,
    readonly seed: number,
    /** Skips the introduction on an instant retry. */
    quick = false,
    /** Hagi warms to a rival who has beaten him before. */
    readonly form = 0
  ) {
    this.attempt.onHit = (kind, power, x, z) => this.hit(kind, power, x, z)
    this.roll = 0
    if (mode === 'lob') {
      this.kicker = 'ilie'
      this.set()
      if (!quick) voice.say('lob')
      this.enter(quick ? 'aim' : 'meet')
      return
    }
    this.set()
    if (quick) {
      this.kicker = 'ilie'
      this.set()
      this.enter('aim')
    } else {
      voice.say('hello', 'Hagi', form ? 2 : seed % 2)
      this.enter('meet')
    }
  }
  get spot(): Spot {
    return this.mode === 'lob' ? lobSpot : spots[Math.min(this.kick, spots.length - 1)]
  }
  get sudden() {
    return this.mode === 'round' && this.kick >= spots.length
  }
  get cover() {
    return this.spot.x < 0 ? -half : half
  }
  get power() {
    return this.held < 0 ? 0 : meter(this.held)
  }
  get charging() {
    return this.held >= 0
  }
  /** Ilie's part of the bill. */
  get total() {
    return { ilie: this.ilie.reduce((a, b) => a + b, 0), hagi: this.hagi.reduce((a, b) => a + b, 0) }
  }
  /** Can be cut short with the strike key. */
  get skippable() {
    return (
      this.phase === 'meet' ||
      this.phase === 'demo' ||
      this.phase === 'guest' ||
      this.phase === 'replay' ||
      (this.phase === 'after' && this.clock > 0.7)
    )
  }
  cue(kind: string, power = 1, x = this.attempt.ball.x, z = this.attempt.ball.z) {
    this.cues.push({ id: ++this.cueId, kind, power, x, z })
    if (this.cues.length > 24) this.cues.shift()
  }
  private hit(kind: string, power: number, x: number, z: number) {
    if (this.phase === 'replay' && kind === 'jump') return
    this.cue(kind, power, x, z)
  }
  private enter(phase: Phase) {
    this.phase = phase
    this.clock = 0
    this.armed = false
    if (phase === 'aim') this.held = -1
  }
  /** Ball, wall and keeper for whoever is next. */
  private set() {
    const s = this.spot
    this.replayed = false
    this.last = undefined
    const lob = this.mode === 'lob'
    this.guess = lob ? 1.5 : -Math.sign(this.cover) * 0.5
    this.attempt.ready(s, s.men, this.cover, this.guess, lob ? -6.9 : -0.55)
    if (lob) {
      this.aim.x = 1.2
      this.aim.y = 1.5
      this.shape.loft = 0
      this.shape.bend = 0
    } else {
      this.aim.x = clamp(this.aim.x, -3, 3)
      this.aim.y = 1.5
      this.shape.loft = 0
      this.shape.bend = 0
    }
    this.planned = { yaw: Math.atan2(this.aim.x - s.x, -s.z), pitch: 0.2, speed: 25 }
    this.tension = 0
  }
  /** Mouse or stick while aiming moves the mark; while the key is held it
   * moves the boot around the ball. */
  look(yaw: number, pitch: number) {
    if (this.phase !== 'aim') return
    if (this.charging) {
      this.shape.bend = clamp(this.shape.bend - yaw * 2.1, -1, 1)
      this.shape.loft = clamp(this.shape.loft - pitch * 2.3, -1, 1)
    } else {
      this.aim.x = clamp(this.aim.x + yaw * 6.2, -reach.x, reach.x)
      this.aim.y = clamp(this.aim.y - pitch * 5, reach.low, reach.high)
    }
  }
  private steer(keys: ReadonlySet<string>, sticks: Sticks, dt: number) {
    const on = (a: string, b: string) => +(keys.has(a) || keys.has(b))
    const h = on('KeyA', 'ArrowLeft') - on('KeyD', 'ArrowRight') - sticks.x
    const v = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') - sticks.y
    const q = +keys.has('KeyE') - +keys.has('KeyQ')
    if (q) this.shape.bend = clamp(this.shape.bend + q * 1.75 * dt, -1, 1)
    if (sticks.bend || sticks.loft) {
      const ease = 1 - Math.exp(-7 * dt)
      this.shape.bend += (clamp(sticks.bend * 1.1, -1, 1) - this.shape.bend) * ease
      this.shape.loft += (clamp(-sticks.loft * 1.1, -1, 1) - this.shape.loft) * ease
    }
    if (this.charging) {
      this.speedX = this.speedY = 0
      if (h) this.shape.bend = clamp(this.shape.bend - h * 1.6 * dt, -1, 1)
      if (v) this.shape.loft = clamp(this.shape.loft + v * 1.6 * dt, -1, 1)
      return
    }
    // A tap nudges the mark, a held key sweeps the whole goal in a second.
    this.speedX = h ? clamp(this.speedX + h * 13 * dt, -5.2, 5.2) : 0
    this.speedY = v ? clamp(this.speedY + v * 9 * dt, -3.2, 3.2) : 0
    if (h && Math.abs(this.speedX) < 0.9) this.speedX = 0.9 * h
    if (v && Math.abs(this.speedY) < 0.7) this.speedY = 0.7 * v
    this.aim.x = clamp(this.aim.x + this.speedX * dt, -reach.x, reach.x)
    this.aim.y = clamp(this.aim.y + this.speedY * dt, reach.low, reach.high)
  }
  /** Launch angles for the current mark, and the first metres of flight. */
  private think() {
    const { ball, wall } = this.attempt
    if (this.mode === 'lob') solveLob(ball, this.aim, this.shape, this.planned, 3)
    else solve(ball, this.aim, this.shape, this.planned, 3)
    const p = this.probe
    p.copy(ball)
    p.frame = false
    strike(p, this.planned, this.shape)
    const s = this.spot
    let n = 0
    this.blocked = this.tight = false
    for (let i = 0; i < 260 && n < pathMax; i++) {
      const far = Math.hypot(p.x - s.x, p.z - s.z)
      if (i % (this.mode === 'lob' ? 3 : 1) === 0) {
        this.path[n * 3] = p.x
        this.path[n * 3 + 1] = p.y
        this.path[n * 3 + 2] = p.z
        n++
      }
      if (far > s.hint || p.z > 0) break
      const z = p.z
      advance(p, 1 / 60)
      for (const m of wall.men)
        if (z < m.z && p.z >= m.z && Math.abs(p.x - m.x) < 0.34) {
          this.blocked ||= p.y < 1.92
          this.tight ||= p.y < 2.36 && p.y > 0.4
        }
      if (this.blocked) break
    }
    this.pathCount = n
  }
  /** One tick. `down` is any strike key, button or finger. */
  tick(keys: ReadonlySet<string>, sticks: Sticks, down: boolean, dt: number) {
    this.time += dt
    this.clock += dt
    this.roar = Math.max(0, this.roar - dt * 0.34)
    this.sigh = Math.max(0, this.sigh - dt * 0.6)
    const a = this.attempt
    // A key held over from the last phase counts for nothing here.
    if (!down) this.armed = true
    const pressed = down && this.armed
    if (pressed && this.skippable) return this.skip()
    switch (this.phase) {
      case 'meet':
        if (this.clock > 5.4) this.skip()
        break
      case 'demo':
      case 'guest':
        this.watchHagi(dt)
        break
      case 'aim': {
        this.steer(keys, sticks, dt)
        this.think()
        this.tension = Math.min(1, this.tension + dt * (this.charging ? 0.9 : 0.12))
        // He reads the mark, a little late, and leans that way.
        if (this.mode === 'round') {
          this.guess += (this.aim.x - this.guess) * (1 - Math.exp(-1.1 * dt))
          a.keeper.shade(-Math.sign(this.cover) * 0.5 + clamp(this.guess * 0.17, -0.55, 0.55), dt)
        }
        if (this.held >= 0) {
          if (down) this.held += dt
          else this.shoot()
        } else if (pressed) {
          this.held = 0
          this.cue('press', 1)
        }
        break
      }
      case 'run':
        a.play(dt)
        this.settle()
        break
      case 'after':
        a.play(dt)
        if (this.clock > (this.last?.verdict.outcome === 'goal' ? afterTime : afterTime - 0.3)) this.next()
        break
      case 'replay':
        a.play(dt, a.t < -0.25 ? 0.8 : replayRate)
        if (a.verdict && a.t > a.settled + 0.42) this.next()
        break
      case 'done':
        break
    }
    this.voice.tick(dt)
  }
  /** Puts the foot back down without kicking. */
  lower() {
    if (!this.charging) return
    this.held = -1
    this.armed = false
  }
  private shoot() {
    const s = this.spot
    const n = this.ilie.length + (this.mode === 'lob' ? 40 : 0)
    const { launch, clean } = release(this.planned, this.power, s.band, dice(this.seed, n * 7 + 1))
    this.clean = clean
    this.held = -1
    const calm = this.mode === 'round' && Math.abs(this.shape.bend) < 0.16 && Math.abs(this.shape.loft) < 0.3
    this.begin('ilie', launch, { ...this.shape }, calm ? 0.4 + dice(this.seed, n * 7 + 2) * 6 : 0, n)
    this.enter('run')
  }
  private begin(kicker: Kicker, launch: Launch, shape: Shape, seam: number, n: number) {
    const s = this.spot
    this.kicker = kicker
    // The keeper gets to know Ilie as well.
    const sharp = this.mode === 'round' ? this.form : 0
    this.attempt.start({
      kicker,
      spot: { x: s.x, z: s.z },
      men: s.men,
      cover: this.cover,
      nerve: { ...s.nerve, react: s.nerve.react - 0.018 * sharp, dive: s.nerve.dive + 0.16 * sharp },
      keeperX: this.attempt.keeper.x,
      keeperZ: this.attempt.keeper.z,
      launch,
      shape,
      seam,
      dice: dice(this.seed, n * 7 + 3),
      jumps: dice(this.seed, n * 7 + 4) < 0.8,
      lob: this.mode === 'lob',
    })
    this.tension = 1
  }
  /** Hagi walks up, looks, and hits it. */
  private watchHagi(dt: number) {
    const a = this.attempt
    const wait = this.phase === 'demo' ? 2.5 : 1.25
    if (this.clock < wait) {
      this.tension = Math.min(1, this.tension + dt * 0.7)
      return
    }
    if (this.kicker !== 'hagi' || !this.attempt.plan || this.guest !== this.token) this.plan()
    a.play(dt)
    this.settle()
  }
  private guest = -1
  private get token() {
    return this.hagi.length * 2 + (this.phase === 'demo' ? 0 : 1)
  }
  private plan() {
    const n = 90 + this.hagi.length * 5
    const demo = this.phase === 'demo'
    this.guest = this.token
    const list = ideas(this.cover)
    const idea = demo ? list[2] : list[Math.floor(dice(this.seed, n) * list.length) % list.length]
    // Even he misses by a boot's width when the ball is wet.
    const loose = demo ? 0 : 0.68 - 0.07 * Math.min(3, this.form)
    const target = {
      x: clamp(idea[0] + (dice(this.seed, n + 1) - 0.5) * 2 * loose, -reach.x, reach.x),
      y: clamp(idea[1] + (dice(this.seed, n + 2) - 0.5) * 2 * loose, reach.low, reach.high),
    }
    const shape = { bend: idea[2], loft: idea[3] }
    const launch = solve(this.attempt.ball, target, shape)
    this.begin('hagi', launch, shape, 0, n)
    if (demo) this.attempt.plan.nerve = { ...this.spot.nerve, react: 0.36 }
  }
  private settle() {
    const { verdict } = this.attempt
    if (!verdict || this.last) return
    const score = worth(verdict)
    this.last = { verdict, points: score, kicker: this.kicker, clean: this.clean }
    const demo = this.phase === 'demo'
    const mine = this.kicker === 'ilie'
    if (!demo) {
      ;(mine ? this.ilie : this.hagi).push(score)
      if (mine) this.verdicts.push(verdict)
    }
    if (verdict.outcome === 'goal') {
      this.roar = 1
      this.cue('cheer', mine ? 1 : 0.8)
    } else {
      this.sigh = 1
      this.cue(verdict.outcome === 'save' ? 'applaud' : 'groan', 0.9)
    }
    if (this.mode === 'lob') {
      if (verdict.outcome === 'goal') this.voice.say('angle')
      else this.voice.say(verdict.outcome === 'over' ? 'lobLong' : 'lobShort')
    } else if (demo) this.voice.say('after')
    else this.voice.say(mine ? this.remark(verdict) : verdict.outcome === 'goal' ? 'scored' : 'missed')
    this.enter('after')
  }
  private remark(v: Verdict): Topic {
    if (v.outcome !== 'goal') return v.outcome
    if (v.under) return 'under'
    if (v.kiss) return 'kiss'
    if (v.corner) return 'corner'
    return v.bend > 1.5 ? 'bent' : 'goal'
  }
  skip() {
    switch (this.phase) {
      case 'meet':
        if (this.mode === 'lob') {
          this.enter('aim')
          break
        }
        this.kicker = 'hagi'
        this.voice.say('demo')
        this.enter('demo')
        break
      case 'demo':
        this.turn()
        break
      case 'guest':
        // Finish the kick in one go. The score must not depend on patience.
        if (this.guest !== this.token || this.kicker !== 'hagi') this.plan()
        for (let i = 0; i < 420 && !this.attempt.verdict; i++) this.attempt.play(1 / 60)
        this.settle()
        this.next()
        break
      case 'after':
      case 'replay':
        this.next()
        break
    }
  }
  private turn() {
    this.kicker = 'ilie'
    this.set()
    if (this.mode === 'round' && !this.sudden) this.voice.say('turn', 'Hagi', this.kick)
    this.enter('aim')
    this.cue('whistle', 0.7)
  }
  private next() {
    const l = this.last
    const mine = l?.kicker === 'ilie'
    // The film of a goal, once.
    if (this.phase === 'after' && l?.verdict.outcome === 'goal' && mine && !this.replayed) {
      this.replayed = true
      this.attempt.start(this.attempt.plan)
      this.enter('replay')
      return
    }
    if (this.mode === 'lob') {
      if (l?.verdict.outcome === 'goal' || this.ilie.length >= lobBalls)
        return this.finish(l?.verdict.outcome === 'goal')
      this.set()
      return this.enter('aim')
    }
    if (!this.hagi.length && !this.ilie.length) return this.turn()
    if (mine) {
      this.kicker = 'hagi'
      this.set()
      this.voice.say('mine')
      this.enter('guest')
      return
    }
    const { ilie, hagi } = this.total
    if (this.kick >= spots.length - 1) {
      // Three deciders at most, then Hagi shakes hands on a draw he lost.
      if (ilie !== hagi || this.kick >= spots.length + 2) return this.finish(ilie >= hagi)
      this.voice.say('level')
    }
    this.kick++
    this.turn()
  }
  private finish(won: boolean) {
    this.won = won
    this.over = true
    this.roar = won ? 1 : 0.4
    if (this.mode === 'round') this.voice.say(won ? 'won' : 'lost')
    this.enter('done')
  }
}
export { runUp, sweet }
