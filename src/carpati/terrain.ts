import { borgoElevation } from '../borgo/terrain.ts'
import { elevation as passElevation } from './terrain/field.ts'
export { passAt, nearestPass, type Nearest } from './terrain/chain.ts'
export {
  passRoad,
  passLength,
  terraces,
  trailStop,
  turnbacks,
  arch,
  tunnel,
  type Knot,
  type PassPlace,
  type Terrace,
} from './terrain/line.ts'
export { passDepth, passMask } from './terrain/shore.ts'

/** World altitude of the ground. The city and the coast are at zero. */
export const elevation = (x: number, z: number) => (x > 520 ? borgoElevation(x, z) : passElevation(x, z))
