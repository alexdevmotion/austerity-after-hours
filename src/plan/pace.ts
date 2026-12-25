import type { Pose } from '../world.ts'
import { ghostAt, type Run } from './archive.ts'

// Crossing times at the near edge of each 12 m checkpoint. The state car takes
// the right lane on both straights and steers through each intersection.
// Tangents are velocities in m/s, so the two arcs join without a speed jump.
// It corners at 0.75 g, as a good driver in a Dacia would.
export const rallySplits = [12.7, 26.7, 45.9, 61.3, 76]
type Key = [time: number, x: number, z: number, vx: number, vz: number]
const keys: Key[] = [
  // The minister's son was granted a rolling start and twelve free metres.
  [0, 149, 303.5, 6, 0],
  [4, 199, 303.5, 15.8, 0],
  [10.1, 263, 303.5, 9.8, 0],
  [rallySplits[0], 288.55, 303.5, 10.5, 0],
  [14.9, 303.5, 288.55, 0, -10.5],
  [rallySplits[1], 303.5, 51.45, 0, -23.2],
  [42.5, 303.5, -246.2, 0, -15],
  [rallySplits[2], 303.5, -288.55, 0, -10.5],
  [48.1, 288.55, -303.5, -10.5, 0],
  [rallySplits[3], 35.45, -303.5, -22.5, 0],
  [rallySplits[4], -288.55, -303.5, -21, 0],
  [78.4, -338, -303.5, -19.5, 0],
]

export function paceAt(run: Run | undefined, time: number): Pose {
  if (run) return ghostAt(run, time)
  if (time <= 0) return { x: keys[0][1], z: keys[0][2], yaw: -Math.PI / 2 }
  let i = 1
  while (i < keys.length - 1 && keys[i][0] < time) i++
  const a = keys[i - 1],
    b = keys[i],
    d = b[0] - a[0],
    u = Math.min((time - a[0]) / d, 1)
  const mix = (k: number) =>
    a[k] + (b[k] - a[k]) * u * u * (3 - 2 * u) + d * u * (1 - u) * ((1 - u) * a[k + 2] - u * b[k + 2])
  const dir = (k: number) =>
    (b[k] - a[k]) * 6 * u * (1 - u) + d * ((3 * u * u - 4 * u + 1) * a[k + 2] + (3 * u * u - 2 * u) * b[k + 2])
  return { x: mix(1), z: mix(2), yaw: Math.atan2(-dir(1), -dir(2)) }
}
