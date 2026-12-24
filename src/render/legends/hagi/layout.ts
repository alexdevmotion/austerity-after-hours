import { goal, northGoal, pitch } from '../../../legends/hagi/places.ts'

export { goal, northGoal, pitch }
/** Everything built around the pitch, in street coordinates. The cinder
 * track runs down both sides, the terraces stand behind it. */
export const west = pitch.x - pitch.w / 2
export const east = pitch.x + pitch.w / 2
export const plot = { x0: 1040, x1: 1168.4, z0: 212.6, z1: 349.6 } as const
export const track = { inner: 2.6, width: 6.6 } as const
/** Steps behind the south goal. `terrace` in ball.ts climbs with these. */
export const kop = { z: goal.z + 7.6, x: pitch.x, w: 62, steps: 10, rise: 0.42, tread: 0.8, base: 0.95 } as const
/** The open side, under the poplars. */
export const flank = { x: east + 11.4, z: pitch.z + 2, w: 84, steps: 7, rise: 0.4, tread: 0.8, base: 0.5 } as const
/** Covered seats with the changing rooms underneath. */
export const tribune = {
  x: west - 12,
  z: pitch.z + 1,
  w: 52,
  steps: 9,
  rise: 0.46,
  tread: 0.92,
  base: 1.3,
} as const
export const mastHeight = 25.5
/** Clockwise from the north-east, whose lamps cast the real shadows. */
export const masts = [
  { x: east + 13.2, z: pitch.z - 47 },
  { x: east + 13.2, z: pitch.z + 49 },
  { x: west - 15, z: pitch.z + 46 },
  { x: west - 15, z: pitch.z - 40 },
] as const
export const gate = { x: plot.x0 + 8, z: plot.z0 + 26, w: 9 } as const
export const scoreboard = { x: pitch.x + 19.5, z: kop.z + kop.steps * kop.tread - 0.6, y: 7.6 } as const
/** Boards stand 5.4 m behind each goal and along the inside of the track. */
export const boardGap = 5.4
