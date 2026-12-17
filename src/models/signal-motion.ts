import * as T from 'three'
import { makeSignalPistol } from './signal.ts'
import type { Footwork } from './footwork.ts'
import { closedHand } from './tool-grip.ts'

const { lerp, smoothstep: smooth, clamp } = T.MathUtils
const tau = Math.PI * 2
const actorTurn = new T.Quaternion(0, 1, 0, 0)
const rightEye = new T.Quaternion(0.5, -0.5, 0.5, 0.5)
const leftEye = new T.Quaternion(-0.5, -0.5, 0.5, 0.5).multiply(
  new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), 2.16)
)
const leftStreet = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2)
const eyeReach = new T.Euler(0.02, -1.059, -0.083, 'YXZ')
const streetReach = new T.Euler(0.315, -0.86, -0.45, 'YXZ')

/** One clock drives the hinge, flare capsule and both gloves in either view.
 * The shot starts at the sight line. The visible kick peaks a little later. */
export class SignalGrip {
  readonly gun: ReturnType<typeof makeSignalPistol>
  readonly place = new T.Vector3()
  readonly wrist = new T.Quaternion()
  readonly left = new T.Vector3()
  readonly palm = new T.Quaternion()
  readonly close?: () => void
  readonly pinch?: (weight: number) => void
  private readonly mount = new T.Quaternion()
  private readonly liftFrom = new T.Quaternion()
  private readonly follow = new T.Quaternion()
  private readonly direction = new T.Quaternion()
  private readonly angles = new T.Euler(0, 0, 0, 'YXZ')
  private readonly offset = new T.Vector3()
  private readonly grasp = new T.Vector3()
  private readonly capsule = new T.Vector3()
  private last = -Infinity
  private ignited = -Infinity
  focus = 0
  kick = 0
  handling = 0
  support = 0
  relax = 0
  private insert = 0
  private withdraw = 0
  private fetch = 0
  private peel = 0

  private readonly eye: boolean
  /** Passing the rig's left hand enables the articulated street gloves.
   * The eye rig uses its own pair of detailed leather meshes. */
  constructor(hand: T.Object3D, leftHand?: T.Object3D) {
    const eye = (this.eye = !leftHand)
    const gun = (this.gun = makeSignalPistol(eye))
    if (!leftHand) {
      // The thumb lies across the upper seam. The palm is swept back
      // towards the short fingers instead of meeting the handle squarely.
      gun.root.position.set(0, 0.082, -0.0265)
      gun.root.quaternion.copy(rightEye)
      gun.root.rotateX(-0.172)
    } else {
      gun.root.position.set(-0.035, 0.082, -0.004)
      gun.root.rotation.x = Math.PI / 2 - 0.19
      this.close = closedHand(hand, true)
      this.pinch = closedHand(leftHand)
    }
    this.liftFrom.setFromEuler(eye ? eyeReach : streetReach).invert()
    this.mount.copy(gun.root.quaternion).invert()
    hand.add(gun.root)
    gun.root.visible = false
  }

  update(time: number, aim: boolean, fire: number, remaining: number, reset = false) {
    const { root, hinge, pod } = this.gun
    const dt = time - this.last
    const fresh = reset || !root.visible || dt < 0 || dt > 0.32
    if (fresh) this.ignited = -Infinity
    root.visible = true
    this.last = time
    const p = remaining > 0 ? 1 - clamp(remaining, 0, 1) : 1
    if (fire > 0) this.ignited = time
    const shot = time - this.ignited < 0.097 || p < 0.25
    const raised = Number(aim || shot)
    this.focus = fresh || shot ? raised : lerp(this.focus, raised, 1 - Math.exp(-dt * (aim ? 21 : 13)))
    if (Math.abs(this.focus - raised) < 0.001) this.focus = raised
    this.kick = smooth(1 - fire, 0, 0.205) * (1 - smooth(1 - fire, 0.205, 1))
    if (!remaining) {
      this.handling = this.support = 0
      hinge.rotation.x = 0
      pod.visible = false
      return
    }
    this.handling = smooth(p, 0.005, 0.237) * (1 - smooth(p, 0.75, 0.995))
    this.support = smooth(p, 0.052, 0.23) * (1 - smooth(p, 0.782, 0.947))
    const fold = smooth(p, 0.119, 0.294) * (1 - smooth(p, 0.672, 0.787))
    const settle = Math.sin(Math.PI * smooth(p, 0.787, 0.881))
    hinge.rotation.x = -0.91 * fold + 0.041 * settle

    // The bright cap travels with the free hand. Once seated, the glove
    // opens and peels away while the cap rides down with the housing.
    const fetch = (this.fetch = smooth(p, 0.214, 0.468))
    const insert = (this.insert = smooth(p, 0.489, 0.646))
    const withdraw = (this.withdraw = smooth(p, 0.645, 0.864))
    const peel = (this.peel = smooth(p, 0.608, 0.709))
    this.relax = 0.36 * peel + 0.17 * withdraw
    this.capsule
      .set(0, 0.034, 0.052 + 0.116 * (1 - insert))
      .applyQuaternion(hinge.quaternion)
      .add(hinge.position)
    pod.visible = p > 0.22 && p < 0.795
    const pocket = 1 - fetch
    this.capsule.x -= (0.254 + 0.267 * fetch) * pocket
    this.capsule.y -= (this.eye ? 0.46 : 0.361) * pocket * pocket
    this.capsule.z += 0.024 * pocket
    if (pod.visible) {
      pod.position.copy(this.capsule)
      pod.quaternion.copy(hinge.quaternion)
    }
  }

