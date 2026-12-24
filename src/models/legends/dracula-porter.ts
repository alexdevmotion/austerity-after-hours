import * as T from 'three'

const { sin, cos, max, min, exp } = Math
const names = [
  'Hips',
  'Spine',
  'Spine2',
  'Neck',
  'Head',
  ...['Left', 'Right'].flatMap((s) => ['Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot'].map((b) => s + b)),
] as const
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  to = new T.Vector3(),
  side = new T.Vector3(),
  goal = new T.Vector3(),
  joint = new T.Vector3()
const spin = new T.Quaternion(),
  world = new T.Quaternion(),
  above = new T.Quaternion(),
  held = new T.Quaternion()
const up = new T.Vector3(0, 1, 0)

/** What Ilie does with his hands on the night shift. Weights are 0 to 1. */
export type Chore = 'crank' | 'fold' | 'search' | 'pull' | 'push'
export type PorterPose = {
  crouch: number
  /** Holding the torch, or shielding the candle. */
  torch: boolean
  candle: boolean
  /** The string of garlic at arm's length. */
  garlic: number
  /** Room 4's linen under his arm. */
  bundle: boolean
  chore?: Chore
  /** Hands up, politely. */
  startled: boolean
  /** Where he looks, in world angles. */
  yaw: number
  pitch: number
  time: number
}
/** Ilie on duty: poses laid over the walk he already has. Call `restore`
 * before the ordinary animation and `pose` after it. */
