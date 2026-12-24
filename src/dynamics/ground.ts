import { inPass } from '../carpati.ts'
import { elevation } from '../carpati/terrain.ts'
import { noise } from '../carpati/terrain/noise.ts'
import { inBorgo } from '../borgo.ts'
import { nearestRoad } from '../borgo/terrain.ts'
import { surfaceAt } from '../borgo/surface.ts'
import { snowCover } from '../life/weather.ts'
import { sandy } from '../litoral.ts'
import { inCapital } from '../outer-capital.ts'
import { roadEdge } from '../outer.ts'
import { surfaceWater, wheelGround } from '../render/pavement.ts'
import { clamp } from '../world.ts'
import type { Surface } from './contract.ts'

/** Friction against dry asphalt, how far the tread slips before it peaks, how
 * much is left when it slides, rolling drag, height of the bumps in metres. */
type Feel = { grip: number; slip: number; slide: number; drag: number; rough: number; wet: number }
const feels: Record<Surface, Feel> = {
  asphalt: { grip: 1, slip: 1, slide: 1, drag: 0, rough: 0.0035, wet: 1 },
  cobble: { grip: 0.86, slip: 1.1, slide: 1, drag: 0.004, rough: 0.011, wet: 0.86 },
  gravel: { grip: 0.68, slip: 1.9, slide: 1.18, drag: 0.022, rough: 0.013, wet: 1.15 },
  grass: { grip: 0.57, slip: 1.8, slide: 1.12, drag: 0.085, rough: 0.024, wet: 0.92 },
  mud: { grip: 0.47, slip: 2.2, slide: 1.2, drag: 0.11, rough: 0.02, wet: 0.96 },
  snow: { grip: 0.34, slip: 1.8, slide: 1.15, drag: 0.04, rough: 0.014, wet: 1.2 },
  rail: { grip: 0.8, slip: 0.9, slide: 1, drag: 0, rough: 0.002, wet: 0.62 },
}

/** What one tyre stands on. Reused every step. */
export type Patch = {
  /** World height with every bump, and of the smooth ground that is drawn. */
  height: number
  level: number
  surface: Surface
  grip: number
  slip: number
  slide: number
  drag: number
  /** Water under the tread, 0 to 1. */
  wet: number
  /** Loose material, 0 to 1. */
  loose: number
}
export const patch = (): Patch => ({
  height: 0,
  level: 0,
  surface: 'asphalt',
  grip: 1,
  slip: 1,
  slide: 1,
  drag: 0,
  wet: 0,
  loose: 0,
})

/** Water on the open road under this much rain. Roads below the trees of the
 * two mountain corners never quite dry. Spray and grip read the same film. */
export const roadFilm = (x: number, z: number, rain: number) =>
  Math.max(0.62 * rain, inPass({ x, z }) ? 0.34 : inBorgo({ x, z }) ? 0.52 : 0)

const ridge = (d: number, half: number) => {
  const t = Math.max(0, 1 - Math.abs(d) / half)
  return t * t * (3 - 2 * t)
}
const lane = (v: number) => Math.abs(v - 100 * Math.round(v / 100))

/** Painted and laid details of the city sheet: the stone lip of the pavement,
 * the tram rails on Bd. Unirii, and the settled patches where puddles stand. */
function street(x: number, z: number, out: Patch) {
  const ax = Math.abs(x),
    az = Math.abs(z)
  if (Math.max(ax, az) < 404) {
    const r = Math.min(lane(x), lane(z))
    out.height += 0.042 * ridge(r - 8.04, 0.28)
    if (r > 8.2) out.height += 0.012
    const rail = Math.abs(Math.abs(Math.abs(z - 100) - 2) - 0.716)
    if (rail < 0.11 && lane(x) > 9) {
      out.height -= 0.007 * ridge(rail, 0.11)
      out.surface = 'rail'
    }
  } else if (inCapital({ x, z })) out.height += 0.066 * ridge(roadEdge(x, z) - 0.14, 0.3)
}

const kinds = ['gravel', 'grass', 'mud', 'snow'] as const
function soil(x: number, z: number, loose: number, wet: number): Surface {
  if (snowCover(x, z) > 0.55) return kinds[3]
  if (sandy(x, z)) return kinds[2]
  if (loose <= 0.65) return kinds[0]
  return wet > 0.55 ? kinds[2] : kinds[1]
}

/** Read the ground under a tyre: the same heights, verges and puddles that are
 * drawn, with bumps small enough to be felt rather than seen. */
export function sampleGround(x: number, z: number, rain: number, out: Patch) {
  const loose = Math.max(0, wheelGround(x, z))
  out.loose = loose
  out.surface = 'asphalt'
  out.height = out.level = elevation(x, z)
  const standing = surfaceWater(x, z, loose)
  // A puddle left from yesterday is a film. Only rain makes it deep enough to
  // float a tyre.
  const pool = loose < 0.05 ? standing * (0.6 + 0.4 * rain) : standing
  const wet = (out.wet = Math.min(1, Math.max(pool, roadFilm(x, z, rain) * (1 - 0.5 * loose))))
  if (!loose) street(x, z, out)
  else out.surface = loose > 0.04 ? soil(x, z, loose, wet) : 'asphalt'
  const feel = feels[out.surface]
  // Between the asphalt and the open verge both lie under the same tyre.
  const t = out.surface === 'asphalt' || out.surface === 'rail' ? 1 : clamp(loose * 2.4, 0, 1)
  const wetting = 1 - (1 - feel.wet) * Math.min(1, wet * 2)
  out.grip = 1 + (feel.grip * wetting - 1) * t
  out.slip = 1 + (feel.slip - 1) * t
  out.slide = 1 + (feel.slide - 1) * t
  out.drag = feel.drag * t
  const rough = feels.asphalt.rough + (feel.rough - feels.asphalt.rough) * t
  out.height +=
    rough * (0.62 * noise(x * 0.83, z * 0.83) + 0.38 * noise(x * 2.3 + 7, z * 2.3)) -
    0.014 * standing * (1 - t * loose)
  // The unfinished stretch of the Borgo road has been driven into a washboard.
  if (loose && inBorgo({ x, z })) {
    const p = nearestRoad(x, z)
    if (!p.drive && p.distance < 5) out.height += 0.006 * (1 - surfaceAt(p.s)) * Math.sin(p.s * 8.1)
  }
  return out
}
