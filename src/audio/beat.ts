import type { Field } from './field.ts'

/** The lope of a flat twin. Its two cylinders never fire quite alike, so
 * every other pulse is a little weaker. Built for the first car that has it. */
export class Beat {
  readonly input: GainNode
  private lfo?: OscillatorNode
  private depth?: GainNode
  private amount = 0
  constructor(
    private f: Field,
    out: AudioNode
  ) {
    this.input = f.bus(out, 1)
  }
  update(hz: number, amount: number) {
    if (!amount && !this.amount) return
    const { ctx } = this.f
    if (!this.lfo || !this.depth) {
      this.lfo = ctx.createOscillator()
      this.depth = ctx.createGain()
      this.depth.gain.value = 0
      this.lfo.connect(this.depth)
      this.depth.connect(this.input.gain)
      this.lfo.start()
    }
    if (amount !== this.amount) this.depth.gain.setTargetAtTime(amount, ctx.currentTime, 0.08)
    if (amount) this.lfo.frequency.setTargetAtTime(hz / 2, ctx.currentTime, 0.05)
    this.amount = amount
  }
}
