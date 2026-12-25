import * as T from 'three'
import { freeFingers } from '../summer/play.ts'
import type { Choreography } from './kit.ts'
import { ch, channels } from './nadia-pose.ts'
import { slipperDrop, slipperPitch } from './nadia-suit.ts'

const { smoothstep: smooth, clamp } = T.MathUtils
const spine = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'RightShoulder']
/** The ball of the foot ahead of the ankle, and the palm beyond the wrist. */
const ball = 0.112
const wrist = 0.044
/** The body turns about a point a little above the hip joints. */
const above = 0.08

/** Turns a flat pose into joint angles. Feet and palms that carry weight end
 * exactly where the pose puts them, and the hips give way if they must. */
export class Rig {
  readonly pose = new Float32Array(channels)
  /** Radians the whole body leans across the beam, positive to its right,
   * and how quickly that is changing. */
  sway = 0
  spin = 0
  /** 0 is a clean line, 3 is a mess. */
  slack = 0
  /** In the air, feet reaching for their marks cannot pull the hips. */
  flying = false
  /** 0 on the ground, 1 clear of it. */
  aloft = 0
  /** How far planted feet last pulled the hips. */
  private readonly give = new T.Vector3()
  /** Where the feet and the body ended up, in stage space, for shadows. */
  readonly feet = [new T.Vector3(), new T.Vector3()]
  readonly centre = new T.Vector3()
  private rest?: Map<T.Object3D, T.Quaternion>
  private bones: T.Object3D[] = []
  private fingers?: ReturnType<typeof freeFingers>
  private chestBind = new T.Quaternion()
  private readonly q = new T.Quaternion()
  private readonly p = new T.Vector3()

  constructor(readonly size: number) {}

  private learn(actor: T.Object3D, bone: (name: string) => T.Object3D) {
    const mesh = actor.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh
    const { bones, boneInverses } = mesh.skeleton
    const m = new T.Matrix4(),
      at = new T.Vector3(),
      scale = new T.Vector3()
    const bound = (b: T.Object3D) => {
      const i = bones.indexOf(b as T.Bone)
      const q = new T.Quaternion()
      if (i < 0) return q.copy(b.quaternion)
      m.copy(boneInverses[i]).invert().decompose(at, q, scale)
      return q
    }
    this.rest = new Map()
    for (const name of spine) {
      const b = bone(name)
      this.bones.push(b)
      this.rest.set(b, bound(b.parent!).invert().multiply(bound(b)))
    }
    this.chestBind.copy(bound(this.bones[3])).invert()
    this.fingers = freeFingers(actor)
  }

