import * as T from 'three'
import type { CoachMood } from '../../legends/nadia/index.ts'
import { hand } from './nadia-moves.ts'
import { ch, change, channels, compile, sample, stance, type Key, type Pose, type Track } from './nadia-pose.ts'
import { Rig } from './nadia-rig.ts'

const { smoothstep: smooth, clamp } = T.MathUtils

const easy: Pose = change(stance, {
  f: 0,
  u: 1.062,
  bend: -3,
  nod: 0,
  arms: { d: [0.18, -1, 0.05], x: 0.95 },
  legs: { heel: 0 },
})
/** Right hand over left wrist, the way people wait who were taught to stand. */
const folded = {
  la: { ...hand(-0.135, -0.455, 0.165), t: 22 },
  ra: { ...hand(-0.15, -0.43, 0.2), t: 26 },
}
/** Two wrists that meet palm to palm in front of the chest. */
const palms = (gap: number, up = -0.1) => hand(-0.166 + gap, up, 0.31)

/** What she does with herself in each mood, as loops. She talks with her
 * hands, because the whole subject is where the hands should be. */
const loops: Record<Exclude<CoachMood, 'perform'>, { from?: Pose; keys: Key[] }> = {
  rest: {
    keys: [
      { at: 0, to: { ...folded, l: 0.022, nod: 2 } },
      { at: 2.4, to: { l: 0.026, turn: -14, nod: 0 } },
      { at: 3.6, to: { l: -0.02, turn: -16, twist: -4 } },
      { at: 5.8, to: { l: -0.026, turn: 12, twist: 3, nod: 5 } },
      { at: 7.6, to: { l: 0.022, turn: 0, twist: 0, nod: 2 } },
    ],
  },
  explain: {
    keys: [
      { at: 0, to: { arms: { ...hand(0.0, -0.25, 0.25), t: 48 }, nod: 2 } },
      {
        at: 0.5,
        to: {
          ra: { ...hand(0.03, -0.1, 0.36), t: 62 },
          la: { ...hand(-0.02, -0.28, 0.22), t: 40 },
          nod: -3,
          l: 0.02,
        },
      },
      { at: 0.95, to: { ra: { ...hand(0.1, -0.04, 0.4), t: 74 }, nod: 5 } },
      { at: 1.4, to: { ra: { ...hand(0, -0.13, 0.35), t: 56 }, nod: -1 } },
      // The line of the arms, held for as long as it takes to be believed.
      { at: 2.1, to: { arms: { d: [1, 0.12, 0.14], x: 0.985, t: 0 }, bend: -7, nod: -6, l: 0, u: 1.066 } },
      { at: 2.9, to: { arms: { d: [1, 0.16, 0.1], x: 0.99 }, turn: 18 } },
      { at: 3.5, to: { turn: 0, bend: -3, arms: { ...hand(0.0, -0.2, 0.3), t: 50 }, nod: 3 } },
      {
        at: 4.1,
        to: { la: { ...hand(0.05, -0.07, 0.38), t: 66 }, ra: { ...hand(-0.03, -0.28, 0.22), t: 40 }, l: -0.02 },
      },
      { at: 4.6, to: { la: { ...hand(-0.02, -0.14, 0.35), t: 56 }, nod: 7 } },
      { at: 5.2, to: { arms: { ...hand(0.0, -0.25, 0.25), t: 48 }, nod: 2, l: 0 } },
    ],
  },
  watch: {
    keys: [
      // One hand on the hip, the other keeping time against her leg.
      {
        at: 0,
        to: {
          la: { ...hand(0.05, -0.4, 0.03), t: 25 },
          ra: { ...hand(0.03, -0.45, 0.1), t: 10 },
          l: 0.024,
          bend: -1,
          nod: 0,
        },
      },
      { at: 1.4, to: { ra: { ...hand(-0.02, -0.28, 0.28), t: 45 }, nod: 3, l: 0.02 } },
      { at: 2.4, to: { ra: { ...hand(0.02, -0.2, 0.34), t: 55 }, nod: -2 } },
      { at: 3.6, to: { ra: { ...hand(0.05, -0.4, 0.04), t: 25 }, l: -0.022, turn: 4, nod: -2 } },
      {
        at: 5.6,
        to: {
          la: { ...hand(0.05, -0.4, 0.03), t: 25 },
          ra: { ...hand(0.03, -0.45, 0.1), t: 10 },
          l: 0.024,
          turn: 0,
          nod: 0,
        },
      },
    ],
  },
  spot: {
    keys: [
      {
        at: 0,
        to: {
          u: 1.0,
          pitch: 5,
          bend: 2,
          nod: -10,
          la: { ...hand(0.03, 0.18, 0.4), t: 60 },
          ra: { ...hand(0.03, 0.12, 0.4), t: 60 },
        },
      },
      { at: 0.7, to: { la: hand(0.05, 0.13, 0.42), ra: hand(0.02, 0.19, 0.39), l: 0.012 } },
      { at: 1.5, to: { la: hand(0.02, 0.2, 0.39), ra: hand(0.05, 0.13, 0.41), l: -0.012 } },
      { at: 2.2, to: { la: { ...hand(0.03, 0.18, 0.4), t: 60 }, ra: { ...hand(0.03, 0.12, 0.4), t: 60 }, l: 0 } },
    ],
  },
  clap: {
    from: change(easy, { bend: -5, nod: -5 }),
    keys: [
      { at: 0, to: { arms: { ...palms(0.026), t: 60 } } },
      { at: 0.07, to: { arms: palms(0.032) } },
      { at: 0.23, to: { la: { ...palms(0.12, -0.13), t: 66 }, ra: { ...palms(0.12, -0.08), t: 66 } } },
      { at: 0.4, to: { arms: { ...palms(0.026), t: 60 } } },
    ],
  },
}

