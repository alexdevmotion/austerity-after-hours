import type { Simulation } from '../simulation.ts'
import { clamp, distance } from '../world.ts'
import type { Archive } from './archive.ts'
import { booth, coda, projector, tapes } from './districts.ts'

type Reel = Pick<typeof coda, 'label' | 'n' | 'transcript' | 'voice'>

/** The projector runs in the street simulation. A passing vehicle can still
 * interrupt a screening. Watching and owning a reel are separate actions. */
export class Cinema {
  private start = -1000
  private lockedAt = -1000
  private centred = 0
  private selected?: Reel
  active?: Reel
  watching = false
  offset = 0
  audio?: number
  constructor(
    private readonly g: Simulation,
    private readonly archive: Archive
  ) {}
  get tuning() {
    return this.watching && this.lockedAt < this.start
  }
  get age() {
    return this.g.time - this.start
  }
  get progress() {
    return this.tuning ? -1 : this.g.time - this.lockedAt
  }
  get bonus() {
    return this.archive.complete && this.archive.radio
  }
  get atBooth() {
    const g = this.g
    return !g.state.driving && !g.state.upstairs && !g.transfer && distance(g.player, projector) < 2.65
  }
  get pinned() {
    return this.g.waypoint === booth
  }
  get prompt() {
    if (!this.atBooth || this.g.plan.restricted || this.g.state.stars || this.watching) return ''
    return !this.archive.found
      ? 'E|Cinema Popular  ·  Bring a tape'
      : this.active
        ? 'E|Select another reel'
        : 'E|Cinema Popular  ·  Start the projector'
  }
  private get reels() {
    const list: Reel[] = tapes.filter((t) => this.archive.done.has(t.id))
    if (this.bonus) list.push(coda)
    return list
  }
  pin(number?: number) {
    const g = this.g
    if (!this.archive.found || g.plan.restricted || g.plan.ride) return
    this.selected = this.reels.find((reel) => number === reel.n)
    g.plan.track(null)
    g.waypoint = booth
  }
  interact() {
    const g = this.g
    if (!this.atBooth || g.plan.restricted || g.state.stars || g.plan.ride || g.transfer || this.tuning)
      return false
    const list = this.reels
    if (!list.length) {
      g.notice('Find a lost VHS first  /  M then V for clues', 4)
      return true
    }
    const i = list.findIndex((t) => t.n === this.active?.n)
    const next =
      (this.pinned ? this.selected : undefined) ??
      (i >= 0 ? list[(i + 1) % list.length] : this.bonus ? coda : (g.plan.lastTape ?? list[0]))
    this.selected = undefined
    const ready = this.active && !this.tuning
    this.active = next
    g.plan.track(null)
    g.lineEnd = g.toastEnd = 0
    g.action.ground()
    g.viewYaw = projector.yaw
    g.pitch = -0.32
    this.watching = true
    this.start = g.time
    this.centred = 0
    this.offset = ready ? 0 : next.n % 2 ? -4 : 4
    this.lockedAt = ready ? g.time : this.start - 1
    if (ready) this.start -= 1.5
    this.audio = ready ? next.n : 0
    g.cue('tune')
    return true
  }
  adjust(by: number) {
    if (!this.tuning) return
    this.offset = clamp(this.offset + by, -6, 6)
    this.centred = 0
    this.g.cue(this.offset === 0 ? 'ping' : 'tune')
  }
  leave(clear = false) {
    if (this.tuning || clear) this.active = undefined
    if (this.watching) this.audio = 0
    this.watching = false
  }
  update(dt: number) {
    if (!this.active) return
    const g = this.g
    if (!this.atBooth || g.hero.down || g.hero.fall || g.state.stars || g.plan.restricted || g.plan.ride) {
      this.leave(distance(g.player, projector) > 108)
      return
    }
    if (!this.watching) return
    if (this.tuning) {
      if (this.offset !== 0 || this.age < 1.38) return
      this.centred += dt
      if (this.centred < 0.35) return
      this.lockedAt = g.time
      this.audio = this.active.n
      g.cue('mission')
    }
    if (this.active.n === coda.n && this.progress >= 10.8 && this.archive.discover('anexa-zero')) {
      g.notice('Anexa zero  /  Look for the lit windows on state screens.', 7)
      g.cue('stamp')
    }
    if (this.progress >= 14.3) this.leave()
  }
}
