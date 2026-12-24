import { inPass } from '../carpati.ts'
import { onBorgoHills } from '../borgo.ts'
import type { Point, Pose } from '../world.ts'
import { elevation, nearestPass, passAt, passLength, terraces } from './terrain.ts'

const square = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2

/** First eleven metres of each courtyard are for cars. Leave the axis
 * from the road to the front entrance open for people on foot. */
export function terraceParking(id: keyof typeof terraces): Pose[] {
  const t = terraces[id],
    c = Math.cos(t.yaw),
    s = Math.sin(t.yaw)
  const choices: Pose[] = []
  const yaw = Math.atan2(-s, -c)
  for (let n = 0; n < 6; n++)
    for (const sign of [1, -1]) {
      const x = sign * (5 + n * 3.6)
      if (Math.abs(x) + 1.65 > t.w / 2) continue
      choices.push({ x: t.x + c * x - 7.2 * s, z: t.z - s * x - 7.2 * c, yaw })
    }
  return choices
}

/** The caller checks the footprint and both doors against live traffic.
 * Away from a turnout, use the shoulder on the driver's right. */
export function mountainParking(origin: Point): Pose[] {
  const choices: Pose[] = []
  for (const id of Object.keys(terraces) as (keyof typeof terraces)[]) {
    if (square(terraces[id], origin) < 68 ** 2) choices.push(...terraceParking(id))
  }
  const byDistance = (a: Pose, b: Pose) => square(origin, a) - square(origin, b)
  const here = nearestPass(origin.x, origin.z)
  for (let i = -6; i <= 6; i++) {
    const s = here.s + i * 6.7
    if (s < 19 || s > passLength - 19) continue
    for (const side of [-1, 1]) {
      const p = passAt(s, side * 5.61)
      choices.push({ x: p.x, z: p.z, yaw: side > 0 ? p.yaw : Math.atan2(-Math.sin(p.yaw), -Math.cos(p.yaw)) })
    }
  }
  // At a bus shelter a bay may be behind its glass wall. Prefer the
  // nearest clear door, whether on the verge or in a marked bay.
  return choices.sort(byDistance)
}

/** Every hill the engine has to work on, with the climb off each bridge. */
export const inMountains = (p: Point) => inPass(p) || onBorgoHills(p)

const chord = 5
/** Signed rise/run along the car's actual forward axis. A short chord
 * smooths the sampled centreline and naturally reverses on the way back. */
export function mountainGrade(car: Pose) {
  if (!inMountains(car)) return 0
  const dx = (Math.sin(car.yaw) * chord) / 2,
    dz = (Math.cos(car.yaw) * chord) / 2
  const rise = elevation(car.x - dx, car.z - dz) - elevation(car.x + dx, car.z + dz)
  return Math.max(-0.3, Math.min(1.2, rise / chord))
}

/** The same slope measured across the car, positive when the left side is
 * higher and gravity pulls towards its right-hand wheels. */
export function mountainCamber(car: Pose) {
  if (!inMountains(car)) return 0
  const dx = (Math.cos(car.yaw) * chord) / 2,
    dz = (-Math.sin(car.yaw) * chord) / 2
  const rise = elevation(car.x - dx, car.z - dz) - elevation(car.x + dx, car.z + dz)
  return Math.max(-1.2, Math.min(1.2, rise / chord))
}
