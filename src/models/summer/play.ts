import * as T from 'three'
import { VOLLEY_CONTACT, VOLLEY_HIT, type VolleyAction } from '../volley.ts'
import type { Footwork } from '../footwork.ts'
import { shoePitch } from './canvas.ts'

export type Limb = { arm: T.Object3D[]; leg: T.Object3D[] }
export type Solver = {
  foot: T.Quaternion
  point: T.Vector3
  pole: T.Vector3
  solve(joints: T.Object3D[], weight: number, orient: boolean): void
}
const { smoothstep: smooth, clamp } = T.MathUtils
const up = new T.Vector3(0, 1, 0)

/** Only the hero has individually weighted finger joints. Recover their
 * uncurled rotations once, leaving the rigid crowd palms alone. */
export function freeFingers(actor: T.Object3D) {
  const body = actor.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh
  const { bones, boneInverses } = body.skeleton
  const matrix = new T.Matrix4()
  return ['Left', 'Right'].map((side) =>
    bones.flatMap((bone, i) => {
      if (!bone.name.startsWith(side + 'Hand') || !/[1-3]$/.test(bone.name) || !bone.parent) return []
      const frame = boneInverses[bones.indexOf(bone.parent as T.Bone)]
      return [
        {
          bone,
          open: new T.Quaternion().setFromRotationMatrix(matrix.copy(boneInverses[i]).invert().premultiply(frame)),
        },
      ]
    })
  )
}

/** Drive the skinned wrists with the same two-link solver that plants the
 * shoes. The targets are in court metres, independent of shoulder height,
 * the scale of the original rig and the direction in which it was authored. */
