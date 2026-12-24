import type { Life } from '../../life/life.ts'
import type { Form } from '../../life/counters.ts'
import type { Point } from '../../world.ts'
import type { Legend } from '../legend.ts'

export const draculaPages = ['draculaResult'] as const

export class Dracula implements Legend {
  readonly key = 'dracula'
  readonly pages = draculaPages
  time = 0
  constructor(readonly life: Life) {}
  get active() {
    return false
  }
  tick() {}
  roam() {}
  holds() {
    return false
  }
  press() {}
  pad() {}
  page(): Form {
    return {
      issuer: 'Dracula',
      title: 'Dracula',
      text: '',
      choices: [{ title: 'Pe curând', detail: 'Back to the street', select: () => this.life.close() }],
    }
  }
  indoors(_: Point) {
    return false
  }
  cancel() {}
  reset() {
    this.time = 0
  }
}
