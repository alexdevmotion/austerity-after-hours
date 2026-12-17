import * as T from 'three'
import { shoePitch } from './canvas.ts'
import { freeFingers, type Limb, type Solver } from './play.ts'

const { smoothstep: smooth, clamp, lerp } = T.MathUtils
const up = new T.Vector3(0, 1, 0)

export type DiscoStep = { direction: 0 | 1 | 2 | 3; phase: number }

/** One beat at 128 bpm. The stage moves the root with a squared sine
 * while the lifted foot steps out, plants and returns to a shared stance. */
export function discoFloor(actor: T.Object3D, hips: T.Object3D, limbs: Limb[], solver: Solver, dress: boolean) {
  const { foot, point, pole, solve } = solver
  const head = actor.getObjectByName('Head')!,
    neck = actor.getObjectByName('Neck')!
  const chest = actor.getObjectByName('Spine2')!,
    spine = actor.getObjectByName('Spine')!
  const turn = new T.Quaternion(),
    euler = new T.Euler()
  const across = new T.Vector3(),
    fingers = new T.Vector3(),
    thumb = new T.Vector3(),
    basis = new T.Matrix4()
  const pointing = freeFingers(actor).map((digits) => digits.filter((d) => d.bone.name.includes('Index')))

  return function step(time: number, seed: number, { direction, phase }: DiscoStep) {
    const p = clamp(phase, 0, 1)
    const side = direction === 0 || direction === 1 ? 1 : -1
    const front = direction === 1,
      back = direction === 2,
      horizontal = !back && !front
    const root = Math.sin(p * Math.PI) ** 2
    const stretch = smooth(p, 0.029, 0.432) * (1 - smooth(p, 0.619, 1))
    const rise = Math.sin(Math.PI * Math.min(1, Math.min(p, 1 - p) / 0.419)) ** 2
    const accent = smooth(p, 0.014, 0.457) * (1 - smooth(p, 0.558, 0.986))
    const hipRoll = Math.sin(time * 3.35 + seed * 0.5)
    const swing = Math.sin(p * Math.PI * 2) * root
    const length = limbs[0].leg[1].position.y + limbs[0].leg[2].position.y
    const { position, scale } = actor
    const floor = length + 0.135
    const drop = 0.067 + (back ? (dress ? 0.153 : 0.214) : front ? -0.019 : 0.018) * root + 0.025 * rise
    position.set(hips.position.x * scale.x, (floor - hips.position.y - drop) * scale.y, hips.position.z * scale.z)
    hips.quaternion.premultiply(turn.setFromAxisAngle(up, -0.156 * side * root))
    const pitch = 0.113 + (back ? 0.365 : front ? -0.191 : -0.017) * accent
    const lean = 0.051 * hipRoll + (horizontal ? -0.197 * side : front ? 0.086 : -0.126) * accent
    const twist = (horizontal ? 0.473 : front ? 0.503 : 0.425) * side * accent
    spine.rotateX(pitch * 0.675)
    chest.rotateX(pitch * 0.325)
    chest.rotateY(twist + 0.174 * swing)
    spine.rotateZ(lean * 0.53)
    chest.rotateZ(lean * 0.47)
    head.rotateY(-twist * 0.347 + 0.086 * hipRoll)
    neck.rotateX(-pitch * 0.475)
    head.rotateX(-pitch * 0.52 + (front ? -0.176 : back ? 0.063 : 0.043) * accent + 0.079 * swing)
    head.rotateZ(-lean * 0.4)
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      const lead = side === sign
      const stroke = lead ? stretch : 0
      const lift = lead ? rise : 0
      const dx = horizontal ? side * (0.248 * stroke - 0.145 * root) : 0
      const dz = horizontal ? 0 : side * ((dress ? 0.249 : 0.327) * stroke - 0.112 * root)
      const x = sign * 0.147 + dx,
        z = sign * 0.044 + dz
      point.set(
        (x + position.x) / scale.x,
        0.103 + (lift * (front ? 0.129 : 0.08) - position.y) / scale.y,
        (z + position.z) / scale.z
      )
      pole.set(sign * 0.24 + 0.081 * hipRoll, 0.13, 1)
      foot.setFromEuler(euler.set(shoePitch + 0.237 * lift, sign * (0.103 + 0.211 * stroke), Math.PI, 'YXZ'))
      solve(limbs[i].leg, 1, true)

      // Point out to the sides, reach overhead or sink both hands toward
      // the floor. The opposite elbow counters the lead shoulder.
      const extended = horizontal ? lead : front ? !lead : false
      const reach = extended ? (horizontal ? 0.742 : 0.409) : back ? 0.342 : 0.151
      const height = extended ? (horizontal ? 1.643 : 2.055) : back ? 0.764 : horizontal ? 1.241 : 0.958
      const depth = extended ? (horizontal ? 0.193 : 0.097) : back ? 0.451 : horizontal ? 0.327 : 0.206
      const cross = extended ? (horizontal ? 0.922 : 0.44) : back ? 0.27 : -0.52
      const pitchFinger = extended ? (horizontal ? 0.339 : 0.906) : back ? -0.827 : horizontal ? 0.26 : -0.49
      const angle = Math.sin(time * 4.9 + seed) * 0.059
      fingers
        .set(
          sign * lerp(-0.321, cross, accent),
          lerp(0.072 + angle, pitchFinger, accent),
          lerp(0.877, extended ? 0.122 : 0.568, accent)
        )
        .normalize()
      across.set(-1, -sign * 0.503, -sign * 0.162)
      across.addScaledVector(fingers, -across.dot(fingers)).normalize()
      foot.setFromRotationMatrix(basis.makeBasis(across, fingers, thumb.crossVectors(across, fingers)))
      point.set(
        sign * lerp(0.239, reach, accent),
        lerp(1.123 + sign * 0.044 + angle, height, accent),
        lerp(0.284, depth, accent)
      )
      point.addScaledVector(fingers, -0.086)
      pole.set(sign * (0.91 + 0.28 * accent), -0.731 + 0.619 * Number(extended) * accent, -0.327)
      solve(limbs[i].arm, 1, true)
      if (extended) for (const { bone, open } of pointing[i]) bone.quaternion.slerp(open, accent)
    }
  }
}
