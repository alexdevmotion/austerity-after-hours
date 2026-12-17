import type { Panou } from '../../carpati/panou.ts'
import type { Field } from '../field.ts'

// Left to right on the Vidraru model. The same tone answers a correct
// button, including repetitions too quick for the previous lamp to fade.
export const pitches = [294, 370, 440, 587] as const
export class Relay {
  private lit = -1
  private count = 0
  private previous?: Panou
  update(model: Panou | undefined, f: Field) {
    // A successful last press removes the model before the next draw.
    // Read the final answer once from the same object before releasing it.
    if (!model && this.previous?.done && this.previous.hits > this.count) model = this.previous
    if (model !== this.previous) {
      this.lit = -1
      this.count = model?.hits ?? 0
      this.previous = model
    }
    if (!model) return
    const reply = model.hits > this.count
    const lamp = model.calling ? model.lamp : -1
    const sound = reply ? model.pressed : lamp === this.lit ? -1 : lamp
    this.count = model.hits
    this.lit = lamp
    if (sound < 0) return
    const at = f.ctx.currentTime + 0.006
    const tone = pitches[sound],
      pan = (sound - 1.5) * 0.24
    f.shot('unlatch', at, 0.081, pan, 1 + sound * 0.1, f.street, 0.065)
    f.note('sine', at, tone, reply ? 0.164 : 0.321, 0.136, pan, 1, 0.013, f.voice, true)
    f.note('triangle', at, tone * 2.013, 0.115, 0.045, pan, 1, 0.007, f.voice)
  }
}
