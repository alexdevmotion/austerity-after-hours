import * as T from 'three'
import { closedHand } from './tool-grip.ts'
import { makeSpanner } from './spanner.ts'
import type { Footwork } from './footwork.ts'

type Strike = {
  combo?: number
  heavy?: boolean
  punch?: number
  guard?: number
  dodge?: number
  riposte?: boolean
}

const { smoothstep: smooth, lerp } = T.MathUtils
const tau = Math.PI * 2

// A key stores the grip in metres, a direction from the grip into the
// jaws and the two free components of the broad-face normal. The latter
// carries wrist roll through the arc even as the shaft crosses centre.
type Key = [
  x: number,
  y: number,
  z: number,
  shaftX: number,
  shaftY: number,
  shaftZ: number,
  faceY: number,
  faceZ: number,
]
export type Swings = Record<
  'slash' | 'backhand' | 'chop' | 'sweep',
  [wind: Key, contact: Key, through: Key, tuck: Key]
>

/** Both cameras pass through the same five beats. Carry momentum through
 * contact, ease to a halt at the end of the swing and draw back by a lower
 * route. Phase is always simulation phase, including shortened counters. */
export class SpannerSwing {
  protected stroke: keyof Swings = 'slash'
  get back() {
    return this.stroke === 'backhand'
  }
  get heavy() {
    return this.stroke === 'sweep'
  }
  load = 0
  hit = 0
  pass = 0
  tuck = 0
  guard = 0
  deflect = 0
  recovery = 0
  private last = -Infinity
  private caught = -Infinity
  private parry = false
  private phase = 0
  private release = { at: -Infinity, load: 0, hit: 0, pass: 0, tuck: 0, reach: 0 }
  update(time: number, a: Strike) {
    const p = a.punch ?? 0
    const reset = time < this.last || time - this.last > 0.3
    // Guard and dodge can cancel a strike on the very next tick. Start
    // their footwork immediately while the arm finishes shedding momentum.
    const release = this.release
    if (p || reset) release.at = -Infinity
    else if (this.phase > 0 && this.phase < 0.93 && (a.guard || a.dodge)) {
      release.at = this.last
      release.load = this.load
      release.hit = this.hit
      release.pass = this.pass
      release.tuck = this.tuck
      const impact = this.heavy ? 0.52 : 0.43
      release.reach = smooth(this.phase, impact - 0.26, impact) * (1 - smooth(this.phase, impact + 0.04, 0.94))
    }
    this.phase = p
    const carry = 1 - smooth(time - release.at, 0, 0.132)
    this.recovery = release.reach * carry
    if (!carry) this.stroke = a.heavy ? 'sweep' : a.combo === 2 ? 'backhand' : a.combo === 3 ? 'chop' : 'slash'
    const contact = a.heavy ? 0.52 : 0.43
    const wind = a.heavy ? 0.236 : this.stroke === 'chop' ? 0.21 : 0.19
    const over = a.heavy ? 0.723 : 0.634
    const fold = a.heavy ? 0.86 : 0.814
    this.load = this.hit = this.pass = this.tuck = 0
    if (carry) {
      this.load = release.load * carry
      this.hit = release.hit * carry
      this.pass = release.pass * carry
      this.tuck = release.tuck * carry
    } else if (p < wind) this.load = smooth(p, 0, wind)
    else if (p < contact) {
      const t = (p - wind) / (contact - wind)
      const momentum = ((1.27 * (contact - wind)) / (over - wind)) * t * t * (1 - t)
      this.hit = t * t * (3 - 2 * t)
      this.load = 1 - this.hit + momentum
      this.pass = -momentum
    } else if (p < over) {
      const t = (p - contact) / (over - contact)
      const momentum = ((1.27 * (over - contact)) / (over - wind)) * t * (1 - t) * (1 - t)
      this.hit = 1 - t * t * (3 - 2 * t)
      this.pass = 1 - this.hit + momentum
      this.load = -momentum
    } else {
      this.pass = 1 - smooth(p, over, fold)
      this.tuck = 1 - this.pass - smooth(p, fold, 1)
    }
    const guard = smooth(a.guard ?? 0, 0, 1)
    const parry = !!a.riposte && guard > 0.1
    if (reset) this.caught = -Infinity
    if (parry && !this.parry) this.caught = time
    const elapsed = time - this.caught
    this.deflect = guard * smooth(elapsed, 0, 0.055) * (1 - smooth(elapsed, 0.055, 0.27))
    this.guard = guard
    this.parry = parry
    this.last = time
  }
  path(rest: number, wind: number, hit: number, through: number, tuck = rest) {
    return (
      rest +
      (wind - rest) * this.load +
      (hit - rest) * this.hit +
      (through - rest) * this.pass +
      (tuck - rest) * this.tuck
    )
  }
}

