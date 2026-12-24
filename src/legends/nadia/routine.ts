import { clamp } from '../../world.ts'
import { Balance } from './balance.ts'
import {
  arrange,
  elements,
  flights,
  levels,
  showpiece,
  type Key,
  type LevelId,
  type Move,
  type Score,
} from './elements.ts'
import { protocol, type Landing, type Mark, type Protocol, type Quality } from './marks.ts'

export type Phase = 'ready' | 'perform' | 'fall' | 'climb' | 'flight' | 'hold' | 'salute' | 'marking' | 'done'
export type Beat =
  | { type: 'cue'; quality: Quality; key: Key }
  | {
      type:
        'wrong' | 'sway' | 'spot' | 'fall' | 'remount' | 'takeoff' | 'touch' | 'step' | 'sat' | 'stuck' | 'salute'
    }
  | { type: 'marks'; protocol: Protocol }

/** Everything a figure needs to draw itself. `t` is seconds from the first
 * cue of an element, or from the start of any other movement. */
export interface Motion {
  move: Move
  t: number
  /** Seconds in a beat, so steps land on the music. */
  beat: number
  s0: number
  s1: number
  d0: 1 | -1
  d1: 1 | -1
  /** 0 is spotless, 3 is a missed element. */
  slack: number
  /** Side of the beam for a fall: 1 south, −1 north. */
  side: 1 | -1
  /** Whether the previous element flows straight into this one. */
  linked: boolean
}

const grade: Quality[] = ['curat', 'bun', 'tarziu', 'ratat']
const push = [0.22, 0.62, 1.35, 2.35]
const spirit = [0.24, 0.1, -0.16, -0.36]
export const fallTime = 2.5
export const climbTime = 2.7
export const holdTime = 2.1
const saluteTime = 2.4
const markingTime = 5.6
/** When the board stops flickering and shows the mark. */
export const settled = 1.7
/** After a ten the desk needs longer: from the board to the judges and back. */
export const confusion = { from: 2.9, to: 5.6 } as const
const slow = 0.3

/** A small seeded hash, so each attempt trembles differently but replays alike. */
const chance = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** One go on the beam, from the chalk to the marks. Runs on its own clock,
 * in seconds of music, which waits through a fall and slows in the dismount. */
export class Routine {
  readonly score: Score
  readonly balance = new Balance()
  readonly marks: Mark[]
  readonly landing: Landing = { quality: 'ratat', steps: 0, lunges: 0, sat: false }
  phase: Phase = 'ready'
  /** Seconds since the phase began. */
  since = 0
  /** Position in the music. */
  clock = 0
  /** Music seconds per real second. */
  rate = 1
  /** Confidence: 0…1, earned on the beat. */
  flow = 0.3
  /** Next element to begin, and the next cue within it. */
  index = 0
  cue = 0
  /** Judged cues of the element in progress. */
  private taken: number[] = []
  private settled = -1
  private pending?: { at: number; speed: number }
  private spots: number
  private side: 1 | -1 = 1
  private alarm = 0
  private stray = 0
  private touched?: number
  private lastPress?: { quality: Quality; at: number }
  result?: Protocol
  /** What happened on the last step, for sound, captions and the crowd. */
  readonly events: Beat[] = []

