import * as T from 'three'
import { makePerson } from '../../models/people.ts'
import { makeCount, type CountActor } from '../../models/legends/dracula.ts'
import { arm, hand, mix, sole, type Reach } from '../../models/legends/dracula-pose.ts'
import { player } from '../../models/legends/hagi-kit.ts'
import type { Choreography } from '../../models/legends/kit.ts'
import { nadiaKit } from '../../models/legends/nadia.ts'
import type { GuestId } from '../../pile/guests.ts'
import type { Performer } from '../legends/view.ts'
import { chairs, type Seat } from './plan.ts'

const { sin, cos, min, PI, atan2, hypot } = Math
const { clamp, lerp, smoothstep: smooth } = T.MathUtils

/** Hagi off the pitch: the team's tracksuit, the same curls. */
const dressed = player(
  'commuter',
  {
    build: 'Anton',
    complexion: 0xb97b56,
    top: 0x1d3f9c,
    trim: 0xf2b90d,
    accent: 0xc2272d,
    shorts: 0x1c3c98,
    long: true,
    socks: 0x1c3c98,
    turnover: 0xf2b90d,
    dye: 0x1a110c,
    curls: true,
  },
  { height: 0.985, width: 1.02 }
)
const casting: Record<Exclude<GuestId, 'contele'>, () => Performer> = {
  mama: () => makePerson('citizen', 13, 'neighbour'),
  anica: () => makePerson('citizen', 31, 'neighbour'),
  mioara: () => makePerson('citizen', 2, 'neighbour'),
  titi: () => makePerson('citizen', 6, 'neighbour'),
  hagi: () => makePerson('citizen', 10, undefined, dressed),
  nadia: () => makePerson('citizen', 3, undefined, nadiaKit),
  veta: () => makePerson('citizen', 7, 'neighbour'),
  toma: () => makePerson('citizen', 6, 'farmer'),
  catalin: () => makePerson('citizen', 4, 'neighbour'),
  cornel: () => makePerson('citizen', 0, 'postman'),
  sandu: () => makePerson('citizen', 0, 'factory'),
  tata: () => makePerson('citizen', 43, 'tata'),
}

/** What a body at the table is doing. Every weight runs from 0 to 1. */
export type Manner = {
  /** 0 in the chair, 1 on his feet. */
  stand: number
  eat: number
  drink: number
  /** The glass out over the middle of the table. */
  toast: number
  speak: number
  clap: number
  /** Leaning in for the photograph. */
  lean: number
  /** From the waist, to put something down. */
  bend: number
  /** What he looks at, in the metres of the plot. */
  look: T.Vector3
}
export const manner = (): Manner => ({
  stand: 0,
  eat: 0,
  drink: 0,
  toast: 0,
  speak: 0,
  clap: 0,
  lean: 0,
  bend: 0,
  look: new T.Vector3(4.95, 1.05, -17.1),
})

const joints = ['Spine', 'Spine2', 'Neck', 'Head']
const reach = (): Reach => hand(0, 0, 0)
const local = new T.Vector3(),
  aloft = new T.Vector3()
/** Height of the hips above the floor in a kitchen chair. */
const seated = 0.52

/** Something carried in both hands: its middle in the metres of the plot. */
export type Held = { at: T.Vector3; apart: number; grip: number }

