import { entrances, inside } from '../../../carpati/places.ts'
import { terraces } from '../../../carpati/terrain.ts'

const low = entrances.cableLow
const high = entrances.cableHigh
export const lineLength = Math.hypot(high.x - low.x, high.z - low.z)
export const gauge = 3.1
export const grip = 6.24
export const platform = 3.12
export const rail = platform + grip
export const lineAt = (t: number, x = 0) => inside(low, x, t * lineLength)

// The intermediate saddles follow the folds in the valley. Keep the centre
// mast clear of the bends and the two side tracks clear of the pilings.
export const saddles = [
  { t: 0, y: terraces.falls.y + rail },
  { t: 0.16, y: 151 },
  { t: 0.38, y: 179 },
  { t: 0.655, y: 213 },
  { t: 0.926, y: 250.5 },
  { t: 1, y: terraces.summit.y + rail },
]
const dip = [2.4, 3.85, 5.46, 4.81, 0.68]

function span(i: number, t: number) {
  const a = saddles[i],
    b = saddles[i + 1]
  const u = (t - a.t) / (b.t - a.t)
  return a.y + (b.y - a.y) * u - 4 * dip[i] * u * (1 - u)
}

/** The haul rope and the carriages sample one curve. The saddle has a
 * finite radius, so the change of grade rolls over the head of the tower. */
export function rope(t: number) {
  const r = 2.25 / lineLength
  for (let i = 1; i < saddles.length - 1; i++) {
    const k = saddles[i].t
    if (t <= k - r) return span(i - 1, t)
    if (t < k + r) {
      const u = (t - k + r) / (2 * r)
      const y = span(i - 1, t)
      return y + (span(i, t) - y) * u * u * (3 - 2 * u)
    }
  }
  return span(saddles.length - 2, t)
}

export function tangent(t: number) {
  const r = 1.04 / lineLength
  return Math.atan2(rope(t + r) - rope(t - r), 2.08)
}

export function smooth(a: number, b: number, x: number) {
  const f = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return f * f * (3 - 2 * f)
}

/** Hold for the door latches, ease into line speed, coast, then brake
 * symmetrically. Applies in both directions, including after a skipped trip. */
export function crossing(t: number) {
  const u = Math.max(0, Math.min(1, (t - 0.023) / 0.954))
  const r = 0.083
  const p = Math.min(u, 1 - u)
  const d = (p < r ? (p * p) / (2 * r) : p - r / 2) / (1 - r)
  return u < 0.5 ? d : 1 - d
}
