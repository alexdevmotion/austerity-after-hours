/** Sixteen bars of 4/4 at 128 BPM. The first eight beats introduce the
 * four steps. Each later pattern strikes the large downbeat and fluid
 * double steps in between. All timing is relative to the audio transport. */
export const stepTime = 60 / 128
export const steps = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'] as const
const patterns = ['L.U.R.D.', 'R.D.L.U.', 'LR.DU.L.', 'U.D.LR.U', 'D.R.U.LR', 'LRUD.L.R', 'RL.RL.U.']
const lanes = 'LUDR'
export const choreography = patterns.flatMap((pattern, bar) =>
  Array.from(pattern, (letter, i) => ({
    lane: lanes.indexOf(letter),
    beat: 8 + 8 * bar + i,
    time: (8 + 8 * bar + i) * stepTime,
  })).filter((n) => n.lane >= 0)
)
let serial = 0
export class Dance {
  readonly take = ++serial
  time = 0
  combo = 0
  best = 0
  perfect = 0
  good = 0
  errors = 0
  flash = -1
  lane = -1
  message = ''
  readonly grades = new Int8Array(choreography.length)
  get score() {
    const hit = this.good + this.perfect
    return Math.max(0, Math.round(((hit - 0.5 * this.errors) * 100) / choreography.length))
  }
  get done() {
    return this.time >= 64 * stepTime
  }
  private stamp(lane: number, message: string) {
    this.flash = this.time
    this.lane = lane
    this.message = message
  }
  tap(code: string) {
    const lane = steps.indexOf(code as (typeof steps)[number])
    if (lane < 0 || this.done) return
    if (this.time < choreography[0].time - 0.219) {
      this.stamp(lane, 'Warm-up')
      return
    }
    const i = choreography.findIndex(
      (n, i) => n.lane === lane && !this.grades[i] && Math.abs(this.time - n.time) <= 0.213
    )
    if (i < 0) {
      this.combo = 0
      this.errors++
      this.stamp(lane, 'Off beat')
      return
    }
    const perfect = Math.abs(this.time - choreography[i].time) < 0.096
    this.grades[i] = perfect ? 2 : 1
    this.combo++
    this.best = Math.max(this.combo, this.best)
    if (perfect) this.perfect++
    else this.good++
    this.stamp(lane, perfect ? 'Perfect!' : 'On beat')
  }
  tick(dt: number) {
    this.time = Math.min(64 * stepTime, this.time + dt)
    for (let i = 0; i < choreography.length; i++) {
      if (this.time < choreography[i].time + 0.214) break
      if (this.grades[i]) continue
      this.grades[i] = -1
      this.combo = 0
      this.stamp(choreography[i].lane, 'Miss')
    }
  }
}
