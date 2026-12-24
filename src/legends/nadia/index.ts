import type { Life } from '../../life/life.ts'
import type { Form } from '../../life/counters.ts'
import type { Point } from '../../world.ts'
import type { Legend } from '../legend.ts'

export const nadiaPages = ['nadiaResult'] as const

export class Nadia implements Legend {
  readonly key = 'nadia'
  readonly pages = nadiaPages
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
      issuer: 'Nadia',
      title: 'Nadia',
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
