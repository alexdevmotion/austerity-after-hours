import * as T from 'three'
import type { Simulation } from '../../simulation.ts'
import { revelionBeats as beats } from '../../pile/scenes.ts'
import type { Levels } from './apartment.ts'

const { smoothstep: smooth } = T.MathUtils

/** What burns at No. 16 on an ordinary day. */
export function ordinary(sim: Simulation, levels: Levels) {
  const { hour, home, pile } = sim.life
  const day = smooth(hour, 7, 8.4) * (1 - smooth(hour, 15.9, 17.1))
  const out = home.blackout
  levels.geam = Math.max(day, 0.02)
  levels.bec = out ? 0 : 1 - 0.55 * day
  levels.tv = !out && home.power ? 1 : 0
  levels.lumanari = out ? 1 : 0
  levels.gaz = 1
  levels.brad = !out && pile.has('lumina') ? 1 : 0
}
/** And on the last night of 1989. The fuse takes everything but the gas. */
export function festive(t: number, lights: boolean, levels: Levels) {
  const [out] = beats.dark
  // The bulb dips once before it goes, as they all do.
  const mains = t < out ? 1 - 0.55 * smooth(t, out - 0.5, out - 0.36) * (1 - smooth(t, out - 0.3, out - 0.2)) : 0
  const [first] = beats.candles
  levels.bec = mains
  levels.tv = t < out ? 0.8 : 0
  levels.brad = lights ? mains : 0
  levels.gaz = 1
  levels.geam = 0.018
  levels.lumanari =
    t < first
      ? 0
      : t < beats.quiet[0]
        ? 0.45 * smooth(t, first + 0.5, first + 1.1) + 0.55 * smooth(t, first + 2.7, first + 3.4)
        : 0.5
}
