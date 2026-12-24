/** Shares of the preset's pixels, from full to the least that still reads well. */
export const shares = [1, 0.75, 0.56, 0.42]
const span = 1.5
/** Stretches: half a minute before trying a finer picture, a minute to trust it. */
const pause = 20
const proof = 40

/** Watches how often frames arrive and decides how many pixels to draw. Fewer
 * pixels only help a slow graphics card. If no step gains anything, the
 * picture returns to full detail and stays there until the setting changes. */
export class Sharpness {
  private step = 0
  private time = 0
  private frames = 0
  /** Stretches to ignore: the first one after a change includes the change. */
  private hold = 1
  private easy = 0
  private slow = 0
  private patience = pause
  private trial?: { rate: number; from: number }
  private stuck = false
  /** How much longer a slow stretch counts against the last finer picture. */
  private doubt = 0
  /** The most this screen has shown. Not every screen reaches 60. */
  private best = 0

  get share() {
    return shares[this.step]
  }
  /** Call once a frame with the real time since the last one. */
  sample(dt: number) {
    // One long gap is a hidden tab, a load or a new shader. Cap it, so that
    // only a run of slow frames can look like a slow graphics card.
    this.time += Math.min(dt, 0.25)
    this.frames++
    if (this.time < span) return
    const rate = this.frames / this.time
    this.best = Math.max(this.best, rate)
    this.time = this.frames = 0
    if (this.hold > 0) {
      this.hold--
      return
    }
    if (this.trial) {
      if (rate > this.trial.rate * 1.07) this.trial = undefined
      else if (this.step < shares.length - 1) return this.move(this.step + 1)
      else {
        this.stuck = true
        const { from } = this.trial
        this.trial = undefined
        return this.move(from)
      }
    }
    // One slow stretch may be a hitch. Two in a row are a slow card.
    this.slow = rate < 48 ? this.slow + 1 : 0
    if (this.slow > 1 && !this.stuck && this.step < shares.length - 1) {
      // The finer picture was too much after all. Wait longer before the next.
      if (this.doubt) this.patience *= 4
      this.doubt = 0
      this.trial = { rate, from: this.step }
      return this.move(this.step + 1)
    }
    if (this.doubt && !--this.doubt) this.patience = pause
    // An odd hitch only sets the wait for a finer picture back a little.
    this.easy = rate > Math.min(57, this.best * 0.95) ? this.easy + 1 : Math.max(0, this.easy - 5)
    if (!this.step || this.easy < this.patience) return
    this.doubt = proof
    this.move(this.step - 1)
  }
  reset() {
    this.step = this.time = this.frames = this.easy = this.slow = this.doubt = 0
    this.hold = 1
    this.patience = pause
    this.trial = undefined
    this.stuck = false
  }
  private move(step: number) {
    this.step = step
    this.easy = this.slow = 0
    this.hold = 1
  }
}