/** One person with a place at the table. */
export class Sitter {
  readonly root: T.Group
  readonly now = manner()
  readonly want = manner()
  /** The hollow of the right hand in the metres of the plot. */
  readonly palm = new T.Vector3()
  /** Dressed for dinner: the rucksack stays in the hall. */
  dressed = false
  held?: Held
  private yaw = 0
  private tilt = 0
  private readonly left = reach()
  private readonly right = reach()
  private readonly goalL = reach()
  private readonly goalR = reach()
  private last = -1
  /** How much higher or lower this body sits to have the seat under it, and
   * where that puts the mouth: a fork has to find it. */
  private rise?: number
  private mouth = 1.13
  private crown = 1.12
  private readonly pose: Choreography
  constructor(
    readonly id: GuestId | 'ilie',
    readonly body: Performer,
    /** Keeps ten people from chewing in step. */
    readonly beat: number
  ) {
    this.root = body.root as T.Group
    this.pose = ({ actor, limbs, solver, bone, time }) => {
      const m = this.now
      for (const j of joints) bone(j)
      const up = smooth(m.stand, 0, 1)
      const t = time + beat * 3.7
      const breath = sin(t * 1.4)
      const chew = m.eat * (0.5 + 0.5 * sin(t * 7.3)) * smooth(sin(t * 0.83), -0.1, 0.35)
      const bite = m.eat * smooth(sin(t * 0.83), 0.2, 0.85)
      actor.position.set(0.006 * sin(t * 0.4), lerp(-0.44 + (this.rise ?? 0), -0.008, up), lerp(0.03, -0.06, up))
      const bow =
        0.42 * m.bend +
        0.1 * (1 - up) +
        0.16 * bite * (1 - m.drink) +
        0.1 * m.lean -
        0.12 * m.drink +
        0.05 * m.toast
      bone('Spine').rotateX(bow + 0.008 * breath)
      bone('Spine').rotateY(this.yaw * 0.16)
      bone('Spine').rotateZ(0.05 * m.lean * sin(beat * 5) + 0.012 * sin(t * 0.37))
      bone('Spine2').rotateX(bow * 0.6 + 0.012 * breath)
      bone('Spine2').rotateY(this.yaw * 0.2)
      bone('Neck').rotateX(-bow * 0.5)
      bone('Neck').rotateY(this.yaw * 0.24)
      const nod = m.speak * (0.05 * sin(t * 4.1) + 0.035 * sin(t * 6.7 + 1)) + 0.02 * chew
      bone('Head').rotateX(this.tilt - bow * 0.55 + nod + 0.12 * bite - 0.2 * m.drink)
      bone('Head').rotateY(this.yaw * 0.4 + 0.02 * sin(t * 0.9))
      bone('Head').rotateZ(0.035 * sin(t * 0.61 + beat) + 0.05 * m.speak * sin(t * 1.9))
      for (const i of [0, 1] as const) {
        const s = i ? 1 : -1
        sole(
          actor,
          limbs[i],
          solver,
          i,
          s * lerp(0.13, 0.1, up),
          0,
          lerp(-0.36, -0.07, up) - 0.05 * s * (1 - up),
          0.14
        )
      }
      this.hands(t)
      arm(actor, limbs[0], solver, this.left)
      arm(actor, limbs[1], solver, this.right)
    }
  }
  private hands(t: number) {
    const m = this.now
    const { goalL: l, goalR: r } = this
    const up = m.stand
    const board = 0.835
    // At rest: forearms on the edge of the cloth, or folded when standing.
    set(l, -0.2, lerp(board, 1.02, up), lerp(-0.41, -0.2, up), -0.8, -0.5, 0.35)
    set(r, 0.2, lerp(board, 1.0, up), lerp(-0.4, -0.22, up), 0.8, -0.5, 0.35)
    if (m.eat > 0.01) {
      // The fork: down to the plate, a pause, and up.
      const lift = smooth(sin(t * 0.83), 0.2, 0.85)
      set(aim, 0.1 - 0.06 * lift, lerp(board + 0.045, this.mouth, lift), lerp(-0.47, -0.25, lift), 0.9, -0.55, 0.2)
      mix(r, aim, m.eat)
      set(aim, -0.13, board + 0.01, -0.46, -0.85, -0.5, 0.25)
      mix(l, aim, m.eat * 0.8)
    }
    if (m.speak > 0.01) {
      const wave = sin(t * 2.3),
        beat = sin(t * 4.9)
      set(aim, -0.2 - 0.05 * wave, lerp(0.98, 1.16, up) + 0.05 * beat, -0.4 - 0.04 * wave, -0.8, -0.6, 0.3)
      mix(l, aim, m.speak * (0.55 + 0.45 * sin(t * 0.9)))
    }
    if (m.clap > 0.01) {
      const c = 0.05 + 0.06 * (0.5 + 0.5 * sin(t * 16))
      const y = lerp(1.0, 1.22, up)
      set(aim, -c, y, -0.36, -0.9, -0.4, 0.2)
      mix(l, aim, m.clap)
      set(aim, c, y + 0.01, -0.36, 0.9, -0.4, 0.2)
      mix(r, aim, m.clap)
    }
    if (m.drink > 0.01) {
      set(aim, 0.065, this.crown - 0.045, -0.23, 0.72, -0.75, 0.1)
      mix(r, aim, m.drink)
    }
    if (m.toast > 0.01) {
      set(aim, 0.07, this.crown - 0.16 + 0.012 * sin(t * 2.2), -0.47, 0.55, -0.85, 0.15)
      mix(r, aim, m.toast)
    }
    if (this.held) {
      const { at, apart, grip } = this.held
      const p = this.toBody(at)
      set(aim, p.x - apart, p.y, p.z + 0.05, -0.85, -0.5, 0.3)
      mix(l, aim, grip)
      set(aim, p.x + apart, p.y, p.z + 0.05, 0.85, -0.5, 0.3)
      mix(r, aim, grip)
    }
    this.left.weight = this.right.weight = 1
    const k = this.last < 0 ? 1 : min(1, this.step * (this.held ? 24 : 9))
    mix(this.left, l, k)
    mix(this.right, r, k)
  }
  private step = 0
  /** From the metres of the plot to his own, where ahead is −z. */
  private toBody(p: T.Vector3) {
    local.copy(p).sub(this.root.position)
    const s = sin(-this.root.rotation.y),
      c = cos(this.root.rotation.y)
    const { x, z } = local
    return local.set(c * x + s * z, local.y, -s * x + c * z)
  }
  /** Put him in a chair, or anywhere else with `at`. */
  sit(seat: Seat | undefined, at?: { x: number; z: number; yaw: number }) {
    const p = at ?? seat!
    this.root.position.set(p.x, 0, p.z)
    this.root.rotation.set(0, p.yaw, 0)
  }
  update(time: number, dt: number, cut = false) {
    this.step = cut ? 1 : dt
    const { now, want } = this
    for (const key of ['stand', 'eat', 'drink', 'toast', 'speak', 'clap', 'lean', 'bend'] as const) {
      const rate = key === 'stand' ? 2.2 : key === 'speak' ? 5 : 3.2
      now[key] = cut ? want[key] : now[key] + clamp(want[key] - now[key], -rate * dt, rate * dt)
    }
    now.look.lerp(want.look, cut ? 1 : 1 - Math.exp(-5 * dt))
    // Turn the wish to look into angles of the neck.
    const eye = lerp(1.21, 1.6, now.stand)
    const { x, y, z } = this.toBody(now.look)
    this.yaw = clamp(atan2(-x, -z), -1.15, 1.15)
    this.tilt = clamp(-atan2(y - eye, hypot(x, z)), -0.4, 0.5)
    const task = this.dressed ? 'serve' : undefined
    const act = () => this.body.animate(time, 0, false, false, 0, { choreography: this.pose, indoors: true, task })
    act()
    if (this.rise === undefined && now.stand < 0.01) {
      this.rise = seated - this.height('Hips')
      act()
      this.mouth = this.height('Head') + 0.05
    }
    this.last = time
    this.crown = this.height('Head')
    this.grasp()
  }
  /** A palm's length past the wrist, on the side the fingers close. */
  protected grasp() {
    const hand = this.root.getObjectByName('RightHand')
    if (!hand || !this.root.parent) return
    hand.updateWorldMatrix(true, false)
    const m = hand.matrixWorld
    this.palm.setFromMatrixPosition(m)
    this.palm.addScaledVector(local.setFromMatrixColumn(m, 1).normalize(), 0.085)
    this.palm.addScaledVector(local.setFromMatrixColumn(m, 0).normalize(), -0.035)
    this.root.parent.worldToLocal(this.palm)
  }
  private height(joint: string) {
    const bone = this.root.getObjectByName(joint)
    return bone ? bone.getWorldPosition(local).y - this.root.getWorldPosition(aloft).y : seated
  }
  /** Coming in from the hall. */
  walk(time: number, speed: number) {
    this.body.animate(time, speed, false, false, 0, { indoors: true })
    this.last = -1
  }
}
const aim = reach()
function set(r: Reach, x: number, y: number, z: number, px: number, py: number, pz: number) {
  r.x = x
  r.y = y
  r.z = z
  r.px = px
  r.py = py
  r.pz = pz
}