  readonly choreography: Choreography = ({ actor, limbs, bone, time }) => {
    if (!this.rest) this.learn(actor, bone)
    for (const l of limbs) for (const b of [...l.arm, ...l.leg]) bone(b.name)
    const c = this.pose
    const [hips, low, mid, chest, neck, head] = this.bones
    for (const [b, q] of this.rest!) {
      bone(b.name)
      b.quaternion.copy(q)
    }
    const { p, q } = this
    q.fromArray(c, ch.q).normalize()
    // 1 while the body faces along the beam, −1 facing back, 0 side-on.
    const facing = 1 - 2 * (q.x * q.x + q.y * q.y)
    const lean = this.sway
    const breath = 0.012 * Math.sin(time * 1.9)
    const bend = c[ch.bend] + breath,
      side = c[ch.side] + 0.62 * lean * facing,
      twist = c[ch.twist]
    for (const [b, k] of [
      [low, 0.3],
      [mid, 0.32],
      [chest, 0.38],
    ] as const) {
      b.rotateX(bend * k)
      b.rotateY(twist * k)
      b.rotateZ(-side * k)
    }
    neck.rotateY(c[ch.turn] * 0.42)
    neck.rotateX(c[ch.nod] * 0.4)
    head.rotateY(c[ch.turn] * 0.58)
    head.rotateX(c[ch.nod] * 0.6)
    head.rotateZ(-(side * 0.34 + 0.2 * lean * facing))

    const { scale } = actor
    pivot.copy(hips.position)
    pivot.y += above
    p.set(c[ch.l], c[ch.y], c[ch.f])
    if (lean) {
      turn.setFromAxisAngle(ahead, lean * 0.9)
      q.premultiply(turn)
      p.applyAxisAngle(ahead, lean * 0.78)
    }
    /** Stage to body and back. The body is `actor` before its own scale. */
    const inward = (v: T.Vector3) => v.sub(p).applyQuaternion(turn.copy(q).invert()).divide(scale).add(pivot)
    if (this.flying) p.addScaledVector(this.give, 1 - this.aloft)
    else this.give.copy(p).negate()
    for (let pass = this.flying ? 2 : 0; pass < 2; pass++)
      for (let i = 0; i < 2; i++) {
        const w = c[ch.leg[i] + ch.lw]
        if (w < 0.5) continue
        this.ankle(i, goal)
        const leg = limbs[i].leg
        locate(leg[0], actor, start, frame)
        start.sub(pivot).multiply(scale).applyQuaternion(q).add(p)
        const most = (leg[1].position.length() + leg[2].position.length()) * scale.y - 0.0015
        delta.copy(goal).sub(start)
        const over = delta.length() - most
        if (over > 0) p.addScaledVector(delta.normalize(), over * smooth(w, 0.5, 1) * (1 - this.aloft))
      }
    if (!this.flying) this.give.add(p)
    this.centre.copy(p)

    actor.quaternion.copy(half).multiply(q)
    actor.position.copy(pivot).multiply(scale).negate().applyQuaternion(q).add(p).applyQuaternion(half)

    const windmill = (1.3 * lean + 0.3 * this.spin) * facing
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1
      const a = ch.arm[i]
      const joints = limbs[i].arm
      const w = clamp(c[a + ch.aw], 0, 1)
      const shoulder = this.bones[6 + i]
      dir.set(c[a], c[a + 1], c[a + 2]).normalize()
      const lift = 0.42 * smooth(Math.max(dir.y, w * 0.8), -0.1, 1)
      // The collarbone follows a raised arm.
      shrug.setFromAxisAngle(ahead, s * lift)
      locate(shoulder, actor, start, frame)
      shoulder.quaternion.premultiply(turn.copy(frame).invert().multiply(shrug).multiply(frame))
      dir.x *= s
      if (windmill) dir.applyAxisAngle(ahead, windmill * (1 - w))
      // The elbow of an arm held out to the side points back.
      reach.setFromUnitVectors(sideways.set(s, 0, 0), dir)
      pole.set(0, 0, -1).applyQuaternion(reach)
      pole.applyAxisAngle(dir, -s * (c[a + ch.at] + 0.5 * smooth(dir.y, 0.3, 1)))
      locate(chest, actor, start, frame)
      frame.multiply(chest.quaternion).multiply(this.chestBind)
      dir.applyQuaternion(frame)
      pole.applyQuaternion(frame)
      locate(joints[0], actor, start, frame)
      const l = joints[1].position.length(),
        r = joints[2].position.length()
      const straight = clamp(c[a + ch.ax] - 0.018 * this.slack * (1 - w), 0.2, 0.998)
      goal.copy(start).addScaledVector(dir, (l + r) * straight)
      if (w > 0) {
        palm.set(c[a + ch.ap + 1], c[a + ch.ap + 2] + wrist, c[a + ch.ap])
        // Fingers ahead of the wrist, palm down.
        turn.setFromAxisAngle(up, c[a + ch.aq])
        palm.addScaledVector(fingers.set(0, 0, 1).applyQuaternion(turn), -0.05)
        inward(palm)
        goal.lerp(palm, w)
        // Locked arms on the beam keep their elbows turned out and back.
        fingers.applyQuaternion(turn.copy(q).invert())
        delta.copy(goal).sub(start).normalize()
        hold.copy(fingers).negate().addScaledVector(delta, fingers.dot(delta)).normalize()
        pole.lerp(hold, w * 0.8)
      }
      this.reach(joints, start, goal, pole, -1, actor)
      // The hand follows the forearm, a little extended, like a dancer's.
      const hand = joints[2]
      hand.quaternion.identity()
      hand.rotateZ(s * (0.13 + c[a + ch.ak]))
      if (w > 0) {
        turn.setFromAxisAngle(up, c[a + ch.aq])
        basisY.set(0, -0.1, 1).normalize().applyQuaternion(turn)
        basisX.set(0, -1, 0).addScaledVector(basisY, basisY.y).normalize()
        if (i) basisX.negate()
        basisZ.crossVectors(basisX, basisY)
        world.setFromRotationMatrix(matrix.makeBasis(basisX, basisY, basisZ))
        world.premultiply(turn.copy(q).invert())
        locate(joints[1], actor, start, frame)
        frame.multiply(joints[1].quaternion)
        hand.quaternion.slerp(frame.invert().multiply(world), w)
      }
      for (const { bone: b, open } of this.fingers![i]) b.quaternion.copy(open)
    }

    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1
      const a = ch.leg[i]
      const joints = limbs[i].leg
      const w = clamp(c[a + ch.lw], 0, 1)
      dir.set(c[a] * s, c[a + 1], c[a + 2])
      if (w < 1 && this.slack) dir.y -= 0.09 * this.slack * (1 - w) * smooth(Math.hypot(dir.x, dir.z), 0.3, 1)
      dir.normalize()
      reach.setFromUnitVectors(down, dir)
      pole.set(Math.sin(c[a + ch.lo]) * s, 0, Math.cos(c[a + ch.lo])).applyQuaternion(reach)
      locate(joints[0], actor, start, frame)
      const l = joints[1].position.length(),
        r = joints[2].position.length()
      const straight = clamp(c[a + ch.lx] - 0.022 * this.slack * (1 - w), 0.25, 0.998)
      goal.copy(start).addScaledVector(dir, (l + r) * straight)
      if (w > 0) {
        this.ankle(i, palm)
        goal.lerp(inward(palm), w)
        // Over a planted foot the knee looks where the toes do.
        turn.setFromAxisAngle(up, c[a + ch.lq] + s * 0.06)
        hold.set(0, 0, 1).applyQuaternion(turn).applyQuaternion(turn.copy(q).invert())
        pole.lerp(hold, w).normalize()
      }
      this.reach(joints, start, goal, pole, 1, actor)
      const foot = joints[2]
      // 62° between shin and instep is flat, 8° is a gymnast's point.
      foot.quaternion.setFromAxisAngle(outward, -T.MathUtils.lerp(1.0, 0.14, c[a + ch.toe]))
      if (w > 0) {
        this.sole(i, world).premultiply(turn.copy(q).invert())
        locate(joints[1], actor, start, frame)
        frame.multiply(joints[1].quaternion)
        foot.quaternion.slerp(frame.invert().multiply(world), w)
      }
      locate(foot, actor, start, frame)
      this.feet[i].copy(start.sub(pivot).multiply(scale).applyQuaternion(q).add(p))
    }
  }

  /** Orientation of a planted foot on the stage. */
  private sole(i: number, out: T.Quaternion) {
    const a = ch.leg[i]
    out.setFromAxisAngle(up, this.pose[a + ch.lq])
    out.multiply(tilt.setFromAxisAngle(outward, this.pose[a + ch.heel]))
    return out.multiply(flat)
  }
  /** Where the ankle belongs when the ball of the foot is on its mark. */
  private ankle(i: number, out: T.Vector3) {
    const a = ch.leg[i],
      c = this.pose
    out.set(0, slipperDrop * this.size, -ball * this.size)
    out.applyAxisAngle(outward, c[a + ch.heel]).applyAxisAngle(up, c[a + ch.lq])
    out.x += c[a + ch.lp + 1]
    out.y += c[a + ch.lp + 2]
    out.z += c[a + ch.lp]
    return out
  }
  /** Two bones to a point. `bow` is where the knee or elbow goes. */
  private reach(
    [a, b, c]: T.Object3D[],
    from: T.Vector3,
    to: T.Vector3,
    bow: T.Vector3,
    sign: number,
    actor: T.Object3D
  ) {
    locate(a, actor, elbow, frame)
    const l = b.position.length(),
      r = c.position.length()
    delta.copy(to).sub(from)
    const d = clamp(delta.length(), Math.abs(l - r) + 0.01, l + r - 0.0008)
    delta.normalize()
    elbow.copy(bow).addScaledVector(delta, -bow.dot(delta)).normalize()
    // Hinge axis, shared by both bones.
    basisX.crossVectors(delta, elbow).normalize().multiplyScalar(sign)
    const along = (l * l - r * r + d * d) / (2 * d)
    elbow.multiplyScalar(Math.sqrt(Math.max(0, l * l - along * along))).addScaledVector(delta, along)
    fore.copy(delta).multiplyScalar(d).sub(elbow).normalize()
    elbow.normalize()
    world.setFromRotationMatrix(matrix.makeBasis(basisX, elbow, basisZ.crossVectors(basisX, elbow)))
    a.quaternion.copy(frame.invert()).multiply(world)
    frame.copy(world)
    world.setFromRotationMatrix(matrix.makeBasis(basisX, fore, basisZ.crossVectors(basisX, fore)))
    b.quaternion.copy(frame.invert()).multiply(world)
  }
}

