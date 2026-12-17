/** Shared waterline and seat-space inputs. Both loops wrap at phase 1. */
export type SwimPose = { phase: number; effort: number; immersion: number; fast?: boolean }
export type RowPose = { phase: number; effort: number }

const unit = (value: number) => Math.min(1, Math.max(0, value))
const smooth = (value: number) => {
  const x = unit(value)
  return x * x * (3 - 2 * x)
}

/** The bench top is the origin and the rower looks down local −Z.
 * Port/starboard follow the boat. Side −1 is the rower's left hand. */
export const oarlock = (side: -1 | 1) => ({ x: side * 0.72, y: 0.155, z: -0.355 })

/** Scull while wading. Extend the full stroke only when there is
 * enough depth for the leg kick and the underside of the hand. */
export function swimEffort(pose: SwimPose) {
  return unit(pose.effort) * smooth((pose.immersion - 0.601) / 0.376)
}

export function inhale({ phase, fast }: SwimPose) {
  const cycle = Math.cos((phase - (fast ? 0.733 : 0.394)) * 2 * Math.PI)
  return smooth(fast ? (cycle + 0.205) / 1.165 : (cycle + 0.39) / 1.39)
}

export function rowDrive(phase: number) {
  const t = phase - Math.floor(phase)
  return t < 0.46 ? smooth(t / 0.46) : 1 - smooth((t - 0.46) / 0.54)
}

/** Catch facing the stern, draw to the ribs at .46, lower, then feather
 * forward. The boat and hands share this arc, even at partial effort. */
export function rowGrip(side: -1 | 1, { phase, effort }: RowPose) {
  const t = phase - Math.floor(phase)
  const reach = unit(effort)
  const drive = rowDrive(phase)
  const lifted = smooth(t / 0.08) * (1 - smooth((t - 0.358) / 0.121))
  const lock = oarlock(side)
  // Keep the last few centimetres of each handle in front of the vest.
  // On the return, clear the lap before lowering over the knees.
  const y = 0.112 + reach * (-0.028 + 0.136 * lifted + 0.055 * drive * (1 - 0.5 * lifted))
  const z = -0.02 + reach * (0.397 * drive - 0.232)
  const lever = 0.602
  return { x: lock.x - side * Math.sqrt(lever * lever - y * y - z * z), y: lock.y + y, z: lock.z + z }
}

/** Catmull-Rom interpolation keeps position and speed continuous at the
 * catch, including when a replay samples phases across the loop boundary. */
export function strokeCurve(keys: number[][], phase: number, axis: number) {
  const count = keys.length,
    x = phase * count,
    i = Math.floor(x),
    t = x - i
  const a = keys[(i + count - 1) % count][axis],
    b = keys[i % count][axis]
  const c = keys[(i + 1) % count][axis],
    d = keys[(i + 2) % count][axis]
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}