/** The Count has a chair and does not use it. He stands by the window, bows
 * at midnight, and his glass stays full. */
class Porter extends Sitter {
  private bowed = -1
  constructor(private readonly count: CountActor) {
    super('contele', count, 5)
  }
  override sit(_seat: Seat | undefined, at?: { x: number; z: number; yaw: number }) {
    super.sit(undefined, at ?? { x: 2.72, z: -18.02, yaw: -1.95 })
  }
  override update(time: number, dt: number) {
    const { state } = this.count
    if (this.want.toast < 0.5) this.bowed = -1
    else this.bowed = this.bowed < 0 ? 0 : min(1, this.bowed + dt / 2.6)
    state.bow = this.bowed < 0 ? 0 : this.bowed
    state.speed = 0
    this.count.animate(time)
    this.grasp()
  }
  override walk(time: number, speed: number) {
    this.count.state.speed = speed
    this.count.animate(time)
  }
}

const known = new Map<GuestId, Sitter>()
export function sitter(id: GuestId) {
  let s = known.get(id)
  if (!s) {
    s = id === 'contele' ? new Porter(makeCount()) : new Sitter(id, casting[id](), known.size + 1)
    known.set(id, s)
  }
  return s
}

/** Where each chair's guest stops first to say good evening. */
const spots: Record<number, [number, number]> = {
  0: [5.62, -18.98],
  1: [6.55, -18.72],
  2: [6.12, -19.05],
  3: [6.62, -18.3],
  4: [3.72, -18.72],
  5: [4.42, -18.78],
  6: [5.12, -18.74],
  8: [3.1, -18.5],
  9: [6.62, -18.3],
}
/** From the front door through the glazed one into the room. */
export function way(seat: number): [number, number][] {
  return [[7.5, -22.35], [5.3, -21.75], [4.95, -20.35], [4.95, -19.5], spots[seat] ?? [5, -18.9]]
}
/** Metres along a path, and which way he faces there. */
export function along(path: [number, number][], s: number) {
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]]
    const d = hypot(b[0] - a[0], b[1] - a[1])
    if (s <= d || i === path.length - 1) {
      const k = min(1, s / d)
      return { x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k), yaw: atan2(a[0] - b[0], a[1] - b[1]), left: d - s }
    }
    s -= d
  }
  return { x: 0, z: 0, yaw: PI, left: 0 }
}
export const length = (path: [number, number][]) =>
  path.slice(1).reduce((n, p, i) => n + hypot(p[0] - path[i][0], p[1] - path[i][1]), 0)