  // Positions and Euler angles use the player's right, up and −Z forward.
  // Local +Y points down the hand on both the GLB and the eye model.
  private solve(pitch: number, yaw: number, roll: number, fit: number) {
    const { place, wrist, gun, left, palm, grasp, offset, direction, angles } = this
    direction.setFromEuler(angles.set(pitch, yaw, roll, 'YXZ'))
    wrist.copy(direction).multiply(this.mount)
    if (this.support > 0) {
      const { fetch, insert, withdraw, peel } = this
      grasp.copy(this.capsule)
      grasp.add(
        offset.set(0, 0, 0.033 * smooth(insert, 0.17, 0.93) + 0.023 * peel).applyQuaternion(gun.hinge.quaternion)
      )
      grasp.x -= 0.049 * peel + 0.206 * withdraw
      grasp.y -= 0.328 * withdraw * withdraw
      grasp.z += 0.037 * withdraw
      left.copy(grasp).multiplyScalar(fit).applyQuaternion(direction).add(place)
      const pocket = 1 - fetch + withdraw
      const reach = this.eye ? eyeReach : streetReach
      palm.setFromEuler(
        angles.set(
          reach.x - 0.14 * insert - (this.eye ? 0.245 : 0.926) * pocket,
          reach.y + 0.25 * insert + 0.47 * pocket,
          reach.z + 0.113 * insert,
          'YXZ'
        )
      )
      if (fetch < 1 && gun.pod.visible) {
        // Keep the capsule rigid in the fingers during the lift. The palm
        // and housing meet in the same orientation when the stroke ends.
        gun.pod.rotation.x = -0.91
        this.follow.copy(direction).invert().multiply(palm).multiply(this.liftFrom).multiply(direction)
        gun.pod.quaternion.premultiply(this.follow)
      }
      if (this.eye) {
        palm.multiply(leftEye)
        offset.set(0.031, 0.14, -0.036)
      } else {
        palm.multiply(leftStreet)
        offset.set(0.063, 0.132, 0.03)
      }
      left.sub(offset.multiplyScalar(fit).applyQuaternion(palm))
    }
    place.sub(offset.copy(gun.root.position).multiplyScalar(fit).applyQuaternion(wrist))
  }

  camera(narrow: number, fit: number, lower: number, sway: number, bounce: number, pan: number, inhale: number) {
    const { focus, kick, handling } = this
    const loose = 1 - 0.86 * focus
    const drift = (0.013 * sway + 0.004 * pan) * loose
    const breath = (0.004 * inhale + 0.013 * bounce) * loose
    const x = lerp(0.186, 0.029, focus)
    const y = lerp(-0.191, -0.143, focus)
    const z = lerp(-0.356, -0.469, focus)
    this.place.set(
      (lerp(x, 0.121, handling) + 0.012 * kick + drift) * (1 - 0.66 * narrow),
      lerp(y, -0.179, handling) + 0.012 * kick + breath - 0.446 * lower + 0.01 * narrow,
      lerp(z, -0.382, handling) + 0.046 * kick - 0.069 * narrow
    )
    this.solve(
      lerp(lerp(-0.233, 0.014, focus), 0.004, handling) + 0.26 * kick + breath,
      lerp(lerp(0.414, 0.012, focus), 0.696, handling) * (1 - 0.37 * narrow) + 0.013 * kick + drift,
      lerp(lerp(-0.107, -0.023, focus), 0.062, handling) + 0.052 * kick + 0.021 * sway * loose,
      fit
    )
  }

  street(time: number, gait: Footwork, look: number) {
    const { focus, kick, handling } = this
    const pitch = clamp(look, -1.02, 1.02)
    const step = gait.move * Math.sin(gait.cycle * tau - 0.59)
    const run = gait.run * gait.move
    const low = 1 - focus
    const breathe = 0.006 * Math.sin(time * 2.83)
    const x = lerp(0.303 + 0.025 * run, 0.129, focus)
    const y = lerp(
      0.938 + 0.113 * run + 0.034 * step + 0.043 * step * step,
      1.424 - 0.563 * Math.sin(pitch),
      focus
    )
    const z = lerp(-0.301 - 0.125 * step - 0.071 * run, -0.057 - 0.569 * Math.cos(pitch), focus)
    this.place.set(
      lerp(x, 0.091, handling) + 0.016 * kick,
      lerp(y, 1.203, handling) + breathe + 0.029 * kick,
      lerp(z, -0.418, handling) + 0.055 * kick
    )
    this.solve(
      lerp(lerp(-0.817 + 0.154 * step + 0.183 * run, -pitch, focus), 0.126, handling) + 0.237 * kick,
      lerp(-0.071 * low, 0.63, handling) + 0.014 * kick,
      lerp(-0.181 * low, 0.202, handling) + 0.059 * kick,
      1
    )
    this.place.applyQuaternion(actorTurn)
    this.wrist.premultiply(actorTurn)
    if (this.support > 0) {
      this.left.applyQuaternion(actorTurn)
      this.palm.premultiply(actorTurn)
    }
  }
}
