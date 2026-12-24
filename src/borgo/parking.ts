import type { Point, Pose } from '../world.ts'
import { borgoLine, borgoLength, bridge, castleLine, strait, yards } from './terrain.ts'

/** Bays along the north and south edges of the yard, noses to the fence.
 * The porch, the bus stop and the way in from the road stay open. */
export function innParking(): Pose[] {
  const { x, z } = yards.inn
  return [0, 1, 2, 3, 4, 5].map((i) => ({
    x: x - 7 + (i >> 1) * 3.5,
    z: z + (i % 2 ? -16.5 : 16.5),
    yaw: i % 2 ? 0 : Math.PI,
  }))
}

/** Along the west side of the turning place, facing away from the gate. */
export function castleParking(): Pose[] {
  const { x, z } = yards.gate
  return [0, 1, 2, 3].map((i) => ({ x: x - 9.6, z: z + 3 + i * 3.4, yaw: Math.PI / 2 }))
}

/** Marked bays nearby first, then the shoulder on the driver's right. The
 * caller checks the footprint and both doors against live traffic. */
export function borgoParking(origin: Point): Pose[] {
  const square = (a: Point) => (a.x - origin.x) ** 2 + (a.z - origin.z) ** 2
  const choices = [...innParking(), ...castleParking()].filter((p) => square(p) < 68 ** 2)
  const here = borgoLine.nearest(origin.x, origin.z),
    drive = castleLine.nearest(origin.x, origin.z)
  const [line, side, p] = drive.distance < here.distance ? [castleLine, 2.1, drive] : [borgoLine, 4.1, here]
  for (let i = -6; i <= 6; i++) {
    const s = p.s + i * 6.7
    if (s < 19 || s > line.length - 19) continue
    if (line === borgoLine && (s < strait.end - 380 || s > borgoLength - 200 || Math.abs(s - bridge.s) < 24))
      continue
    for (const right of [-side, side]) {
      const { x, z, yaw } = line.at(s, right)
      choices.push({ x, z, yaw: right > 0 ? yaw : Math.atan2(-Math.sin(yaw), -Math.cos(yaw)) })
    }
  }
  return choices.sort((a, b) => square(a) - square(b))
}
