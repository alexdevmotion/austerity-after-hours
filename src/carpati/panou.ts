/** A fictional relay game on the museum's desk model. Remember the call
 * lamps, then repeat their pattern. Each of three rounds adds one beat. */
export class Panou {
  readonly pattern: number[]
  round = 0
  hits = 0
  timer = 0
  pointer = 0
  strikes = 0
  pressed = -1
  flash = 0
  error = 0
  get length() {
    return this.round + 3
  }
  get calling() {
    return this.timer < this.length * 0.68 + 0.77
  }
  get lamp() {
    if (this.error > 0) return -1
    const t = this.timer - 0.55
    if (this.calling)
      return t >= 0 && t < this.length * 0.68 && t % 0.68 < 0.47 ? (this.pattern[Math.floor(t / 0.68)] ?? -1) : -1
    return this.flash > 0 ? this.pressed : -1
  }
  get done() {
    return this.round >= 3
  }
  get pay() {
    return 30 + Math.max(0, 3 - this.strikes) * 6
  }
  constructor(series: number) {
    // A reproducible shift makes a repeat attempt about learning the rhythm.
    let x = Math.imul(series + 37, 275604541) >>> 0
    this.pattern = Array.from({ length: 5 }, () => {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0
      return x >>> 30
    })
    if (new Set(this.pattern).size < 3) {
      this.pattern[1] = (this.pattern[0] + 1) % 4
      this.pattern[3] = (this.pattern[0] + 2) % 4
    }
  }
  tick(dt: number) {
    if (this.done) return
    this.flash = Math.max(0, this.flash - dt)
    this.error = Math.max(0, this.error - dt)
    if (!this.error) this.timer += dt
  }
  replay() {
    this.pointer = this.timer = this.flash = this.error = 0
  }
  press(index: number) {
    if (this.done || this.calling || this.error > 0 || index < 0 || index > 3) return
    if (this.pattern[this.pointer] !== index) {
      this.strikes++
      this.replay()
      this.error = 0.61
      return 'miss'
    }
    this.pressed = index
    this.flash = 0.21
    this.hits++
    if (++this.pointer < this.length) return 'hit'
    this.round++
    this.replay()
    return this.done ? 'finish' : 'round'
  }
}
