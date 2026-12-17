export type Line = 'inspection' | 'press'
export const stationsPerShift = 8
export const decisionsForPay = 4
export const lineName = { inspection: 'Control tehnic', press: 'Presa mecanică' }
export type Part = {
  diameter: number
  holes: number
  target: number
  speed: number
}
export type Verdict = 'pass' | 'return' | 'stamp' | 'miss'
export type Timecard = { line: Line; sequence: number; steps: [Verdict, number][] }
const good = (p: Part) => p.holes === 4 && Math.abs(64 - p.diameter) <= 2

// One shift has a fixed manifest. Changing stations does not reroll the
// shipment. On some shifts there aren't enough good parts to hit quota.
export function shipment(shift: number): Part[] {
  let seed = 0x97a4e ^ Math.imul(shift + 11, 0x9e3779b9)
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const parts: Part[] = Array.from({ length: stationsPerShift }, (_, i) => ({
    diameter: 62 + Math.floor(rnd() * 5),
    holes: 4,
    target: 0.25 + 0.5 * rnd(),
    speed: (1.4 + i * 0.12 + 0.25 * rnd()) * (1 + Math.min(shift, 7) * 0.026),
  }))
  const shuffled = Array.from({ length: 7 }, (_, i) => i + 1)
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  parts[shuffled[0]].diameter = rnd() < 0.5 ? 61 : 69
  parts[shuffled[1]].holes = 3
  if (!(shift % 2)) parts[shuffled[2]].diameter = 68
  return parts
}

/** Uses simulation time so a blurred window, map or pause cannot cost a
 * worker a part. The first cycle waits for a decision, at either station. */
export class Shift {
  private readonly steps: Timecard['steps'] = []
  index = 0
  passed = 0
  correct = 0
  streak = 0
  pace = 0
  decisions = 0
  transfer = 0
  verdict?: Verdict
  feedback = ''
  readonly parts: Part[]
  readonly quota = 6
  readonly slide = 0.71
  private readonly speed: number
  constructor(
    readonly line: Line,
    readonly sequence: number
  ) {
    this.parts = shipment(sequence)
    this.speed = Math.min(1.33, 1 + 0.045 * sequence)
  }
  get timecard(): Timecard {
    return { line: this.line, sequence: this.sequence, steps: this.steps }
  }
  /** Regrade the actual decisions against the same manifest. A fresh clock
   * on the next part keeps a slow first frame from costing a wage. */
  static resume(card: Timecard, sequence: number) {
    if (
      !card ||
      card.sequence !== sequence ||
      (card.line !== 'inspection' && card.line !== 'press') ||
      !Array.isArray(card.steps) ||
      card.steps.length > stationsPerShift
    )
      return
    const shift = new Shift(card.line, sequence)
    for (const step of card.steps) {
      if (
        !Array.isArray(step) ||
        !['pass', 'return', 'stamp', 'miss'].includes(step[0]) ||
        !Number.isFinite(step[1]) ||
        step[1] < 0 ||
        step[1] > 2 * Math.PI
      )
        return
      shift.pace = step[1] / shift.part.speed
      if (shift.decide(step[0]) === undefined) return
      if (!shift.graded) shift.tick(shift.slide)
    }
    return shift
  }
  get complete() {
    return this.index >= stationsPerShift
  }
  get graded() {
    return this.complete || (this.index === stationsPerShift - 1 && this.transfer > 0)
  }
  get part() {
    return this.parts[Math.min(stationsPerShift - 1, this.index)]
  }
  get deadline() {
    return (this.line === 'inspection' ? 5.2 : 4.4) / this.speed
  }
  get pointer() {
    return 0.5 - 0.5 * Math.cos(this.pace * this.part.speed)
  }
  get tolerance() {
    return (this.index < 2 ? 0.17 : 0.125) / this.speed
  }
  get linedUp() {
    return Math.abs(this.pointer - this.part.target) <= this.tolerance
  }
  get progress() {
    return this.transfer ? 1 - this.transfer / this.slide : 0
  }
  get perfect() {
    return this.correct === stationsPerShift
  }
  get salary() {
    const base = this.decisions >= decisionsForPay ? 24 : 0
    const piecework = base ? this.correct * 7 : 0
    const bonus = !base ? 0 : (this.passed >= this.quota ? 30 : 0) + (this.perfect ? 18 : 0)
    return { base, piecework, bonus, net: base + piecework + bonus }
  }
  decide(verdict: Verdict) {
    if (this.complete || this.transfer) return
    if (verdict !== 'miss' && (this.line === 'press') !== (verdict === 'stamp')) return
    this.steps.push([verdict, (this.pace * this.part.speed) % (2 * Math.PI)])
    const inspection = this.line === 'inspection'
    const meets = inspection ? good(this.part) : this.linedUp
    const approved = verdict === 'pass' || (verdict === 'stamp' && meets)
    const right = verdict !== 'miss' && (inspection ? approved === meets : meets)
    this.passed += +approved
    this.decisions += +(verdict !== 'miss')
    this.correct += +right
    this.streak = right ? this.streak + 1 : 0
    this.verdict = verdict
    this.transfer = this.slide
    this.feedback =
      verdict === 'miss'
        ? 'Missed the part'
        : !inspection
          ? meets
            ? 'Good impression'
            : 'Outside the die'
          : right
            ? approved
              ? 'Passed inspection'
              : 'Fault caught'
            : approved
              ? 'Fault sent through'
              : 'Good part returned'
    return right
  }
  tick(dt: number) {
    if (this.complete) return
    if (this.transfer) {
      this.transfer = Math.max(0, this.transfer - dt)
      if (!this.transfer) {
        this.index++
        this.pace = 0
        this.verdict = undefined
      }
    } else {
      this.pace += dt
      if (this.index > 0 && this.pace > this.deadline) return this.decide('miss')
    }
  }
}
