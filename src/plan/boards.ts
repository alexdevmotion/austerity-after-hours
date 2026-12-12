import { clamp } from '../world.ts'

export const headlines = [
  { lie: 'EXCEDENT AGRICOL', text: 'La patru dimineața, la coadă după', word: 'PÂINE' },
  { lie: 'ECONOMIE DE ENERGIE', text: 'Etajul zece. Un lift. Două ore fără', word: 'CURENT' },
  { lie: 'ELEMENTE DUȘMĂNOASE', text: 'În stradă, vecinii cer un singur lucru', word: 'LIBERTATE' },
]
export const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()

/** A correction can be rehearsed before the first keystroke. A bad strike
 * costs ribbon time. Losing a line never erases already printed news. */
export class Press {
  row = 0
  letters = 0
  strikes = 0
  elapsed = 0
  deadline = 0
  lastKey = ''
  flash = 0
  warning = ''
  get current() {
    return headlines[this.row]
  }
  get limit() {
    return 2.8 + this.current.word.length * 0.63
  }
  get progress() {
    return this.deadline ? clamp(this.deadline / this.limit, 0, 1) : 1
  }
  tick(dt: number) {
    this.flash = Math.max(0, this.flash - dt)
    if (!this.deadline) return
    this.elapsed += dt
    this.deadline -= dt
    if (this.deadline <= 0) {
      this.deadline = 0
      this.flash = 1.5
      this.warning = 'Censored. Retype this line.'
      this.letters = 0
      return 'fail'
    }
  }
  type(key: string) {
    if (!/^[A-Z]$/.test(key)) return
    const word = plain(this.current.word)
    this.lastKey = key
    this.flash = 0.13
    this.warning = ''
    if (key !== word[this.letters]) {
      this.strikes++
      this.warning = 'Wrong key'
      this.flash = 0.54
      if (this.deadline) this.deadline = Math.max(0.001, this.deadline - 0.65)
      return 'fail'
    }
    if (!this.deadline) this.deadline = this.limit
    if (++this.letters < word.length) return 'key'
    this.letters = 0
    this.deadline = 0
    if (++this.row === headlines.length) return 'done'
    return 'line'
  }
}

// N E S W. Two perfectly good installations were spliced over one another.
// Illuminate only the branches that actually reach the left-hand feed.
const terminals = [3, 7, 11]
const tracks = [6, 12, 6, 10, 13, 3, 11, 10, 3, 10, 10, 10]
const turn = (bits: number) => ((bits << 1) & 15) | (bits >> 3)
export class Switchboard {
  selected = 4
  mask = [...tracks]
  live = new Set<number>()
  sockets = [false, false, false]
  moves = 0
  constructor(second = false) {
    if (second) this.mask = [6, 10, 10, 10, 13, 6, 14, 10, 3, 9, 3, 10]
    const spins = second ? [1, 3, 0, 3, 2, 2, 1, 1, 2, 1, 1, 0] : [1, 0, 3, 0, 0, 1, 2, 1, 0, 1, 0, 1]
    this.mask.forEach((_, i) => {
      for (let j = 0; j < spins[i]; j++) this.mask[i] = turn(this.mask[i])
    })
    this.flow()
  }
  focus(dx: number, dy: number) {
    this.selected = 4 * ((Math.floor(this.selected / 4) + 3 + dy) % 3) + (((this.selected % 4) + 4 + dx) % 4)
  }
  rotate(index = this.selected) {
    if (!Number.isInteger(index) || index < 0 || index >= 12) return false
    this.selected = index
    this.mask[index] = turn(this.mask[index])
    this.moves++
    this.flow()
    return this.sockets.every(Boolean)
  }
  private flow() {
    this.live.clear()
    const visit = (n: number) => {
      if (this.live.has(n)) return
      this.live.add(n)
      const m = this.mask[n]
      if (m & 1 && n > 3 && this.mask[n - 4] & 4) visit(n - 4)
      if (m & 2 && n % 4 < 3 && this.mask[n + 1] & 8) visit(n + 1)
      if (m & 4 && n < 8 && this.mask[n + 4] & 1) visit(n + 4)
      if (m & 8 && n % 4 !== 0 && this.mask[n - 1] & 2) visit(n - 1)
    }
    if (this.mask[4] & 8) visit(4)
    this.sockets = terminals.map((n) => this.live.has(n) && !!(this.mask[n] & 2))
  }
}
