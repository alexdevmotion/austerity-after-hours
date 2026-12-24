import type { Simulation } from '../../simulation.ts'
import type { Field } from '../field.ts'
import { DraculaAudio } from './dracula.ts'
import { HagiAudio } from './hagi.ts'
import { NadiaAudio } from './nadia.ts'
import { PileAudio } from '../pile.ts'

/** Crowd, apparatus, castle and New Year's table sounds, built on the shared audio field.
 * `update` runs once per drawn frame and returns true to hold back the
 * street score and radio while this guest has the floor. */
export interface LegendAudio {
  update(g: Simulation, yaw: number, dt: number): boolean
  pause(): void
}
export class LegendSounds {
  private readonly all: LegendAudio[]
  constructor(f: Field) {
    this.all = [new HagiAudio(f), new NadiaAudio(f), new DraculaAudio(f), new PileAudio(f)]
  }
  update(g: Simulation, yaw: number, dt: number) {
    let held = false
    for (const a of this.all) if (a.update(g, yaw, dt)) held = true
    return held
  }
  pause() {
    for (const a of this.all) a.pause()
  }
}