  constructor(
    readonly level: LevelId,
    readonly seed = 1,
    /** Nadia's own demonstration. She does not need the player. */
    readonly shown = false
  ) {
    this.score = arrange(level, shown ? showpiece : undefined)
    this.marks = this.score.steps.map(({ id, value }) => ({ id, value, quality: 'ratat', sway: 0, fell: 0 }))
    this.spots = level === 'antrenament' ? 3 : 0
    this.balance.reset(chance(seed) > 0.5 ? 1 : -1)
  }
  get step() {
    return this.score.steps[this.index]
  }
  private get plan() {
    return levels[this.level]
  }
  /** The cue the ring is closing on. */
  get next() {
    if (this.phase === 'flight' || (this.phase === 'hold' && this.touched !== undefined))
      return {
        key: 'Space' as Key,
        name: 'ATERIZARE',
        en: 'Landing, soft knees',
        left: this.untilTouch(),
        kind: 'tap' as const,
        first: true,
      }
    if (this.phase !== 'perform') return
    const step = this.step
    const cue = step?.cues[this.cue]
    if (!cue) return
    const e = elements[step.id]
    return { key: e.key, name: e.name, en: e.en, left: cue.at - this.clock, kind: cue.kind, first: this.cue === 0 }
  }
  /** True while a held key is part of the element. */
  get holding() {
    const cue = this.phase === 'perform' && this.step?.cues[this.cue]
    return !!cue && cue.kind === 'release'
  }
  /** Where the gymnast is along the beam, in metres from its middle. */
  get place() {
    const m = this.motion
    const e = m.move in elements ? elements[m.move as keyof typeof elements] : undefined
    if (!e) return m.move === 'climb' ? m.s1 : m.s0
    const span = e.before + (flights[m.move as keyof typeof elements] ?? e.after)
    const u = clamp((m.t + e.before) / span, 0, 1)
    return m.s0 + (m.s1 - m.s0) * u * u * (3 - 2 * u)
  }
  /** 0…1 through the music, for the piano and the crowd. */
  get progress() {
    const { steps } = this.score
    return clamp(this.clock / steps[steps.length - 1].to, 0, 1)
  }
  private untilTouch() {
    if (this.touched !== undefined) return -this.touched
    const step = this.score.steps[this.score.steps.length - 1]
    return (step.to - this.clock) / Math.max(this.rate, 0.45)
  }
  private slack(i: number) {
    return i <= this.settled ? grade.indexOf(this.marks[i].quality) : Math.max(0, ...this.taken)
  }
  get motion(): Motion {
    const { steps, beat } = this.score
    const i = this.index
    const step = steps[i] ?? steps[steps.length - 1]
    const common = { beat, side: this.side, linked: false, slack: 0 }
    const still = { ...common, s0: step.s0, s1: step.s0, d0: step.d0, d1: step.d0 }
    const last = steps[steps.length - 1]
    const landed = { ...common, s0: last.s1, s1: last.s1, d0: last.d1, d1: last.d1 }
    switch (this.phase) {
      case 'ready':
        return { ...still, move: 'wait', t: this.since }
      case 'fall': {
        const at = this.fellAt
        return { ...common, ...at, move: 'fall', t: this.since }
      }
      case 'climb':
        return { ...still, move: 'climb', t: this.since }
      case 'hold':
        return { ...landed, move: 'land', t: this.since, slack: grade.indexOf(this.landing.quality) }
      case 'salute':
      case 'marking':
      case 'done':
        return { ...landed, move: 'salute', t: this.phase === 'salute' ? this.since : this.since + saluteTime }
    }
    const on = this.phase === 'flight' || this.clock >= this.begins(i)
    if (on) {
      const { id, s0, s1, d0, d1, cues } = step
      const linked = i > 0 && !!elements[steps[i - 1].id].linked && !this.broken
      return { ...common, move: id, t: this.clock - cues[0].at, s0, s1, d0, d1, linked, slack: this.slack(i) }
    }
    if (i === 0) return { ...still, move: 'wait', t: this.since }
    const before = steps[i - 1]
    if (this.clock < before.to && !this.broken) {
      const { id, s0, s1, d0, d1, cues } = before
      return {
        ...common,
        move: id,
        t: this.clock - cues[0].at,
        s0,
        s1,
        d0,
        d1,
        slack: this.slack(i - 1),
        linked: false,
      }
    }
    return { ...still, move: 'stand', t: this.clock - before.to }
  }
  private fellAt = { s0: 0, s1: 0, d0: 1 as 1 | -1, d1: 1 as 1 | -1 }
  /** Set after a fall: the next element starts from a standstill. */
  private broken = false
  private begins(i: number) {
    const step = this.score.steps[i]
    if (!step) return Infinity
    // After a fall a linked element needs its own swing of the arms.
    return this.broken && step.id === 'salto' ? step.cues[0].at - 1 : step.from
  }
  private airborne() {
    const { steps } = this.score
    for (let i = Math.max(0, this.index - 1); i <= this.index && i < steps.length; i++) {
      const air = elements[steps[i].id].air
      if (!air || (this.broken && i < this.index)) continue
      const t = this.clock - steps[i].cues[0].at
      const linked = elements[steps[i].id].linked
      if (t >= air[0] && (linked ? this.clock < steps[i].to : t < air[1])) return true
    }
    return false
  }
  private enter(phase: Phase) {
    this.phase = phase
    this.since = 0
  }
  start() {
    if (this.phase === 'ready') this.enter('perform')
  }