interface Foot {
  x: number
  z: number
  yaw: number
  from: { x: number; z: number; yaw: number }
  /** 0…1 while the foot is in the air, 1 when it is down. */
  t: number
}

/** Nadia on her own two feet beside the apparatus: every step is placed and
 * holds until the next one, whichever way she is moving or turning. */
export class Coaching {
  readonly rig: Rig
  private readonly tracks = new Map<string, Track>()
  private mood = ''
  private clock = 0
  private readonly last = new Float32Array(channels)
  private readonly offset = new Float32Array(channels)
  private left = 0
  private readonly feet: Foot[] = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, from: { x: 0, z: 0, yaw: 0 }, t: 1 }))
  private at = { x: NaN, z: 0, yaw: 0 }
  private speed = { x: 0, z: 0 }
  private bob = 0

  constructor(size: number) {
    this.rig = new Rig(size)
    for (const [name, { from = easy, keys }] of Object.entries(loops))
      this.tracks.set(name, compile({ keys, from }, 1, size))
  }
  private spot(i: number, x: number, z: number, yaw: number, out: { x: number; z: number; yaw: number }) {
    const s = i ? -1 : 1
    // Left of her is −X in the root's frame. The ball of the foot sits ahead of the ankle.
    const l = s * 0.088,
      f = 0.085 + (i ? -0.012 : 0.03)
    out.x = x - Math.sin(yaw) * f - Math.cos(yaw) * l
    out.z = z - Math.cos(yaw) * f + Math.sin(yaw) * l
    out.yaw = yaw + s * 0.2
  }

  update(
    root: T.Object3D,
    coach: { x: number; z: number; yaw: number; mood: CoachMood; pace: number },
    y: number,
    dt: number
  ) {
    const { rig, at, speed } = this
    const c = rig.pose
    const mood = coach.mood === 'perform' ? 'rest' : coach.mood
    this.clock += dt
    const jumped = !(Math.hypot(coach.x - at.x, coach.z - at.z) < 0.6)
    if (jumped) {
      Object.assign(at, { x: coach.x, z: coach.z, yaw: coach.yaw })
      speed.x = speed.z = 0
      this.feet.forEach((foot, i) => {
        this.spot(i, at.x, at.z, at.yaw, foot)
        foot.t = 1
      })
    }
    const vx = dt > 0 ? (coach.x - at.x) / dt : 0,
      vz = dt > 0 ? (coach.z - at.z) / dt : 0
    const ease = 1 - Math.exp(-dt * 9)
    speed.x += (vx - speed.x) * ease
    speed.z += (vz - speed.z) * ease
    Object.assign(at, { x: coach.x, z: coach.z, yaw: coach.yaw })

    if (mood !== this.mood) {
      const first = !this.mood
      this.mood = mood
      this.clock = 0
      sample(this.tracks.get(mood)!, 0, c)
      if (!first) {
        for (let i = 0; i < channels; i++) this.offset[i] = this.last[i] - c[i]
        this.left = 0.5
      }
    }
    const track = this.tracks.get(mood)!
    sample(track, this.clock % track.times[track.times.length - 1], c)
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0) {
      const k = smooth(this.left / 0.5, 0, 1)
      for (let i = 0; i < channels; i++) c[i] += this.offset[i] * k
    }
    this.last.set(c)
    this.step(dt)
    this.place(c, coach.yaw)
    root.position.set(at.x, y, at.z)
    root.rotation.set(0, coach.yaw, 0)
  }
  private step(dt: number) {
    const { feet, at, speed } = this
    const pace = Math.hypot(speed.x, speed.z)
    const span = 0.36 - 0.07 * clamp(pace / 1.6, 0, 1)
    const swinging = feet.some((f) => f.t < 1)
    if (!swinging) {
      let worst = -1,
        most = pace > 0.12 ? 0.05 : 0.075
      feet.forEach((f, i) => {
        this.spot(i, at.x + speed.x * span * 0.8, at.z + speed.z * span * 0.8, at.yaw, goal)
        const off = Math.hypot(goal.x - f.x, goal.z - f.z) + 0.16 * Math.abs(wrap(goal.yaw - f.yaw))
        if (off > most) {
          most = off
          worst = i
        }
      })
      if (worst >= 0) {
        const f = feet[worst]
        Object.assign(f.from, { x: f.x, z: f.z, yaw: f.yaw })
        f.t = 0
      }
    }
    feet.forEach((f, i) => {
      if (f.t >= 1) return
      f.t = Math.min(1, f.t + dt / span)
      const rest = (1 - f.t) * span
      this.spot(i, at.x + speed.x * (rest + span * 0.55), at.z + speed.z * (rest + span * 0.55), at.yaw, goal)
      const u = f.t * f.t * (3 - 2 * f.t)
      f.x = f.from.x + (goal.x - f.from.x) * u
      f.z = f.from.z + (goal.z - f.from.z) * u
      f.yaw = f.from.yaw + wrap(goal.yaw - f.from.yaw) * u
    })
    this.bob += (clamp(pace / 1.6, 0, 1) - this.bob) * (1 - Math.exp(-dt * 6))
  }
  /** World footprints into her own frame, and the weight over the one that is down. */
  private place(c: Float32Array, yaw: number) {
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    let lean = 0
    this.feet.forEach((f, i) => {
      const dx = f.x - this.at.x,
        dz = f.z - this.at.z
      const a = ch.leg[i]
      c[a + ch.lp] = -(dx * sin + dz * cos)
      c[a + ch.lp + 1] = -(dx * cos - dz * sin)
      const air = f.t < 1 ? Math.sin(Math.PI * f.t) : 0
      c[a + ch.lp + 2] = 0.045 * air
      c[a + ch.heel] = f.t < 1 ? 0.55 * Math.sin(Math.PI * Math.min(1, f.t * 1.25)) * (1 - f.t * 0.6) : 0
      c[a + ch.lq] = wrap(f.yaw - yaw)
      c[a + ch.lw] = 1
      lean += (i ? -1 : 1) * -air
    })
    c[ch.l] += 0.022 * lean
    c[ch.y] -= 0.022 * this.bob + 0.012 * Math.abs(lean)
  }
}
const goal = { x: 0, z: 0, yaw: 0 }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