export function porter(root: T.Object3D) {
  const bones = new Map<string, T.Object3D>()
  for (const n of names) {
    const bone = root.getObjectByName(n)
    if (bone) bones.set(n, bone)
  }
  const at = (n: string) => bones.get(n)!
  const saved = names.map((n) => ({ bone: at(n), turn: new T.Quaternion(), place: new T.Vector3() }))
  const palms = { left: new T.Vector3(), right: new T.Vector3() }
  const feet = [
    { p: new T.Vector3(), q: new T.Quaternion() },
    { p: new T.Vector3(), q: new T.Quaternion() },
  ]
  let dirty = false
  const now = { crouch: 0, right: 0, left: 0, garlic: 0, bundle: 0, chore: 0, startled: 0 }
  const reach = [new T.Vector3(), new T.Vector3()]

  function turn(bone: T.Object3D, from: T.Vector3, onto: T.Vector3, weight: number) {
    spin.setFromUnitVectors(from.normalize(), onto.normalize())
    bone.getWorldQuaternion(world)
    held.copy(bone.quaternion)
    bone.parent!.getWorldQuaternion(above).invert()
    bone.quaternion.copy(above.multiply(spin.multiply(world)))
    if (weight < 1) bone.quaternion.copy(held.slerp(bone.quaternion, weight))
    bone.updateWorldMatrix(false, true)
  }
  /** Two bones to a point, bent towards the pole. */
  function solve(
    first: T.Object3D,
    second: T.Object3D,
    end: T.Object3D,
    target: T.Vector3,
    pole: T.Vector3,
    weight: number
  ) {
    if (weight < 0.01) return
    a.setFromMatrixPosition(first.matrixWorld)
    b.setFromMatrixPosition(second.matrixWorld)
    c.setFromMatrixPosition(end.matrixWorld)
    const l1 = a.distanceTo(b),
      l2 = b.distanceTo(c)
    to.subVectors(target, a)
    const d = max(Math.abs(l1 - l2) + 0.01, min(to.length(), (l1 + l2) * 0.997))
    to.normalize()
    side.copy(pole).addScaledVector(to, -pole.dot(to)).normalize()
    const cosine = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)
    joint
      .copy(a)
      .addScaledVector(to, l1 * cosine)
      .addScaledVector(side, l1 * Math.sqrt(max(0, 1 - cosine * cosine)))
    goal.copy(a).addScaledVector(to, d)
    turn(first, b.sub(a), joint.sub(a), weight)
    b.setFromMatrixPosition(second.matrixWorld)
    c.setFromMatrixPosition(end.matrixWorld)
    turn(second, c.sub(b), goal.sub(b), weight)
  }
  const pole = new T.Vector3()

  return {
    palms,
    restore() {
      if (!dirty) return
      dirty = false
      for (const s of saved) {
        s.bone.quaternion.copy(s.turn)
        s.bone.position.copy(s.place)
      }
    },
    pose(p: PorterPose, dt: number, cut: boolean) {
      for (const s of saved) {
        s.turn.copy(s.bone.quaternion)
        s.place.copy(s.bone.position)
      }
      dirty = true
      const k = cut ? 1 : 1 - exp(-dt * 9)
      const ease = (key: keyof typeof now, value: number) => (now[key] += (value - now[key]) * k)
      ease('crouch', p.crouch)
      ease('chore', p.chore ? 1 : 0)
      ease('startled', p.startled ? 1 : 0)
      ease('garlic', p.garlic > 0.02 ? 1 : 0)
      ease('right', (p.torch || p.candle) && !p.chore ? 1 : 0)
      ease('bundle', p.bundle && !p.candle && !p.chore ? 1 : 0)
      ease('left', p.candle && !p.chore ? 1 : 0)

      root.updateWorldMatrix(true, true)
      const { crouch } = now
      const heading = root.rotation.y
      const fx = -sin(heading),
        fz = -cos(heading)
      if (crouch > 0.01) {
        for (const i of [0, 1] as const) {
          const foot = at(i ? 'RightFoot' : 'LeftFoot')
          feet[i].p.setFromMatrixPosition(foot.matrixWorld)
          foot.getWorldQuaternion(feet[i].q)
        }
        const hips = at('Hips')
        a.setFromMatrixPosition(hips.matrixWorld)
        a.y -= 0.33 * crouch
        a.x -= fx * 0.13 * crouch
        a.z -= fz * 0.13 * crouch
        hips.position.copy(hips.parent!.worldToLocal(a))
        hips.updateWorldMatrix(false, true)
        // Bent over from the waist, with his head up.
        side.set(-fz, 0, fx)
        const bend = (bone: T.Object3D, angle: number) => {
          spin.setFromAxisAngle(side, angle)
          bone.getWorldQuaternion(world)
          bone.parent!.getWorldQuaternion(above).invert()
          bone.quaternion.copy(above.multiply(spin.multiply(world)))
          bone.updateWorldMatrix(false, true)
        }
        bend(at('Spine'), -0.36 * crouch)
        bend(at('Spine2'), -0.3 * crouch)
        bend(at('Neck'), 0.24 * crouch)
        bend(at('Head'), 0.3 * crouch)
        for (const i of [0, 1] as const) {
          const s = i ? 'Right' : 'Left'
          const out = i ? 0.3 : -0.3
          pole.set(fx - fz * out, 0.15, fz + fx * out)
          solve(at(s + 'UpLeg'), at(s + 'Leg'), at(s + 'Foot'), feet[i].p, pole, 1)
          const foot = at(s + 'Foot')
          foot.parent!.getWorldQuaternion(above).invert()
          foot.quaternion.copy(above.multiply(feet[i].q))
          foot.updateWorldMatrix(false, true)
        }
      }

      // Everything in his hands is aimed where he looks, not where he walks.
      const s = sin(p.yaw),
        co = cos(p.yaw)
      const { x, y, z } = root.position
      const hand = (i: number, right: number, ahead: number, high: number, turned = 1) => {
        const S = turned ? s : -fx,
          C = turned ? co : -fz
        reach[i].set(x + right * C - ahead * S, y + high, z - right * S - ahead * C)
      }
      const low = 0.4 * crouch
      const { time: t } = p
      const tilt = p.pitch * 0.3
      const right = max(now.right, now.chore, now.startled),
        left = max(now.left, now.bundle, now.garlic, now.chore, now.startled)
      hand(1, 0.23, 0.36, (p.candle ? 1.3 : 1.17) - low - tilt)
      // The free hand keeps the draught off the flame.
      hand(0, 0.06, 0.46, 1.36 - low)
      if (now.bundle > 0.05) hand(0, -0.13, 0.25, 1.06 - 0.5 * low, 0)
      if (now.garlic > 0.05) {
        hand(0, -0.12, 0.62, 1.52 - low)
        reach[0].y += 0.012 * sin(t * 13)
      }
      if (now.chore > 0.05 && p.chore) {
        const chores: Record<Chore, () => void> = {
          crank: () => {
            hand(1, 0.14 + 0.13 * cos(t * 5.2), 0.46, 1.24 + 0.13 * sin(t * 5.2), 0)
            hand(0, -0.2, 0.42, 1.05, 0)
          },
          fold: () => {
            hand(1, 0.24 + 0.08 * sin(t * 4), 0.46, 0.92 + 0.07 * sin(t * 8), 0)
            hand(0, -0.24 - 0.08 * sin(t * 4), 0.46, 0.92 + 0.07 * cos(t * 8), 0)
          },
          search: () => {
            hand(1, 0.16 + 0.12 * sin(t * 2.6), 0.44 + 0.05 * sin(t * 7), 1.36 + 0.1 * sin(t * 1.9), 0)
            hand(0, -0.18 + 0.1 * sin(t * 2.2 + 2), 0.44 + 0.05 * cos(t * 6), 1.22 + 0.1 * cos(t * 1.7), 0)
          },
          pull: () => {
            const heave = 0.5 + 0.5 * sin(t * 4.2)
            hand(1, 0.17, 0.5 - 0.16 * heave, 0.86 + 0.13 * heave, 0)
            hand(0, -0.17, 0.5 - 0.16 * heave, 0.86 + 0.13 * heave, 0)
          },
          push: () => {
            const heave = 0.5 + 0.5 * sin(t * 3.7)
            hand(1, 0.24, 0.44 + 0.12 * heave, 1.5, 0)
            hand(0, -0.24, 0.44 + 0.12 * heave, 1.44, 0)
          },
        }
        chores[p.chore]()
      }
      if (now.startled > 0.05) {
        hand(1, 0.3, 0.22, 1.5 + 0.02 * sin(t * 17), 0)
        hand(0, -0.3, 0.22, 1.48 + 0.02 * sin(t * 19), 0)
      }
      const work = max(now.chore, now.startled)
      const S = work > 0.5 ? -fx : s,
        C = work > 0.5 ? -fz : co
      pole.set(0.75 * C, -0.75, -0.75 * S)
      solve(at('RightArm'), at('RightForeArm'), at('RightHand'), reach[1], pole, right)
      pole.set(-0.75 * C, -0.75, 0.75 * S)
      solve(at('LeftArm'), at('LeftForeArm'), at('LeftHand'), reach[0], pole, left)
      // Look where the light goes.
      if (now.right > 0.05 && !p.startled) {
        let off = p.yaw - heading
        off = max(-0.9, min(0.9, Math.atan2(sin(off), cos(off))))
        for (const [name, share] of [
          ['Neck', 0.4],
          ['Head', 0.45],
        ] as const) {
          const bone = at(name)
          spin.setFromAxisAngle(up, off * share * now.right)
          bone.getWorldQuaternion(world)
          bone.parent!.getWorldQuaternion(above).invert()
          bone.quaternion.copy(above.multiply(spin.multiply(world)))
          bone.updateWorldMatrix(false, true)
        }
      }
      for (const [palm, name] of [
        [palms.right, 'RightHand'],
        [palms.left, 'LeftHand'],
      ] as const)
        palm.set(0, 0.085, 0.018).applyMatrix4(at(name).matrixWorld)
    },
  }
}
export type Porter = ReturnType<typeof porter>
