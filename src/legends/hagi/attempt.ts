import { advance, Ball, half, height, type Capsule, type Vec } from './ball.ts'
import { Keeper, type Nerve } from './keeper.ts'
import { strike, type Launch, type Shape } from './strike.ts'
import { Wall } from './wall.ts'

export type Kicker = 'ilie' | 'hagi'
export type Outcome = 'goal' | 'save' | 'wall' | 'post' | 'over' | 'wide' | 'short'
/** Seconds of run-up between letting go and meeting the ball. */
export const runUp = 0.72
/** What the referee wants to know about a kick. */
export interface Verdict {
  outcome: Outcome
  /** Within a ball or two of the top corner: "la păianjen". */
  corner: boolean
  under: boolean
  /** Off the frame on its way in. */
  kiss: boolean
  /** Sideways travel off the straight line, in metres. */
  bend: number
  speed: number
}
export interface Plan {
  kicker: Kicker
  spot: { x: number; z: number }
  men: number
  /** The post the wall covers, ±3.66. */
  cover: number
  nerve: Nerve
  keeperX: number
  keeperZ: number
  launch: Launch
  shape: Shape
  seam: number
  dice: number
  jumps: boolean
  lob: boolean
}
const mix = (a: number, b: number, u: number) => a + (b - a) * u
const copy = (a: Vec, b: Vec) => {
  a.x = b.x
  a.y = b.y
  a.z = b.z
}

/** One kick from the first step to the whistle. It is a pure function of its
 * plan, so the replay simply plays it again, as slowly as it likes. */
export class Attempt {
  readonly ball = new Ball()
  readonly keeper = new Keeper()
  readonly wall = new Wall()
  /** Drawn positions, between two ticks when the film runs slowly. */
  readonly shown = {
    ball: { x: 0, y: 0, z: 0 },
    hand: { x: 0, y: 0, z: 0 },
    foot: { x: 0, y: 0, z: 0 },
  }
  /** Seconds since the boot met the ball. Negative during the run-up. */
  t = -runUp
  /** The same clock, smooth in slow motion. */
  clock = -runUp
  verdict?: Verdict
  /** Seconds from the strike to the verdict. */
  settled = 0
  plan!: Plan
  struck = false
  caught = false
  private bend = 0
  private first: Capsule['kind'] | 'frame' | '' = ''
  private under = false
  private readonly was = {
    ball: { x: 0, y: 0, z: 0 },
    hand: { x: 0, y: 0, z: 0 },
    foot: { x: 0, y: 0, z: 0 },
  }
  private spare = 0
  private readonly people: Capsule[] = []
  /** Every contact as it happens, for sound and the crowd. */
  onHit?: (kind: string, speed: number, x: number, z: number) => void

