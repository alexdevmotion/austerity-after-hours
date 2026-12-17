import score from './concert-score.json' with { type: 'json' }

export const stagePose = { x: -1038, z: -274.3, yaw: Math.PI }
export const concertSpot = { ...stagePose, z: -276 }
export const concertTitle = score.title
export const beat = 60 / score.bpm
export const countIn = score.countIn * beat
export const finale = countIn + score.bars.length * 2 * beat
export const concertDuration = finale + score.coda * beat
export const keys = ['KeyA', 'KeyS', 'KeyD', 'Space'] as const
export const labels = ['A', 'S', 'D', 'Space'] as const
export const windowSeconds = 0.22
export type ConcertNote = { time: number; lane: number; pitch: number; bass: number }

// One bar of horă is two beats. The backing track and the player's part
// read the same changes, with four eighth-note positions in each bar.
export const chart: readonly ConcertNote[] = score.bars.flatMap(([symbol, pattern], bar) => {
  const chord = score.chords[symbol as keyof typeof score.chords]
  return [...pattern].flatMap((key, eighth) => {
    const lane = 'ASD*'.indexOf(key)
    const time = countIn + (2 * bar + eighth / 2) * beat
    return lane < 0 ? [] : [{ time, lane, pitch: chord[lane + 1], bass: chord[0] }]
  })
})

type Player = { now: () => number | undefined; strike: (note: ConcertNote, perfect: boolean) => void }
type Response = 'perfect' | 'early' | 'late' | 'miss' | 'wrong'

export class Concert {
  private elapsed = 0
  private player?: Player
  readonly total = chart.length
  index = 0
  hits = 0
  perfect = 0
  slips = 0
  streak = 0
  best = 0
  last?: { time: number; lane: number; result: Response }
  readonly struck = [-10, -10, -10, -10]

  // Read the live playhead on keydown as well as on a simulation tick.
  // A slow frame should never make a correctly timed note register early.
  get time() {
    return Math.max(this.elapsed, this.player?.now() ?? 0)
  }
  connect(player?: Player) {
    this.elapsed = this.time
    this.player = player
  }
  get complete() {
    return this.time >= concertDuration
  }
  get percent() {
    return Math.max(0, Math.round((100 * (this.hits - 0.5 * this.slips)) / this.total))
  }
  get rating() {
    const n = this.percent
    return n === 100
      ? 'Marele premiu'
      : n >= 85
        ? 'Premiul I'
        : n >= 65
          ? 'Premiul II'
          : n >= 45
            ? 'Premiul III'
            : 'Repetiție'
  }
  get prize() {
    if (!this.complete) return 0
    const n = this.percent
    return n === 100 ? 135 : n >= 85 ? 100 : n >= 65 ? 60 : n >= 45 ? 30 : 0
  }

  private advance(to: number) {
    this.elapsed = Math.min(concertDuration, Math.max(this.elapsed, to))
    while (this.index < this.total && this.elapsed - chart[this.index].time > windowSeconds) {
      const note = chart[this.index++]
      this.streak = 0
      this.last = { time: note.time + windowSeconds, lane: note.lane, result: 'miss' }
    }
  }

  tick(dt: number) {
    this.advance(this.player?.now() ?? this.elapsed + dt)
  }

  tap(code: string) {
    const lane = keys.findIndex((key) => code === key)
    if (lane < 0) return
    this.advance(this.time)
    const time = this.elapsed
    if (time < countIn - windowSeconds || time > chart[this.total - 1].time + windowSeconds) return
    const note = chart[this.index]
    if (!note || note.lane !== lane || note.time - time > windowSeconds) {
      this.slips++
      this.streak = 0
      this.last = { time, lane, result: 'wrong' }
      return false
    }
    const perfect = Math.abs(time - note.time) <= 0.098
    this.perfect += +perfect
    this.hits++
    this.index++
    this.best = Math.max(this.best, ++this.streak)
    this.last = { time, lane, result: perfect ? 'perfect' : time < note.time ? 'early' : 'late' }
    this.struck[lane] = time
    this.player?.strike(note, perfect)
    return true
  }
}
