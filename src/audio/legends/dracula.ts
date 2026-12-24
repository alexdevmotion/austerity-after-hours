import type { Field } from '../field.ts'
import type { Simulation } from '../../simulation.ts'
import type { LegendAudio } from './index.ts'

export class DraculaAudio implements LegendAudio {
  constructor(readonly f: Field) {}
  update(_g: Simulation, _yaw: number, _dt: number) {
    return false
  }
  pause() {}
}
