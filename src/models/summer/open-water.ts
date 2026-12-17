import * as T from 'three'
import {
  strokeCurve as curve,
  oarlock,
  rowDrive,
  rowGrip,
  swimEffort,
  inhale,
  type RowPose,
  type SwimPose,
} from '../water-sports.ts'
import { freeFingers, type Limb, type Solver } from './play.ts'
import { shoePitch } from './canvas.ts'

const tau = Math.PI * 2
const { lerp, clamp, smoothstep: smooth } = T.MathUtils
const lateral = new T.Vector3(1, 0, 0),
  up = new T.Vector3(0, 1, 0),
  forward = new T.Vector3(0, 0, 1)

// Hand width, waterline height, reach and elbow angle. Both hands follow the first
// loop together. The second loop offsets the left hand by half a stroke.
const breast = [
  [0.084, -0.057, 0.689, -0.3],
  [0.257, -0.071, 0.617, -0.2],
  [0.538, -0.108, 0.397, -0.088],
  [0.613, -0.152, 0.129, 0.118],
  [0.401, -0.229, 0.039, 0.968],
  [0.137, -0.202, 0.196, 0.86],
  [0.072, -0.146, 0.354, -0.184],
  [0.067, -0.085, 0.572, -0.318],
  [0.078, -0.059, 0.674, -0.27],
  [0.086, -0.051, 0.706, -0.286],
]
const crawl = [
  [0.254, 0.008, 0.634, 0.01],
  [0.179, -0.099, 0.676, 0.04],
  [0.215, -0.285, 0.543, 0.47],
  [0.278, -0.451, 0.305, 1.005],
  [0.266, -0.468, 0.012, 1.55],
  [0.237, -0.341, -0.297, 2.214],
  [0.278, -0.182, -0.439, 2.58],
  [0.361, 0.042, -0.416, 2.1],
  [0.476, 0.158, -0.224, 1.605],
  [0.559, 0.204, 0.062, 1.314],
  [0.511, 0.17, 0.302, 1.026],
  [0.361, 0.112, 0.493, 0.536],
]

