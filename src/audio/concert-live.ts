import { finale, type Concert, type ConcertNote } from '../life/concert.ts'
import type { Field } from './field.ts'
import { Take } from './program.ts'

/** One continuous backing track and a separate, live pair of țambal sticks.
 * All timing uses the actual output head, including between slow frames. */
export class LiveBand {
  private show?: Concert
  private backing: Take
  private stage: GainNode
  private clapped = false
  private delay = 0

  constructor(private f: Field) {
    this.stage = f.bus(f.fader('music', f.game), 0)
    this.backing = new Take(f, f.bus(this.stage, 0.79), 0.004)
  }

  pause() {
    if (!this.show) return
    this.show.connect()
    this.show = undefined
    this.backing.stop(true)
    this.stage.gain.setTargetAtTime(0, this.f.ctx.currentTime, 0.024)
    this.f.background.gain.setTargetAtTime(1, this.f.ctx.currentTime, 0.14)
  }

  update(show?: Concert) {
    const f = this.f,
      now = f.ctx.currentTime
    if (show !== this.show) this.pause()
    if (!show || !f.radioReady || show.complete) return
    if (!this.show || show.time - this.backing.elapsed > 0.2) {
      this.backing.stop(true)
      this.show = show
      this.delay = Math.min(0.13, (f.ctx.baseLatency || 0) + (f.ctx.outputLatency || 0))
      this.backing.play('tramHora', show.time < 0.145 ? 0 : show.time)
      this.stage.gain.setTargetAtTime(0.69, now, 0.006)
      f.background.gain.setTargetAtTime(0.19, now, 0.038)
      this.clapped = false
      show.connect({
        now: () => (f.ctx.state === 'running' ? this.backing.elapsed - this.delay : undefined),
        strike: (note, perfect) => this.strike(note, perfect),
      })
    }
    const t = show.time
    if (!this.clapped && t >= finale - 0.16) {
      this.clapped = true
      const strength = show.percent >= 85 ? 0.59 : show.percent >= 45 ? 0.42 : 0.16
      const offset = t - (finale - 0.16)
      f.shot('crowd', now, strength, -0.46, 1, this.stage, 2.4, undefined, offset)
      f.shot('crowd', now + 0.09, strength * 0.7, 0.53, 1.14, this.stage, 2.2, undefined, offset)
    }
  }

  private strike(note: ConcertNote, perfect: boolean) {
    const f = this.f,
      at = f.ctx.currentTime
    const loud = perfect ? 0.81 : 0.62
    const course = (pitch: number, when: number, level: number, pan: number) => {
      const root = pitch < 53 ? 48 : pitch < 61 ? 57 : pitch < 68 ? 64 : 72
      f.shot(`course${root}`, at + when, level, pan, 2 ** ((pitch - root) / 12), this.stage)
    }
    course(note.pitch, 0, loud, (note.lane - 1.5) * 0.19)
    if (note.lane === 3) {
      course(note.bass, 0.013, loud * 0.77, -0.3)
      course(note.pitch, 0.077, loud * 0.47, 0.13)
      course(note.pitch - 12, 0.146, loud * 0.41, -0.15)
    }
    const show = this.show!
    if (show.streak > 0 && show.streak % 16 === 0 && show.time < finale - 3) {
      f.shot('crowd', at + 0.12, 0.2, show.streak % 32 ? 0.46 : -0.46, 1.1, this.stage, 1.41)
    }
  }
}
