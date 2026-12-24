import { MathUtils } from 'three'

const { smoothstep: smooth, clamp } = MathUtils

/** Seconds the change takes at its natural pace. */
export const turnLength = 7.6

/** Everything the change drives, as shares from 0 (Vlad) to 1 (the Count).
 * A pure function of `t`, so a scene can be scrubbed in either direction. */
export type TurnFrame = {
  t: number
  /** The shadow goes first, before anything is wrong with the man. */
  shadow: number
  /** Colour leaves the velvet and the skin. */
  drain: number
  /** The dress burns away upwards from the hem and becomes the other. */
  cloth: number
  /** Curls draw back into the widow's peak. */
  hair: number
  moustache: number
  eyes: number
  /** The body: 0 upright, 1 at the height of the struggle, 0 again. */
  struggle: number
  /** Bats and smoke that leave the hem. */
  bats: number
  smoke: number
  /** For the room: brightness of every flame, how far flames lean (−1..1)
   * and how blue the air is. */
  flame: number
  lean: number
  cold: number
}
export function turning(t: number, reduced = false): TurnFrame {
  t = clamp(t, 0, 1)
  const hump = (a: number, b: number, c: number, d: number) => smooth(t, a, b) * (1 - smooth(t, c, d))
  const calm = reduced ? 0 : 1
  return {
    t,
    shadow: smooth(t, 0.06, 0.34),
    drain: smooth(t, 0.12, 0.5),
    cloth: smooth(t, 0.36, 0.82),
    hair: smooth(t, 0.3, 0.72),
    moustache: smooth(t, 0.34, 0.58),
    eyes: smooth(t, 0.62, 0.84),
    struggle: hump(0.14, 0.38, 0.6, 0.86) * (reduced ? 0.45 : 1),
    bats: hump(0.4, 0.55, 0.9, 1) * calm,
    smoke: hump(0.3, 0.5, 0.78, 0.98) * (reduced ? 0.4 : 1),
    flame: 1 - (reduced ? 0.45 : 0.78) * hump(0.05, 0.3, 0.7, 0.96),
    lean: hump(0.02, 0.22, 0.66, 0.95) * calm,
    cold: hump(0.1, 0.4, 0.8, 1),
  }
}
