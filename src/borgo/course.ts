import { inBorgo } from '../borgo.ts'
import { course } from '../carpati/motoring/course.ts'
import type { Point } from '../world.ts'
import { innParking } from './parking.ts'
import { borgoLength, borgoLine, bridge, crest, lane, strait } from './terrain.ts'

/** The corner itself and the last metres of its two city approaches. */
export function onBorgoApproach(p: Point) {
  if (p.x < 420 || p.z > -420) return false
  return inBorgo(p) || Math.min(Math.abs(p.x - 984), Math.abs(p.z + 984)) < 11
}

const inn = borgoLine.nearest(984, -648).s
const bays = innParking()
export const borgoCourse = course({
  chain: borgoLine,
  approach: onBorgoApproach,
  lanes: { travel: 2.05, passing: -1.4, giving: 3.6, walking: lane.shoulder - 0.6 },
  lorries: false,
  narrow: [
    { start: bridge.s - bridge.half - 10, end: bridge.s + bridge.half + 10 },
    { start: strait.start - 400, end: strait.end - 400 },
  ],
  turnouts: [
    { s: inn, bays: [bays[1], bays[3]] },
    { s: crest.s, bays: [] },
  ],
  walks: [
    { s: inn + 74, side: 1, pair: true },
    { s: 470, side: -1, pair: false },
    { s: 640, side: 1, pair: true },
    { s: crest.s - 58, side: -1, pair: true },
    { s: crest.s + 120, side: 1, pair: false },
    { s: 1330, side: -1, pair: true },
    { s: borgoLength - 330, side: 1, pair: false },
  ],
  limit: () => 13.5,
})