export function aquatic(actor: T.Object3D, hips: T.Object3D, limbs: Limb[], solver: Solver) {
  const { point, pole, foot, solve } = solver
  const joint = (name: string) => actor.getObjectByName(name)!
  const spine = joint('Spine'),
    chest = joint('Spine2'),
    neck = joint('Neck'),
    head = joint('Head')
  const fingers = new T.Vector3(),
    thumb = new T.Vector3(),
    normal = new T.Vector3()
  const origin = new T.Vector3(),
    turn = new T.Quaternion(),
    euler = new T.Euler(),
    basis = new T.Matrix4()
  const digits = freeFingers(actor)
  const { position, scale } = actor
  // A change of stroke can happen anywhere in a pull, with one arm a
  // metre behind its next target. Remember just the last visible pose
  // at that moment, never a second skeleton or another animation mixer.
  const previous = new Map<T.Object3D, T.Quaternion>(),
    anchor = new T.Vector3()
  const lastPose = { previous, anchor }
  let last = -Infinity,
    changed = -Infinity,
    wasFast = false
  function remember(joints: Map<T.Object3D, T.Quaternion>) {
    anchor.copy(position)
    for (const joint of joints.keys()) {
      if (!previous.has(joint)) previous.set(joint, new T.Quaternion())
      previous.get(joint)!.copy(joint.quaternion)
    }
    return lastPose
  }
  function changeStroke(time: number, pose: SwimPose | undefined, joints: Map<T.Object3D, T.Quaternion>) {
    if (!pose || pose.immersion < 0.486 || time < last || time - last > 0.18) {
      changed = last = -Infinity
    } else if (!!pose.fast !== wasFast && time > last && swimEffort(pose) > 0.045) {
      changed = last
      remember(joints)
    }
  }
  function aimAt(x: number, y: number, z: number) {
    point.set((x + position.x) / scale.x, (y - position.y) / scale.y, (z + position.z) / scale.z)
  }
  function locate(bone: T.Object3D) {
    origin.copy(bone.position)
    for (let b = bone.parent!; b !== actor; b = b.parent!) origin.applyQuaternion(b.quaternion).add(b.position)
    return origin
  }

  // The leading knuckles and the shorter little fingers need different
  // arcs around the 38 mm handle. Let each thumb pass underneath.
  const hook = digits.flatMap((fingers, i) => {
    const sign = i === 0 ? -1 : 1
    const curls: Record<string, number[]> = {
      Index: [0.182, 0.179, 0.176],
      Middle: [0.268, 0.294, 0.206],
      Ring: [0.202, 0.193, 0.18],
      Pinky: [-0.2, 0.045, 0.158],
    }
    return fingers.flatMap(({ bone }) => {
      const name = bone.name.split('Hand')[1]
      const thumb = name === 'Thumb1'
      const angle = thumb ? 0.358 : curls[name.slice(0, -1)]?.[Number(name.at(-1)) - 1]
      return angle ? [{ bone, thumb, bend: new T.Quaternion().setFromAxisAngle(forward, angle * sign) }] : []
    })
  })
  function row(t: number, pose: RowPose) {
    const effort = clamp(pose.effort, 0, 1)
    const drive = lerp(0.5, rowDrive(pose.phase), effort)
    const own = 0.017 * Math.sin(2.28 * t)
    const lean = lerp(0.071, 0.351 - 0.584 * drive, effort) + own
    const base = hips.position
    position.set(base.x * scale.x, 0.139 - base.y * scale.y, base.z * scale.z)
    hips.quaternion.premultiply(turn.setFromAxisAngle(lateral, 0.48 * lean))
    spine.rotateX(0.43 * lean)
    chest.rotateX(0.09 * lean)
    head.rotateX(-0.712 * lean + 0.035 * drive)
    neck.rotateX(-0.214 * lean)
    head.rotateY(0.095 * Math.sin(t * 0.917))
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      const { arm, leg } = limbs[i]
      aimAt(sign * 0.147, -0.277, 0.637)
      pole.set(sign * 0.125, 1, 0.46)
      foot.setFromEuler(euler.set(shoePitch, sign * 0.057, Math.PI, 'YXZ'))
      solve(leg, 1, true)

      // Orient the thumb along the loom toward the other hand. Keep the
      // fingers hooked around the wood as it pivots in both planes.
      const side = i === 0 ? -1 : 1
      const lock = oarlock(side),
        grip = rowGrip(side, pose)
      thumb.set(lock.x - grip.x, grip.y - lock.y, lock.z - grip.z).normalize()
      fingers.set(0, -0.222 + 0.285 * drive, 1)
      fingers.addScaledVector(thumb, -fingers.dot(thumb)).normalize()
      normal.crossVectors(fingers, thumb)
      foot.setFromRotationMatrix(basis.makeBasis(normal, fingers, thumb))
      aimAt(-grip.x, grip.y, -grip.z)
      point.addScaledVector(fingers, -0.085).addScaledVector(normal, -sign * 0.041)
      pole.set(sign * (0.551 + 0.389 * drive), -0.735, -0.646)
      solve(arm, 1, true)
    }
    for (const { bone, thumb, bend } of hook) {
      if (thumb) bone.quaternion.premultiply(bend)
      else bone.quaternion.multiply(bend)
    }
  }

  function swim(t: number, pose: SwimPose) {
    const phase = pose.phase - Math.floor(pose.phase)
    const effort = swimEffort(pose),
      fast = !!pose.fast
    const beat = phase * tau
    const breathe = inhale(pose)
    const rock = Math.sin(beat + 0.152)
    const pitch = lerp(0.098 + 0.052 * rock, fast ? 1.239 : 1.246 - 0.286 * breathe, effort)
    const roll = effort * (fast ? 0.371 * Math.sin(beat + 0.824) : 0.026 * rock)
    hips.quaternion.premultiply(turn.setFromAxisAngle(lateral, pitch))
    hips.quaternion.premultiply(turn.setFromAxisAngle(forward, roll * 0.43))
    spine.rotateX(-0.062 * effort)
    chest.rotateX(-0.062 * effort * breathe)
    chest.quaternion.premultiply(turn.setFromAxisAngle(up, 0.57 * roll))
    neck.rotateX(-pitch * 0.429)
    head.rotateX(-pitch * (fast ? 0.229 : 0.364) - 0.103 * effort * breathe)
    head.rotateY(-0.082 * Math.cos(t * 1.781) - (fast ? 0.847 : 0) * breathe * effort)
    head.rotateZ(-0.396 * roll)
    const height = lerp(0.164 + 0.019 * rock, 0.089 + (fast ? 0.037 : 0.081) * breathe, effort)
    const reach = lerp(0.084, fast ? 0.392 : 0.327 + 0.05 * rock, effort)
    locate(head)
    position.set(hips.position.x * scale.x, height - origin.y * scale.y, origin.z * scale.z - reach)
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      const { leg, arm } = limbs[i]
      const p = fast && !i ? (phase + 0.5) % 1 : phase
      const angle = p * tau
      const curl = fast ? 0 : smooth(Math.cos(beat - 0.527 * tau), -0.198, 1)
      const spread = fast ? 0 : smooth(Math.cos(beat - 0.668 * tau), 0.13, 1)
      const scull = sign * Math.cos(beat + 0.265)
      const flutter = (fast ? 0.112 : 0) * sign * Math.sin(beat * 3 - 0.241)
      const length =
        (leg[1].position.y + leg[2].position.y) *
        lerp(0.699 + 0.111 * scull, (fast ? 0.965 - 0.174 * flutter : 0.979) - 0.42 * curl, effort)
      const legPitch = fast ? 1.589 : pitch + 0.227 * effort
      const reachLeg = lerp(0.147 + 0.15 * scull, -Math.sin(legPitch) * length, effort)
      locate(leg[0])
      point.copy(origin)
      point.x += sign * lerp(0.113 - 0.082 * scull, 0.017 + 0.184 * spread + 0.055 * curl, effort)
      point.y += lerp(-length, -Math.cos(legPitch) * length + flutter + 0.125 * curl, effort)
      point.z += reachLeg
      pole.set(sign * (0.244 + 0.462 * curl * effort), -Math.sin(pitch), Math.cos(pitch))
      const toe = lerp(0.92 + 0.26 * scull, pitch + 1.364 + 0.87 * flutter - 0.612 * curl, effort)
      foot.setFromEuler(euler.set(shoePitch + toe, sign * (0.088 + spread * 0.747 * effort), Math.PI, 'YXZ'))
      solve(leg, 1, true)

      const keys = fast ? crawl : breast
      const x = lerp(0.474 + 0.08 * Math.sin(beat), curve(keys, p, 0), effort)
      const y = lerp(-0.086 + 0.044 * Math.sin(2 * beat), curve(keys, p, 1), effort)
      const z = lerp(0.193 + 0.122 * Math.cos(beat), curve(keys, p, 2), effort)
      const recovery = fast ? smooth(Math.cos(angle - 0.762 * tau), -0.19, 1) * effort : 0
      const pull = fast
        ? smooth(Math.cos(angle - 0.419 * tau), -0.2, 0.99)
        : smooth(Math.cos(angle - 0.332 * tau), -0.48, 1)
      const reachArm = effort * smooth(z, 0.115, 0.646)
      const shoulder = arm[0].parent!
      shoulder.quaternion.premultiply(turn.setFromAxisAngle(up, -sign * 0.373 * reachArm))
      shoulder.quaternion.premultiply(turn.setFromAxisAngle(forward, sign * 0.13 * recovery))
      const pitchHand = lerp(
        0.245 + 0.331 * rock,
        fast ? 0.142 + 2.35 * pull + 0.989 * recovery : 0.07 + 0.908 * pull,
        effort
      )
      const sweep = fast ? 0.249 * Math.cos(angle) : 0.664 * Math.sin(angle + 0.163)
      fingers.set(sign * lerp(0.581, sweep, effort), -Math.sin(pitchHand), Math.cos(pitchHand)).normalize()
      normal.set(0, -sign * Math.cos(pitchHand), -sign * Math.sin(pitchHand))
      normal.applyAxisAngle(fingers, -sign * recovery * 0.53)
      foot.setFromRotationMatrix(basis.makeBasis(normal, fingers, thumb.crossVectors(normal, fingers)))
      aimAt(sign * x, y, z)
      point.addScaledVector(fingers, -0.086)
      // Transport a bending plane from the outstretched arm to the
      // wrist direction. A fixed world-space pole crosses this direction
      // during the transition from sculling to a crawl, flipping the elbow.
      const bend = lerp(-0.666 - 0.155 * Math.cos(beat - 0.534 * tau), curve(keys, p, 3), effort)
      locate(arm[0]).sub(point).normalize().negate()
      turn.setFromUnitVectors(pole.set(sign, 0, 0), origin)
      pole.set(0, Math.sin(bend), -Math.cos(bend)).applyQuaternion(turn)
      solve(arm, 1, true)
      for (const entry of digits[i]) entry.bone.quaternion.slerp(entry.open, 0.611 + 0.306 * effort)
    }
    wasFast = fast
  }
  function recover(t: number, immersion: number) {
    if (t - changed < 0.276) {
      // Take each step from the previous displayed pose. Interpolating
      // from a fixed snapshot can flip the shoulder as the hand passes
      // the opposite side of the swimmer halfway through a change.
      // Releasing sprint on the way ashore should not pin the torso to
      // its old level for a quarter second as the feet find the bottom.
      const carry =
        (smooth(immersion, 0.486, 0.767) * (1 - smooth(t - changed, 0, 0.276))) /
        (1 - smooth(last - changed, 0, 0.276))
      position.lerp(anchor, carry)
      anchor.copy(position)
      for (const [joint, q] of previous) q.copy(joint.quaternion.slerp(q, carry))
    }
    last = t
  }
  return { row, swim, changeStroke, recover, remember }
}