/** Solve a rigid grip in the camera frame or in the actor's +Z-forward
 * frame. The root is fixed in the fingers. Hand and tool never animate
 * independently. Local X runs along the fist, Y towards the open jaws. */
export class SpannerGrip extends SpannerSwing {
  readonly tool: ReturnType<typeof makeSpanner>
  readonly shaft = new T.Vector3()
  readonly fingers = new T.Vector3()
  readonly place = new T.Vector3()
  readonly wrist = new T.Quaternion()
  private readonly basis = new T.Matrix4()
  readonly across = new T.Vector3()
  private readonly undo = new T.Quaternion()
  private readonly offset = new T.Vector3()
  constructor(parent: T.Object3D, firstPerson: boolean) {
    super()
    const tool = (this.tool = makeSpanner(firstPerson))
    if (firstPerson) {
      // The bespoke close glove is modelled with the thumb on the −X side.
      tool.position.set(0, 0.082, -0.0265)
      tool.rotation.z = Math.PI / 2 - 0.172
    } else {
      // The authored skeleton has +Z from little finger to thumb.
      tool.position.set(-0.027, 0.088, -0.004)
      tool.quaternion.set(0.5, 0.5, 0.5, 0.5)
      tool.rotateZ(-0.186)
    }
    this.undo.copy(tool.quaternion).invert()
    parent.add(tool)
  }
  private add(key: Key, weight: number) {
    this.place.x += key[0] * weight
    this.place.y += key[1] * weight
    this.place.z += key[2] * weight
    this.shaft.x += key[3] * weight
    this.shaft.y += key[4] * weight
    this.shaft.z += key[5] * weight
    this.across.y += key[6] * weight
    this.across.z += key[7] * weight
  }
  protected follow(arcs: Swings) {
    if (!this.load && !this.hit && !this.pass && !this.tuck) return
    const keys = arcs[this.stroke]
    const rest = 1 - (this.load + this.hit + this.pass + this.tuck)
    this.place.multiplyScalar(rest)
    this.shaft.multiplyScalar(rest)
    this.across.y *= rest
    this.across.z *= rest
    this.add(keys[0], this.load)
    this.add(keys[1], this.hit)
    this.add(keys[2], this.pass)
    this.add(keys[3], this.tuck)
  }
  align(scale = 1) {
    this.shaft.normalize()
    this.fingers.crossVectors(this.shaft, this.across).normalize()
    this.across.crossVectors(this.fingers, this.shaft)
    this.wrist
      .setFromRotationMatrix(this.basis.makeBasis(this.fingers, this.shaft, this.across))
      .multiply(this.undo)
    this.place.sub(this.offset.copy(this.tool.position).multiplyScalar(scale).applyQuaternion(this.wrist))
  }
}

