import type { Field, Loop } from './field.ts'
import lines from './peco-lines.json' with { type: 'json' }
import cuts from './peco.json' with { type: 'json' }

/** Pass only for a live outing. While queued, ahead counts down 3, 2, 1.
 * The meter follows continuous litres dispensed in this fill, starting at
 * zero. Keep the final reading on the first driving frame. Pan is −1..1.
 * Set low on reserve. Omit the scene to leave or cancel the outing. */
export type PecoSound = {
  phase: 'queue' | 'pump' | 'drive'
  ahead?: number
  litres?: number
  low?: boolean
  pan?: number
}

type Line = keyof typeof lines
type Booth = { f: Field; output: GainNode; motor: Loop; readyBy: number }
const driver: Partial<Record<Line, number>> = { pecoLast: -0.47, pecoAfter: 0.32, pecoSunday: 0.18 }

/** The queue determines who speaks. Simulation time keeps the same cues
 * and captions available without an audio device or a decoded bank. */
export class Forecourt {
  private booth?: Booth
  private phase?: PecoSound['phase']
  private ahead?: number
  private warning = false
  private litres = 0
  private flowUntil = 0
  private pending?: { line: Line; at: number }
  private speech?: { end: number; gain?: AudioParam }
  private level = 1

  constructor(private caption: (text: string, duration: number) => void) {}

  get occupied() {
    return this.phase === 'queue' || this.phase === 'pump' || !!this.pending || !!this.speech
  }

  private clear() {
    if (!this.speech) return
    this.speech.gain?.setTargetAtTime(0, this.booth?.f.ctx.currentTime ?? 0, 0.012)
    this.speech = undefined
    this.caption('', 0)
  }

  pause() {
    if (!this.booth) return
    const { f, output, motor } = this.booth
    output.gain.setTargetAtTime(0, f.ctx.currentTime, 0.013)
    motor(0, 1, 0, 0.017)
    this.booth = undefined
    if (this.speech) this.speech.gain = undefined
    if (this.level !== 1) f.background.gain.setTargetAtTime(1, f.ctx.currentTime, 0.11)
    this.level = 1
  }

  private say(now: number, pan: number) {
    const next = this.pending
    if (!next || now < next.at || this.speech) return
    const board = this.booth
    // Allow a short load on entry. If it fails, keep later captions on time.
    if (board && !board.f.pecoReady && now < board.readyBy) return
    const { line } = next
    const duration = cuts[line][1] / cuts[line][2] + 0.2
    this.pending = line === 'pecoLast' ? { line: 'pecoAfter', at: now + duration + 0.19 } : undefined
    let gain: AudioParam | undefined
    if (board) {
      const { f, output } = board
      const speech = f.bus(output, 1)
      const side = driver[line] ?? pan
      f.shot(line, f.ctx.currentTime + 0.009, line === 'pecoAfter' ? 0.56 : 0.67, side, 1, speech)
      gain = speech.gain
    }
    this.speech = { end: now + duration, gain }
    this.caption(lines[line], duration)
  }

  private meter(board: Booth, now: number, amount: number, pan: number) {
    const { f, motor, output } = board
    const at = f.ctx.currentTime + 0.006
    if (amount > this.litres) {
      if (!this.flowUntil) f.shot('pecoLatch', at, 0.32, pan, 1.37, output)
      this.flowUntil = now + 0.18
      // Move one tooth per quarter litre and carry into the next whole
      // digit. Bound catch-up work after a long frame or a skipped fill.
      const from = Math.floor(this.litres * 4),
        to = Math.floor(amount * 4)
      const first = Math.max(from + 1, to - 2)
      for (let tooth = first; tooth <= to; tooth++) {
        const digit = tooth % 4 === 0
        const when = at + (tooth - first) * 0.046
        const rate = 1 + ((tooth % 3) - 1) * 0.034
        if (!f.shot(digit ? 'pecoDigit' : 'pecoTick', when, digit ? 0.48 : 0.31, pan, rate, output)) {
          f.burst(when, digit ? 754 : 2110, 0.067, 0.24, pan, output, 0.001)
          f.note('triangle', when, digit ? 342 : 829, 0.056, 0.062, pan, 0.72, 0.001, output)
        }
      }
    }
    if (this.flowUntil && this.flowUntil <= now) {
      this.flowUntil = 0
      f.shot('pecoLatch', at, 0.32, pan, 1.18, output)
    }
    motor(this.flowUntil ? (this.speech ? 0.12 : 0.235) : 0, 1, pan, 0.037)
  }

  update(scene: PecoSound | undefined, now: number, field?: Field) {
    if (!scene) {
      if (!this.phase) return
      this.clear()
      this.pause()
      this.phase = this.pending = this.ahead = undefined
      this.litres = this.flowUntil = 0
      this.warning = false
      return
    }
    const { phase, ahead, pan = 0.25, litres = this.litres } = scene
    if (!field && this.booth) this.pause()
    if (field && !this.booth && phase !== 'drive') {
      void field.preparePeco()
      const output = field.bus(field.voice, 1)
      this.booth = { f: field, output, motor: field.loop('pecoMotor', output), readyBy: now + 0.78 }
    }
    const board = this.booth
    if (this.speech && this.speech.end <= now) this.clear()
    if (phase !== this.phase || (phase === 'queue' && ahead !== this.ahead)) {
      this.clear()
      this.pending = undefined
      if (phase === 'queue') {
        const line = ahead === 2 ? 'pecoSunday' : ahead === 1 ? 'pecoForward' : 'pecoLast'
        this.pending = { line, at: now + 0.4 }
        if (board && this.phase === 'queue') {
          const { f, output } = board
          f.shot('low', f.ctx.currentTime + 0.008, 0.18, -pan, ahead === 2 ? 0.79 : 1.11, output, 0.9)
        }
      } else if (phase === 'pump') {
        this.pending = { line: 'pecoCoupon', at: now + 0.12 }
      } else if (this.phase === 'pump') {
        this.pending = { line: 'pecoRoad', at: now + 0.4 }
        if (board) {
          if (litres > this.litres) this.meter(board, now, litres, pan)
          board.motor(0, 1, pan, 0.037)
          board.f.shot('pecoLatch', board.f.ctx.currentTime + 0.068, 0.55, pan, 0.92, board.output)
        }
        this.flowUntil = 0
      }
      this.phase = phase
      this.ahead = ahead
    }
    this.say(now, pan)
    if (board) {
      // Lower the radio a beat before speech to protect the initial consonant.
      const speaking = this.speech || (this.pending && this.pending.at - now < 0.12)
      const level = speaking ? 0.26 : phase === 'pump' ? 0.56 : 1
      if (level !== this.level) {
        board.f.background.gain.setTargetAtTime(level, board.f.ctx.currentTime, level < this.level ? 0.036 : 0.17)
        this.level = level
      }
      if (phase === 'pump') this.meter(board, now, litres, pan)
    }
    this.litres = litres
    if (phase === 'drive' && scene.low && !this.warning) {
      this.warning = true
      if (!field) return
      const at = field.ctx.currentTime + 0.004
      field.shot('indicator', at, 0.26, 0.08, 0.82, field.voice, 0.24)
      for (const [i, pitch] of [493.88, 369.99].entries())
        field.note('sine', at + i * 0.14, pitch, 0.35, 0.086, 0.08, 1, 0.003, field.voice)
    }
  }
}
