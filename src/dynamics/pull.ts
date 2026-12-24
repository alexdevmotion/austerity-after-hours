import { clamp } from '../world.ts'
import { torque } from './gearbox.ts'
import { specFor, type Spec } from './specs.ts'

/** Metres per second between the entries of a table. */
const pitch = 2
const entries = 50
const tables = new Map<number, Float32Array>()

/** What a flat pedal gives at this speed on the level, m/s², from the same
 * engine, gears, tyres and air as the car the player drives. */
function flatOut(spec: Spec, speed: number) {
  let force = 0
  for (const gate of spec.gates) {
    const rev = Math.max(0.45, speed / gate)
    const spun = (2 * spec.flywheel) / gate ** 2 / spec.mass
    force = Math.max(force, ((spec.watts / gate) * torque(spec, rev)) / (1 + spun))
  }
  let hold = 0
  for (const p of spec.wheels) if (p.driven) hold += p.load * spec.tread.grip * 0.9
  // Gear changes and a clutch foot cost a tenth of it.
  return (Math.min(hold, force * 0.9) - spec.drag * speed * speed) / spec.mass - spec.roller * 9.81
}

export function pull(style: number, speed: number) {
  let table = tables.get(style)
  if (!table) {
    const spec = specFor(style)
    tables.set(style, (table = Float32Array.from({ length: entries }, (_, i) => flatOut(spec, i * pitch))))
  }
  const at = clamp(Math.abs(speed) / pitch, 0, entries - 1.001)
  const i = Math.floor(at)
  return table[i] + (table[i + 1] - table[i]) * (at - i)
}

/** The speed a driver can reach by the end of this tick. Everyone on the road
 * gathers speed like the car they sit in, and only the brakes are immediate.
 * `effort` tunes the engine; `least` keeps the last few km/h within reach. */
export function gather(
  a: { style: number; longitudinal: number },
  speed: number,
  dt: number,
  effort = 1,
  least = 0.5
) {
  const now = Math.max(0, a.longitudinal)
  return speed <= now ? speed : Math.min(speed, now + Math.max(least, pull(a.style, now) * effort) * dt)
}

// The pass is drawn at a fraction of its real length, so its steepest tarmac
// is only 8%. This is the extra pull that makes a compressed ramp cost the
// engine as much as the full climb. It arrives over that first 8%.
const ramp = 0.08
/** How much of the climbing resistance applies, from level ground to 1. */
export const strain = (grade: number) => clamp(grade / ramp, 0, 1)
/** Deceleration asked by the metres that the map leaves out, m/s². A lorry
 * pays less of it: it must still crawl over the top in first gear. */
export const haul = (style: number, grade: number) => Math.min(1, 0.33 * pull(style, 0)) * strain(grade)
/** Everything a climb takes from a car pointed up it, before engine and air. */
export const uphillPull = (style: number, grade: number) =>
  (9.81 * grade) / Math.hypot(1, grade) + haul(style, grade)
