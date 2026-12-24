import { mix, type Surface } from '../fabrication.ts'
import type { Pane } from './card.ts'

/** The windscreen as a surface: u across, v from the scuttle to the header.
 * The bake measured its centre line and one lower corner. */
export function screenSurface({ foot, head, low, high, corner }: Pane): Surface {
  const back = corner[2] - mix(foot[1], head[1], Math.max(0, corner[1] - foot[0]) / (head[0] - foot[0]))
  const bow = Math.max(0, back) / Math.max(0.1, corner[0] ** 2)
  return (u, v) => {
    const x = (2 * u - 1) * mix(low, high, v)
    return [x, mix(foot[0], head[0], v), mix(foot[1], head[1], v) + bow * x * x]
  }
}

const single = [2, 11]
/** Parked arms, their length and the angle they sweep. */
export function sweepOf(style: number, screen: Pane) {
  const height = Math.hypot(screen.head[0] - screen.foot[0], screen.head[1] - screen.foot[1])
  const one = single.includes(style)
  const reach = Math.min((screen.low + screen.high) / 2 - 0.05, height - 0.05)
  return { left: one ? 0 : -reach, right: one ? 0 : 0.007, reach, arc: one ? 2.838 : 1.425 }
}
