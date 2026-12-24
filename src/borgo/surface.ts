import { smooth } from '../carpati/terrain/shore.ts'
import { crest } from './line.ts'

/** 1 on asphalt, 0 where the highway is still waiting for it. The works on
 * the forest climb were due to finish in 1987. */
export const surfaceAt = (s: number) => Math.max(1 - smooth(546, 566, s), smooth(crest.s + 34, crest.s + 54, s))