  press(key: Key) {
    if (this.phase === 'ready') return this.start()
    if (this.phase === 'flight' || this.phase === 'hold') return this.absorb(key)
    if (this.phase !== 'perform') return
    const cue = this.step?.cues[this.cue]
    if (!cue || cue.kind === 'release') return
    const late = Math.abs(this.clock - cue.at)
    if (late > this.plan.window[2]) {
      // Mashing the keys is a good way to meet the mat.
      if (this.stray > 0 || this.airborne() || cue.at - this.clock > 2) return
      this.stray = 0.3
      this.balance.shove(0.16 * (this.balance.lean < 0 ? -1 : 1))
      return
    }
    if (key !== elements[this.step.id].key) {
      this.balance.shove(0.22 * (this.balance.lean < 0 ? -1 : 1))
      this.events.push({ type: 'wrong' })
      return
    }
    this.judge(this.quality(late), key)
  }
  release(key: Key) {
    if (this.phase !== 'perform') return
    const step = this.step
    const cue = step?.cues[this.cue]
    if (cue?.kind !== 'release' || key !== elements[step.id].key) return
    this.judge(this.quality(Math.abs(this.clock - cue.at)), key)
  }
  /** Whatever key the card is asking for: a click, or a tap on the card. */
  act(down: boolean) {
    const next = this.next
    if (this.phase === 'ready') return down ? this.start() : undefined
    if (!next) return
    if (down) this.press(next.key)
    else this.release(next.key)
  }
  private quality(late: number): Quality {
    const [clean, good, poor] = this.plan.window
    return late <= clean ? 'curat' : late <= good ? 'bun' : late <= poor ? 'tarziu' : 'ratat'
  }
  private judge(quality: Quality, key: Key) {
    const step = this.step
    this.taken.push(grade.indexOf(quality))
    this.events.push({ type: 'cue', quality, key })
    this.cue++
    if (this.cue < step.cues.length) return
    const worst = Math.max(...this.taken)
    const mean = this.taken.reduce((a, b) => a + b, 0) / this.taken.length
    const n = Math.round((worst + mean) / 2)
    const mark = this.marks[this.index]
    mark.quality = grade[n]
    this.flow = clamp(this.flow + spirit[n], 0, 1)
    const e = elements[step.id]
    const way = chance(this.seed * 31 + this.index * 7) > 0.5 ? 1 : -1
    const air = e.air && !e.linked ? step.cues[0].at + e.air[1] : step.cues[this.cue - 1].at + 0.3
    this.pending = { at: air, speed: way * this.balance.sign * e.shove * push[n] * (0.7 + this.plan.tip * 0.13) }
    this.settled = this.index
    this.taken = []
    if (flights[step.id]) {
      // The knees are asked for on the way down.
      if (this.clock < step.cues[0].at) this.takeoff = true
      else this.leave()
      return
    }
    this.index++
    this.cue = 0
    this.broken = false
  }
  private takeoff = false
  private leave() {
    this.takeoff = false
    this.enter('flight')
    this.events.push({ type: 'takeoff' })
  }
  private absorb(key: Key) {
    if (this.lastPress || key !== 'Space') return
    const left = this.untilTouch()
    if (left > 0.55) return
    const [clean, good, poor] = this.plan.window
    const late = Math.abs(left)
    const quality: Quality =
      late <= clean * 1.3 ? 'curat' : late <= good * 1.3 ? 'bun' : late <= poor * 1.3 ? 'tarziu' : 'ratat'
    this.lastPress = { quality, at: left }
    this.events.push({ type: 'cue', quality, key })
    if (this.phase === 'hold') this.settleLanding()
  }
  private settleLanding() {
    if (this.touched === undefined) return
    this.touched = undefined
    const q = this.lastPress?.quality ?? 'ratat'
    this.landing.quality = q
    const taken = grade.indexOf(q) + 0.6 * grade.indexOf(this.marks[this.marks.length - 1].quality)
    if (taken > 4.1) {
      this.landing.sat = true
      this.events.push({ type: 'sat' })
      return
    }
    const way = chance(this.seed * 17 + 5) > 0.5 ? 1 : -1
    this.balance.shove(way * (0.17 + 0.24 * taken))
  }

