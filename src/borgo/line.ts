import { chain } from '../carpati/terrain/chain.ts'
import { survey } from './survey.ts'

/** DN17 over the Borgo Pass, from the eastern avenue to the northern one.
 * It crosses the strait, passes the inn, turns back under the castle rock,
 * takes the crest and drops in three bends to the lake. */
export const borgoRoad = survey([
  [984, 400, 0],
  [984, 436, 0],
  [984, 472, 1.6],
  [984, 508, 4.2],
  [984, 544, 6.4],
  [984, 580, 7],
  [984, 616, 7],
  [984, 652, 7],
  [984, 688, 7],
  [986, 724, 7.6],
  [1004, 758, 9.8],
  [1036, 782, 12.7],
  [1074, 792, 15.8],
  [1112, 800, 18.9],
  [1146, 820, 22],
  [1164, 852, 25],
  [1160, 888, 28],
  [1138, 916, 30.8],
  [1104, 930, 33],
  [1068, 930, 34],
  [1032, 924, 34],
  [996, 922, 33.6],
  [960, 918, 33.6],
  [924, 916, 34.6],
  [890, 926, 37],
  [864, 950, 40.2],
  [852, 982, 43.2],
  [852, 1016, 44.6],
  [852, 1050, 44],
  [842, 1084, 41.6],
  [818, 1112, 38.6],
  [784, 1132, 35.4],
  [748, 1142, 32.4],
  [710, 1138, 29.6],
  [682, 1112, 26.6],
  [686, 1076, 23.6],
  [716, 1056, 20.8],
  [752, 1052, 18],
  [784, 1038, 15.2],
  [794, 1006, 12.4],
  [774, 980, 9.8],
  [742, 974, 7],
  [708, 980, 4.2],
  [676, 984, 1.6],
  [644, 984, 0.2],
  [614, 984, 0],
  [584, 984, 0],
  [548, 984, 0],
  [512, 984, 0],
  [474, 984, 0],
  [436, 984, 0],
  [400, 984, 0],
])
export const borgoLine = chain(borgoRoad)
export const borgoLength = borgoLine.length

/** The crest, where the castle's gravel drive leaves the highway. */
export const crest = borgoLine.nearest(852, -1016)
/** Carriageway half-widths and the edge of the shoulder. */
export const lane = { highway: 4.1, drive: 3.2, shoulder: 5.6, verge: 8 } as const

/** Gravel drive from the crest to the turning place before the gate. */
export const castleRoad = survey(
  [
    [crest.x, -crest.z, 44.6],
    [876, 1017, 44.6],
    [900, 1026, 45.4],
    [916, 1048, 47.6],
    [918, 1078, 50.4],
    [924, 1108, 53.2],
    [946, 1130, 55.8],
    [974, 1138, 58.4],
    [998, 1126, 61],
    [1006, 1100, 63.4],
    [1000, 1074, 65.6],
    [997, 1048, 66],
    [997, 1026, 66],
  ],
  (y, x, z) => {
    // The first metres lie on the highway itself.
    const p = borgoLine.nearest(x, z)
    const t = Math.min(1, Math.max(0, (p.distance - lane.verge) / 10))
    return p.y + (y - p.y) * t * t * (3 - 2 * t)
  }
)
export const castleLine = chain(castleRoad)
export const castleLength = castleLine.length