  /** Put everyone in place. Aiming moves the keeper on from here. */
  ready(spot: Plan['spot'], men: number, cover: number, keeperX: number, keeperZ = -0.55) {
    this.ball.place(spot.x, spot.z)
    this.wall.build(spot, men, cover)
    this.keeper.set(keeperX, keeperZ)
    this.people.length = 0
    this.people.push(...this.wall.bodies, ...this.keeper.bodies)
    this.t = this.clock = -runUp
    this.verdict = undefined
    this.settled = this.bend = this.spare = 0
    this.struck = this.caught = this.under = false
    this.first = ''
    this.keep()
    this.show(1)
  }
  start(plan: Plan) {
    this.plan = plan
    this.ready(plan.spot, plan.men, plan.cover, plan.keeperX, plan.keeperZ)
    this.keeper.nerve = plan.nerve
  }
  private keep() {
    copy(this.was.ball, this.ball)
    copy(this.was.hand, this.keeper.hand)
    copy(this.was.foot, this.keeper.foot)
  }
  show(u: number) {
    const { was: a, shown: s } = this
    for (const [out, from, to] of [
      [s.ball, a.ball, this.ball],
      [s.hand, a.hand, this.keeper.hand],
      [s.foot, a.foot, this.keeper.foot],
    ] as const) {
      out.x = mix(from.x, to.x, u)
      out.y = mix(from.y, to.y, u)
      out.z = mix(from.z, to.z, u)
    }
  }
  /** Run `dt` seconds of real time at `rate`. Whole ticks only: the physics
   * never sees the slow motion, just the picture. */
  play(dt: number, rate = 1) {
    this.spare += rate
    while (this.spare >= 1 - 1e-9) {
      this.spare -= 1
      this.keep()
      this.step(dt)
    }
    const u = rate === 1 ? 1 : this.spare
    this.clock = rate === 1 ? this.t : this.t + (u - 1) * dt
    this.show(u)
  }
  private step(dt: number) {
    const { ball, keeper, wall, plan } = this
    this.t += dt
    if (!this.struck && this.t >= -1e-9) {
      this.struck = true
      this.t = 0
      strike(ball, plan.launch, plan.shape, plan.seam)
      this.onHit?.('kick', plan.launch.speed, ball.x, ball.z)
      if (plan.lob) keeper.chase(plan.nerve.react)
      else {
        const unseen = Math.abs(ball.x + Math.tan(plan.launch.yaw) * 9.15 - (wall.men[1]?.x ?? 99)) < 1.3
        keeper.watch(unseen ? 0.075 : 0)
        wall.react(plan.jumps)
        if (plan.jumps && plan.men) this.onHit?.('jump', 1, ball.x, ball.z)
      }
    }
    if (!this.struck) return
    if (this.caught) {
      ball.x = keeper.hand.x
      ball.y = keeper.hand.y
      ball.z = keeper.hand.z - 0.07
      keeper.time += dt
      this.judge()
      return
    }
    wall.tick(dt)
    keeper.tick(ball, plan.dice, dt)
    const before = ball.z
    advance(ball, dt, this.people)
    for (const h of ball.hits) {
      this.onHit?.(h.kind, h.speed, h.x, h.z)
      if (!this.first && (h.kind === 'body' || h.kind === 'hands' || h.kind === 'trunk')) this.first = h.kind
      if (h.kind === 'post' || h.kind === 'bar') this.first ||= 'frame'
      if (
        h.kind === 'hands' &&
        keeper.mode === 'block' &&
        h.speed < 26 &&
        Math.abs(ball.z - keeper.hand.z) < 0.5
      ) {
        this.caught = true
        keeper.hold()
        this.onHit?.('catch', h.speed, h.x, h.z)
      }
    }
    ball.hits.length = 0
    if (!this.first) {
      const line = plan.spot.x + Math.tan(plan.launch.yaw) * (ball.z - plan.spot.z)
      if (ball.z < 0) this.bend = Math.max(this.bend, Math.abs(ball.x - line) * Math.cos(plan.launch.yaw))
      const w = wall.men[0]
      if (w && before < w.z && ball.z >= w.z && ball.y < 0.62)
        this.under = wall.men.some((m) => Math.abs(m.x - ball.x) < 0.45)
    }
    this.judge()
  }
  private judge() {
    if (this.verdict) return
    const { ball: b, first, plan } = this
    let outcome: Outcome | undefined
    if (b.scored) outcome = 'goal'
    else if (this.caught) outcome = 'save'
    else {
      const gone = b.z > 0.35 && !b.net
      const back = b.vz < 0.3 || b.speed < 1.2
      if (gone || (first && back && this.t > 0.2) || this.t > (plan.lob ? 5 : 3) || (b.rolling && b.speed < 1.2)) {
        if (first === 'body') outcome = 'wall'
        else if (first === 'hands' || first === 'trunk') outcome = 'save'
        else if (first === 'frame') outcome = 'post'
        else if (gone) outcome = Math.abs(b.x) < half + 0.3 || b.y > height + 1.6 ? 'over' : 'wide'
        else outcome = 'short'
      }
    }
    if (!outcome) return
    this.verdict = {
      outcome,
      corner: outcome === 'goal' && first !== 'hands' && Math.abs(b.x) > 2.62 && b.y > 1.62,
      under: outcome === 'goal' && this.under,
      kiss: outcome === 'goal' && first === 'frame',
      bend: this.bend,
      speed: plan.launch.speed,
    }
    this.settled = this.t
  }
}