/** Position of a joint and orientation of its parent, in the actor's frame. */
function locate(joint: T.Object3D, actor: T.Object3D, at: T.Vector3, parent: T.Quaternion) {
  at.copy(joint.position)
  parent.identity()
  for (let n = joint.parent!; n !== actor; n = n.parent!) {
    at.applyQuaternion(n.quaternion).add(n.position)
    parent.premultiply(n.quaternion)
  }
}

const up = new T.Vector3(0, 1, 0),
  down = new T.Vector3(0, -1, 0),
  ahead = new T.Vector3(0, 0, 1),
  outward = new T.Vector3(1, 0, 0),
  sideways = new T.Vector3(),
  pivot = new T.Vector3(),
  start = new T.Vector3(),
  goal = new T.Vector3(),
  palm = new T.Vector3(),
  delta = new T.Vector3(),
  elbow = new T.Vector3(),
  fore = new T.Vector3(),
  dir = new T.Vector3(),
  pole = new T.Vector3(),
  hold = new T.Vector3(),
  fingers = new T.Vector3(),
  basisX = new T.Vector3(),
  basisY = new T.Vector3(),
  basisZ = new T.Vector3()
const half = new T.Quaternion().setFromAxisAngle(up, Math.PI),
  flat = new T.Quaternion().setFromEuler(new T.Euler(slipperPitch, 0, Math.PI, 'YXZ')),
  frame = new T.Quaternion(),
  world = new T.Quaternion(),
  turn = new T.Quaternion(),
  tilt = new T.Quaternion(),
  reach = new T.Quaternion(),
  shrug = new T.Quaternion()
const matrix = new T.Matrix4()
