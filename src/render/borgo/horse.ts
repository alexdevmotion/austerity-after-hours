import * as T from 'three'
import { horseStride } from '../../borgo/carter.ts'
import { FarmRig, random, smooth, tau, type Joint, type P } from '../../models/farm/rig.ts'

const bay = 0x6a4128,
  shade = 0x4a2d1d,
  black = 0x1d1715,
  hoof = 0x2a2320,
  leather = 0x2c1f17,
  brass = 0x7d6636,
  tassel = 0xb0251d
/** Ground covered by one full cycle of a walk with the hooves down for
 * `duty` of it. */
const duty = 0.63,
  step = horseStride * duty

/** A two-bone leg that keeps its hoof on the road while the body passes. */
function limb(f: FarmRig, body: Joint, name: string, hip: P, bend: P, foot: P, offset: number) {
  const upper = f.joint(name, hip, body),
    lower = f.joint(name + ' genunchi', bend, upper),
    paw = f.joint(name + ' copită', foot, lower)
  const l1 = Math.hypot(hip[1] - bend[1], bend[2] - hip[2]),
    l2 = Math.hypot(bend[1] - foot[1], foot[2] - bend[2])
  const a0 = Math.atan2(bend[2] - hip[2], hip[1] - bend[1]),
    b0 = Math.atan2(foot[2] - bend[2], bend[1] - foot[1])
  const side = Math.sign(a0 - b0) || 1
  return {
    upper,
    lower,
    paw,
    /** `cycle` in strides, `pace` 0 at rest and 1 at a full walk. */
    move(cycle: number, pace: number, dy: number) {
      const p = (((cycle + offset) % 1) + 1) % 1
      const down = p < duty
      const swing = down ? 0 : (p - duty) / (1 - duty)
      const along = down ? p / duty - 0.5 : 0.5 - smooth(swing, 0, 1)
      const lift = Math.sin(Math.PI * swing) * 0.13 * pace
      // The horse faces −Z, so a planted hoof travels towards +Z.
      const z = foot[2] + along * step * pace - hip[2],
        y = hip[1] + dy - foot[1] - lift
      const d = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-4, Math.hypot(y, z)))
      const thigh = Math.atan2(z, y) + side * Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))
      const calf = Math.atan2(z - l1 * Math.sin(thigh), y - l1 * Math.cos(thigh))
      upper.rotation.x = a0 - thigh
      lower.rotation.x = b0 - calf - upper.rotation.x
      paw.rotation.x = calf - b0 + 0.5 * Math.sin(Math.PI * swing) * pace
    },
  }
}

/** Add a bay cob in working harness to a rig, facing −Z with its shoulders
 * `at` metres along the axis. Returns the walk. */