  update(dt: number, lean = 0) {
    this.events.length = 0
    this.since += dt
    this.stray -= dt
    this.alarm -= dt
    if (this.shown) this.perform()
    const push = this.shown ? this.steady() : clamp(lean, -1, 1)
    switch (this.phase) {
      case 'perform':
        this.clock += dt
        this.play(dt, push)
        break
      case 'fall':
        if (this.since >= fallTime) this.afterFall()
        break
      case 'climb':
        this.balance.gather(dt)
        if (this.since >= climbTime) {
          this.enter('perform')
          this.events.push({ type: 'remount' })
        }
        break
      case 'flight':
        this.fly(dt)
        break
      case 'hold':
        this.stick(dt, push)
        break
      case 'salute':
        this.balance.gather(dt)
        if (this.since >= saluteTime) {
          this.result = protocol(this.level, this.marks, this.landing)
          this.enter('marking')
          this.events.push({ type: 'marks', protocol: this.result })
        }
        break
      case 'marking':
        if (this.since >= markingTime + (this.baffled ? 3.3 : 0)) this.enter('done')
    }
  }
  /** A perfect mark on a board that cannot show it. */
  get baffled() {
    return !this.shown && this.result?.total === 10000
  }
  /** A steady hand for the demonstration, also what the tests play with. */
  steady() {
    return clamp(-(this.balance.lean * 9 + this.balance.spin * 3.4), -1, 1)
  }
  private perform() {
    const next = this.next
    if (this.phase === 'ready' && this.since > 1.6) this.start()
    if (!next || next.left > 1 / 120) return
    if (next.kind === 'release') this.release(next.key)
    else this.press(next.key)
  }
  private play(dt: number, push: number) {
    const { balance, plan } = this
    const step = this.step
    const late = plan.window[2]
    const cue = step?.cues[this.cue]
    if (this.takeoff && this.clock >= step.cues[0].at) return this.leave()
    if (cue && this.clock > cue.at + late) {
      this.judge('ratat', elements[step.id].key)
      if (this.phase !== 'perform') return
    }
    if (this.pending && this.clock >= this.pending.at) {
      balance.shove(this.pending.speed)
      this.pending = undefined
    }
    if (this.airborne() || this.clock < this.score.steps[0].cues[0].at) balance.gather(dt)
    else balance.step(dt, push, plan.tip, plan.tremble, this.flow)
    const lean = Math.abs(balance.lean)
    // After a fall, whatever happens next is held against the next element.
    const on = this.broken || this.clock >= this.begins(this.index) ? this.index : Math.max(0, this.index - 1)
    this.marks[on].sway = Math.max(this.marks[on].sway, lean)
    if (lean > 0.24 && this.alarm <= 0) {
      this.alarm = 3.2
      this.events.push({ type: 'sway' })
    }
    if (lean > 0.33 && this.spots > 0) {
      this.spots--
      balance.spin = -Math.sign(balance.lean) * 1.15
      this.events.push({ type: 'spot' })
    }
    if (balance.lost) this.topple(on)
  }
  private topple(on: number) {
    const m = this.motion
    const s = this.place
    this.side = this.balance.lean > 0 ? 1 : -1
    const facing = m.t > 0.35 ? m.d1 : m.d0
    this.fellAt = { s0: s, s1: s, d0: facing, d1: facing }
    const mark = this.marks[on]
    mark.fell++
    this.flow = Math.max(0, this.flow - 0.2)
    this.pending = undefined
    // Half an element is no element. The judges have already moved on.
    if (on === this.index && !flights[this.step.id]) {
      mark.quality = 'ratat'
      this.settled = this.index
      this.index++
    }
    this.taken = []
    this.cue = 0
    this.broken = true
    this.enter('fall')
    this.events.push({ type: 'fall' })
  }
  private afterFall() {
    this.balance.reset(this.balance.sign)
    const last = this.score.steps.length - 1
    if (this.index === last && this.marks[last].fell > 1) {
      // Twice off the end without a dismount. The committee has a bus to catch.
      this.landing.sat = true
      this.enter('salute')
      this.events.push({ type: 'salute' })
      return
    }
    const bar = this.score.beat * 3
    const begins = this.begins(this.index)
    this.clock = Math.min(this.clock, Math.floor((begins - 0.9) / bar) * bar)
    if (begins - this.clock > bar + 0.9) this.clock = Math.floor((begins - 0.9) / bar) * bar
    this.enter('climb')
  }
  private fly(dt: number) {
    const step = this.step
    const span = step.to - step.cues[0].at
    const u = clamp((this.clock - step.cues[0].at) / span, 0, 1)
    // Ease into slow motion past the take-off and out of it for the landing.
    const ease = (x: number) => x * x * (3 - 2 * x)
    const target = 1 - (1 - slow) * ease(clamp(u / 0.2, 0, 1)) * (1 - 0.45 * ease(clamp((u - 0.7) / 0.3, 0, 1)))
    this.rate = target
    this.clock += dt * this.rate
    this.balance.gather(dt)
    if (this.clock < step.to) return
    this.clock = step.to
    this.rate = 1
    this.balance.reset(this.balance.sign)
    this.touched = 0
    this.enter('hold')
    this.events.push({ type: 'touch' })
    if (this.lastPress) this.settleLanding()
  }
  private stick(dt: number, push: number) {
    const { landing, balance } = this
    if (this.touched !== undefined) {
      this.touched += dt
      if (this.touched > this.plan.window[2] * 1.3) this.settleLanding()
    }
    if (landing.sat) balance.gather(dt)
    else {
      balance.step(dt, push, 2.1, 0.1, this.flow)
      const lean = Math.abs(balance.lean)
      if (lean > 0.2 && this.alarm <= 0) {
        // A step catches the weight. How large depends on how fast it was going.
        const large = Math.abs(balance.spin) > 0.75
        if (large) landing.lunges++
        else landing.steps++
        this.alarm = 0.6
        balance.lean *= 0.4
        balance.spin *= -0.15
        this.events.push({ type: 'step' })
      }
    }
    if (this.since < holdTime) return
    if (!landing.sat && !landing.steps && !landing.lunges && landing.quality !== 'ratat')
      this.events.push({ type: 'stuck' })
    this.enter('salute')
    this.events.push({ type: 'salute' })
  }
}