export function volleyball(actor: T.Object3D, limbs: Limb[], solver: Solver) {
  const { foot, point, pole, solve } = solver
  const shoulder = limbs.map(({ arm }) => arm[0].parent!)
  const bone = (s: string) => actor.getObjectByName(s)!
  const neck = bone('Neck'),
    head = bone('Head'),
    spine = bone('Spine'),
    chest = bone('Spine2')
  const fingers = new T.Vector3(),
    normal = new T.Vector3(),
    thumb = new T.Vector3()
  const euler = new T.Euler(),
    matrix = new T.Matrix4(),
    shrug = new T.Quaternion()
  const cradle = [0, 1].map((i) => {
    fingers.set(i ? -0.072 : -0.301, i ? 0.019 : -0.253, 1).normalize()
    normal.set(i ? -0.345 : -0.905, i ? -0.941 : 0.454, 0)
    normal.addScaledVector(fingers, -normal.dot(fingers)).normalize()
    thumb.crossVectors(normal, fingers)
    return new T.Quaternion().setFromRotationMatrix(matrix.makeBasis(normal, fingers, thumb))
  })
  const lateral = new T.Vector3(0, 0, 1)
  const { scale, position } = actor
  const digits = freeFingers(actor)
  const reach = clamp((0.246 - limbs[1].arm[2].position.y) * 6.7, 0, 0.24)
  function aimAt(x: number, y: number, z: number) {
    point.set((position.x - x) / scale.x, (y - position.y) / scale.y, (position.z - z) / scale.z)
  }

  return function play(
    action: VolleyAction,
    phase: number,
    height: number,
    time: number,
    gait: Footwork,
    serving?: boolean
  ) {
    const p = action === 'ready' ? 0 : clamp(phase, 0, 1)
    const jump = clamp(height, 0, 1)
    const strike = action !== 'ready' && action !== 'dig'
    const dig = action === 'dig'
    const high = action === 'spike' || action === 'serve'
    const spike = action === 'spike'
    const hold = serving || action === 'serve' ? 1 - smooth(p, 0, 0.172) : 0
    // The backswing releases into the contact point, then continues with
    // a separate follow-through instead of playing the windup in reverse.
    const load = smooth(p, 0, 0.267) * (1 - smooth(p, 0.267, VOLLEY_HIT))
    const hit = smooth(p, 0.267, VOLLEY_HIT) * (1 - smooth(p, VOLLEY_HIT, 0.755))
    const pass = smooth(p, VOLLEY_HIT, 0.755) * (1 - smooth(p, 0.755, 1))
    const free = 1 - load - hit - pass
    const through = (p - VOLLEY_HIT) * hit
    const settle = gait.move * (1 - hit) * (1 - pass)
    const rock = Math.sin(time * 3.86),
      beat = Math.sin(time * 6.19)
    const low = 0.108 + 0.013 * beat + 0.024 * settle
    const crouch =
      low * free +
      (dig ? 0.23 : spike ? 0.204 : high ? 0.044 : 0.132) * load +
      (dig ? 0.301 : high ? 0.019 : 0.107) * hit +
      (dig ? 0.146 : high ? 0.082 : 0.118) * pass
    const shift = 0.018 * rock * free + (strike ? 0.058 : -0.016) * load - (strike ? 0.061 : 0.013) * pass
    const lean =
      (0.22 + 0.023 * rock) * free +
      (dig ? 0.541 : high ? -0.07 : 0.19) * load +
      (dig ? 0.672 : high ? 0.058 : 0.247) * hit +
      (dig ? 0.325 : high ? 0.354 : 0.31) * pass
    const twist = 0.054 * rock * free + (strike ? -0.51 * load + 0.25 * hit + 0.59 * pass : 0)
    const tilt = 0.031 * beat * free + (high ? 0.096 * load - 0.129 * hit : 0.034 * load - 0.025 * hit)
    position.set(
      shift,
      -crouch * (1 - jump),
      0.049 * load - (dig ? 0.064 : high ? 0.024 : 0.073) * hit - 0.061 * pass
    )
    spine.rotateX(lean * 0.68)
    chest.rotateX(lean * 0.32)
    spine.rotateY(twist * 0.46)
    chest.rotateY(twist * 0.54)
    chest.rotateZ(tilt)
    neck.rotateX(-lean * 0.4 - (high ? 0.19 : 0.035) * (load + hit))
    head.rotateX(-lean * 0.7 - 0.082 * free - (high ? 0.225 * load + 0.31 * hit : dig ? -0.13 * hit : 0.077 * hit))
    head.rotateY(-twist * 0.81 - 0.031 * rock)
    head.rotateZ(-tilt * 0.61)

    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      // Let the clavicle follow an overhead reach. Draw both shoulders
      // forwards for the low pass, making a single forearm platform.
      const rise = high ? (i ? 0.084 * load + (0.275 + reach) * hit : 0.14 * load) : 0
      shrug.setFromAxisAngle(lateral, sign * rise)
      shoulder[i].quaternion.premultiply(shrug)
      if (dig || (strike && i)) {
        shrug.setFromAxisAngle(up, -sign * (dig ? 0.264 * hit : 0.121 * hit))
        shoulder[i].quaternion.premultiply(shrug)
      }

      const phase = (gait.cycle + (i ? 0 : 0.5)) % 1
      const step = phase < 0.5 ? 0.5 - phase * 2 : smooth(phase, 0.5, 1) - 0.5
      const lift = phase < 0.5 ? 0 : Math.sin((phase - 0.5) * Math.PI * 2)
      const travel = settle * 0.625 * (1 - jump)
      const wide = 0.21 + 0.022 * sign * rock * settle + 0.052 * Number(dig) * (load + hit + pass)
      const footX = -sign * (wide - 0.036 * jump) - gait.cross * step * travel
      const forward = sign * 0.119 + gait.along * step * travel - (i ? 0.373 : 0.235) * jump
      const sole = 0.103 * scale.y + 0.103 * lift * travel + (i ? 0.166 : 0.07) * jump
      aimAt(footX, sole, -forward)
      pole.set(sign * 0.342 + 0.25 * gait.cross * settle, 0.26, 1)
      foot.setFromEuler(
        euler.set(
          shoePitch + 0.14 * lift * travel + 0.47 * jump,
          sign * 0.15 + 0.189 * settle * gait.cross,
          Math.PI,
          'YXZ'
        )
      )
      solve(limbs[i].leg, 1, true)

      let x = -sign * (0.211 + 0.011 * beat) * free
      let y = (1.017 + 0.047 * sign + 0.026 * rock) * free
      let z = (0.304 + 0.041 * sign - 0.014 * beat) * free
      let pitch = 1.473 * free
      let roll = -sign * 0.927 * free
      if (dig) {
        x -= sign * (0.089 * load + 0.034 * hit + 0.074 * pass)
        y += 0.675 * load + (0.662 - 0.005 * sign) * hit + 1.019 * pass + 0.916 * through
        z += 0.401 * load + 0.703 * hit + 0.71 * pass + 0.533 * through
        pitch += 2.017 * load + 1.709 * hit + 1.364 * pass
        roll -= sign * (0.971 * load + 1.196 * hit + 1.05 * pass)
      } else if (strike && i === 1) {
        const ball = VOLLEY_CONTACT[action]
        const angle = spike ? 0.309 : high ? 0.106 : 0.195
        // At contact the skin, not the wrist joint, is tangent to the ball.
        // Arc the hand out around the shoulder on the way up. A straight
        // line to the backswing would fold the elbow against the chest.
        const arc = high ? 4 * load * free : 0
        const follow = high ? 4 * hit * pass : 0
        x +=
          (high ? 0.404 : 0.482) * load +
          ball.x * hit -
          0.162 * pass -
          0.89 * through +
          0.074 * arc +
          0.059 * follow
        const radius = digits[i].length ? 0.142 : 0.145
        y +=
          (high ? 1.716 : 1.074) * load +
          (ball.y + radius * Math.sin(angle)) * hit +
          (high ? 1.245 : 1.398) * pass +
          (high ? -1.017 : 0.73) * through
        z +=
          (high ? -0.185 : -0.129) * load +
          (-ball.z - radius * Math.cos(angle)) * hit +
          (high ? 0.516 : 0.47) * pass +
          1.37 * through +
          0.157 * arc +
          0.17 * follow +
          (high ? 0 : 0.386 * free * pass)
        pitch += (high ? -0.39 : 2.084) * load + angle * hit + (high ? 1.431 : 0.936) * pass + 2.812 * through
        roll += -0.334 * load + 0.35 * pass
      } else if (strike) {
        x += (high ? -0.053 : -0.171) * load - 0.28 * hit - 0.314 * pass
        y += (high ? 1.665 : 1.146) * load + 1.123 * hit + 0.931 * pass
        z += (high ? 0.443 : 0.419) * load + 0.29 * hit + 0.094 * pass
        pitch += (high ? 0.635 : 1.74) * load + 1.856 * hit + 2.614 * pass
        roll -= (high ? 1.82 : 0.65) * load + 0.94 * hit + 1.065 * pass
      }
      // Local +Y along the fingers, the thumb on local +Z. Positive
      // pitch tips the fingertips towards the net through the contact.
      const tilt = strike && i ? -0.677 * pass : sign * 0.246 * free
      fingers.set(Math.sin(tilt), Math.cos(pitch) * Math.cos(tilt), Math.sin(pitch) * Math.cos(tilt))
      normal.set(0, -Math.sin(pitch), Math.cos(pitch)).multiplyScalar(sign).applyAxisAngle(fingers, roll)
      thumb.crossVectors(normal, fingers)
      foot.setFromRotationMatrix(matrix.makeBasis(normal, fingers, thumb))
      if (hold) {
        // The ball starts at (.18, 1.04, −.43). Cup it under the right
        // palm with the left guiding the near edge into the toss.
        x += ((i ? 0.236 : 0.059) - x) * hold
        y += ((i ? 0.924 : 0.986) + p * 0.853 - y) * hold
        z += (0.433 - z) * hold
        foot.slerp(cradle[i], hold)
        fingers.copy(up).applyQuaternion(foot)
      }
      aimAt(x, y, -z)
      point.addScaledVector(fingers, -0.086)
      // Draw the elbow outwards as the hand crosses the chest. A pole
      // behind the arm becomes collinear during an overhead follow-through.
      const wideArm = high && i ? 1 - free : 0
      const cross = strike && !high && i ? hit + pass : 0
      pole.set(
        sign * (0.714 + 0.39 * wideArm),
        -0.831 + (0.561 + 1.023 * load) * wideArm - 0.38 * cross,
        -0.632 + (0.429 - 0.29 * load) * wideArm + 0.61 * cross
      )
      solve(limbs[i].arm, 1, true)
      const open = dig ? 0.093 : i ? 0.38 + 0.59 * hit + 0.315 * hold : 0.32 + 0.42 * load + 0.399 * hold
      for (const entry of digits[i]) entry.bone.quaternion.slerp(entry.open, open)
    }
  }
}