export function horse(f: FarmRig, frame: Joint, at: number, seed: number) {
  const rng = random(seed * 9137 + 5)
  const q = (x: number, y: number, z: number): P => [x, y, z + at]
  const body = f.joint('Cal', q(0, 1.12, 0), frame)
  const neck = f.joint('Gît cal', q(0, 1.22, -0.52), body)
  const head = f.joint('Cap cal', q(0, 1.68, -0.92), neck)
  const tail = f.joint('Coadă cal', q(0, 1.25, 0.8), body)

  f.skin = body
  f.volume(
    [
      [at - 0.77, 1.09, 0.05, 0.07],
      [at - 0.7, 1.1, 0.17, 0.23],
      [at - 0.48, 1.13, 0.24, 0.31],
      [at - 0.18, 1.1, 0.275, 0.32],
      [at + 0.14, 1.08, 0.3, 0.325],
      [at + 0.44, 1.14, 0.285, 0.3],
      [at + 0.67, 1.17, 0.225, 0.25],
      [at + 0.81, 1.15, 0.12, 0.15],
      [at + 0.85, 1.14, 0.03, 0.05],
    ],
    ([, y]) => (y < 0.86 ? shade : bay),
    18,
    3
  )
  f.skin = ([, y, z]) => [body, neck, smooth(-(z - at), 0.42, 0.66) * smooth(y, 1.02, 1.36)]
  f.volume(
    [
      [0.98, at - 0.5, 0.15, 0.24],
      [1.2, at - 0.57, 0.15, 0.25],
      [1.42, at - 0.7, 0.108, 0.2],
      [1.6, at - 0.84, 0.084, 0.155],
      [1.74, at - 0.93, 0.066, 0.115],
      [1.79, at - 0.95, 0.03, 0.06],
    ],
    bay,
    14,
    3,
    true
  )
  // Mane: broad overlapping locks falling to the off side.
  f.skin = neck
  for (let i = 0; i < 74; i++) {
    const t = rng(),
      y = 1.3 + 0.49 * t,
      z = at - 0.36 - 0.44 * t
    const x = 0.03 + 0.05 * rng(),
      l = 0.16 + 0.12 * rng()
    f.tuft(
      [x * 0.3, y + 0.03, z - 0.035],
      [x * 0.4, y, z + 0.045],
      [x + 0.08, y - l, z - 0.04 * rng()],
      black,
      [1, 0.4, 0]
    )
    f.tuft([0, y + 0.05, z - 0.03], [0, y + 0.02, z + 0.04], [-0.05, y - l * 0.4, z], black, [-0.5, 1, 0])
  }

  f.skin = head
  f.volume(
    [
      [at - 1.43, 1.345, 0.03, 0.035],
      [at - 1.41, 1.36, 0.058, 0.06],
      [at - 1.33, 1.42, 0.056, 0.073],
      [at - 1.21, 1.51, 0.064, 0.094],
      [at - 1.07, 1.62, 0.088, 0.128],
      [at - 0.96, 1.69, 0.088, 0.125],
      [at - 0.86, 1.72, 0.05, 0.08],
    ],
    ([x, y, z]) => (z < at - 1.35 ? shade : Math.abs(x) < 0.03 && y > 1.5 && z < at - 1.0 ? 0xd9cdbb : bay),
    12,
    3
  )
  for (const s of [-1, 1]) {
    f.oval(q(s * 0.06, 1.83, -0.93), [0.026, 0.085, 0.02], bay, 8, 0.05, [-0.12, 0, -0.2 * s])
    f.oval(q(s * 0.083, 1.665, -1.08), [0.014, 0.022, 0.026], 0x120d0b, 8, 0.7)
    f.oval(q(s * 0.036, 1.385, -1.415), [0.013, 0.013, 0.012], black, 6, 0.3)
    // Blinkers, bit and the red tassel that keeps the evil eye away.
    f.oval(q(s * 0.112, 1.68, -1.04), [0.009, 0.062, 0.062], leather, 8, 0.35)
    f.tube([q(s * 0.066, 1.42, -1.32), q(s * 0.094, 1.62, -1.12), q(s * 0.062, 1.79, -0.95)], 0.011, leather)
    f.oval(q(s * 0.07, 1.415, -1.32), [0.012, 0.03, 0.03], brass, 8, 0.6)
    f.volume(
      [
        [1.4, at - 1.02, 0.026, 0.026, s * 0.125],
        [1.5, at - 1.02, 0.024, 0.024, s * 0.122],
        [1.58, at - 1.02, 0.008, 0.008, s * 0.115],
      ],
      tassel,
      7,
      1,
      true
    )
  }
  f.tube([q(-0.066, 1.42, -1.33), q(0, 1.5, -1.345), q(0.066, 1.42, -1.33)], 0.011, leather)
  f.tube([q(-0.09, 1.72, -1.0), q(0, 1.785, -1.06), q(0.09, 1.72, -1.0)], 0.011, leather)
  for (let i = 0; i < 9; i++)
    f.tuft(
      q(-0.03 + 0.007 * i, 1.8, -0.96),
      q(-0.02 + 0.007 * i, 1.8, -1.0),
      q(-0.03 + 0.008 * i, 1.64, -1.13),
      black,
      [0, 0.6, -1]
    )

  f.skin = tail
  f.volume(
    [
      [0.52, at + 0.97, 0.02, 0.02],
      [0.72, at + 0.99, 0.055, 0.05],
      [1.0, at + 0.96, 0.05, 0.05],
      [1.2, at + 0.86, 0.035, 0.035],
      [1.27, at + 0.79, 0.02, 0.02],
    ],
    black,
    8,
    2,
    true
  )

  // Collar, hames, back pad, girth and breeching.
  f.skin = body
  const ring = (z: number, y: number, rx: number, ry: number, tilt: number, r: number, colour: number) => {
    const points: P[] = []
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * tau
      points.push(q(Math.cos(a) * rx, y + Math.sin(a) * ry, z - Math.sin(a) * tilt))
    }
    f.tube(points, r, colour, r, 7, 0.22)
  }
  ring(-0.57, 1.2, 0.2, 0.32, -0.1, 0.045, leather)
  ring(-0.6, 1.2, 0.225, 0.35, -0.1, 0.014, brass)
  ring(-0.16, 1.1, 0.29, 0.345, 0, 0.018, leather)
  ring(0.46, 1.14, 0.297, 0.31, 0, 0.014, leather)
  f.tube([q(0, 1.44, -0.5), q(0, 1.44, -0.16), q(0, 1.46, 0.46)], 0.014, leather)

  const legs: ReturnType<typeof limb>[] = []
  for (const s of [-1, 1])
    for (const front of [true, false]) {
      const x = 0.155 * s,
        z = front ? -0.5 : 0.56
      const l = limb(
        f,
        body,
        (front ? 'Față' : 'Spate') + s,
        q(x, front ? 0.98 : 1.04, z),
        q(x, front ? 0.52 : 0.57, z + (front ? -0.03 : 0.15)),
        q(x, 0.1, z + (front ? 0 : 0.06)),
        // Left hind, left fore, right hind, right fore.
        (s < 0 ? 0 : 0.5) + (front ? 0.75 : 0)
      )
      legs.push(l)
      f.skin = ([, y]) =>
        y > (front ? 0.6 : 0.66)
          ? [l.upper, body, smooth(y, 0.82, 1.1)]
          : [l.lower, l.upper, smooth(y, front ? 0.46 : 0.5, front ? 0.58 : 0.64)]
      const k = front ? 0 : 1
      f.volume(
        [
          [0.13, at + z + 0.06 * k, 0.034, 0.038, x],
          [0.2, at + z + 0.066 * k, 0.033, 0.036, x],
          [0.36, at + z - 0.015 + 0.11 * k, 0.033, 0.038 + 0.008 * k, x],
          [0.52, at + z - 0.028 + 0.17 * k, 0.047, 0.056 + 0.012 * k, x],
          [0.66, at + z - 0.015 + 0.13 * k, 0.057, 0.075 + 0.03 * k, x],
          [0.86, at + z + 0.02 * k, 0.086, 0.12 + 0.07 * k, x],
          [1.06, at + z, 0.09, 0.14 + 0.07 * k, x * 0.85],
        ],
        ([, y]) => (y < 0.5 ? black : y < 0.72 ? shade : bay),
        9,
        2,
        true
      )
      f.skin = l.paw
      f.volume(
        [
          [0.0, at + z - 0.02 + 0.06 * k, 0.062, 0.075, x],
          [0.09, at + z + 0.06 * k, 0.047, 0.052, x],
          [0.14, at + z + 0.06 * k, 0.037, 0.04, x],
        ],
        ([, y]) => (y > 0.1 ? black : hoof),
        9,
        1,
        true
      )
    }

  /** `cycle` counts strides, `pace` fades the walk into standing. */
  return (cycle: number, pace: number, time: number) => {
    const t = time + seed
    const nod = Math.sin(cycle * 2 * tau) * pace
    const graze = 1 - pace
    const dy = 0.014 * nod + 0.004 * Math.sin(t * 1.7) * graze
    body.position.y = 1.12 + dy
    body.rotation.z = 0.014 * Math.sin(cycle * tau) * pace
    neck.rotation.x = -0.1 - 0.055 * nod - graze * (0.12 + 0.1 * smooth(Math.sin(t * 0.21), 0.2, 0.7))
    neck.rotation.y = 0.12 * graze * Math.sin(t * 0.37)
    head.rotation.x = 0.03 * nod + graze * 0.1 * smooth(Math.sin(t * 0.83), 0.8, 1) * Math.sin(t * 9)
    tail.rotation.z = 0.12 * Math.sin(t * 1.3) + 0.4 * smooth(Math.sin(t * 0.47), 0.9, 1) * Math.sin(t * 7)
    tail.rotation.x = 0.05 * nod
    for (const l of legs) l.move(cycle, pace, dy)
  }
}
