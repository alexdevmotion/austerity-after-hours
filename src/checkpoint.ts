import { insidePass } from './carpati.ts'
import type { Save } from './simulation.ts'
import { perimeterLimit } from './fringe.ts'
import { stages } from './story.ts'
import { kiosks, type Pose } from './world.ts'

export const holdDuration = 25
export const validPose = (p: Pose) =>
  !!p &&
  [p.x, p.z, p.yaw].every(Number.isFinite) &&
  (Math.max(Math.abs(p.x), Math.abs(p.z)) <= perimeterLimit || insidePass(p))

/** Campaign and outing checkpoints use the same street geometry and bounds. */
export function validCheckpoint(s: Save) {
  return !!(
    s &&
    stages.includes(s.stage) &&
    typeof s.driving === 'boolean' &&
    typeof s.upstairs === 'boolean' &&
    (!s.upstairs || (!s.driving && (s.stage === 'desk' || s.stage === 'free'))) &&
    (s.stage !== 'desk' || s.upstairs) &&
    Array.isArray(s.hacked) &&
    s.hacked.every((i) => Number.isInteger(i) && i >= 0 && i < kiosks.length) &&
    Number.isInteger(s.stars) &&
    s.stars >= 0 &&
    s.stars <= 5 &&
    Number.isFinite(s.best) &&
    Number.isFinite(s.signal) &&
    s.signal >= 0 &&
    s.signal <= holdDuration &&
    Number.isFinite(s.integrity) &&
    s.integrity >= 0 &&
    s.integrity <= 100 &&
    [s.hero, s.car].every(validPose)
  )
}
