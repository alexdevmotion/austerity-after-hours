import { FarmRig, smooth, type P } from './rig.ts'

/** One step forward and back in an in-place cycle. The ankle stays planted
 * throughout each pause, even as the mass of the body rolls over the foot. */
export function leg(
  f: FarmRig,
  name: string,
  hip: P,
  bend: P,
  foot: P,
  offset: number,
  stride = 0.043,
  lift = 0.048
) {
  const upper = f.joint(name, hip)
  const lower = f.joint(name + 'Knee', bend, upper)
  const paw = f.joint(name + 'Foot', foot, lower)
  const a0 = Math.atan2(bend[2] - hip[2], hip[1] - bend[1])
  const b0 = Math.atan2(foot[2] - bend[2], bend[1] - foot[1])
  const side = Math.sign(a0 - b0) || 1
  const l1 = Math.hypot(hip[1] - bend[1], bend[2] - hip[2])
  const l2 = Math.hypot(bend[1] - foot[1], foot[2] - bend[2])
  function plant(clock: number, dy: number, dz: number, pace = 1) {
    const p = (clock + offset) % 1
    const a = smooth(p, 0.0, 0.078),
      b = smooth(p, 0.5, 0.584)
    const swing = Math.sin(Math.PI * (a - b))
    const y = hip[1] + dy - foot[1] - lift * swing * pace
    const z = foot[2] + stride * (1 - 2 * (a - b)) * pace - hip[2] - dz
    const d = Math.min(l1 + l2 - 0.00001, Math.max(Math.abs(l1 - l2) + 0.00001, Math.hypot(y, z)))
    const thigh = Math.atan2(z, y) + side * Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))
    const calf = Math.atan2(z - l1 * Math.sin(thigh), y - l1 * Math.cos(thigh))
    upper.position.y = hip[1] + dy
    upper.position.z = hip[2] + dz
    upper.rotation.x = a0 - thigh
    lower.rotation.x = b0 - calf - upper.rotation.x
    paw.rotation.x = calf - b0 + 0.129 * swing * pace
  }
  return { upper, lower, paw, plant }
}
