import * as T from 'three'
import type { Motion } from '../../legends/nadia/routine.ts'
import { climb, fall, plans, type Variant } from './nadia-moves.ts'
import { ch, channels, compile, mirror, reframe, sample, type Plan, type Track } from './nadia-pose.ts'
import { Rig } from './nadia-rig.ts'

const { smoothstep: smooth } = T.MathUtils

export interface Moment {
  motion: Motion
  /** Lean across the beam, positive to the south, and its speed. */
  lean: number
  spin: number
  /** Sat down on the landing. */
  sat: boolean
  /** Where the next element starts, for the walk back after a fall. */
  next: number
  /** Steps taken on the landing so far, and the way they went. */
  steps: number
}
interface Frame {
  s: number
  d: 1 | -1
}

/** Plays the routine on a body: picks the movement, keeps the joins smooth
 * and lets the balance of the moment show through. */
export class Acrobat {
  readonly rig: Rig
  private tracks = new Map<string, Track>()
  private track?: Track
  private id = ''
  private mirrored = false
  /** The stretch of beam the pose is measured from. */
  frame: Frame = { s: 0, d: 1 }
  private readonly last = new Float32Array(channels)
  private readonly offset = new Float32Array(channels)
  private readonly twist = new T.Quaternion()
  private left = 0
  private blend = 1
  private slack = 0
  private steps = 0
  private step = { at: 9, way: 1, from: 0 }

  constructor(size: number) {
    this.rig = new Rig(size)
  }
  private compiled(key: string, plan: Plan, beat: number) {
    let track = this.tracks.get(key)
    if (!track) this.tracks.set(key, (track = compile(plan, beat, this.rig.size)))
    return track
  }
  private choose({ motion: m, sat, next }: Moment): [Track, boolean, number] {
    const back = m.d0 === -1
    if (m.move === 'fall' || m.move === 'climb') {
      const over = m.side * m.d0 !== 1
      const walk = (next - m.s0) * m.d0
      const plan = m.move === 'fall' ? fall(walk) : climb(over !== back)
      return [compile(plan, m.beat, this.rig.size), over, 0.14]
    }
    let name: Exclude<typeof m.move, 'fall' | 'climb'> | Variant = m.move
    if (name === 'salto' && !m.linked) name = 'saltoAlone'
    if (sat && name === 'land') name = 'sat'
    if (name === 'salute' && (sat || back)) name = sat ? 'satSalute' : 'aboutFace'
    return [this.compiled(name + m.beat, plans[name], m.beat), back, name === 'sat' ? 0.3 : 0.24]
  }

  /** Move `root` and pose the body for this instant of the routine. */
  update(root: T.Object3D, moment: Moment, origin: T.Vector3, dt: number) {
    const { motion: m } = moment
    const { rig } = this
    const c = rig.pose
    const id = m.move + m.s0 + m.d0 + (moment.sat ? 's' : '')
    const time = m.move === 'wait' ? m.t % 5.6 : m.t
    if (id !== this.id) {
      const first = !this.id
      const [track, mirrored, blend] = this.choose(moment)
      const from = this.frame
      this.frame = { s: m.s0, d: m.d0 }
      this.id = id
      this.track = track
      this.mirrored = mirrored
      sample(track, time, c)
      if (mirrored) mirror(c)
      this.left = 0
      if (!first) {
        reframe(this.last, (from.s - m.s0) * m.d0, from.d !== m.d0)
        for (let i = 0; i < channels; i++) this.offset[i] = this.last[i] - c[i]
        for (const a of [...ch.arm.map((a) => a + ch.aq), ...ch.leg.map((a) => a + ch.lq)])
          this.offset[a] -= Math.PI * 2 * Math.round(this.offset[a] / (Math.PI * 2))
        this.twist.fromArray(this.last, ch.q).normalize()
        this.twist.multiply(spare.fromArray(c, ch.q).normalize().invert())
        this.left = this.blend = blend
      }
    } else {
      sample(this.track!, time, c)
      if (this.mirrored) mirror(c)
    }
    rig.flying = this.track!.flights.some(([from, to]) => time > from && time < to)
    rig.aloft = Math.min(1, Math.max(0, rig.aloft + (rig.flying ? dt / 0.12 : -dt / 0.05)))
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0) {
      const k = smooth(this.left / this.blend, 0, 1)
      spare.fromArray(c, ch.q).normalize()
      const { offset } = this
      for (let i = 0; i < channels; i++) if (i < ch.q || i >= ch.q + 4) c[i] += offset[i] * k
      if (this.twist.w < 0) this.twist.set(-this.twist.x, -this.twist.y, -this.twist.z, -this.twist.w)
      part.identity().slerp(this.twist, k).multiply(spare).toArray(c, ch.q)
    }
    this.last.set(c)
    this.catchStep(moment, dt)
    this.slack += (Math.min(3, m.slack) - this.slack) * Math.min(1, dt * 6)
    rig.slack = this.slack
    rig.sway = moment.lean * m.d0
    rig.spin = moment.spin * m.d0
    root.position.set(origin.x + m.s0, origin.y, origin.z)
    root.rotation.set(0, (-Math.PI / 2) * m.d0, 0)
  }
  /** A foot shoots out under the weight, and the other one follows. */
  private catchStep({ steps, lean, motion: m }: Moment, dt: number) {
    const landing = m.move === 'land' || m.move === 'salute'
    if (!landing) {
      this.steps = 0
      this.step.at = 9
      this.step.from = 0
      return
    }
    const { step } = this
    if (steps > this.steps) {
      if (step.at < 9) step.from += step.way * stride
      this.steps = steps
      step.at = 0
      step.way = -Math.sign(lean * m.d0) || 1
    }
    step.at += dt
    if (step.at > 8 && !step.from) return
    const c = this.rig.pose
    const lead = step.way > 0 ? 0 : 1
    const go = step.at < 8 ? 1 : 0
    for (let i = 0; i < 2; i++) {
      const u = go * smooth(step.at, i === lead ? 0 : 0.34, i === lead ? 0.2 : 0.6)
      const p = ch.leg[i] + ch.lp
      c[p + 1] += step.from + step.way * stride * u
      c[p + 2] += 0.07 * Math.sin(Math.PI * u)
    }
    c[ch.l] += step.from + step.way * stride * go * smooth(step.at, 0.05, 0.5)
    c[ch.side] -= 0.16 * step.way * Math.sin(Math.PI * smooth(step.at, 0, 0.7)) * go
  }
}
const stride = 0.2
const spare = new T.Quaternion(),
  part = new T.Quaternion()