// Authored from Ilie’s right, looking down the street. The actor frame
// has +Z forward, so mirror the two horizontal axes after interpolation.
const street: Swings = {
  slash: [
    [0.422, 1.539, 0.218, 0.383, 0.867, -0.064, -0.247, 0.18],
    [0.084, 1.371, 0.783, -0.286, 0.513, 0.891, -0.32, 0.56],
    [-0.285, 1.08, 0.433, -0.717, -0.528, 0.402, -0.284, 1.04],
    [0.066, 1.036, 0.356, -0.536, 0.171, 0.668, 0.037, 0.59],
  ],
  backhand: [
    [-0.243, 1.324, 0.436, -0.71, 0.545, 0.446, 0.29, 0.51],
    [-0.027, 1.318, 0.783, 0.17, 0.486, 0.891, 0.69, -0.004],
    [0.514, 1.526, 0.373, 0.882, 0.392, 0.317, 0.498, -0.92],
    [0.398, 1.216, 0.356, 0.531, 0.171, 0.668, 0.037, -0.36],
  ],
  chop: [
    [0.289, 1.876, 0.164, 0.148, 0.876, -0.427, -0.247, 0.18],
    [0.084, 1.41, 0.783, -0.14, 0.363, 0.891, -0.32, 0.33],
    [-0.044, 0.916, 0.566, -0.183, -0.777, 0.588, 0.17, 0.344],
    [0.066, 1.036, 0.356, -0.536, 0.171, 0.668, 0.037, 0.59],
  ],
  sweep: [
    [0.643, 1.342, 0.066, 0.753, 0.194, -0.43, -0.79, -0.72],
    [0.017, 1.426, 0.783, -0.286, 0.179, 0.891, -0.902, 0.56],
    [-0.411, 1.274, 0.357, -0.947, -0.203, 0.113, -0.78, 1.04],
    [0.066, 1.036, 0.356, -0.536, 0.171, 0.668, 0.037, 0.59],
  ],
}

/** The hand root rides a lower, narrower arc than the wrench head. The
 * left arm and both feet stay on the locomotion rig between exchanges. */
export class StreetSpanner extends SpannerGrip {
  readonly close: () => void
  readonly pole = new T.Vector3()
  private readonly correction = new T.Quaternion()
  private readonly straight = new T.Quaternion()
  private readonly direction = new T.Vector3()
  private readonly up = new T.Vector3(0, 1, 0)
  constructor(hand: T.Object3D) {
    super(hand, false)
    this.close = closedHand(hand)
  }
  /** Preserve pronation, but take excess flexion out at the wrist when a
   * fully extended arm can't follow the whole sweep with its knuckles. */
  flex(local: T.Quaternion) {
    const axis = this.direction.copy(this.up).applyQuaternion(local)
    const bend = Math.acos(T.MathUtils.clamp(axis.y, -1, 1))
    const limit = 0.516 + 0.328 * Math.max(0, this.hit, 0.65 * this.pass, 0.45 * this.load) + 0.084 * this.guard
    if (bend > limit)
      local.premultiply(this.correction.setFromUnitVectors(axis, this.up).slerp(this.straight, limit / bend))
  }
  arm(time: number, gait: Footwork, stance: number, dodge: number) {
    const { guard, deflect } = this
    const slip = Math.sin(dodge * Math.PI)
    const step = gait.move * Math.sin(gait.cycle * tau - 0.56)
    const jog = gait.run * gait.move
    const breath = Math.sin(time * 2.9)
    const swing = 0.134 + 0.061 * jog
    // Keep the jaws out beyond the shoulder while he ducks into a slip.
    const x = lerp(0.314 + 0.026 * gait.move, 0.271 - 0.109 * guard + 0.109 * slip, stance)
    const y = lerp(
      0.915 + 0.148 * jog + 0.038 * step + 0.034 * step * step,
      1.235 + 0.092 * guard - 0.178 * slip,
      stance
    )
    const z = lerp(
      0.212 + 0.116 * jog + swing * step,
      0.337 + 0.112 * guard - 0.043 * deflect + 0.105 * slip,
      stance
    )
    this.place.set(x, y + 0.009 * breath, z)
    this.shaft.set(
      lerp(0.166, -0.094 - 0.838 * guard - 0.23 * deflect + 0.207 * slip, stance),
      lerp(0.021 + 0.112 * step + 0.18 * jog, 0.946 - 0.344 * guard, stance),
      lerp(1, 0.439 - 0.239 * guard + 0.196 * slip, stance)
    )
    this.across.set(-1, lerp(0.019, 0.61 * guard, stance), lerp(-0.19, 0.16, stance))
    this.follow(street)
    this.place.z += Math.max(0, this.load) * guard * 0.334
    this.place.x *= -1
    this.shaft.x *= -1
    this.pole.set(-0.64, -0.92 + 0.43 * this.load, -0.524)
    this.align()
  }
}
